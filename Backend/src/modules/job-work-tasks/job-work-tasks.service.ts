import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';
import {
  AuthUserType,
  JobWorkTaskStatus,
  NotificationType,
  UserStatus,
} from '../../common/enums/index.js';
import { Employee } from '../employees/entities/employee.entity.js';
import { Job } from '../jobs/entities/job.entity.js';
import { JobWorkType } from '../job-work-types/entities/job-work-type.entity.js';
import type { AuthUserPayload } from '../auth/interfaces/auth-user.interface.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { JobWorkAssignment } from './entities/job-work-assignment.entity.js';
import { JobWorkStatusHistory } from './entities/job-work-status-history.entity.js';
import { JobWorkTask } from './entities/job-work-task.entity.js';
import { JobStatusSyncService } from './job-status-sync.service.js';
import { CreateWorkTaskDto } from './dto/create-work-task.dto.js';
import { UpdateWorkTaskDto } from './dto/update-work-task.dto.js';
import { AssignWorkTaskDto } from './dto/assign-work-task.dto.js';
import { AssignManyWorkTaskDto } from './dto/assign-many-work-task.dto.js';
import { EmployeeTaskStatusDto } from './dto/employee-status.dto.js';

export type TaskAssigneeStatus = {
  assignmentId: number;
  employeeId: number;
  employee?: Employee | null;
  status: JobWorkTaskStatus;
  startedAt?: Date | null;
  completedAt?: Date | null;
  remarks?: string | null;
  assignedAt: Date;
};

export type JobWorkTaskWithAssignees = JobWorkTask & {
  assignedEmployees: Employee[];
  assignedEmployeeIds: number[];
  assignees: TaskAssigneeStatus[];
  myStatus?: JobWorkTaskStatus;
};

@Injectable()
export class JobWorkTasksService {
  constructor(
    @InjectRepository(JobWorkTask)
    private readonly taskRepo: Repository<JobWorkTask>,
    @InjectRepository(Job) private readonly jobRepo: Repository<Job>,
    @InjectRepository(JobWorkType)
    private readonly workTypeRepo: Repository<JobWorkType>,
    @InjectRepository(JobWorkAssignment)
    private readonly assignmentRepo: Repository<JobWorkAssignment>,
    @InjectRepository(JobWorkStatusHistory)
    private readonly historyRepo: Repository<JobWorkStatusHistory>,
    @InjectRepository(Employee)
    private readonly employeeRepo: Repository<Employee>,
    private readonly jobStatusSync: JobStatusSyncService,
    private readonly notifications: NotificationsService,
  ) {}

  async listByJob(jobId: number): Promise<JobWorkTaskWithAssignees[]> {
    await this.ensureJob(jobId);
    const tasks = await this.taskRepo.find({
      where: { jobId },
      relations: {
        jobWorkType: true,
        assignedEmployee: true,
        assignments: { employee: true },
      },
      order: { sequence: 'ASC' },
    });
    return tasks.map((task) => this.withActiveAssignees(task));
  }

  async addToJob(jobId: number, dto: CreateWorkTaskDto): Promise<JobWorkTask> {
    await this.ensureJob(jobId);
    const wt = await this.workTypeRepo.findOne({
      where: { id: dto.jobWorkTypeId, isActive: true },
    });
    if (!wt) throw new NotFoundException('Work type not found');

    const dup = await this.taskRepo.findOne({
      where: { jobId, jobWorkTypeId: dto.jobWorkTypeId },
    });
    if (dup) {
      throw new BadRequestException('Work type already exists on this job');
    }

    return this.taskRepo.save(
      this.taskRepo.create({
        jobId,
        jobWorkTypeId: dto.jobWorkTypeId,
        sequence: wt.sequence,
      }),
    );
  }

  async findOne(id: number): Promise<JobWorkTaskWithAssignees> {
    const task = await this.taskRepo.findOne({
      where: { id },
      relations: {
        job: true,
        jobWorkType: true,
        assignedEmployee: true,
        assignments: { employee: true },
      },
    });
    if (!task) throw new NotFoundException('Work task not found');
    return this.withActiveAssignees(task);
  }

  async update(id: number, dto: UpdateWorkTaskDto): Promise<JobWorkTask> {
    const task = await this.findOne(id);
    Object.assign(task, dto);
    return this.taskRepo.save(task);
  }

  async assign(
    taskId: number,
    dto: AssignWorkTaskDto,
    admin: AuthUserPayload,
  ): Promise<JobWorkTaskWithAssignees> {
    return this.assignEmployees(
      taskId,
      { employeeIds: [dto.employeeId], remarks: dto.remarks },
      admin,
    );
  }

  async assignEmployees(
    taskId: number,
    dto: AssignManyWorkTaskDto,
    admin: AuthUserPayload,
  ): Promise<JobWorkTaskWithAssignees> {
    const task = await this.findOne(taskId);
    const job = await this.ensureJob(task.jobId);
    const employeeIds = [...new Set(dto.employeeIds.map((id) => Number(id)))].filter(
      (id) => Number.isInteger(id) && id > 0,
    );

    if (employeeIds.length) {
      const employees = await this.employeeRepo.find({
        where: { id: In(employeeIds), status: UserStatus.ACTIVE },
      });
      if (employees.length !== employeeIds.length) {
        throw new BadRequestException(
          'One or more employees are missing or inactive',
        );
      }
    }

    const active = await this.assignmentRepo.find({
      where: { jobWorkTaskId: taskId, unassignedAt: IsNull() },
    });
    const currentIds = active.map((a) => a.employeeId);
    const toRemove = active.filter((a) => !employeeIds.includes(a.employeeId));
    const toAdd = employeeIds.filter((id) => !currentIds.includes(id));

    for (const row of toRemove) {
      row.unassignedAt = new Date();
      await this.assignmentRepo.save(row);
    }

    for (const employeeId of toAdd) {
      await this.assignmentRepo.save(
        this.assignmentRepo.create({
          jobWorkTaskId: task.id,
          employeeId,
          assignedById: admin.sub,
          assignedAt: new Date(),
          status: JobWorkTaskStatus.PENDING,
          remarks: dto.remarks,
        }),
      );
      await this.notifications.create({
        userId: employeeId,
        userType: AuthUserType.EMPLOYEE,
        jobId: job.id,
        jobWorkTaskId: task.id,
        title: 'New work assignment',
        message: `You have been assigned to ${task.jobWorkType?.name ?? 'a task'} on job ${job.jobNumber}`,
        notificationType: NotificationType.ASSIGNMENT,
      });
    }

    const primaryId = employeeIds[0] ?? null;
    const primary = primaryId
      ? await this.employeeRepo.findOne({ where: { id: primaryId } })
      : null;
    task.assignedEmployeeId = primaryId;
    task.assignedEmployee = primary;
    await this.taskRepo.save(task);

    await this.syncTaskStatusFromAssignees(task.id);
    await this.jobStatusSync.syncJobStatus(job.id);
    return this.findOne(taskId);
  }

  async reassign(
    taskId: number,
    dto: AssignWorkTaskDto,
    admin: AuthUserPayload,
  ): Promise<JobWorkTaskWithAssignees> {
    return this.assignEmployees(
      taskId,
      { employeeIds: [dto.employeeId], remarks: dto.remarks },
      admin,
    );
  }

  async assignmentHistory(taskId: number): Promise<JobWorkAssignment[]> {
    await this.findOne(taskId);
    return this.assignmentRepo.find({
      where: { jobWorkTaskId: taskId },
      relations: { employee: true, assignedBy: true },
      order: { assignedAt: 'DESC' },
    });
  }

  async statusHistory(taskId: number): Promise<JobWorkStatusHistory[]> {
    await this.findOne(taskId);
    return this.historyRepo.find({
      where: { jobWorkTaskId: taskId },
      order: { changedAt: 'DESC' },
    });
  }

  async reopen(taskId: number, admin: AuthUserPayload): Promise<JobWorkTask> {
    const task = await this.findOne(taskId);
    const old = task.status;
    task.status = JobWorkTaskStatus.PENDING;
    task.completedAt = null;
    await this.taskRepo.save(task);

    const active = await this.assignmentRepo.find({
      where: { jobWorkTaskId: taskId, unassignedAt: IsNull() },
    });
    for (const row of active) {
      row.status = JobWorkTaskStatus.PENDING;
      row.startedAt = null;
      row.completedAt = null;
      await this.assignmentRepo.save(row);
    }

    await this.writeHistory(task, old, JobWorkTaskStatus.PENDING, admin, 'Reopened by admin');
    await this.jobStatusSync.syncJobStatus(task.jobId);
    return this.findOne(taskId);
  }

  async updateEmployeeTaskStatus(
    taskId: number,
    dto: EmployeeTaskStatusDto,
    user: AuthUserPayload,
  ): Promise<JobWorkTaskWithAssignees> {
    const task = await this.findOne(taskId);
    const assignment = await this.getActiveAssignment(task.id, user.sub);
    if (!assignment && task.assignedEmployeeId !== user.sub) {
      throw new ForbiddenException('Not assigned to this task');
    }

    const job = await this.ensureJob(task.jobId);
    const newStatus = dto.status;
    const oldStatus =
      assignment?.status ?? task.status ?? JobWorkTaskStatus.PENDING;

    if (oldStatus === JobWorkTaskStatus.COMPLETED) {
      throw new BadRequestException('Completed tasks cannot be changed');
    }

    this.assertValidTransition(oldStatus, newStatus, dto.remarks);

    if (assignment) {
      assignment.status = newStatus;
      if (newStatus === JobWorkTaskStatus.IN_PROGRESS && !assignment.startedAt) {
        assignment.startedAt = new Date();
      }
      if (newStatus === JobWorkTaskStatus.COMPLETED) {
        assignment.completedAt = new Date();
      }
      if (dto.remarks) assignment.remarks = dto.remarks;
      await this.assignmentRepo.save(assignment);
    } else {
      // Legacy single-assignee row without assignment history
      await this.assignmentRepo.save(
        this.assignmentRepo.create({
          jobWorkTaskId: task.id,
          employeeId: user.sub,
          assignedAt: new Date(),
          status: newStatus,
          startedAt:
            newStatus === JobWorkTaskStatus.IN_PROGRESS ||
            newStatus === JobWorkTaskStatus.COMPLETED
              ? new Date()
              : null,
          completedAt:
            newStatus === JobWorkTaskStatus.COMPLETED ? new Date() : null,
          remarks: dto.remarks,
        }),
      );
    }

    await this.syncTaskStatusFromAssignees(task.id);
    await this.writeHistory(task, oldStatus, newStatus, user, dto.remarks);
    await this.jobStatusSync.syncJobStatus(job.id);
    return this.withEmployeeView(await this.findOne(taskId), user.sub);
  }

  async findEmployeeWork(
    userId: number,
    status?: JobWorkTaskStatus,
  ): Promise<JobWorkTaskWithAssignees[]> {
    const qb = this.taskRepo
      .createQueryBuilder('t')
      .leftJoinAndSelect('t.job', 'job')
      .leftJoinAndSelect('job.customer', 'customer')
      .leftJoinAndSelect('t.jobWorkType', 'jobWorkType')
      .leftJoinAndSelect('t.assignedEmployee', 'assignedEmployee')
      .leftJoinAndSelect('t.assignments', 'assignments')
      .leftJoinAndSelect('assignments.employee', 'assignmentEmployee')
      .where(
        `(t.assignedEmployeeId = :userId OR EXISTS (
          SELECT 1 FROM job_work_assignments a
          WHERE a.job_work_task_id = t.id
            AND a.employee_id = :userId
            AND a.unassigned_at IS NULL
            AND a.deleted_at IS NULL
        ))`,
        { userId },
      );
    qb.orderBy('t.updatedAt', 'DESC');
    const tasks = await qb.getMany();
    const mapped = tasks.map((task) =>
      this.withEmployeeView(this.withActiveAssignees(task), userId),
    );
    if (!status) return mapped;
    return mapped.filter((task) => (task.myStatus ?? task.status) === status);
  }

  async findEmployeeWorkItem(
    taskId: number,
    userId: number,
  ): Promise<JobWorkTaskWithAssignees> {
    const task = await this.findOne(taskId);
    await this.assertEmployeeAssigned(task.id, userId);
    return this.withEmployeeView(task, userId);
  }

  private withActiveAssignees(task: JobWorkTask): JobWorkTaskWithAssignees {
    const active = (task.assignments ?? []).filter((a) => !a.unassignedAt);
    const assignees: TaskAssigneeStatus[] = active.map((a) => ({
      assignmentId: a.id,
      employeeId: a.employeeId,
      employee: a.employee,
      status: a.status ?? JobWorkTaskStatus.PENDING,
      startedAt: a.startedAt,
      completedAt: a.completedAt,
      remarks: a.remarks,
      assignedAt: a.assignedAt,
    }));

    if (
      !assignees.length &&
      task.assignedEmployeeId &&
      task.assignedEmployee
    ) {
      assignees.push({
        assignmentId: 0,
        employeeId: task.assignedEmployeeId,
        employee: task.assignedEmployee,
        status: task.status ?? JobWorkTaskStatus.PENDING,
        startedAt: task.startedAt,
        completedAt: task.completedAt,
        remarks: task.remarks,
        assignedAt: task.updatedAt,
      });
    }

    return Object.assign(task, {
      assignees,
      assignedEmployees: assignees
        .map((a) => a.employee)
        .filter((emp): emp is Employee => !!emp),
      assignedEmployeeIds: assignees.map((a) => a.employeeId),
    });
  }

  private withEmployeeView(
    task: JobWorkTaskWithAssignees,
    userId: number,
  ): JobWorkTaskWithAssignees {
    const mine = task.assignees?.find((a) => a.employeeId === userId);
    const myStatus = mine?.status ?? task.status;
    return Object.assign(task, {
      myStatus,
      // Employee screens continue reading `status` as their own status
      status: myStatus,
    });
  }

  private async syncTaskStatusFromAssignees(taskId: number): Promise<void> {
    const task = await this.taskRepo.findOne({ where: { id: taskId } });
    if (!task) return;

    const active = await this.assignmentRepo.find({
      where: { jobWorkTaskId: taskId, unassignedAt: IsNull() },
    });

    let nextStatus = task.status;
    if (!active.length) {
      nextStatus = JobWorkTaskStatus.PENDING;
    } else {
      const statuses = active.map(
        (a) => a.status ?? JobWorkTaskStatus.PENDING,
      );
      if (statuses.every((s) => s === JobWorkTaskStatus.COMPLETED)) {
        nextStatus = JobWorkTaskStatus.COMPLETED;
      } else if (statuses.some((s) => s === JobWorkTaskStatus.IN_PROGRESS)) {
        nextStatus = JobWorkTaskStatus.IN_PROGRESS;
      } else if (statuses.some((s) => s === JobWorkTaskStatus.ON_HOLD)) {
        nextStatus = JobWorkTaskStatus.ON_HOLD;
      } else {
        nextStatus = JobWorkTaskStatus.PENDING;
      }
    }

    task.status = nextStatus;
    if (
      nextStatus === JobWorkTaskStatus.IN_PROGRESS &&
      !task.startedAt
    ) {
      task.startedAt = new Date();
    }
    if (nextStatus === JobWorkTaskStatus.COMPLETED) {
      task.completedAt = new Date();
    } else if (nextStatus === JobWorkTaskStatus.PENDING) {
      task.completedAt = null;
    }
    await this.taskRepo.save(task);
  }

  private async getActiveAssignment(
    taskId: number,
    userId: number,
  ): Promise<JobWorkAssignment | null> {
    return this.assignmentRepo.findOne({
      where: {
        jobWorkTaskId: taskId,
        employeeId: userId,
        unassignedAt: IsNull(),
      },
    });
  }

  private async assertEmployeeAssigned(
    taskId: number,
    userId: number,
  ): Promise<void> {
    const active = await this.getActiveAssignment(taskId, userId);
    if (active) return;

    const task = await this.taskRepo.findOne({ where: { id: taskId } });
    if (task?.assignedEmployeeId === userId) return;

    throw new ForbiddenException('Not assigned to this task');
  }

  private assertValidTransition(
    from: JobWorkTaskStatus,
    to: JobWorkTaskStatus,
    remarks?: string,
  ): void {
    const allowed: Record<JobWorkTaskStatus, JobWorkTaskStatus[]> = {
      [JobWorkTaskStatus.PENDING]: [JobWorkTaskStatus.IN_PROGRESS],
      [JobWorkTaskStatus.IN_PROGRESS]: [
        JobWorkTaskStatus.ON_HOLD,
        JobWorkTaskStatus.COMPLETED,
      ],
      [JobWorkTaskStatus.ON_HOLD]: [JobWorkTaskStatus.IN_PROGRESS],
      [JobWorkTaskStatus.COMPLETED]: [],
    };
    if (!allowed[from]?.includes(to)) {
      throw new BadRequestException(
        `Invalid status transition from ${from} to ${to}`,
      );
    }
    if (to === JobWorkTaskStatus.ON_HOLD && !remarks?.trim()) {
      throw new BadRequestException('Remarks required when putting on hold');
    }
  }

  private async writeHistory(
    task: JobWorkTask,
    oldStatus: JobWorkTaskStatus,
    newStatus: JobWorkTaskStatus,
    user: AuthUserPayload,
    remarks?: string,
  ): Promise<void> {
    await this.historyRepo.save(
      this.historyRepo.create({
        jobWorkTaskId: task.id,
        oldStatus,
        newStatus,
        changedByUserId: user.sub,
        changedByUserType: user.userType,
        remarks,
        changedAt: new Date(),
      }),
    );
  }

  private async ensureJob(jobId: number): Promise<Job> {
    const job = await this.jobRepo.findOne({ where: { id: jobId } });
    if (!job) throw new NotFoundException('Job not found');
    return job;
  }
}
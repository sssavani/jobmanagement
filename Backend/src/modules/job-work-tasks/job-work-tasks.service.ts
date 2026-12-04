import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AuthUserType,
  JobWorkTaskStatus,
  NotificationType,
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
import { EmployeeTaskStatusDto } from './dto/employee-status.dto.js';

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

  async listByJob(jobId: number): Promise<JobWorkTask[]> {
    await this.ensureJob(jobId);
    return this.taskRepo.find({
      where: { jobId },
      relations: { jobWorkType: true, assignedEmployee: true },
      order: { sequence: 'ASC' },
    });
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

  async findOne(id: number): Promise<JobWorkTask> {
    const task = await this.taskRepo.findOne({
      where: { id },
      relations: { job: true, jobWorkType: true, assignedEmployee: true },
    });
    if (!task) throw new NotFoundException('Work task not found');
    return task;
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
  ): Promise<JobWorkTask> {
    const task = await this.findOne(taskId);
    const job = await this.ensureJob(task.jobId);

    const employee = await this.employeeRepo.findOne({
      where: { id: dto.employeeId },
    });
    if (!employee) throw new NotFoundException('Employee not found');

    if (task.assignedEmployeeId && task.assignedEmployeeId !== dto.employeeId) {
      throw new BadRequestException(
        'Task already assigned; use reassign endpoint',
      );
    }

    // Set both FK and relation so TypeORM does not keep the old employee on save
    task.assignedEmployeeId = dto.employeeId;
    task.assignedEmployee = employee;
    await this.taskRepo.save(task);

    await this.assignmentRepo.save(
      this.assignmentRepo.create({
        jobWorkTaskId: task.id,
        employeeId: dto.employeeId,
        assignedById: admin.sub,
        assignedAt: new Date(),
        remarks: dto.remarks,
      }),
    );

    await this.notifications.create({
      userId: dto.employeeId,
      userType: AuthUserType.EMPLOYEE,
      jobId: job.id,
      jobWorkTaskId: task.id,
      title: 'New work assignment',
      message: `You have been assigned to ${task.jobWorkType?.name ?? 'a task'} on job ${job.jobNumber}`,
      notificationType: NotificationType.ASSIGNMENT,
    });

    await this.jobStatusSync.syncJobStatus(job.id);
    return this.findOne(taskId);
  }

  async reassign(
    taskId: number,
    dto: AssignWorkTaskDto,
    admin: AuthUserPayload,
  ): Promise<JobWorkTask> {
    const task = await this.findOne(taskId);
    const job = await this.ensureJob(task.jobId);

    const employee = await this.employeeRepo.findOne({
      where: { id: dto.employeeId },
    });
    if (!employee) throw new NotFoundException('Employee not found');

    if (task.assignedEmployeeId === dto.employeeId) {
      throw new BadRequestException('Task is already assigned to this employee');
    }

    const active = await this.assignmentRepo
      .createQueryBuilder('a')
      .where('a.jobWorkTaskId = :taskId', { taskId })
      .andWhere('a.unassignedAt IS NULL')
      .orderBy('a.assignedAt', 'DESC')
      .getOne();
    if (active) {
      active.unassignedAt = new Date();
      await this.assignmentRepo.save(active);
    }

    // Set both FK and relation so TypeORM does not keep the old employee on save
    task.assignedEmployeeId = dto.employeeId;
    task.assignedEmployee = employee;
    await this.taskRepo.save(task);

    await this.assignmentRepo.save(
      this.assignmentRepo.create({
        jobWorkTaskId: task.id,
        employeeId: dto.employeeId,
        assignedById: admin.sub,
        assignedAt: new Date(),
        remarks: dto.remarks,
      }),
    );

    await this.notifications.create({
      userId: dto.employeeId,
      userType: AuthUserType.EMPLOYEE,
      jobId: job.id,
      jobWorkTaskId: task.id,
      title: 'Work reassigned',
      message: `You have been reassigned to ${task.jobWorkType?.name ?? 'a task'} on job ${job.jobNumber}`,
      notificationType: NotificationType.REASSIGNMENT,
    });

    await this.jobStatusSync.syncJobStatus(job.id);
    return this.findOne(taskId);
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
    await this.writeHistory(task, old, JobWorkTaskStatus.PENDING, admin, 'Reopened by admin');
    await this.jobStatusSync.syncJobStatus(task.jobId);
    return this.findOne(taskId);
  }

  async updateEmployeeTaskStatus(
    taskId: number,
    dto: EmployeeTaskStatusDto,
    user: AuthUserPayload,
  ): Promise<JobWorkTask> {
    const task = await this.findOne(taskId);
    if (task.assignedEmployeeId !== user.sub) {
      throw new ForbiddenException('Not assigned to this task');
    }

    const job = await this.ensureJob(task.jobId);
    const newStatus = dto.status;
    const oldStatus = task.status;

    if (oldStatus === JobWorkTaskStatus.COMPLETED) {
      throw new BadRequestException('Completed tasks cannot be changed');
    }

    this.assertValidTransition(oldStatus, newStatus, dto.remarks);

    task.status = newStatus;
    if (newStatus === JobWorkTaskStatus.IN_PROGRESS && !task.startedAt) {
      task.startedAt = new Date();
    }
    if (newStatus === JobWorkTaskStatus.COMPLETED) {
      task.completedAt = new Date();
    }
    if (dto.remarks) task.remarks = dto.remarks;
    await this.taskRepo.save(task);

    await this.writeHistory(task, oldStatus, newStatus, user, dto.remarks);
    await this.jobStatusSync.syncJobStatus(task.jobId);
    return this.findOne(taskId);
  }

  async findEmployeeWork(
    userId: number,
    status?: JobWorkTaskStatus,
  ): Promise<JobWorkTask[]> {
    const qb = this.taskRepo
      .createQueryBuilder('t')
      .leftJoinAndSelect('t.job', 'job')
      .leftJoinAndSelect('job.customer', 'customer')
      .leftJoinAndSelect('t.jobWorkType', 'jobWorkType')
      .where('t.assignedEmployeeId = :userId', { userId });
    if (status) qb.andWhere('t.status = :status', { status });
    qb.orderBy('t.updatedAt', 'DESC');
    return qb.getMany();
  }

  async findEmployeeWorkItem(
    taskId: number,
    userId: number,
  ): Promise<JobWorkTask> {
    const task = await this.findOne(taskId);
    if (task.assignedEmployeeId !== userId) {
      throw new ForbiddenException('Not assigned to this task');
    }
    return task;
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
import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';
import {
  AuthUserType,
  JobWorkTaskStatus,
  NotificationType,
  UserStatus,
} from '../../common/enums/index.js';
import { TaskManager } from '../task-managers/entities/task-manager.entity.js';
import { Job } from '../jobs/entities/job.entity.js';
import { JobsService } from '../jobs/jobs.service.js';
import { JobWorkType } from '../job-work-types/entities/job-work-type.entity.js';
import { JobAttachment } from '../job-attachments/entities/job-attachment.entity.js';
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
  taskManagerId: number;
  taskManager?: TaskManager | null;
  status: JobWorkTaskStatus;
  startedAt?: Date | null;
  completedAt?: Date | null;
  remarks?: string | null;
  assignedAt: Date;
};

export type JobWorkTaskWithAssignees = JobWorkTask & {
  assignedTaskManagers: TaskManager[];
  assignedTaskManagerIds: number[];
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
    @InjectRepository(TaskManager)
    private readonly taskManagerRepo: Repository<TaskManager>,
    @InjectRepository(JobAttachment)
    private readonly attachmentRepo: Repository<JobAttachment>,
    private readonly jobStatusSync: JobStatusSyncService,
    private readonly notifications: NotificationsService,
    @Inject(forwardRef(() => JobsService))
    private readonly jobsService: JobsService,
  ) {}

  async listByJob(jobId: number): Promise<JobWorkTaskWithAssignees[]> {
    await this.ensureJob(jobId);
    const tasks = await this.taskRepo.find({
      where: { jobId },
      relations: {
        jobWorkType: true,
        assignedTaskManager: true,
        assignments: { taskManager: true },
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
        assignedTaskManager: true,
        assignments: { taskManager: true },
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
    return this.assignTaskManagers(
      taskId,
      { taskManagerIds: [dto.taskManagerId], remarks: dto.remarks },
      admin,
    );
  }

  async assignTaskManagers(
    taskId: number,
    dto: AssignManyWorkTaskDto,
    admin: AuthUserPayload,
  ): Promise<JobWorkTaskWithAssignees> {
    const task = await this.findOne(taskId);
    const job = await this.ensureJob(task.jobId);
    const rawIds = Array.isArray(dto.taskManagerIds)
      ? dto.taskManagerIds
      : dto.taskManagerIds != null
        ? [dto.taskManagerIds]
        : [];
    const taskManagerIds = [
      ...new Set(rawIds.map((id) => Number(id))),
    ].filter((id) => Number.isInteger(id) && id > 0);

    if (taskManagerIds.length) {
      const managers = await this.taskManagerRepo.find({
        where: { id: In(taskManagerIds), status: UserStatus.ACTIVE },
      });
      if (managers.length !== taskManagerIds.length) {
        throw new BadRequestException(
          'One or more task managers are missing or inactive',
        );
      }
    }

    const active = await this.assignmentRepo.find({
      where: { jobWorkTaskId: taskId, unassignedAt: IsNull() },
    });
    const currentIds = active.map((a) => a.taskManagerId);
    const toRemove = active.filter(
      (a) => !taskManagerIds.includes(a.taskManagerId),
    );
    const toAdd = taskManagerIds.filter((id) => !currentIds.includes(id));

    for (const row of toRemove) {
      row.unassignedAt = new Date();
      await this.assignmentRepo.save(row);
    }

    for (const taskManagerId of toAdd) {
      await this.assignmentRepo.save(
        this.assignmentRepo.create({
          jobWorkTaskId: task.id,
          taskManagerId,
          assignedById: admin.sub,
          assignedAt: new Date(),
          status: JobWorkTaskStatus.PENDING,
          remarks: dto.remarks,
        }),
      );
      await this.notifications.create({
        userId: taskManagerId,
        userType: AuthUserType.TASK_MANAGER,
        jobId: job.id,
        jobWorkTaskId: task.id,
        title: 'New work assignment',
        message: `You have been assigned to ${task.jobWorkType?.name ?? 'a task'} on job ${job.jobNumber}`,
        notificationType: NotificationType.ASSIGNMENT,
      });
    }

    const primaryId = taskManagerIds[0] ?? null;
    // Update scalar FK only — avoid saving the loaded `assignments` relation,
    // which can soft-delete newly inserted rows.
    await this.taskRepo.update(task.id, {
      assignedTaskManagerId: primaryId,
      ...(dto.description !== undefined
        ? { description: dto.description.trim() || null }
        : {}),
    });

    await this.syncTaskStatusFromAssignees(task.id);
    await this.jobStatusSync.syncJobStatus(job.id);
    return this.findOne(taskId);
  }

  async reassign(
    taskId: number,
    dto: AssignWorkTaskDto,
    admin: AuthUserPayload,
  ): Promise<JobWorkTaskWithAssignees> {
    return this.assignTaskManagers(
      taskId,
      { taskManagerIds: [dto.taskManagerId], remarks: dto.remarks },
      admin,
    );
  }

  async assignmentHistory(taskId: number): Promise<JobWorkAssignment[]> {
    await this.findOne(taskId);
    return this.assignmentRepo.find({
      where: { jobWorkTaskId: taskId },
      relations: { taskManager: true, assignedBy: true },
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

    await this.writeHistory(
      task,
      old,
      JobWorkTaskStatus.PENDING,
      admin,
      'Reopened by admin',
    );
    await this.jobStatusSync.syncJobStatus(task.jobId);
    return this.findOne(taskId);
  }

  async updateTaskManagerRemarks(
    taskId: number,
    remarks: string,
    user: AuthUserPayload,
  ): Promise<JobWorkTaskWithAssignees> {
    const userId = Number(user.sub);
    const task = await this.findOne(taskId);
    await this.assertTaskManagerAssigned(task.id, userId);

    const note = remarks.trim();
    if (!note) {
      throw new BadRequestException('Remark is required');
    }

    task.remarks = note;
    await this.taskRepo.save(task);

    let assignment = await this.getActiveAssignment(task.id, userId);
    if (assignment) {
      assignment.remarks = note;
      await this.assignmentRepo.save(assignment);
    }

    return this.withTaskManagerView(await this.findOne(taskId), userId);
  }

  async updateTaskManagerTaskStatus(
    taskId: number,
    dto: EmployeeTaskStatusDto,
    user: AuthUserPayload,
  ): Promise<JobWorkTaskWithAssignees> {
    const userId = Number(user.sub);
    const task = await this.findOne(taskId);
    await this.assertTaskManagerAssigned(task.id, userId);

    // Only this Task Manager's assignment row may change — never other TMs.
    let assignment = await this.getActiveAssignment(task.id, userId);
    if (!assignment) {
      // Legacy single-assignee jobs: create a personal assignment for this TM.
      assignment = await this.assignmentRepo.save(
        this.assignmentRepo.create({
          jobWorkTaskId: task.id,
          taskManagerId: userId,
          assignedAt: new Date(),
          status: JobWorkTaskStatus.PENDING,
        }),
      );
    }

    const job = await this.ensureJob(task.jobId);
    const newStatus = dto.status;
    const oldStatus = assignment.status ?? JobWorkTaskStatus.PENDING;

    this.assertValidTransition(oldStatus, newStatus, dto.remarks);

    const isRework =
      oldStatus === JobWorkTaskStatus.COMPLETED &&
      newStatus === JobWorkTaskStatus.IN_PROGRESS;

    assignment.status = newStatus;
    if (newStatus === JobWorkTaskStatus.IN_PROGRESS) {
      if (!assignment.startedAt || isRework) {
        assignment.startedAt = new Date();
      }
      assignment.completedAt = null;
    }
    if (newStatus === JobWorkTaskStatus.COMPLETED) {
      assignment.completedAt = new Date();
    }
    if (dto.remarks) assignment.remarks = dto.remarks;
    await this.assignmentRepo.save(assignment);

    if (isRework || newStatus === JobWorkTaskStatus.COMPLETED) {
      const fresh = await this.taskRepo.findOne({ where: { id: task.id } });
      if (fresh) {
        if (isRework) {
          fresh.reworkRemarks = dto.remarks?.trim() || null;
          fresh.completedAt = null;
        }
        if (newStatus === JobWorkTaskStatus.COMPLETED && dto.remarks?.trim()) {
          fresh.remarks = dto.remarks.trim();
        }
        await this.taskRepo.save(fresh);
      }
    }

    await this.syncTaskStatusFromAssignees(task.id);
    await this.writeHistory(task, oldStatus, newStatus, user, dto.remarks);
    await this.jobStatusSync.syncJobStatus(job.id);
    return this.withTaskManagerView(await this.findOne(taskId), userId);
  }

  /** @deprecated Use updateTaskManagerTaskStatus */
  async updateEmployeeTaskStatus(
    taskId: number,
    dto: EmployeeTaskStatusDto,
    user: AuthUserPayload,
  ): Promise<JobWorkTaskWithAssignees> {
    return this.updateTaskManagerTaskStatus(taskId, dto, user);
  }

  async findTaskManagerWork(
    userId: number,
    status?: JobWorkTaskStatus,
  ): Promise<JobWorkTaskWithAssignees[]> {
    const qb = this.taskRepo
      .createQueryBuilder('t')
      .leftJoinAndSelect('t.job', 'job')
      .leftJoinAndSelect('job.customer', 'customer')
      .leftJoinAndSelect('t.jobWorkType', 'jobWorkType')
      .leftJoinAndSelect('t.assignedTaskManager', 'assignedTaskManager')
      .leftJoinAndSelect('t.assignments', 'assignments')
      .leftJoinAndSelect('assignments.taskManager', 'assignmentTaskManager')
      .where(
        `(t.assignedTaskManagerId = :userId OR EXISTS (
          SELECT 1 FROM job_work_assignments a
          WHERE a.job_work_task_id = t.id
            AND a.task_manager_id = :userId
            AND a.unassigned_at IS NULL
            AND a.deleted_at IS NULL
        ))`,
        { userId },
      );
    qb.orderBy('t.updatedAt', 'DESC');
    const tasks = await qb.getMany();
    const withAssignees = tasks.map((task) => this.withActiveAssignees(task));
    const enriched = await this.attachJobSummaryToTasks(withAssignees);
    const mapped = enriched.map((task) =>
      this.withTaskManagerView(task, userId),
    );
    if (!status) return mapped;
    return mapped.filter((task) => (task.myStatus ?? task.status) === status);
  }

  /**
   * All work types of a job, visible to a Task Manager who is assigned to at
   * least one of them. `isAssignedToMe` tells which ones this TM may update.
   */
  async findTaskManagerJobWork(
    jobId: number,
    userId: number,
  ): Promise<(JobWorkTaskWithAssignees & { isAssignedToMe: boolean })[]> {
    const uid = Number(userId);
    const tasks = await this.taskRepo.find({
      where: { jobId },
      relations: {
        job: { customer: true },
        jobWorkType: true,
        assignedTaskManager: true,
        assignments: { taskManager: true },
      },
      order: { sequence: 'ASC' },
    });
    const withAssignees = tasks.map((task) => this.withActiveAssignees(task));
    const enriched = await this.attachJobSummaryToTasks(withAssignees);

    // Documents uploaded against each work type (by admin or any task manager).
    const taskIds = enriched.map((t) => t.id);
    const workAttachments = taskIds.length
      ? await this.attachmentRepo.find({
          where: { jobId, jobWorkTaskId: In(taskIds) },
          order: { createdAt: 'DESC', id: 'DESC' },
        })
      : [];

    const result = enriched.map((task) => {
      const isAssignedToMe = task.assignedTaskManagerIds.some(
        (id) => Number(id) === uid,
      );
      const view = isAssignedToMe
        ? this.withTaskManagerView(task, uid)
        : Object.assign(task, { myStatus: undefined });
      return Object.assign(view, {
        isAssignedToMe,
        workAttachments: workAttachments.filter(
          (a) => a.jobWorkTaskId === task.id,
        ),
      });
    });

    if (!result.some((t) => t.isAssignedToMe)) {
      throw new ForbiddenException('Not assigned to this job');
    }
    return result;
  }

  async findTaskManagerWorkItem(
    taskId: number,
    userId: number,
  ): Promise<JobWorkTaskWithAssignees> {
    const task = await this.findOne(taskId);
    await this.assertTaskManagerAssigned(task.id, userId);
    const [enriched] = await this.attachJobSummaryToTasks([task]);
    return this.withTaskManagerView(enriched, userId);
  }

  private async attachJobSummaryToTasks(
    tasks: JobWorkTaskWithAssignees[],
  ): Promise<JobWorkTaskWithAssignees[]> {
    const jobIds = [
      ...new Set(
        tasks
          .map((task) => task.jobId)
          .filter((id): id is number => Number.isInteger(id) && id > 0),
      ),
    ];
    if (!jobIds.length) return tasks;

    const jobMap = new Map<number, Awaited<ReturnType<JobsService['findOne']>>>();
    await Promise.all(
      jobIds.map(async (jobId) => {
        try {
          jobMap.set(jobId, await this.jobsService.findOne(jobId));
        } catch {
          // Job may be missing; leave task.job as-is.
        }
      }),
    );

    return tasks.map((task) => {
      const fullJob = jobMap.get(task.jobId);
      if (!fullJob) return task;
      const job = Object.assign(task.job ?? ({} as Job), {
        id: fullJob.id,
        jobNumber: fullJob.jobNumber,
        title: fullJob.title,
        description: fullJob.description,
        customer: fullJob.customer ?? task.job?.customer,
        attachmentSummary: fullJob.attachmentSummary,
        attachments: fullJob.attachmentSummary?.attachments ?? [],
      });
      return Object.assign(task, { job });
    });
  }

  /** @deprecated Use findTaskManagerWork */
  async findEmployeeWork(
    userId: number,
    status?: JobWorkTaskStatus,
  ): Promise<JobWorkTaskWithAssignees[]> {
    return this.findTaskManagerWork(userId, status);
  }

  /** @deprecated Use findTaskManagerWorkItem */
  async findEmployeeWorkItem(
    taskId: number,
    userId: number,
  ): Promise<JobWorkTaskWithAssignees> {
    return this.findTaskManagerWorkItem(taskId, userId);
  }

  private withActiveAssignees(task: JobWorkTask): JobWorkTaskWithAssignees {
    const active = (task.assignments ?? []).filter((a) => !a.unassignedAt);
    const assignees: TaskAssigneeStatus[] = active.map((a) => ({
      assignmentId: a.id,
      taskManagerId: a.taskManagerId,
      taskManager: a.taskManager,
      status: a.status ?? JobWorkTaskStatus.PENDING,
      startedAt: a.startedAt,
      completedAt: a.completedAt,
      remarks: a.remarks,
      assignedAt: a.assignedAt,
    }));

    if (
      !assignees.length &&
      task.assignedTaskManagerId &&
      task.assignedTaskManager
    ) {
      assignees.push({
        assignmentId: 0,
        taskManagerId: task.assignedTaskManagerId,
        taskManager: task.assignedTaskManager,
        status: task.status ?? JobWorkTaskStatus.PENDING,
        startedAt: task.startedAt,
        completedAt: task.completedAt,
        remarks: task.remarks,
        assignedAt: task.updatedAt,
      });
    }

    return Object.assign(task, {
      assignees,
      assignedTaskManagers: assignees
        .map((a) => a.taskManager)
        .filter((tm): tm is TaskManager => !!tm),
      assignedTaskManagerIds: assignees.map((a) => a.taskManagerId),
    });
  }

  private withTaskManagerView(
    task: JobWorkTaskWithAssignees,
    userId: number,
  ): JobWorkTaskWithAssignees {
    const uid = Number(userId);
    const mine = task.assignees?.find(
      (a) => Number(a.taskManagerId) === uid,
    );
    // Prefer own assignment status only — do not fall back to overall task
    // status (that reflects other Task Managers and would leak their progress).
    const myStatus = mine?.status ?? JobWorkTaskStatus.PENDING;
    return Object.assign(task, {
      myStatus,
      // Keep aggregate task.status for admin; portal UI should use myStatus.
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
    if (nextStatus === JobWorkTaskStatus.IN_PROGRESS && !task.startedAt) {
      task.startedAt = new Date();
    }
    if (nextStatus === JobWorkTaskStatus.COMPLETED) {
      task.completedAt = new Date();
    } else {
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
        taskManagerId: Number(userId),
        unassignedAt: IsNull(),
      },
    });
  }

  private async assertTaskManagerAssigned(
    taskId: number,
    userId: number,
  ): Promise<void> {
    const uid = Number(userId);
    const active = await this.getActiveAssignment(taskId, uid);
    if (active) return;

    const task = await this.taskRepo.findOne({ where: { id: taskId } });
    if (Number(task?.assignedTaskManagerId) === uid) return;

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
      [JobWorkTaskStatus.COMPLETED]: [JobWorkTaskStatus.IN_PROGRESS],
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

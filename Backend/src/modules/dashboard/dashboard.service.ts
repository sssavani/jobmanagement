import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { JobStatus, JobWorkTaskStatus } from '../../common/enums/index.js';
import { Customer } from '../customers/entities/customer.entity.js';
import { Employee } from '../employees/entities/employee.entity.js';
import { Job } from '../jobs/entities/job.entity.js';
import { JobWorkAssignment } from '../job-work-tasks/entities/job-work-assignment.entity.js';
import { JobWorkTask } from '../job-work-tasks/entities/job-work-task.entity.js';
import { TaskManager } from '../task-managers/entities/task-manager.entity.js';
import { calculateJobProgress } from '../../common/utils/job-progress.util.js';
import type { AuthUserPayload } from '../auth/interfaces/auth-user.interface.js';
import { AuthUserType } from '../../common/enums/index.js';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Job) private readonly jobRepo: Repository<Job>,
    @InjectRepository(Employee)
    private readonly employeeRepo: Repository<Employee>,
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
    @InjectRepository(JobWorkTask)
    private readonly taskRepo: Repository<JobWorkTask>,
    @InjectRepository(JobWorkAssignment)
    private readonly assignmentRepo: Repository<JobWorkAssignment>,
    @InjectRepository(TaskManager)
    private readonly taskManagerRepo: Repository<TaskManager>,
  ) {}

  async adminStats() {
    const totalJobs = await this.jobRepo.count();
    const byStatus = await this.jobRepo
      .createQueryBuilder('j')
      .select('j.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('j.status')
      .getRawMany<{ status: JobStatus; count: string }>();

    const jobsByStatus = byStatus.map((r) => ({
      status: r.status,
      count: Number(r.count),
    }));
    const statusCount = (status: JobStatus) =>
      jobsByStatus.find((s) => s.status === status)?.count ?? 0;

    const totalCustomers = await this.customerRepo.count();
    const totalTaskManagers = await this.taskManagerRepo.count();
    const today = new Date().toISOString().slice(0, 10);
    const overdueJobs = await this.jobRepo
      .createQueryBuilder('j')
      .where('j.dueDate IS NOT NULL')
      .andWhere('j.dueDate < :today', { today })
      .andWhere('j.status NOT IN (:...closed)', {
        closed: [JobStatus.COMPLETED, JobStatus.CANCELLED],
      })
      .getCount();

    const workTypeByStatusRaw = await this.taskRepo
      .createQueryBuilder('t')
      .select('t.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('t.status')
      .getRawMany<{ status: JobWorkTaskStatus; count: string }>();

    const workTypesByStatus = workTypeByStatusRaw.map((r) => ({
      status: r.status,
      count: Number(r.count),
    }));
    const workTypeCount = (status: JobWorkTaskStatus) =>
      workTypesByStatus.find((s) => s.status === status)?.count ?? 0;

    const jobs = await this.jobRepo.find({
      order: { updatedAt: 'DESC' },
      relations: { customer: true },
    });
    const jobProgress = await Promise.all(
      jobs.map(async (job) => {
        const tasks = await this.taskRepo.find({
          where: { jobId: job.id },
          select: { status: true },
        });
        return {
          jobId: job.id,
          jobNumber: job.jobNumber,
          title: job.title,
          customerName: job.customer?.customerName ?? null,
          companyName: job.customer?.companyName ?? null,
          status: job.status,
          progress: calculateJobProgress(tasks),
        };
      }),
    );

    return {
      totalJobs,
      jobsByStatus,
      totalCustomers,
      totalTaskManagers,
      pendingJobs: statusCount(JobStatus.PENDING),
      inProgressJobs: statusCount(JobStatus.IN_PROGRESS),
      completedJobs: statusCount(JobStatus.COMPLETED),
      overdueJobs,
      workTypesByStatus,
      pendingWorkTypes: workTypeCount(JobWorkTaskStatus.PENDING),
      inProgressWorkTypes: workTypeCount(JobWorkTaskStatus.IN_PROGRESS),
      completedWorkTypes: workTypeCount(JobWorkTaskStatus.COMPLETED),
      jobWiseProgress: jobProgress,
    };
  }

  async employeeStats(user: AuthUserPayload) {
    if (
      user.userType !== AuthUserType.TASK_MANAGER &&
      user.userType !== AuthUserType.EMPLOYEE
    ) {
      return { message: 'Task manager context required' };
    }

    const userId = Number(user.sub);

    // Count by this user's own assignment status (My work), not overall task status.
    const assignmentCounts = await this.assignmentRepo
      .createQueryBuilder('a')
      .select('a.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .where('a.taskManagerId = :userId', { userId })
      .andWhere('a.unassignedAt IS NULL')
      .groupBy('a.status')
      .getRawMany<{ status: JobWorkTaskStatus | null; count: string }>();

    const byStatus = new Map<JobWorkTaskStatus, number>();
    for (const row of assignmentCounts) {
      const status = row.status ?? JobWorkTaskStatus.PENDING;
      byStatus.set(status, (byStatus.get(status) ?? 0) + Number(row.count));
    }

    // Legacy: assigned on task but no assignment row yet.
    const legacyTasks = await this.taskRepo.find({
      where: { assignedTaskManagerId: userId },
      select: { id: true, status: true },
    });
    if (legacyTasks.length) {
      const activeAssignmentTaskIds = new Set(
        (
          await this.assignmentRepo.find({
            where: {
              taskManagerId: userId,
              unassignedAt: IsNull(),
            },
            select: { jobWorkTaskId: true },
          })
        ).map((a) => a.jobWorkTaskId),
      );
      for (const task of legacyTasks) {
        if (activeAssignmentTaskIds.has(task.id)) continue;
        const status = task.status ?? JobWorkTaskStatus.PENDING;
        byStatus.set(status, (byStatus.get(status) ?? 0) + 1);
      }
    }

    return {
      workByStatus: [...byStatus.entries()].map(([status, count]) => ({
        status,
        count,
      })),
    };
  }
}
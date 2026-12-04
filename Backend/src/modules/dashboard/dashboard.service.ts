import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JobStatus, JobWorkTaskStatus } from '../../common/enums/index.js';
import { Customer } from '../customers/entities/customer.entity.js';
import { Employee } from '../employees/entities/employee.entity.js';
import { Job } from '../jobs/entities/job.entity.js';
import { JobWorkTask } from '../job-work-tasks/entities/job-work-task.entity.js';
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
  ) {}

  async adminStats() {
    const totalJobs = await this.jobRepo.count();
    const byStatus = await this.jobRepo
      .createQueryBuilder('j')
      .select('j.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('j.status')
      .getRawMany<{ status: JobStatus; count: string }>();

    const totalEmployees = await this.employeeRepo.count();
    const totalCustomers = await this.customerRepo.count();
    const today = new Date().toISOString().slice(0, 10);
    const overdueJobs = await this.jobRepo
      .createQueryBuilder('j')
      .where('j.dueDate IS NOT NULL')
      .andWhere('j.dueDate < :today', { today })
      .andWhere('j.status NOT IN (:...closed)', {
        closed: [JobStatus.COMPLETED, JobStatus.CANCELLED],
      })
      .getCount();

    const employeePending = await this.taskRepo
      .createQueryBuilder('t')
      .select('t.assignedEmployeeId', 'employeeId')
      .addSelect('COUNT(*)', 'pending')
      .where('t.status IN (:...st)', {
        st: [JobWorkTaskStatus.PENDING, JobWorkTaskStatus.IN_PROGRESS],
      })
      .andWhere('t.assignedEmployeeId IS NOT NULL')
      .groupBy('t.assignedEmployeeId')
      .getRawMany();

    const jobs = await this.jobRepo.find({ take: 20, order: { id: 'DESC' } });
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
          progress: calculateJobProgress(tasks),
        };
      }),
    );

    return {
      totalJobs,
      jobsByStatus: byStatus.map((r) => ({
        status: r.status,
        count: Number(r.count),
      })),
      totalEmployees,
      totalCustomers,
      overdueJobs,
      employeeWisePending: employeePending.map((r) => ({
        employeeId: Number(r.employeeId),
        pending: Number(r.pending),
      })),
      jobWiseProgress: jobProgress,
    };
  }

  async employeeStats(user: AuthUserPayload) {
    if (user.userType !== AuthUserType.EMPLOYEE) {
      return { message: 'Employee context required' };
    }
    const counts = await this.taskRepo
      .createQueryBuilder('t')
      .select('t.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .where('t.assignedEmployeeId = :id', { id: user.sub })
      .groupBy('t.status')
      .getRawMany();

    return {
      workByStatus: counts.map((r) => ({
        status: r.status,
        count: Number(r.count),
      })),
    };
  }
}
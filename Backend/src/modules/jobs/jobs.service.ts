import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  buildPaginatedResult,
  PaginatedResult,
} from '../../common/dto/pagination.dto.js';
import {
  AuthUserType,
  JobStatus,
  JobWorkTaskStatus,
} from '../../common/enums/index.js';
import { generateJobNumber } from '../../common/utils/code-generator.util.js';
import { calculateJobProgress } from '../../common/utils/job-progress.util.js';
import { Customer } from '../customers/entities/customer.entity.js';
import { JobWorkType } from '../job-work-types/entities/job-work-type.entity.js';
import { JobWorkTask } from '../job-work-tasks/entities/job-work-task.entity.js';
import { JobWorkAssignment } from '../job-work-tasks/entities/job-work-assignment.entity.js';
import { JobAttachment } from '../job-attachments/entities/job-attachment.entity.js';
import { JobComment } from '../job-comments/entities/job-comment.entity.js';
import type { AuthUserPayload } from '../auth/interfaces/auth-user.interface.js';
import { Job } from './entities/job.entity.js';
import { CreateJobDto } from './dto/create-job.dto.js';
import { UpdateJobDto } from './dto/update-job.dto.js';
import { JobQueryDto } from './dto/job-query.dto.js';

@Injectable()
export class JobsService {
  constructor(
    @InjectRepository(Job) private readonly jobRepo: Repository<Job>,
    @InjectRepository(JobWorkTask)
    private readonly taskRepo: Repository<JobWorkTask>,
    @InjectRepository(JobWorkAssignment)
    private readonly assignmentRepo: Repository<JobWorkAssignment>,
    @InjectRepository(JobWorkType)
    private readonly workTypeRepo: Repository<JobWorkType>,
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
    @InjectRepository(JobAttachment)
    private readonly attachmentRepo: Repository<JobAttachment>,
    @InjectRepository(JobComment)
    private readonly commentRepo: Repository<JobComment>,
  ) {}

  async findAll(query: JobQueryDto): Promise<PaginatedResult<Job & { progress?: number }>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = (query.sortOrder ?? 'DESC').toUpperCase() as
      | 'ASC'
      | 'DESC';

    const qb = this.jobRepo
      .createQueryBuilder('job')
      .leftJoinAndSelect('job.customer', 'customer');

    if (query.status) {
      qb.andWhere('job.status = :status', { status: query.status });
    }
    if (query.priority) {
      qb.andWhere('job.priority = :priority', { priority: query.priority });
    }
    if (query.customerId) {
      qb.andWhere('job.customerId = :customerId', {
        customerId: query.customerId,
      });
    }
    if (query.search) {
      qb.andWhere(
        '(job.title LIKE :s OR job.jobNumber LIKE :s OR customer.customerName LIKE :s)',
        { s: `%${query.search}%` },
      );
    }

    qb.orderBy(`job.${sortBy}`, sortOrder)
      .skip((page - 1) * limit)
      .take(limit);

    const [jobs, total] = await qb.getManyAndCount();
    const withProgress = await Promise.all(
      jobs.map(async (job) => {
        const tasks = await this.taskRepo.find({
          where: { jobId: job.id },
          select: { id: true, status: true, assignedTaskManagerId: true },
        });
        const assignedTaskCount = tasks.filter(
          (t) => t.assignedTaskManagerId != null,
        ).length;
        return {
          ...job,
          progress: calculateJobProgress(tasks),
          assignedTaskCount,
          canDelete: true,
        };
      }),
    );
    return buildPaginatedResult(withProgress, total, page, limit);
  }

  async findOne(id: number) {
    const job = await this.jobRepo.findOne({
      where: { id },
      relations: {
        customer: true,
        workTasks: { jobWorkType: true },
        attachments: true,
      },
    });
    if (!job) throw new NotFoundException('Job not found');
    const progress = calculateJobProgress(job.workTasks ?? []);
    const attachments = [...(job.attachments ?? [])]
      .filter((a) => a.jobWorkTaskId == null)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() ||
          b.id - a.id,
      );
    const attachmentSummary = {
      count: attachments.length,
      attachments,
    };
    return {
      ...job,
      progress,
      attachmentSummary,
    };
  }

  private async assertUniqueTitle(title: string, excludeId?: number) {
    const normalized = title.trim();
    if (!normalized) {
      throw new BadRequestException('Title is required');
    }
    const qb = this.jobRepo
      .createQueryBuilder('job')
      .withDeleted()
      .where('LOWER(job.title) = LOWER(:title)', { title: normalized });
    if (excludeId) {
      qb.andWhere('job.id != :excludeId', { excludeId });
    }
    const dup = await qb.getOne();
    if (dup) {
      throw new ConflictException('Job title already exists');
    }
    return normalized;
  }

  async create(dto: CreateJobDto, user: AuthUserPayload): Promise<Job> {
    const customer = await this.customerRepo.findOne({
      where: { id: dto.customerId },
    });
    if (!customer) throw new NotFoundException('Customer not found');

    const title = await this.assertUniqueTitle(dto.title);

    const workTypes = await this.workTypeRepo.find({
      where: { id: In(dto.workTypeIds), isActive: true },
    });
    if (workTypes.length !== dto.workTypeIds.length) {
      throw new BadRequestException('One or more work types are invalid');
    }

    const jobNumber = await generateJobNumber(this.jobRepo);

    const job = await this.jobRepo.save(
      this.jobRepo.create({
        jobNumber,
        customerId: dto.customerId,
        title,
        description: dto.description,
        quantity: dto.quantity ?? 1,
        specifications: dto.specifications,
        priority: dto.priority,
        createdAt: new Date(dto.createdAt),
        startDate: dto.startDate,
        dueDate: dto.dueDate,
        status: JobStatus.PENDING,
        createdById:
          user.userType === AuthUserType.ADMIN ? user.sub : null,
      }),
    );

    const typeMap = new Map(workTypes.map((w) => [w.id, w]));
    const tasks = dto.workTypeIds.map((typeId) => {
      const wt = typeMap.get(typeId)!;
      return this.taskRepo.create({
        jobId: job.id,
        jobWorkTypeId: typeId,
        sequence: wt.sequence,
      });
    });
    await this.taskRepo.save(tasks);
    return this.findOne(job.id);
  }

  async update(id: number, dto: UpdateJobDto): Promise<Job> {
    const job = await this.jobRepo.findOne({ where: { id } });
    if (!job) throw new NotFoundException('Job not found');

    const {
      workTypeIds: _workTypeIds,
      customerId: _customerId,
      ...rest
    } = dto as UpdateJobDto & {
      workTypeIds?: number[];
      customerId?: number;
    };

    Object.assign(job, rest);

    if (rest.title !== undefined) {
      job.title = await this.assertUniqueTitle(rest.title, id);
    }

    await this.jobRepo.save(job);
    return this.findOne(id);
  }

  async remove(id: number): Promise<{ success: boolean }> {
    const job = await this.jobRepo.findOne({ where: { id } });
    if (!job) throw new NotFoundException('Job not found');

    const tasks = await this.taskRepo.find({ where: { jobId: id } });
    if (tasks.length) {
      const taskIds = tasks.map((t) => t.id);
      const assignments = await this.assignmentRepo.find({
        where: { jobWorkTaskId: In(taskIds) },
      });
      if (assignments.length) {
        await this.assignmentRepo.softRemove(assignments);
      }
      await this.taskRepo.softRemove(tasks);
    }

    const attachments = await this.attachmentRepo.find({ where: { jobId: id } });
    if (attachments.length) {
      await this.attachmentRepo.softRemove(attachments);
    }

    const comments = await this.commentRepo.find({ where: { jobId: id } });
    if (comments.length) {
      await this.commentRepo.softRemove(comments);
    }

    // Free unique title so a new job can reuse it after soft-delete.
    job.title = `${job.title}__deleted_${job.id}`;
    await this.jobRepo.save(job);
    await this.jobRepo.softRemove(job);
    return { success: true };
  }

  async findForCustomer(
    customerId: number,
    query: { page?: number; limit?: number; status?: JobStatus; search?: string },
  ) {
    return this.findAll({
      page: query.page,
      limit: query.limit,
      status: query.status,
      search: query.search,
      customerId,
    });
  }

  async findOneForCustomer(jobId: number, customerId: number) {
    const job = await this.jobRepo.findOne({
      where: { id: jobId },
      relations: {
        customer: true,
        workTasks: {
          jobWorkType: true,
          assignedTaskManager: true,
        },
        attachments: true,
      },
    });
    if (!job) throw new NotFoundException('Job not found');
    if (job.customerId !== customerId) {
      throw new ForbiddenException('You can only view your own jobs');
    }
    const workTasks = [...(job.workTasks ?? [])].sort(
      (a, b) => a.sequence - b.sequence,
    );
    const progress = calculateJobProgress(workTasks);
    return {
      ...job,
      progress,
      workTasks: workTasks.map((task) => ({
        id: task.id,
        sequence: task.sequence,
        status: task.status,
        startDate: task.startDate,
        dueDate: task.dueDate,
        startedAt: task.startedAt,
        completedAt: task.completedAt,
        remarks: task.remarks,
        reworkRemarks: task.reworkRemarks,
        jobWorkType: task.jobWorkType
          ? {
              id: task.jobWorkType.id,
              name: task.jobWorkType.name,
              code: task.jobWorkType.code,
              sequence: task.jobWorkType.sequence,
            }
          : null,
        assignedTaskManager: task.assignedTaskManager
          ? {
              id: task.assignedTaskManager.id,
              name: task.assignedTaskManager.name,
            }
          : null,
      })),
    };
  }

  async customerDashboard(customerId: number) {
    const jobs = await this.jobRepo.find({
      where: { customerId },
      select: { id: true, status: true },
    });
    const jobsByStatus = Object.values(JobStatus).map((status) => ({
      status,
      count: jobs.filter((j) => j.status === status).length,
    }));

    const tasks = await this.taskRepo
      .createQueryBuilder('t')
      .innerJoin('t.job', 'job')
      .where('job.customer_id = :customerId', { customerId })
      .select(['t.id', 't.status'])
      .getMany();

    const workByStatus = Object.values(JobWorkTaskStatus).map((status) => ({
      status,
      count: tasks.filter((t) => t.status === status).length,
    }));

    const remarkedTasks = await this.taskRepo
      .createQueryBuilder('t')
      .innerJoinAndSelect('t.job', 'job')
      .leftJoinAndSelect('t.jobWorkType', 'jobWorkType')
      .where('job.customer_id = :customerId', { customerId })
      .andWhere('t.remarks IS NOT NULL')
      .andWhere("TRIM(t.remarks) <> ''")
      .orderBy('t.updatedAt', 'DESC')
      .getMany();

    const workTypeRemarks = remarkedTasks.map((task) => ({
      taskId: task.id,
      jobId: task.jobId,
      jobNumber: task.job?.jobNumber ?? '',
      jobTitle: task.job?.title ?? '',
      workType: task.jobWorkType?.name ?? '—',
      remark: task.remarks?.trim() ?? '',
    }));

    return {
      totalJobs: jobs.length,
      jobsByStatus,
      totalWorkTasks: tasks.length,
      workByStatus,
      workTypeRemarks,
    };
  }
}
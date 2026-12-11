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
import { JobType } from '../job-types/entities/job-type.entity.js';
import { JobTypeOption } from '../job-types/entities/job-type-option.entity.js';
import type { AuthUserPayload } from '../auth/interfaces/auth-user.interface.js';
import { Job } from './entities/job.entity.js';
import { JobOptionValue } from './entities/job-option-value.entity.js';
import { JobTypeLink } from './entities/job-type-link.entity.js';
import {
  CreateJobDto,
  JobTypeEntryInputDto,
} from './dto/create-job.dto.js';
import { UpdateJobDto } from './dto/update-job.dto.js';
import { JobQueryDto } from './dto/job-query.dto.js';

@Injectable()
export class JobsService {
  constructor(
    @InjectRepository(Job) private readonly jobRepo: Repository<Job>,
    @InjectRepository(JobOptionValue)
    private readonly optionValueRepo: Repository<JobOptionValue>,
    @InjectRepository(JobTypeLink)
    private readonly jobTypeLinkRepo: Repository<JobTypeLink>,
    @InjectRepository(JobWorkTask)
    private readonly taskRepo: Repository<JobWorkTask>,
    @InjectRepository(JobWorkAssignment)
    private readonly assignmentRepo: Repository<JobWorkAssignment>,
    @InjectRepository(JobWorkType)
    private readonly workTypeRepo: Repository<JobWorkType>,
    @InjectRepository(JobType)
    private readonly jobTypeRepo: Repository<JobType>,
    @InjectRepository(JobTypeOption)
    private readonly jobTypeOptionRepo: Repository<JobTypeOption>,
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
        jobType: { options: true },
        jobTypeLinks: { jobType: { options: true } },
        optionValues: true,
        workTasks: { jobWorkType: true },
        attachments: true,
      },
    });
    if (!job) throw new NotFoundException('Job not found');
    const progress = calculateJobProgress(job.workTasks ?? []);
    const attachmentSummary = {
      count: job.attachments?.length ?? 0,
      attachments: (job.attachments ?? []).slice(0, 5),
    };
    const optionValues = [...(job.optionValues ?? [])].sort(
      (a, b) => a.sequence - b.sequence || a.id - b.id,
    );
    const links = [...(job.jobTypeLinks ?? [])].sort(
      (a, b) => a.sequence - b.sequence || a.id - b.id,
    );
    const jobTypes = links.map((link, index) => {
      const typeOptions = [...(link.jobType?.options ?? [])].sort(
        (a, b) => a.sequence - b.sequence || a.id - b.id,
      );
      const values = optionValues.filter((v) =>
        v.jobTypeLinkId != null
          ? v.jobTypeLinkId === link.id
          : v.jobTypeId === link.jobTypeId &&
            // legacy fallback: assign by sequence order when link id missing
            Math.floor(v.sequence / 1000) === index,
      );
      return {
        linkId: link.id,
        id: link.jobTypeId,
        name: link.jobType?.name ?? '',
        sequence: link.sequence,
        options: typeOptions,
        optionValues: values,
      };
    });
    return {
      ...job,
      optionValues,
      jobTypeLinks: links,
      jobTypes,
      progress,
      attachmentSummary,
    };
  }

  private async buildOptionValuesForTypes(
    jobId: number,
    entries: JobTypeEntryInputDto[],
    links: { id: number; jobTypeId: number; sequence: number }[],
  ) {
    const built: JobOptionValue[] = [];
    for (const [index, entry] of entries.entries()) {
      const link = links[index];
      const options = await this.jobTypeOptionRepo.find({
        where: { jobTypeId: entry.jobTypeId },
        order: { sequence: 'ASC', id: 'ASC' },
      });
      const valueMap = new Map(
        (entry.optionValues ?? []).map((item) => [
          Number(item.optionId),
          item.value ?? '',
        ]),
      );
      for (const option of options) {
        built.push(
          this.optionValueRepo.create({
            jobId,
            jobTypeLinkId: link?.id ?? null,
            jobTypeId: entry.jobTypeId,
            jobTypeOptionId: option.id,
            label: option.label,
            value: String(valueMap.get(option.id) ?? ''),
            sequence: index * 1000 + option.sequence,
          }),
        );
      }
    }
    return built;
  }

  private async assertJobTypeEntries(entries: JobTypeEntryInputDto[]) {
    if (!entries?.length) {
      throw new BadRequestException('Job type is required');
    }
    const jobTypeIds = entries.map((entry) => Number(entry.jobTypeId));
    for (const jobTypeId of jobTypeIds) {
      if (!Number.isInteger(jobTypeId) || jobTypeId <= 0) {
        throw new BadRequestException('Job type is required');
      }
    }
    const uniqueIds = new Set(jobTypeIds);
    if (uniqueIds.size !== jobTypeIds.length) {
      throw new BadRequestException(
        'Each job type can only be used once per job',
      );
    }
    const found = await this.jobTypeRepo.find({
      where: { id: In([...uniqueIds]) },
    });
    if (found.length !== uniqueIds.size) {
      throw new BadRequestException('Job type is invalid');
    }
    return jobTypeIds;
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
    const jobTypeIds = await this.assertJobTypeEntries(dto.jobTypes);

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
        jobTypeId: jobTypeIds[0] ?? null,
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

    const savedLinks = await this.jobTypeLinkRepo.save(
      dto.jobTypes.map((entry, index) =>
        this.jobTypeLinkRepo.create({
          jobId: job.id,
          jobTypeId: entry.jobTypeId,
          sequence: index + 1,
        }),
      ),
    );
    const optionValues = await this.buildOptionValuesForTypes(
      job.id,
      dto.jobTypes,
      savedLinks,
    );
    if (optionValues.length) {
      await this.optionValueRepo.save(optionValues);
    }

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
      jobTypes,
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

    if (jobTypes !== undefined) {
      const jobTypeIds = await this.assertJobTypeEntries(jobTypes);
      job.jobTypeId = jobTypeIds[0] ?? null;

      const existingLinks = await this.jobTypeLinkRepo.find({
        where: { jobId: id },
      });
      if (existingLinks.length) {
        await this.jobTypeLinkRepo.softRemove(existingLinks);
      }
      const savedLinks = await this.jobTypeLinkRepo.save(
        jobTypes.map((entry, index) =>
          this.jobTypeLinkRepo.create({
            jobId: id,
            jobTypeId: entry.jobTypeId,
            sequence: index + 1,
          }),
        ),
      );

      const existingValues = await this.optionValueRepo.find({
        where: { jobId: id },
      });
      if (existingValues.length) {
        await this.optionValueRepo.softRemove(existingValues);
      }
      const built = await this.buildOptionValuesForTypes(
        id,
        jobTypes,
        savedLinks,
      );
      if (built.length) {
        await this.optionValueRepo.save(built);
      }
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

    const optionValues = await this.optionValueRepo.find({
      where: { jobId: id },
    });
    if (optionValues.length) {
      await this.optionValueRepo.softRemove(optionValues);
    }

    const links = await this.jobTypeLinkRepo.find({ where: { jobId: id } });
    if (links.length) {
      await this.jobTypeLinkRepo.softRemove(links);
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

    return {
      totalJobs: jobs.length,
      jobsByStatus,
      totalWorkTasks: tasks.length,
      workByStatus,
    };
  }
}
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { AuthUserType } from '../../common/enums/index.js';
import type { AuthUserPayload } from '../auth/interfaces/auth-user.interface.js';
import { Job } from '../jobs/entities/job.entity.js';
import { JobWorkAssignment } from '../job-work-tasks/entities/job-work-assignment.entity.js';
import { JobWorkTask } from '../job-work-tasks/entities/job-work-task.entity.js';
import { JobAttachment } from './entities/job-attachment.entity.js';

@Injectable()
export class JobAttachmentsService {
  constructor(
    @InjectRepository(JobAttachment)
    private readonly repo: Repository<JobAttachment>,
    @InjectRepository(Job) private readonly jobRepo: Repository<Job>,
    @InjectRepository(JobWorkTask)
    private readonly taskRepo: Repository<JobWorkTask>,
    @InjectRepository(JobWorkAssignment)
    private readonly assignmentRepo: Repository<JobWorkAssignment>,
    private readonly config: ConfigService,
  ) {}

  private storageRoot() {
    return this.config.get<string>('storage.localPath') ?? './uploads';
  }

  async listForJob(
    jobId: number,
    taskId?: number,
  ): Promise<JobAttachment[]> {
    const job = await this.jobRepo.findOne({ where: { id: jobId } });
    if (!job) throw new NotFoundException('Job not found');

    if (taskId != null) {
      const task = await this.taskRepo.findOne({
        where: { id: taskId, jobId },
      });
      if (!task) throw new NotFoundException('Work task not found');
      return this.repo.find({
        where: { jobId, jobWorkTaskId: taskId },
        order: { createdAt: 'DESC', id: 'DESC' },
      });
    }

    return this.repo.find({
      where: { jobId, jobWorkTaskId: IsNull() },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
  }

  async assertCanAccessJob(jobId: number, user: AuthUserPayload) {
    if (user.userType === AuthUserType.ADMIN) return;

    if (user.userType !== AuthUserType.TASK_MANAGER) {
      throw new ForbiddenException('Insufficient permissions');
    }

    const userId = Number(user.sub);
    const assigned = await this.assignmentRepo
      .createQueryBuilder('a')
      .innerJoin('a.jobWorkTask', 't')
      .where('t.job_id = :jobId', { jobId })
      .andWhere('a.task_manager_id = :userId', { userId })
      .andWhere('a.unassigned_at IS NULL')
      .andWhere('a.deleted_at IS NULL')
      .getOne();
    if (assigned) return;

    const legacy = await this.taskRepo.findOne({
      where: {
        jobId,
        assignedTaskManagerId: userId,
      },
    });
    if (legacy) return;

    throw new ForbiddenException('You are not assigned to this job');
  }

  private async assertAssignedToTask(taskId: number, userId: number) {
    const assigned = await this.assignmentRepo
      .createQueryBuilder('a')
      .where('a.job_work_task_id = :taskId', { taskId })
      .andWhere('a.task_manager_id = :userId', { userId })
      .andWhere('a.unassigned_at IS NULL')
      .andWhere('a.deleted_at IS NULL')
      .getOne();
    if (assigned) return;

    const legacy = await this.taskRepo.findOne({
      where: { id: taskId, assignedTaskManagerId: userId },
    });
    if (legacy) return;

    throw new ForbiddenException('You are not assigned to this work type');
  }

  async upload(
    jobId: number,
    file: Express.Multer.File,
    user: AuthUserPayload,
    jobWorkTaskId?: number | null,
  ): Promise<JobAttachment> {
    const job = await this.jobRepo.findOne({ where: { id: jobId } });
    if (!job) throw new NotFoundException('Job not found');

    let taskId: number | null = null;
    if (jobWorkTaskId != null) {
      const task = await this.taskRepo.findOne({
        where: { id: jobWorkTaskId, jobId },
        relations: { jobWorkType: true },
      });
      if (!task) throw new NotFoundException('Work task not found');
      if (!task.jobWorkType?.attachmentEnabled) {
        throw new BadRequestException(
          'Attachments are not enabled for this work type',
        );
      }

      if (user.userType === AuthUserType.TASK_MANAGER) {
        await this.assertAssignedToTask(task.id, Number(user.sub));
      } else if (user.userType !== AuthUserType.ADMIN) {
        throw new ForbiddenException('Insufficient permissions');
      }

      taskId = task.id;
    } else {
      if (user.userType !== AuthUserType.ADMIN) {
        throw new ForbiddenException(
          'Only admin can upload job-level attachments',
        );
      }
    }

    const basePath = this.storageRoot();
    const jobDir = path.join(basePath, 'jobs', String(jobId));
    await mkdir(jobDir, { recursive: true });

    const safeName = `${Date.now()}-${file.originalname.replace(/[^\w.\-]+/g, '_')}`;
    const absolutePath = path.join(jobDir, safeName);
    await writeFile(absolutePath, file.buffer);

    const relativePath = path.join('jobs', String(jobId), safeName);
    return this.repo.save(
      this.repo.create({
        jobId,
        jobWorkTaskId: taskId,
        fileName: file.originalname,
        filePath: relativePath.replace(/\\/g, '/'),
        mimeType: file.mimetype,
        fileSize: file.size,
        uploadedById: user.sub,
        uploadedByType: user.userType,
      }),
    );
  }

  async download(jobId: number, attachmentId: number) {
    const attachment = await this.repo.findOne({
      where: { id: attachmentId, jobId },
    });
    if (!attachment) throw new NotFoundException('Attachment not found');

    const absolutePath = path.join(
      process.cwd(),
      this.storageRoot(),
      attachment.filePath,
    );
    if (!existsSync(absolutePath)) {
      throw new NotFoundException('Attachment file not found on disk');
    }

    return {
      stream: createReadStream(absolutePath),
      fileName: attachment.fileName,
      mimeType: attachment.mimeType ?? 'application/octet-stream',
    };
  }
}

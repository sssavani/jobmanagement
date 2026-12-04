import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { AuthUserPayload } from '../auth/interfaces/auth-user.interface.js';
import { Job } from '../jobs/entities/job.entity.js';
import { JobAttachment } from './entities/job-attachment.entity.js';

@Injectable()
export class JobAttachmentsService {
  constructor(
    @InjectRepository(JobAttachment)
    private readonly repo: Repository<JobAttachment>,
    @InjectRepository(Job) private readonly jobRepo: Repository<Job>,
    private readonly config: ConfigService,
  ) {}

  async upload(
    jobId: number,
    file: Express.Multer.File,
    user: AuthUserPayload,
  ): Promise<JobAttachment> {
    const job = await this.jobRepo.findOne({ where: { id: jobId } });
    if (!job) throw new NotFoundException('Job not found');

    const basePath =
      this.config.get<string>('storage.localPath') ?? './uploads';
    const jobDir = path.join(basePath, 'jobs', String(jobId));
    await mkdir(jobDir, { recursive: true });

    const safeName = `${Date.now()}-${file.originalname.replace(/[^\w.\-]+/g, '_')}`;
    const absolutePath = path.join(jobDir, safeName);
    await writeFile(absolutePath, file.buffer);

    const relativePath = path.join('jobs', String(jobId), safeName);
    return this.repo.save(
      this.repo.create({
        jobId,
        fileName: file.originalname,
        filePath: relativePath.replace(/\\/g, '/'),
        mimeType: file.mimetype,
        fileSize: file.size,
        uploadedById: user.sub,
        uploadedByType: user.userType,
      }),
    );
  }
}
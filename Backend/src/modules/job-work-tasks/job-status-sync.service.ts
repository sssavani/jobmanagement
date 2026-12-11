import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JobStatus, JobWorkTaskStatus } from '../../common/enums/index.js';
import { Job } from '../jobs/entities/job.entity.js';
import { JobWorkTask } from './entities/job-work-task.entity.js';

@Injectable()
export class JobStatusSyncService {
  constructor(
    @InjectRepository(Job) private readonly jobRepo: Repository<Job>,
    @InjectRepository(JobWorkTask)
    private readonly taskRepo: Repository<JobWorkTask>,
  ) {}

  async syncJobStatus(jobId: number): Promise<void> {
    const tasks = await this.taskRepo.find({ where: { jobId } });
    if (!tasks.length) return;

    const allCompleted = tasks.every(
      (t) => t.status === JobWorkTaskStatus.COMPLETED,
    );
    const anyInProgress = tasks.some(
      (t) => t.status === JobWorkTaskStatus.IN_PROGRESS,
    );
    const anyOnHold = tasks.some(
      (t) => t.status === JobWorkTaskStatus.ON_HOLD,
    );

    let status = JobStatus.PENDING;
    if (allCompleted) {
      status = JobStatus.COMPLETED;
    } else if (anyInProgress) {
      status = JobStatus.IN_PROGRESS;
    } else if (anyOnHold) {
      status = JobStatus.ON_HOLD;
    } else {
      const anyStarted = tasks.some(
        (t) =>
          t.status !== JobWorkTaskStatus.PENDING ||
          t.assignedTaskManagerId != null,
      );
      if (anyStarted) status = JobStatus.IN_PROGRESS;
    }

    await this.jobRepo.update(jobId, { status });
  }
}
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Job } from '../jobs/entities/job.entity.js';
import { JobWorkAssignment } from '../job-work-tasks/entities/job-work-assignment.entity.js';
import { JobWorkTask } from '../job-work-tasks/entities/job-work-task.entity.js';
import { JobAttachment } from './entities/job-attachment.entity.js';
import { JobAttachmentsController } from './job-attachments.controller.js';
import { JobAttachmentsService } from './job-attachments.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      JobAttachment,
      Job,
      JobWorkTask,
      JobWorkAssignment,
    ]),
  ],
  controllers: [JobAttachmentsController],
  providers: [JobAttachmentsService],
})
export class JobAttachmentsModule {}
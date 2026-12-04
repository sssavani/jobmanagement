import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Job } from '../jobs/entities/job.entity.js';
import { JobAttachment } from './entities/job-attachment.entity.js';
import { JobAttachmentsController } from './job-attachments.controller.js';
import { JobAttachmentsService } from './job-attachments.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([JobAttachment, Job])],
  controllers: [JobAttachmentsController],
  providers: [JobAttachmentsService],
})
export class JobAttachmentsModule {}
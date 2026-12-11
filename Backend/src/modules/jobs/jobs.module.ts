import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Customer } from '../customers/entities/customer.entity.js';
import { JobAttachment } from '../job-attachments/entities/job-attachment.entity.js';
import { JobComment } from '../job-comments/entities/job-comment.entity.js';
import { JobWorkType } from '../job-work-types/entities/job-work-type.entity.js';
import { JobWorkTask } from '../job-work-tasks/entities/job-work-task.entity.js';
import { JobWorkAssignment } from '../job-work-tasks/entities/job-work-assignment.entity.js';
import { JobType } from '../job-types/entities/job-type.entity.js';
import { JobTypeOption } from '../job-types/entities/job-type-option.entity.js';
import { Job } from './entities/job.entity.js';
import { JobOptionValue } from './entities/job-option-value.entity.js';
import { JobTypeLink } from './entities/job-type-link.entity.js';
import { JobsController } from './jobs.controller.js';
import { JobsService } from './jobs.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Job,
      JobOptionValue,
      JobTypeLink,
      JobWorkTask,
      JobWorkAssignment,
      JobWorkType,
      JobType,
      JobTypeOption,
      Customer,
      JobComment,
      JobAttachment,
    ]),
  ],
  controllers: [JobsController],
  providers: [JobsService],
  exports: [JobsService],
})
export class JobsModule {}
import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TaskManager } from '../task-managers/entities/task-manager.entity.js';
import { Job } from '../jobs/entities/job.entity.js';
import { JobWorkType } from '../job-work-types/entities/job-work-type.entity.js';
import { JobAttachment } from '../job-attachments/entities/job-attachment.entity.js';
import { JobsModule } from '../jobs/jobs.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { JobWorkAssignment } from './entities/job-work-assignment.entity.js';
import { JobWorkStatusHistory } from './entities/job-work-status-history.entity.js';
import { JobWorkTask } from './entities/job-work-task.entity.js';
import { JobStatusSyncService } from './job-status-sync.service.js';
import { JobWorkTasksController } from './job-work-tasks.controller.js';
import { JobWorkTasksService } from './job-work-tasks.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      JobWorkTask,
      JobWorkAssignment,
      JobWorkStatusHistory,
      Job,
      JobWorkType,
      TaskManager,
      JobAttachment,
    ]),
    NotificationsModule,
    forwardRef(() => JobsModule),
  ],
  controllers: [JobWorkTasksController],
  providers: [JobWorkTasksService, JobStatusSyncService],
  exports: [JobWorkTasksService],
})
export class JobWorkTasksModule {}

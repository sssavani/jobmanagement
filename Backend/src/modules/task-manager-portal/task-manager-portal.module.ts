import { Module } from '@nestjs/common';
import { JobWorkTasksModule } from '../job-work-tasks/job-work-tasks.module.js';
import { TaskManagerPortalController } from './task-manager-portal.controller.js';

@Module({
  imports: [JobWorkTasksModule],
  controllers: [TaskManagerPortalController],
})
export class TaskManagerPortalModule {}

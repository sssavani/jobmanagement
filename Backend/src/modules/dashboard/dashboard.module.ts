import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Customer } from '../customers/entities/customer.entity.js';
import { Employee } from '../employees/entities/employee.entity.js';
import { Job } from '../jobs/entities/job.entity.js';
import { JobWorkAssignment } from '../job-work-tasks/entities/job-work-assignment.entity.js';
import { JobWorkTask } from '../job-work-tasks/entities/job-work-task.entity.js';
import { TaskManager } from '../task-managers/entities/task-manager.entity.js';
import { DashboardController } from './dashboard.controller.js';
import { DashboardService } from './dashboard.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Job,
      Employee,
      Customer,
      JobWorkTask,
      JobWorkAssignment,
      TaskManager,
    ]),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
import { Module } from '@nestjs/common';
import { JobWorkTasksModule } from '../job-work-tasks/job-work-tasks.module.js';
import { EmployeePortalController } from './employee-portal.controller.js';

@Module({
  imports: [JobWorkTasksModule],
  controllers: [EmployeePortalController],
})
export class EmployeePortalModule {}
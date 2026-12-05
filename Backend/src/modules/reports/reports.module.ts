import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Expense } from '../expenses/entities/expense.entity.js';
import { JobWorkAssignment } from '../job-work-tasks/entities/job-work-assignment.entity.js';
import { JobWorkTask } from '../job-work-tasks/entities/job-work-task.entity.js';
import { Job } from '../jobs/entities/job.entity.js';
import { StockItem } from '../stock/entities/stock-item.entity.js';
import { StockMovement } from '../stock/entities/stock-movement.entity.js';
import { ReportsController } from './reports.controller.js';
import { ReportsService } from './reports.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Job,
      JobWorkTask,
      JobWorkAssignment,
      Expense,
      StockItem,
      StockMovement,
    ]),
  ],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}

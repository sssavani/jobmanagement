import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Employee } from '../employees/entities/employee.entity.js';
import { ExpenseCategoriesModule } from '../expense-categories/expense-categories.module.js';
import { FinanceModule } from '../finance/finance.module.js';
import { Job } from '../jobs/entities/job.entity.js';
import { EmployeeExpensesController } from './employee-expenses.controller.js';
import { Expense } from './entities/expense.entity.js';
import { ExpensesController } from './expenses.controller.js';
import { ExpensesService } from './expenses.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Expense, Employee, Job]),
    FinanceModule,
    ExpenseCategoriesModule,
  ],
  controllers: [ExpensesController, EmployeeExpensesController],
  providers: [ExpensesService],
  exports: [ExpensesService],
})
export class ExpensesModule {}

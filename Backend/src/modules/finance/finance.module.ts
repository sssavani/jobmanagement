import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Employee } from '../employees/entities/employee.entity.js';
import { Expense } from '../expenses/entities/expense.entity.js';
import { EmployeeFinanceController } from './employee-finance.controller.js';
import { CashCredit } from './entities/cash-credit.entity.js';
import { CashReconciliation } from './entities/cash-reconciliation.entity.js';
import { CashReturn } from './entities/cash-return.entity.js';
import { FinanceController } from './finance.controller.js';
import { FinanceService } from './finance.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CashCredit,
      CashReturn,
      CashReconciliation,
      Expense,
      Employee,
    ]),
  ],
  controllers: [FinanceController, EmployeeFinanceController],
  providers: [FinanceService],
  exports: [FinanceService],
})
export class FinanceModule {}

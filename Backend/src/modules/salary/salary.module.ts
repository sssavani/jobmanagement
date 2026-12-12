import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Employee } from '../employees/entities/employee.entity.js';
import { Overtime } from '../overtime/entities/overtime.entity.js';
import { Attendance } from './entities/attendance.entity.js';
import { SalaryAdvance } from './entities/salary-advance.entity.js';
import { SalaryPayment } from './entities/salary-payment.entity.js';
import { EmployeeSalaryController } from './employee-salary.controller.js';
import { SalaryController } from './salary.controller.js';
import { SalaryService } from './salary.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Attendance,
      SalaryPayment,
      SalaryAdvance,
      Overtime,
      Employee,
    ]),
  ],
  controllers: [SalaryController, EmployeeSalaryController],
  providers: [SalaryService],
  exports: [SalaryService],
})
export class SalaryModule {}

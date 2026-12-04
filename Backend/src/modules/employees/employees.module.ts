import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsernameUniquenessModule } from '../../common/services/username-uniqueness.module.js';
import { JobWorkTask } from '../job-work-tasks/entities/job-work-task.entity.js';
import { Employee } from './entities/employee.entity.js';
import { EmployeesController } from './employees.controller.js';
import { EmployeesService } from './employees.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Employee, JobWorkTask]),
    UsernameUniquenessModule,
  ],
  controllers: [EmployeesController],
  providers: [EmployeesService],
  exports: [EmployeesService],
})
export class EmployeesModule {}
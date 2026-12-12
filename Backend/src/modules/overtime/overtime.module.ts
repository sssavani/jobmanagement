import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Employee } from '../employees/entities/employee.entity.js';
import { Overtime } from './entities/overtime.entity.js';
import { OvertimeController } from './overtime.controller.js';
import { OvertimeService } from './overtime.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Overtime, Employee])],
  controllers: [OvertimeController],
  providers: [OvertimeService],
})
export class OvertimeModule {}

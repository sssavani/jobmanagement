import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JobWorkTask } from '../job-work-tasks/entities/job-work-task.entity.js';
import { JobWorkType } from './entities/job-work-type.entity.js';
import { JobWorkTypesController } from './job-work-types.controller.js';
import { JobWorkTypesService } from './job-work-types.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([JobWorkType, JobWorkTask])],
  controllers: [JobWorkTypesController],
  providers: [JobWorkTypesService],
  exports: [JobWorkTypesService],
})
export class JobWorkTypesModule {}

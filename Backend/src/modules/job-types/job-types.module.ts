import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JobType } from './entities/job-type.entity.js';
import { JobTypeOption } from './entities/job-type-option.entity.js';
import { JobTypesController } from './job-types.controller.js';
import { JobTypesService } from './job-types.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([JobType, JobTypeOption])],
  controllers: [JobTypesController],
  providers: [JobTypesService],
  exports: [JobTypesService],
})
export class JobTypesModule {}
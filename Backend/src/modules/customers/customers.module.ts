import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsernameUniquenessModule } from '../../common/services/username-uniqueness.module.js';
import { Customer } from './entities/customer.entity.js';
import { Job } from '../jobs/entities/job.entity.js';
import { CustomersController } from './customers.controller.js';
import { CustomersService } from './customers.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Customer, Job]), UsernameUniquenessModule],
  controllers: [CustomersController],
  providers: [CustomersService],
  exports: [CustomersService],
})
export class CustomersModule {}
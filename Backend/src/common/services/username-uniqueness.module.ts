import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminUser } from '../../modules/admin-users/entities/admin-user.entity.js';
import { Customer } from '../../modules/customers/entities/customer.entity.js';
import { TaskManager } from '../../modules/task-managers/entities/task-manager.entity.js';
import { UsernameUniquenessService } from './username-uniqueness.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([AdminUser, TaskManager, Customer])],
  providers: [UsernameUniquenessService],
  exports: [UsernameUniquenessService],
})
export class UsernameUniquenessModule {}
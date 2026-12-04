import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminUser } from '../../modules/admin-users/entities/admin-user.entity.js';
import { Customer } from '../../modules/customers/entities/customer.entity.js';
import { Employee } from '../../modules/employees/entities/employee.entity.js';
import { UsernameUniquenessService } from './username-uniqueness.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([AdminUser, Employee, Customer])],
  providers: [UsernameUniquenessService],
  exports: [UsernameUniquenessService],
})
export class UsernameUniquenessModule {}

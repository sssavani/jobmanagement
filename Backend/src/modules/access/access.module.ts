import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminUser } from '../admin-users/entities/admin-user.entity.js';
import { AccessController } from './access.controller.js';
import { AccessService } from './access.service.js';
import { DepartmentPrivilege } from './entities/department-privilege.entity.js';
import { Department } from './entities/department.entity.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Department, DepartmentPrivilege, AdminUser]),
  ],
  controllers: [AccessController],
  providers: [AccessService],
  exports: [AccessService, TypeOrmModule],
})
export class AccessModule {}

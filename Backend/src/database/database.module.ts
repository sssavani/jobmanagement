import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccessModule } from '../modules/access/access.module.js';
import { AdminUser } from '../modules/admin-users/entities/admin-user.entity.js';
import { ExpenseCategoryEntity } from '../modules/expense-categories/entities/expense-category.entity.js';
import { JobWorkType } from '../modules/job-work-types/entities/job-work-type.entity.js';
import { Role } from '../modules/roles/entities/role.entity.js';
import { DatabaseSeedService } from './database-seed.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Role,
      JobWorkType,
      AdminUser,
      ExpenseCategoryEntity,
    ]),
    AccessModule,
  ],
  providers: [DatabaseSeedService],
})
export class DatabaseModule {}
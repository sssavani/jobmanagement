import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsernameUniquenessModule } from '../../common/services/username-uniqueness.module.js';
import { Role } from '../roles/entities/role.entity.js';
import { AdminUser } from './entities/admin-user.entity.js';
import { AdminUsersController } from './admin-users.controller.js';
import { AdminUsersService } from './admin-users.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([AdminUser, Role]),
    UsernameUniquenessModule,
  ],
  controllers: [AdminUsersController],
  providers: [AdminUsersService],
  exports: [AdminUsersService],
})
export class AdminUsersModule {}
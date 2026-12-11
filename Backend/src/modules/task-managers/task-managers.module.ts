import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsernameUniquenessModule } from '../../common/services/username-uniqueness.module.js';
import { TaskManager } from './entities/task-manager.entity.js';
import { TaskManagersController } from './task-managers.controller.js';
import { TaskManagersService } from './task-managers.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([TaskManager]),
    UsernameUniquenessModule,
  ],
  controllers: [TaskManagersController],
  providers: [TaskManagersService],
  exports: [TaskManagersService, TypeOrmModule],
})
export class TaskManagersModule {}
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../../common/decorators/require-permission.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole } from '../../common/enums/index.js';
import { TaskManagersService } from './task-managers.service.js';
import { CreateTaskManagerDto } from './dto/create-task-manager.dto.js';
import { UpdateTaskManagerDto } from './dto/update-task-manager.dto.js';
import { TaskManagerQueryDto } from './dto/task-manager-query.dto.js';

@ApiTags('task-managers')
@ApiBearerAuth()
@Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
@Controller('task-managers')
export class TaskManagersController {
  constructor(private readonly service: TaskManagersService) {}

  @Get()
  @RequirePermission('task_manager.view')
  findAll(@Query() query: TaskManagerQueryDto) {
    return this.service.findAll(query);
  }

  @Post()
  @RequirePermission('task_manager.add')
  create(@Body() dto: CreateTaskManagerDto) {
    return this.service.create(dto);
  }

  @Get(':id')
  @RequirePermission('task_manager.view')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @RequirePermission(
    'task_manager.update',
    'task_manager.deactivate',
    'task_manager.reset_pwd',
  )
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTaskManagerDto,
  ) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @RequirePermission('task_manager.delete')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}

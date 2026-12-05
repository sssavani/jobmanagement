import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { UserRole } from '../../common/enums/index.js';
import type { AuthUserPayload } from '../auth/interfaces/auth-user.interface.js';
import { JobWorkTasksService } from './job-work-tasks.service.js';
import { UpdateWorkTaskDto } from './dto/update-work-task.dto.js';
import { AssignWorkTaskDto } from './dto/assign-work-task.dto.js';
import { AssignManyWorkTaskDto } from './dto/assign-many-work-task.dto.js';
import { CreateWorkTaskDto } from './dto/create-work-task.dto.js';

@ApiTags('job-work-tasks')
@ApiBearerAuth()
@Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
@Controller()
export class JobWorkTasksController {
  constructor(private readonly service: JobWorkTasksService) {}

  @Get('jobs/:jobId/work-tasks')
  listByJob(@Param('jobId', ParseIntPipe) jobId: number) {
    return this.service.listByJob(jobId);
  }

  @Post('jobs/:jobId/work-tasks')
  addToJob(
    @Param('jobId', ParseIntPipe) jobId: number,
    @Body() dto: CreateWorkTaskDto,
  ) {
    return this.service.addToJob(jobId, dto);
  }

  @Patch('job-work-tasks/:id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateWorkTaskDto,
  ) {
    return this.service.update(id, dto);
  }

  @Post('job-work-tasks/:id/assign')
  assign(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AssignWorkTaskDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.assign(id, dto, user);
  }

  @Post('job-work-tasks/:id/assign-employees')
  assignEmployees(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AssignManyWorkTaskDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.assignEmployees(id, dto, user);
  }

  @Post('job-work-tasks/:id/reassign')
  reassign(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AssignWorkTaskDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.reassign(id, dto, user);
  }

  @Get('job-work-tasks/:id/assignment-history')
  assignmentHistory(@Param('id', ParseIntPipe) id: number) {
    return this.service.assignmentHistory(id);
  }

  @Get('job-work-tasks/:id/status-history')
  statusHistory(@Param('id', ParseIntPipe) id: number) {
    return this.service.statusHistory(id);
  }

  @Patch('job-work-tasks/:id/reopen')
  reopen(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.reopen(id, user);
  }
}
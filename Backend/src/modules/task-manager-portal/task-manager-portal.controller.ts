import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { UserRole, JobWorkTaskStatus } from '../../common/enums/index.js';
import type { AuthUserPayload } from '../auth/interfaces/auth-user.interface.js';
import { JobWorkTasksService } from '../job-work-tasks/job-work-tasks.service.js';
import { EmployeeTaskStatusDto } from '../job-work-tasks/dto/employee-status.dto.js';
import { TaskManagerRemarksDto } from '../job-work-tasks/dto/task-manager-remarks.dto.js';

@ApiTags('task-manager')
@ApiBearerAuth()
@Roles(UserRole.TASK_MANAGER)
@Controller('task-manager')
export class TaskManagerPortalController {
  constructor(private readonly tasks: JobWorkTasksService) {}

  @Get('my-work')
  myWork(
    @CurrentUser() user: AuthUserPayload,
    @Query('status') status?: JobWorkTaskStatus,
  ) {
    return this.tasks.findTaskManagerWork(user.sub, status);
  }

  @Get('my-work/jobs/:jobId')
  myWorkJob(
    @Param('jobId', ParseIntPipe) jobId: number,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.tasks.findTaskManagerJobWork(jobId, user.sub);
  }

  @Get('my-work/:id')
  myWorkItem(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.tasks.findTaskManagerWorkItem(id, user.sub);
  }

  @Patch('my-work/:id/status')
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: EmployeeTaskStatusDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.tasks.updateTaskManagerTaskStatus(id, dto, user);
  }

  @Patch('my-work/:id/remarks')
  updateRemarks(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: TaskManagerRemarksDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.tasks.updateTaskManagerRemarks(id, dto.remarks, user);
  }
}

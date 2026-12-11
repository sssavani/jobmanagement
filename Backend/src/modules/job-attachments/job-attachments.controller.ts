import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import multer from 'multer';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../../common/decorators/require-permission.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { UserRole } from '../../common/enums/index.js';
import type { AuthUserPayload } from '../auth/interfaces/auth-user.interface.js';
import { JobAttachmentsService } from './job-attachments.service.js';

@ApiTags('job-attachments')
@ApiBearerAuth()
@Controller('jobs/:id/attachments')
export class JobAttachmentsController {
  constructor(private readonly service: JobAttachmentsService) {}

  @Get()
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.TASK_MANAGER)
  async list(
    @Param('id', ParseIntPipe) jobId: number,
    @CurrentUser() user: AuthUserPayload,
    @Query('taskId') taskIdRaw?: string,
  ) {
    await this.service.assertCanAccessJob(jobId, user);
    const taskId =
      taskIdRaw != null && taskIdRaw !== ''
        ? Number(taskIdRaw)
        : undefined;
    if (taskId != null && Number.isNaN(taskId)) {
      throw new BadRequestException('Invalid taskId');
    }
    return this.service.listForJob(jobId, taskId);
  }

  @Post()
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.TASK_MANAGER)
  @RequirePermission('job.update')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        jobWorkTaskId: { type: 'string' },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', { storage: multer.memoryStorage() }),
  )
  upload(
    @Param('id', ParseIntPipe) jobId: number,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: AuthUserPayload,
    @Body('jobWorkTaskId') jobWorkTaskIdRaw?: string,
  ) {
    if (!file) {
      throw new BadRequestException('File is required');
    }
    const jobWorkTaskId =
      jobWorkTaskIdRaw != null && String(jobWorkTaskIdRaw).trim() !== ''
        ? Number(jobWorkTaskIdRaw)
        : null;
    if (jobWorkTaskId != null && Number.isNaN(jobWorkTaskId)) {
      throw new BadRequestException('Invalid jobWorkTaskId');
    }
    return this.service.upload(jobId, file, user, jobWorkTaskId);
  }

  @Get(':attachmentId/download')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.TASK_MANAGER)
  async download(
    @Param('id', ParseIntPipe) jobId: number,
    @Param('attachmentId', ParseIntPipe) attachmentId: number,
    @CurrentUser() user: AuthUserPayload,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.service.assertCanAccessJob(jobId, user);
    const file = await this.service.download(jobId, attachmentId);
    const safeName = file.fileName.replace(/"/g, '');
    res.set({
      'Content-Type': file.mimeType,
      'Content-Disposition': `attachment; filename="${safeName}"`,
    });
    return new StreamableFile(file.stream);
  }
}

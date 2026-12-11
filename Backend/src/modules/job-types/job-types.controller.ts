import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../../common/decorators/require-permission.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole } from '../../common/enums/index.js';
import { CreateJobTypeDto } from './dto/create-job-type.dto.js';
import { UpdateJobTypeDto } from './dto/update-job-type.dto.js';
import { JobTypesService } from './job-types.service.js';

@ApiTags('job-types')
@ApiBearerAuth()
@Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
@Controller('job-types')
export class JobTypesController {
  constructor(private readonly service: JobTypesService) {}

  @Get()
  @RequirePermission('job_type.view')
  findAll() {
    return this.service.findAll();
  }

  @Post()
  @RequirePermission('job_type.add')
  create(@Body() dto: CreateJobTypeDto) {
    return this.service.create(dto);
  }

  @Get(':id')
  @RequirePermission('job_type.view')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @RequirePermission('job_type.update')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateJobTypeDto,
  ) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @RequirePermission('job_type.delete')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}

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
import { JobWorkTypesService } from './job-work-types.service.js';
import { CreateJobWorkTypeDto } from './dto/create-job-work-type.dto.js';
import { UpdateJobWorkTypeDto } from './dto/update-job-work-type.dto.js';

@ApiTags('job-work-types')
@ApiBearerAuth()
@Controller('job-work-types')
export class JobWorkTypesController {
  constructor(private readonly service: JobWorkTypesService) {}

  @Get()
  @RequirePermission('work_type.view')
  findAll() {
    return this.service.findAll();
  }

  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @RequirePermission('work_type.add')
  @Post()
  create(@Body() dto: CreateJobWorkTypeDto) {
    return this.service.create(dto);
  }

  @Get(':id')
  @RequirePermission('work_type.view')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @RequirePermission('work_type.update')
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateJobWorkTypeDto,
  ) {
    return this.service.update(id, dto);
  }

  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @RequirePermission('work_type.delete')
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}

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
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import multer from 'multer';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { RequirePermission } from '../../common/decorators/require-permission.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole } from '../../common/enums/index.js';
import type { AuthUserPayload } from '../auth/interfaces/auth-user.interface.js';
import { EmployeesService } from './employees.service.js';
import { CreateEmployeeDto } from './dto/create-employee.dto.js';
import { UpdateEmployeeDto } from './dto/update-employee.dto.js';
import { EmployeeQueryDto } from './dto/employee-query.dto.js';

@ApiTags('employees')
@ApiBearerAuth()
@Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
@Controller('employees')
export class EmployeesController {
  constructor(private readonly service: EmployeesService) {}

  private canManageSalary(user: AuthUserPayload) {
    return user.role === UserRole.SUPER_ADMIN;
  }

  @Get()
  @RequirePermission('employee.view')
  findAll(
    @Query() query: EmployeeQueryDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.findAll(query, this.canManageSalary(user));
  }

  @Post()
  @RequirePermission('employee.add')
  create(
    @Body() dto: CreateEmployeeDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.create(dto, this.canManageSalary(user));
  }

  @Get(':id')
  @RequirePermission('employee.view')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.findOne(id, this.canManageSalary(user));
  }

  @Patch(':id')
  @RequirePermission('employee.update', 'employee.deactivate')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateEmployeeDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.update(id, dto, this.canManageSalary(user));
  }

  @Post(':id/photo')
  @RequirePermission('employee.update', 'employee.add')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', { storage: multer.memoryStorage() }),
  )
  uploadPhoto(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.uploadPhoto(id, file, this.canManageSalary(user));
  }

  @Delete(':id')
  @RequirePermission('employee.delete')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}

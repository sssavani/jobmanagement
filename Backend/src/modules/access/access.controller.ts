import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../../common/decorators/require-permission.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole } from '../../common/enums/index.js';
import { AccessService } from './access.service.js';
import { CreateDepartmentDto } from './dto/create-department.dto.js';
import { DepartmentQueryDto } from './dto/department-query.dto.js';
import { SetDepartmentPrivilegesDto } from './dto/set-department-privileges.dto.js';
import { UpdateDepartmentDto } from './dto/update-department.dto.js';

@ApiTags('access')
@ApiBearerAuth()
@Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
@Controller()
export class AccessController {
  constructor(private readonly service: AccessService) {}

  @Get('access/catalog')
  @RequirePermission(
    'access.departments.view',
    'access.departments.manage_privileges',
  )
  catalog() {
    return this.service.getCatalog();
  }

  @Get('departments/options')
  @RequirePermission(
    'admin_users.add',
    'admin_users.update',
    'access.departments.view',
  )
  departmentOptions() {
    return this.service.listActiveDepartments();
  }

  @Get('departments')
  @RequirePermission('access.departments.view')
  findAll(@Query() query: DepartmentQueryDto) {
    return this.service.findDepartments(query);
  }

  @Post('departments')
  @RequirePermission('access.departments.add')
  create(@Body() dto: CreateDepartmentDto) {
    return this.service.createDepartment(dto);
  }

  @Get('departments/:id')
  @RequirePermission('access.departments.view')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findDepartment(id);
  }

  @Patch('departments/:id')
  @RequirePermission('access.departments.update')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDepartmentDto,
  ) {
    return this.service.updateDepartment(id, dto);
  }

  @Delete('departments/:id')
  @RequirePermission('access.departments.delete')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeDepartment(id);
  }

  @Get('departments/:id/privileges')
  @RequirePermission(
    'access.departments.view',
    'access.departments.manage_privileges',
  )
  getPrivileges(@Param('id', ParseIntPipe) id: number) {
    return this.service.getPrivileges(id);
  }

  @Put('departments/:id/privileges')
  @RequirePermission('access.departments.manage_privileges')
  setPrivileges(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SetDepartmentPrivilegesDto,
  ) {
    return this.service.setPrivileges(id, dto);
  }
}

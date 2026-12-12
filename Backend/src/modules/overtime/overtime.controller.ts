import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { RequirePermission } from '../../common/decorators/require-permission.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole } from '../../common/enums/index.js';
import type { AuthUserPayload } from '../auth/interfaces/auth-user.interface.js';
import { CreateOvertimeDto } from './dto/create-overtime.dto.js';
import { OvertimeQueryDto } from './dto/overtime-query.dto.js';
import { OvertimeService } from './overtime.service.js';

@ApiTags('overtime')
@ApiBearerAuth()
@Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
@Controller('overtime')
export class OvertimeController {
  constructor(private readonly service: OvertimeService) {}

  @Get('employees')
  @RequirePermission('salary.overtime.view', 'salary.overtime.add')
  listEmployees() {
    return this.service.listEmployees();
  }

  @Get()
  @RequirePermission('salary.overtime.view')
  list(@Query() query: OvertimeQueryDto) {
    return this.service.findAll(query);
  }

  @Post()
  @RequirePermission('salary.overtime.add')
  create(
    @Body() dto: CreateOvertimeDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.create(dto, user);
  }

  @Delete(':id')
  @RequirePermission('salary.overtime.delete')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}

import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { UserRole } from '../../common/enums/index.js';
import type { AuthUserPayload } from '../auth/interfaces/auth-user.interface.js';
import { DashboardService } from './dashboard.service.js';

@ApiTags('dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly service: DashboardService) {}

  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
  @Get('admin')
  admin() {
    return this.service.adminStats();
  }

  @Roles(UserRole.TASK_MANAGER, UserRole.EMPLOYEE)
  @Get('employee')
  employee(@CurrentUser() user: AuthUserPayload) {
    return this.service.employeeStats(user);
  }

  @Roles(UserRole.TASK_MANAGER)
  @Get('task-manager')
  taskManager(@CurrentUser() user: AuthUserPayload) {
    return this.service.employeeStats(user);
  }
}
import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole } from '../../common/enums/index.js';
import type { AuthUserPayload } from '../auth/interfaces/auth-user.interface.js';
import { EmployeeSalaryStatusQueryDto } from './dto/employee-salary-status-query.dto.js';
import { SalaryService } from './salary.service.js';

@ApiTags('employee-salary')
@ApiBearerAuth()
@Roles(UserRole.EMPLOYEE)
@Controller('employee/salary')
export class EmployeeSalaryController {
  constructor(private readonly service: SalaryService) {}

  @Get('status')
  myStatus(
    @CurrentUser() user: AuthUserPayload,
    @Query() query: EmployeeSalaryStatusQueryDto,
  ) {
    return this.service.employeeStatusReport(user.sub, query.year, query.month);
  }
}

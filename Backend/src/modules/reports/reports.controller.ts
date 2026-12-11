import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../../common/decorators/require-permission.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole } from '../../common/enums/index.js';
import {
  EmployeeReportQueryDto,
  ExpenseReportQueryDto,
  JobReportQueryDto,
  StockReportQueryDto,
} from './dto/report-query.dto.js';
import { ReportsService } from './reports.service.js';

@ApiTags('reports')
@ApiBearerAuth()
@Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
@Controller('reports')
export class ReportsController {
  constructor(private readonly service: ReportsService) {}

  @Get('jobs')
  @RequirePermission('reports.job.view')
  jobs(@Query() query: JobReportQueryDto) {
    return this.service.jobsReport(query);
  }

  @Get('employees')
  @RequirePermission('reports.employee.view')
  employees(@Query() query: EmployeeReportQueryDto) {
    return this.service.employeesReport(query);
  }

  @Get('expenses')
  @RequirePermission('reports.expense.view')
  expenses(@Query() query: ExpenseReportQueryDto) {
    return this.service.expensesReport(query);
  }

  @Get('stock')
  @RequirePermission('reports.stock.view')
  stock(@Query() query: StockReportQueryDto) {
    return this.service.stockReport(query);
  }
}

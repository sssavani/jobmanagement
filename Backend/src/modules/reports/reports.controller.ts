import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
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
  jobs(@Query() query: JobReportQueryDto) {
    return this.service.jobsReport(query);
  }

  @Get('employees')
  employees(@Query() query: EmployeeReportQueryDto) {
    return this.service.employeesReport(query);
  }

  @Get('expenses')
  expenses(@Query() query: ExpenseReportQueryDto) {
    return this.service.expensesReport(query);
  }

  @Get('stock')
  stock(@Query() query: StockReportQueryDto) {
    return this.service.stockReport(query);
  }
}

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
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole } from '../../common/enums/index.js';
import type { AuthUserPayload } from '../auth/interfaces/auth-user.interface.js';
import { AttendanceQueryDto } from './dto/attendance-query.dto.js';
import { BulkAttendanceDto } from './dto/bulk-attendance.dto.js';
import { CreateSalaryAdvanceDto } from './dto/create-salary-advance.dto.js';
import { CreateSalaryPaymentDto } from './dto/create-salary-payment.dto.js';
import { EnsureDayAttendanceDto } from './dto/ensure-day-attendance.dto.js';
import { MonthlySalaryReportQueryDto } from './dto/monthly-salary-report-query.dto.js';
import { SalaryAdvanceQueryDto } from './dto/salary-advance-query.dto.js';
import { SalaryPaymentQueryDto } from './dto/salary-payment-query.dto.js';
import { SalaryService } from './salary.service.js';

@ApiTags('salary')
@ApiBearerAuth()
@Roles(UserRole.SUPER_ADMIN)
@Controller('salary')
export class SalaryController {
  constructor(private readonly service: SalaryService) {}

  @Get('attendance/employees')
  listAttendanceEmployees() {
    return this.service.listEmployeesForAttendance();
  }

  @Post('attendance/bulk')
  bulkAttendance(
    @Body() dto: BulkAttendanceDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.bulkMarkAttendance(dto, user);
  }

  @Post('attendance/ensure-day')
  ensureDay(
    @Body() dto: EnsureDayAttendanceDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.ensureDayAbsent(dto, user);
  }

  @Get('attendance')
  listAttendance(@Query() query: AttendanceQueryDto) {
    return this.service.findAttendance(query);
  }

  @Delete('attendance/:id')
  removeAttendance(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeAttendance(id);
  }

  @Get('monthly-report')
  monthlyReport(@Query() query: MonthlySalaryReportQueryDto) {
    return this.service.monthlyReport(query);
  }

  @Get('payments')
  listPayments(@Query() query: SalaryPaymentQueryDto) {
    return this.service.findPayments(query);
  }

  @Post('payments')
  createPayment(
    @Body() dto: CreateSalaryPaymentDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.createPayment(dto, user);
  }

  @Delete('payments/:id')
  removePayment(@Param('id', ParseIntPipe) id: number) {
    return this.service.removePayment(id);
  }

  @Get('advances')
  listAdvances(@Query() query: SalaryAdvanceQueryDto) {
    return this.service.findAdvances(query);
  }

  @Post('advances')
  createAdvance(
    @Body() dto: CreateSalaryAdvanceDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.createAdvance(dto, user);
  }

  @Delete('advances/:id')
  removeAdvance(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeAdvance(id);
  }
}

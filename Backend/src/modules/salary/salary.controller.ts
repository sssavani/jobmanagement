import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  StreamableFile,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { RequirePermission } from '../../common/decorators/require-permission.decorator.js';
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
import { SalarySlipQueryDto } from './dto/salary-slip-query.dto.js';
import { SalaryService } from './salary.service.js';

@ApiTags('salary')
@ApiBearerAuth()
@Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
@Controller('salary')
export class SalaryController {
  constructor(private readonly service: SalaryService) {}

  @Get('attendance/employees')
  @RequirePermission('salary.attendance.view')
  listAttendanceEmployees() {
    return this.service.listEmployeesForAttendance();
  }

  @Post('attendance/bulk')
  @RequirePermission(
    'salary.attendance.mark_present',
    'salary.attendance.mark_absent',
  )
  bulkAttendance(
    @Body() dto: BulkAttendanceDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.bulkMarkAttendance(dto, user);
  }

  @Post('attendance/ensure-day')
  @RequirePermission('salary.attendance.view')
  ensureDay(
    @Body() dto: EnsureDayAttendanceDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.ensureDayAttendance(dto, user);
  }

  @Get('attendance')
  @RequirePermission('salary.attendance.view')
  listAttendance(@Query() query: AttendanceQueryDto) {
    return this.service.findAttendance(query);
  }

  @Delete('attendance/:id')
  @RequirePermission('salary.attendance.mark_absent', 'salary.attendance.mark_present')
  removeAttendance(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeAttendance(id);
  }

  @Get('monthly-report')
  @RequirePermission('salary.monthly_report.view')
  monthlyReport(@Query() query: MonthlySalaryReportQueryDto) {
    return this.service.monthlyReport(query);
  }

  @Get('payments')
  @RequirePermission('salary.payments.view')
  listPayments(@Query() query: SalaryPaymentQueryDto) {
    return this.service.findPayments(query);
  }

  @Post('payments')
  @RequirePermission('salary.payments.add')
  createPayment(
    @Body() dto: CreateSalaryPaymentDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.createPayment(dto, user);
  }

  @Get('payments/:id/slip')
  @RequirePermission('salary.payments.view')
  async paymentSlip(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: SalarySlipQueryDto,
  ) {
    const { pdf, fileName } = await this.service.getPaymentSlip(
      id,
      query.lang ?? 'en',
    );
    return new StreamableFile(pdf, {
      type: 'application/pdf',
      disposition: `attachment; filename="${fileName}"`,
    });
  }

  @Delete('payments/:id')
  @RequirePermission('salary.payments.delete')
  removePayment(@Param('id', ParseIntPipe) id: number) {
    return this.service.removePayment(id);
  }

  @Get('advances')
  @RequirePermission('salary.advance.view')
  listAdvances(@Query() query: SalaryAdvanceQueryDto) {
    return this.service.findAdvances(query);
  }

  @Post('advances')
  @RequirePermission('salary.advance.add')
  createAdvance(
    @Body() dto: CreateSalaryAdvanceDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.createAdvance(dto, user);
  }

  @Delete('advances/:id')
  @RequirePermission('salary.advance.delete')
  removeAdvance(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeAdvance(id);
  }
}

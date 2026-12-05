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
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole } from '../../common/enums/index.js';
import type { AuthUserPayload } from '../auth/interfaces/auth-user.interface.js';
import { AdminCreateCashReturnDto } from './dto/admin-create-cash-return.dto.js';
import { CreateCashCreditDto } from './dto/create-cash-credit.dto.js';
import { CreateReconciliationDto } from './dto/create-reconciliation.dto.js';
import { FinanceQueryDto } from './dto/finance-query.dto.js';
import { UpdateCashReturnStatusDto } from './dto/update-cash-return-status.dto.js';
import { FinanceService } from './finance.service.js';

@ApiTags('finance')
@ApiBearerAuth()
@Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
@Controller('finance')
export class FinanceController {
  constructor(private readonly service: FinanceService) {}

  @Get('balances')
  listBalances() {
    return this.service.listBalances();
  }

  @Get('balances/:employeeId')
  getBalance(@Param('employeeId', ParseIntPipe) employeeId: number) {
    return this.service.getEmployeeBalance(employeeId);
  }

  @Get('credits')
  listCredits(@Query() query: FinanceQueryDto) {
    return this.service.findCredits(query);
  }

  @Post('credits')
  createCredit(
    @Body() dto: CreateCashCreditDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.createCredit(dto, user);
  }

  @Get('credits/:id')
  getCredit(@Param('id', ParseIntPipe) id: number) {
    return this.service.findCredit(id);
  }

  @Delete('credits/:id')
  removeCredit(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeCredit(id);
  }

  @Get('returns')
  listReturns(@Query() query: FinanceQueryDto) {
    return this.service.findReturns(query);
  }

  @Post('returns')
  createReturn(@Body() dto: AdminCreateCashReturnDto) {
    return this.service.createReturnAsAdmin(dto);
  }

  @Get('returns/:id')
  getReturn(@Param('id', ParseIntPipe) id: number) {
    return this.service.findReturn(id);
  }

  @Patch('returns/:id/status')
  updateReturnStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCashReturnStatusDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.updateReturnStatus(id, dto, user);
  }

  @Delete('returns/:id')
  removeReturn(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeReturn(id);
  }

  @Get('reconciliations')
  listReconciliations(@Query() query: FinanceQueryDto) {
    return this.service.findReconciliations(query);
  }

  @Post('reconciliations')
  createReconciliation(
    @Body() dto: CreateReconciliationDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.createReconciliation(dto, user);
  }

  @Get('reconciliations/:id')
  getReconciliation(@Param('id', ParseIntPipe) id: number) {
    return this.service.findReconciliation(id);
  }
}

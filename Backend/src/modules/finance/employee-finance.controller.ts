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
import { CreateCashReturnDto } from './dto/create-cash-return.dto.js';
import { FinanceQueryDto } from './dto/finance-query.dto.js';
import { FinanceService } from './finance.service.js';

@ApiTags('employee-finance')
@ApiBearerAuth()
@Roles(UserRole.EMPLOYEE)
@Controller('employee/finance')
export class EmployeeFinanceController {
  constructor(private readonly service: FinanceService) {}

  @Get('balance')
  getBalance(@CurrentUser() user: AuthUserPayload) {
    return this.service.getEmployeeBalance(user.sub);
  }

  @Get('credits')
  listCredits(
    @CurrentUser() user: AuthUserPayload,
    @Query() query: FinanceQueryDto,
  ) {
    return this.service.findMyCredits(user.sub, query);
  }

  @Get('returns')
  listReturns(
    @CurrentUser() user: AuthUserPayload,
    @Query() query: FinanceQueryDto,
  ) {
    return this.service.findMyReturns(user.sub, query);
  }

  @Post('returns')
  createReturn(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: CreateCashReturnDto,
  ) {
    return this.service.createMyReturn(user.sub, dto);
  }

  @Get('returns/:id')
  getReturn(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.findMineOneReturn(id, user.sub);
  }

  @Delete('returns/:id')
  removeReturn(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.removeMyReturn(id, user.sub);
  }
}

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
import { CreateStockMovementDto } from './dto/create-stock-movement.dto.js';
import { StockMovementQueryDto } from './dto/stock-movement-query.dto.js';
import { StockService } from './stock.service.js';

@ApiTags('stock-movements')
@ApiBearerAuth()
@Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.EMPLOYEE)
@Controller()
export class StockMovementsController {
  constructor(private readonly service: StockService) {}

  @Get('stock/movements')
  @RequirePermission('stock.entries.view', 'stock.wastage.view')
  findAll(@Query() query: StockMovementQueryDto) {
    return this.service.findMovements(query);
  }

  @Post('stock/movements')
  @RequirePermission('stock.entries.add', 'stock.wastage.add')
  create(
    @Body() dto: CreateStockMovementDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.createMovement(dto, user);
  }

  @Delete('stock/movements/:id')
  @RequirePermission('stock.entries.delete', 'stock.wastage.delete')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeMovement(id);
  }

  @Get('jobs/:jobId/stock')
  @RequirePermission('stock.entries.view', 'job.view')
  findJobStock(@Param('jobId', ParseIntPipe) jobId: number) {
    return this.service.findJobStock(jobId);
  }
}

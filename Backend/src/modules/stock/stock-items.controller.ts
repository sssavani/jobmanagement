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
import { RequirePermission } from '../../common/decorators/require-permission.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole } from '../../common/enums/index.js';
import { CreateStockItemDto } from './dto/create-stock-item.dto.js';
import { UpdateStockItemDto } from './dto/update-stock-item.dto.js';
import { StockService } from './stock.service.js';

@ApiTags('stock-items')
@ApiBearerAuth()
@Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.EMPLOYEE)
@Controller('stock/items')
export class StockItemsController {
  constructor(private readonly service: StockService) {}

  @Get()
  @RequirePermission('stock.items.view')
  findAll(@Query('activeOnly') activeOnly?: string) {
    return this.service.findItems(activeOnly === 'true' || activeOnly === '1');
  }

  @Post()
  @RequirePermission('stock.items.add')
  create(@Body() dto: CreateStockItemDto) {
    return this.service.createItem(dto);
  }

  @Get(':id')
  @RequirePermission('stock.items.view')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findItem(id);
  }

  @Patch(':id')
  @RequirePermission('stock.items.update')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateStockItemDto,
  ) {
    return this.service.updateItem(id, dto);
  }

  @Delete(':id')
  @RequirePermission('stock.items.delete')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeItem(id);
  }
}

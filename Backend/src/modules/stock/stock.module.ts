import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Job } from '../jobs/entities/job.entity.js';
import { StockItem } from './entities/stock-item.entity.js';
import { StockMovement } from './entities/stock-movement.entity.js';
import { StockItemsController } from './stock-items.controller.js';
import { StockMovementsController } from './stock-movements.controller.js';
import { StockService } from './stock.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([StockItem, StockMovement, Job])],
  controllers: [StockItemsController, StockMovementsController],
  providers: [StockService],
  exports: [StockService],
})
export class StockModule {}

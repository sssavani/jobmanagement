import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AuthUserType,
  StockMovementType,
} from '../../common/enums/index.js';
import type { AuthUserPayload } from '../auth/interfaces/auth-user.interface.js';
import { Job } from '../jobs/entities/job.entity.js';
import { CreateStockItemDto } from './dto/create-stock-item.dto.js';
import { CreateStockMovementDto } from './dto/create-stock-movement.dto.js';
import { StockMovementQueryDto } from './dto/stock-movement-query.dto.js';
import { UpdateStockItemDto } from './dto/update-stock-item.dto.js';
import { StockItem } from './entities/stock-item.entity.js';
import { StockMovement } from './entities/stock-movement.entity.js';

export type StockItemWithBalance = StockItem & {
  onHand: number;
  movementCount: number;
  canDelete: boolean;
};

@Injectable()
export class StockService {
  constructor(
    @InjectRepository(StockItem)
    private readonly itemRepo: Repository<StockItem>,
    @InjectRepository(StockMovement)
    private readonly movementRepo: Repository<StockMovement>,
    @InjectRepository(Job)
    private readonly jobRepo: Repository<Job>,
  ) {}

  private normalizeCode(code: string) {
    return code.trim().toUpperCase().replace(/\s+/g, '_');
  }

  private toNumber(value: string | number | null | undefined) {
    return Number(value ?? 0);
  }

  async getOnHand(stockItemId: number): Promise<number> {
    const rows = await this.movementRepo
      .createQueryBuilder('m')
      .select('m.type', 'type')
      .addSelect('COALESCE(SUM(m.quantity), 0)', 'total')
      .where('m.stock_item_id = :stockItemId', { stockItemId })
      .andWhere('m.deleted_at IS NULL')
      .groupBy('m.type')
      .getRawMany<{ type: StockMovementType; total: string }>();

    let inbound = 0;
    let outbound = 0;
    for (const row of rows) {
      const qty = this.toNumber(row.total);
      if (row.type === StockMovementType.IN) inbound += qty;
      else outbound += qty;
    }
    return Number((inbound - outbound).toFixed(2));
  }

  private async attachBalances(
    items: StockItem[],
  ): Promise<StockItemWithBalance[]> {
    if (!items.length) return [];

    const ids = items.map((i) => i.id);
    const aggregates = await this.movementRepo
      .createQueryBuilder('m')
      .select('m.stock_item_id', 'stockItemId')
      .addSelect('m.type', 'type')
      .addSelect('COALESCE(SUM(m.quantity), 0)', 'total')
      .addSelect('COUNT(*)', 'cnt')
      .where('m.stock_item_id IN (:...ids)', { ids })
      .andWhere('m.deleted_at IS NULL')
      .groupBy('m.stock_item_id')
      .addGroupBy('m.type')
      .getRawMany<{
        stockItemId: string;
        type: StockMovementType;
        total: string;
        cnt: string;
      }>();

    const balanceMap = new Map<number, number>();
    const countMap = new Map<number, number>();
    for (const row of aggregates) {
      const id = Number(row.stockItemId);
      const qty = this.toNumber(row.total);
      const prev = balanceMap.get(id) ?? 0;
      balanceMap.set(
        id,
        row.type === StockMovementType.IN ? prev + qty : prev - qty,
      );
      countMap.set(id, (countMap.get(id) ?? 0) + Number(row.cnt));
    }

    return items.map((item) => {
      const onHand = Number((balanceMap.get(item.id) ?? 0).toFixed(2));
      const movementCount = countMap.get(item.id) ?? 0;
      return Object.assign(item, {
        onHand,
        movementCount,
        canDelete: movementCount === 0,
      });
    });
  }

  async findItems(activeOnly = false): Promise<StockItemWithBalance[]> {
    const items = await this.itemRepo.find({
      where: activeOnly ? { isActive: true } : undefined,
      order: { name: 'ASC' },
    });
    return this.attachBalances(items);
  }

  async findItem(id: number): Promise<StockItemWithBalance> {
    const item = await this.itemRepo.findOne({ where: { id } });
    if (!item) throw new NotFoundException('Stock item not found');
    const [withBalance] = await this.attachBalances([item]);
    return withBalance;
  }

  async createItem(dto: CreateStockItemDto): Promise<StockItemWithBalance> {
    const code = this.normalizeCode(dto.code);
    const dup = await this.itemRepo.findOne({ where: { code } });
    if (dup) throw new ConflictException('Code already exists');

    const created = await this.itemRepo.save(
      this.itemRepo.create({
        name: dto.name.trim(),
        code,
        unit: (dto.unit ?? 'pcs').trim() || 'pcs',
        description: dto.description?.trim() || null,
        isActive: dto.isActive ?? true,
      }),
    );
    return Object.assign(created, {
      onHand: 0,
      movementCount: 0,
      canDelete: true,
    });
  }

  async updateItem(
    id: number,
    dto: UpdateStockItemDto,
  ): Promise<StockItemWithBalance> {
    const item = await this.itemRepo.findOne({ where: { id } });
    if (!item) throw new NotFoundException('Stock item not found');

    if (dto.code) {
      const code = this.normalizeCode(dto.code);
      if (code !== item.code) {
        const dup = await this.itemRepo.findOne({ where: { code } });
        if (dup) throw new ConflictException('Code already exists');
      }
      item.code = code;
    }
    if (dto.name !== undefined) item.name = dto.name.trim();
    if (dto.unit !== undefined) item.unit = dto.unit.trim() || 'pcs';
    if (dto.description !== undefined) {
      item.description = dto.description?.trim() || null;
    }
    if (dto.isActive !== undefined) item.isActive = dto.isActive;

    const saved = await this.itemRepo.save(item);
    const [withBalance] = await this.attachBalances([saved]);
    return withBalance;
  }

  async removeItem(id: number): Promise<{ success: boolean }> {
    const item = await this.itemRepo.findOne({ where: { id } });
    if (!item) throw new NotFoundException('Stock item not found');

    const movementCount = await this.movementRepo.count({
      where: { stockItemId: id },
    });
    if (movementCount > 0) {
      throw new BadRequestException(
        `Cannot delete "${item.name}" because it has ${movementCount} stock movement(s).`,
      );
    }

    await this.itemRepo.softRemove(item);
    return { success: true };
  }

  async findMovements(query: StockMovementQueryDto) {
    const qb = this.movementRepo
      .createQueryBuilder('m')
      .leftJoinAndSelect('m.stockItem', 'stockItem')
      .leftJoinAndSelect('m.job', 'job')
      .leftJoinAndSelect('job.customer', 'customer')
      .leftJoinAndSelect('m.createdByAdmin', 'createdByAdmin')
      .where('m.deleted_at IS NULL')
      .orderBy('m.moved_at', 'DESC')
      .addOrderBy('m.id', 'DESC');

    if (query.type) qb.andWhere('m.type = :type', { type: query.type });
    if (query.stockItemId) {
      qb.andWhere('m.stock_item_id = :stockItemId', {
        stockItemId: query.stockItemId,
      });
    }
    if (query.jobId) {
      qb.andWhere('m.job_id = :jobId', { jobId: query.jobId });
    }

    return qb.getMany();
  }

  async findJobStock(jobId: number) {
    const job = await this.jobRepo.findOne({ where: { id: jobId } });
    if (!job) throw new NotFoundException('Job not found');

    const movements = await this.findMovements({ jobId });
    return {
      jobId,
      uses: movements.filter((m) => m.type === StockMovementType.JOB_USE),
      wastage: movements.filter((m) => m.type === StockMovementType.WASTAGE),
    };
  }

  async createMovement(
    dto: CreateStockMovementDto,
    user?: AuthUserPayload,
  ): Promise<StockMovement> {
    const item = await this.itemRepo.findOne({
      where: { id: dto.stockItemId, isActive: true },
    });
    if (!item) {
      throw new BadRequestException('Invalid or inactive stock item');
    }

    let jobId: number | null = dto.jobId ?? null;

    if (dto.type === StockMovementType.IN) {
      jobId = null;
    } else if (dto.type === StockMovementType.JOB_USE) {
      if (!jobId) {
        throw new BadRequestException('Job is required for stock use');
      }
      const job = await this.jobRepo.findOne({ where: { id: jobId } });
      if (!job) throw new BadRequestException('Invalid job');
    } else if (dto.type === StockMovementType.WASTAGE && jobId) {
      const job = await this.jobRepo.findOne({ where: { id: jobId } });
      if (!job) throw new BadRequestException('Invalid job');
    }

    if (
      dto.type === StockMovementType.JOB_USE ||
      dto.type === StockMovementType.WASTAGE
    ) {
      const onHand = await this.getOnHand(item.id);
      if (dto.quantity > onHand) {
        throw new BadRequestException(
          `Insufficient stock. On hand: ${onHand} ${item.unit}`,
        );
      }
    }

    return this.movementRepo.save(
      this.movementRepo.create({
        stockItemId: item.id,
        type: dto.type,
        quantity: dto.quantity,
        jobId,
        movedAt: dto.movedAt,
        remarks: dto.remarks?.trim() || null,
        createdByAdminId:
          user?.userType === AuthUserType.ADMIN ? user.sub : null,
      }),
    );
  }

  async removeMovement(id: number): Promise<{ success: boolean }> {
    const movement = await this.movementRepo.findOne({ where: { id } });
    if (!movement) throw new NotFoundException('Stock movement not found');
    await this.movementRepo.softRemove(movement);
    return { success: true };
  }
}

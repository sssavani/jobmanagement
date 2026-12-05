import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Expense } from '../expenses/entities/expense.entity.js';
import { CreateExpenseCategoryDto } from './dto/create-expense-category.dto.js';
import { UpdateExpenseCategoryDto } from './dto/update-expense-category.dto.js';
import { ExpenseCategoryEntity } from './entities/expense-category.entity.js';

export type ExpenseCategoryWithUsage = ExpenseCategoryEntity & {
  usageCount: number;
  canDelete: boolean;
};

@Injectable()
export class ExpenseCategoriesService {
  constructor(
    @InjectRepository(ExpenseCategoryEntity)
    private readonly repo: Repository<ExpenseCategoryEntity>,
    @InjectRepository(Expense)
    private readonly expenseRepo: Repository<Expense>,
  ) {}

  async findAll(activeOnly = false): Promise<ExpenseCategoryWithUsage[]> {
    const items = await this.repo.find({
      where: activeOnly ? { isActive: true } : undefined,
      order: { sequence: 'ASC', name: 'ASC' },
    });
    if (!items.length) return [];

    const counts = await this.expenseRepo
      .createQueryBuilder('e')
      .select('e.category', 'category')
      .addSelect('COUNT(*)', 'cnt')
      .where('e.category IN (:...codes)', {
        codes: items.map((i) => i.code),
      })
      .andWhere('e.deleted_at IS NULL')
      .groupBy('e.category')
      .getRawMany<{ category: string; cnt: string }>();

    const countMap = new Map(
      counts.map((c) => [c.category, Number(c.cnt)]),
    );

    return items.map((item) => {
      const usageCount = countMap.get(item.code) ?? 0;
      return Object.assign(item, {
        usageCount,
        canDelete: usageCount === 0,
      });
    });
  }

  async findOne(id: number): Promise<ExpenseCategoryWithUsage> {
    const row = await this.repo.findOne({ where: { id } });
    if (!row) throw new NotFoundException('Expense category not found');
    const usageCount = await this.expenseRepo.count({
      where: { category: row.code },
    });
    return Object.assign(row, {
      usageCount,
      canDelete: usageCount === 0,
    });
  }

  async create(
    dto: CreateExpenseCategoryDto,
  ): Promise<ExpenseCategoryWithUsage> {
    const code = dto.code.trim().toUpperCase().replace(/\s+/g, '_');
    const dup = await this.repo.findOne({ where: { code } });
    if (dup) throw new ConflictException('Code already exists');

    let sequence = dto.sequence;
    if (sequence === undefined || sequence === null) {
      const maxRow = await this.repo
        .createQueryBuilder('c')
        .select('MAX(c.sequence)', 'max')
        .getRawOne<{ max: string | null }>();
      sequence = Number(maxRow?.max ?? 0) + 1;
    }

    const created = await this.repo.save(
      this.repo.create({
        name: dto.name.trim(),
        code,
        sequence,
        description: dto.description?.trim() || null,
        isActive: dto.isActive ?? true,
      }),
    );
    return Object.assign(created, { usageCount: 0, canDelete: true });
  }

  async update(
    id: number,
    dto: UpdateExpenseCategoryDto,
  ): Promise<ExpenseCategoryWithUsage> {
    const row = await this.repo.findOne({ where: { id } });
    if (!row) throw new NotFoundException('Expense category not found');

    const previousCode = row.code;

    if (dto.code) {
      const code = dto.code.trim().toUpperCase().replace(/\s+/g, '_');
      if (code !== row.code) {
        const dup = await this.repo.findOne({ where: { code } });
        if (dup) throw new ConflictException('Code already exists');
      }
      row.code = code;
    }
    if (dto.name !== undefined) row.name = dto.name.trim();
    if (dto.sequence !== undefined) row.sequence = dto.sequence;
    if (dto.description !== undefined) {
      row.description = dto.description?.trim() || null;
    }
    if (dto.isActive !== undefined) row.isActive = dto.isActive;

    const saved = await this.repo.save(row);

    if (saved.code !== previousCode) {
      await this.expenseRepo
        .createQueryBuilder()
        .update(Expense)
        .set({ category: saved.code })
        .where('category = :previousCode', { previousCode })
        .execute();
    }

    const usageCount = await this.expenseRepo.count({
      where: { category: saved.code },
    });
    return Object.assign(saved, {
      usageCount,
      canDelete: usageCount === 0,
    });
  }

  async remove(id: number): Promise<{ success: boolean }> {
    const row = await this.repo.findOne({ where: { id } });
    if (!row) throw new NotFoundException('Expense category not found');

    const usageCount = await this.expenseRepo.count({
      where: { category: row.code },
    });
    if (usageCount > 0) {
      throw new BadRequestException(
        `Cannot delete category "${row.name}" because it is used by ${usageCount} expense(s).`,
      );
    }

    await this.repo.softRemove(row);
    return { success: true };
  }

  async assertActiveCode(code: string): Promise<string> {
    const normalized = code.trim().toUpperCase().replace(/\s+/g, '_');
    const row = await this.repo.findOne({
      where: { code: normalized, isActive: true },
    });
    if (!row) {
      throw new BadRequestException('Invalid or inactive expense category');
    }
    return row.code;
  }
}

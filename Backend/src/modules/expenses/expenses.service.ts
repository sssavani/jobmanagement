import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Repository } from 'typeorm';
import {
  buildPaginatedResult,
  PaginatedResult,
} from '../../common/dto/pagination.dto.js';
import { ExpenseStatus } from '../../common/enums/index.js';
import type { AuthUserPayload } from '../auth/interfaces/auth-user.interface.js';
import { Employee } from '../employees/entities/employee.entity.js';
import { ExpenseCategoriesService } from '../expense-categories/expense-categories.service.js';
import { FinanceService } from '../finance/finance.service.js';
import { Job } from '../jobs/entities/job.entity.js';
import { ApproveExpenseDto } from './dto/approve-expense.dto.js';
import { CreateExpenseDto } from './dto/create-expense.dto.js';
import { CreateMyExpenseDto } from './dto/create-my-expense.dto.js';
import { ExpenseQueryDto } from './dto/expense-query.dto.js';
import { UpdateExpenseDto } from './dto/update-expense.dto.js';
import { UpdateExpenseStatusDto } from './dto/update-expense-status.dto.js';
import { UpdateMyExpenseDto } from './dto/update-my-expense.dto.js';
import { Expense } from './entities/expense.entity.js';

@Injectable()
export class ExpensesService {
  constructor(
    @InjectRepository(Expense)
    private readonly repo: Repository<Expense>,
    @InjectRepository(Employee)
    private readonly employeeRepo: Repository<Employee>,
    @InjectRepository(Job)
    private readonly jobRepo: Repository<Job>,
    private readonly finance: FinanceService,
    private readonly categories: ExpenseCategoriesService,
    private readonly config: ConfigService,
  ) {}

  private async assertJobExists(jobId?: number | null) {
    if (jobId == null) return;
    const job = await this.jobRepo.findOne({ where: { id: jobId } });
    if (!job) throw new NotFoundException('Job not found');
  }

  async findAll(query: ExpenseQueryDto): Promise<PaginatedResult<Expense>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = (query.sortOrder ?? 'DESC').toUpperCase() as
      | 'ASC'
      | 'DESC';

    const qb = this.repo
      .createQueryBuilder('e')
      .leftJoinAndSelect('e.employee', 'employee')
      .leftJoinAndSelect('e.createdByAdmin', 'createdByAdmin')
      .leftJoinAndSelect('e.reviewedByAdmin', 'reviewedByAdmin')
      .leftJoinAndSelect('e.job', 'job');

    if (query.status) {
      qb.andWhere('e.status = :status', { status: query.status });
    }
    if (query.category) {
      qb.andWhere('e.category = :category', { category: query.category });
    }
    if (query.employeeId) {
      qb.andWhere('e.employeeId = :employeeId', {
        employeeId: query.employeeId,
      });
    }
    if (query.jobId) {
      qb.andWhere('e.jobId = :jobId', { jobId: query.jobId });
    }
    if (query.search) {
      qb.andWhere(
        '(e.title LIKE :s OR e.summary LIKE :s OR employee.name LIKE :s OR employee.employeeCode LIKE :s OR job.jobNumber LIKE :s OR job.title LIKE :s)',
        { s: `%${query.search}%` },
      );
    }

    qb.orderBy(`e.${sortBy}`, sortOrder)
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();
    return buildPaginatedResult(data, total, page, limit);
  }

  async findOne(id: number): Promise<Expense> {
    const expense = await this.repo.findOne({
      where: { id },
      relations: {
        employee: true,
        createdByAdmin: true,
        reviewedByAdmin: true,
        job: true,
      },
    });
    if (!expense) throw new NotFoundException('Expense not found');
    return expense;
  }

  async create(
    dto: CreateExpenseDto,
    admin: AuthUserPayload,
  ): Promise<Expense> {
    const employee = await this.employeeRepo.findOne({
      where: { id: dto.employeeId },
    });
    if (!employee) throw new NotFoundException('Employee not found');
    await this.assertJobExists(dto.jobId);

    const expenseAmount = Number(dto.expenseAmount);
    await this.finance.assertExpenseWithinBalance(
      dto.employeeId,
      expenseAmount,
    );
    const category = await this.categories.assertActiveCode(
      dto.category ?? 'OTHER',
    );

    const restAmount =
      dto.restAmount !== undefined && dto.restAmount !== null
        ? Number(dto.restAmount)
        : expenseAmount;

    const saved = await this.repo.save(
      this.repo.create({
        title: dto.title.trim(),
        expenseDate: dto.expenseDate,
        summary: dto.summary?.trim() || null,
        category,
        expenseAmount,
        restAmount,
        employeeId: dto.employeeId,
        jobId: dto.jobId ?? null,
        status: dto.status ?? ExpenseStatus.PENDING,
        createdByAdminId: admin.sub,
      }),
    );
    return this.findOne(saved.id);
  }

  async createMine(
    employeeId: number,
    dto: CreateMyExpenseDto,
  ): Promise<Expense> {
    await this.assertJobExists(dto.jobId);
    const expenseAmount = Number(dto.expenseAmount);
    await this.finance.assertExpenseWithinBalance(employeeId, expenseAmount);
    const category = await this.categories.assertActiveCode(dto.category);

    const saved = await this.repo.save(
      this.repo.create({
        title: dto.title.trim(),
        expenseDate: dto.expenseDate,
        summary: dto.summary?.trim() || null,
        category,
        expenseAmount,
        restAmount: expenseAmount,
        employeeId,
        jobId: dto.jobId ?? null,
        status: ExpenseStatus.PENDING,
      }),
    );
    return this.findOne(saved.id);
  }

  async update(id: number, dto: UpdateExpenseDto): Promise<Expense> {
    const expense = await this.findOne(id);

    if (dto.employeeId !== undefined && dto.employeeId !== expense.employeeId) {
      const employee = await this.employeeRepo.findOne({
        where: { id: dto.employeeId },
      });
      if (!employee) throw new NotFoundException('Employee not found');
      expense.employeeId = dto.employeeId;
    }

    if (dto.jobId !== undefined) {
      await this.assertJobExists(dto.jobId);
      expense.jobId = dto.jobId ?? null;
    }

    if (dto.title !== undefined) expense.title = dto.title.trim();
    if (dto.expenseDate !== undefined) expense.expenseDate = dto.expenseDate;
    if (dto.summary !== undefined) expense.summary = dto.summary?.trim() || null;
    if (dto.category !== undefined) {
      expense.category = await this.categories.assertActiveCode(dto.category);
    }
    if (dto.expenseAmount !== undefined) {
      expense.expenseAmount = Number(dto.expenseAmount);
    }
    if (dto.restAmount !== undefined) {
      expense.restAmount = Number(dto.restAmount);
    }
    if (dto.status !== undefined) expense.status = dto.status;

    if (expense.status !== ExpenseStatus.REJECTED) {
      await this.finance.assertExpenseWithinBalance(
        expense.employeeId,
        Number(expense.expenseAmount),
        expense.id,
      );
    }

    await this.repo.save(expense);
    return this.findOne(id);
  }

  async review(
    id: number,
    dto: ApproveExpenseDto,
    admin: AuthUserPayload,
  ): Promise<Expense> {
    const expense = await this.findOne(id);
    expense.status = dto.status;
    expense.remarks = dto.remarks?.trim() || null;
    expense.reviewedByAdminId = admin.sub;
    expense.reviewedAt = new Date();
    await this.repo.save(expense);
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    const expense = await this.findOne(id);
    await this.repo.softRemove(expense);
  }

  async removeMine(id: number, employeeId: number): Promise<void> {
    const expense = await this.findMineOne(id, employeeId);
    if (
      expense.status === ExpenseStatus.APPROVED ||
      expense.status === ExpenseStatus.SETTLED
    ) {
      throw new BadRequestException(
        'Approved or settled expenses cannot be deleted',
      );
    }
    await this.repo.softRemove(expense);
  }

  async uploadBill(id: number, file: Express.Multer.File): Promise<Expense> {
    const expense = await this.findOne(id);
    const basePath =
      this.config.get<string>('storage.localPath') ?? './uploads';
    const expenseDir = path.join(basePath, 'expenses', String(id));
    await mkdir(expenseDir, { recursive: true });

    const safeName = `${Date.now()}-${file.originalname.replace(/[^\w.\-]+/g, '_')}`;
    const absolutePath = path.join(expenseDir, safeName);
    await writeFile(absolutePath, file.buffer);

    const relativePath = path
      .join('expenses', String(id), safeName)
      .replace(/\\/g, '/');

    expense.billFileName = file.originalname;
    expense.billFilePath = relativePath;
    expense.billMimeType = file.mimetype;
    await this.repo.save(expense);
    return this.findOne(id);
  }

  async findMine(
    employeeId: number,
    query: ExpenseQueryDto,
  ): Promise<PaginatedResult<Expense>> {
    return this.findAll({ ...query, employeeId });
  }

  async findMineOne(id: number, employeeId: number): Promise<Expense> {
    const expense = await this.findOne(id);
    if (expense.employeeId !== employeeId) {
      throw new ForbiddenException('You can only view your own expenses');
    }
    return expense;
  }

  async updateMine(
    id: number,
    employeeId: number,
    dto: UpdateMyExpenseDto,
  ): Promise<Expense> {
    const expense = await this.findMineOne(id, employeeId);
    if (
      expense.status === ExpenseStatus.APPROVED ||
      expense.status === ExpenseStatus.SETTLED ||
      expense.status === ExpenseStatus.REJECTED
    ) {
      throw new BadRequestException(
        'Approved, rejected, or settled expenses cannot be edited',
      );
    }

    if (dto.jobId !== undefined) {
      await this.assertJobExists(dto.jobId);
      expense.jobId = dto.jobId ?? null;
    }
    if (dto.title !== undefined) expense.title = dto.title.trim();
    if (dto.expenseDate !== undefined) expense.expenseDate = dto.expenseDate;
    if (dto.summary !== undefined) expense.summary = dto.summary?.trim() || null;
    if (dto.category !== undefined) {
      expense.category = await this.categories.assertActiveCode(dto.category);
    }
    if (dto.expenseAmount !== undefined) {
      const expenseAmount = Number(dto.expenseAmount);
      await this.finance.assertExpenseWithinBalance(
        employeeId,
        expenseAmount,
        expense.id,
      );
      expense.expenseAmount = expenseAmount;
      expense.restAmount = expenseAmount;
    }

    await this.repo.save(expense);
    return this.findOne(id);
  }

  async updateMyStatus(
    id: number,
    employeeId: number,
    dto: UpdateExpenseStatusDto,
  ): Promise<Expense> {
    const expense = await this.findMineOne(id, employeeId);
    expense.status = dto.status;
    if (dto.remarks !== undefined) {
      expense.remarks = dto.remarks?.trim() || null;
    }
    await this.repo.save(expense);
    return this.findOne(id);
  }

  async uploadMyBill(
    id: number,
    employeeId: number,
    file: Express.Multer.File,
  ): Promise<Expense> {
    await this.findMineOne(id, employeeId);
    return this.uploadBill(id, file);
  }
}

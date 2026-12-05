import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  buildPaginatedResult,
  PaginatedResult,
} from '../../common/dto/pagination.dto.js';
import {
  CashReconciliationStatus,
  CashReturnStatus,
  ExpenseStatus,
} from '../../common/enums/index.js';
import type { AuthUserPayload } from '../auth/interfaces/auth-user.interface.js';
import { Employee } from '../employees/entities/employee.entity.js';
import { Expense } from '../expenses/entities/expense.entity.js';
import { AdminCreateCashReturnDto } from './dto/admin-create-cash-return.dto.js';
import { CreateCashCreditDto } from './dto/create-cash-credit.dto.js';
import { CreateCashReturnDto } from './dto/create-cash-return.dto.js';
import { CreateReconciliationDto } from './dto/create-reconciliation.dto.js';
import { FinanceQueryDto } from './dto/finance-query.dto.js';
import { UpdateCashReturnStatusDto } from './dto/update-cash-return-status.dto.js';
import { CashCredit } from './entities/cash-credit.entity.js';
import { CashReconciliation } from './entities/cash-reconciliation.entity.js';
import { CashReturn } from './entities/cash-return.entity.js';

export type EmployeeBalance = {
  employeeId: number;
  employee?: Employee | null;
  totalCredits: number;
  totalExpenses: number;
  totalReturns: number;
  pendingReturns: number;
  availableBalance: number;
};

@Injectable()
export class FinanceService {
  constructor(
    @InjectRepository(CashCredit)
    private readonly creditRepo: Repository<CashCredit>,
    @InjectRepository(CashReturn)
    private readonly returnRepo: Repository<CashReturn>,
    @InjectRepository(CashReconciliation)
    private readonly reconciliationRepo: Repository<CashReconciliation>,
    @InjectRepository(Expense)
    private readonly expenseRepo: Repository<Expense>,
    @InjectRepository(Employee)
    private readonly employeeRepo: Repository<Employee>,
  ) {}

  private roundMoney(value: number) {
    return Math.round((Number(value) || 0) * 100) / 100;
  }

  async getEmployeeBalance(employeeId: number): Promise<EmployeeBalance> {
    const employee = await this.employeeRepo.findOne({
      where: { id: employeeId },
    });
    if (!employee) throw new NotFoundException('Employee not found');

    const creditsRaw = await this.creditRepo
      .createQueryBuilder('c')
      .select('COALESCE(SUM(c.amount), 0)', 'total')
      .where('c.employee_id = :employeeId', { employeeId })
      .andWhere('c.deleted_at IS NULL')
      .getRawOne<{ total: string }>();

    const expensesRaw = await this.expenseRepo
      .createQueryBuilder('e')
      .select('COALESCE(SUM(e.expense_amount), 0)', 'total')
      .where('e.employee_id = :employeeId', { employeeId })
      .andWhere('e.status != :rejected', { rejected: ExpenseStatus.REJECTED })
      .andWhere('e.deleted_at IS NULL')
      .getRawOne<{ total: string }>();

    const confirmedReturnsRaw = await this.returnRepo
      .createQueryBuilder('r')
      .select('COALESCE(SUM(r.amount), 0)', 'total')
      .where('r.employee_id = :employeeId', { employeeId })
      .andWhere('r.status = :status', { status: CashReturnStatus.CONFIRMED })
      .andWhere('r.deleted_at IS NULL')
      .getRawOne<{ total: string }>();

    const pendingReturnsRaw = await this.returnRepo
      .createQueryBuilder('r')
      .select('COALESCE(SUM(r.amount), 0)', 'total')
      .where('r.employee_id = :employeeId', { employeeId })
      .andWhere('r.status = :status', { status: CashReturnStatus.PENDING })
      .andWhere('r.deleted_at IS NULL')
      .getRawOne<{ total: string }>();

    const totalCredits = this.roundMoney(Number(creditsRaw?.total ?? 0));
    const totalExpenses = this.roundMoney(Number(expensesRaw?.total ?? 0));
    const totalReturns = this.roundMoney(
      Number(confirmedReturnsRaw?.total ?? 0),
    );
    const pendingReturns = this.roundMoney(
      Number(pendingReturnsRaw?.total ?? 0),
    );
    const availableBalance = this.roundMoney(
      totalCredits - totalExpenses - totalReturns - pendingReturns,
    );

    return {
      employeeId,
      employee,
      totalCredits,
      totalExpenses,
      totalReturns,
      pendingReturns,
      availableBalance,
    };
  }

  async listBalances(): Promise<EmployeeBalance[]> {
    const employees = await this.employeeRepo.find({
      order: { name: 'ASC' },
    });
    const balances: EmployeeBalance[] = [];
    for (const employee of employees) {
      const balance = await this.getEmployeeBalance(employee.id);
      balances.push(balance);
    }
    return balances;
  }

  async createCredit(
    dto: CreateCashCreditDto,
    admin: AuthUserPayload,
  ): Promise<CashCredit> {
    const employee = await this.employeeRepo.findOne({
      where: { id: dto.employeeId },
    });
    if (!employee) throw new NotFoundException('Employee not found');

    const saved = await this.creditRepo.save(
      this.creditRepo.create({
        employeeId: dto.employeeId,
        amount: this.roundMoney(dto.amount),
        creditDate: dto.creditDate,
        notes: dto.notes?.trim() || null,
        createdByAdminId: admin.sub,
      }),
    );
    return this.findCredit(saved.id);
  }

  async findCredits(
    query: FinanceQueryDto,
  ): Promise<PaginatedResult<CashCredit>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = (query.sortOrder ?? 'DESC').toUpperCase() as
      | 'ASC'
      | 'DESC';

    const qb = this.creditRepo
      .createQueryBuilder('c')
      .leftJoinAndSelect('c.employee', 'employee')
      .leftJoinAndSelect('c.createdByAdmin', 'createdByAdmin');

    if (query.employeeId) {
      qb.andWhere('c.employeeId = :employeeId', {
        employeeId: query.employeeId,
      });
    }
    if (query.search) {
      qb.andWhere(
        '(c.notes LIKE :s OR employee.name LIKE :s OR employee.employeeCode LIKE :s)',
        { s: `%${query.search}%` },
      );
    }

    qb.orderBy(`c.${sortBy}`, sortOrder)
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();
    return buildPaginatedResult(data, total, page, limit);
  }

  async findCredit(id: number): Promise<CashCredit> {
    const credit = await this.creditRepo.findOne({
      where: { id },
      relations: { employee: true, createdByAdmin: true },
    });
    if (!credit) throw new NotFoundException('Cash credit not found');
    return credit;
  }

  async removeCredit(id: number): Promise<void> {
    const credit = await this.findCredit(id);
    await this.creditRepo.softRemove(credit);
  }

  async createMyReturn(
    employeeId: number,
    dto: CreateCashReturnDto,
  ): Promise<CashReturn> {
    const balance = await this.getEmployeeBalance(employeeId);
    if (dto.amount > balance.availableBalance) {
      throw new BadRequestException(
        `Return amount exceeds available balance (${balance.availableBalance})`,
      );
    }

    const saved = await this.returnRepo.save(
      this.returnRepo.create({
        employeeId,
        amount: this.roundMoney(dto.amount),
        returnDate: dto.returnDate,
        notes: dto.notes?.trim() || null,
        status: CashReturnStatus.PENDING,
      }),
    );
    return this.findReturn(saved.id);
  }

  async createReturnAsAdmin(
    dto: AdminCreateCashReturnDto,
  ): Promise<CashReturn> {
    const balance = await this.getEmployeeBalance(dto.employeeId);
    if (dto.amount > balance.availableBalance) {
      throw new BadRequestException(
        `Return amount exceeds available balance (${balance.availableBalance})`,
      );
    }

    const saved = await this.returnRepo.save(
      this.returnRepo.create({
        employeeId: dto.employeeId,
        amount: this.roundMoney(dto.amount),
        returnDate: dto.returnDate,
        notes: dto.notes?.trim() || null,
        status: CashReturnStatus.PENDING,
      }),
    );
    return this.findReturn(saved.id);
  }

  async findReturns(
    query: FinanceQueryDto,
  ): Promise<PaginatedResult<CashReturn>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = (query.sortOrder ?? 'DESC').toUpperCase() as
      | 'ASC'
      | 'DESC';

    const qb = this.returnRepo
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.employee', 'employee')
      .leftJoinAndSelect('r.confirmedByAdmin', 'confirmedByAdmin');

    if (query.employeeId) {
      qb.andWhere('r.employeeId = :employeeId', {
        employeeId: query.employeeId,
      });
    }
    if (query.status) {
      qb.andWhere('r.status = :status', { status: query.status });
    }
    if (query.search) {
      qb.andWhere(
        '(r.notes LIKE :s OR employee.name LIKE :s OR employee.employeeCode LIKE :s)',
        { s: `%${query.search}%` },
      );
    }

    qb.orderBy(`r.${sortBy}`, sortOrder)
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();
    return buildPaginatedResult(data, total, page, limit);
  }

  async findReturn(id: number): Promise<CashReturn> {
    const row = await this.returnRepo.findOne({
      where: { id },
      relations: { employee: true, confirmedByAdmin: true },
    });
    if (!row) throw new NotFoundException('Cash return not found');
    return row;
  }

  async findMyReturns(
    employeeId: number,
    query: FinanceQueryDto,
  ): Promise<PaginatedResult<CashReturn>> {
    return this.findReturns({ ...query, employeeId });
  }

  async updateReturnStatus(
    id: number,
    dto: UpdateCashReturnStatusDto,
    admin: AuthUserPayload,
  ): Promise<CashReturn> {
    const row = await this.findReturn(id);
    if (row.status !== CashReturnStatus.PENDING) {
      throw new BadRequestException('Only pending returns can be updated');
    }
    row.status = dto.status;
    row.remarks = dto.remarks?.trim() || null;
    row.confirmedByAdminId = admin.sub;
    row.confirmedAt = new Date();
    await this.returnRepo.save(row);
    return this.findReturn(id);
  }

  async createReconciliation(
    dto: CreateReconciliationDto,
    admin: AuthUserPayload,
  ): Promise<CashReconciliation> {
    const balance = await this.getEmployeeBalance(dto.employeeId);
    const saved = await this.reconciliationRepo.save(
      this.reconciliationRepo.create({
        employeeId: dto.employeeId,
        totalCredits: balance.totalCredits,
        totalExpenses: balance.totalExpenses,
        totalReturns: balance.totalReturns,
        availableBalance: balance.availableBalance,
        notes: dto.notes?.trim() || null,
        status: CashReconciliationStatus.VERIFIED,
        verifiedByAdminId: admin.sub,
        verifiedAt: new Date(),
      }),
    );
    return this.findReconciliation(saved.id);
  }

  async findReconciliations(
    query: FinanceQueryDto,
  ): Promise<PaginatedResult<CashReconciliation>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = (query.sortOrder ?? 'DESC').toUpperCase() as
      | 'ASC'
      | 'DESC';

    const qb = this.reconciliationRepo
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.employee', 'employee')
      .leftJoinAndSelect('r.verifiedByAdmin', 'verifiedByAdmin');

    if (query.employeeId) {
      qb.andWhere('r.employeeId = :employeeId', {
        employeeId: query.employeeId,
      });
    }
    if (query.search) {
      qb.andWhere(
        '(r.notes LIKE :s OR employee.name LIKE :s OR employee.employeeCode LIKE :s)',
        { s: `%${query.search}%` },
      );
    }

    qb.orderBy(`r.${sortBy}`, sortOrder)
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();
    return buildPaginatedResult(data, total, page, limit);
  }

  async findReconciliation(id: number): Promise<CashReconciliation> {
    const row = await this.reconciliationRepo.findOne({
      where: { id },
      relations: { employee: true, verifiedByAdmin: true },
    });
    if (!row) throw new NotFoundException('Reconciliation not found');
    return row;
  }

  async assertExpenseWithinBalance(
    employeeId: number,
    amount: number,
    excludeExpenseId?: number,
  ) {
    const balance = await this.getEmployeeBalance(employeeId);
    let available = balance.availableBalance;
    if (excludeExpenseId) {
      const existing = await this.expenseRepo.findOne({
        where: { id: excludeExpenseId },
      });
      if (
        existing &&
        existing.employeeId === employeeId &&
        existing.status !== ExpenseStatus.REJECTED
      ) {
        available = this.roundMoney(
          available + Number(existing.expenseAmount),
        );
      }
    }
    if (amount > available) {
      throw new BadRequestException(
        `Expense amount exceeds available balance (${available})`,
      );
    }
  }

  async findMyCredits(
    employeeId: number,
    query: FinanceQueryDto,
  ): Promise<PaginatedResult<CashCredit>> {
    return this.findCredits({ ...query, employeeId });
  }

  async findMineOneReturn(id: number, employeeId: number): Promise<CashReturn> {
    const row = await this.findReturn(id);
    if (row.employeeId !== employeeId) {
      throw new ForbiddenException('You can only view your own cash returns');
    }
    return row;
  }

  async removeReturn(id: number): Promise<void> {
    const row = await this.findReturn(id);
    await this.returnRepo.softRemove(row);
  }

  async removeMyReturn(id: number, employeeId: number): Promise<void> {
    const row = await this.findMineOneReturn(id, employeeId);
    if (row.status !== CashReturnStatus.PENDING) {
      throw new BadRequestException('Only pending cash returns can be deleted');
    }
    await this.returnRepo.softRemove(row);
  }
}

import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  AttendanceStatus,
  AuthUserType,
  SalaryType,
  UserStatus,
} from '../../common/enums/index.js';
import type { AuthUserPayload } from '../auth/interfaces/auth-user.interface.js';
import { Employee } from '../employees/entities/employee.entity.js';
import { Overtime } from '../overtime/entities/overtime.entity.js';
import { AttendanceQueryDto } from './dto/attendance-query.dto.js';
import { BulkAttendanceDto } from './dto/bulk-attendance.dto.js';
import { CreateSalaryAdvanceDto } from './dto/create-salary-advance.dto.js';
import { CreateSalaryPaymentDto } from './dto/create-salary-payment.dto.js';
import { EnsureDayAttendanceDto } from './dto/ensure-day-attendance.dto.js';
import { MonthlySalaryReportQueryDto } from './dto/monthly-salary-report-query.dto.js';
import { SalaryAdvanceQueryDto } from './dto/salary-advance-query.dto.js';
import { SalaryPaymentQueryDto } from './dto/salary-payment-query.dto.js';
import { Attendance } from './entities/attendance.entity.js';
import { SalaryAdvance } from './entities/salary-advance.entity.js';
import { buildSalarySlipPdf, type SlipLanguage } from './salary-slip.pdf.js';
import { SalaryPayment } from './entities/salary-payment.entity.js';

@Injectable()
export class SalaryService {
  constructor(
    @InjectRepository(Attendance)
    private readonly attendanceRepo: Repository<Attendance>,
    @InjectRepository(SalaryPayment)
    private readonly paymentRepo: Repository<SalaryPayment>,
    @InjectRepository(SalaryAdvance)
    private readonly advanceRepo: Repository<SalaryAdvance>,
    @InjectRepository(Overtime)
    private readonly overtimeRepo: Repository<Overtime>,
    @InjectRepository(Employee)
    private readonly employeeRepo: Repository<Employee>,
  ) {}

  private toNumber(value: string | number | null | undefined) {
    return Number(value ?? 0);
  }

  async listEmployeesForAttendance() {
    return this.employeeRepo.find({
      order: { name: 'ASC', id: 'ASC' },
    });
  }

  /** Default: ABSENT for employees with no mark. */
  async ensureDayAttendance(
    dto: EnsureDayAttendanceDto,
    user?: AuthUserPayload,
  ) {
    const employees = await this.employeeRepo.find({
      order: { id: 'ASC' },
    });
    const adminId =
      user?.userType === AuthUserType.ADMIN ? user.sub : null;
    const defaultStatus = this.defaultAttendanceStatusForDate(dto.date);
    const created: Attendance[] = [];

    for (const emp of employees) {
      let row = await this.attendanceRepo.findOne({
        where: { employeeId: emp.id, date: dto.date },
        withDeleted: true,
      });

      if (row && !row.deletedAt) {
        continue;
      }

      if (row?.deletedAt) {
        row.deletedAt = null;
        row.status = defaultStatus;
        row.remarks = row.remarks ?? null;
        row.markedByAdminId = adminId;
        created.push(await this.attendanceRepo.save(row));
        continue;
      }

      created.push(
        await this.attendanceRepo.save(
          this.attendanceRepo.create({
            employeeId: emp.id,
            date: dto.date,
            status: defaultStatus,
            remarks: null,
            markedByAdminId: adminId,
          }),
        ),
      );
    }

    return {
      date: dto.date,
      createdCount: created.length,
      created,
    };
  }

  private defaultAttendanceStatusForDate(_date: string): AttendanceStatus {
    return AttendanceStatus.ABSENT;
  }

  private monthRange(year: number, month: number) {
    const from = `${year}-${String(month).padStart(2, '0')}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const to = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    return { from, to };
  }

  async bulkMarkAttendance(dto: BulkAttendanceDto, user: AuthUserPayload) {
    const uniqueIds = [...new Set(dto.employeeIds.map(Number))];
    const employees = await this.employeeRepo.find({
      where: { id: In(uniqueIds) },
    });
    if (employees.length !== uniqueIds.length) {
      throw new BadRequestException('One or more employees are invalid');
    }

    const adminId =
      user.userType === AuthUserType.ADMIN ? user.sub : null;
    const results: Attendance[] = [];

    for (const employeeId of uniqueIds) {
      let row = await this.attendanceRepo.findOne({
        where: { employeeId, date: dto.date },
        withDeleted: true,
      });

      if (row) {
        if (row.deletedAt) {
          row.deletedAt = null;
        }
        row.status = dto.status;
        row.remarks = dto.remarks?.trim() || null;
        row.markedByAdminId = adminId;
        results.push(await this.attendanceRepo.save(row));
      } else {
        results.push(
          await this.attendanceRepo.save(
            this.attendanceRepo.create({
              employeeId,
              date: dto.date,
              status: dto.status,
              remarks: dto.remarks?.trim() || null,
              markedByAdminId: adminId,
            }),
          ),
        );
      }
    }

    return results;
  }

  async findAttendance(query: AttendanceQueryDto) {
    const qb = this.attendanceRepo
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.employee', 'employee')
      .leftJoinAndSelect('a.markedByAdmin', 'markedByAdmin')
      .where('a.deleted_at IS NULL')
      .orderBy('a.date', 'DESC')
      .addOrderBy('a.id', 'DESC');

    if (query.from) qb.andWhere('a.date >= :from', { from: query.from });
    if (query.to) qb.andWhere('a.date <= :to', { to: query.to });
    if (query.employeeId) {
      qb.andWhere('a.employee_id = :employeeId', {
        employeeId: query.employeeId,
      });
    }
    if (query.status) {
      qb.andWhere('a.status = :status', { status: query.status });
    }

    return qb.getMany();
  }

  async removeAttendance(id: number) {
    const row = await this.attendanceRepo.findOne({ where: { id } });
    if (!row) throw new NotFoundException('Attendance record not found');
    await this.attendanceRepo.softRemove(row);
    return { success: true };
  }

  async findPayments(query: SalaryPaymentQueryDto) {
    const qb = this.paymentRepo
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.employee', 'employee')
      .leftJoinAndSelect('p.createdByAdmin', 'createdByAdmin')
      .where('p.deleted_at IS NULL')
      .orderBy('p.payment_date', 'DESC')
      .addOrderBy('p.id', 'DESC');

    if (query.employeeId) {
      qb.andWhere('p.employee_id = :employeeId', {
        employeeId: query.employeeId,
      });
    }
    if (query.year) qb.andWhere('p.year = :year', { year: query.year });
    if (query.month) qb.andWhere('p.month = :month', { month: query.month });

    return qb.getMany();
  }

  async createPayment(dto: CreateSalaryPaymentDto, user: AuthUserPayload) {
    const employee = await this.employeeRepo.findOne({
      where: { id: dto.employeeId },
    });
    if (!employee) throw new BadRequestException('Invalid employee');

    return this.paymentRepo.save(
      this.paymentRepo.create({
        employeeId: dto.employeeId,
        year: dto.year,
        month: dto.month,
        amount: dto.amount,
        paymentMethod: dto.paymentMethod,
        paymentDate: dto.paymentDate,
        notes: dto.notes?.trim() || null,
        createdByAdminId:
          user.userType === AuthUserType.ADMIN ? user.sub : null,
      }),
    );
  }

  async getPaymentSlip(id: number, language: SlipLanguage = 'en') {
    const payment = await this.paymentRepo.findOne({ where: { id } });
    if (!payment) throw new NotFoundException('Salary payment not found');

    const report = await this.monthlyReport({
      year: payment.year,
      month: payment.month,
      employeeId: payment.employeeId,
    });
    const row = report.rows[0];

    // Payments already made for this month before this one
    const prior = await this.paymentRepo
      .createQueryBuilder('p')
      .select('COALESCE(SUM(p.amount), 0)', 'total')
      .where('p.employee_id = :employeeId', {
        employeeId: payment.employeeId,
      })
      .andWhere('p.year = :year', { year: payment.year })
      .andWhere('p.month = :month', { month: payment.month })
      .andWhere('p.id < :id', { id: payment.id })
      .andWhere('p.deleted_at IS NULL')
      .getRawOne<{ total: string }>();
    const previouslyPaid = Number(this.toNumber(prior?.total).toFixed(2));
    const amountPaid = this.toNumber(payment.amount);
    const salary = row?.payable ?? 0;
    const overtimeAmount = row?.overtimeAmount ?? 0;
    const advance = row?.advance ?? 0;
    const pdf = await buildSalarySlipPdf({
      language,
      year: payment.year,
      month: payment.month,
      employeeName: payment.employee?.name ?? String(payment.employeeId),
      employeeCode: payment.employee?.employeeCode ?? '-',
      paymentDate: payment.paymentDate,
      paymentMethod: payment.paymentMethod,
      daysPresent: row?.presentDays ?? 0,
      daysAbsent: row?.absentDays ?? 0,
      salary,
      overtimeHours: row?.overtimeHours ?? 0,
      overtimeAmount,
      advance,
      previouslyPaid,
      amountPaid,
    });

    const safeName = (payment.employee?.name ?? 'employee')
      .replace(/[^a-z0-9]+/gi, '_')
      .replace(/^_+|_+$/g, '');
    return {
      pdf,
      fileName: `salary-slip-${safeName}-${payment.year}-${String(payment.month).padStart(2, '0')}.pdf`,
    };
  }

  async removePayment(id: number) {
    const row = await this.paymentRepo.findOne({ where: { id } });
    if (!row) throw new NotFoundException('Salary payment not found');
    await this.paymentRepo.softRemove(row);
    return { success: true };
  }

  async findAdvances(query: SalaryAdvanceQueryDto) {
    const qb = this.advanceRepo
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.employee', 'employee')
      .leftJoinAndSelect('a.createdByAdmin', 'createdByAdmin')
      .where('a.deleted_at IS NULL')
      .orderBy('a.advance_date', 'DESC')
      .addOrderBy('a.id', 'DESC');

    if (query.employeeId) {
      qb.andWhere('a.employee_id = :employeeId', {
        employeeId: query.employeeId,
      });
    }
    if (query.year && query.month) {
      const { from, to } = this.monthRange(query.year, query.month);
      qb.andWhere('a.advance_date >= :from', { from });
      qb.andWhere('a.advance_date <= :to', { to });
    } else if (query.year) {
      qb.andWhere('YEAR(a.advance_date) = :year', { year: query.year });
    }

    return qb.getMany();
  }

  async createAdvance(dto: CreateSalaryAdvanceDto, user: AuthUserPayload) {
    const employee = await this.employeeRepo.findOne({
      where: { id: dto.employeeId },
    });
    if (!employee) throw new BadRequestException('Invalid employee');

    return this.advanceRepo.save(
      this.advanceRepo.create({
        employeeId: dto.employeeId,
        amount: dto.amount,
        description: dto.description?.trim() ?? '',
        advanceDate: dto.advanceDate,
        createdByAdminId:
          user.userType === AuthUserType.ADMIN ? user.sub : null,
      }),
    );
  }

  async removeAdvance(id: number) {
    const row = await this.advanceRepo.findOne({ where: { id } });
    if (!row) throw new NotFoundException('Salary advance not found');
    await this.advanceRepo.softRemove(row);
    return { success: true };
  }

  async monthlyReport(query: MonthlySalaryReportQueryDto) {
    const { from, to } = this.monthRange(query.year, query.month);

    const empQb = this.employeeRepo
      .createQueryBuilder('e')
      .where('e.deleted_at IS NULL')
      .orderBy('e.name', 'ASC');

    if (query.employeeId) {
      empQb.andWhere('e.id = :employeeId', { employeeId: query.employeeId });
    } else {
      empQb.andWhere('e.status = :status', { status: UserStatus.ACTIVE });
    }

    const employees = await empQb.getMany();
    if (!employees.length) {
      return {
        year: query.year,
        month: query.month,
        summary: {
          employeeCount: 0,
          totalPayable: 0,
          totalPaid: 0,
          totalAdvance: 0,
          totalOvertime: 0,
          totalBalance: 0,
          totalPresentDays: 0,
          totalAbsentDays: 0,
        },
        rows: [],
      };
    }

    const ids = employees.map((e) => e.id);

    const attendanceRows = await this.attendanceRepo
      .createQueryBuilder('a')
      .select('a.employee_id', 'employeeId')
      .addSelect('a.status', 'status')
      .addSelect('COUNT(*)', 'cnt')
      .where('a.employee_id IN (:...ids)', { ids })
      .andWhere('a.date >= :from', { from })
      .andWhere('a.date <= :to', { to })
      .andWhere('a.deleted_at IS NULL')
      .groupBy('a.employee_id')
      .addGroupBy('a.status')
      .getRawMany<{ employeeId: string; status: AttendanceStatus; cnt: string }>();

    const presentMap = new Map<number, number>();
    const absentMap = new Map<number, number>();
    for (const row of attendanceRows) {
      const id = Number(row.employeeId);
      const cnt = Number(row.cnt);
      const add = (map: Map<number, number>, value: number) =>
        map.set(id, (map.get(id) ?? 0) + value);
      if (row.status === AttendanceStatus.PRESENT) add(presentMap, cnt);
      if (row.status === AttendanceStatus.ABSENT) add(absentMap, cnt);
      // A half-day absence counts as half a present day and half an absent day
      if (row.status === AttendanceStatus.HALF_DAY_ABSENT) {
        add(presentMap, cnt * 0.5);
        add(absentMap, cnt * 0.5);
      }
    }

    const paymentRows = await this.paymentRepo
      .createQueryBuilder('p')
      .select('p.employee_id', 'employeeId')
      .addSelect('COALESCE(SUM(p.amount), 0)', 'total')
      .where('p.employee_id IN (:...ids)', { ids })
      .andWhere('p.year = :year', { year: query.year })
      .andWhere('p.month = :month', { month: query.month })
      .andWhere('p.deleted_at IS NULL')
      .groupBy('p.employee_id')
      .getRawMany<{ employeeId: string; total: string }>();

    const paidMap = new Map(
      paymentRows.map((r) => [Number(r.employeeId), this.toNumber(r.total)]),
    );

    const advanceRows = await this.advanceRepo
      .createQueryBuilder('adv')
      .select('adv.employee_id', 'employeeId')
      .addSelect('COALESCE(SUM(adv.amount), 0)', 'total')
      .where('adv.employee_id IN (:...ids)', { ids })
      .andWhere('adv.advance_date >= :from', { from })
      .andWhere('adv.advance_date <= :to', { to })
      .andWhere('adv.deleted_at IS NULL')
      .groupBy('adv.employee_id')
      .getRawMany<{ employeeId: string; total: string }>();

    const advanceMap = new Map(
      advanceRows.map((r) => [Number(r.employeeId), this.toNumber(r.total)]),
    );

    const overtimeRows = await this.overtimeRepo
      .createQueryBuilder('ot')
      .select('ot.employee_id', 'employeeId')
      .addSelect('COALESCE(SUM(ot.amount), 0)', 'total')
      .addSelect('COALESCE(SUM(ot.hours), 0)', 'hours')
      .where('ot.employee_id IN (:...ids)', { ids })
      .andWhere('ot.overtime_date >= :from', { from })
      .andWhere('ot.overtime_date <= :to', { to })
      .andWhere('ot.deleted_at IS NULL')
      .groupBy('ot.employee_id')
      .getRawMany<{ employeeId: string; total: string; hours: string }>();

    const overtimeMap = new Map(
      overtimeRows.map((r) => [
        Number(r.employeeId),
        { amount: this.toNumber(r.total), hours: this.toNumber(r.hours) },
      ]),
    );

    const rows = employees.map((emp) => {
      const salaryAmount = this.toNumber(emp.salaryAmount);
      const presentDays = presentMap.get(emp.id) ?? 0;
      const absentDays = absentMap.get(emp.id) ?? 0;
      const salaryType = emp.salaryType ?? SalaryType.DAILY;
      const payable =
        salaryType === SalaryType.MONTHLY
          ? salaryAmount
          : Number((presentDays * salaryAmount).toFixed(2));
      const paid = Number((paidMap.get(emp.id) ?? 0).toFixed(2));
      const advance = Number((advanceMap.get(emp.id) ?? 0).toFixed(2));
      const overtimeAmount = Number(
        (overtimeMap.get(emp.id)?.amount ?? 0).toFixed(2),
      );
      const overtimeHours = Number(
        (overtimeMap.get(emp.id)?.hours ?? 0).toFixed(2),
      );
      // Overtime is payable too: balance = payable + overtime - paid - advance
      const balance = Number(
        (payable + overtimeAmount - paid - advance).toFixed(2),
      );

      return {
        employeeId: emp.id,
        employeeName: emp.name,
        employeeCode: emp.employeeCode,
        salaryType,
        salaryAmount,
        presentDays,
        absentDays,
        payable,
        paid,
        advance,
        overtimeHours,
        overtimeAmount,
        balance,
      };
    });

    const summary = rows.reduce(
      (acc, row) => {
        acc.totalPayable += row.payable;
        acc.totalPaid += row.paid;
        acc.totalAdvance += row.advance;
        acc.totalOvertime += row.overtimeAmount;
        acc.totalBalance += row.balance;
        acc.totalPresentDays += row.presentDays;
        acc.totalAbsentDays += row.absentDays;
        return acc;
      },
      {
        employeeCount: rows.length,
        totalPayable: 0,
        totalPaid: 0,
        totalAdvance: 0,
        totalOvertime: 0,
        totalBalance: 0,
        totalPresentDays: 0,
        totalAbsentDays: 0,
      },
    );

    return {
      year: query.year,
      month: query.month,
      summary: {
        employeeCount: summary.employeeCount,
        totalPayable: Number(summary.totalPayable.toFixed(2)),
        totalPaid: Number(summary.totalPaid.toFixed(2)),
        totalAdvance: Number(summary.totalAdvance.toFixed(2)),
        totalOvertime: Number(summary.totalOvertime.toFixed(2)),
        totalBalance: Number(summary.totalBalance.toFixed(2)),
        totalPresentDays: summary.totalPresentDays,
        totalAbsentDays: summary.totalAbsentDays,
      },
      rows,
    };
  }

  async employeeStatusReport(employeeId: number, year: number, month: number) {
    const employee = await this.employeeRepo.findOne({
      where: { id: employeeId },
    });
    if (!employee) throw new NotFoundException('Employee not found');

    const { from, to } = this.monthRange(year, month);
    const [attendance, payments, advances, report] = await Promise.all([
      this.findAttendance({ from, to, employeeId }),
      this.findPayments({ year, month, employeeId }),
      this.findAdvances({ year, month, employeeId }),
      this.monthlyReport({ year, month, employeeId }),
    ]);

    const row = report.rows[0] ?? {
      employeeId: employee.id,
      employeeName: employee.name,
      employeeCode: employee.employeeCode,
      salaryType: employee.salaryType ?? SalaryType.DAILY,
      salaryAmount: this.toNumber(employee.salaryAmount),
      presentDays: 0,
      absentDays: 0,
      payable: 0,
      paid: 0,
      advance: 0,
      overtimeHours: 0,
      overtimeAmount: 0,
      balance: 0,
    };

    return {
      year,
      month,
      summary: {
        presentDays: row.presentDays,
        absentDays: row.absentDays,
        salaryType: row.salaryType,
        salaryAmount: row.salaryAmount,
        payable: row.payable,
        paid: row.paid,
        advance: row.advance,
        overtimeHours: row.overtimeHours,
        overtime: row.overtimeAmount,
        balance: row.balance,
      },
      attendance,
      payments: payments.map((p) => ({
        id: p.id,
        year: p.year,
        month: p.month,
        amount: this.toNumber(p.amount),
        paymentMethod: p.paymentMethod,
        paymentDate: p.paymentDate,
        notes: p.notes,
        createdAt: p.createdAt,
      })),
      advances: advances.map((a) => ({
        id: a.id,
        amount: this.toNumber(a.amount),
        description: a.description,
        advanceDate: a.advanceDate,
        createdAt: a.createdAt,
      })),
    };
  }
}

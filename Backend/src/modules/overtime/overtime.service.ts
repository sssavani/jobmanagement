import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthUserType } from '../../common/enums/index.js';
import type { AuthUserPayload } from '../auth/interfaces/auth-user.interface.js';
import { Employee } from '../employees/entities/employee.entity.js';
import { CreateOvertimeDto } from './dto/create-overtime.dto.js';
import { OvertimeQueryDto } from './dto/overtime-query.dto.js';
import { Overtime } from './entities/overtime.entity.js';

@Injectable()
export class OvertimeService {
  constructor(
    @InjectRepository(Overtime)
    private readonly overtimeRepo: Repository<Overtime>,
    @InjectRepository(Employee)
    private readonly employeeRepo: Repository<Employee>,
  ) {}

  private monthRange(year: number, month: number) {
    const from = `${year}-${String(month).padStart(2, '0')}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const to = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    return { from, to };
  }

  listEmployees() {
    return this.employeeRepo.find({ order: { name: 'ASC', id: 'ASC' } });
  }

  async findAll(query: OvertimeQueryDto) {
    const qb = this.overtimeRepo
      .createQueryBuilder('o')
      .leftJoinAndSelect('o.employee', 'employee')
      .leftJoinAndSelect('o.createdByAdmin', 'createdByAdmin')
      .where('o.deleted_at IS NULL')
      .orderBy('o.overtime_date', 'DESC')
      .addOrderBy('o.id', 'DESC');

    if (query.employeeId) {
      qb.andWhere('o.employee_id = :employeeId', {
        employeeId: query.employeeId,
      });
    }
    if (query.year && query.month) {
      const { from, to } = this.monthRange(query.year, query.month);
      qb.andWhere('o.overtime_date >= :from', { from });
      qb.andWhere('o.overtime_date <= :to', { to });
    } else if (query.year) {
      qb.andWhere('YEAR(o.overtime_date) = :year', { year: query.year });
    }

    const rows = await qb.getMany();
    const totals = rows.reduce(
      (acc, r) => {
        acc.totalHours += Number(r.hours);
        acc.totalAmount += Number(r.amount);
        return acc;
      },
      { totalHours: 0, totalAmount: 0 },
    );

    return {
      summary: {
        count: rows.length,
        totalHours: Number(totals.totalHours.toFixed(2)),
        totalAmount: Number(totals.totalAmount.toFixed(2)),
      },
      rows,
    };
  }

  async create(dto: CreateOvertimeDto, user: AuthUserPayload) {
    const employee = await this.employeeRepo.findOne({
      where: { id: dto.employeeId },
    });
    if (!employee) throw new BadRequestException('Invalid employee');

    const amount = Number((dto.hours * dto.ratePerHour).toFixed(2));

    return this.overtimeRepo.save(
      this.overtimeRepo.create({
        employeeId: dto.employeeId,
        overtimeDate: dto.overtimeDate,
        hours: dto.hours,
        ratePerHour: dto.ratePerHour,
        amount,
        notes: dto.notes?.trim() || null,
        createdByAdminId:
          user.userType === AuthUserType.ADMIN ? user.sub : null,
      }),
    );
  }

  async remove(id: number) {
    const row = await this.overtimeRepo.findOne({ where: { id } });
    if (!row) throw new NotFoundException('Overtime record not found');
    await this.overtimeRepo.softRemove(row);
    return { success: true };
  }
}

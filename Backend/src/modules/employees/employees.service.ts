import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Not, Repository } from 'typeorm';
import {
  buildPaginatedResult,
  PaginatedResult,
} from '../../common/dto/pagination.dto.js';
import { JobWorkTaskStatus } from '../../common/enums/index.js';
import { UsernameUniquenessService } from '../../common/services/username-uniqueness.service.js';
import {
  generateEmployeeCode,
} from '../../common/utils/code-generator.util.js';
import { hashPassword } from '../../common/utils/password.util.js';
import { JobWorkTask } from '../job-work-tasks/entities/job-work-task.entity.js';
import { Employee } from './entities/employee.entity.js';
import { CreateEmployeeDto } from './dto/create-employee.dto.js';
import { UpdateEmployeeDto } from './dto/update-employee.dto.js';
import { EmployeeQueryDto } from './dto/employee-query.dto.js';

@Injectable()
export class EmployeesService {
  constructor(
    @InjectRepository(Employee)
    private readonly repo: Repository<Employee>,
    @InjectRepository(JobWorkTask)
    private readonly taskRepo: Repository<JobWorkTask>,
    private readonly usernameUniqueness: UsernameUniquenessService,
  ) {}

  private stripSalaryFields<T extends Employee>(
    emp: T,
    includeSalary: boolean,
  ): T {
    if (!includeSalary) {
      delete (emp as { salaryType?: unknown }).salaryType;
      delete (emp as { salaryAmount?: unknown }).salaryAmount;
    }
    return emp;
  }

  async findAll(
    query: EmployeeQueryDto,
    includeSalary = false,
  ): Promise<PaginatedResult<Employee>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = (query.sortOrder ?? 'DESC').toUpperCase() as
      | 'ASC'
      | 'DESC';

    const qb = this.repo.createQueryBuilder('emp');
    if (query.status) {
      qb.andWhere('emp.status = :status', { status: query.status });
    }
    if (query.search) {
      qb.andWhere(
        '(emp.name LIKE :s OR emp.email LIKE :s OR emp.employeeCode LIKE :s OR emp.username LIKE :s)',
        { s: `%${query.search}%` },
      );
    }
    qb.orderBy(`emp.${sortBy}`, sortOrder)
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();

    if (!data.length) {
      return buildPaginatedResult(data, total, page, limit);
    }

    const incompleteCounts = await this.taskRepo
      .createQueryBuilder('t')
      .select('t.assigned_employee_id', 'employeeId')
      .addSelect('COUNT(*)', 'cnt')
      .where('t.assigned_employee_id IN (:...ids)', {
        ids: data.map((e) => e.id),
      })
      .andWhere('t.status != :completed', {
        completed: JobWorkTaskStatus.COMPLETED,
      })
      .groupBy('t.assigned_employee_id')
      .getRawMany<{ employeeId: string; cnt: string }>();

    const incompleteMap = new Map(
      incompleteCounts.map((r) => [Number(r.employeeId), Number(r.cnt)]),
    );

    const withFlags = data.map((emp) => {
      const incompleteTaskCount = incompleteMap.get(emp.id) ?? 0;
      return this.stripSalaryFields(
        Object.assign(emp, {
          incompleteTaskCount,
          canDelete: incompleteTaskCount === 0,
        }),
        includeSalary,
      );
    });

    return buildPaginatedResult(withFlags, total, page, limit);
  }

  async findOne(
    id: number,
    includeSalary = false,
  ): Promise<Employee & { assignmentSummary?: object }> {
    const emp = await this.repo.findOne({ where: { id } });
    if (!emp) throw new NotFoundException('Employee not found');

    const currentAssignments = await this.taskRepo.find({
      where: { assignedEmployeeId: id },
      relations: { job: true, jobWorkType: true },
      order: { updatedAt: 'DESC' },
      take: 20,
    });

    return this.stripSalaryFields(
      Object.assign(emp, {
        currentAssignments,
        assignmentCount: currentAssignments.length,
      }),
      includeSalary,
    );
  }

  async create(
    dto: CreateEmployeeDto,
    includeSalary = false,
  ): Promise<Employee> {
    const username = dto.username.trim();
    await this.usernameUniqueness.assertAvailable(username);

    const emailDup = await this.repo.findOne({ where: { email: dto.email } });
    if (emailDup) throw new ConflictException('Email already exists');

    const { password, salaryType, salaryAmount, ...rest } = dto;
    const employeeCode = await generateEmployeeCode(this.repo);
    const entity = this.repo.create({
      ...rest,
      username,
      employeeCode,
      passwordHash: await hashPassword(password),
      ...(includeSalary
        ? {
            ...(salaryType !== undefined ? { salaryType } : {}),
            ...(salaryAmount !== undefined ? { salaryAmount } : {}),
          }
        : {}),
    });
    const saved = await this.repo.save(entity);
    const created = await this.repo.findOneOrFail({ where: { id: saved.id } });
    return this.stripSalaryFields(created, includeSalary);
  }

  async update(
    id: number,
    dto: UpdateEmployeeDto,
    includeSalary = false,
  ): Promise<Employee> {
    const emp = await this.repo.findOne({ where: { id } });
    if (!emp) throw new NotFoundException('Employee not found');

    const { password, username, salaryType, salaryAmount, ...rest } = dto;

    if (username !== undefined) {
      const nextUsername = username.trim();
      if (nextUsername.toLowerCase() !== emp.username.toLowerCase()) {
        await this.usernameUniqueness.assertAvailable(nextUsername, {
          type: 'employee',
          id,
        });
      }
      emp.username = nextUsername;
    }

    if (dto.email && dto.email !== emp.email) {
      const dup = await this.repo.findOne({ where: { email: dto.email } });
      if (dup) throw new ConflictException('Email already exists');
    }

    Object.assign(emp, rest);
    if (includeSalary) {
      if (salaryType !== undefined) emp.salaryType = salaryType;
      if (salaryAmount !== undefined) emp.salaryAmount = salaryAmount;
    }
    if (password) {
      emp.passwordHash = await hashPassword(password);
    }
    await this.repo.save(emp);
    const updated = await this.repo.findOneOrFail({ where: { id } });
    return this.stripSalaryFields(updated, includeSalary);
  }

  async remove(id: number): Promise<{ success: boolean }> {
    const emp = await this.repo.findOne({ where: { id } });
    if (!emp) throw new NotFoundException('Employee not found');

    const incompleteTaskCount = await this.taskRepo.count({
      where: {
        assignedEmployeeId: id,
        status: Not(In([JobWorkTaskStatus.COMPLETED])),
      },
    });

    if (incompleteTaskCount > 0) {
      throw new BadRequestException(
        `Cannot delete employee "${emp.name}" because they have ${incompleteTaskCount} incomplete assigned task(s). Complete or reassign those tasks first.`,
      );
    }

    await this.repo.softRemove(emp);
    return { success: true };
  }
}

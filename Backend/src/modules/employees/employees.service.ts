import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Repository } from 'typeorm';
import {
  buildPaginatedResult,
  PaginatedResult,
} from '../../common/dto/pagination.dto.js';
import { generateEmployeeCode } from '../../common/utils/code-generator.util.js';
import { Employee } from './entities/employee.entity.js';
import { CreateEmployeeDto } from './dto/create-employee.dto.js';
import { UpdateEmployeeDto } from './dto/update-employee.dto.js';
import { EmployeeQueryDto } from './dto/employee-query.dto.js';

@Injectable()
export class EmployeesService {
  constructor(
    @InjectRepository(Employee)
    private readonly repo: Repository<Employee>,
    private readonly config: ConfigService,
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
        '(emp.name LIKE :s OR emp.employeeCode LIKE :s OR emp.mobile LIKE :s)',
        { s: `%${query.search}%` },
      );
    }
    qb.orderBy(`emp.${sortBy}`, sortOrder)
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();
    const withFlags = data.map((emp) =>
      this.stripSalaryFields(
        Object.assign(emp, {
          incompleteTaskCount: 0,
          canDelete: true,
        }),
        includeSalary,
      ),
    );

    return buildPaginatedResult(withFlags, total, page, limit);
  }

  async findOne(id: number, includeSalary = false): Promise<Employee> {
    const emp = await this.repo.findOne({ where: { id } });
    if (!emp) throw new NotFoundException('Employee not found');
    return this.stripSalaryFields(emp, includeSalary);
  }

  async create(
    dto: CreateEmployeeDto,
    includeSalary = false,
  ): Promise<Employee> {
    const { salaryType, salaryAmount, ...rest } = dto;
    const employeeCode = await generateEmployeeCode(this.repo);
    const entity = this.repo.create({
      ...rest,
      employeeCode,
      username: null,
      passwordHash: null,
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

    const { salaryType, salaryAmount, ...rest } = dto;

    Object.assign(emp, rest);
    if (includeSalary) {
      if (salaryType !== undefined) emp.salaryType = salaryType;
      if (salaryAmount !== undefined) emp.salaryAmount = salaryAmount;
    }
    emp.username = null;
    emp.passwordHash = null;
    await this.repo.save(emp);
    const updated = await this.repo.findOneOrFail({ where: { id } });
    return this.stripSalaryFields(updated, includeSalary);
  }

  async uploadPhoto(
    id: number,
    file: Express.Multer.File,
    includeSalary = false,
  ): Promise<Employee> {
    if (!file) {
      throw new BadRequestException('Photo file is required');
    }
    if (!file.mimetype?.startsWith('image/')) {
      throw new BadRequestException('Only image files are allowed');
    }

    const emp = await this.repo.findOne({ where: { id } });
    if (!emp) throw new NotFoundException('Employee not found');

    const basePath =
      this.config.get<string>('storage.localPath') ?? './uploads';
    const empDir = path.join(basePath, 'employees', String(id));
    await mkdir(empDir, { recursive: true });

    const safeName = `${Date.now()}-${file.originalname.replace(/[^\w.\-]+/g, '_')}`;
    const absolutePath = path.join(empDir, safeName);
    await writeFile(absolutePath, file.buffer);

    if (emp.photoPath) {
      const previous = path.join(basePath, emp.photoPath);
      try {
        await unlink(previous);
      } catch {
        // ignore missing previous file
      }
    }

    emp.photoPath = path
      .join('employees', String(id), safeName)
      .replace(/\\/g, '/');
    await this.repo.save(emp);
    return this.findOne(id, includeSalary);
  }

  async remove(id: number): Promise<{ success: boolean }> {
    const emp = await this.repo.findOne({ where: { id } });
    if (!emp) throw new NotFoundException('Employee not found');
    await this.repo.softRemove(emp);
    return { success: true };
  }
}

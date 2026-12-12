import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  buildPaginatedResult,
  PaginatedResult,
} from '../../common/dto/pagination.dto.js';
import { UsernameUniquenessService } from '../../common/services/username-uniqueness.service.js';
import { generateCustomerCode } from '../../common/utils/code-generator.util.js';
import { hashPassword } from '../../common/utils/password.util.js';
import { Customer } from './entities/customer.entity.js';
import { Job } from '../jobs/entities/job.entity.js';
import { CreateCustomerDto } from './dto/create-customer.dto.js';
import { UpdateCustomerDto } from './dto/update-customer.dto.js';
import { CustomerQueryDto } from './dto/customer-query.dto.js';

@Injectable()
export class CustomersService {
  constructor(
    @InjectRepository(Customer)
    private readonly repo: Repository<Customer>,
    @InjectRepository(Job)
    private readonly jobRepo: Repository<Job>,
    private readonly usernameUniqueness: UsernameUniquenessService,
  ) {}

  async findAll(query: CustomerQueryDto): Promise<PaginatedResult<Customer>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = (query.sortOrder ?? 'DESC').toUpperCase() as
      | 'ASC'
      | 'DESC';

    const qb = this.repo.createQueryBuilder('c');
    if (query.status) {
      qb.andWhere('c.status = :status', { status: query.status });
    }
    if (query.search) {
      qb.andWhere(
        '(c.customerName LIKE :s OR c.customerCode LIKE :s OR c.companyName LIKE :s OR c.username LIKE :s)',
        { s: `%${query.search}%` },
      );
    }
    qb.orderBy(`c.${sortBy}`, sortOrder)
      .skip((page - 1) * limit)
      .take(limit);

    const [rows, total] = await qb.getManyAndCount();

    const counts = rows.length
      ? await this.jobRepo
          .createQueryBuilder('j')
          .select('j.customer_id', 'customerId')
          .addSelect('COUNT(*)', 'cnt')
          .where('j.customer_id IN (:...ids)', { ids: rows.map((r) => r.id) })
          .groupBy('j.customer_id')
          .getRawMany<{ customerId: string; cnt: string }>()
      : [];
    const countMap = new Map(counts.map((c) => [Number(c.customerId), Number(c.cnt)]));
    const data = rows.map((r) => {
      const jobCount = countMap.get(r.id) ?? 0;
      return Object.assign(r, { jobCount, canDelete: jobCount === 0 });
    });

    return buildPaginatedResult(data, total, page, limit);
  }

  async findOne(id: number): Promise<Customer> {
    const c = await this.repo.findOne({ where: { id } });
    if (!c) throw new NotFoundException('Customer not found');
    return c;
  }

  private async assertUniqueCompanyName(
    companyName: string,
    excludeId?: number,
  ) {
    const normalized = companyName.trim();
    if (!normalized) {
      throw new BadRequestException('Company Name is required');
    }
    const qb = this.repo
      .createQueryBuilder('c')
      .withDeleted()
      .where('LOWER(c.companyName) = LOWER(:companyName)', {
        companyName: normalized,
      });
    if (excludeId) {
      qb.andWhere('c.id != :excludeId', { excludeId });
    }
    const dup = await qb.getOne();
    if (dup) {
      throw new ConflictException('Company Name already exists');
    }
    return normalized;
  }

  async create(dto: CreateCustomerDto): Promise<Customer> {
    const username = dto.username.trim();
    await this.usernameUniqueness.assertAvailable(username);

    const customerCode = await generateCustomerCode(this.repo);
    const { password, ...rest } = dto;
    const companyName = await this.assertUniqueCompanyName(dto.companyName);
    const customerName =
      dto.customerName?.trim() || companyName || username;
    const saved = await this.repo.save(
      this.repo.create({
        ...rest,
        companyName,
        customerName,
        username,
        customerCode,
        passwordHash: await hashPassword(password),
      }),
    );
    return this.findOne(saved.id);
  }

  async update(id: number, dto: UpdateCustomerDto): Promise<Customer> {
    const c = await this.findOne(id);
    const { password, username, companyName, ...rest } = dto;

    if (username !== undefined) {
      const nextUsername = username.trim();
      if (!nextUsername) {
        throw new ConflictException('Username is required');
      }
      if (nextUsername.toLowerCase() !== (c.username ?? '').toLowerCase()) {
        await this.usernameUniqueness.assertAvailable(nextUsername, {
          type: 'customer',
          id,
        });
      }
      c.username = nextUsername;
    }

    if (companyName !== undefined) {
      c.companyName = await this.assertUniqueCompanyName(companyName, id);
    }

    Object.assign(c, rest);
    if (password) {
      c.passwordHash = await hashPassword(password);
    }
    await this.repo.save(c);
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    const c = await this.findOne(id);
    const jobCount = await this.jobRepo.count({ where: { customerId: id } });
    if (jobCount > 0) {
      throw new BadRequestException(
        `Cannot delete customer "${c.companyName || c.customerName}" because they have ${jobCount} job(s).`,
      );
    }
    // Free unique company name so it can be reused after soft-delete.
    if (c.companyName) {
      c.companyName = `${c.companyName}__deleted_${c.id}`;
      await this.repo.save(c);
    }
    await this.repo.softRemove(c);
  }
}

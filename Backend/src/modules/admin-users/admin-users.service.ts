import {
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
import { hashPassword } from '../../common/utils/password.util.js';
import { AdminUser } from './entities/admin-user.entity.js';
import { CreateAdminUserDto } from './dto/create-admin-user.dto.js';
import { UpdateAdminUserDto } from './dto/update-admin-user.dto.js';
import { AdminUserQueryDto } from './dto/admin-user-query.dto.js';

@Injectable()
export class AdminUsersService {
  constructor(
    @InjectRepository(AdminUser)
    private readonly repo: Repository<AdminUser>,
    private readonly usernameUniqueness: UsernameUniquenessService,
  ) {}

  async findAll(
    query: AdminUserQueryDto,
  ): Promise<PaginatedResult<AdminUser>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = (query.sortOrder ?? 'DESC').toUpperCase() as
      | 'ASC'
      | 'DESC';

    const qb = this.repo
      .createQueryBuilder('admin')
      .leftJoinAndSelect('admin.role', 'role');

    if (query.status) {
      qb.andWhere('admin.status = :status', { status: query.status });
    }
    if (query.roleId) {
      qb.andWhere('admin.roleId = :roleId', { roleId: query.roleId });
    }
    if (query.search) {
      qb.andWhere(
        '(admin.name LIKE :s OR admin.email LIKE :s OR admin.username LIKE :s)',
        { s: `%${query.search}%` },
      );
    }

    qb.orderBy(`admin.${sortBy}`, sortOrder)
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();
    return buildPaginatedResult(data, total, page, limit);
  }

  async findOne(id: number): Promise<AdminUser> {
    const user = await this.repo.findOne({
      where: { id },
      relations: { role: true },
    });
    if (!user) throw new NotFoundException('Admin user not found');
    return user;
  }

  async create(dto: CreateAdminUserDto): Promise<AdminUser> {
    const username = dto.username.trim();
    await this.usernameUniqueness.assertAvailable(username);

    const emailDup = await this.repo.findOne({ where: { email: dto.email } });
    if (emailDup) {
      throw new ConflictException('Email already exists');
    }

    const { password, ...rest } = dto;
    const entity = this.repo.create({
      ...rest,
      username,
      passwordHash: await hashPassword(password),
    });
    const saved = await this.repo.save(entity);
    return this.findOne(saved.id);
  }

  async update(id: number, dto: UpdateAdminUserDto): Promise<AdminUser> {
    const user = await this.findOne(id);
    const { password, username, ...rest } = dto;

    if (username !== undefined) {
      const nextUsername = username.trim();
      if (nextUsername.toLowerCase() !== user.username.toLowerCase()) {
        await this.usernameUniqueness.assertAvailable(nextUsername, {
          type: 'admin',
          id,
        });
      }
      user.username = nextUsername;
    }

    if (dto.email && dto.email !== user.email) {
      const dup = await this.repo.findOne({ where: { email: dto.email } });
      if (dup) throw new ConflictException('Email already exists');
    }

    Object.assign(user, rest);
    if (password) {
      user.passwordHash = await hashPassword(password);
    }
    await this.repo.save(user);
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    const user = await this.findOne(id);
    await this.repo.softRemove(user);
  }

  async resetPassword(id: number, password: string): Promise<{ success: true }> {
    const user = await this.findOne(id);
    user.passwordHash = await hashPassword(password);
    await this.repo.save(user);
    return { success: true };
  }
}

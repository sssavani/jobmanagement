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
import { UserRole } from '../../common/enums/index.js';
import { UsernameUniquenessService } from '../../common/services/username-uniqueness.service.js';
import { hashPassword } from '../../common/utils/password.util.js';
import { Role } from '../roles/entities/role.entity.js';
import { AdminUser } from './entities/admin-user.entity.js';
import { CreateAdminUserDto } from './dto/create-admin-user.dto.js';
import { UpdateAdminUserDto } from './dto/update-admin-user.dto.js';
import { AdminUserQueryDto } from './dto/admin-user-query.dto.js';

@Injectable()
export class AdminUsersService {
  constructor(
    @InjectRepository(AdminUser)
    private readonly repo: Repository<AdminUser>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    private readonly usernameUniqueness: UsernameUniquenessService,
  ) {}

  private async assertDepartmentForRole(
    roleId: number,
    departmentId?: number | null,
  ) {
    const role = await this.roleRepo.findOne({ where: { id: roleId } });
    if (!role) throw new BadRequestException('Invalid role');
    if (role.name === UserRole.SUPER_ADMIN) {
      return;
    }
    if (role.name === UserRole.ADMIN && !departmentId) {
      throw new BadRequestException(
        'Department is required for Admin users',
      );
    }
  }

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
      .leftJoinAndSelect('admin.role', 'role')
      .leftJoinAndSelect('admin.department', 'department');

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
      relations: { role: true, department: true },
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

    await this.assertDepartmentForRole(dto.roleId, dto.departmentId);

    const { password, ...rest } = dto;
    const role = await this.roleRepo.findOne({ where: { id: dto.roleId } });
    const entity = this.repo.create({
      ...rest,
      username,
      departmentId:
        role?.name === UserRole.SUPER_ADMIN ? null : (dto.departmentId ?? null),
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

    const nextRoleId = dto.roleId ?? user.roleId;
    const nextDeptId =
      dto.departmentId !== undefined ? dto.departmentId : user.departmentId;
    await this.assertDepartmentForRole(nextRoleId, nextDeptId);

    Object.assign(user, rest);
    const role = await this.roleRepo.findOne({ where: { id: nextRoleId } });
    if (role?.name === UserRole.SUPER_ADMIN) {
      user.departmentId = null;
    } else if (dto.departmentId !== undefined) {
      user.departmentId = dto.departmentId;
    }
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

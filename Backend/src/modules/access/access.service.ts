import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  buildPaginatedResult,
  PaginatedResult,
} from '../../common/dto/pagination.dto.js';
import { UserRole, UserStatus } from '../../common/enums/index.js';
import { AdminUser } from '../admin-users/entities/admin-user.entity.js';
import { CreateDepartmentDto } from './dto/create-department.dto.js';
import { DepartmentQueryDto } from './dto/department-query.dto.js';
import { SetDepartmentPrivilegesDto } from './dto/set-department-privileges.dto.js';
import { UpdateDepartmentDto } from './dto/update-department.dto.js';
import { DepartmentPrivilege } from './entities/department-privilege.entity.js';
import { Department } from './entities/department.entity.js';
import {
  PERMISSION_CATALOG,
  allPermissionKeys,
  isValidPermissionKey,
} from './permission-catalog.js';

@Injectable()
export class AccessService {
  constructor(
    @InjectRepository(Department)
    private readonly departmentRepo: Repository<Department>,
    @InjectRepository(DepartmentPrivilege)
    private readonly privilegeRepo: Repository<DepartmentPrivilege>,
    @InjectRepository(AdminUser)
    private readonly adminRepo: Repository<AdminUser>,
  ) {}

  getCatalog() {
    return PERMISSION_CATALOG;
  }

  async findDepartments(
    query: DepartmentQueryDto,
  ): Promise<PaginatedResult<Department>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const qb = this.departmentRepo.createQueryBuilder('d');
    if (query.status) {
      qb.andWhere('d.status = :status', { status: query.status });
    }
    if (query.search) {
      qb.andWhere('(d.name LIKE :s OR d.description LIKE :s)', {
        s: `%${query.search}%`,
      });
    }
    qb.orderBy('d.name', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);
    const [data, total] = await qb.getManyAndCount();
    return buildPaginatedResult(data, total, page, limit);
  }

  async findDepartment(id: number): Promise<Department> {
    const row = await this.departmentRepo.findOne({
      where: { id },
      relations: { privileges: true },
    });
    if (!row) throw new NotFoundException('Department not found');
    return row;
  }

  async createDepartment(dto: CreateDepartmentDto): Promise<Department> {
    const name = dto.name.trim();
    const dup = await this.departmentRepo.findOne({ where: { name } });
    if (dup) throw new ConflictException('Department name already exists');
    const saved = await this.departmentRepo.save(
      this.departmentRepo.create({
        name,
        description: dto.description?.trim() || null,
        status: dto.status ?? UserStatus.ACTIVE,
      }),
    );
    return this.findDepartment(saved.id);
  }

  async updateDepartment(
    id: number,
    dto: UpdateDepartmentDto,
  ): Promise<Department> {
    const row = await this.findDepartment(id);
    if (dto.name !== undefined) {
      const name = dto.name.trim();
      const dup = await this.departmentRepo.findOne({ where: { name } });
      if (dup && dup.id !== id) {
        throw new ConflictException('Department name already exists');
      }
      row.name = name;
    }
    if (dto.description !== undefined) {
      row.description = dto.description?.trim() || null;
    }
    if (dto.status !== undefined) {
      row.status = dto.status;
    }
    await this.departmentRepo.save(row);
    return this.findDepartment(id);
  }

  async removeDepartment(id: number): Promise<{ success: boolean }> {
    const row = await this.findDepartment(id);
    const inUse = await this.adminRepo.count({ where: { departmentId: id } });
    if (inUse > 0) {
      throw new BadRequestException(
        'Cannot delete department while admin users are assigned to it',
      );
    }
    await this.privilegeRepo.delete({ departmentId: id });
    await this.departmentRepo.softRemove(row);
    return { success: true };
  }

  async getPrivileges(departmentId: number): Promise<string[]> {
    await this.findDepartment(departmentId);
    const rows = await this.privilegeRepo.find({
      where: { departmentId },
      order: { permissionKey: 'ASC' },
    });
    return rows.map((r) => r.permissionKey);
  }

  async setPrivileges(
    departmentId: number,
    dto: SetDepartmentPrivilegesDto,
  ): Promise<string[]> {
    await this.findDepartment(departmentId);
    const unique = [...new Set(dto.permissionKeys.map((k) => k.trim()))].filter(
      Boolean,
    );
    const invalid = unique.filter((k) => !isValidPermissionKey(k));
    if (invalid.length) {
      throw new BadRequestException(
        `Invalid permission keys: ${invalid.slice(0, 5).join(', ')}`,
      );
    }

    await this.privilegeRepo.delete({ departmentId });
    if (unique.length) {
      await this.privilegeRepo.save(
        unique.map((permissionKey) =>
          this.privilegeRepo.create({ departmentId, permissionKey }),
        ),
      );
    }
    return this.getPrivileges(departmentId);
  }

  async getPermissionsForAdmin(adminId: number): Promise<string[]> {
    const admin = await this.adminRepo.findOne({
      where: { id: adminId },
      relations: { role: true, department: true },
    });
    if (!admin) return [];
    if (admin.role?.name === UserRole.SUPER_ADMIN) {
      return ['*'];
    }
    if (!admin.departmentId) return [];
    return this.getPrivileges(admin.departmentId);
  }

  /** Ensure a Full Access department exists with every catalog key. */
  async ensureFullAccessDepartment(): Promise<Department> {
    let dept = await this.departmentRepo.findOne({
      where: { name: 'Full Access' },
    });
    if (!dept) {
      dept = await this.departmentRepo.save(
        this.departmentRepo.create({
          name: 'Full Access',
          description: 'All module privileges for admin users',
          status: UserStatus.ACTIVE,
        }),
      );
    }
    const keys = allPermissionKeys();
    const existing = await this.privilegeRepo.find({
      where: { departmentId: dept.id },
    });
    const have = new Set(existing.map((e) => e.permissionKey));
    const missing = keys.filter((k) => !have.has(k));
    if (missing.length) {
      await this.privilegeRepo.save(
        missing.map((permissionKey) =>
          this.privilegeRepo.create({
            departmentId: dept!.id,
            permissionKey,
          }),
        ),
      );
    }

    // Attach existing ADMIN (non–super) users without a department
    const adminRoleUsers = await this.adminRepo.find({
      relations: { role: true },
    });
    for (const admin of adminRoleUsers) {
      if (
        admin.role?.name === UserRole.ADMIN &&
        admin.departmentId == null
      ) {
        admin.departmentId = dept.id;
        await this.adminRepo.save(admin);
      }
    }

    return dept;
  }

  async listActiveDepartments(): Promise<Department[]> {
    return this.departmentRepo.find({
      where: { status: UserStatus.ACTIVE },
      order: { name: 'ASC' },
    });
  }
}

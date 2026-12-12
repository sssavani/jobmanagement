import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserRole } from '../common/enums/index.js';
import { hashPassword } from '../common/utils/password.util.js';
import { AccessService } from '../modules/access/access.service.js';
import { AdminUser } from '../modules/admin-users/entities/admin-user.entity.js';
import { ExpenseCategoryEntity } from '../modules/expense-categories/entities/expense-category.entity.js';
import { JobWorkType } from '../modules/job-work-types/entities/job-work-type.entity.js';
import { Role } from '../modules/roles/entities/role.entity.js';

const EXPENSE_CATEGORIES: { name: string; code: string; sequence: number }[] = [
  { name: 'Travel', code: 'TRAVEL', sequence: 1 },
  { name: 'Material', code: 'MATERIAL', sequence: 2 },
  { name: 'Food', code: 'FOOD', sequence: 3 },
  { name: 'Petrol', code: 'PETROL', sequence: 4 },
  { name: 'Other', code: 'OTHER', sequence: 5 },
];

const WORK_TYPES: { name: string; code: string; sequence: number }[] = [
  { name: 'Laminate Entry', code: 'LAMINATE_ENTRY', sequence: 1 },
  { name: 'Sample Making', code: 'SAMPLE_MAKING', sequence: 2 },
  { name: 'Customer Approval', code: 'CUSTOMER_APPROVAL', sequence: 3 },
  { name: 'Laminate Cutting', code: 'LAMINATE_CUTTING', sequence: 4 },
  { name: 'MDF Cutting', code: 'MDF_CUTTING', sequence: 5 },
  { name: 'Laminate Numbering', code: 'LAMINATE_NUMBERING', sequence: 6 },
  { name: 'Designing', code: 'DESIGNING', sequence: 7 },
  { name: 'Paper Cutting', code: 'PAPER_CUTTING', sequence: 8 },
  { name: 'Paper Printing', code: 'PAPER_PRINTING', sequence: 9 },
  { name: 'Pad Making', code: 'PAD_MAKING', sequence: 10 },
  { name: 'Pad Laminate Pasting', code: 'PAD_LAMINATE_PASTING', sequence: 11 },
  { name: 'Set Making And Packing', code: 'SET_MAKING_PACKING', sequence: 12 },
  { name: 'Delivery', code: 'DELIVERY', sequence: 13 },
];

@Injectable()
export class DatabaseSeedService implements OnModuleInit {
  private readonly logger = new Logger(DatabaseSeedService.name);

  constructor(
    private readonly config: ConfigService,
    @InjectRepository(Role) private readonly roleRepo: Repository<Role>,
    @InjectRepository(JobWorkType)
    private readonly workTypeRepo: Repository<JobWorkType>,
    @InjectRepository(ExpenseCategoryEntity)
    private readonly expenseCategoryRepo: Repository<ExpenseCategoryEntity>,
    @InjectRepository(AdminUser)
    private readonly adminRepo: Repository<AdminUser>,
    private readonly accessService: AccessService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.seedRoles();
    await this.seedWorkTypes();
    await this.seedExpenseCategories();
    await this.seedSuperAdmin();
    await this.seedDepartments();
  }

  private async seedDepartments(): Promise<void> {
    await this.accessService.ensureFullAccessDepartment();
    this.logger.log('Departments / Full Access privileges seed complete');
  }

  private async seedRoles(): Promise<void> {
    for (const name of [UserRole.SUPER_ADMIN, UserRole.ADMIN]) {
      const existing = await this.roleRepo.findOne({ where: { name } });
      if (!existing) {
        await this.roleRepo.save(
          this.roleRepo.create({
            name,
            description: `${name} role`,
          }),
        );
        this.logger.log(`Seeded role: ${name}`);
      }
    }
  }

  private async seedWorkTypes(): Promise<void> {
    for (const wt of WORK_TYPES) {
      const existing = await this.workTypeRepo.findOne({
        where: { code: wt.code },
        withDeleted: true,
      });
      // A default work type that was deleted on purpose stays deleted.
      if (existing?.deletedAt) continue;
      if (!existing) {
        await this.workTypeRepo.save(
          this.workTypeRepo.create({
            name: wt.name,
            code: wt.code,
            sequence: wt.sequence,
            isActive: true,
          }),
        );
      } else if (existing.name !== wt.name) {
        existing.name = wt.name;
        existing.sequence = wt.sequence;
        await this.workTypeRepo.save(existing);
      }
    }
    this.logger.log('Job work types seed complete');
  }

  private async seedExpenseCategories(): Promise<void> {
    for (const cat of EXPENSE_CATEGORIES) {
      const existing = await this.expenseCategoryRepo.findOne({
        where: { code: cat.code },
        withDeleted: true,
      });
      if (!existing) {
        await this.expenseCategoryRepo.save(
          this.expenseCategoryRepo.create({
            name: cat.name,
            code: cat.code,
            sequence: cat.sequence,
            isActive: true,
          }),
        );
      } else {
        existing.name = cat.name;
        existing.sequence = cat.sequence;
        existing.isActive = true;
        existing.deletedAt = null;
        await this.expenseCategoryRepo.save(existing);
      }
    }
    this.logger.log('Expense categories seed complete');
  }

  private async seedSuperAdmin(): Promise<void> {
    const username = this.config.get<string>('seed.adminUsername') ?? 'admin';
    const email =
      this.config.get<string>('seed.adminEmail') ??
      'admin@jobmanagement.local';
    const password =
      this.config.get<string>('seed.adminPassword') ?? 'admin@12345';

    const superRole = await this.roleRepo.findOne({
      where: { name: UserRole.SUPER_ADMIN },
    });
    if (!superRole) {
      this.logger.warn('SUPER_ADMIN role missing; skip admin seed');
      return;
    }

    const existing =
      (await this.adminRepo.findOne({ where: { username } })) ??
      (await this.adminRepo.findOne({ where: { email } }));

    const passwordHash = await hashPassword(password);

    if (existing) {
      existing.name =
        this.config.get<string>('seed.adminName') ?? existing.name;
      existing.email = email;
      existing.mobile =
        this.config.get<string>('seed.adminMobile') ?? existing.mobile;
      existing.username = username;
      existing.passwordHash = passwordHash;
      existing.roleId = superRole.id;
      await this.adminRepo.save(existing);
      this.logger.log(`Updated super admin: ${username}`);
      return;
    }

    await this.adminRepo.save(
      this.adminRepo.create({
        name: this.config.get<string>('seed.adminName') ?? 'Super Admin',
        email,
        mobile: this.config.get<string>('seed.adminMobile') ?? '9999999999',
        username,
        passwordHash,
        roleId: superRole.id,
      }),
    );
    this.logger.log(`Seeded super admin: ${username}`);
  }
}
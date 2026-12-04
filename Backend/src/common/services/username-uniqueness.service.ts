import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminUser } from '../../modules/admin-users/entities/admin-user.entity.js';
import { Customer } from '../../modules/customers/entities/customer.entity.js';
import { Employee } from '../../modules/employees/entities/employee.entity.js';

export type UsernameOwnerType = 'admin' | 'employee' | 'customer';

@Injectable()
export class UsernameUniquenessService {
  constructor(
    @InjectRepository(AdminUser)
    private readonly adminRepo: Repository<AdminUser>,
    @InjectRepository(Employee)
    private readonly employeeRepo: Repository<Employee>,
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
  ) {}

  async assertAvailable(
    username: string,
    exclude?: { type: UsernameOwnerType; id: number },
  ): Promise<void> {
    const normalized = username.trim();
    if (!normalized) {
      throw new ConflictException('Username is required');
    }

    const adminQb = this.adminRepo
      .createQueryBuilder('a')
      .where('LOWER(a.username) = LOWER(:username)', { username: normalized });
    if (exclude?.type === 'admin') {
      adminQb.andWhere('a.id != :id', { id: exclude.id });
    }

    const employeeQb = this.employeeRepo
      .createQueryBuilder('e')
      .where('LOWER(e.username) = LOWER(:username)', { username: normalized });
    if (exclude?.type === 'employee') {
      employeeQb.andWhere('e.id != :id', { id: exclude.id });
    }

    const customerQb = this.customerRepo
      .createQueryBuilder('c')
      .where('c.username IS NOT NULL')
      .andWhere('LOWER(c.username) = LOWER(:username)', { username: normalized });
    if (exclude?.type === 'customer') {
      customerQb.andWhere('c.id != :id', { id: exclude.id });
    }

    const [admin, employee, customer] = await Promise.all([
      adminQb.getOne(),
      employeeQb.getOne(),
      customerQb.getOne(),
    ]);

    if (admin || employee || customer) {
      throw new ConflictException(
        'Username already exists. Admin, employee, and customer usernames must be unique.',
      );
    }
  }
}

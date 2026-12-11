import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminUser } from '../../modules/admin-users/entities/admin-user.entity.js';
import { Customer } from '../../modules/customers/entities/customer.entity.js';
import { TaskManager } from '../../modules/task-managers/entities/task-manager.entity.js';

export type UsernameOwnerType = 'admin' | 'taskManager' | 'customer';

@Injectable()
export class UsernameUniquenessService {
  constructor(
    @InjectRepository(AdminUser)
    private readonly adminRepo: Repository<AdminUser>,
    @InjectRepository(TaskManager)
    private readonly taskManagerRepo: Repository<TaskManager>,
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

    const tmQb = this.taskManagerRepo
      .createQueryBuilder('tm')
      .where('LOWER(tm.username) = LOWER(:username)', { username: normalized });
    if (exclude?.type === 'taskManager') {
      tmQb.andWhere('tm.id != :id', { id: exclude.id });
    }

    const customerQb = this.customerRepo
      .createQueryBuilder('c')
      .where('c.username IS NOT NULL')
      .andWhere('LOWER(c.username) = LOWER(:username)', { username: normalized });
    if (exclude?.type === 'customer') {
      customerQb.andWhere('c.id != :id', { id: exclude.id });
    }

    const [admin, taskManager, customer] = await Promise.all([
      adminQb.getOne(),
      tmQb.getOne(),
      customerQb.getOne(),
    ]);

    if (admin || taskManager || customer) {
      throw new ConflictException(
        'Username already exists. Admin, task manager, and customer usernames must be unique.',
      );
    }
  }
}

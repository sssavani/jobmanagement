import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  buildPaginatedResult,
  PaginatedResult,
} from '../../common/dto/pagination.dto.js';
import { UsernameUniquenessService } from '../../common/services/username-uniqueness.service.js';
import { hashPassword } from '../../common/utils/password.util.js';
import { TaskManager } from './entities/task-manager.entity.js';
import { CreateTaskManagerDto } from './dto/create-task-manager.dto.js';
import { UpdateTaskManagerDto } from './dto/update-task-manager.dto.js';
import { TaskManagerQueryDto } from './dto/task-manager-query.dto.js';

@Injectable()
export class TaskManagersService {
  constructor(
    @InjectRepository(TaskManager)
    private readonly repo: Repository<TaskManager>,
    private readonly usernameUniqueness: UsernameUniquenessService,
  ) {}

  async findAll(
    query: TaskManagerQueryDto,
  ): Promise<PaginatedResult<TaskManager>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = (query.sortOrder ?? 'DESC').toUpperCase() as
      | 'ASC'
      | 'DESC';

    const qb = this.repo.createQueryBuilder('tm');
    if (query.status) {
      qb.andWhere('tm.status = :status', { status: query.status });
    }
    if (query.search) {
      qb.andWhere(
        '(tm.name LIKE :s OR tm.username LIKE :s OR tm.mobile LIKE :s)',
        { s: `%${query.search}%` },
      );
    }
    qb.orderBy(`tm.${sortBy}`, sortOrder)
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();
    return buildPaginatedResult(data, total, page, limit);
  }

  async findOne(id: number): Promise<TaskManager> {
    const row = await this.repo.findOne({ where: { id } });
    if (!row) throw new NotFoundException('Task manager not found');
    return row;
  }

  async create(dto: CreateTaskManagerDto): Promise<TaskManager> {
    const username = dto.username.trim();
    await this.usernameUniqueness.assertAvailable(username);
    const { password, ...rest } = dto;
    const saved = await this.repo.save(
      this.repo.create({
        ...rest,
        username,
        passwordHash: await hashPassword(password),
      }),
    );
    return this.findOne(saved.id);
  }

  async update(id: number, dto: UpdateTaskManagerDto): Promise<TaskManager> {
    const row = await this.findOne(id);
    const { password, username, ...rest } = dto;

    if (username !== undefined) {
      const nextUsername = username.trim();
      if (nextUsername.toLowerCase() !== row.username.toLowerCase()) {
        await this.usernameUniqueness.assertAvailable(nextUsername, {
          type: 'taskManager',
          id,
        });
      }
      row.username = nextUsername;
    }

    Object.assign(row, rest);
    if (password) {
      row.passwordHash = await hashPassword(password);
    }
    await this.repo.save(row);
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    const row = await this.findOne(id);
    await this.repo.softRemove(row);
  }
}

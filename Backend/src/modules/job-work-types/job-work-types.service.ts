import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JobWorkTask } from '../job-work-tasks/entities/job-work-task.entity.js';
import { CreateJobWorkTypeDto } from './dto/create-job-work-type.dto.js';
import { UpdateJobWorkTypeDto } from './dto/update-job-work-type.dto.js';
import { JobWorkType } from './entities/job-work-type.entity.js';

export type JobWorkTypeWithUsage = JobWorkType & {
  usageCount: number;
  canDelete: boolean;
};

@Injectable()
export class JobWorkTypesService {
  constructor(
    @InjectRepository(JobWorkType)
    private readonly repo: Repository<JobWorkType>,
    @InjectRepository(JobWorkTask)
    private readonly taskRepo: Repository<JobWorkTask>,
  ) {}

  async findAll(activeOnly = false): Promise<JobWorkTypeWithUsage[]> {
    const items = await this.repo.find({
      where: activeOnly ? { isActive: true } : undefined,
      order: { sequence: 'ASC' },
    });

    if (!items.length) return [];

    const counts = await this.taskRepo
      .createQueryBuilder('t')
      .select('t.job_work_type_id', 'workTypeId')
      .addSelect('COUNT(*)', 'cnt')
      .where('t.job_work_type_id IN (:...ids)', {
        ids: items.map((i) => i.id),
      })
      .groupBy('t.job_work_type_id')
      .getRawMany<{ workTypeId: string; cnt: string }>();

    const countMap = new Map(
      counts.map((c) => [Number(c.workTypeId), Number(c.cnt)]),
    );

    return items.map((item) => {
      const usageCount = countMap.get(item.id) ?? 0;
      return Object.assign(item, {
        usageCount,
        canDelete: usageCount === 0,
      });
    });
  }

  async findOne(id: number): Promise<JobWorkTypeWithUsage> {
    const wt = await this.repo.findOne({ where: { id } });
    if (!wt) throw new NotFoundException('Job work type not found');
    const usageCount = await this.taskRepo.count({
      where: { jobWorkTypeId: id },
    });
    return Object.assign(wt, {
      usageCount,
      canDelete: usageCount === 0,
    });
  }

  private toCode(name: string): string {
    return name
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 50);
  }

  private async nextUniqueCode(base: string): Promise<string> {
    let code = base || 'WORK_TYPE';
    let n = 1;
    while (await this.repo.findOne({ where: { code } })) {
      const suffix = `_${n++}`;
      code = `${base.slice(0, Math.max(1, 50 - suffix.length))}${suffix}`;
    }
    return code;
  }

  async create(dto: CreateJobWorkTypeDto): Promise<JobWorkTypeWithUsage> {
    const name = dto.name.trim();
    const baseCode = dto.code?.trim()
      ? this.toCode(dto.code)
      : this.toCode(name);
    const code = await this.nextUniqueCode(baseCode);

    let sequence = dto.sequence;
    if (sequence === undefined || sequence === null) {
      const maxRow = await this.repo
        .createQueryBuilder('wt')
        .select('MAX(wt.sequence)', 'max')
        .getRawOne<{ max: string | null }>();
      sequence = Number(maxRow?.max ?? 0) + 1;
    }

    const created = await this.repo.save(
      this.repo.create({
        name,
        code,
        sequence,
        description: dto.description?.trim() || null,
        isActive: dto.isActive ?? true,
        attachmentEnabled: dto.attachmentEnabled ?? false,
      }),
    );

    return Object.assign(created, { usageCount: 0, canDelete: true });
  }

  async update(
    id: number,
    dto: UpdateJobWorkTypeDto,
  ): Promise<JobWorkTypeWithUsage> {
    const wt = await this.repo.findOne({ where: { id } });
    if (!wt) throw new NotFoundException('Job work type not found');

    if (dto.code) {
      const code = dto.code.trim().toUpperCase().replace(/\s+/g, '_');
      if (code !== wt.code) {
        const dup = await this.repo.findOne({ where: { code } });
        if (dup) throw new ConflictException('Code already exists');
      }
      wt.code = code;
    }

    if (dto.name !== undefined) wt.name = dto.name.trim();
    if (dto.sequence !== undefined) wt.sequence = dto.sequence;
    if (dto.description !== undefined) {
      wt.description = dto.description?.trim() || null;
    }
    if (dto.isActive !== undefined) wt.isActive = dto.isActive;
    if (dto.attachmentEnabled !== undefined) {
      wt.attachmentEnabled = dto.attachmentEnabled;
    }

    const saved = await this.repo.save(wt);
    const usageCount = await this.taskRepo.count({
      where: { jobWorkTypeId: id },
    });
    return Object.assign(saved, {
      usageCount,
      canDelete: usageCount === 0,
    });
  }

  async remove(id: number): Promise<{ success: boolean }> {
    const wt = await this.repo.findOne({ where: { id } });
    if (!wt) throw new NotFoundException('Job work type not found');

    const usageCount = await this.taskRepo.count({
      where: { jobWorkTypeId: id },
    });
    if (usageCount > 0) {
      throw new BadRequestException(
        `Cannot delete work type "${wt.name}" because it is assigned to ${usageCount} job task(s). Remove or reassign those tasks first.`,
      );
    }

    await this.repo.softRemove(wt);
    return { success: true };
  }
}

import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateJobTypeDto } from './dto/create-job-type.dto.js';
import { UpdateJobTypeDto } from './dto/update-job-type.dto.js';
import { JobType } from './entities/job-type.entity.js';
import { JobTypeOption } from './entities/job-type-option.entity.js';

@Injectable()
export class JobTypesService {
  constructor(
    @InjectRepository(JobType)
    private readonly repo: Repository<JobType>,
    @InjectRepository(JobTypeOption)
    private readonly optionRepo: Repository<JobTypeOption>,
  ) {}

  private normalizeOptions(options?: { label: string }[]) {
    const labels = (options ?? [])
      .map((o) => o.label.trim())
      .filter((label) => label.length > 0);
    return labels.map((label, index) => ({ label, sequence: index + 1 }));
  }

  private withSortedOptions(row: JobType): JobType {
    const options = [...(row.options ?? [])].sort(
      (a, b) => a.sequence - b.sequence || a.id - b.id,
    );
    return Object.assign(row, { options });
  }

  async findAll(): Promise<JobType[]> {
    const rows = await this.repo.find({
      relations: { options: true },
      order: { name: 'ASC' },
    });
    return rows.map((row) => this.withSortedOptions(row));
  }

  async findOne(id: number): Promise<JobType> {
    const row = await this.repo.findOne({
      where: { id },
      relations: { options: true },
    });
    if (!row) throw new NotFoundException('Job type not found');
    return this.withSortedOptions(row);
  }

  async create(dto: CreateJobTypeDto): Promise<JobType> {
    const name = dto.name.trim();
    const existing = await this.repo
      .createQueryBuilder('jt')
      .withDeleted()
      .where('LOWER(jt.name) = LOWER(:name)', { name })
      .getOne();

    if (existing && !existing.deletedAt) {
      throw new ConflictException('Job type name already exists');
    }

    const options = this.normalizeOptions(dto.options);

    // Soft-deleted rows still hold the unique name index — restore instead of insert.
    if (existing?.deletedAt) {
      existing.deletedAt = null;
      existing.name = name;
      await this.repo.save(existing);

      // Soft-remove only; hard delete breaks job_option_values FK references.
      const oldOptions = await this.optionRepo.find({
        where: { jobTypeId: existing.id },
      });
      if (oldOptions.length) {
        await this.optionRepo.softRemove(oldOptions);
      }

      await this.optionRepo.save(
        options.map((o) =>
          this.optionRepo.create({
            ...o,
            jobTypeId: existing.id,
          }),
        ),
      );
      return this.findOne(existing.id);
    }

    const saved = await this.repo.save(
      this.repo.create({
        name,
        options: options.map((o) => this.optionRepo.create(o)),
      }),
    );
    return this.findOne(saved.id);
  }

  async update(id: number, dto: UpdateJobTypeDto): Promise<JobType> {
    const row = await this.findOne(id);

    if (dto.name !== undefined) {
      const name = dto.name.trim();
      const dup = await this.repo
        .createQueryBuilder('jt')
        .where('LOWER(jt.name) = LOWER(:name)', { name })
        .andWhere('jt.id != :id', { id })
        .getOne();
      if (dup) throw new ConflictException('Job type name already exists');
      row.name = name;
    }

    if (dto.options !== undefined) {
      const existing = await this.optionRepo.find({ where: { jobTypeId: id } });
      if (existing.length) {
        await this.optionRepo.softRemove(existing);
      }
      const options = this.normalizeOptions(dto.options);
      row.options = options.map((o) =>
        this.optionRepo.create({
          ...o,
          jobTypeId: id,
        }),
      );
    }

    await this.repo.save(row);
    return this.findOne(id);
  }

  async remove(id: number): Promise<{ success: boolean }> {
    const row = await this.findOne(id);
    const options = await this.optionRepo.find({ where: { jobTypeId: id } });
    if (options.length) {
      await this.optionRepo.softRemove(options);
    }
    await this.repo.softRemove(row);
    return { success: true };
  }
}

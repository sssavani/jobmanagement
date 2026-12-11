import { Column, Entity, Index, OneToMany, type Relation } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { JobTypeOption } from './job-type-option.entity.js';

@Entity('job_types')
export class JobType extends BaseEntity {
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 150 })
  name: string;

  @OneToMany(() => JobTypeOption, (option) => option.jobType, {
    cascade: true,
    eager: true,
  })
  options: Relation<JobTypeOption[]>;
}

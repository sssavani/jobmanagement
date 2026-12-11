import { Column, Entity, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { JobTypeOption } from '../../job-types/entities/job-type-option.entity.js';
import { Job } from './job.entity.js';
import { JobTypeLink } from './job-type-link.entity.js';

@Entity('job_option_values')
export class JobOptionValue extends BaseEntity {
  @Column({ name: 'job_id' })
  jobId: number;

  @ManyToOne(() => Job, (job) => job.optionValues, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'job_id' })
  job: Relation<Job>;

  @Column({ name: 'job_type_link_id', type: 'int', nullable: true })
  jobTypeLinkId?: number | null;

  @ManyToOne(() => JobTypeLink, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'job_type_link_id' })
  jobTypeLink?: Relation<JobTypeLink> | null;

  @Column({ name: 'job_type_id', type: 'int', nullable: true })
  jobTypeId?: number | null;

  @Column({ name: 'job_type_option_id', type: 'int', nullable: true })
  jobTypeOptionId?: number | null;

  @ManyToOne(() => JobTypeOption, { nullable: true, eager: true })
  @JoinColumn({ name: 'job_type_option_id' })
  jobTypeOption?: Relation<JobTypeOption> | null;

  @Column({ type: 'varchar', length: 150 })
  label: string;

  @Column({ type: 'varchar', length: 255, default: '' })
  value: string;

  @Column({ type: 'int', default: 0 })
  sequence: number;
}

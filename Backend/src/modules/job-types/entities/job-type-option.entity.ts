import { Column, Entity, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { JobType } from './job-type.entity.js';

@Entity('job_type_options')
export class JobTypeOption extends BaseEntity {
  @Column({ name: 'job_type_id' })
  jobTypeId: number;

  @ManyToOne(() => JobType, (jobType) => jobType.options, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'job_type_id' })
  jobType: Relation<JobType>;

  @Column({ type: 'varchar', length: 150 })
  label: string;

  @Column({ type: 'int', default: 0 })
  sequence: number;
}

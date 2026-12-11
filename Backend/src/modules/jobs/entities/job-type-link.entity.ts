import { Column, Entity, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { JobType } from '../../job-types/entities/job-type.entity.js';
import { Job } from './job.entity.js';

@Entity('job_type_links')
export class JobTypeLink extends BaseEntity {
  @Column({ name: 'job_id' })
  jobId: number;

  @ManyToOne(() => Job, (job) => job.jobTypeLinks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'job_id' })
  job: Relation<Job>;

  @Column({ name: 'job_type_id' })
  jobTypeId: number;

  @ManyToOne(() => JobType, { eager: true })
  @JoinColumn({ name: 'job_type_id' })
  jobType: Relation<JobType>;

  @Column({ type: 'int', default: 0 })
  sequence: number;
}

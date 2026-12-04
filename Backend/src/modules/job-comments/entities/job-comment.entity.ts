import { Column, Entity, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import type { JobWorkTask } from '../../job-work-tasks/entities/job-work-task.entity.js';
import type { Job } from '../../jobs/entities/job.entity.js';

@Entity('job_comments')
export class JobComment extends BaseEntity {
  @Column({ name: 'job_id' })
  jobId: number;

  @ManyToOne('Job', 'comments', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'job_id' })
  job: Relation<Job>;

  @Column({ name: 'job_work_task_id', type: 'int', nullable: true })
  jobWorkTaskId?: number | null;

  @ManyToOne('JobWorkTask', undefined, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'job_work_task_id' })
  jobWorkTask?: Relation<JobWorkTask> | null;

  @Column({ name: 'user_id' })
  userId: number;

  @Column({ name: 'user_type', type: 'varchar', length: 20 })
  userType: string;

  @Column({ type: 'text' })
  comment: string;
}

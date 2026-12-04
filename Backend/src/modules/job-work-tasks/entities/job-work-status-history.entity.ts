import { Column, Entity, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { JobWorkTaskStatus } from '../../../common/enums/index.js';
import type { JobWorkTask } from './job-work-task.entity.js';

@Entity('job_work_status_history')
export class JobWorkStatusHistory extends BaseEntity {
  @Column({ name: 'job_work_task_id' })
  jobWorkTaskId: number;

  @ManyToOne('JobWorkTask', 'statusHistory', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'job_work_task_id' })
  jobWorkTask: Relation<JobWorkTask>;

  @Column({
    name: 'old_status',
    type: 'enum',
    enum: JobWorkTaskStatus,
    nullable: true,
  })
  oldStatus?: JobWorkTaskStatus | null;

  @Column({ name: 'new_status', type: 'enum', enum: JobWorkTaskStatus })
  newStatus: JobWorkTaskStatus;

  @Column({ name: 'changed_by_user_id', type: 'int', nullable: true })
  changedByUserId?: number | null;

  @Column({
    name: 'changed_by_user_type',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  changedByUserType?: string | null;

  @Column({ type: 'text', nullable: true })
  remarks?: string | null;

  @Column({ name: 'changed_at', type: 'datetime' })
  changedAt: Date;
}

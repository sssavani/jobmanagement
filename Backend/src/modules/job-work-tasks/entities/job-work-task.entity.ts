import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  type Relation,
} from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { JobWorkTaskStatus } from '../../../common/enums/index.js';
import type { TaskManager } from '../../task-managers/entities/task-manager.entity.js';
import { JobWorkType } from '../../job-work-types/entities/job-work-type.entity.js';
import type { Job } from '../../jobs/entities/job.entity.js';
import { JobWorkAssignment } from './job-work-assignment.entity.js';
import { JobWorkStatusHistory } from './job-work-status-history.entity.js';

@Entity('job_work_tasks')
@Index(['jobId', 'jobWorkTypeId'], { unique: true })
export class JobWorkTask extends BaseEntity {
  @Column({ name: 'job_id' })
  jobId: number;

  @ManyToOne('Job', 'workTasks', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'job_id' })
  job: Relation<Job>;

  @Column({ name: 'job_work_type_id' })
  jobWorkTypeId: number;

  @ManyToOne(() => JobWorkType, { eager: true })
  @JoinColumn({ name: 'job_work_type_id' })
  jobWorkType: Relation<JobWorkType>;

  @Column({ type: 'int', default: 0 })
  sequence: number;

  @Column({ name: 'assigned_task_manager_id', type: 'int', nullable: true })
  assignedTaskManagerId?: number | null;

  @ManyToOne('TaskManager', 'assignedTasks', {
    nullable: true,
    eager: true,
  })
  @JoinColumn({ name: 'assigned_task_manager_id' })
  assignedTaskManager?: Relation<TaskManager> | null;

  @Column({
    type: 'enum',
    enum: JobWorkTaskStatus,
    default: JobWorkTaskStatus.PENDING,
  })
  status: JobWorkTaskStatus;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  quantity?: number | null;

  @Column({ name: 'start_date', type: 'date', nullable: true })
  startDate?: string | null;

  @Column({ name: 'due_date', type: 'date', nullable: true })
  dueDate?: string | null;

  @Column({ name: 'started_at', type: 'datetime', nullable: true })
  startedAt?: Date | null;

  @Column({ name: 'completed_at', type: 'datetime', nullable: true })
  completedAt?: Date | null;

  /** Instructions written by admin when assigning; shown to task managers. */
  @Column({ type: 'text', nullable: true })
  description?: string | null;

  @Column({ type: 'text', nullable: true })
  remarks?: string | null;

  @Column({ name: 'rework_remarks', type: 'text', nullable: true })
  reworkRemarks?: string | null;

  @OneToMany(() => JobWorkAssignment, (assignment) => assignment.jobWorkTask)
  assignments: Relation<JobWorkAssignment[]>;

  @OneToMany(() => JobWorkStatusHistory, (history) => history.jobWorkTask)
  statusHistory: Relation<JobWorkStatusHistory[]>;
}

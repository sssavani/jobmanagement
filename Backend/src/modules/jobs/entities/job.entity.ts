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
import { JobPriority, JobStatus } from '../../../common/enums/index.js';
import { AdminUser } from '../../admin-users/entities/admin-user.entity.js';
import { Customer } from '../../customers/entities/customer.entity.js';
import { JobType } from '../../job-types/entities/job-type.entity.js';
import { JobAttachment } from '../../job-attachments/entities/job-attachment.entity.js';
import { JobComment } from '../../job-comments/entities/job-comment.entity.js';
import { JobWorkTask } from '../../job-work-tasks/entities/job-work-task.entity.js';
import { JobOptionValue } from './job-option-value.entity.js';
import { JobTypeLink } from './job-type-link.entity.js';

@Entity('jobs')
export class Job extends BaseEntity {
  @Index({ unique: true })
  @Column({ name: 'job_number', type: 'varchar', length: 40 })
  jobNumber: string;

  @Column({ name: 'customer_id' })
  customerId: number;

  @ManyToOne(() => Customer, (customer) => customer.jobs, { eager: true })
  @JoinColumn({ name: 'customer_id' })
  customer: Relation<Customer>;

  @Column({ name: 'job_type_id', type: 'int', nullable: true })
  jobTypeId?: number | null;

  @ManyToOne(() => JobType, { nullable: true, eager: true })
  @JoinColumn({ name: 'job_type_id' })
  jobType?: Relation<JobType> | null;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description?: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 1 })
  quantity: number;

  @Column({ type: 'text', nullable: true })
  specifications?: string | null;

  @Column({ type: 'enum', enum: JobPriority, default: JobPriority.MEDIUM })
  priority: JobPriority;

  @Column({ name: 'start_date', type: 'date', nullable: true })
  startDate?: string | null;

  @Column({ name: 'due_date', type: 'date', nullable: true })
  dueDate?: string | null;

  @Column({ type: 'enum', enum: JobStatus, default: JobStatus.PENDING })
  status: JobStatus;

  @Column({ name: 'enforce_sequence', type: 'boolean', default: false })
  enforceSequence: boolean;

  @Column({ name: 'created_by', type: 'int', nullable: true })
  createdById?: number | null;

  @ManyToOne(() => AdminUser, { nullable: true, eager: true })
  @JoinColumn({ name: 'created_by' })
  createdBy?: Relation<AdminUser> | null;

  @OneToMany(() => JobWorkTask, (task) => task.job)
  workTasks: Relation<JobWorkTask[]>;

  @OneToMany(() => JobComment, (comment) => comment.job)
  comments: Relation<JobComment[]>;

  @OneToMany(() => JobAttachment, (attachment) => attachment.job)
  attachments: Relation<JobAttachment[]>;

  @OneToMany(() => JobOptionValue, (optionValue) => optionValue.job, {
    cascade: true,
  })
  optionValues: Relation<JobOptionValue[]>;

  @OneToMany(() => JobTypeLink, (link) => link.job, { cascade: true })
  jobTypeLinks: Relation<JobTypeLink[]>;
}

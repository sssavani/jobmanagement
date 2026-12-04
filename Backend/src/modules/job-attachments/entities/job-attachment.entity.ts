import { Column, Entity, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import type { JobWorkTask } from '../../job-work-tasks/entities/job-work-task.entity.js';
import type { Job } from '../../jobs/entities/job.entity.js';

@Entity('job_attachments')
export class JobAttachment extends BaseEntity {
  @Column({ name: 'job_id' })
  jobId: number;

  @ManyToOne('Job', 'attachments', { onDelete: 'CASCADE' })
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

  @Column({ name: 'file_name', type: 'varchar', length: 255 })
  fileName: string;

  @Column({ name: 'file_path', type: 'varchar', length: 500 })
  filePath: string;

  @Column({ name: 'mime_type', type: 'varchar', length: 100, nullable: true })
  mimeType?: string | null;

  @Column({ name: 'file_size', type: 'int', nullable: true })
  fileSize?: number | null;

  @Column({ name: 'uploaded_by', type: 'int', nullable: true })
  uploadedById?: number | null;

  @Column({
    name: 'uploaded_by_type',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  uploadedByType?: string | null;
}

import { Column, Entity, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { AdminUser } from '../../admin-users/entities/admin-user.entity.js';
import { Employee } from '../../employees/entities/employee.entity.js';
import type { JobWorkTask } from './job-work-task.entity.js';

@Entity('job_work_assignments')
export class JobWorkAssignment extends BaseEntity {
  @Column({ name: 'job_work_task_id' })
  jobWorkTaskId: number;

  @ManyToOne('JobWorkTask', 'assignments', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'job_work_task_id' })
  jobWorkTask: Relation<JobWorkTask>;

  @Column({ name: 'employee_id' })
  employeeId: number;

  @ManyToOne(() => Employee, { eager: true })
  @JoinColumn({ name: 'employee_id' })
  employee: Relation<Employee>;

  @Column({ name: 'assigned_by', type: 'int', nullable: true })
  assignedById?: number | null;

  @ManyToOne(() => AdminUser, { nullable: true, eager: true })
  @JoinColumn({ name: 'assigned_by' })
  assignedBy?: Relation<AdminUser> | null;

  @Column({ name: 'assigned_at', type: 'datetime' })
  assignedAt: Date;

  @Column({ name: 'unassigned_at', type: 'datetime', nullable: true })
  unassignedAt?: Date | null;

  @Column({ type: 'text', nullable: true })
  remarks?: string | null;
}

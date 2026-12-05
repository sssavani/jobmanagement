import { Column, Entity, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { ExpenseStatus } from '../../../common/enums/index.js';
import { AdminUser } from '../../admin-users/entities/admin-user.entity.js';
import { Employee } from '../../employees/entities/employee.entity.js';
import { Job } from '../../jobs/entities/job.entity.js';

@Entity('expenses')
export class Expense extends BaseEntity {
  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ name: 'expense_date', type: 'date' })
  expenseDate: string;

  @Column({ type: 'text', nullable: true })
  summary?: string | null;

  @Column({ type: 'varchar', length: 50, default: 'OTHER' })
  category: string;

  @Column({
    name: 'expense_amount',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  expenseAmount: number;

  @Column({
    name: 'rest_amount',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  restAmount: number;

  @Column({
    type: 'enum',
    enum: ExpenseStatus,
    default: ExpenseStatus.PENDING,
  })
  status: ExpenseStatus;

  @Column({ name: 'employee_id' })
  employeeId: number;

  @ManyToOne(() => Employee, { eager: true })
  @JoinColumn({ name: 'employee_id' })
  employee: Relation<Employee>;

  @Column({ name: 'job_id', type: 'int', nullable: true })
  jobId?: number | null;

  @ManyToOne(() => Job, { nullable: true, eager: true })
  @JoinColumn({ name: 'job_id' })
  job?: Relation<Job> | null;

  @Column({ name: 'created_by_admin_id', type: 'int', nullable: true })
  createdByAdminId?: number | null;

  @ManyToOne(() => AdminUser, { nullable: true, eager: true })
  @JoinColumn({ name: 'created_by_admin_id' })
  createdByAdmin?: Relation<AdminUser> | null;

  @Column({ type: 'text', nullable: true })
  remarks?: string | null;

  @Column({ name: 'reviewed_by_admin_id', type: 'int', nullable: true })
  reviewedByAdminId?: number | null;

  @ManyToOne(() => AdminUser, { nullable: true, eager: true })
  @JoinColumn({ name: 'reviewed_by_admin_id' })
  reviewedByAdmin?: Relation<AdminUser> | null;

  @Column({ name: 'reviewed_at', type: 'datetime', nullable: true })
  reviewedAt?: Date | null;

  @Column({ name: 'bill_file_name', type: 'varchar', length: 255, nullable: true })
  billFileName?: string | null;

  @Column({ name: 'bill_file_path', type: 'varchar', length: 500, nullable: true })
  billFilePath?: string | null;

  @Column({ name: 'bill_mime_type', type: 'varchar', length: 120, nullable: true })
  billMimeType?: string | null;
}

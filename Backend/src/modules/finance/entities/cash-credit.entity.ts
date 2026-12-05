import { Column, Entity, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { AdminUser } from '../../admin-users/entities/admin-user.entity.js';
import { Employee } from '../../employees/entities/employee.entity.js';

@Entity('cash_credits')
export class CashCredit extends BaseEntity {
  @Column({ name: 'employee_id' })
  employeeId: number;

  @ManyToOne(() => Employee, { eager: true })
  @JoinColumn({ name: 'employee_id' })
  employee: Relation<Employee>;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount: number;

  @Column({ name: 'credit_date', type: 'date' })
  creditDate: string;

  @Column({ type: 'text', nullable: true })
  notes?: string | null;

  @Column({ name: 'created_by_admin_id', type: 'int', nullable: true })
  createdByAdminId?: number | null;

  @ManyToOne(() => AdminUser, { nullable: true, eager: true })
  @JoinColumn({ name: 'created_by_admin_id' })
  createdByAdmin?: Relation<AdminUser> | null;
}

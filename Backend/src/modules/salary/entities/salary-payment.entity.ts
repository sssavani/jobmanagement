import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  type Relation,
} from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { SalaryPaymentMethod } from '../../../common/enums/index.js';
import { AdminUser } from '../../admin-users/entities/admin-user.entity.js';
import { Employee } from '../../employees/entities/employee.entity.js';

@Entity('salary_payments')
export class SalaryPayment extends BaseEntity {
  @Column({ name: 'employee_id' })
  employeeId: number;

  @ManyToOne(() => Employee, { eager: true })
  @JoinColumn({ name: 'employee_id' })
  employee: Relation<Employee>;

  @Column({ type: 'int' })
  year: number;

  @Column({ type: 'int' })
  month: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount: number;

  @Column({
    name: 'payment_method',
    type: 'enum',
    enum: SalaryPaymentMethod,
  })
  paymentMethod: SalaryPaymentMethod;

  @Column({ name: 'payment_date', type: 'date' })
  paymentDate: string;

  @Column({ type: 'text', nullable: true })
  notes?: string | null;

  @Column({ name: 'created_by_admin_id', type: 'int', nullable: true })
  createdByAdminId?: number | null;

  @ManyToOne(() => AdminUser, { nullable: true, eager: true })
  @JoinColumn({ name: 'created_by_admin_id' })
  createdByAdmin?: Relation<AdminUser> | null;
}

import { Column, Entity, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { CashReconciliationStatus } from '../../../common/enums/index.js';
import { AdminUser } from '../../admin-users/entities/admin-user.entity.js';
import { Employee } from '../../employees/entities/employee.entity.js';

@Entity('cash_reconciliations')
export class CashReconciliation extends BaseEntity {
  @Column({ name: 'employee_id' })
  employeeId: number;

  @ManyToOne(() => Employee, { eager: true })
  @JoinColumn({ name: 'employee_id' })
  employee: Relation<Employee>;

  @Column({
    name: 'total_credits',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  totalCredits: number;

  @Column({
    name: 'total_expenses',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  totalExpenses: number;

  @Column({
    name: 'total_returns',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  totalReturns: number;

  @Column({
    name: 'available_balance',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  availableBalance: number;

  @Column({ type: 'text', nullable: true })
  notes?: string | null;

  @Column({
    type: 'enum',
    enum: CashReconciliationStatus,
    default: CashReconciliationStatus.VERIFIED,
  })
  status: CashReconciliationStatus;

  @Column({ name: 'verified_by_admin_id', type: 'int', nullable: true })
  verifiedByAdminId?: number | null;

  @ManyToOne(() => AdminUser, { nullable: true, eager: true })
  @JoinColumn({ name: 'verified_by_admin_id' })
  verifiedByAdmin?: Relation<AdminUser> | null;

  @Column({ name: 'verified_at', type: 'datetime', nullable: true })
  verifiedAt?: Date | null;
}

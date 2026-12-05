import { Column, Entity, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { CashReturnStatus } from '../../../common/enums/index.js';
import { AdminUser } from '../../admin-users/entities/admin-user.entity.js';
import { Employee } from '../../employees/entities/employee.entity.js';

@Entity('cash_returns')
export class CashReturn extends BaseEntity {
  @Column({ name: 'employee_id' })
  employeeId: number;

  @ManyToOne(() => Employee, { eager: true })
  @JoinColumn({ name: 'employee_id' })
  employee: Relation<Employee>;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount: number;

  @Column({ name: 'return_date', type: 'date' })
  returnDate: string;

  @Column({ type: 'text', nullable: true })
  notes?: string | null;

  @Column({
    type: 'enum',
    enum: CashReturnStatus,
    default: CashReturnStatus.PENDING,
  })
  status: CashReturnStatus;

  @Column({ type: 'text', nullable: true })
  remarks?: string | null;

  @Column({ name: 'confirmed_by_admin_id', type: 'int', nullable: true })
  confirmedByAdminId?: number | null;

  @ManyToOne(() => AdminUser, { nullable: true, eager: true })
  @JoinColumn({ name: 'confirmed_by_admin_id' })
  confirmedByAdmin?: Relation<AdminUser> | null;

  @Column({ name: 'confirmed_at', type: 'datetime', nullable: true })
  confirmedAt?: Date | null;
}

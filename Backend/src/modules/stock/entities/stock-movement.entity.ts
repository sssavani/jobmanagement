import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  type Relation,
} from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { StockMovementType } from '../../../common/enums/index.js';
import { AdminUser } from '../../admin-users/entities/admin-user.entity.js';
import { Job } from '../../jobs/entities/job.entity.js';
import { StockItem } from './stock-item.entity.js';

@Entity('stock_movements')
export class StockMovement extends BaseEntity {
  @Column({ name: 'stock_item_id' })
  stockItemId: number;

  @ManyToOne(() => StockItem, (item) => item.movements, { eager: true })
  @JoinColumn({ name: 'stock_item_id' })
  stockItem: Relation<StockItem>;

  @Column({ type: 'enum', enum: StockMovementType })
  type: StockMovementType;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  quantity: number;

  @Column({ name: 'job_id', type: 'int', nullable: true })
  jobId?: number | null;

  @ManyToOne(() => Job, { nullable: true, eager: true })
  @JoinColumn({ name: 'job_id' })
  job?: Relation<Job> | null;

  @Column({ type: 'text', nullable: true })
  remarks?: string | null;

  @Column({ name: 'moved_at', type: 'date' })
  movedAt: string;

  @Column({ name: 'created_by_admin_id', type: 'int', nullable: true })
  createdByAdminId?: number | null;

  @ManyToOne(() => AdminUser, { nullable: true, eager: true })
  @JoinColumn({ name: 'created_by_admin_id' })
  createdByAdmin?: Relation<AdminUser> | null;
}

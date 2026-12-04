import { Column, Entity, Index, OneToMany, type Relation } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { UserStatus } from '../../../common/enums/index.js';
import type { Job } from '../../jobs/entities/job.entity.js';

@Entity('customers')
export class Customer extends BaseEntity {
  @Index({ unique: true })
  @Column({ name: 'customer_code', type: 'varchar', length: 30 })
  customerCode: string;

  @Column({ name: 'customer_name', type: 'varchar', length: 200 })
  customerName: string;

  @Column({ name: 'company_name', type: 'varchar', length: 200, nullable: true })
  companyName?: string | null;

  @Column({ name: 'contact_person', type: 'varchar', length: 150, nullable: true })
  contactPerson?: string | null;

  @Column({ type: 'varchar', length: 20 })
  mobile: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  email?: string | null;

  @Column({ name: 'billing_address', type: 'text', nullable: true })
  billingAddress?: string | null;

  @Column({ name: 'shipping_address', type: 'text', nullable: true })
  shippingAddress?: string | null;

  @Column({ name: 'gst_number', type: 'varchar', length: 30, nullable: true })
  gstNumber?: string | null;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 100, nullable: true })
  username?: string | null;

  @Column({ name: 'password_hash', type: 'varchar', length: 255, nullable: true, select: false })
  passwordHash?: string | null;

  @Column({ type: 'enum', enum: UserStatus, default: UserStatus.ACTIVE })
  status: UserStatus;

  @OneToMany('Job', 'customer')
  jobs: Relation<Job[]>;
}

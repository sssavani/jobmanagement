import { Exclude } from 'class-transformer';
import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { UserStatus } from '../../../common/enums/index.js';
import type { Department } from '../../access/entities/department.entity.js';
import type { Role } from '../../roles/entities/role.entity.js';

@Entity('admin_users')
export class AdminUser extends BaseEntity {
  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 150 })
  email: string;

  @Column({ type: 'varchar', length: 20 })
  mobile: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 100 })
  username: string;

  @Exclude()
  @Column({ name: 'password_hash', type: 'varchar', length: 255 })
  passwordHash: string;

  @Column({ name: 'role_id' })
  roleId: number;

  @ManyToOne('Role', 'adminUsers', { eager: true })
  @JoinColumn({ name: 'role_id' })
  role: Relation<Role>;

  @Column({ name: 'department_id', type: 'int', nullable: true })
  departmentId?: number | null;

  @ManyToOne('Department', 'adminUsers', { nullable: true, eager: true })
  @JoinColumn({ name: 'department_id' })
  department?: Relation<Department> | null;

  @Column({ type: 'enum', enum: UserStatus, default: UserStatus.ACTIVE })
  status: UserStatus;
}

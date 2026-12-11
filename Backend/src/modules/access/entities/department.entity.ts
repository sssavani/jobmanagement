import { Column, Entity, Index, OneToMany, type Relation } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { UserStatus } from '../../../common/enums/index.js';
import type { AdminUser } from '../../admin-users/entities/admin-user.entity.js';
import { DepartmentPrivilege } from './department-privilege.entity.js';

@Entity('departments')
export class Department extends BaseEntity {
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  description?: string | null;

  @Column({ type: 'enum', enum: UserStatus, default: UserStatus.ACTIVE })
  status: UserStatus;

  @OneToMany(() => DepartmentPrivilege, (p) => p.department, {
    cascade: true,
  })
  privileges: Relation<DepartmentPrivilege[]>;

  @OneToMany('AdminUser', 'department')
  adminUsers: Relation<AdminUser[]>;
}

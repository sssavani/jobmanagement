import { Column, Entity, OneToMany, type Relation } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { UserRole } from '../../../common/enums/index.js';
import type { AdminUser } from '../../admin-users/entities/admin-user.entity.js';

@Entity('roles')
export class Role extends BaseEntity {
  @Column({ type: 'varchar', length: 50, unique: true })
  name: UserRole;

  @Column({ type: 'varchar', length: 255, nullable: true })
  description?: string | null;

  @OneToMany('AdminUser', 'role')
  adminUsers: Relation<AdminUser[]>;
}

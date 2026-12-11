import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  type Relation,
} from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { Department } from './department.entity.js';

@Entity('department_privileges')
@Index(['departmentId', 'permissionKey'], { unique: true })
export class DepartmentPrivilege extends BaseEntity {
  @Column({ name: 'department_id' })
  departmentId: number;

  @ManyToOne(() => Department, (d) => d.privileges, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'department_id' })
  department: Relation<Department>;

  @Column({ name: 'permission_key', type: 'varchar', length: 120 })
  permissionKey: string;
}

import { Exclude } from 'class-transformer';
import { Column, Entity, Index, OneToMany, type Relation } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { SalaryType, UserStatus } from '../../../common/enums/index.js';
import type { JobWorkTask } from '../../job-work-tasks/entities/job-work-task.entity.js';

@Entity('employees')
export class Employee extends BaseEntity {
  @Index({ unique: true })
  @Column({ name: 'employee_code', type: 'varchar', length: 30 })
  employeeCode: string;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 150 })
  email: string;

  @Column({ type: 'varchar', length: 20 })
  mobile: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  department?: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  designation?: string | null;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 100 })
  username: string;

  @Exclude()
  @Column({ name: 'password_hash', type: 'varchar', length: 255 })
  passwordHash: string;

  @Column({ type: 'enum', enum: UserStatus, default: UserStatus.ACTIVE })
  status: UserStatus;

  @Column({
    name: 'salary_type',
    type: 'enum',
    enum: SalaryType,
    default: SalaryType.DAILY,
  })
  salaryType: SalaryType;

  @Column({
    name: 'salary_amount',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  salaryAmount: number;

  @OneToMany('JobWorkTask', 'assignedEmployee')
  assignedTasks: Relation<JobWorkTask[]>;
}

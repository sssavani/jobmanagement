import { Exclude } from 'class-transformer';
import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { Gender, SalaryType, UserStatus } from '../../../common/enums/index.js';

@Entity('employees')
export class Employee extends BaseEntity {
  @Index({ unique: true })
  @Column({ name: 'employee_code', type: 'varchar', length: 30 })
  employeeCode: string;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 20 })
  mobile: string;

  @Column({ type: 'enum', enum: Gender, default: Gender.MALE })
  gender: Gender;

  @Column({ name: 'photo_path', type: 'varchar', length: 500, nullable: true })
  photoPath?: string | null;

  @Column({ name: 'joining_date', type: 'date' })
  joiningDate: string;

  /** Legacy login fields — no longer used for portal access */
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 100, nullable: true })
  username?: string | null;

  @Exclude()
  @Column({
    name: 'password_hash',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  passwordHash?: string | null;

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
}

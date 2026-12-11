import { Exclude } from 'class-transformer';
import { Column, Entity, Index, OneToMany, type Relation } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { UserStatus } from '../../../common/enums/index.js';
import type { JobWorkTask } from '../../job-work-tasks/entities/job-work-task.entity.js';

@Entity('task_managers')
export class TaskManager extends BaseEntity {
  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 100 })
  username: string;

  @Exclude()
  @Column({ name: 'password_hash', type: 'varchar', length: 255 })
  passwordHash: string;

  @Column({ type: 'varchar', length: 20 })
  mobile: string;

  @Column({ type: 'enum', enum: UserStatus, default: UserStatus.ACTIVE })
  status: UserStatus;

  @OneToMany('JobWorkTask', 'assignedTaskManager')
  assignedTasks: Relation<JobWorkTask[]>;
}

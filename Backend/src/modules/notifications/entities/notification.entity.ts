import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { NotificationType } from '../../../common/enums/index.js';

@Entity('notifications')
export class Notification extends BaseEntity {
  @Index()
  @Column({ name: 'user_id' })
  userId: number;

  @Column({ name: 'user_type', type: 'varchar', length: 20 })
  userType: string;

  @Column({ name: 'job_id', type: 'int', nullable: true })
  jobId?: number | null;

  @Column({ name: 'job_work_task_id', type: 'int', nullable: true })
  jobWorkTaskId?: number | null;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text' })
  message: string;

  @Column({
    name: 'notification_type',
    type: 'enum',
    enum: NotificationType,
    default: NotificationType.SYSTEM,
  })
  notificationType: NotificationType;

  @Column({ name: 'is_read', type: 'boolean', default: false })
  isRead: boolean;
}

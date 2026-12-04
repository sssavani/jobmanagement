import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthUserType, NotificationType } from '../../common/enums/index.js';
import { Notification } from './entities/notification.entity.js';
import { EmailQueueService } from './email-queue.service.js';

export interface CreateNotificationInput {
  userId: number;
  userType: AuthUserType;
  jobId?: number;
  jobWorkTaskId?: number;
  title: string;
  message: string;
  notificationType: NotificationType;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectRepository(Notification)
    private readonly repo: Repository<Notification>,
    private readonly emailQueue: EmailQueueService,
  ) {}

  async create(input: CreateNotificationInput): Promise<Notification> {
    const saved = await this.repo.save(this.repo.create(input));
    try {
      await this.emailQueue.enqueueAssignmentEmail(saved);
    } catch (err) {
      this.logger.warn(
        `Email queue skipped: ${err instanceof Error ? err.message : err}`,
      );
    }
    return saved;
  }

  async listForUser(
    userId: number,
    userType: AuthUserType,
  ): Promise<Notification[]> {
    return this.repo.find({
      where: { userId, userType },
      order: { createdAt: 'DESC' },
      take: 50,
    });
  }
}
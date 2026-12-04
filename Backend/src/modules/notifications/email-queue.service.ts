import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Notification } from './entities/notification.entity.js';

type RedisClient = {
  connect: () => Promise<void>;
  ping: () => Promise<string>;
  quit: () => Promise<string>;
  disconnect: () => void;
};

@Injectable()
export class EmailQueueService implements OnModuleInit {
  private readonly logger = new Logger(EmailQueueService.name);
  private enabled = false;

  constructor(private readonly config: ConfigService) {}

  async onModuleInit(): Promise<void> {
    let redis: RedisClient | undefined;
    try {
      const ioredis = await import('ioredis');
      const RedisCtor = (
        ioredis as unknown as { Redis: new (opts: object) => RedisClient }
      ).Redis;
      redis = new RedisCtor({
        host: this.config.get<string>('redis.host'),
        port: this.config.get<number>('redis.port'),
        password: this.config.get<string>('redis.password') || undefined,
        maxRetriesPerRequest: 1,
        lazyConnect: true,
        connectTimeout: 1500,
        enableOfflineQueue: false,
        retryStrategy: () => null,
      });
      await redis.connect();
      await redis.ping();
      await redis.quit();
      this.enabled = true;
      this.logger.log('Redis available; email queue ready (optional worker)');
    } catch (err) {
      this.enabled = false;
      try {
        redis?.disconnect();
      } catch {
        /* ignore */
      }
      this.logger.warn(
        `Redis unavailable; notifications persist without email: ${
          err instanceof Error ? err.message : err
        }`,
      );
    }
  }

  async enqueueAssignmentEmail(notification: Notification): Promise<void> {
    if (!this.enabled) return;
    this.logger.debug(
      `Would enqueue email for notification #${notification.id}`,
    );
  }
}

import { Module } from '@nestjs/common';
import { JobsModule } from '../jobs/jobs.module.js';
import { CustomerPortalController } from './customer-portal.controller.js';

@Module({
  imports: [JobsModule],
  controllers: [CustomerPortalController],
})
export class CustomerPortalModule {}

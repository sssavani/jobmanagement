import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { JobStatus, UserRole } from '../../common/enums/index.js';
import type { AuthUserPayload } from '../auth/interfaces/auth-user.interface.js';
import { JobsService } from '../jobs/jobs.service.js';

@ApiTags('customer')
@ApiBearerAuth()
@Roles(UserRole.CUSTOMER)
@Controller('customer')
export class CustomerPortalController {
  constructor(private readonly jobs: JobsService) {}

  @Get('dashboard')
  dashboard(@CurrentUser() user: AuthUserPayload) {
    return this.jobs.customerDashboard(user.sub);
  }

  @Get('jobs')
  listJobs(
    @CurrentUser() user: AuthUserPayload,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: JobStatus,
    @Query('search') search?: string,
  ) {
    return this.jobs.findForCustomer(user.sub, {
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
      status,
      search,
    });
  }

  @Get('jobs/:id')
  jobDetail(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.jobs.findOneForCustomer(id, user.sub);
  }
}

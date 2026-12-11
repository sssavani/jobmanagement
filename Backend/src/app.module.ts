import { ClassSerializerInterceptor, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import configuration from './config/configuration.js';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard.js';
import { PermissionsGuard } from './common/guards/permissions.guard.js';
import { RolesGuard } from './common/guards/roles.guard.js';
import { DatabaseModule } from './database/database.module.js';
import { AccessModule } from './modules/access/access.module.js';
import { AdminUsersModule } from './modules/admin-users/admin-users.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { CustomersModule } from './modules/customers/customers.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { CustomerPortalModule } from './modules/customer-portal/customer-portal.module.js';
import { EmployeePortalModule } from './modules/employee-portal/employee-portal.module.js';
import { EmployeesModule } from './modules/employees/employees.module.js';
import { TaskManagersModule } from './modules/task-managers/task-managers.module.js';
import { TaskManagerPortalModule } from './modules/task-manager-portal/task-manager-portal.module.js';
import { ExpenseCategoriesModule } from './modules/expense-categories/expense-categories.module.js';
import { ExpensesModule } from './modules/expenses/expenses.module.js';
import { FinanceModule } from './modules/finance/finance.module.js';
import { JobAttachmentsModule } from './modules/job-attachments/job-attachments.module.js';
import { JobWorkTasksModule } from './modules/job-work-tasks/job-work-tasks.module.js';
import { JobWorkTypesModule } from './modules/job-work-types/job-work-types.module.js';
import { JobTypesModule } from './modules/job-types/job-types.module.js';
import { JobsModule } from './modules/jobs/jobs.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';
import { SalaryModule } from './modules/salary/salary.module.js';
import { StockModule } from './modules/stock/stock.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      envFilePath: ['.env'],
    }),
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60000, limit: 100 }],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get<string>('database.host'),
        port: config.get<number>('database.port'),
        username: config.get<string>('database.username'),
        password: config.get<string>('database.password'),
        database: config.get<string>('database.name'),
        autoLoadEntities: true,
        synchronize: config.get<boolean>('database.sync'),
        logging: config.get<boolean>('database.logging'),
      }),
    }),
    DatabaseModule,
    AccessModule,
    AuthModule,
    AdminUsersModule,
    EmployeesModule,
    TaskManagersModule,
    CustomersModule,
    JobWorkTypesModule,
    JobTypesModule,
    JobsModule,
    JobWorkTasksModule,
    FinanceModule,
    ExpenseCategoriesModule,
    ExpensesModule,
    StockModule,
    SalaryModule,
    ReportsModule,
    EmployeePortalModule,
    TaskManagerPortalModule,
    CustomerPortalModule,
    DashboardModule,
    JobAttachmentsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
    {
      provide: APP_INTERCEPTOR,
      useClass: ClassSerializerInterceptor,
    },
  ],
})
export class AppModule {}
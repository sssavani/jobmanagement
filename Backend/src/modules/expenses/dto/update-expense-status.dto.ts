import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsIn, IsOptional, IsString } from 'class-validator';
import { ExpenseStatus } from '../../../common/enums/index.js';

const EMPLOYEE_STATUSES = [
  ExpenseStatus.PENDING,
  ExpenseStatus.IN_PROGRESS,
  ExpenseStatus.SUBMITTED,
] as const;

export class UpdateExpenseStatusDto {
  @ApiProperty({ enum: EMPLOYEE_STATUSES })
  @IsEnum(ExpenseStatus)
  @IsIn([...EMPLOYEE_STATUSES])
  status: ExpenseStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

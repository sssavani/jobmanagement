import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsIn, IsOptional, IsString } from 'class-validator';
import { ExpenseStatus } from '../../../common/enums/index.js';

const APPROVAL_STATUSES = [
  ExpenseStatus.APPROVED,
  ExpenseStatus.REJECTED,
] as const;

export class ApproveExpenseDto {
  @ApiProperty({ enum: APPROVAL_STATUSES })
  @IsEnum(ExpenseStatus)
  @IsIn([...APPROVAL_STATUSES])
  status: ExpenseStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

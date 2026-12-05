import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsIn, IsOptional, IsString } from 'class-validator';
import { CashReturnStatus } from '../../../common/enums/index.js';

const ADMIN_RETURN_STATUSES = [
  CashReturnStatus.CONFIRMED,
  CashReturnStatus.REJECTED,
] as const;

export class UpdateCashReturnStatusDto {
  @ApiProperty({ enum: ADMIN_RETURN_STATUSES })
  @IsEnum(CashReturnStatus)
  @IsIn([...ADMIN_RETURN_STATUSES])
  status: CashReturnStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

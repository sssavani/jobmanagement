import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, ValidateIf } from 'class-validator';
import { JobWorkTaskStatus } from '../../../common/enums/index.js';

export class EmployeeTaskStatusDto {
  @ApiProperty({ enum: JobWorkTaskStatus })
  @IsEnum(JobWorkTaskStatus)
  status: JobWorkTaskStatus;

  @ApiPropertyOptional()
  @ValidateIf((o: EmployeeTaskStatusDto) => o.status === JobWorkTaskStatus.ON_HOLD)
  @IsString()
  remarks?: string;
}
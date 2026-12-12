import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsInt, IsOptional } from 'class-validator';
import {
  JobStatus,
  JobWorkTaskStatus,
} from '../../../common/enums/index.js';

export class ReportDateQueryDto {
  @ApiPropertyOptional({ example: '2026-01-01' })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsDateString()
  to?: string;
}

export class JobReportQueryDto extends ReportDateQueryDto {
  @ApiPropertyOptional({ enum: JobStatus })
  @IsOptional()
  @IsEnum(JobStatus)
  status?: JobStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  customerId?: number;
}

export class TaskManagerReportQueryDto extends ReportDateQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  taskManagerId?: number;

  @ApiPropertyOptional({ enum: JobWorkTaskStatus })
  @IsOptional()
  @IsEnum(JobWorkTaskStatus)
  status?: JobWorkTaskStatus;
}

export class StockReportQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  stockItemId?: number;
}

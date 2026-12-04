import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { JobWorkTaskStatus } from '../../../common/enums/index.js';

export class UpdateWorkTaskDto {
  @ApiPropertyOptional({ enum: JobWorkTaskStatus })
  @IsOptional()
  @IsEnum(JobWorkTaskStatus)
  status?: JobWorkTaskStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  quantity?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}
import { ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { JobStatus } from '../../../common/enums/index.js';
import { CreateJobDto } from './create-job.dto.js';

export class UpdateJobDto extends PartialType(
  OmitType(CreateJobDto, ['workTypeIds', 'customerId', 'createdAt'] as const),
) {
  @ApiPropertyOptional({ enum: JobStatus })
  @IsOptional()
  @IsEnum(JobStatus)
  status?: JobStatus;
}
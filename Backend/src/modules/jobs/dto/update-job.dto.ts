import { ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsOptional,
  ValidateNested,
} from 'class-validator';
import { JobStatus } from '../../../common/enums/index.js';
import { CreateJobDto, JobTypeEntryInputDto } from './create-job.dto.js';

export class UpdateJobDto extends PartialType(
  OmitType(CreateJobDto, [
    'workTypeIds',
    'customerId',
    'jobTypes',
    'createdAt',
  ] as const),
) {
  @ApiPropertyOptional({ enum: JobStatus })
  @IsOptional()
  @IsEnum(JobStatus)
  status?: JobStatus;

  @ApiPropertyOptional({ type: [JobTypeEntryInputDto] })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => JobTypeEntryInputDto)
  jobTypes?: JobTypeEntryInputDto[];
}

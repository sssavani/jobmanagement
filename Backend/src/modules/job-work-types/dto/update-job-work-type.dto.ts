import { PartialType } from '@nestjs/mapped-types';
import { CreateJobWorkTypeDto } from './create-job-work-type.dto.js';

export class UpdateJobWorkTypeDto extends PartialType(CreateJobWorkTypeDto) {}
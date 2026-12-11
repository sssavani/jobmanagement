import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class CreateJobTypeOptionDto {
  @ApiProperty({ example: 'Size' })
  @IsString()
  @IsNotEmpty()
  label: string;
}

export class CreateJobTypeDto {
  @ApiProperty({ description: 'Job Type Name' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ type: [CreateJobTypeOptionDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateJobTypeOptionDto)
  @ArrayMinSize(0)
  options?: CreateJobTypeOptionDto[];
}

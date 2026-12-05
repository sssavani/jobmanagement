import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
} from 'class-validator';

export class AssignManyWorkTaskDto {
  @ApiProperty({ type: [Number], example: [1, 2] })
  @IsArray()
  @ArrayUnique()
  @Type(() => Number)
  @IsInt({ each: true })
  employeeIds: number[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;
}

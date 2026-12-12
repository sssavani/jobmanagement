import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
} from 'class-validator';

function toIdArray(value: unknown): number[] {
  if (value == null || value === '') return [];
  const list = Array.isArray(value) ? value : [value];
  return list.map((item) => Number(item)).filter((id) => Number.isInteger(id) && id > 0);
}

export class AssignManyWorkTaskDto {
  @ApiProperty({ type: [Number], example: [1, 2] })
  @Transform(({ value }) => toIdArray(value))
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  taskManagerIds: number[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;

  @ApiPropertyOptional({
    description: 'Work type description / instructions shown to task managers',
  })
  @IsOptional()
  @IsString()
  description?: string;
}

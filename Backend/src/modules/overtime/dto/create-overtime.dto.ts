import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class CreateOvertimeDto {
  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  employeeId: number;

  @ApiProperty({ example: '2026-03-05' })
  @IsDateString()
  overtimeDate: string;

  @ApiProperty({ example: 2.5 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(24)
  hours: number;

  @ApiProperty({ example: 100 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  ratePerHour: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateSalaryAdvanceDto {
  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  employeeId: number;

  @ApiProperty()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount: number;

  @ApiPropertyOptional({ example: 'Festival advance' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: '2026-03-05' })
  @IsDateString()
  advanceDate: string;
}

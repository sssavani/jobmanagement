import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsNumber,
  IsString,
  Min,
  MinLength,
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

  @ApiProperty({ example: 'Festival advance' })
  @IsString()
  @MinLength(1)
  description: string;

  @ApiProperty({ example: '2026-03-05' })
  @IsDateString()
  advanceDate: string;
}

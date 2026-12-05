import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString } from 'class-validator';

export class CreateReconciliationDto {
  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  employeeId: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

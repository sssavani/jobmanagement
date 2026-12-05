import { ApiProperty } from '@nestjs/swagger';
import { IsDateString } from 'class-validator';

export class EnsureDayAttendanceDto {
  @ApiProperty({ example: '2026-03-05' })
  @IsDateString()
  date: string;
}

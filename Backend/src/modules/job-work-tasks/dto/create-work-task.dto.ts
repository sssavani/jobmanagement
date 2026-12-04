import { ApiProperty } from '@nestjs/swagger';
import { IsInt } from 'class-validator';

export class CreateWorkTaskDto {
  @ApiProperty()
  @IsInt()
  jobWorkTypeId: number;
}
import { ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { IsOptional, IsString, MinLength } from 'class-validator';
import { CreateTaskManagerDto } from './create-task-manager.dto.js';

export class UpdateTaskManagerDto extends PartialType(
  OmitType(CreateTaskManagerDto, ['password'] as const),
) {
  @ApiPropertyOptional({ minLength: 8 })
  @IsOptional()
  @IsString()
  @MinLength(8)
  password?: string;
}

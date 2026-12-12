import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { SLIP_LANGUAGES, type SlipLanguage } from '../salary-slip.pdf.js';

export class SalarySlipQueryDto {
  @ApiPropertyOptional({ enum: SLIP_LANGUAGES, default: 'en' })
  @IsOptional()
  @IsIn(SLIP_LANGUAGES)
  lang?: SlipLanguage;
}

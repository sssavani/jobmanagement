import { PartialType } from '@nestjs/swagger';
import { CreateMyExpenseDto } from './create-my-expense.dto.js';

export class UpdateMyExpenseDto extends PartialType(CreateMyExpenseDto) {}

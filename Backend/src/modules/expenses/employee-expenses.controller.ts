import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import multer from 'multer';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { UserRole } from '../../common/enums/index.js';
import type { AuthUserPayload } from '../auth/interfaces/auth-user.interface.js';
import { CreateMyExpenseDto } from './dto/create-my-expense.dto.js';
import { ExpenseQueryDto } from './dto/expense-query.dto.js';
import { UpdateExpenseStatusDto } from './dto/update-expense-status.dto.js';
import { UpdateMyExpenseDto } from './dto/update-my-expense.dto.js';
import { ExpensesService } from './expenses.service.js';

@ApiTags('employee-expenses')
@ApiBearerAuth()
@Roles(UserRole.EMPLOYEE)
@Controller('employee/expenses')
export class EmployeeExpensesController {
  constructor(private readonly service: ExpensesService) {}

  @Get()
  findMine(
    @CurrentUser() user: AuthUserPayload,
    @Query() query: ExpenseQueryDto,
  ) {
    return this.service.findMine(user.sub, query);
  }

  @Post()
  createMine(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: CreateMyExpenseDto,
  ) {
    return this.service.createMine(user.sub, dto);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.findMineOne(id, user.sub);
  }

  @Patch(':id')
  updateMine(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMyExpenseDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.updateMine(id, user.sub, dto);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateExpenseStatusDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.updateMyStatus(id, user.sub, dto);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.service.removeMine(id, user.sub);
  }

  @Post(':id/bill')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', { storage: multer.memoryStorage() }),
  )
  uploadBill(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: AuthUserPayload,
  ) {
    if (!file) {
      throw new BadRequestException('File is required');
    }
    return this.service.uploadMyBill(id, user.sub, file);
  }
}

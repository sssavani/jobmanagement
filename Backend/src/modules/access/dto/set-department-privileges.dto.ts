import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsString } from 'class-validator';

export class SetDepartmentPrivilegesDto {
  @ApiProperty({ type: [String], example: ['customer.view', 'job.add'] })
  @IsArray()
  @IsString({ each: true })
  permissionKeys: string[];
}

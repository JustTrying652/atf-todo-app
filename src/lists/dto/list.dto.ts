import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Trim } from '../../common/transforms';

export class CreateListDto {
  @ApiProperty({ example: 'Groceries' })
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'List name is required' })
  @MaxLength(100, { message: 'List name must be at most 100 characters' })
  name!: string;
}

export class UpdateListDto extends CreateListDto {}

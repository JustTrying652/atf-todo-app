import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { Trim } from '../../common/transforms';

export class CreateItemDto {
  @ApiProperty({ example: 'Buy milk' })
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Item text is required' })
  @MaxLength(500, { message: 'Item text must be at most 500 characters' })
  text!: string;
}

// A real class (not Partial<...>) so ValidationPipe checks it and rejects
// fields like listId or userId instead of writing them to the database.
export class UpdateItemDto {
  @ApiPropertyOptional({ example: 'Buy oat milk' })
  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Item text is required' })
  @MaxLength(500, { message: 'Item text must be at most 500 characters' })
  text?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  done?: boolean;
}

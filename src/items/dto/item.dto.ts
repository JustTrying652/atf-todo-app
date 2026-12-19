import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { Trim } from '../../common/transforms';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export class CreateItemDto {
  @ApiProperty({ example: 'Buy milk' })
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Item text is required' })
  @MaxLength(500, { message: 'Item text must be at most 500 characters' })
  text!: string;

  @ApiPropertyOptional({ example: '2026-12-25', nullable: true })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @Matches(DATE_REGEX, { message: 'Due date must be in YYYY-MM-DD format' })
  dueDate?: string | null;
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

  @ApiPropertyOptional({ example: '2026-12-25', nullable: true })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @Matches(DATE_REGEX, { message: 'Due date must be in YYYY-MM-DD format' })
  dueDate?: string | null;
}
import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty } from 'class-validator';
import { NormalizeEmail } from '../../common/transforms';

export class ForgotPasswordDto {
  @ApiProperty({ example: 'jane@example.com' })
  @NormalizeEmail()
  @IsNotEmpty({ message: 'Email is required' })
  @IsEmail({}, { message: 'Enter a valid email address' })
  email!: string;
}

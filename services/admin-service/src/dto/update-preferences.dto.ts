import { IsString, MaxLength } from 'class-validator';

export class UpdatePreferencesDto {
  @IsString()
  @MaxLength(10)
  currency: string;

  @IsString()
  @MaxLength(50)
  language: string;

  @IsString()
  @MaxLength(20)
  dateFormat: string;
}

import { IsString, IsOptional, IsUrl, MaxLength } from 'class-validator';

export class UpdateCompanySettingsDto {
  @IsString()
  @MaxLength(255)
  companyName: string;

  @IsOptional()
  @IsUrl()
  @MaxLength(500)
  website?: string;

  @IsString()
  @MaxLength(100)
  businessCity: string;

  @IsString()
  @MaxLength(100)
  timezone: string;
}

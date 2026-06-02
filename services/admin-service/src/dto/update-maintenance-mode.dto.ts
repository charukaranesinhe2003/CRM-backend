import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class UpdateMaintenanceModeDto {
  @IsBoolean()
  enabled: boolean;

  @IsOptional()
  @IsString()
  message?: string;
}

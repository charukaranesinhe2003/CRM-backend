import { IsBoolean, IsOptional, IsString, IsInt, IsIn } from 'class-validator';

export class UpdateBackupConfigDto {
  @IsOptional()
  @IsBoolean()
  autoBackupEnabled?: boolean;

  @IsOptional()
  @IsString()
  @IsIn(['daily', 'weekly', 'monthly'])
  backupFrequency?: string;

  @IsOptional()
  @IsString()
  backupTime?: string;

  @IsOptional()
  @IsInt()
  backupRetentionDays?: number;

  @IsOptional()
  @IsString()
  backupStorageProvider?: string;

  @IsOptional()
  @IsString()
  backupStorageConfig?: string;
}

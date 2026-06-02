import { IsString, IsOptional, IsObject } from 'class-validator';

export class ConnectIntegrationDto {
  @IsOptional()
  @IsString()
  apiKey?: string;

  @IsOptional()
  @IsString()
  apiSecret?: string;

  @IsOptional()
  @IsObject()
  config?: Record<string, any>;
}

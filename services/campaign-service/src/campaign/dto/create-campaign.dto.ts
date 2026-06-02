import { IsString, IsOptional, IsEnum, IsNumber, IsDateString, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { CampaignStatus } from '../entities/campaign.entity';

export class TargetingDto {
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  platforms?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  locations?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  interests?: string[];

  @IsNumber()
  @IsOptional()
  minAge?: number;

  @IsNumber()
  @IsOptional()
  maxAge?: number;
}

export class ContentDto {
  @IsString()
  platform: string;

  @IsString()
  message: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  mediaUrls?: string[];

  @IsOptional()
  isABTestVariation?: boolean;

  @IsString()
  @IsOptional()
  variationName?: string;
}

export class CreateCampaignDto {
  @IsString()
  name: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsNumber()
  @IsOptional()
  budget?: number;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;

  @ValidateNested()
  @Type(() => TargetingDto)
  @IsOptional()
  targeting?: TargetingDto;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ContentDto)
  @IsOptional()
  contents?: ContentDto[];
}

import { IsEnum, IsOptional, IsNumber, IsString, IsDateString, ValidateNested, IsArray } from 'class-validator';
import { Type } from 'class-transformer';
import { CampaignStatus } from '../entities/campaign.entity';
import { TargetingDto, ContentDto } from './create-campaign.dto';

export class UpdateCampaignDto {
  @IsString()
  @IsOptional()
  name?: string;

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

  @IsEnum(CampaignStatus)
  @IsOptional()
  status?: CampaignStatus;

  @IsNumber()
  @IsOptional()
  spent?: number;
}

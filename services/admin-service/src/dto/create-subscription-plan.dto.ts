import { IsString, IsNumber, IsBoolean, IsOptional, IsObject, IsInt } from 'class-validator';

export class CreateSubscriptionPlanDto {
  @IsString()
  name: string;

  @IsString()
  displayName: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNumber()
  monthlyPrice: number;

  @IsNumber()
  yearlyPrice: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsInt()
  maxContacts?: number;

  @IsOptional()
  @IsInt()
  maxCampaigns?: number;

  @IsOptional()
  @IsInt()
  maxSocialAccounts?: number;

  @IsOptional()
  @IsInt()
  maxTeamMembers?: number;

  @IsOptional()
  @IsInt()
  maxPostsPerMonth?: number;

  @IsOptional()
  @IsInt()
  maxEmailsPerMonth?: number;

  @IsOptional()
  @IsInt()
  maxSmsPerMonth?: number;

  @IsOptional()
  @IsObject()
  features?: Record<string, boolean>;

  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

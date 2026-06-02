import { IsEmail, IsOptional, IsString, IsObject, IsIn } from 'class-validator';

export class CreateContactDto {
  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  firstName?: string;

  @IsOptional()
  @IsString()
  lastName?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsIn(['LEAD', 'PROSPECT', 'CUSTOMER', 'CHURNED'])
  lifecycleStage?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  profileImage?: string;

  @IsOptional()
  @IsObject()
  customFields?: Record<string, any>;
}

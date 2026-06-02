import {
  IsString,
  IsArray,
  IsOptional,
  IsEnum,
  IsDateString,
  IsBoolean,
  MaxLength,
  IsNotEmpty,
} from 'class-validator';
import { PostStatus } from '../entities/post.entity';

export class CreatePostDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(2200) // Instagram caption limit
  content: string;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  title?: string;

  @IsArray()
  @IsString({ each: true })
  platforms: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  mediaUrls?: string[];

  @IsDateString()
  @IsOptional()
  scheduledDate?: string;

  @IsString()
  @IsOptional()
  submittedBy?: string;
}

export class UpdatePostStatusDto {
  @IsEnum(PostStatus)
  status: PostStatus;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  approvalFeedback?: string;

  @IsString()
  @IsOptional()
  actionBy?: string; // Who is performing the action
}

export class GetPostsQueryDto {
  @IsEnum(PostStatus)
  @IsOptional()
  status?: PostStatus;

  @IsString()
  @IsOptional()
  platform?: string;

  @IsOptional()
  page?: number;

  @IsOptional()
  limit?: number;
}

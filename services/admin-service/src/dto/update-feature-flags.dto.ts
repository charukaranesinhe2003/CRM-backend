import { IsObject } from 'class-validator';

export class UpdateFeatureFlagsDto {
  @IsObject()
  flags: Record<string, boolean>;
}

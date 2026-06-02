import { IsDateString, IsNotEmpty } from 'class-validator';

export class ReschedulePostDto {
  @IsNotEmpty()
  @IsDateString()
  scheduledDate: string;
}

import { IsBoolean } from 'class-validator';

export class UpdateNotificationSettingsDto {
  @IsBoolean()
  newLeadAssigned: boolean;

  @IsBoolean()
  campaignSent: boolean;

  @IsBoolean()
  workflowErrors: boolean;

  @IsBoolean()
  weeklyReport: boolean;

  @IsBoolean()
  teamMemberJoins: boolean;
}

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationSettings } from '../entities/notification-settings.entity';
import { UpdateNotificationSettingsDto } from '../dto/update-notification-settings.dto';

@Injectable()
export class NotificationSettingsService {
  constructor(
    @InjectRepository(NotificationSettings)
    private notificationSettingsRepository: Repository<NotificationSettings>,
  ) {}

  async getSettings(): Promise<NotificationSettings> {
    const settings = await this.notificationSettingsRepository.findOne({
      where: {},
      order: { createdAt: 'DESC' },
    });

    if (!settings) {
      return this.createDefaultSettings();
    }

    return settings;
  }

  async updateSettings(dto: UpdateNotificationSettingsDto): Promise<NotificationSettings> {
    const settings = await this.getSettings();
    
    settings.newLeadAssigned = dto.newLeadAssigned;
    settings.campaignSent = dto.campaignSent;
    settings.workflowErrors = dto.workflowErrors;
    settings.weeklyReport = dto.weeklyReport;
    settings.teamMemberJoins = dto.teamMemberJoins;

    return this.notificationSettingsRepository.save(settings);
  }

  private async createDefaultSettings(): Promise<NotificationSettings> {
    const defaultSettings = this.notificationSettingsRepository.create({
      newLeadAssigned: true,
      campaignSent: true,
      workflowErrors: true,
      weeklyReport: true,
      teamMemberJoins: true,
    });

    return this.notificationSettingsRepository.save(defaultSettings);
  }
}

import { Controller, Get, Put, Body, ValidationPipe } from '@nestjs/common';
import { CompanySettingsService } from '../services/company-settings.service';
import { NotificationSettingsService } from '../services/notification-settings.service';
import { UpdateCompanySettingsDto } from '../dto/update-company-settings.dto';
import { UpdatePreferencesDto } from '../dto/update-preferences.dto';
import { UpdateNotificationSettingsDto } from '../dto/update-notification-settings.dto';

@Controller('settings')
export class SettingsController {
  constructor(
    private readonly companySettingsService: CompanySettingsService,
    private readonly notificationSettingsService: NotificationSettingsService,
  ) {}

  // Company Settings Endpoints
  @Get('company')
  async getCompanySettings() {
    return this.companySettingsService.getSettings();
  }

  @Put('company')
  async updateCompanySettings(
    @Body(ValidationPipe) dto: UpdateCompanySettingsDto,
  ) {
    return this.companySettingsService.updateCompanyDetails(dto);
  }

  @Put('preferences')
  async updatePreferences(
    @Body(ValidationPipe) dto: UpdatePreferencesDto,
  ) {
    return this.companySettingsService.updatePreferences(dto);
  }

  // Notification Settings Endpoints
  @Get('notifications')
  async getNotificationSettings() {
    return this.notificationSettingsService.getSettings();
  }

  @Put('notifications')
  async updateNotificationSettings(
    @Body(ValidationPipe) dto: UpdateNotificationSettingsDto,
  ) {
    return this.notificationSettingsService.updateSettings(dto);
  }

  // Combined settings endpoint
  @Get()
  async getAllSettings() {
    const [company, notifications] = await Promise.all([
      this.companySettingsService.getSettings(),
      this.notificationSettingsService.getSettings(),
    ]);

    return {
      company,
      notifications,
    };
  }
}

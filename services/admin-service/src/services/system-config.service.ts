import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SystemConfig } from '../entities/system-config.entity';

@Injectable()
export class SystemConfigService {
  constructor(
    @InjectRepository(SystemConfig)
    private systemConfigRepository: Repository<SystemConfig>,
  ) {}

  async getConfig(): Promise<SystemConfig> {
    let config = await this.systemConfigRepository.findOne({
      where: {},
    });

    if (!config) {
      config = await this.initializeDefaultConfig();
    }

    return config;
  }

  async updateMaintenanceMode(enabled: boolean, message?: string): Promise<SystemConfig> {
    const config = await this.getConfig();
    config.maintenanceMode = enabled;
    if (message !== undefined) {
      config.maintenanceMessage = message;
    }
    return this.systemConfigRepository.save(config);
  }

  async updateFeatureFlags(flags: Record<string, boolean>): Promise<SystemConfig> {
    const config = await this.getConfig();
    config.featureFlags = { ...config.featureFlags, ...flags };
    return this.systemConfigRepository.save(config);
  }

  async updateBackupConfig(backupConfig: Partial<SystemConfig>): Promise<SystemConfig> {
    const config = await this.getConfig();
    
    if (backupConfig.autoBackupEnabled !== undefined) {
      config.autoBackupEnabled = backupConfig.autoBackupEnabled;
    }
    if (backupConfig.backupFrequency) {
      config.backupFrequency = backupConfig.backupFrequency;
    }
    if (backupConfig.backupTime) {
      config.backupTime = backupConfig.backupTime;
    }
    if (backupConfig.backupRetentionDays !== undefined) {
      config.backupRetentionDays = backupConfig.backupRetentionDays;
    }
    if (backupConfig.backupStorageProvider) {
      config.backupStorageProvider = backupConfig.backupStorageProvider;
    }
    if (backupConfig.backupStorageConfig) {
      config.backupStorageConfig = backupConfig.backupStorageConfig;
    }

    return this.systemConfigRepository.save(config);
  }

  async updateBranding(branding: Partial<SystemConfig>): Promise<SystemConfig> {
    const config = await this.getConfig();
    
    if (branding.brandLogoUrl) {
      config.brandLogoUrl = branding.brandLogoUrl;
    }
    if (branding.brandPrimaryColor) {
      config.brandPrimaryColor = branding.brandPrimaryColor;
    }
    if (branding.brandSecondaryColor) {
      config.brandSecondaryColor = branding.brandSecondaryColor;
    }
    if (branding.customDomain) {
      config.customDomain = branding.customDomain;
    }
    if (branding.brandName) {
      config.brandName = branding.brandName;
    }

    return this.systemConfigRepository.save(config);
  }

  async updateHealthCheck(enabled: boolean, intervalSeconds?: number): Promise<SystemConfig> {
    const config = await this.getConfig();
    config.healthCheckEnabled = enabled;
    if (intervalSeconds !== undefined) {
      config.healthCheckIntervalSeconds = intervalSeconds;
    }
    return this.systemConfigRepository.save(config);
  }

  private async initializeDefaultConfig(): Promise<SystemConfig> {
    const defaultConfig = this.systemConfigRepository.create({
      maintenanceMode: false,
      maintenanceMessage: 'System is under maintenance. Please check back soon.',
      featureFlags: {
        socialMediaManagement: true,
        crmModule: true,
        campaignManagement: true,
        automationEngine: true,
        analyticsReports: true,
        contentCalendar: true,
        teamManagement: true,
        apiAccess: true,
      },
      autoBackupEnabled: true,
      backupFrequency: 'daily',
      backupTime: '02:00',
      backupRetentionDays: 30,
      brandPrimaryColor: '#4f46e5',
      brandSecondaryColor: '#0891b2',
      brandName: 'CRM Pro',
      healthCheckEnabled: true,
      healthCheckIntervalSeconds: 60,
    });

    return this.systemConfigRepository.save(defaultConfig);
  }
}

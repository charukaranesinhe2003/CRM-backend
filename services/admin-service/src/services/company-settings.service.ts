import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CompanySettings } from '../entities/company-settings.entity';
import { UpdateCompanySettingsDto } from '../dto/update-company-settings.dto';
import { UpdatePreferencesDto } from '../dto/update-preferences.dto';

@Injectable()
export class CompanySettingsService {
  constructor(
    @InjectRepository(CompanySettings)
    private companySettingsRepository: Repository<CompanySettings>,
  ) {}

  async getSettings(): Promise<CompanySettings> {
    const settings = await this.companySettingsRepository.findOne({
      where: {},
      order: { createdAt: 'DESC' },
    });

    if (!settings) {
      // Create default settings if none exist
      return this.createDefaultSettings();
    }

    return settings;
  }

  async updateCompanyDetails(dto: UpdateCompanySettingsDto): Promise<CompanySettings> {
    const settings = await this.getSettings();
    
    settings.companyName = dto.companyName;
    settings.website = dto.website;
    settings.businessCity = dto.businessCity;
    settings.timezone = dto.timezone;

    return this.companySettingsRepository.save(settings);
  }

  async updatePreferences(dto: UpdatePreferencesDto): Promise<CompanySettings> {
    const settings = await this.getSettings();
    
    settings.currency = dto.currency;
    settings.language = dto.language;
    settings.dateFormat = dto.dateFormat;

    return this.companySettingsRepository.save(settings);
  }

  private async createDefaultSettings(): Promise<CompanySettings> {
    const defaultSettings = this.companySettingsRepository.create({
      companyName: 'My Company',
      website: '',
      businessCity: 'Colombo',
      timezone: 'Asia/Colombo',
      currency: 'LKR',
      language: 'English',
      dateFormat: 'DD/MM/YYYY',
    });

    return this.companySettingsRepository.save(defaultSettings);
  }
}

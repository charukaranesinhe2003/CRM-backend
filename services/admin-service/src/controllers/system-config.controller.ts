import { Controller, Get, Put, Body, ValidationPipe } from '@nestjs/common';
import { SystemConfigService } from '../services/system-config.service';
import { UpdateMaintenanceModeDto } from '../dto/update-maintenance-mode.dto';
import { UpdateFeatureFlagsDto } from '../dto/update-feature-flags.dto';
import { UpdateBackupConfigDto } from '../dto/update-backup-config.dto';
import { UpdateBrandingDto } from '../dto/update-branding.dto';

@Controller('system')
export class SystemConfigController {
  constructor(private readonly systemConfigService: SystemConfigService) {}

  @Get('config')
  async getConfig() {
    return this.systemConfigService.getConfig();
  }

  @Put('maintenance')
  async updateMaintenanceMode(@Body(ValidationPipe) dto: UpdateMaintenanceModeDto) {
    return this.systemConfigService.updateMaintenanceMode(dto.enabled, dto.message);
  }

  @Put('feature-flags')
  async updateFeatureFlags(@Body(ValidationPipe) dto: UpdateFeatureFlagsDto) {
    return this.systemConfigService.updateFeatureFlags(dto.flags);
  }

  @Put('backup')
  async updateBackupConfig(@Body(ValidationPipe) dto: UpdateBackupConfigDto) {
    return this.systemConfigService.updateBackupConfig(dto);
  }

  @Put('branding')
  async updateBranding(@Body(ValidationPipe) dto: UpdateBrandingDto) {
    return this.systemConfigService.updateBranding(dto);
  }

  @Get('health')
  async getHealthStatus() {
    const config = await this.systemConfigService.getConfig();
    
    // Basic health check
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        database: 'connected',
        adminService: 'running',
      },
      maintenanceMode: config.maintenanceMode,
    };
  }
}

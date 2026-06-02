import { Controller, Get, Post, Delete, Param, Body, ValidationPipe } from '@nestjs/common';
import { IntegrationService } from '../services/integration.service';
import { ConnectIntegrationDto } from '../dto/connect-integration.dto';

@Controller('integrations')
export class IntegrationController {
  constructor(private readonly integrationService: IntegrationService) {}

  @Get()
  async getAllIntegrations() {
    return this.integrationService.getAllIntegrations();
  }

  @Get(':id')
  async getIntegrationById(@Param('id') id: string) {
    return this.integrationService.getIntegrationById(id);
  }

  @Post(':id/connect')
  async connectIntegration(
    @Param('id') id: string,
    @Body(ValidationPipe) dto: ConnectIntegrationDto,
  ) {
    return this.integrationService.connectIntegration(id, dto);
  }

  @Delete(':id/disconnect')
  async disconnectIntegration(@Param('id') id: string) {
    return this.integrationService.disconnectIntegration(id);
  }
}

import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Integration } from '../entities/integration.entity';
import { ConnectIntegrationDto } from '../dto/connect-integration.dto';

@Injectable()
export class IntegrationService {
  constructor(
    @InjectRepository(Integration)
    private integrationRepository: Repository<Integration>,
  ) {}

  async getAllIntegrations(): Promise<Integration[]> {
    let integrations = await this.integrationRepository.find({
      order: { displayName: 'ASC' },
    });

    // Initialize default integrations if none exist
    if (integrations.length === 0) {
      await this.initializeDefaultIntegrations();
      integrations = await this.integrationRepository.find({
        order: { displayName: 'ASC' },
      });
    }

    // Remove sensitive data from response
    return integrations.map(integration => ({
      ...integration,
      apiKey: undefined,
      apiSecret: undefined,
    }));
  }

  async getIntegrationById(id: string): Promise<Integration> {
    const integration = await this.integrationRepository.findOne({
      where: { id },
    });

    if (!integration) {
      throw new NotFoundException(`Integration with ID ${id} not found`);
    }

    return integration;
  }

  async connectIntegration(id: string, dto: ConnectIntegrationDto): Promise<Integration> {
    const integration = await this.getIntegrationById(id);

    integration.isConnected = true;
    integration.connectedAt = new Date();
    integration.apiKey = dto.apiKey;
    integration.apiSecret = dto.apiSecret;
    integration.config = dto.config;

    const saved = await this.integrationRepository.save(integration);

    // Remove sensitive data from response
    return {
      ...saved,
      apiKey: undefined,
      apiSecret: undefined,
    };
  }

  async disconnectIntegration(id: string): Promise<Integration> {
    const integration = await this.getIntegrationById(id);

    integration.isConnected = false;
    integration.connectedAt = null;
    integration.apiKey = null;
    integration.apiSecret = null;
    integration.config = null;

    return this.integrationRepository.save(integration);
  }

  private async initializeDefaultIntegrations(): Promise<void> {
    const defaultIntegrations = [
      // Social Media Platforms
      {
        name: 'facebook',
        displayName: 'Facebook',
        isConnected: false,
        config: { category: 'social-media', description: 'Connect Facebook pages and manage posts' },
      },
      {
        name: 'instagram',
        displayName: 'Instagram',
        isConnected: false,
        config: { category: 'social-media', description: 'Connect Instagram business accounts' },
      },
      {
        name: 'twitter',
        displayName: 'X (Twitter)',
        isConnected: false,
        config: { category: 'social-media', description: 'Connect Twitter/X accounts for posting' },
      },
      {
        name: 'linkedin',
        displayName: 'LinkedIn',
        isConnected: false,
        config: { category: 'social-media', description: 'Connect LinkedIn company pages' },
      },
      {
        name: 'tiktok',
        displayName: 'TikTok',
        isConnected: false,
        config: { category: 'social-media', description: 'Connect TikTok business accounts' },
      },
      {
        name: 'youtube',
        displayName: 'YouTube',
        isConnected: false,
        config: { category: 'social-media', description: 'Connect YouTube channels' },
      },
      
      // Email Service Providers
      {
        name: 'sendgrid',
        displayName: 'SendGrid',
        isConnected: false,
        config: { category: 'email', description: 'Email delivery service for campaigns' },
      },
      {
        name: 'mailchimp',
        displayName: 'Mailchimp',
        isConnected: false,
        config: { category: 'email', description: 'Email marketing and automation platform' },
      },
      {
        name: 'amazon-ses',
        displayName: 'Amazon SES',
        isConnected: false,
        config: { category: 'email', description: 'Amazon Simple Email Service' },
      },
      
      // SMS Gateways
      {
        name: 'twilio',
        displayName: 'Twilio',
        isConnected: false,
        config: { category: 'sms', description: 'SMS and WhatsApp messaging service' },
      },
      {
        name: 'dialup-sms',
        displayName: 'Dialup SMS',
        isConnected: false,
        config: { category: 'sms', description: 'Local SMS gateway provider' },
      },
      
      // Messaging Platforms
      {
        name: 'whatsapp-business',
        displayName: 'WhatsApp Business',
        isConnected: false,
        config: { category: 'messaging', description: 'WhatsApp Business API integration' },
      },
      
      // AI/NLP Services
      {
        name: 'openai',
        displayName: 'OpenAI',
        isConnected: false,
        config: { category: 'ai', description: 'AI-powered caption and content generation' },
      },
      
      // Payment Gateway
      {
        name: 'stripe',
        displayName: 'Stripe',
        isConnected: false,
        config: { category: 'payment', description: 'Payment processing for subscriptions' },
      },
      
      // Automation Platforms
      {
        name: 'zapier',
        displayName: 'Zapier',
        isConnected: false,
        config: { category: 'automation', description: 'Connect with 5000+ apps via webhooks' },
      },
      {
        name: 'make',
        displayName: 'Make (Integromat)',
        isConnected: false,
        config: { category: 'automation', description: 'Advanced automation and integration platform' },
      },
      
      // Analytics
      {
        name: 'google-analytics',
        displayName: 'Google Analytics',
        isConnected: false,
        config: { category: 'analytics', description: 'Track website and campaign performance' },
      },
    ];

    for (const integration of defaultIntegrations) {
      await this.integrationRepository.save(
        this.integrationRepository.create(integration),
      );
    }
  }
}

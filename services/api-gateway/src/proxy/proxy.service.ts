import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';

@Injectable()
export class ProxyService {
  private serviceUrls = {
    admin: process.env.ADMIN_SERVICE_URL || 'http://localhost:3001',
    analytics: process.env.ANALYTICS_SERVICE_URL || 'http://localhost:3002',
    socialMedia: process.env.SOCIAL_MEDIA_SERVICE_URL || 'http://localhost:3003',
    content: process.env.CONTENT_SERVICE_URL || 'http://localhost:3004',
    crm: process.env.CRM_SERVICE_URL || 'http://localhost:3005',
    automation: process.env.AUTOMATION_SERVICE_URL || 'http://localhost:3006',
    campaign: process.env.CAMPAIGN_SERVICE_URL || 'http://localhost:3007',
    engagement: process.env.ENGAGEMENT_SERVICE_URL || 'http://localhost:3008',
    contact: process.env.CONTACT_SERVICE_URL || 'http://localhost:3009',
    unifiedInbox: process.env.UNIFIED_INBOX_SERVICE_URL || 'http://localhost:3010',
    billing: process.env.BILLING_SERVICE_URL || 'http://localhost:3009',
  };

  constructor(private httpService: HttpService) {}

  getServiceUrl(service: string): string {
    return this.serviceUrls[service] || '';
  }
}

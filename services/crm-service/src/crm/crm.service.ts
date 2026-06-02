import { Injectable } from '@nestjs/common';

@Injectable()
export class CrmService {
  getLeads() {
    return { message: 'CRM Service is running' };
  }
}

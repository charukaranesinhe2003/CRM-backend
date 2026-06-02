import { Injectable } from '@nestjs/common';

@Injectable()
export class AutomationService {
  getWorkflows() {
    return { message: 'Automation Service is running' };
  }
}

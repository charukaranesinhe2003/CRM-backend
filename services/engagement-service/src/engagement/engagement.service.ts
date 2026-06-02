import { Injectable } from '@nestjs/common';

@Injectable()
export class EngagementService {
  getMessages() {
    return { message: 'Engagement Service is running' };
  }
}

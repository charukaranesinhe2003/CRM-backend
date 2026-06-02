import { Injectable } from '@nestjs/common';

@Injectable()
export class ContentService {
  getContent() {
    return { message: 'Content Service is running' };
  }
}

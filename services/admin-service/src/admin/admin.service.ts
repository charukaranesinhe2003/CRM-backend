import { Injectable } from '@nestjs/common';

@Injectable()
export class AdminService {
  getSystemStatus() {
    return { status: 'Admin Service is running' };
  }
}

import { Injectable, CanActivate, ExecutionContext, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class MaintenanceGuard implements CanActivate {
  private readonly logger = new Logger(MaintenanceGuard.name);
  private isMaintenanceMode = false;
  private lastCheck = 0;
  private cacheTtl = 60000; // 1 minute

  constructor(private readonly httpService: HttpService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    // Allow auth routes so admins can still log in
    if (request.path.startsWith('/auth')) {
      return true;
    }

    try {
      // Check cache
      const now = Date.now();
      if (now - this.lastCheck > this.cacheTtl) {
        // Fetch from admin-service (assuming internal URL)
        const url = process.env.ADMIN_SERVICE_URL || 'http://admin-service:3001';
        const response = await firstValueFrom(this.httpService.get(`${url}/system-config`));
        
        if (response.data && response.data.length > 0) {
          const config = response.data[0];
          this.isMaintenanceMode = config.maintenanceMode === true;
        }
        this.lastCheck = now;
      }

      if (this.isMaintenanceMode) {
        // Check if user is Super Admin
        const user = request.user;
        if (user && user.role === 'Super Admin') {
          return true; // Bypass
        }
        
        throw new HttpException('Service is currently under maintenance. Please try again later.', HttpStatus.SERVICE_UNAVAILABLE);
      }
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      this.logger.warn('Failed to fetch maintenance status, defaulting to allowed');
    }

    return true;
  }
}

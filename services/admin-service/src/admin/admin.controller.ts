import { Controller, Post, Get, Body, HttpCode } from '@nestjs/common';
import { AdminService } from './admin.service';

@Controller()
export class AdminController {
  constructor(private adminService: AdminService) {}

  @Post('auth/login')
  @HttpCode(200)
  login(@Body() body: { email: string; password: string }) {
    return this.adminService.login(body.email, body.password);
  }

  @Post('admin/create')
  createAdmin(@Body() body: { firstName: string; lastName: string; email: string; password: string; role?: string }) {
    return this.adminService.createAdmin(body);
  }

  @Post('admin/seed')
  @HttpCode(200)
  seed() {
    return this.adminService.seed();
  }

  @Get('admin/status')
  getStatus() {
    return this.adminService.getSystemStatus();
  }
}

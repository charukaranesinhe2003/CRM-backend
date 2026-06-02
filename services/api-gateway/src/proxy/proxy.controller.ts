import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Req,
  Res,
  All,
  HttpException,
} from '@nestjs/common';

import { ProxyService } from './proxy.service';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { Request, Response } from 'express';
import axios from 'axios';

// Public routes (no JWT required)
const PUBLIC_ROUTES = [
  { method: 'POST', path: '/auth/login' },
  { method: 'POST', path: '/admin/seed' },
  { method: 'GET', path: '/health' },
];

function isPublic(method: string, path: string): boolean {
  return PUBLIC_ROUTES.some(
    (r) => r.method === method.toUpperCase() && path.startsWith(r.path),
  );
}

import { MaintenanceGuard } from './maintenance.guard';
import { UseGuards } from '@nestjs/common';

@Controller()
@UseGuards(MaintenanceGuard)
export class ProxyController {
  constructor(
    private readonly proxyService: ProxyService,
    private readonly httpService: HttpService,
  ) {}

  // ---------------- HEALTH ----------------
  @Get('health')
  health() {
    return { status: 'API Gateway is running' };
  }

  // ---------------- CONTACT SERVICE ----------------

  @Get('contacts')
  async getContacts(@Req() req: Request) {
    const url = `${this.proxyService.getServiceUrl('contact')}/contacts`;
    const response = await firstValueFrom(
      this.httpService.get(url, { params: req.query }),
    );
    return response.data;
  }

  @Get('contacts/:id')
  async getContact(@Param('id') id: string) {
    const url = `${this.proxyService.getServiceUrl('contact')}/contacts/${id}`;
    const response = await firstValueFrom(this.httpService.get(url));
    return response.data;
  }

  @Post('contacts')
  async createContact(@Body() data: any) {
    const url = `${this.proxyService.getServiceUrl('contact')}/contacts`;
    const response = await firstValueFrom(this.httpService.post(url, data));
    return response.data;
  }

  @Put('contacts/:id')
  async updateContact(@Param('id') id: string, @Body() data: any) {
    const url = `${this.proxyService.getServiceUrl('contact')}/contacts/${id}`;
    const response = await firstValueFrom(this.httpService.put(url, data));
    return response.data;
  }

  @Delete('contacts/:id')
  async deleteContact(@Param('id') id: string) {
    const url = `${this.proxyService.getServiceUrl('contact')}/contacts/${id}`;
    const response = await firstValueFrom(this.httpService.delete(url));
    return response.data;
  }

  // ---------------- SETTINGS ----------------

  @Get('settings')
  async getAllSettings() {
    const url = `${this.proxyService.getServiceUrl('admin')}/settings`;
    const response = await firstValueFrom(this.httpService.get(url));
    return response.data;
  }

  @Put('settings/company')
  async updateCompanySettings(@Body() data: any) {
    const url = `${this.proxyService.getServiceUrl('admin')}/settings/company`;
    const response = await firstValueFrom(this.httpService.put(url, data));
    return response.data;
  }

  // ---------------- GENERIC PROXY ----------------

  @All('auth/*')
  async proxyAuth(@Req() req: Request, @Res() res: Response) {
    return this.forward(req, res, 'admin');
  }

  @All('admin/*')
  async proxyAdmin(@Req() req: Request, @Res() res: Response) {
    if (!isPublic(req.method, req.path)) {
      const auth = req.headers['authorization'];
      if (!auth) throw new HttpException('Unauthorized', 401);
    }
    return this.forward(req, res, 'admin');
  }

  @All('billing/*')
  async proxyBilling(@Req() req: Request, @Res() res: Response) {
    return this.forward(req, res, 'billing');
  }

  @All('content/*')
  async proxyContent(@Req() req: Request, @Res() res: Response) {
    return this.forward(req, res, 'content');
  }

  @All('social-media/*')
  async proxySocialMedia(@Req() req: Request, @Res() res: Response) {
    return this.forward(req, res, 'socialMedia');
  }

  @All(['campaigns', 'campaigns/*'])
  async proxyCampaigns(@Req() req: Request, @Res() res: Response) {
    if (!isPublic(req.method, req.path)) {
      // In a real scenario we'd use the JwtStrategy, but here's a basic check
      const auth = req.headers['authorization'];
      const tokenCookie = req.cookies?.accessToken;
      if (!auth && !tokenCookie) throw new HttpException('Unauthorized', 401);
    }
    return this.forward(req, res, 'campaign');
  }

  // ---------------- FORWARD FUNCTION ----------------

  private async forward(req: Request, res: Response, service: string) {
    const baseUrl = this.proxyService.getServiceUrl(service);
    const url = `${baseUrl}${req.path}`;

    try {
      const response = await axios({
        method: req.method as any,
        url,
        data: req.body,
        params: req.query,
        headers: {
          'Content-Type': 'application/json',
          ...(req.headers['authorization']
            ? { authorization: req.headers['authorization'] }
            : {}),
        },
      });

      return res.status(response.status).json(response.data);
    } catch (err: any) {
      const status = err.response?.status || 500;
      const data = err.response?.data || { message: 'Service unavailable' };
      return res.status(status).json(data);
    }
  }
}
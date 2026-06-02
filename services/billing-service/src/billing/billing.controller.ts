import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Req,
  Res,
  Headers,
  HttpCode,
  UseGuards,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { BillingService } from './billing.service';
import { AuthGuard } from '@nestjs/passport';

@Controller()
export class BillingController {
  constructor(private billingService: BillingService) {}

  // ─── Public ───────────────────────────────────────────────────────────────

  @Get('billing/plans')
  getPlans() {
    return this.billingService.getPlans();
  }

  @Post('billing/seed-plans')
  @HttpCode(200)
  seedPlans() {
    return this.billingService.seedPlans();
  }

  /** Stripe webhook — must receive raw body */
  @Post('billing/webhook')
  @HttpCode(200)
  async webhook(
    @Req() req: Request,
    @Headers('stripe-signature') sig: string,
  ) {
    await this.billingService.handleWebhook((req as any).rawBody, sig);
    return { received: true };
  }

  // ─── Protected (JWT required) ─────────────────────────────────────────────

  @Post('billing/checkout')
  @UseGuards(AuthGuard('jwt'))
  createCheckout(
    @Body() body: { planId: string; interval: 'month' | 'year'; email: string },
    @Req() req: any,
  ) {
    return this.billingService.createCheckoutSession(
      req.user.userId,
      body.planId,
      body.interval,
      body.email,
    );
  }

  @Post('billing/portal')
  @UseGuards(AuthGuard('jwt'))
  billingPortal(@Req() req: any) {
    return this.billingService.createBillingPortalSession(req.user.userId);
  }

  @Get('billing/subscription')
  @UseGuards(AuthGuard('jwt'))
  getSubscription(@Req() req: any) {
    return this.billingService.getSubscription(req.user.userId);
  }

  @Post('billing/cancel')
  @UseGuards(AuthGuard('jwt'))
  @HttpCode(200)
  cancelSubscription(@Req() req: any) {
    return this.billingService.cancelSubscription(req.user.userId);
  }
}

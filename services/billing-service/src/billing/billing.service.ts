import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import Stripe from 'stripe';
import { Plan } from './plan.entity';
import { Subscription } from './subscription.entity';

@Injectable()
export class BillingService {
  private stripe: Stripe;
  private readonly logger = new Logger(BillingService.name);

  constructor(
    @InjectRepository(Plan)
    private planRepo: Repository<Plan>,
    @InjectRepository(Subscription)
    private subRepo: Repository<Subscription>,
  ) {
    this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {} as any);
  }

  // ─── Plans ────────────────────────────────────────────────────────────────

  async getPlans(): Promise<Plan[]> {
    return this.planRepo.find({
      where: { isActive: true },
      order: { sortOrder: 'ASC' },
    });
  }

  async getPlanById(id: string): Promise<Plan> {
    const plan = await this.planRepo.findOne({ where: { id } });
    if (!plan) throw new NotFoundException('Plan not found');
    return plan;
  }

  async seedPlans(): Promise<{ message: string }> {
    const existing = await this.planRepo.count();
    if (existing > 0) return { message: 'Plans already seeded' };

    const plans = [
      {
        name: 'Starter',
        description: 'Perfect for individuals and small teams getting started.',
        priceMonthly: 29,
        priceYearly: 290,
        features: [
          '5 Social Accounts',
          '3 Team Members',
          '100 Posts/month',
          'Basic Analytics',
          'Content Calendar',
          'Email Support',
        ],
        maxSocialAccounts: 5,
        maxTeamMembers: 3,
        maxPostsPerMonth: 100,
        isPopular: false,
        sortOrder: 1,
      },
      {
        name: 'Pro',
        description: 'For growing businesses that need more power and automation.',
        priceMonthly: 79,
        priceYearly: 790,
        features: [
          '20 Social Accounts',
          '10 Team Members',
          'Unlimited Posts',
          'Advanced Analytics',
          'Automation Engine',
          'CRM & Lead Management',
          'Campaign Management',
          'Priority Support',
        ],
        maxSocialAccounts: 20,
        maxTeamMembers: 10,
        maxPostsPerMonth: -1, // unlimited
        isPopular: true,
        sortOrder: 2,
      },
      {
        name: 'Enterprise',
        description: 'Full-featured solution for agencies and large organizations.',
        priceMonthly: 199,
        priceYearly: 1990,
        features: [
          'Unlimited Social Accounts',
          'Unlimited Team Members',
          'Unlimited Posts',
          'White-label Branding',
          'Custom Integrations',
          'Dedicated Account Manager',
          'SLA & Uptime Guarantee',
          '24/7 Priority Support',
        ],
        maxSocialAccounts: -1,
        maxTeamMembers: -1,
        maxPostsPerMonth: -1,
        isPopular: false,
        sortOrder: 3,
      },
    ];

    for (const p of plans) {
      await this.planRepo.save(this.planRepo.create(p));
    }
    return { message: 'Plans seeded successfully' };
  }

  // ─── Stripe Checkout ──────────────────────────────────────────────────────

  async createCheckoutSession(
    adminId: string,
    planId: string,
    interval: 'month' | 'year',
    customerEmail: string,
  ): Promise<{ url: string }> {
    const plan = await this.getPlanById(planId);

    const priceId =
      interval === 'year'
        ? plan.stripePriceIdYearly
        : plan.stripePriceIdMonthly;

    if (!priceId) {
      throw new BadRequestException(
        'Stripe price not configured for this plan. Please contact support.',
      );
    }

    const session = await this.stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      customer_email: customerEmail,
      line_items: [{ price: priceId, quantity: 1 }],
      metadata: { adminId, planId, interval },
      success_url: `${process.env.FRONTEND_URL || 'http://localhost:3100'}/billing?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.FRONTEND_URL || 'http://localhost:3100'}/billing?canceled=true`,
    });

    return { url: session.url };
  }

  async createBillingPortalSession(adminId: string): Promise<{ url: string }> {
    const sub = await this.subRepo.findOne({ where: { adminId, status: 'active' } });
    if (!sub?.stripeCustomerId) {
      throw new NotFoundException('No active subscription found');
    }

    const session = await this.stripe.billingPortal.sessions.create({
      customer: sub.stripeCustomerId,
      return_url: `${process.env.FRONTEND_URL || 'http://localhost:3100'}/billing`,
    });

    return { url: session.url };
  }

  // ─── Webhook ──────────────────────────────────────────────────────────────

  async handleWebhook(rawBody: Buffer, signature: string): Promise<void> {
    let event: Stripe.Event;
    try {
      event = this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET || '',
      );
    } catch (err: any) {
      throw new BadRequestException(`Webhook signature verification failed: ${err.message}`);
    }

    switch (event.type) {
      case 'checkout.session.completed':
        await this.handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session);
        break;
      case 'customer.subscription.updated':
        await this.handleSubscriptionUpdated(event.data.object as Stripe.Subscription);
        break;
      case 'customer.subscription.deleted':
        await this.handleSubscriptionDeleted(event.data.object as Stripe.Subscription);
        break;
      case 'invoice.payment_failed':
        await this.handlePaymentFailed(event.data.object as Stripe.Invoice);
        break;
      default:
        this.logger.log(`Unhandled Stripe event: ${event.type}`);
    }
  }

  private async handleCheckoutCompleted(session: Stripe.Checkout.Session) {
    const { adminId, planId, interval } = session.metadata || {};
    if (!adminId || !planId) return;

    const stripeSub = await this.stripe.subscriptions.retrieve(
      session.subscription as string,
    );

    let sub = await this.subRepo.findOne({ where: { adminId } });
    if (!sub) {
      sub = this.subRepo.create({ adminId, planId, interval: interval as any });
    }

    sub.planId = planId;
    sub.interval = interval as any;
    sub.status = 'active';
    sub.stripeCustomerId = session.customer as string;
    sub.stripeSubscriptionId = stripeSub.id;
    sub.currentPeriodStart = new Date(stripeSub.current_period_start * 1000);
    sub.currentPeriodEnd = new Date(stripeSub.current_period_end * 1000);

    await this.subRepo.save(sub);
    this.logger.log(`Subscription activated for admin ${adminId}`);
  }

  private async handleSubscriptionUpdated(stripeSub: Stripe.Subscription) {
    const sub = await this.subRepo.findOne({
      where: { stripeSubscriptionId: stripeSub.id },
    });
    if (!sub) return;

    sub.status = stripeSub.status as any;
    sub.currentPeriodStart = new Date(stripeSub.current_period_start * 1000);
    sub.currentPeriodEnd = new Date(stripeSub.current_period_end * 1000);
    await this.subRepo.save(sub);
  }

  private async handleSubscriptionDeleted(stripeSub: Stripe.Subscription) {
    const sub = await this.subRepo.findOne({
      where: { stripeSubscriptionId: stripeSub.id },
    });
    if (!sub) return;

    sub.status = 'canceled';
    sub.canceledAt = new Date();
    await this.subRepo.save(sub);
  }

  private async handlePaymentFailed(invoice: Stripe.Invoice) {
    const sub = await this.subRepo.findOne({
      where: { stripeCustomerId: invoice.customer as string },
    });
    if (!sub) return;

    sub.status = 'past_due';
    await this.subRepo.save(sub);
    this.logger.warn(`Payment failed for customer ${invoice.customer}`);
  }

  // ─── Subscription queries ─────────────────────────────────────────────────

  async getSubscription(adminId: string): Promise<Subscription | null> {
    return this.subRepo.findOne({ where: { adminId } });
  }

  async cancelSubscription(adminId: string): Promise<{ message: string }> {
    const sub = await this.subRepo.findOne({ where: { adminId, status: 'active' } });
    if (!sub?.stripeSubscriptionId) throw new NotFoundException('No active subscription');

    await this.stripe.subscriptions.update(sub.stripeSubscriptionId, {
      cancel_at_period_end: true,
    });

    sub.canceledAt = new Date();
    await this.subRepo.save(sub);
    return { message: 'Subscription will cancel at end of billing period' };
  }
}

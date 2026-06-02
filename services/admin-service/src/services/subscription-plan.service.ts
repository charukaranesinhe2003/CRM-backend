import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SubscriptionPlan } from '../entities/subscription-plan.entity';

@Injectable()
export class SubscriptionPlanService {
  constructor(
    @InjectRepository(SubscriptionPlan)
    private planRepository: Repository<SubscriptionPlan>,
  ) {}

  async getAllPlans(): Promise<SubscriptionPlan[]> {
    let plans = await this.planRepository.find({
      order: { sortOrder: 'ASC' },
    });

    if (plans.length === 0) {
      await this.initializeDefaultPlans();
      plans = await this.planRepository.find({
        order: { sortOrder: 'ASC' },
      });
    }

    return plans;
  }

  async getPlanById(id: string): Promise<SubscriptionPlan> {
    const plan = await this.planRepository.findOne({ where: { id } });
    if (!plan) {
      throw new NotFoundException(`Plan with ID ${id} not found`);
    }
    return plan;
  }

  async createPlan(planData: Partial<SubscriptionPlan>): Promise<SubscriptionPlan> {
    const plan = this.planRepository.create(planData);
    return this.planRepository.save(plan);
  }

  async updatePlan(id: string, planData: Partial<SubscriptionPlan>): Promise<SubscriptionPlan> {
    const plan = await this.getPlanById(id);
    Object.assign(plan, planData);
    return this.planRepository.save(plan);
  }

  async deletePlan(id: string): Promise<void> {
    const plan = await this.getPlanById(id);
    await this.planRepository.remove(plan);
  }

  private async initializeDefaultPlans(): Promise<void> {
    const defaultPlans = [
      {
        name: 'free',
        displayName: 'Free',
        description: 'Perfect for getting started',
        monthlyPrice: 0,
        yearlyPrice: 0,
        isActive: true,
        maxContacts: 100,
        maxCampaigns: 2,
        maxSocialAccounts: 2,
        maxTeamMembers: 1,
        maxPostsPerMonth: 30,
        maxEmailsPerMonth: 500,
        maxSmsPerMonth: 50,
        features: {
          socialMediaManagement: true,
          crmModule: true,
          campaignManagement: true,
          automationEngine: false,
          analyticsReports: false,
          contentCalendar: true,
          teamManagement: false,
          apiAccess: false,
          whiteLabel: false,
          prioritySupport: false,
        },
        sortOrder: 1,
      },
      {
        name: 'starter',
        displayName: 'Starter',
        description: 'For small businesses and startups',
        monthlyPrice: 29,
        yearlyPrice: 290,
        isActive: true,
        maxContacts: 1000,
        maxCampaigns: 10,
        maxSocialAccounts: 5,
        maxTeamMembers: 3,
        maxPostsPerMonth: 100,
        maxEmailsPerMonth: 5000,
        maxSmsPerMonth: 500,
        features: {
          socialMediaManagement: true,
          crmModule: true,
          campaignManagement: true,
          automationEngine: true,
          analyticsReports: true,
          contentCalendar: true,
          teamManagement: true,
          apiAccess: false,
          whiteLabel: false,
          prioritySupport: false,
        },
        sortOrder: 2,
      },
      {
        name: 'professional',
        displayName: 'Professional',
        description: 'For growing businesses',
        monthlyPrice: 79,
        yearlyPrice: 790,
        isActive: true,
        maxContacts: 10000,
        maxCampaigns: 50,
        maxSocialAccounts: 15,
        maxTeamMembers: 10,
        maxPostsPerMonth: 500,
        maxEmailsPerMonth: 25000,
        maxSmsPerMonth: 2500,
        features: {
          socialMediaManagement: true,
          crmModule: true,
          campaignManagement: true,
          automationEngine: true,
          analyticsReports: true,
          contentCalendar: true,
          teamManagement: true,
          apiAccess: true,
          whiteLabel: false,
          prioritySupport: true,
        },
        sortOrder: 3,
      },
      {
        name: 'enterprise',
        displayName: 'Enterprise',
        description: 'For large organizations',
        monthlyPrice: 199,
        yearlyPrice: 1990,
        isActive: true,
        maxContacts: -1, // unlimited
        maxCampaigns: -1,
        maxSocialAccounts: -1,
        maxTeamMembers: -1,
        maxPostsPerMonth: -1,
        maxEmailsPerMonth: -1,
        maxSmsPerMonth: -1,
        features: {
          socialMediaManagement: true,
          crmModule: true,
          campaignManagement: true,
          automationEngine: true,
          analyticsReports: true,
          contentCalendar: true,
          teamManagement: true,
          apiAccess: true,
          whiteLabel: true,
          prioritySupport: true,
        },
        sortOrder: 4,
      },
    ];

    for (const plan of defaultPlans) {
      await this.planRepository.save(this.planRepository.create(plan));
    }
  }
}

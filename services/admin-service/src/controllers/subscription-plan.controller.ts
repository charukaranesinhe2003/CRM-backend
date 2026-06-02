import { Controller, Get, Post, Put, Delete, Body, Param, ValidationPipe } from '@nestjs/common';
import { SubscriptionPlanService } from '../services/subscription-plan.service';
import { CreateSubscriptionPlanDto } from '../dto/create-subscription-plan.dto';

@Controller('subscription-plans')
export class SubscriptionPlanController {
  constructor(private readonly planService: SubscriptionPlanService) {}

  @Get()
  async getAllPlans() {
    return this.planService.getAllPlans();
  }

  @Get(':id')
  async getPlanById(@Param('id') id: string) {
    return this.planService.getPlanById(id);
  }

  @Post()
  async createPlan(@Body(ValidationPipe) dto: CreateSubscriptionPlanDto) {
    return this.planService.createPlan(dto);
  }

  @Put(':id')
  async updatePlan(
    @Param('id') id: string,
    @Body(ValidationPipe) dto: Partial<CreateSubscriptionPlanDto>,
  ) {
    return this.planService.updatePlan(id, dto);
  }

  @Delete(':id')
  async deletePlan(@Param('id') id: string) {
    await this.planService.deletePlan(id);
    return { message: 'Plan deleted successfully' };
  }
}

import { Injectable, Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PipelineService {
  private readonly logger = new Logger(PipelineService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getPipelineBoard() {
    // Fetch all stages, and include their respective deals
    return this.prisma.pipelineStage.findMany({
      orderBy: { order: 'asc' },
      include: {
        deals: {
          include: {
            contact: {
              select: { firstName: true, lastName: true, email: true }
            }
          },
          orderBy: { updatedAt: 'desc' },
        },
      },
    });
  }

  async moveDeal(dealId: string, targetStageId: string, lossReasonId?: string, customLossReason?: string) {
    const deal = await this.prisma.deal.findUnique({ where: { id: dealId } });
    if (!deal) throw new NotFoundException('Deal not found');

    const targetStage = await this.prisma.pipelineStage.findUnique({ where: { id: targetStageId } });
    if (!targetStage) throw new NotFoundException('Target stage not found');

    if (targetStage.systemStatus === 'LOST' && !lossReasonId && !customLossReason) {
      throw new BadRequestException('A loss reason is required when moving a deal to a LOST stage.');
    }

    const updatedDeal = await this.prisma.deal.update({
      where: { id: dealId },
      data: {
        stageId: targetStageId,
        lossReasonId: targetStage.systemStatus === 'LOST' ? lossReasonId : null,
        customLossReason: targetStage.systemStatus === 'LOST' ? customLossReason : null,
      },
      include: {
        contact: true,
      }
    });

    this.logger.log(`Deal ${dealId} moved to stage ${targetStage.name} (${targetStage.systemStatus})`);

    // ROI Integration & Automation Engine Triggers
    this.handlePostMoveEvents(updatedDeal, targetStage);

    return updatedDeal;
  }

  private handlePostMoveEvents(deal: any, stage: any) {
    // In a full microservices architecture, this would use Redis Pub/Sub to emit to the Event Bus
    
    // 1. Trigger Automation Engine
    this.logger.debug(`[Event Bus] Emitting 'deal.stage.updated' for Automation Engine. Deal: ${deal.id}, New Stage: ${stage.name}`);

    // 2. ROI Tracking
    if (stage.systemStatus === 'WON' && deal.contact.campaignSource) {
      this.logger.debug(`[ROI Engine] Emitting 'campaign.revenue.added' for Campaign: ${deal.contact.campaignSource}. Amount: $${deal.value}`);
      // The campaign-service would listen to this and increment the totalRevenue column.
    }
  }
}

import { Injectable, NotFoundException, HttpException, HttpStatus, Logger, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom, catchError } from 'rxjs';
import { Campaign, CampaignStatus } from './entities/campaign.entity';
import { CampaignContent } from './entities/campaign-content.entity';
import { CampaignMetrics } from './entities/campaign-metrics.entity';
import { ABTest, ABTestStatus } from './entities/ab-test.entity';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';

@Injectable()
export class CampaignService {
  private readonly logger = new Logger(CampaignService.name);

  constructor(
    @InjectRepository(Campaign)
    private campaignRepository: Repository<Campaign>,
    @InjectRepository(ABTest)
    private abTestRepository: Repository<ABTest>,
    @InjectRepository(CampaignContent)
    private campaignContentRepository: Repository<CampaignContent>,
    @InjectQueue('campaign-scheduling') private schedulingQueue: Queue,
    private readonly httpService: HttpService,
  ) {}

  async create(createDto: CreateCampaignDto): Promise<Campaign> {
    const campaign = this.campaignRepository.create({
      ...createDto,
      metrics: new CampaignMetrics(), // Ensure metrics exists
    });
    const saved = await this.campaignRepository.save(campaign);
    
    if (saved.startDate) {
      await this.scheduleCampaign(saved);
    }
    return saved;
  }

  async findAll(page: number = 1, limit: number = 20): Promise<any> {
    const isCapped = limit > 100;
    const finalLimit = isCapped ? 100 : limit;
    
    const [data, total] = await this.campaignRepository.findAndCount({
      relations: ['targeting', 'contents', 'metrics'],
      skip: (page - 1) * finalLimit,
      take: finalLimit,
    });

    return {
      data,
      total,
      metadata: {
        page,
        limit: finalLimit,
        ...(isCapped && { cappedLimit: true }),
      }
    };
  }

  async findOne(id: string): Promise<Campaign> {
    const campaign = await this.campaignRepository.findOne({
      where: { id },
      relations: ['targeting', 'contents', 'metrics'],
    });
    if (!campaign) throw new NotFoundException(`Campaign ${id} not found`);
    return campaign;
  }

  async update(id: string, updateDto: UpdateCampaignDto): Promise<Campaign> {
    const campaign = await this.findOne(id);
    
    // Explicitly handle UTM clearing logic
    const updateDtoAny = updateDto as any;
    if (updateDtoAny.utmSource === null) campaign.utmSource = null;
    else if (updateDtoAny.utmSource !== undefined) campaign.utmSource = updateDtoAny.utmSource;

    if (updateDtoAny.utmMedium === null) campaign.utmMedium = null;
    else if (updateDtoAny.utmMedium !== undefined) campaign.utmMedium = updateDtoAny.utmMedium;

    if (updateDtoAny.utmCampaign === null) campaign.utmCampaign = null;
    else if (updateDtoAny.utmCampaign !== undefined) campaign.utmCampaign = updateDtoAny.utmCampaign;

    if (updateDtoAny.utmContent === null) campaign.utmContent = null;
    else if (updateDtoAny.utmContent !== undefined) campaign.utmContent = updateDtoAny.utmContent;

    // Apply rest of properties, skipping UTMs so we don't double override logic above
    const { utmSource, utmMedium, utmCampaign, utmContent, ...rest } = updateDtoAny;
    Object.assign(campaign, rest);

    return this.campaignRepository.save(campaign);
  }

  async updateStatus(id: string, status: CampaignStatus): Promise<Campaign> {
    const campaign = await this.findOne(id);
    campaign.status = status;
    const updated = await this.campaignRepository.save(campaign);

    if (status === CampaignStatus.PAUSED) {
      try {
        await this.schedulingQueue.add('pause-linked-posts', { campaignId: id });
      } catch (err) {
        this.logger.error(`Failed to publish pause-linked-posts for campaign ${id}: ${err.message}`);
      }
    }
    return updated;
  }

  async remove(id: string): Promise<void> {
    const campaign = await this.findOne(id);
    await this.campaignRepository.remove(campaign);
  }

  async compare(ids: string[]): Promise<Campaign[]> {
    const campaigns = await this.campaignRepository.find({
      where: { id: In(ids) },
      relations: ['metrics'],
    });

    if (campaigns.length !== ids.length) {
      const foundIds = campaigns.map(c => c.id);
      const missingIds = ids.filter(id => !foundIds.includes(id));
      throw new HttpException({ missingIds }, HttpStatus.NOT_FOUND);
    }

    return campaigns.map(c => {
      if (!c.metrics) c.metrics = null;
      return c;
    });
  }

  async calculateRoi(id: string): Promise<any> {
    const campaign = await this.findOne(id);
    
    // Default fallback values
    let totalDealValue = 0;
    let leadCount = 0;

    // Only query if utmCampaign is set
    if (campaign.utmCampaign) {
      try {
        const contactServiceUrl = process.env.CONTACT_SERVICE_URL || 'http://contact-service:3009';
        
        // Count leads and get revenue in parallel
        const [leadsRes, dealsRes] = await Promise.all([
          firstValueFrom(this.httpService.get(`${contactServiceUrl}/contacts/utm/${campaign.utmCampaign}/count`, { timeout: 5000 })),
          firstValueFrom(this.httpService.get(`${contactServiceUrl}/deals/utm/${campaign.utmCampaign}/revenue`, { timeout: 5000 }))
        ]);

        leadCount = (leadsRes as any).data?.count || 0;
        totalDealValue = (dealsRes as any).data?.revenue || 0;
      } catch (err) {
        this.logger.error(`CRM service unavailable for ROI calculation: ${err.message}`);
        throw new HttpException('CRM service unavailable', HttpStatus.SERVICE_UNAVAILABLE);
      }
    }

    if (!campaign.metrics) {
      campaign.metrics = new CampaignMetrics();
      campaign.metrics.campaign = campaign;
    }

    campaign.metrics.leadsGenerated = leadCount;
    campaign.metrics.acquisitions = leadCount > 0 ? Math.floor(leadCount * 0.2) : 0; // Simulated acquisitions based on leads if no real deal endpoint returns exact acquisitions count

    if (campaign.spent === null || Number(campaign.spent) === 0) {
      campaign.metrics.overallRoi = 0;
    } else {
      const spent = Number(campaign.spent);
      const roi = ((totalDealValue - spent) / spent) * 100;
      campaign.metrics.overallRoi = Number(roi.toFixed(2));
      campaign.metrics.costPerLead = Number((spent / leadCount || 0).toFixed(2));
      campaign.metrics.costPerAcquisition = Number((spent / campaign.metrics.acquisitions || 0).toFixed(2));
    }

    await this.campaignRepository.save(campaign);

    return {
      overallRoi: campaign.metrics.overallRoi,
      totalDealValue,
      leadCount,
      spent: campaign.spent,
    };
  }

  async createABTest(id: string, varA: any, varB: any): Promise<ABTest> {
    const campaign = await this.findOne(id);
    
    // Check if an active AB test exists
    const activeTest = await this.abTestRepository.findOne({
      where: { campaignId: id, status: ABTestStatus.RUNNING }
    });
    
    if (activeTest) {
      throw new ConflictException('An active A/B test already exists for this campaign');
    }

    // Create ABTest record
    const abTest = this.abTestRepository.create({
      campaignId: id,
      status: ABTestStatus.RUNNING,
    });
    const savedTest = await this.abTestRepository.save(abTest);

    // Create variation A
    const contentA = this.campaignContentRepository.create({
      campaign,
      platform: varA.platform,
      message: varA.message,
      mediaUrls: varA.mediaUrls || [],
      isABTestVariation: true,
      variationName: 'Variation A',
      abTestId: savedTest.id,
    });

    // Create variation B
    const contentB = this.campaignContentRepository.create({
      campaign,
      platform: varB.platform,
      message: varB.message,
      mediaUrls: varB.mediaUrls || [],
      isABTestVariation: true,
      variationName: 'Variation B',
      abTestId: savedTest.id,
    });

    await this.campaignContentRepository.save([contentA, contentB]);

    return savedTest;
  }

  async getABTest(id: string): Promise<any> {
    const test = await this.abTestRepository.findOne({
      where: { campaignId: id },
      order: { createdAt: 'DESC' }
    });

    if (!test) {
      throw new NotFoundException('No A/B test found for this campaign');
    }

    const variations = await this.campaignContentRepository.find({
      where: { abTestId: test.id }
    });

    // Calculate CTRs
    const results = variations.map(v => {
      const ctr = v.impressions > 0 ? (v.clicks / v.impressions) * 100 : 0;
      return {
        id: v.id,
        variationName: v.variationName,
        platform: v.platform,
        message: v.message,
        mediaUrls: v.mediaUrls,
        impressions: v.impressions,
        clicks: v.clicks,
        ctr: Number(ctr.toFixed(2))
      };
    });

    return {
      test: {
        id: test.id,
        status: test.status,
        winnerId: test.winnerId,
      },
      variations: results
    };
  }

  private async scheduleCampaign(campaign: Campaign) {
    const delay = new Date(campaign.startDate).getTime() - Date.now();
    if (delay > 0) {
      await this.schedulingQueue.add(
        'launch-campaign',
        { campaignId: campaign.id },
        { delay },
      );
    }
  }
}

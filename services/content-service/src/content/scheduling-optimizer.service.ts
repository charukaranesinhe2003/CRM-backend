import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EngagementMetric } from './entities/engagement_metric.entity';
import { OptimalTimeCache } from './entities/optimal_time_cache.entity';

const HALF_LIFE_DAYS = 14;
const LAMBDA = Math.log(2) / HALF_LIFE_DAYS;

interface TimeSlotScore {
  dayOfWeek: number;
  hourOfDay: number;
  weightedScore: number;
  totalWeight: number;
  sampleSize: number;
  confidence: number;
}

@Injectable()
export class SchedulingOptimizerService {
  private readonly logger = new Logger(SchedulingOptimizerService.name);

  constructor(
    @InjectRepository(EngagementMetric)
    private metricsRepo: Repository<EngagementMetric>,
    @InjectRepository(OptimalTimeCache)
    private cacheRepo: Repository<OptimalTimeCache>,
  ) {}

  async getBestTimes(
    accountId: string,
    platform: string,
    timezone: string = 'UTC',
    count: number = 3,
  ) {
    // 1. Check cache first
    const cached = await this.cacheRepo.find({
      where: { socialAccountId: accountId, platform },
      order: { score: 'DESC' },
    });

    if (cached.length > 0) {
      // Check if cache is fresh (less than 6 hours old)
      const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
      if (cached[0].computedAt > sixHoursAgo) {
        return this.formatRecommendations(cached, count, timezone);
      }
    }

    // 2. Compute on the fly if no cache or stale
    const slots = await this.computeScores(accountId, platform);
    
    // 3. Update cache in background
    if (slots.length > 0) {
      this.refreshCache(accountId, platform, slots).catch((err) =>
        this.logger.error(`Failed to refresh cache for ${accountId}`, err),
      );
    }

    return this.formatRecommendations(slots, count, timezone);
  }

  async getHeatmap(accountId: string, platform: string) {
    const slots = await this.computeScores(accountId, platform);
    return slots.map((s) => ({
      day: s.dayOfWeek,
      hour: s.hourOfDay,
      score: s.weightedScore * s.confidence,
      confidence: s.confidence,
    }));
  }

  private async computeScores(
    accountId: string,
    platform: string,
  ): Promise<TimeSlotScore[]> {
    const metrics = await this.metricsRepo.find({
      where: { socialAccountId: accountId, platform },
      order: { publishedAt: 'DESC' },
      take: 500, // Look at last 500 posts max
    });

    if (metrics.length < 10) {
      return []; // Not enough data for custom prediction
    }

    const slotsMap = new Map<string, TimeSlotScore>();

    for (const m of metrics) {
      const key = `${m.dayOfWeek}-${m.hourOfDay}`;
      const slot = slotsMap.get(key) || {
        dayOfWeek: m.dayOfWeek,
        hourOfDay: m.hourOfDay,
        weightedScore: 0,
        totalWeight: 0,
        sampleSize: 0,
        confidence: 0,
      };

      const decay = this.recencyDecay(m.publishedAt);
      slot.weightedScore += m.engagementScore * decay;
      slot.totalWeight += decay;
      slot.sampleSize += 1;

      slotsMap.set(key, slot);
    }

    const result: TimeSlotScore[] = [];
    for (const slot of slotsMap.values()) {
      if (slot.totalWeight > 0) {
        slot.weightedScore = slot.weightedScore / slot.totalWeight;
      }
      slot.confidence = 1 / (1 + Math.exp(-0.3 * (slot.sampleSize - 5)));
      result.push(slot);
    }

    return result;
  }

  private recencyDecay(publishedAt: Date): number {
    const daysSince =
      (Date.now() - publishedAt.getTime()) / (1000 * 60 * 60 * 24);
    return Math.exp(-LAMBDA * daysSince);
  }

  private async refreshCache(
    accountId: string,
    platform: string,
    slots: TimeSlotScore[],
  ) {
    await this.cacheRepo.delete({ socialAccountId: accountId, platform });

    const newCache = slots.map((s) =>
      this.cacheRepo.create({
        socialAccountId: accountId,
        platform,
        dayOfWeek: s.dayOfWeek,
        hourOfDay: s.hourOfDay,
        score: s.weightedScore * s.confidence,
        sampleSize: s.sampleSize,
        confidence: s.confidence,
        computedAt: new Date(),
      }),
    );

    await this.cacheRepo.save(newCache);
  }

  private formatRecommendations(
    slots: (TimeSlotScore | OptimalTimeCache)[],
    count: number,
    timezone: string,
  ) {
    const sorted = [...slots]
      .sort((a, b) => {
        const scoreA = 'score' in a ? a.score : a.weightedScore * a.confidence;
        const scoreB = 'score' in b ? b.score : b.weightedScore * b.confidence;
        return scoreB - scoreA;
      })
      .filter((s) => s.confidence >= 0.3); // Minimum confidence threshold

    const selected = [];
    const usedDays = new Set<number>();
    
    // Spread recommendations across different days
    for (const slot of sorted) {
      if (!usedDays.has(slot.dayOfWeek) || selected.length < count) {
        selected.push(slot);
        usedDays.add(slot.dayOfWeek);
      }
      if (selected.length >= count) break;
    }

    const dayNames = [
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ];

    return selected.map((s, index) => {
      const finalScore = 'score' in s ? s.score : s.weightedScore * s.confidence;
      
      return {
        rank: index + 1,
        dayOfWeek: s.dayOfWeek,
        dayName: dayNames[s.dayOfWeek],
        hourOfDay: s.hourOfDay,
        timeFormatted: `${s.hourOfDay === 0 ? 12 : s.hourOfDay > 12 ? s.hourOfDay - 12 : s.hourOfDay}:00 ${s.hourOfDay >= 12 ? 'PM' : 'AM'}`,
        score: Math.round(finalScore * 10) / 10,
        confidence: Math.round(s.confidence * 100) / 100,
        sampleSize: s.sampleSize,
        reason: `Posts on ${dayNames[s.dayOfWeek]}s at ${s.hourOfDay}:00 receive optimal engagement based on ${s.sampleSize} historical posts.`,
      };
    });
  }
}

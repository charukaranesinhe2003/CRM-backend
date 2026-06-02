import { Entity, PrimaryGeneratedColumn, Column, OneToOne, JoinColumn, UpdateDateColumn } from 'typeorm';
import { Campaign } from './campaign.entity';

@Entity('campaign_metrics')
export class CampaignMetrics {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ default: 0 })
  impressions: number;

  @Column({ default: 0 })
  clicks: number;

  @Column({ default: 0 })
  leadsGenerated: number;

  @Column({ default: 0 })
  acquisitions: number;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  costPerLead: number;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  costPerAcquisition: number;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  overallRoi: number;

  @UpdateDateColumn()
  lastCalculatedAt: Date;

  @OneToOne(() => Campaign)
  @JoinColumn()
  campaign: Campaign;
}

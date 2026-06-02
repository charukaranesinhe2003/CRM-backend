import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Campaign } from './campaign.entity';

@Entity('campaign_contents')
export class CampaignContent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  platform: string;

  @Column({ type: 'text' })
  message: string;

  @Column('jsonb', { nullable: true })
  mediaUrls: string[];

  @Column({ default: false })
  isABTestVariation: boolean;

  @Column({ nullable: true })
  variationName: string;

  @Column({ type: 'uuid', nullable: true })
  abTestId: string;

  @Column({ type: 'timestamp', nullable: true })
  scheduledDate: Date;

  @Column({ type: 'int', default: 0 })
  impressions: number;

  @Column({ type: 'int', default: 0 })
  clicks: number;

  @ManyToOne(() => Campaign, campaign => campaign.contents, { onDelete: 'CASCADE' })
  campaign: Campaign;
}

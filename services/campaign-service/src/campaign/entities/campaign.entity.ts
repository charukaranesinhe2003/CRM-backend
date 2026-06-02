import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany, OneToOne, JoinColumn } from 'typeorm';
import { CampaignTargeting } from './campaign-targeting.entity';
import { CampaignContent } from './campaign-content.entity';
import { CampaignMetrics } from './campaign-metrics.entity';

export enum CampaignStatus {
  DRAFT = 'DRAFT',
  SCHEDULED = 'SCHEDULED',
  ACTIVE = 'ACTIVE',
  PAUSED = 'PAUSED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

@Entity('campaigns')
export class Campaign {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({
    type: 'enum',
    enum: CampaignStatus,
    default: CampaignStatus.DRAFT,
  })
  status: CampaignStatus;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  budget: number;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  spent: number;

  @Column({ type: 'timestamp', nullable: true })
  startDate: Date;

  @Column({ type: 'timestamp', nullable: true })
  endDate: Date;

  // UTM Parameters
  @Column({ type: 'varchar', length: 255, nullable: true })
  utmSource: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  utmMedium: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  utmCampaign: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  utmContent: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToOne(() => CampaignTargeting, targeting => targeting.campaign, { cascade: true })
  targeting: CampaignTargeting;

  @OneToMany(() => CampaignContent, content => content.campaign, { cascade: true })
  contents: CampaignContent[];

  @OneToOne(() => CampaignMetrics, metrics => metrics.campaign, { cascade: true })
  metrics: CampaignMetrics;
}

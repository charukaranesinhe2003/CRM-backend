import { Entity, PrimaryGeneratedColumn, Column, OneToOne, JoinColumn } from 'typeorm';
import { Campaign } from './campaign.entity';

@Entity('campaign_targeting')
export class CampaignTargeting {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('jsonb', { default: [] })
  platforms: string[]; // e.g., ['facebook', 'instagram', 'linkedin']

  @Column('jsonb', { default: [] })
  locations: string[];

  @Column('jsonb', { default: [] })
  interests: string[];

  @Column({ nullable: true })
  minAge: number;

  @Column({ nullable: true })
  maxAge: number;

  @OneToOne(() => Campaign)
  @JoinColumn()
  campaign: Campaign;
}

import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToOne } from 'typeorm';
import { Campaign } from './campaign.entity';
import { CampaignContent } from './campaign-content.entity';

export enum ABTestStatus {
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
}

@Entity('ab_tests')
export class ABTest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  campaignId: string;

  @ManyToOne(() => Campaign)
  @JoinColumn({ name: 'campaignId' })
  campaign: Campaign;

  @Column({ type: 'uuid', nullable: true })
  winnerId: string;

  @OneToOne(() => CampaignContent, { nullable: true })
  @JoinColumn({ name: 'winnerId' })
  winner: CampaignContent;

  @Column({
    type: 'enum',
    enum: ABTestStatus,
    default: ABTestStatus.RUNNING,
  })
  status: ABTestStatus;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

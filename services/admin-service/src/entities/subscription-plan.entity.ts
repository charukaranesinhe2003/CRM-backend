import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('subscription_plans')
export class SubscriptionPlan {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  name: string;

  @Column({ type: 'varchar', length: 255 })
  displayName: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  monthlyPrice: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  yearlyPrice: number;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  // Feature Limits
  @Column({ type: 'int', default: -1 }) // -1 means unlimited
  maxContacts: number;

  @Column({ type: 'int', default: -1 })
  maxCampaigns: number;

  @Column({ type: 'int', default: -1 })
  maxSocialAccounts: number;

  @Column({ type: 'int', default: -1 })
  maxTeamMembers: number;

  @Column({ type: 'int', default: -1 })
  maxPostsPerMonth: number;

  @Column({ type: 'int', default: -1 })
  maxEmailsPerMonth: number;

  @Column({ type: 'int', default: -1 })
  maxSmsPerMonth: number;

  // Feature Access
  @Column({ type: 'json', default: {} })
  features: Record<string, boolean>;

  @Column({ type: 'int', default: 0 })
  sortOrder: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

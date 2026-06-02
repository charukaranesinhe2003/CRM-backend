import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export type PlanInterval = 'month' | 'year';

@Entity('subscription_plans')
export class Plan {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  name: string; // e.g. Starter, Pro, Enterprise

  @Column('text')
  description: string;

  @Column('decimal', { precision: 10, scale: 2 })
  priceMonthly: number;

  @Column('decimal', { precision: 10, scale: 2 })
  priceYearly: number;

  @Column({ nullable: true })
  stripePriceIdMonthly: string;

  @Column({ nullable: true })
  stripePriceIdYearly: string;

  @Column({ nullable: true })
  stripeProductId: string;

  /** JSON array of feature strings */
  @Column('jsonb', { default: [] })
  features: string[];

  /** Usage limits */
  @Column({ default: 5 })
  maxSocialAccounts: number;

  @Column({ default: 3 })
  maxTeamMembers: number;

  @Column({ default: 100 })
  maxPostsPerMonth: number;

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: false })
  isPopular: boolean;

  @Column({ default: 0 })
  sortOrder: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

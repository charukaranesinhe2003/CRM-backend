import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('engagement_metrics')
export class EngagementMetric {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Which social account produced this data
  @Column()
  socialAccountId: string; // FK → social_accounts (unified-inbox-service)

  @Column()
  platform: string; // 'facebook' | 'instagram' | 'twitter' | 'linkedin'

  // The external post identifier on the platform
  @Column({ nullable: true })
  platformPostId: string;

  // Internal post reference (if published through our system)
  @Column({ nullable: true })
  internalPostId: string; // FK → posts.id (content-service)

  // ── When the post was published ──
  @Column({ type: 'timestamp' })
  publishedAt: Date;

  // ── Derived time-slot coordinates ──
  @Column({ type: 'smallint' }) // 0=Sunday .. 6=Saturday
  dayOfWeek: number;

  @Column({ type: 'smallint' }) // 0..23
  hourOfDay: number;

  // ── Raw engagement metrics from platform APIs ──
  @Column({ type: 'int', default: 0 })
  likes: number;

  @Column({ type: 'int', default: 0 })
  comments: number;

  @Column({ type: 'int', default: 0 })
  shares: number;

  @Column({ type: 'int', default: 0 })
  impressions: number;

  @Column({ type: 'int', default: 0 })
  reach: number;

  @Column({ type: 'int', default: 0 })
  clicks: number;

  @Column({ type: 'int', default: 0 })
  saves: number; // Instagram saves, LinkedIn saves

  // ── Computed Engagement Score ──
  @Column({ type: 'float', default: 0 })
  engagementScore: number;

  // ── Content metadata (for content-type correlation) ──
  @Column({ nullable: true })
  contentType: string; // 'text' | 'image' | 'video' | 'carousel' | 'link'

  @Column({ nullable: true })
  postCategory: string; // 'promotion' | 'education' | 'entertainment' | 'engagement'

  @CreateDateColumn()
  collectedAt: Date;
}

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum PostStatus {
  DRAFT = 'DRAFT',
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  SCHEDULED = 'SCHEDULED',
  PUBLISHED = 'PUBLISHED',
  FAILED = 'FAILED',
}

@Entity('posts')
export class PostEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'text', nullable: true })
  title: string;

  @Column('simple-json', { default: '[]' })
  platforms: string[]; // ['facebook', 'instagram', 'twitter', 'linkedin']

  @Column('simple-json', { default: '[]' })
  mediaUrls: string[];

  @Column({ type: 'timestamp', nullable: true })
  scheduledDate: Date;

  @Column({
    type: 'varchar',
    length: 30,
    default: PostStatus.DRAFT,
  })
  status: PostStatus;

  // Approval workflow fields
  @Column({ nullable: true })
  approvalFeedback: string;

  @Column({ nullable: true })
  approvedBy: string; // User ID or name who approved

  @Column({ nullable: true })
  rejectedBy: string; // User ID or name who rejected

  @Column({ type: 'timestamp', nullable: true })
  approvedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  rejectedAt: Date;

  @Column({ nullable: true })
  submittedBy: string; // Author / creator

  // Bulk upload tracking
  @Column({ default: false })
  isBulkImport: boolean;

  @Column({ nullable: true })
  importBatchId: string; // Groups posts from the same CSV upload

  @Column('jsonb', { nullable: true })
  platformOverrides: Record<string, { content?: string; mediaUrls?: string[] }>;

  @Column({ type: 'timestamp', nullable: true })
  publishedAt: Date;

  @Column({ type: 'text', nullable: true })
  failureReason: string;

  @Column({ nullable: true })
  scheduledJobId: string;

  @Column({ type: 'boolean', default: false })
  autoOptimize: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne } from 'typeorm';

export enum InteractionType {
  EMAIL = 'email',
  PHONE = 'phone',
  SOCIAL_MEDIA = 'social_media',
  MEETING = 'meeting',
  WEBSITE_FORM = 'website_form',
  COMMENT = 'comment',
  DM = 'dm',
  MENTION = 'mention',
  OTHER = 'other'
}

export enum InteractionChannel {
  FACEBOOK = 'facebook',
  INSTAGRAM = 'instagram',
  TWITTER = 'twitter',
  LINKEDIN = 'linkedin',
  TIKTOK = 'tiktok',
  YOUTUBE = 'youtube',
  EMAIL = 'email',
  PHONE = 'phone',
  WEBSITE = 'website'
}

@Entity('interactions')
export class Interaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne('Contact', 'interactions')
  contact: any;

  @Column({ type: 'text' })
  type: InteractionType;

  @Column({ type: 'text' })
  channel: InteractionChannel;

  @Column()
  subject: string;

  @Column('text')
  content: string;

  @Column({ nullable: true })
  direction: 'inbound' | 'outbound';

  @Column({ nullable: true })
  platformId: string;

  @Column({ type: 'json', nullable: true })
  metadata: Record<string, any>;

  @Column({ default: 0 })
  sentiment: number;

  @CreateDateColumn()
  createdAt: Date;
}

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Unique,
} from 'typeorm';
import { Contact } from './contact.entity';

@Entity('social_identities')
@Unique(['platform', 'platformUserId'])
export class SocialIdentity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 50 })
  platform: string;

  @Column({ type: 'varchar', length: 255 })
  platformUserId: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  profilePicUrl: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  platformUsername: string;

  @Column({ type: 'uuid' })
  contactId: string;

  @ManyToOne(() => Contact, (contact) => contact.identities, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'contactId' })
  contact: Contact;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

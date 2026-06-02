import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { ContactValue } from './contact-value.entity';
import { SocialIdentity } from './social-identity.entity';
import { ContactTag } from './contact-tag.entity';

@Entity('contacts')
export class Contact {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  firstName: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  lastName: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  phone: string;

  @Column({ type: 'varchar', length: 20, default: 'LEAD' })
  lifecycleStage: string;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  profileImage: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  deletedAt: Date;

  @OneToMany(() => ContactValue, (contactValue) => contactValue.contact, {
    cascade: true,
    eager: true,
  })
  values: ContactValue[];

  @OneToMany(() => SocialIdentity, (identity) => identity.contact, {
    cascade: true,
  })
  identities: SocialIdentity[];

  @OneToMany(() => ContactTag, (ct) => ct.contact, {
    cascade: true,
  })
  tags: ContactTag[];
}

import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany, ManyToMany, JoinTable } from 'typeorm';

@Entity('contacts')
export class Contact {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  firstName: string;

  @Column()
  lastName: string;

  @Column({ unique: true })
  email: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  company: string;

  @Column({ nullable: true })
  jobTitle: string;

  @Column({ nullable: true })
  avatar: string;

  @Column({ nullable: true })
  source: string;

  @Column({ default: 0 })
  leadScore: number;

  @Column({ type: 'json', nullable: true })
  customFields: Record<string, any>;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany('Interaction', 'contact')
  interactions: any[];

  @OneToMany('Deal', 'contact')
  deals: any[];

  @ManyToMany('Tag', 'contacts')
  @JoinTable()
  tags: any[];

  @ManyToMany('CustomField', 'contacts')
  @JoinTable()
  customFieldValues: any[];

  @ManyToMany('Segment', 'contacts')
  @JoinTable()
  segments: any[];
}

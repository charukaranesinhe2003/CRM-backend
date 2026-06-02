import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToMany, JoinTable } from 'typeorm';

export enum SegmentType {
  STATIC = 'static',
  DYNAMIC = 'dynamic'
}

@Entity('segments')
export class Segment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'text', default: SegmentType.DYNAMIC })
  type: SegmentType;

  @Column({ type: 'json', nullable: true })
  conditions: Record<string, any>;

  @Column({ default: 0 })
  contactCount: number;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ManyToMany('Contact', 'segments')
  @JoinTable()
  contacts: any[];
}

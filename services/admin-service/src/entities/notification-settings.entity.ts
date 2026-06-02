import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('notification_settings')
export class NotificationSettings {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'boolean', default: true })
  newLeadAssigned: boolean;

  @Column({ type: 'boolean', default: true })
  campaignSent: boolean;

  @Column({ type: 'boolean', default: true })
  workflowErrors: boolean;

  @Column({ type: 'boolean', default: true })
  weeklyReport: boolean;

  @Column({ type: 'boolean', default: true })
  teamMemberJoins: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

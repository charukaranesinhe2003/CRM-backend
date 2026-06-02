import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn } from 'typeorm';

@Entity('audit_logs')
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  userId: string; // The user who performed the action

  @Column({ type: 'varchar', length: 100, nullable: true })
  ipAddress: string;

  @Column({ type: 'varchar', length: 255 })
  action: string; // e.g., 'EXPORT_CONTACTS', 'UPDATE_SETTINGS'

  @Column({ type: 'varchar', length: 255, nullable: true })
  target: string; // e.g., 'Segment ID: 45' or resource name

  @Column({ type: 'json', nullable: true })
  metadata: any; // Additional payload data

  @CreateDateColumn()
  timestamp: Date; // Immutable, automatically set

  // Note: No UpdateDateColumn intentionally to enforce immutability
}

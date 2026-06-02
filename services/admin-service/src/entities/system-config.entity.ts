import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('system_config')
export class SystemConfig {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Maintenance Mode
  @Column({ type: 'boolean', default: false })
  maintenanceMode: boolean;

  @Column({ type: 'text', nullable: true })
  maintenanceMessage: string;

  // Feature Flags
  @Column({ type: 'json', default: {} })
  featureFlags: Record<string, boolean>;

  // Backup Configuration
  @Column({ type: 'boolean', default: true })
  autoBackupEnabled: boolean;

  @Column({ type: 'varchar', length: 20, default: 'daily' })
  backupFrequency: string; // daily, weekly, monthly

  @Column({ type: 'varchar', length: 10, default: '02:00' })
  backupTime: string;

  @Column({ type: 'int', default: 30 })
  backupRetentionDays: number;

  @Column({ type: 'varchar', length: 100, nullable: true })
  backupStorageProvider: string; // aws-s3, google-cloud, azure

  @Column({ type: 'text', nullable: true })
  backupStorageConfig: string; // JSON string for storage credentials

  // White-label Branding
  @Column({ type: 'varchar', length: 255, nullable: true })
  brandLogoUrl: string;

  @Column({ type: 'varchar', length: 7, default: '#4f46e5' })
  brandPrimaryColor: string;

  @Column({ type: 'varchar', length: 7, default: '#0891b2' })
  brandSecondaryColor: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  customDomain: string;

  @Column({ type: 'varchar', length: 255, default: 'CRM Pro' })
  brandName: string;

  // System Health
  @Column({ type: 'boolean', default: true })
  healthCheckEnabled: boolean;

  @Column({ type: 'int', default: 60 })
  healthCheckIntervalSeconds: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('api_keys')
export class ApiKey {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  provider: string; // e.g., 'openai', 'stripe', 'sendgrid', 'twilio'

  @Column({ type: 'text' })
  encryptedValue: string; // Stored as iv:authTag:encrypted

  @Column({ type: 'varchar', length: 100, nullable: true })
  maskedValue: string; // e.g., 'sk-...8f92' to display in the UI

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

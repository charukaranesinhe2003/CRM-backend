import { Entity, PrimaryColumn, Column, UpdateDateColumn } from 'typeorm';

@Entity('crm_settings')
export class Settings {
  @PrimaryColumn()
  key: string;

  @Column({ type: 'json' })
  value: any;

  @UpdateDateColumn()
  updatedAt: Date;
}

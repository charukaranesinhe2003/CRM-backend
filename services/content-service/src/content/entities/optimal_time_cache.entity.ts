import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('optimal_time_cache')
export class OptimalTimeCache {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  socialAccountId: string;

  @Column()
  platform: string;

  @Column({ type: 'smallint' })
  dayOfWeek: number; // 0=Sunday .. 6=Saturday

  @Column({ type: 'smallint' })
  hourOfDay: number; // 0..23

  @Column({ type: 'float' })
  score: number; // Weighted engagement score for this slot

  @Column({ type: 'int' })
  sampleSize: number; // How many posts contributed to this score

  @Column({ type: 'float' })
  confidence: number; // 0.0 - 1.0 (higher = more data points)

  @Column({ type: 'timestamp' })
  computedAt: Date;
}

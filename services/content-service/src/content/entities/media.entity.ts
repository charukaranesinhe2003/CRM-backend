import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

export enum MediaType {
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
  GIF = 'GIF',
  TEMPLATE = 'TEMPLATE',
}

@Entity('media_assets')
export class MediaAsset {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  filename: string;

  @Column()
  originalName: string;

  @Column()
  mimetype: string;

  @Column({ type: 'bigint' })
  size: number; // bytes

  @Column()
  url: string; // Stored path or S3 URL

  @Column({
    type: 'varchar',
    length: 20,
    default: MediaType.IMAGE,
  })
  type: MediaType;

  @Column({ nullable: true })
  altText: string;

  @Column({ nullable: true })
  tags: string; // comma-separated tags for search

  @Column({ nullable: true })
  folder: string; // folder grouping for organisation

  @Column({ nullable: true })
  uploadedBy: string;

  @Column({ type: 'int', nullable: true })
  width: number; // image/video width in px

  @Column({ type: 'int', nullable: true })
  height: number; // image/video height in px

  @Column({ type: 'float', nullable: true })
  duration: number; // video length in seconds

  @Column({ type: 'varchar', length: 20, default: 'local' })
  storageProvider: string; // 'local' | 's3' | 'cloudinary'

  @CreateDateColumn()
  uploadedAt: Date;
}


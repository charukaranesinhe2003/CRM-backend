import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { MediaAsset, MediaType } from './entities/media.entity';
import * as fs from 'fs';
import * as path from 'path';

interface SaveMediaOptions {
  altText?: string;
  tags?: string;
  uploadedBy?: string;
  folder?: string;
}

interface UpdateMediaOptions {
  altText?: string;
  tags?: string;
  folder?: string;
}

@Injectable()
export class MediaService {
  constructor(
    @InjectRepository(MediaAsset)
    private mediaRepository: Repository<MediaAsset>,
  ) {}

  /**
   * Save an uploaded file as a media asset record in the database.
   */
  async save(
    file: Express.Multer.File,
    options: SaveMediaOptions = {},
  ): Promise<MediaAsset> {
    const mediaType = this.resolveMediaType(file.mimetype);

    const asset = this.mediaRepository.create({
      filename: file.filename,
      originalName: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      url: `/uploads/media/${file.filename}`,
      type: mediaType,
      altText: options.altText || null,
      tags: options.tags || null,
      uploadedBy: options.uploadedBy || null,
      folder: options.folder || null,
      storageProvider: 'local',
    });

    return this.mediaRepository.save(asset);
  }

  /**
   * List all media assets with optional type and search filter + pagination.
   */
  async findAll(
    type?: string,
    search?: string,
    page = 1,
    limit = 50,
  ): Promise<{
    assets: MediaAsset[];
    total: number;
    page: number;
    limit: number;
  }> {
    const skip = (page - 1) * limit;

    const qb = this.mediaRepository.createQueryBuilder('media');

    if (type) {
      const upperType = type.toUpperCase();
      if (Object.values(MediaType).includes(upperType as MediaType)) {
        qb.andWhere('media.type = :type', { type: upperType });
      }
    }

    if (search) {
      qb.andWhere(
        '(media.tags ILIKE :search OR media.originalName ILIKE :search OR media.altText ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    const total = await qb.getCount();

    const assets = await qb
      .orderBy('media.uploadedAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getMany();

    return { assets, total, page, limit };
  }

  /**
   * Find a single media asset by ID.
   */
  async findOne(id: string): Promise<MediaAsset> {
    const asset = await this.mediaRepository.findOne({ where: { id } });
    if (!asset) throw new NotFoundException(`Media asset "${id}" not found`);
    return asset;
  }

  /**
   * Update metadata of a media asset (alt-text, tags, folder).
   */
  async updateMetadata(
    id: string,
    options: UpdateMediaOptions,
  ): Promise<MediaAsset> {
    const asset = await this.findOne(id);

    if (options.altText !== undefined) asset.altText = options.altText;
    if (options.tags !== undefined) asset.tags = options.tags;
    if (options.folder !== undefined) asset.folder = options.folder;

    return this.mediaRepository.save(asset);
  }

  /**
   * Delete a media asset — removes both the DB record and the file from disk.
   */
  async remove(id: string): Promise<void> {
    const asset = await this.findOne(id);

    // Delete file from local disk (non-critical if it fails)
    if (asset.storageProvider === 'local') {
      try {
        const filePath = path.resolve('.', asset.url.replace(/^\//, ''));
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      } catch {
        /* file deletion is non-critical */
      }
    }

    await this.mediaRepository.remove(asset);
  }

  /**
   * List all distinct folders for the media library folder navigation.
   */
  async getFolders(): Promise<string[]> {
    const rows = await this.mediaRepository
      .createQueryBuilder('media')
      .select('DISTINCT media.folder', 'folder')
      .where('media.folder IS NOT NULL')
      .andWhere("media.folder != ''")
      .getRawMany();

    return rows.map((r) => r.folder);
  }

  // ─── PRIVATE HELPERS ──────────────────────────────────────────────────────

  private resolveMediaType(mimetype: string): MediaType {
    if (mimetype.startsWith('video/')) return MediaType.VIDEO;
    if (mimetype === 'image/gif') return MediaType.GIF;
    if (mimetype.startsWith('image/')) return MediaType.IMAGE;
    return MediaType.TEMPLATE;
  }
}

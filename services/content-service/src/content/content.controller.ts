import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Res,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { diskStorage } from 'multer';
import * as fs from 'fs';
import * as path from 'path';
import { ContentService } from './content.service';
import { MediaService } from './media.service';
import { SchedulingOptimizerService } from './scheduling-optimizer.service';
import {
  CreatePostDto,
  UpdatePostStatusDto,
  GetPostsQueryDto,
} from './dto/post.dto';
import { ReschedulePostDto } from './dto/reschedule-post.dto';
import { AiGenerateDto } from './dto/ai-generate.dto';
import { UpdateMediaDto } from './dto/media.dto';

// Ensure upload directory exists
const UPLOAD_DIR = './uploads';
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

@Controller('content')
export class ContentController {
  constructor(
    private readonly contentService: ContentService,
    private readonly mediaService: MediaService,
    private readonly optimizerService: SchedulingOptimizerService,
  ) {}

  @Get('health')
  healthCheck() {
    return { status: 'ok', service: 'content-service' };
  }

  // ─── POSTS ────────────────────────────────────────────────────────────────

  /**
   * POST /content/posts
   * Create a new post (starts as DRAFT)
   */
  @Post('posts')
  @HttpCode(HttpStatus.CREATED)
  create(@Body() createDto: CreatePostDto) {
    return this.contentService.create(createDto);
  }

  /**
   * GET /content/posts
   * List posts with optional status/platform filter and pagination
   * Query: ?status=PENDING_APPROVAL&platform=facebook&page=1&limit=20
   */
  @Get('posts')
  findAll(@Query() query: GetPostsQueryDto) {
    return this.contentService.findAll(query);
  }

  /**
   * GET /content/posts/status-counts
   * Returns count of posts per status — used for nav badges
   */
  @Get('posts/status-counts')
  getStatusCounts() {
    return this.contentService.getStatusCounts();
  }

  /**
   * GET /content/posts/template
   * Download a CSV template for bulk upload
   */
  @Get('posts/template')
  downloadTemplate(@Res() res: Response) {
    const csv = this.contentService.generateCsvTemplate();
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="bulk-upload-template.csv"',
    );
    res.send(csv);
  }

  /**
   * GET /content/posts/:id
   * Get a single post by ID
   */
  @Get('posts/:id')
  findOne(@Param('id') id: string) {
    return this.contentService.findOne(id);
  }

  @Put('posts/:id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() updateDto: UpdatePostStatusDto,
  ) {
    return this.contentService.updateStatus(id, updateDto);
  }

  /**
   * PUT /content/posts/:id/reschedule
   * Reschedule a post
   */
  @Put('posts/:id/reschedule')
  reschedule(
    @Param('id') id: string,
    @Body() rescheduleDto: ReschedulePostDto,
  ) {
    return this.contentService.reschedule(id, rescheduleDto);
  }

  /**
   * DELETE /content/posts/:id
   * Soft-delete a post (only DRAFT or REJECTED posts can be deleted)
   */
  @Delete('posts/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.contentService.remove(id);
  }

  // ─── BULK UPLOAD ──────────────────────────────────────────────────────────

  /**
   * POST /content/posts/bulk-upload
   * Upload a CSV file and import posts in bulk
   * Multipart form-data: field name = "file"
   */
  @Post('posts/bulk-upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: UPLOAD_DIR,
        filename: (req, file, cb) =>
          cb(null, `bulk-${Date.now()}${path.extname(file.originalname)}`),
      }),
      fileFilter: (req, file, cb) => {
        if (
          file.mimetype === 'text/csv' ||
          file.originalname.endsWith('.csv')
        ) {
          cb(null, true);
        } else {
          cb(new BadRequestException('Only CSV files are accepted'), false);
        }
      },
      limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
    }),
  )
  bulkUpload(
    @UploadedFile() file: Express.Multer.File,
    @Body('submittedBy') submittedBy?: string,
  ) {
    if (!file) throw new BadRequestException('No CSV file uploaded');
    return this.contentService.processBulkUpload(file.path, submittedBy);
  }

  // ─── AI SUGGESTIONS ───────────────────────────────────────────────────────

  /**
   * POST /content/ai/generate
   * Generate AI caption and hashtag suggestions for a topic
   */
  @Post('ai/generate')
  generateAi(@Body() dto: AiGenerateDto) {
    return this.contentService.generateAiSuggestions(dto);
  }

  /**
   * GET /content/ai/best-times
   * Get AI-powered best posting time suggestions per platform
   */
  @Get('ai/best-times')
  getBestTimes(
    @Query('accountId') accountId: string,
    @Query('platform') platform: string,
    @Query('timezone') timezone?: string,
  ) {
    if (!accountId || !platform) {
      throw new BadRequestException('accountId and platform are required');
    }
    return this.optimizerService.getBestTimes(accountId, platform, timezone);
  }

  @Get('ai/best-times/heatmap')
  getHeatmap(
    @Query('accountId') accountId: string,
    @Query('platform') platform: string,
  ) {
    if (!accountId || !platform) {
      throw new BadRequestException('accountId and platform are required');
    }
    return this.optimizerService.getHeatmap(accountId, platform);
  }

  // ─── MEDIA LIBRARY ────────────────────────────────────────────────────────

  /**
   * POST /content/media
   * Upload a media asset (image, video, gif)
   */
  @Post('media')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads/media',
        filename: (req, file, cb) => {
          const ext = path.extname(file.originalname);
          cb(null, `media-${Date.now()}${ext}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        const allowed = [
          'image/jpeg',
          'image/png',
          'image/gif',
          'image/webp',
          'video/mp4',
          'video/quicktime',
        ];
        if (allowed.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(
            new BadRequestException(
              `File type "${file.mimetype}" is not supported`,
            ),
            false,
          );
        }
      },
      limits: { fileSize: 100 * 1024 * 1024 }, // 100 MB
    }),
  )
  uploadMedia(
    @UploadedFile() file: Express.Multer.File,
    @Body('altText') altText?: string,
    @Body('tags') tags?: string,
    @Body('uploadedBy') uploadedBy?: string,
  ) {
    if (!file) throw new BadRequestException('No file uploaded');
    return this.mediaService.save(file, { altText, tags, uploadedBy });
  }

  /**
   * GET /content/media
   * List all media assets with optional type filter
   * Query: ?type=IMAGE&search=logo
   */
  @Get('media')
  getMedia(
    @Query('type') type?: string,
    @Query('search') search?: string,
  ) {
    return this.mediaService.findAll(type, search);
  }

  /**
   * DELETE /content/media/:id
   * Delete a media asset
   */
  @Delete('media/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteMedia(@Param('id') id: string) {
    return this.mediaService.remove(id);
  }

  /**
   * PUT /content/media/:id
   * Update a media asset metadata
   */
  @Put('media/:id')
  updateMedia(@Param('id') id: string, @Body() dto: UpdateMediaDto) {
    return this.mediaService.updateMetadata(id, dto);
  }
}

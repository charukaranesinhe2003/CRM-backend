import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PostEntity, PostStatus } from './entities/post.entity';
import {
  CreatePostDto,
  UpdatePostStatusDto,
  GetPostsQueryDto,
} from './dto/post.dto';
import { ReschedulePostDto } from './dto/reschedule-post.dto';
import { AiGenerateDto } from './dto/ai-generate.dto';
import OpenAI from 'openai';
import * as fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import * as nodemailer from 'nodemailer';
import * as csv from 'csv-parser';

const VALID_PLATFORMS = [
  'facebook',
  'instagram',
  'twitter',
  'linkedin',
  'tiktok',
  'youtube',
];

const REQUIRED_CSV_COLUMNS = ['content', 'platforms'];

// Platform character limits for validation
const PLATFORM_LIMITS: Record<string, number> = {
  twitter: 280,
  instagram: 2200,
  facebook: 63206,
  linkedin: 3000,
  tiktok: 2200,
  youtube: 5000,
};

@Injectable()
export class ContentService {
  private openai: OpenAI | null = null;
  private mailer: nodemailer.Transporter | null = null;

  constructor(
    @InjectRepository(PostEntity)
    private postRepository: Repository<PostEntity>,
  ) {
    if (process.env.OPENAI_API_KEY) {
      this.openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    }

    if (process.env.SMTP_HOST && process.env.SMTP_USER) {
      this.mailer = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587', 10),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
    }
  }

  // ─── CRUD ─────────────────────────────────────────────────────────────────

  async create(dto: CreatePostDto): Promise<PostEntity> {
    // Validate platform-specific character limits
    if (dto.platforms && dto.content) {
      for (const platform of dto.platforms) {
        const limit = PLATFORM_LIMITS[platform.toLowerCase()];
        if (limit && dto.content.length > limit) {
          throw new BadRequestException(
            `Content exceeds ${platform} character limit of ${limit} (current: ${dto.content.length})`,
          );
        }
      }
    }

    const post = this.postRepository.create({
      ...dto,
      status: PostStatus.DRAFT,
    });
    return this.postRepository.save(post);
  }

  async findAll(query: GetPostsQueryDto = {}): Promise<{
    posts: PostEntity[];
    total: number;
    page: number;
    limit: number;
    statusCounts: Record<string, number>;
  }> {
    const { status, platform, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const qb = this.postRepository.createQueryBuilder('post');

    if (status) {
      qb.andWhere('post.status = :status', { status });
    }

    if (platform) {
      qb.andWhere('post.platforms LIKE :platform', {
        platform: `%${platform.toLowerCase()}%`,
      });
    }

    const total = await qb.getCount();

    const posts = await qb
      .orderBy('post.createdAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getMany();

    const statusCounts = await this.getStatusCounts();

    return { posts, total, page, limit, statusCounts };
  }

  async findOne(id: string): Promise<PostEntity> {
    const post = await this.postRepository.findOne({ where: { id } });
    if (!post) throw new NotFoundException(`Post "${id}" not found`);
    return post;
  }

  async updateStatus(
    id: string,
    dto: UpdatePostStatusDto,
  ): Promise<PostEntity> {
    const post = await this.findOne(id);
    this.validateStatusTransition(post.status, dto.status);

    post.status = dto.status;

    if (dto.approvalFeedback !== undefined) {
      post.approvalFeedback = dto.approvalFeedback;
    }

    const actor = dto.actionBy || 'system';
    const now = new Date();

    if (dto.status === PostStatus.APPROVED) {
      post.approvedBy = actor;
      post.approvedAt = now;
    }

    if (dto.status === PostStatus.REJECTED) {
      post.rejectedBy = actor;
      post.rejectedAt = now;
    }

    const saved = await this.postRepository.save(post);

    if (dto.status === PostStatus.PENDING_APPROVAL && this.mailer) {
      try {
        await this.mailer.sendMail({
          from: process.env.SMTP_FROM || 'cms@local.crm',
          to: process.env.APPROVAL_ADMIN_EMAIL || 'admin@local.crm',
          subject: `[Approval Required] New post needs review: ${post.title || 'Untitled'}`,
          text: `A new post requires your approval.\n\nContent: ${post.content}\nPlatforms: ${post.platforms.join(', ')}\n\nPlease review it in the CMS dashboard.`,
        });
      } catch (err) {
        console.error('Failed to send approval email', err);
      }
    }

    return saved;
  }

  async remove(id: string): Promise<void> {
    const post = await this.findOne(id);
    if (
      post.status !== PostStatus.DRAFT &&
      post.status !== PostStatus.REJECTED
    ) {
      throw new BadRequestException(
        `Only DRAFT or REJECTED posts can be deleted (current status: ${post.status})`,
      );
    }
    await this.postRepository.remove(post);
  }

  async reschedule(id: string, dto: ReschedulePostDto): Promise<PostEntity> {
    const post = await this.findOne(id);
    const newDate = new Date(dto.scheduledDate);

    if (newDate < new Date()) {
      throw new BadRequestException('Scheduled date must be in the future');
    }

    post.scheduledDate = newDate;
    
    // In Phase 2, this will also interact with BullMQ to remove the old job 
    // and queue a new one if the post is already SCHEDULED.
    
    return this.postRepository.save(post);
  }

  // ─── BULK UPLOAD ──────────────────────────────────────────────────────────

  async processBulkUpload(
    filePath: string,
    submittedBy?: string,
  ): Promise<{
    importedCount: number;
    errorCount: number;
    posts: PostEntity[];
    errors: Array<{ row: number; error: string; data: Record<string, string> }>;
    batchId: string;
  }> {
    const batchId = uuidv4();
    const validRows: Partial<PostEntity>[] = [];
    const errors: Array<{
      row: number;
      error: string;
      data: Record<string, string>;
    }> = [];

    await new Promise<void>((resolve, reject) => {
      let rowIndex = 0;
      let headersOk = false;

      fs.createReadStream(filePath)
        .pipe(csv())
        .on('headers', (headers: string[]) => {
          const lower = headers.map((h) => h.toLowerCase().trim());
          const missing = REQUIRED_CSV_COLUMNS.filter(
            (col) => !lower.includes(col),
          );
          if (missing.length > 0) {
            reject(
              new BadRequestException(
                `CSV missing required columns: ${missing.join(', ')}. ` +
                  `Required: ${REQUIRED_CSV_COLUMNS.join(', ')}`,
              ),
            );
          } else {
            headersOk = true;
          }
        })
        .on('data', (raw: Record<string, string>) => {
          rowIndex++;
          if (!headersOk) return;

          // Normalize keys
          const row: Record<string, string> = {};
          for (const k of Object.keys(raw)) {
            row[k.toLowerCase().trim()] = (raw[k] || '').trim();
          }

          const rowErrors: string[] = [];

          // Validate content
          if (!row.content) {
            rowErrors.push('content is required');
          } else if (row.content.length > 63206) {
            rowErrors.push('content exceeds maximum length of 63206 characters');
          }

          // Validate platforms
          const platformList = row.platforms
            ? row.platforms
                .split(',')
                .map((p) => p.trim().toLowerCase())
                .filter(Boolean)
            : [];

          if (platformList.length === 0) {
            rowErrors.push('at least one platform is required');
          } else {
            const invalid = platformList.filter(
              (p) => !VALID_PLATFORMS.includes(p),
            );
            if (invalid.length > 0) {
              rowErrors.push(
                `invalid platforms: ${invalid.join(', ')}. ` +
                  `Valid: ${VALID_PLATFORMS.join(', ')}`,
              );
            }

            // Per-platform content length check
            if (row.content) {
              for (const p of platformList) {
                const limit = PLATFORM_LIMITS[p];
                if (limit && row.content.length > limit) {
                  rowErrors.push(
                    `content exceeds ${p} limit of ${limit} chars (current: ${row.content.length})`,
                  );
                }
              }
            }
          }

          // Validate scheduledDate
          let scheduledDate: Date | null = null;
          const dateStr =
            row.scheduleddate || row.scheduled_date || row.scheduledDate;
          if (dateStr) {
            const parsed = new Date(dateStr);
            if (isNaN(parsed.getTime())) {
              rowErrors.push(`invalid scheduledDate: "${dateStr}"`);
            } else if (parsed < new Date()) {
              rowErrors.push('scheduledDate must be in the future');
            } else {
              scheduledDate = parsed;
            }
          }

          if (rowErrors.length > 0) {
            errors.push({ row: rowIndex, error: rowErrors.join('; '), data: row });
          } else {
            validRows.push({
              content: row.content,
              title: row.title || null,
              platforms: platformList,
              scheduledDate,
              status: PostStatus.DRAFT,
              submittedBy: submittedBy || row.author || null,
              isBulkImport: true,
              importBatchId: batchId,
            });
          }
        })
        .on('end', () => resolve())
        .on('error', (err) => reject(err));
    });

    let savedPosts: PostEntity[] = [];
    if (validRows.length > 0) {
      savedPosts = await this.postRepository.save(validRows);
    }

    // Clean up temp file
    try {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch {
      /* non-critical */
    }

    return {
      importedCount: savedPosts.length,
      errorCount: errors.length,
      posts: savedPosts,
      errors,
      batchId,
    };
  }

  generateCsvTemplate(): string {
    const headers = [
      'content',
      'title',
      'platforms',
      'scheduledDate',
      'author',
    ];
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000)
      .toISOString()
      .split('T')[0];
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split('T')[0];

    const rows = [
      [
        'Check out our latest product launch! 🚀 We are thrilled to announce something amazing. Stay tuned for more details!',
        'Product Launch',
        'facebook,instagram,linkedin',
        tomorrow,
        'Marketing Team',
      ],
      [
        'Happy Monday! Start your week with our top tips for productivity and success. What are your goals this week?',
        'Monday Motivation',
        'twitter,linkedin',
        nextWeek,
        'Content Team',
      ],
      [
        'Behind the scenes look at how we build our products. Swipe to see the full process! 👀',
        'BTS Content',
        'instagram,tiktok',
        nextWeek,
        'Social Team',
      ],
    ];

    const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
    return [
      headers.join(','),
      ...rows.map((r) => r.map(escape).join(',')),
    ].join('\n');
  }

  // ─── STATUS COUNTS ────────────────────────────────────────────────────────

  async getStatusCounts(): Promise<Record<string, number>> {
    const rows = await this.postRepository
      .createQueryBuilder('post')
      .select('post.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('post.status')
      .getRawMany();

    const result: Record<string, number> = {};
    for (const s of Object.values(PostStatus)) result[s] = 0;
    for (const r of rows) result[r.status] = parseInt(r.count, 10);
    return result;
  }

  // ─── AI FEATURES ──────────────────────────────────────────────────────────

  async generateAiSuggestions(dto: AiGenerateDto): Promise<{
    caption: string;
    hashtags: string[];
    alternativeCaptions: string[];
    platformVariants: Record<string, string>;
  }> {
    if (this.openai) {
      try {
        const promptText = `
          Generate social media captions based on the following input:
          Prompt: ${dto.prompt}
          Tone: ${dto.tone || 'professional'}
          Target Platforms: ${dto.platforms?.join(', ') || 'General'}
          
          Provide the output as a JSON object with this exact structure:
          {
            "caption": "The main caption string",
            "hashtags": ["#tag1", "#tag2", "#tag3"],
            "alternativeCaptions": ["Alt caption 1", "Alt caption 2", "Alt caption 3"],
            "platformVariants": {
              "facebook": "Variation optimized for Facebook",
              "instagram": "Variation optimized for Instagram",
              "twitter": "Variation optimized for Twitter",
              "linkedin": "Variation optimized for LinkedIn"
            }
          }
        `;

        const response = await this.openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: promptText }],
          response_format: { type: 'json_object' },
        });

        const result = JSON.parse(response.choices[0].message.content);
        return result;
      } catch (error) {
        console.error('OpenAI generation failed, falling back to stubs', error);
      }
    }

    // Fallback to stubs
    const tag = dto.prompt.replace(/\s+/g, '').substring(0, 15);
    return {
      caption: `Discover the ultimate guide to ${dto.prompt}! 🚀 Learn how to elevate your strategy and achieve better results today. Drop a comment below with your thoughts! 👇`,
      hashtags: [
        `#${tag}`,
        '#Strategy',
        '#Success',
        '#Growth',
        '#Marketing',
        '#SocialMedia',
      ],
      alternativeCaptions: [
        `Everything you need to know about ${dto.prompt} in 2026. Save this post for later! 📌`,
        `Are you making these common mistakes? Here's what to do instead... 🧵`,
        `We tried this for 30 days. Here's what happened 👇`,
      ],
      platformVariants: {
        twitter: `${dto.prompt} tips you need to know 🧵 Thread below 👇 #${tag} #Tips`,
        instagram: `Discover the ultimate guide to ${dto.prompt}! 🚀\n\nLearn how to elevate your strategy and achieve better results today.\n\nDrop a comment below with your thoughts! 👇\n\n#${tag} #Strategy #Success #Growth`,
        linkedin: `I've been studying this for years, and here's what I've learned:\n\n✅ Focus on fundamentals\n✅ Measure what matters\n✅ Iterate quickly\n\nWhat's your experience? Share in the comments.`,
        facebook: `Discover the ultimate guide! 🚀 Learn how to elevate your strategy and achieve better results today. Drop a comment below with your thoughts! 👇`,
      },
    };
  }

  getBestPostingTimes(platform?: string): {
    platform: string;
    bestTimes: Array<{ day: string; time: string; engagementScore: number }>;
    timezone: string;
    note: string;
  }[] {
    // AI-simulated best posting times based on industry research
    const data: Record<
      string,
      Array<{ day: string; time: string; engagementScore: number }>
    > = {
      instagram: [
        { day: 'Monday', time: '11:00', engagementScore: 87 },
        { day: 'Tuesday', time: '14:00', engagementScore: 91 },
        { day: 'Wednesday', time: '11:00', engagementScore: 95 },
        { day: 'Friday', time: '10:00', engagementScore: 89 },
        { day: 'Saturday', time: '09:00', engagementScore: 82 },
      ],
      facebook: [
        { day: 'Wednesday', time: '13:00', engagementScore: 93 },
        { day: 'Thursday', time: '13:00', engagementScore: 90 },
        { day: 'Friday', time: '11:00', engagementScore: 88 },
      ],
      twitter: [
        { day: 'Wednesday', time: '09:00', engagementScore: 92 },
        { day: 'Friday', time: '09:00', engagementScore: 88 },
        { day: 'Tuesday', time: '09:00', engagementScore: 85 },
      ],
      linkedin: [
        { day: 'Tuesday', time: '10:00', engagementScore: 94 },
        { day: 'Wednesday', time: '08:00', engagementScore: 91 },
        { day: 'Thursday', time: '10:00', engagementScore: 89 },
      ],
      tiktok: [
        { day: 'Tuesday', time: '19:00', engagementScore: 96 },
        { day: 'Thursday', time: '19:00', engagementScore: 94 },
        { day: 'Friday', time: '17:00', engagementScore: 92 },
      ],
    };

    const platforms = platform
      ? [platform.toLowerCase()]
      : Object.keys(data);

    return platforms
      .filter((p) => data[p])
      .map((p) => ({
        platform: p,
        bestTimes: data[p],
        timezone: 'UTC',
        note: 'Based on average engagement data. Adjust for your audience timezone.',
      }));
  }

  // ─── PRIVATE HELPERS ──────────────────────────────────────────────────────

  private validateStatusTransition(
    current: PostStatus,
    next: PostStatus,
  ): void {
    const allowed: Record<PostStatus, PostStatus[]> = {
      [PostStatus.DRAFT]: [
        PostStatus.PENDING_APPROVAL,
        PostStatus.APPROVED,
      ],
      [PostStatus.PENDING_APPROVAL]: [
        PostStatus.APPROVED,
        PostStatus.REJECTED,
        PostStatus.DRAFT,
      ],
      [PostStatus.APPROVED]: [
        PostStatus.SCHEDULED,
        PostStatus.PUBLISHED,
        PostStatus.DRAFT,
      ],
      [PostStatus.REJECTED]: [
        PostStatus.DRAFT,
        PostStatus.PENDING_APPROVAL,
      ],
      [PostStatus.SCHEDULED]: [PostStatus.PUBLISHED, PostStatus.DRAFT],
      [PostStatus.PUBLISHED]: [],
      [PostStatus.FAILED]: [PostStatus.DRAFT],
    };

    if (!allowed[current]?.includes(next)) {
      throw new BadRequestException(
        `Cannot transition from "${current}" to "${next}". ` +
          `Allowed: ${allowed[current]?.join(', ') || 'none (terminal state)'}`,
      );
    }
  }
}

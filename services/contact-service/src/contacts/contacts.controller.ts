import { Controller, Post, UseInterceptors, UploadedFile, Body, BadRequestException, Get, Query } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { diskStorage } from 'multer';
import { extname } from 'path';
import * as fs from 'fs';
import { PrismaService } from '../prisma/prisma.service';

// Ensure uploads directory exists
const UPLOADS_DIR = './uploads';
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR);
}

@Controller('contacts')
export class ContactsController {
  constructor(
    @InjectQueue('contacts-import') private readonly importQueue: Queue,
    private readonly prisma: PrismaService,
  ) {}

  @Post('import')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: UPLOADS_DIR,
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `${file.fieldname}-${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        if (file.mimetype !== 'text/csv' && !file.originalname.match(/\.csv$/)) {
          return cb(new BadRequestException('Only CSV files are allowed!'), false);
        }
        cb(null, true);
      },
    }),
  )
  async importContacts(
    @UploadedFile() file: any,
    @Body('mapping') mappingStr: string,
    @Body('tags') tagsStr: string,
  ) {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    const mappedColumns = mappingStr ? JSON.parse(mappingStr) : {};
    const globalTags = tagsStr ? JSON.parse(tagsStr) : [];

    // Enqueue the job for the BullMQ Worker
    const job = await this.importQueue.add('import-csv', {
      filePath: file.path,
      mappedColumns,
      globalTags,
    });

    return {
      message: 'Import started successfully',
      jobId: job.id,
    };
  }

  // Phase 4: Export Contacts
  @Get('export')
  async exportContacts(@Query('tags') tags?: string) {
    // RBAC check would happen via a UseGuards decorator here
    
    // Simulate fetching based on filters
    let whereClause = {};
    if (tags) {
      whereClause = {
        tags: { hasSome: tags.split(',') },
      };
    }

    const contacts = await this.prisma.contact.findMany({ where: whereClause });
    
    // Simulate Audit Logging
    console.log(`[AUDIT LOG] User ID XYZ exported ${contacts.length} contacts on ${new Date().toISOString()}`);

    // In a real app, we'd stream this as a CSV file to the response.
    // Returning JSON for demonstration purposes.
    return {
      message: 'Export generated',
      count: contacts.length,
      data: contacts,
    };
  }
}

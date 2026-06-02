import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import * as fs from 'fs';
import { parse } from 'csv-parse';
import { PrismaService } from '../prisma/prisma.service';
// In a full application, we would use a WebSocket Gateway here to emit progress

@Processor('contacts-import')
export class ContactImportProcessor extends WorkerHost {
  private readonly logger = new Logger(ContactImportProcessor.name);

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    const { filePath, globalTags, mappedColumns } = job.data;
    
    this.logger.log(`Starting CSV import from ${filePath}`);
    
    // Simulate WebSocket emission
    this.logger.debug(`[WebSocket] Emitting 'import.progress' -> 0%`);

    const records = [];
    const parser = fs.createReadStream(filePath).pipe(
      parse({
        columns: true,
        skip_empty_lines: true,
      })
    );

    for await (const record of parser) {
      records.push(record);
    }

    const totalRecords = records.length;
    let processedCount = 0;
    
    // Process in batches for performance
    const BATCH_SIZE = 100;
    
    for (let i = 0; i < totalRecords; i += BATCH_SIZE) {
      const batch = records.slice(i, i + BATCH_SIZE);
      
      const operations = batch.map((row) => {
        // Map CSV columns to DB fields using user mapping
        const email = row[mappedColumns['email']] || null;
        if (!email) return null; // Skip if no email, can't upsert

        const firstName = row[mappedColumns['firstName']] || '';
        const lastName = row[mappedColumns['lastName']] || '';
        const phone = row[mappedColumns['phone']] || '';

        return this.prisma.contact.upsert({
          where: { email },
          update: {
            // Upsert Logic: Don't overwrite with blanks if existing data is present
            ...(firstName && { firstName }),
            ...(lastName && { lastName }),
            ...(phone && { phone }),
            // Append global tags if any exist
            tags: { push: globalTags || [] },
            updatedAt: new Date(),
          },
          create: {
            email,
            firstName,
            lastName,
            phone,
            tags: globalTags || [],
            source: 'import',
          },
        });
      });

      // Wait for batch to finish
      await Promise.all(operations.filter(Boolean));
      
      processedCount += batch.length;
      const progress = Math.round((processedCount / totalRecords) * 100);
      
      await job.updateProgress(progress);
      this.logger.debug(`[WebSocket] Emitting 'import.progress' -> ${progress}%`);
    }

    this.logger.log(`Successfully imported ${processedCount} contacts.`);
    this.logger.debug(`[WebSocket] Emitting 'import.complete'`);
    
    // Cleanup temporary file
    fs.unlinkSync(filePath);

    return { processedCount };
  }
}

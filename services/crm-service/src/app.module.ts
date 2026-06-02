import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CrmController } from './crm/crm.controller';
import { CrmService } from './crm/crm.service';
import { SeedService } from './crm/seed.service';
import { Contact } from './entities/contact.entity';
import { Interaction } from './entities/interaction.entity';
import { Deal } from './entities/deal.entity';
import { PipelineStage } from './entities/pipeline-stage.entity';
import { Tag } from './entities/tag.entity';
import { Segment } from './entities/segment.entity';
import { CustomField } from './entities/custom-field.entity';
import { Settings } from './entities/settings.entity';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 5432,
      username: process.env.DB_USER || 'crm_user',
      password: process.env.DB_PASSWORD || 'crm_password',
      database: process.env.DB_NAME || 'crm_db',
      autoLoadEntities: true,
      synchronize: true,
    }),
    TypeOrmModule.forFeature([
      Contact, Interaction, Deal, PipelineStage, Tag, Segment, CustomField, Settings
    ]),
  ],
  controllers: [CrmController],
  providers: [CrmService, SeedService],
})
export class AppModule {}

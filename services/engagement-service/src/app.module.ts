import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EngagementController } from './engagement/engagement.controller';
import { EngagementService } from './engagement/engagement.service';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'postgres',
      port: parseInt(process.env.DB_PORT) || 5432,
      username: process.env.DB_USER || 'crm_user',
      password: process.env.DB_PASSWORD || 'crm_password',
      database: process.env.DB_NAME || 'crm_db',
      autoLoadEntities: true,
      synchronize: true,
    }),
  ],
  controllers: [EngagementController],
  providers: [EngagementService],
})
export class AppModule {}

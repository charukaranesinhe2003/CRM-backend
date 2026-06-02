import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Plan } from './billing/plan.entity';
import { Subscription } from './billing/subscription.entity';
import { BillingController } from './billing/billing.controller';
import { BillingService } from './billing/billing.service';
import { JwtStrategy } from './auth/jwt.strategy';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'postgres',
      port: parseInt(process.env.DB_PORT) || 5432,
      username: process.env.DB_USER || 'crm_user',
      password: process.env.DB_PASSWORD || 'crm_password',
      database: process.env.DB_NAME || 'crm_db',
      entities: [Plan, Subscription],
      synchronize: true,
    }),
    TypeOrmModule.forFeature([Plan, Subscription]),
    PassportModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'secret',
      signOptions: { expiresIn: '24h' },
    }),
  ],
  controllers: [BillingController],
  providers: [BillingService, JwtStrategy],
})
export class AppModule {}

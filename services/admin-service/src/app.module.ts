import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';

import { Admin } from './admin/admin.entity';
import { AdminController } from './admin/admin.controller';
import { AdminService } from './admin/admin.service';

import { SettingsController } from './controllers/settings.controller';
import { IntegrationController } from './controllers/integration.controller';
import { SystemConfigController } from './controllers/system-config.controller';
import { SubscriptionPlanController } from './controllers/subscription-plan.controller';

import { CompanySettingsService } from './services/company-settings.service';
import { NotificationSettingsService } from './services/notification-settings.service';
import { IntegrationService } from './services/integration.service';
import { SystemConfigService } from './services/system-config.service';
import { SubscriptionPlanService } from './services/subscription-plan.service';

import { CompanySettings } from './entities/company-settings.entity';
import { NotificationSettings } from './entities/notification-settings.entity';
import { Integration } from './entities/integration.entity';
import { SystemConfig } from './entities/system-config.entity';
import { SubscriptionPlan } from './entities/subscription-plan.entity';
import { User } from './entities/user.entity';
import { ApiKey } from './entities/api-key.entity';
import { AuditLog } from './entities/audit-log.entity';
import { Role } from './entities/role.entity';
import { Permission } from './entities/permission.entity';
import { AuthModule } from './auth/auth.module';
import { EncryptionService } from './security/encryption.service';
import { AuditInterceptor } from './interceptors/audit.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';

@Module({
  imports: [
    AuthModule,
    // Database connection
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'postgres',
      port: parseInt(process.env.DB_PORT) || 5432,
      username: process.env.DB_USER || 'crm_user',
      password: process.env.DB_PASSWORD || 'crm_password',
      database: process.env.DB_NAME || 'crm_db',
      entities: [
        Admin,
        CompanySettings,
        NotificationSettings,
        Integration,
        SystemConfig,
        SubscriptionPlan,
        User,
        ApiKey,
        AuditLog,
        Role,
        Permission,
      ],
      synchronize: true,
    }),

    // Register entities for dependency injection
    TypeOrmModule.forFeature([
      Admin,
      CompanySettings,
      NotificationSettings,
      Integration,
      SystemConfig,
      SubscriptionPlan,
      ApiKey,
      AuditLog,
      Role,
      Permission,
    ]),

    // JWT Module (correct place)
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'secret',
      signOptions: { expiresIn: process.env.JWT_EXPIRATION || '24h' },
    }),
  ],

  controllers: [
    AdminController,
    SettingsController,
    IntegrationController,
    SystemConfigController,
    SubscriptionPlanController,
  ],

  providers: [
    AdminService,
    CompanySettingsService,
    NotificationSettingsService,
    IntegrationService,
    SystemConfigService,
    SubscriptionPlanService,
    EncryptionService,
    {
      provide: APP_INTERCEPTOR,
      useClass: AuditInterceptor,
    },
  ],
})
export class AppModule {}
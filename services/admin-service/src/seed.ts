import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { CompanySettingsService } from './services/company-settings.service';
import { NotificationSettingsService } from './services/notification-settings.service';
import { IntegrationService } from './services/integration.service';
import { SystemConfigService } from './services/system-config.service';
import { SubscriptionPlanService } from './services/subscription-plan.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule);

  const companySettingsService = app.get(CompanySettingsService);
  const notificationSettingsService = app.get(NotificationSettingsService);
  const integrationService = app.get(IntegrationService);
  const systemConfigService = app.get(SystemConfigService);
  const subscriptionPlanService = app.get(SubscriptionPlanService);

  console.log('🌱 Seeding database...');

  // Initialize company settings
  console.log('Creating company settings...');
  await companySettingsService.getSettings();

  // Create superadmin user
  console.log('Creating superadmin user...');
  const userRepository = app.get<Repository<User>>(getRepositoryToken(User));
  const existingAdmin = await userRepository.findOne({ where: { email: 'superadmin@crm.com' } });
  
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash('SuperAdmin@123', 10);
    const adminUser = userRepository.create({
      email: 'superadmin@crm.com',
      name: 'Super Admin',
      passwordHash,
      role: 'superadmin',
    });
    await userRepository.save(adminUser);
    console.log('✅ Superadmin user created: superadmin@crm.com');
  } else {
    console.log('✅ Superadmin user already exists.');
  }

  // Initialize notification settings
  console.log('Creating notification settings...');
  await notificationSettingsService.getSettings();

  // Initialize integrations (now includes all 17 integrations)
  console.log('Creating integrations...');
  await integrationService.getAllIntegrations();

  // Initialize system configuration
  console.log('Creating system configuration...');
  await systemConfigService.getConfig();

  // Initialize subscription plans
  console.log('Creating subscription plans...');
  await subscriptionPlanService.getAllPlans();

  console.log('✅ Seeding completed successfully!');
  console.log('📊 Summary:');
  console.log('   - Company settings initialized');
  console.log('   - Notification settings initialized');
  console.log('   - 17 integrations created');
  console.log('   - System configuration initialized');
  console.log('   - 4 subscription plans created (Free, Starter, Professional, Enterprise)');

  await app.close();
}

seed().catch((error) => {
  console.error('❌ Seeding failed:', error);
  process.exit(1);
});

import { Module } from '@nestjs/common';
import { SocialAuthService } from './social-auth.service';
import { SocialAuthController } from './social-auth.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  providers: [SocialAuthService],
  controllers: [SocialAuthController],
  exports: [SocialAuthService],
})
export class SocialAuthModule {}

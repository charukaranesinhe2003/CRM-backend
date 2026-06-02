import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import axios from 'axios';

interface FacebookTokenResponse {
  access_token: string;
  token_type: string;
  expires_in?: number;
}

interface FacebookPageData {
  id: string;
  name: string;
  access_token: string;
}

@Injectable()
export class SocialAuthService {
  private readonly logger = new Logger(SocialAuthService.name);

  constructor(private readonly prisma: PrismaService) {}

  getFacebookAuthUrl() {
    const appId = process.env.META_APP_ID || '';
    const redirect = encodeURIComponent(
      process.env.META_OAUTH_CALLBACK || 'http://localhost:3010/auth/facebook/callback',
    );
    const scope = 'pages_messaging,pages_manage_metadata,pages_read_engagement,pages_manage_engagement';
    return `https://www.facebook.com/v18.0/dialog/oauth?client_id=${appId}&redirect_uri=${redirect}&scope=${scope}`;
  }

  async handleFacebookCallback(code?: string, userId?: string) {
    if (!code) {
      throw new BadRequestException('Missing authorization code');
    }

    try {
      // Step 1: Exchange code for user access token
      const tokenUrl = `https://graph.facebook.com/v18.0/oauth/access_token`;
      const tokenParams = {
        client_id: process.env.META_APP_ID,
        redirect_uri: process.env.META_OAUTH_CALLBACK,
        client_secret: process.env.META_APP_SECRET,
        code,
      };

      this.logger.log('Exchanging code for access token');
      const tokenResponse = await axios.get<FacebookTokenResponse>(tokenUrl, { params: tokenParams });
      const userAccessToken = tokenResponse.data.access_token;

      // Step 2: Get user's Facebook pages
      this.logger.log('Fetching user pages');
      const pagesUrl = `https://graph.facebook.com/v18.0/me/accounts`;
      const pagesResponse = await axios.get(pagesUrl, {
        params: { access_token: userAccessToken },
      });

      const pages: FacebookPageData[] = pagesResponse.data.data || [];

      if (pages.length === 0) {
        throw new BadRequestException('No Facebook pages found for this account');
      }

      // Step 3: Store each page as a social account
      // For demo purposes, we'll create a default user if userId is not provided
      let user;
      if (userId) {
        user = await this.prisma.user.findUnique({ where: { id: userId } });
      }

      if (!user) {
        // Create a demo user (in production, this should come from your auth system)
        user = await this.prisma.user.upsert({
          where: { email: 'demo@example.com' },
          update: {},
          create: {
            email: 'demo@example.com',
            name: 'Demo User',
            role: 'user',
          },
        });
      }

      // Store all pages
      const savedAccounts = [];
      for (const page of pages) {
        const account = await this.prisma.socialAccount.upsert({
          where: {
            platform_platformId: {
              platform: 'facebook',
              platformId: page.id,
            },
          },
          update: {
            accessToken: page.access_token,
            platformName: page.name,
            isActive: true,
            updatedAt: new Date(),
          },
          create: {
            userId: user.id,
            platform: 'facebook',
            platformId: page.id,
            platformName: page.name,
            accessToken: page.access_token,
            isActive: true,
          },
        });
        savedAccounts.push(account);
      }

      this.logger.log(`Successfully connected ${savedAccounts.length} Facebook page(s)`);

      return {
        success: true,
        message: `Successfully connected ${savedAccounts.length} Facebook page(s)`,
        accounts: savedAccounts.map((acc) => ({
          id: acc.id,
          platform: acc.platform,
          name: acc.platformName,
        })),
      };
    } catch (error) {
      this.logger.error('Facebook OAuth error:', error);
      throw new BadRequestException(
        `Failed to connect Facebook account: ${error.response?.data?.error?.message || error.message}`,
      );
    }
  }

  async getConnectedAccounts(userId: string) {
    return this.prisma.socialAccount.findMany({
      where: { userId, isActive: true },
      select: {
        id: true,
        platform: true,
        platformId: true,
        platformName: true,
        isActive: true,
        aiAutoReplyEnabled: true,
        aiAutoReplyPrompt: true,
        createdAt: true,
      },
    });
  }

  async disconnectAccount(accountId: string, userId: string) {
    const account = await this.prisma.socialAccount.findFirst({
      where: { id: accountId, userId },
    });

    if (!account) {
      throw new BadRequestException('Account not found');
    }

    await this.prisma.socialAccount.update({
      where: { id: accountId },
      data: { isActive: false },
    });

    return { success: true, message: 'Account disconnected' };
  }

  async updateAiSettings(accountId: string, userId: string, data: { aiAutoReplyEnabled: boolean; aiAutoReplyPrompt?: string }) {
    const account = await this.prisma.socialAccount.findFirst({
      where: { id: accountId, userId },
    });

    if (!account) {
      throw new BadRequestException('Account not found');
    }

    const updated = await this.prisma.socialAccount.update({
      where: { id: accountId },
      data: {
        aiAutoReplyEnabled: data.aiAutoReplyEnabled,
        aiAutoReplyPrompt: data.aiAutoReplyPrompt,
      },
    });

    return { success: true, aiAutoReplyEnabled: updated.aiAutoReplyEnabled, aiAutoReplyPrompt: updated.aiAutoReplyPrompt };
  }
}

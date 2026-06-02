import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { SocialMediaService } from './social-media.service';

@Controller('social-media')
export class SocialMediaController {
  constructor(private socialMediaService: SocialMediaService) {}

  @Get('accounts')
  getAccounts() {
    return this.socialMediaService.getSocialMediaAccounts();
  }

  @Post('publish')
  publish(@Body() payload: any) {
    return this.socialMediaService.publishPost(payload);
  }

  @Get('engagement')
  getEngagement(
    @Query('platform') platform: string,
    @Query('accountId') accountId: string,
  ) {
    return this.socialMediaService.getEngagement(platform, accountId);
  }
}

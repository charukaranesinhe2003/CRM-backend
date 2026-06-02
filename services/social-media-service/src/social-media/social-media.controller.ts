import { Controller, Get } from '@nestjs/common';
import { SocialMediaService } from './social-media.service';

@Controller('social-media')
export class SocialMediaController {
  constructor(private socialMediaService: SocialMediaService) {}

  @Get('accounts')
  getAccounts() {
    return this.socialMediaService.getSocialMediaAccounts();
  }
}

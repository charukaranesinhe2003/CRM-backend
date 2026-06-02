import { Injectable } from '@nestjs/common';

@Injectable()
export class SocialMediaService {
  getSocialMediaAccounts() {
    return { message: 'Social Media Service is running' };
  }
}

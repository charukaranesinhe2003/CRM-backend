import { Controller, Get, Req, Res, Query, Patch, Body, Param } from '@nestjs/common';
import { SocialAuthService } from './social-auth.service';
import { Request, Response } from 'express';

@Controller('auth')
export class SocialAuthController {
  constructor(private readonly authService: SocialAuthService) {}

  @Get('facebook')
  async redirectToProvider(@Res() res: Response) {
    // Build the Facebook OAuth URL and redirect the user
    const url = this.authService.getFacebookAuthUrl();
    return res.redirect(url);
  }

  @Get('facebook/callback')
  async handleCallback(@Req() req: Request, @Res() res: Response) {
    const { code } = req.query as { code?: string };
    
    try {
      const result = await this.authService.handleFacebookCallback(code);
      
      // Redirect to frontend with success message
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3011';
      return res.redirect(`${frontendUrl}?auth=success&accounts=${result.accounts.length}`);
    } catch (error) {
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3011';
      return res.redirect(`${frontendUrl}?auth=error&message=${encodeURIComponent(error.message)}`);
    }
  }

  @Get('accounts')
  async getAccounts(@Query('userId') userId: string) {
    // In production, get userId from JWT token
    const accounts = await this.authService.getConnectedAccounts(userId || 'demo-user-id');
    return { accounts };
  }

  @Get('disconnect/:accountId')
  async disconnect(@Query('userId') userId: string, @Query('accountId') accountId: string) {
    return this.authService.disconnectAccount(accountId, userId || 'demo-user-id');
  }

  @Patch(':accountId/ai-settings')
  async updateAiSettings(
    @Param('accountId') accountId: string,
    @Query('userId') userId: string,
    @Body() body: { aiAutoReplyEnabled: boolean; aiAutoReplyPrompt?: string },
  ) {
    return this.authService.updateAiSettings(accountId, userId || 'demo-user-id', body);
  }
}

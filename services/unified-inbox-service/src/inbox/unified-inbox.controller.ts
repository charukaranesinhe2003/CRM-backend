import { Body, Controller, Get, Param, Patch, Post, Query, Put } from '@nestjs/common';
import { CreateMessageDto } from './dto/create-message.dto';
import { UnifiedInboxService } from './unified-inbox.service';

@Controller('inbox')
export class UnifiedInboxController {
  constructor(private readonly unifiedInboxService: UnifiedInboxService) {}

  @Get('conversations')
  async getConversations(
    @Query('userId') userId?: string,
    @Query('status') status?: string,
    @Query('platform') platform?: string,
  ) {
    return this.unifiedInboxService.getConversations(userId, { status, platform });
  }

  @Get('conversations/:id')
  async getConversation(@Param('id') id: string) {
    return this.unifiedInboxService.getConversationById(id);
  }

  @Post('conversations/:id/messages')
  async sendMessage(
    @Param('id') conversationId: string,
    @Body() body: { content: string; userId?: string },
  ) {
    return this.unifiedInboxService.sendMessage(conversationId, body.content, body.userId);
  }

  @Patch('conversations/:id/read')
  async markAsRead(@Param('id') conversationId: string) {
    return this.unifiedInboxService.markAsRead(conversationId);
  }

  @Put('conversations/:id/status')
  async updateStatus(@Param('id') conversationId: string, @Body() body: { status: string }) {
    return this.unifiedInboxService.updateConversationStatus(conversationId, body.status);
  }

  @Get('stats')
  async getStats(@Query('userId') userId?: string) {
    return this.unifiedInboxService.getStats(userId);
  }
}

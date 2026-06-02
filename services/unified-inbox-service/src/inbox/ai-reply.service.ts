import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import OpenAI from 'openai';
import { InboxGateway } from './inbox.gateway';

@Injectable()
export class AiReplyService {
  private readonly logger = new Logger(AiReplyService.name);
  private openai: OpenAI | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: InboxGateway,
  ) {
    if (process.env.OPENAI_API_KEY) {
      this.openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    } else {
      this.logger.warn('OPENAI_API_KEY is not set. AI Auto-Reply will use a mock fallback.');
    }
  }

  /**
   * Generates and sends an AI reply based on the conversation history.
   * Assumes aiAutoReplyEnabled is already checked by the caller.
   */
  async generateAndSendReply(
    conversationId: string,
    socialAccount: any,
    incomingMessageContent: string,
  ): Promise<void> {
    try {
      this.logger.log(`Generating AI reply for conversation ${conversationId}`);

      // Fetch the last 5 messages for context
      const recentMessages = await this.prisma.message.findMany({
        where: { conversationId },
        orderBy: { sentAt: 'desc' },
        take: 5,
      });

      // Reverse so chronological order is oldest -> newest
      const conversationContext = recentMessages.reverse().map((msg) => {
        const role = msg.senderType === 'customer' ? 'user' : 'assistant';
        return { role, content: msg.content };
      });

      let replyContent = '';

      if (this.openai) {
        // Build the system prompt
        const systemPrompt =
          socialAccount.aiAutoReplyPrompt ||
          'You are a helpful customer support agent for our company. Keep your answers brief, polite, and under 2 sentences.';

        const messages: any[] = [
          { role: 'system', content: systemPrompt },
          ...conversationContext,
        ];

        const response = await this.openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages,
          temperature: 0.7,
        });

        replyContent = response.choices[0]?.message?.content || '';
      } else {
        // Fallback Mock Response
        replyContent = `[AI Mock Reply]: Thank you for reaching out! Based on your message "${incomingMessageContent}", I'm here to help. Our team will review this shortly.`;
      }

      if (!replyContent) {
        this.logger.error('Failed to generate AI reply content.');
        return;
      }

      // Save the generated reply as a new message
      const aiMessage = await this.prisma.message.create({
        data: {
          conversationId,
          senderId: socialAccount.platformId,
          senderType: 'agent', // Acting as the page/agent
          content: replyContent,
          contentType: 'text',
          isRead: true, // We sent it, so it's "read" by us
          sentAt: new Date(),
          metadata: { isAiGenerated: true },
        },
        include: {
          sentBy: {
            select: { id: true, name: true, email: true },
          },
        },
      });

      // Update conversation lastMessageAt
      await this.prisma.conversation.update({
        where: { id: conversationId },
        data: { lastMessageAt: new Date() },
      });

      // Send message via Facebook API (using existing Logic from UnifiedInboxService)
      // Note: We could decouple this into a shared FacebookService, but we'll inline the axios call here for brevity
      await this.sendFacebookMessage(
        aiMessage.conversationId, // We actually need the customer's ID (PSID)
        replyContent,
        socialAccount.accessToken,
      );

      // Emit to WebSocket clients
      this.gateway.emitMessageSent({
        id: aiMessage.id,
        conversationId,
        content: replyContent,
        senderType: 'agent',
        sentAt: aiMessage.sentAt.toISOString(),
        sentBy: aiMessage.sentBy,
        isAiGenerated: true,
      });

      this.logger.log(`AI reply sent for conversation ${conversationId}`);
    } catch (error) {
      this.logger.error(`Error generating AI reply for conversation ${conversationId}`, error);
    }
  }

  private async sendFacebookMessage(
    conversationId: string,
    message: string,
    pageAccessToken: string,
  ) {
    try {
      // Look up the customer's PSID from the conversation
      const conversation = await this.prisma.conversation.findUnique({
        where: { id: conversationId },
        select: { customerId: true },
      });

      if (!conversation) return;

      const axios = require('axios');
      await axios.post(
        'https://graph.facebook.com/v18.0/me/messages',
        {
          recipient: { id: conversation.customerId },
          message: { text: message },
        },
        {
          params: { access_token: pageAccessToken },
        },
      );
    } catch (error) {
      this.logger.error('Failed to send AI Facebook message', error);
      // We don't throw so it doesn't crash the service, just log it.
    }
  }
}

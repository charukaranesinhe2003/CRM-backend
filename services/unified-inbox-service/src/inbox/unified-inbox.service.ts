import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { InboxGateway } from './inbox.gateway';

@Injectable()
export class UnifiedInboxService {
  private readonly logger = new Logger(UnifiedInboxService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: InboxGateway,
  ) {}

  async getConversations(userId?: string, filters?: { status?: string; platform?: string }) {
    const where: any = {};

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.platform) {
      where.platform = filters.platform;
    }

    if (userId) {
      where.assignedToId = userId;
    }

    const conversations = await this.prisma.conversation.findMany({
      where,
      include: {
        socialAccount: {
          select: {
            platform: true,
            platformName: true,
          },
        },
        messages: {
          orderBy: { sentAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { lastMessageAt: 'desc' },
    });

    return conversations.map((conv) => ({
      id: conv.id,
      customerId: conv.customerId,
      customerName: conv.customerName,
      customerAvatar: conv.customerAvatar,
      platform: conv.platform,
      pageName: conv.socialAccount.platformName,
      status: conv.status,
      unreadCount: conv.unreadCount,
      lastMessage: conv.messages[0]
        ? {
            content: conv.messages[0].content,
            sentAt: conv.messages[0].sentAt,
          }
        : null,
      lastMessageAt: conv.lastMessageAt,
      createdAt: conv.createdAt,
    }));
  }

  async getConversationById(conversationId: string) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        socialAccount: {
          select: {
            platform: true,
            platformName: true,
            platformId: true,
          },
        },
        messages: {
          orderBy: { sentAt: 'asc' },
          include: {
            sentBy: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    return {
      id: conversation.id,
      customerId: conversation.customerId,
      customerName: conversation.customerName,
      customerAvatar: conversation.customerAvatar,
      platform: conversation.platform,
      pageName: conversation.socialAccount.platformName,
      status: conversation.status,
      unreadCount: conversation.unreadCount,
      messages: conversation.messages.map((msg) => ({
        id: msg.id,
        content: msg.content,
        contentType: msg.contentType,
        senderType: msg.senderType,
        sentAt: msg.sentAt,
        isRead: msg.isRead,
        sentBy: msg.sentBy,
      })),
      createdAt: conversation.createdAt,
    };
  }

  async sendMessage(conversationId: string, content: string, userId?: string) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        socialAccount: true,
      },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    // Create the message in database
    const message = await this.prisma.message.create({
      data: {
        conversationId,
        senderId: conversation.socialAccount.platformId,
        senderType: 'agent',
        content,
        contentType: 'text',
        isRead: true,
        sentAt: new Date(),
        sentById: userId,
      },
      include: {
        sentBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    // Update conversation
    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: {
        lastMessageAt: new Date(),
      },
    });

    // Send message via Facebook API
    await this.sendFacebookMessage(
      conversation.customerId,
      content,
      conversation.socialAccount.accessToken,
    );

    // Emit to WebSocket clients
    this.gateway.emitMessageSent({
      id: message.id,
      conversationId,
      content,
      senderType: 'agent',
      sentAt: message.sentAt.toISOString(),
      sentBy: message.sentBy,
    });

    return message;
  }

  async markAsRead(conversationId: string) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    // Mark all unread messages as read
    await this.prisma.message.updateMany({
      where: {
        conversationId,
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    // Reset unread count
    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: {
        unreadCount: 0,
      },
    });

    return { success: true };
  }

  async updateConversationStatus(conversationId: string, status: string) {
    const conversation = await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { status },
    });

    return conversation;
  }

  private async sendFacebookMessage(recipientId: string, message: string, pageAccessToken: string) {
    try {
      const axios = require('axios');
      const response = await axios.post(
        'https://graph.facebook.com/v18.0/me/messages',
        {
          recipient: { id: recipientId },
          message: { text: message },
        },
        {
          params: { access_token: pageAccessToken },
        },
      );

      this.logger.log(`Message sent to ${recipientId}: ${response.data.message_id}`);
      return response.data;
    } catch (error) {
      this.logger.error('Failed to send Facebook message', error);
      throw error;
    }
  }

  async getStats(userId?: string) {
    const where: any = userId ? { assignedToId: userId } : {};

    const [total, open, unread] = await Promise.all([
      this.prisma.conversation.count({ where }),
      this.prisma.conversation.count({ where: { ...where, status: 'open' } }),
      this.prisma.conversation.count({ where: { ...where, unreadCount: { gt: 0 } } }),
    ]);

    return {
      total,
      open,
      unread,
      closed: total - open,
    };
  }
}

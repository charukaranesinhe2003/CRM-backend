import { Logger } from '@nestjs/common';
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3011',
    credentials: true,
  },
})
export class InboxGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(InboxGateway.name);
  private connectedClients = new Map<string, Socket>();

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
    this.connectedClients.set(client.id, client);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
    this.connectedClients.delete(client.id);
  }

  @SubscribeMessage('join_conversation')
  handleJoinConversation(client: Socket, conversationId: string) {
    client.join(`conversation:${conversationId}`);
    this.logger.log(`Client ${client.id} joined conversation ${conversationId}`);
  }

  @SubscribeMessage('leave_conversation')
  handleLeaveConversation(client: Socket, conversationId: string) {
    client.leave(`conversation:${conversationId}`);
    this.logger.log(`Client ${client.id} left conversation ${conversationId}`);
  }

  emitNewMessage(payload: any) {
    this.logger.log(`Emitting new_message: ${JSON.stringify(payload)}`);
    if (this.server) {
      // Emit to all clients
      this.server.emit('new_message', payload);
      
      // Also emit to specific conversation room if conversationId exists
      if (payload.conversationId) {
        this.server.to(`conversation:${payload.conversationId}`).emit('message_received', payload);
      }
    }
  }

  emitMessageSent(payload: any) {
    this.logger.log(`Emitting message_sent: ${JSON.stringify(payload)}`);
    if (this.server && payload.conversationId) {
      this.server.to(`conversation:${payload.conversationId}`).emit('message_sent', payload);
      this.server.emit('conversation_updated', { conversationId: payload.conversationId });
    }
  }

  emitConversationUpdate(conversationId: string, data: any) {
    if (this.server) {
      this.server.emit('conversation_updated', { conversationId, ...data });
    }
  }

  emitTypingIndicator(conversationId: string, isTyping: boolean) {
    if (this.server) {
      this.server.to(`conversation:${conversationId}`).emit('typing_indicator', {
        conversationId,
        isTyping,
      });
    }
  }
}

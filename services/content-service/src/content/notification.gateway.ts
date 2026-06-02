import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { PostEntity } from './entities/post.entity';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class NotificationGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(NotificationGateway.name);

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  notifyPostPublished(post: PostEntity) {
    this.server.emit('post_published', {
      postId: post.id,
      title: post.title,
      platforms: post.platforms,
      publishedAt: post.publishedAt,
    });
  }

  notifyPostFailed(post: PostEntity, reason: string) {
    this.server.emit('post_failed', {
      postId: post.id,
      title: post.title,
      platforms: post.platforms,
      reason,
    });
  }

  notifyPostStatusChange(post: PostEntity) {
    this.server.emit('post_status_changed', {
      postId: post.id,
      title: post.title,
      status: post.status,
      updatedAt: new Date(),
    });
  }
}

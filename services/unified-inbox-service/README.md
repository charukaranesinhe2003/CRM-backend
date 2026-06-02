# Unified Inbox Service - Complete Setup Guide

## Overview

The Unified Inbox Service is a NestJS microservice that provides a centralized inbox for managing conversations from multiple social media platforms (Facebook, Instagram, Twitter/X, LinkedIn). It features:

- **OAuth Integration**: Connect Facebook pages and other social accounts
- **Webhook Processing**: Receive and process incoming messages in real-time
- **WebSocket Support**: Push real-time updates to connected clients
- **Database Persistence**: Store conversations, messages, and social accounts using Prisma + PostgreSQL
- **RESTful API**: Full CRUD operations for conversations and messages

## Architecture

```
src/
├── prisma/
│   ├── prisma.module.ts
│   ├── prisma.service.ts
│   └── schema.prisma              # Database schema
├── common/
│   ├── guards/
│   │   └── roles.guard.ts         # RBAC guard (future use)
│   └── interfaces/
│       └── meta-webhook.interface.ts
├── social-auth/
│   ├── social-auth.module.ts
│   ├── social-auth.controller.ts  # OAuth flow endpoints
│   └── social-auth.service.ts     # Token exchange & account management
├── webhooks/
│   ├── webhooks.module.ts
│   ├── webhooks.controller.ts     # Webhook verification & event handling
│   └── webhooks.service.ts        # Message processing & persistence
└── inbox/
    ├── inbox.module.ts
    ├── inbox.gateway.ts           # WebSocket gateway
    ├── unified-inbox.controller.ts # REST API endpoints
    └── unified-inbox.service.ts   # Business logic
```

## Setup Instructions

### Step 1: Install Dependencies

```bash
cd CRM_backend/services/unified-inbox-service
npm install
```

### Step 2: Configure Environment Variables

Create a `.env` file based on `.env.example`:

```env
DATABASE_URL="postgresql://crm_user:crm_password@localhost:5432/crm_db?schema=unified_inbox"
SERVICE_PORT=3010
NODE_ENV=development

# Get these from Meta Developer Portal
META_APP_ID=your_facebook_app_id
META_APP_SECRET=your_facebook_app_secret
META_OAUTH_CALLBACK=http://localhost:3010/auth/facebook/callback
META_VERIFY_TOKEN=your_custom_verify_token

FRONTEND_URL=http://localhost:3011
JWT_SECRET=your_jwt_secret
```

### Step 3: Set Up Meta Developer App

1. Go to [Meta for Developers](https://developers.facebook.com/)
2. Create a new app or use an existing one
3. Add the **Messenger** product
4. In **Messenger Settings**:
   - Add a callback URL: `http://your-domain/webhooks/facebook`
   - Set verify token: Same as `META_VERIFY_TOKEN` in your `.env`
   - Subscribe to `messages` webhook field
5. Get your **App ID** and **App Secret** from Settings > Basic

### Step 4: Database Setup

Generate Prisma client and run migrations:

```bash
npm run prisma:generate
npm run prisma:migrate
```

This will create the following tables:
- `users` - CRM users who manage conversations
- `social_accounts` - Connected Facebook/Instagram/X/LinkedIn accounts
- `conversations` - Customer conversation threads
- `messages` - Individual messages in conversations
- `webhook_events` - Audit log for webhook events

### Step 5: Start the Service

**Development mode:**
```bash
npm run dev
```

**Production mode:**
```bash
npm run build
npm start
```

**Using Docker:**
```bash
cd CRM_backend
docker-compose up unified-inbox-service
```

### Step 6: Expose Webhook Endpoint (Development)

For local development, use ngrok to expose your webhook:

```bash
ngrok http 3010
```

Copy the HTTPS URL (e.g., `https://abc123.ngrok.io`) and update your Meta webhook callback URL to:
```
https://abc123.ngrok.io/webhooks/facebook
```

## API Endpoints

### Authentication & OAuth

#### `GET /auth/facebook`
Redirects user to Facebook OAuth consent screen.

#### `GET /auth/facebook/callback`
Handles OAuth callback, exchanges code for tokens, and saves connected pages.

**Query Parameters:**
- `code` - Authorization code from Facebook

**Response:** Redirects to frontend with success/error status

#### `GET /auth/accounts`
Get all connected social accounts for a user.

**Query Parameters:**
- `userId` - User ID (optional, defaults to demo user)

**Response:**
```json
{
  "accounts": [
    {
      "id": "uuid",
      "platform": "facebook",
      "name": "My Page Name"
    }
  ]
}
```

### Webhooks

#### `GET /webhooks/facebook`
Webhook verification endpoint (called by Meta).

**Query Parameters:**
- `hub.mode` - Should be "subscribe"
- `hub.challenge` - Challenge string to echo back
- `hub.verify_token` - Must match `META_VERIFY_TOKEN`

#### `POST /webhooks/facebook`
Receives webhook events from Meta.

**Body:** Meta webhook payload (automatically sent by Facebook)

### Inbox Management

#### `GET /inbox/conversations`
Get all conversations.

**Query Parameters:**
- `userId` - Filter by assigned user
- `status` - Filter by status (open, closed, archived)
- `platform` - Filter by platform (facebook, instagram, etc.)

**Response:**
```json
[
  {
    "id": "uuid",
    "customerId": "facebook_user_id",
    "customerName": "John Doe",
    "customerAvatar": "https://...",
    "platform": "facebook",
    "pageName": "My Business Page",
    "status": "open",
    "unreadCount": 3,
    "lastMessage": {
      "content": "Hello!",
      "sentAt": "2024-01-01T12:00:00Z"
    },
    "lastMessageAt": "2024-01-01T12:00:00Z"
  }
]
```

#### `GET /inbox/conversations/:id`
Get a specific conversation with all messages.

**Response:**
```json
{
  "id": "uuid",
  "customerId": "facebook_user_id",
  "customerName": "John Doe",
  "customerAvatar": "https://...",
  "platform": "facebook",
  "pageName": "My Business Page",
  "status": "open",
  "unreadCount": 0,
  "messages": [
    {
      "id": "uuid",
      "content": "Hello!",
      "contentType": "text",
      "senderType": "customer",
      "sentAt": "2024-01-01T12:00:00Z",
      "isRead": true
    }
  ]
}
```

#### `POST /inbox/conversations/:id/messages`
Send a message in a conversation.

**Body:**
```json
{
  "content": "Thank you for reaching out!",
  "userId": "uuid"
}
```

**Response:** Created message object

#### `PATCH /inbox/conversations/:id/read`
Mark all messages in a conversation as read.

**Response:**
```json
{
  "success": true
}
```

#### `PUT /inbox/conversations/:id/status`
Update conversation status.

**Body:**
```json
{
  "status": "closed"
}
```

#### `GET /inbox/stats`
Get inbox statistics.

**Query Parameters:**
- `userId` - Filter by user

**Response:**
```json
{
  "total": 150,
  "open": 45,
  "unread": 12,
  "closed": 105
}
```

## WebSocket Events

Connect to WebSocket at `ws://localhost:3010`

### Client → Server Events

#### `join_conversation`
Join a conversation room to receive real-time updates.

```javascript
socket.emit('join_conversation', conversationId);
```

#### `leave_conversation`
Leave a conversation room.

```javascript
socket.emit('leave_conversation', conversationId);
```

### Server → Client Events

#### `new_message`
Emitted when a new message is received from a customer.

```javascript
socket.on('new_message', (data) => {
  console.log('New message:', data);
  // data: { id, conversationId, customerId, customerName, content, platform, sentAt }
});
```

#### `message_sent`
Emitted when an agent sends a message.

```javascript
socket.on('message_sent', (data) => {
  console.log('Message sent:', data);
  // data: { id, conversationId, content, senderType, sentAt, sentBy }
});
```

#### `conversation_updated`
Emitted when a conversation is updated.

```javascript
socket.on('conversation_updated', (data) => {
  console.log('Conversation updated:', data);
});
```

## Testing the Integration

### 1. Test OAuth Flow

```bash
# Open in browser
http://localhost:3010/auth/facebook
```

This will redirect you to Facebook, where you can authorize the app and select pages to connect.

### 2. Test Webhook Verification

```bash
curl "http://localhost:3010/webhooks/facebook?hub.mode=subscribe&hub.challenge=test123&hub.verify_token=your_verify_token"
```

Should return: `test123`

### 3. Test Sending a Message

Send a message to your Facebook page from a test user. The webhook should:
1. Receive the message
2. Create/update conversation in database
3. Emit WebSocket event to connected clients

### 4. Test REST API

```bash
# Get all conversations
curl http://localhost:3010/inbox/conversations

# Get specific conversation
curl http://localhost:3010/inbox/conversations/{id}

# Send a message
curl -X POST http://localhost:3010/inbox/conversations/{id}/messages \
  -H "Content-Type: application/json" \
  -d '{"content": "Hello from API!", "userId": "user-id"}'
```

## Database Schema

### Key Models

**User**: CRM users who manage conversations
- Stores user info and role (user, manager, admin)

**SocialAccount**: Connected social media accounts
- Stores platform credentials and access tokens
- Linked to a User

**Conversation**: Customer conversation threads
- Represents a chat with a customer
- Linked to a SocialAccount
- Can be assigned to a User

**Message**: Individual messages
- Belongs to a Conversation
- Can be from customer or agent

**WebhookEvent**: Audit log
- Stores all incoming webhook events for debugging

## Troubleshooting

### Webhook not receiving messages

1. Check that your ngrok URL is correctly set in Meta Developer Portal
2. Verify `META_VERIFY_TOKEN` matches in both `.env` and Meta settings
3. Check webhook subscriptions include `messages` field
4. Look at `webhook_events` table for error logs

### OAuth not working

1. Verify `META_APP_ID` and `META_APP_SECRET` are correct
2. Check `META_OAUTH_CALLBACK` matches the redirect URI in Meta app settings
3. Ensure app is not in Development Mode or test users are added

### Database connection issues

1. Verify PostgreSQL is running: `docker ps`
2. Check `DATABASE_URL` is correct
3. Run migrations: `npm run prisma:migrate`

### WebSocket not connecting

1. Check CORS settings in `inbox.gateway.ts`
2. Verify `FRONTEND_URL` environment variable
3. Check firewall/network settings

## Next Steps

1. **Add Authentication**: Implement JWT authentication for API endpoints
2. **Add More Platforms**: Extend to Instagram, Twitter/X, LinkedIn
3. **Implement RBAC**: Use the roles guard for permission-based access
4. **Add Message Templates**: Create quick reply templates
5. **Implement Auto-Responses**: Add chatbot capabilities
6. **Add File Attachments**: Support images, videos, and files
7. **Implement Search**: Add full-text search for messages
8. **Add Analytics**: Track response times, resolution rates, etc.

## Support

For issues or questions, check:
- Prisma logs: `npm run prisma:studio`
- Service logs: Check Docker logs or console output
- Webhook events: Query `webhook_events` table for debugging

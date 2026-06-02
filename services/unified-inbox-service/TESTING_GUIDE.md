# Unified Inbox - Complete Testing Guide

This guide will walk you through testing every aspect of the Unified Inbox service, from database setup to end-to-end message flow.

## Prerequisites

- Docker and Docker Compose installed
- Node.js 18+ installed
- ngrok installed (for webhook testing)
- A Facebook Developer account
- A Facebook Page for testing

## Step 1: Database Setup and Migration

### 1.1 Start PostgreSQL

```bash
cd CRM_backend
docker-compose up postgres -d
```

Verify it's running:
```bash
docker ps | grep postgres
```

### 1.2 Install Dependencies

```bash
cd services/unified-inbox-service
npm install
```

### 1.3 Configure Environment

Create `.env` file:
```bash
cp .env.example .env
```

Edit `.env` with your values:
```env
DATABASE_URL="postgresql://crm_user:crm_password@localhost:5432/crm_db?schema=unified_inbox"
SERVICE_PORT=3010
NODE_ENV=development
META_APP_ID=your_actual_app_id
META_APP_SECRET=your_actual_app_secret
META_OAUTH_CALLBACK=http://localhost:3010/auth/facebook/callback
META_VERIFY_TOKEN=my_secure_verify_token_123
FRONTEND_URL=http://localhost:3011
```

### 1.4 Run Prisma Migrations

```bash
npm run prisma:generate
npm run prisma:migrate
```

Expected output:
```
✔ Generated Prisma Client
✔ Your database is now in sync with your schema
```

### 1.5 Verify Database Schema

```bash
npm run prisma:studio
```

This opens Prisma Studio at `http://localhost:5555`. You should see:
- users
- social_accounts
- conversations
- messages
- webhook_events

## Step 2: Meta Developer App Setup

### 2.1 Create Facebook App

1. Go to https://developers.facebook.com/
2. Click "My Apps" → "Create App"
3. Choose "Business" type
4. Fill in app details:
   - App Name: "CRM Unified Inbox Test"
   - Contact Email: your email
5. Click "Create App"

### 2.2 Add Messenger Product

1. In your app dashboard, click "Add Product"
2. Find "Messenger" and click "Set Up"
3. Scroll to "Access Tokens"
4. Click "Add or Remove Pages"
5. Select your test Facebook Page
6. Copy the "Page Access Token" (save for later)

### 2.3 Configure Webhooks

1. In Messenger Settings, scroll to "Webhooks"
2. Click "Add Callback URL"
3. For now, use a placeholder: `https://example.com/webhooks/facebook`
4. Verify Token: Use the same value as `META_VERIFY_TOKEN` in your `.env`
5. Click "Verify and Save"
6. Subscribe to webhook fields:
   - ✅ messages
   - ✅ messaging_postbacks
   - ✅ message_deliveries
   - ✅ message_reads

**Note:** We'll update the callback URL with ngrok in Step 4.

### 2.4 Get App Credentials

1. Go to Settings → Basic
2. Copy "App ID" → Update `META_APP_ID` in `.env`
3. Click "Show" next to "App Secret" → Update `META_APP_SECRET` in `.env`

## Step 3: Start the Backend Service

### 3.1 Start the Service

```bash
npm run dev
```

Expected output:
```
[Nest] INFO [PrismaService] Connecting to Prisma/DB
[Nest] INFO [NestApplication] Nest application successfully started
[Nest] INFO Unified Inbox Service running on port 3010
```

### 3.2 Test Health Endpoint

```bash
curl http://localhost:3010/health
```

Expected response:
```json
{"status":"ok"}
```

### 3.3 Test Webhook Verification

```bash
curl "http://localhost:3010/webhooks/facebook?hub.mode=subscribe&hub.challenge=test123&hub.verify_token=my_secure_verify_token_123"
```

Expected response:
```
test123
```

## Step 4: Expose Webhook with ngrok

### 4.1 Start ngrok

In a new terminal:
```bash
ngrok http 3010
```

You'll see output like:
```
Forwarding  https://abc123.ngrok.io -> http://localhost:3010
```

Copy the HTTPS URL (e.g., `https://abc123.ngrok.io`)

### 4.2 Update Meta Webhook URL

1. Go back to Meta Developer Dashboard
2. Navigate to Messenger → Settings → Webhooks
3. Click "Edit" on your webhook
4. Update Callback URL to: `https://abc123.ngrok.io/webhooks/facebook`
5. Keep the same Verify Token
6. Click "Verify and Save"

### 4.3 Test Webhook from Meta

1. In Messenger Settings, find your webhook subscription
2. Click "Test" button next to "messages"
3. Check your terminal - you should see:
```
[Nest] LOG [WebhooksService] Received message from ...
```

## Step 5: OAuth Flow Testing

### 5.1 Test OAuth Redirect

Open in browser:
```
http://localhost:3010/auth/facebook
```

You should be redirected to Facebook's OAuth consent screen.

### 5.2 Complete OAuth Flow

1. Click "Continue as [Your Name]"
2. Select your Facebook Page
3. Click "Done"
4. You'll be redirected back to your app

Expected redirect:
```
http://localhost:3011?auth=success&accounts=1
```

### 5.3 Verify Database

Check Prisma Studio or run:
```bash
npm run prisma:studio
```

Navigate to:
- **users** table: Should have 1 demo user
- **social_accounts** table: Should have your connected Facebook page

## Step 6: Frontend Setup and Testing

### 6.1 Install Frontend Dependencies

```bash
cd ../../../CRM_frontend/apps/unified-inbox
npm install
```

### 6.2 Start Frontend

```bash
npm start
```

App opens at `http://localhost:3011`

### 6.3 Test UI Components

1. **Sidebar**: Should show "Connected" status (green dot)
2. **Navigation**: Click between Conversations and Settings
3. **Stats**: Should show 0 for all stats initially

### 6.4 Connect Facebook Account

1. Click "Settings" in sidebar
2. Click "Connect Facebook Page"
3. Complete OAuth flow
4. You should see success notification
5. Your page should appear in "Connected Accounts"

## Step 7: End-to-End Message Flow

### 7.1 Send Test Message

1. Open Facebook Messenger
2. Go to your Facebook Page
3. Send a message: "Hello from customer!"

### 7.2 Verify Backend Processing

Check your backend terminal:
```
[Nest] LOG [WebhooksService] Processing message from 123456789: Hello from customer!
[Nest] LOG [WebhooksService] Created conversation abc-123
[Nest] LOG [WebhooksService] Created message msg-456
[Nest] LOG [InboxGateway] Emitting new_message to clients
```

### 7.3 Verify Frontend Update

In the frontend:
1. You should see a new conversation appear in the list
2. Unread count should increment
3. Click the conversation to view the message
4. Message should display: "Hello from customer!"

### 7.4 Reply to Message

1. In the message thread, type: "Thanks for reaching out!"
2. Click send button
3. Message should appear in the thread immediately

### 7.5 Verify on Facebook

1. Check your Facebook Messenger
2. You should receive the reply: "Thanks for reaching out!"

## Step 8: WebSocket Testing

### 8.1 Open Multiple Browser Windows

1. Open `http://localhost:3011` in Chrome
2. Open `http://localhost:3011` in Firefox (or incognito)
3. Select the same conversation in both

### 8.2 Send Message from One Window

1. In Chrome, send a message
2. Watch Firefox - message should appear instantly
3. Try the reverse - send from Firefox, watch Chrome

### 8.3 Test New Message Notification

1. Keep both windows open
2. Send a message from Facebook Messenger
3. Both windows should update simultaneously
4. Unread count should increment in both

## Step 9: API Testing with cURL

### 9.1 Get All Conversations

```bash
curl http://localhost:3010/inbox/conversations
```

### 9.2 Get Specific Conversation

```bash
# Replace {id} with actual conversation ID from previous response
curl http://localhost:3010/inbox/conversations/{id}
```

### 9.3 Send Message via API

```bash
curl -X POST http://localhost:3010/inbox/conversations/{id}/messages \
  -H "Content-Type: application/json" \
  -d '{"content": "Test message from API", "userId": "demo-user-id"}'
```

### 9.4 Mark as Read

```bash
curl -X PATCH http://localhost:3010/inbox/conversations/{id}/read
```

### 9.5 Update Status

```bash
curl -X PUT http://localhost:3010/inbox/conversations/{id}/status \
  -H "Content-Type: application/json" \
  -d '{"status": "closed"}'
```

### 9.6 Get Stats

```bash
curl http://localhost:3010/inbox/stats
```

## Step 10: Error Handling Tests

### 10.1 Test Invalid Webhook Token

```bash
curl "http://localhost:3010/webhooks/facebook?hub.mode=subscribe&hub.challenge=test&hub.verify_token=wrong_token"
```

Expected: 400 Bad Request

### 10.2 Test Missing Conversation

```bash
curl http://localhost:3010/inbox/conversations/invalid-id
```

Expected: 404 Not Found

### 10.3 Test WebSocket Disconnect

1. Open browser DevTools → Network tab
2. Filter by "WS" (WebSocket)
3. Stop the backend service
4. Frontend should show "Disconnected" status
5. Restart backend
6. Frontend should reconnect automatically

## Step 11: Performance Testing

### 11.1 Load Test Conversations

Create a script to send multiple messages:

```bash
# Send 10 messages quickly
for i in {1..10}; do
  curl -X POST http://localhost:3010/inbox/conversations/{id}/messages \
    -H "Content-Type: application/json" \
    -d "{\"content\": \"Test message $i\", \"userId\": \"demo-user-id\"}" &
done
wait
```

### 11.2 Monitor Performance

1. Check backend logs for processing time
2. Verify all messages appear in frontend
3. Check database for all 10 messages

## Step 12: Database Verification

### 12.1 Check Webhook Events Log

```bash
npm run prisma:studio
```

Navigate to `webhook_events` table:
- Should see all received webhook events
- Check `processed` field (should be `true`)
- Check `error` field (should be `null` for successful events)

### 12.2 Verify Data Integrity

Run these checks in Prisma Studio:

1. **Users**: Should have at least 1 demo user
2. **Social Accounts**: Should have your connected Facebook page
3. **Conversations**: Should have conversations with correct `customerId`
4. **Messages**: Should have messages linked to conversations
5. **Relationships**: Verify foreign keys are correct

## Troubleshooting

### Webhook Not Receiving Messages

**Check:**
1. ngrok is still running (URLs expire after 2 hours on free plan)
2. Webhook URL in Meta dashboard matches ngrok URL
3. Webhook subscriptions include "messages" field
4. Page access token is valid

**Debug:**
```bash
# Check ngrok requests
curl http://localhost:4040/api/requests/http
```

### OAuth Not Working

**Check:**
1. `META_APP_ID` and `META_APP_SECRET` are correct
2. `META_OAUTH_CALLBACK` matches exactly in Meta app settings
3. App is not in Development Mode, or test users are added

### WebSocket Not Connecting

**Check:**
1. Backend is running on port 3010
2. CORS is configured correctly
3. `FRONTEND_URL` environment variable is set
4. Browser console for WebSocket errors

### Messages Not Sending

**Check:**
1. Page access token is valid
2. Conversation exists in database
3. Facebook API is not rate-limiting
4. Check backend logs for errors

## Success Criteria

✅ Database tables created successfully
✅ Backend service starts without errors
✅ Webhook verification passes
✅ OAuth flow completes successfully
✅ Messages received from Facebook appear in inbox
✅ Replies sent from inbox appear in Facebook Messenger
✅ WebSocket updates work in real-time
✅ Multiple browser windows sync correctly
✅ All API endpoints return expected responses
✅ Error handling works correctly
✅ Database records are created properly

## Next Steps

After successful testing:

1. **Deploy to Production**
   - Use a permanent domain instead of ngrok
   - Set up SSL certificates
   - Configure production database
   - Update Meta app to Production mode

2. **Add More Features**
   - Instagram Direct Messages
   - Twitter/X DMs
   - LinkedIn messaging
   - Message templates
   - File attachments

3. **Implement Security**
   - Add JWT authentication
   - Implement RBAC
   - Rate limiting
   - Input validation

4. **Monitor and Scale**
   - Set up logging (ELK stack)
   - Add monitoring (Datadog, New Relic)
   - Implement caching (Redis)
   - Scale with Kubernetes

## Support

If you encounter issues:
1. Check all environment variables
2. Review backend logs
3. Check browser console
4. Verify database connections
5. Test API endpoints individually
6. Check Meta Developer Dashboard for errors

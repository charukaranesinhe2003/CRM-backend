# Admin Service

Admin and system management service for the CRM platform.

## Features

### Company Settings
- Company name, website, business city
- Timezone configuration
- Currency and language preferences
- Date format settings

### Notification Settings
- New lead assignment notifications
- Campaign success notifications
- Workflow error alerts
- Weekly performance reports
- Team member join notifications

### Integration Management
- Connect/disconnect third-party integrations
- Manage API keys and secrets securely
- Support for multiple integrations:
  - Dialup SMS
  - WhatsApp Business
  - Mailchimp
  - Google Analytics

## Installation

```bash
npm install
```

## Running the Service

### Development
```bash
npm run dev
```

### Production
```bash
npm run build
npm start
```

### Seed Database
```bash
npm run seed
```

## Environment Variables

```env
DB_HOST=postgres
DB_PORT=5432
DB_USER=crm_user
DB_PASSWORD=crm_password
DB_NAME=crm_db
SERVICE_PORT=3001
NODE_ENV=development
```

## API Endpoints

See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for detailed API documentation.

### Quick Reference

**Settings:**
- `GET /settings` - Get all settings
- `GET /settings/company` - Get company settings
- `PUT /settings/company` - Update company details
- `PUT /settings/preferences` - Update preferences
- `GET /settings/notifications` - Get notification settings
- `PUT /settings/notifications` - Update notification settings

**Integrations:**
- `GET /integrations` - Get all integrations
- `GET /integrations/:id` - Get integration by ID
- `POST /integrations/:id/connect` - Connect integration
- `DELETE /integrations/:id/disconnect` - Disconnect integration

## Database Schema

The service uses PostgreSQL with schema `admin_service` containing:
- `company_settings` - Company configuration
- `notification_settings` - Notification preferences
- `integrations` - Third-party integration status

## Testing

```bash
# Unit tests
npm test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov
```

## Docker

```bash
# Build
docker build -t admin-service .

# Run
docker run -p 3001:3001 admin-service
```

## Architecture

- **Framework:** NestJS
- **Database:** PostgreSQL with TypeORM
- **Validation:** class-validator
- **Port:** 3001

## Security

- API keys and secrets are encrypted in database
- Sensitive data is never returned in API responses
- Input validation on all endpoints
- CORS enabled (configure for production)

## Future Enhancements

- [ ] User and role management
- [ ] Team member management
- [ ] Subscription tier configuration
- [ ] Billing and payment management
- [ ] White-label branding control
- [ ] System audit logs
- [ ] API key vault for third-party integrations

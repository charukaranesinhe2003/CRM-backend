# Contact Service

## Overview

Dedicated microservice for contact management in the CRM system.

**Port:** 3009  
**Database Schema:** `contact_service`

## Responsibilities

- Contact CRUD operations
- Dynamic form field management
- Contact field definitions
- Contact values (EAV pattern)
- Contact search and filtering
- CSV export

## API Endpoints

### Fields
- `GET /fields` - Get all fields
- `POST /fields` - Create field
- `PUT /fields/:id` - Update field
- `DELETE /fields/:id` - Delete field
- `PUT /fields/:id/toggle` - Toggle active status
- `PUT /fields/reorder` - Reorder fields

### Contacts
- `GET /contacts` - Get all contacts (paginated)
- `POST /contacts` - Create contact
- `PUT /contacts/:id` - Update contact
- `DELETE /contacts/:id` - Soft delete
- `PUT /contacts/:id/restore` - Restore
- `GET /contacts/export/csv` - Export CSV

### Health
- `GET /health` - Service health check

## Quick Start

```bash
# Install dependencies
npm install

# Start service
npm run dev

# Or with Docker
docker-compose up -d contact-service
```

## Environment Variables

```env
SERVICE_PORT=3009
DB_HOST=postgres
DB_PORT=5432
DB_USER=crm_user
DB_PASSWORD=crm_password
DB_NAME=crm_db
NODE_ENV=development
```

## Testing

```bash
# Health check
curl http://localhost:3009/health

# Create field
curl -X POST http://localhost:3009/fields \
  -H "Content-Type: application/json" \
  -d '{"label":"Phone","fieldKey":"phone","type":"text","required":true}'

# Get all fields
curl http://localhost:3009/fields
```

For detailed API documentation, see the main project documentation.

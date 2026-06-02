# Admin Service API Documentation

Base URL: `http://localhost:3001`

## Settings Endpoints

### Get All Settings
```
GET /settings
```

**Response:**
```json
{
  "company": {
    "id": "uuid",
    "companyName": "Automation Tool",
    "website": "https://automationtool.lk",
    "businessCity": "Colombo",
    "timezone": "Asia/Colombo",
    "currency": "LKR",
    "language": "English",
    "dateFormat": "DD/MM/YYYY",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  },
  "notifications": {
    "id": "uuid",
    "newLeadAssigned": true,
    "campaignSent": true,
    "workflowErrors": true,
    "weeklyReport": true,
    "teamMemberJoins": true,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

---

### Get Company Settings
```
GET /settings/company
```

**Response:**
```json
{
  "id": "uuid",
  "companyName": "Automation Tool",
  "website": "https://automationtool.lk",
  "businessCity": "Colombo",
  "timezone": "Asia/Colombo",
  "currency": "LKR",
  "language": "English",
  "dateFormat": "DD/MM/YYYY",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

---

### Update Company Details
```
PUT /settings/company
```

**Request Body:**
```json
{
  "companyName": "Automation Tool",
  "website": "https://automationtool.lk",
  "businessCity": "Colombo",
  "timezone": "Asia/Colombo"
}
```

**Response:** Updated company settings object

---

### Update Preferences (Currency & Region)
```
PUT /settings/preferences
```

**Request Body:**
```json
{
  "currency": "LKR",
  "language": "English",
  "dateFormat": "DD/MM/YYYY"
}
```

**Response:** Updated company settings object

---

### Get Notification Settings
```
GET /settings/notifications
```

**Response:**
```json
{
  "id": "uuid",
  "newLeadAssigned": true,
  "campaignSent": true,
  "workflowErrors": true,
  "weeklyReport": true,
  "teamMemberJoins": true,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

---

### Update Notification Settings
```
PUT /settings/notifications
```

**Request Body:**
```json
{
  "newLeadAssigned": true,
  "campaignSent": true,
  "workflowErrors": true,
  "weeklyReport": false,
  "teamMemberJoins": true
}
```

**Response:** Updated notification settings object

---

## Integration Endpoints

### Get All Integrations
```
GET /integrations
```

**Response:**
```json
[
  {
    "id": "uuid",
    "name": "dialup-sms",
    "displayName": "Dialup SMS",
    "isConnected": true,
    "connectedAt": "2024-01-01T00:00:00.000Z",
    "config": null,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  },
  {
    "id": "uuid",
    "name": "whatsapp-business",
    "displayName": "WhatsApp Business",
    "isConnected": false,
    "connectedAt": null,
    "config": null,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

**Note:** `apiKey` and `apiSecret` are never returned in responses for security.

---

### Get Integration by ID
```
GET /integrations/:id
```

**Response:** Single integration object

---

### Connect Integration
```
POST /integrations/:id/connect
```

**Request Body:**
```json
{
  "apiKey": "your-api-key",
  "apiSecret": "your-api-secret",
  "config": {
    "webhookUrl": "https://example.com/webhook",
    "customField": "value"
  }
}
```

**Response:** Updated integration object (without sensitive data)

---

### Disconnect Integration
```
DELETE /integrations/:id/disconnect
```

**Response:** Updated integration object with `isConnected: false`

---

## Error Responses

### 400 Bad Request
```json
{
  "statusCode": 400,
  "message": ["companyName should not be empty"],
  "error": "Bad Request"
}
```

### 404 Not Found
```json
{
  "statusCode": 404,
  "message": "Integration with ID {id} not found",
  "error": "Not Found"
}
```

### 500 Internal Server Error
```json
{
  "statusCode": 500,
  "message": "Internal server error"
}
```

---

## Database Schema

### company_settings
- `id` (UUID, Primary Key)
- `companyName` (VARCHAR 255)
- `website` (VARCHAR 500, nullable)
- `businessCity` (VARCHAR 100)
- `timezone` (VARCHAR 100)
- `currency` (VARCHAR 10, default: 'LKR')
- `language` (VARCHAR 50, default: 'English')
- `dateFormat` (VARCHAR 20, default: 'DD/MM/YYYY')
- `createdAt` (TIMESTAMP)
- `updatedAt` (TIMESTAMP)

### notification_settings
- `id` (UUID, Primary Key)
- `newLeadAssigned` (BOOLEAN, default: true)
- `campaignSent` (BOOLEAN, default: true)
- `workflowErrors` (BOOLEAN, default: true)
- `weeklyReport` (BOOLEAN, default: true)
- `teamMemberJoins` (BOOLEAN, default: true)
- `createdAt` (TIMESTAMP)
- `updatedAt` (TIMESTAMP)

### integrations
- `id` (UUID, Primary Key)
- `name` (VARCHAR 100, unique)
- `displayName` (VARCHAR 100)
- `isConnected` (BOOLEAN, default: false)
- `connectedAt` (TIMESTAMP, nullable)
- `apiKey` (TEXT, nullable)
- `apiSecret` (TEXT, nullable)
- `config` (JSON, nullable)
- `createdAt` (TIMESTAMP)
- `updatedAt` (TIMESTAMP)

---

## Default Integrations

The system initializes with these integrations:
1. Dialup SMS
2. WhatsApp Business
3. Mailchimp
4. Google Analytics

---

## Notes

- All endpoints use JSON for request/response
- Validation is enabled globally
- CORS is enabled for all origins (configure for production)
- Database uses schema: `admin_service`
- Sensitive data (apiKey, apiSecret) is never returned in API responses

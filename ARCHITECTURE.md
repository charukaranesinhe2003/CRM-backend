# CRM Backend Architecture

## Microservices Overview

### Service Communication
- Services communicate through HTTP/REST via the API Gateway
- Each service has its own database schema (Database per Service pattern)
- All services connect to the same PostgreSQL instance but use separate schemas

### API Gateway Pattern
The API Gateway serves as the single entry point for all client requests:
- Routes requests to appropriate microservices
- Handles cross-cutting concerns (authentication, logging)
- Manages service discovery
- Provides unified API interface

### Database Strategy
- **Database per Service**: Each microservice has its own schema
- **Shared PostgreSQL Instance**: All services use the same PostgreSQL container
- **Schema Isolation**: Services only access their own schema
- **Migrations**: Each service manages its own schema migrations

### Service Ports
```
3000 - API Gateway
3001 - Admin Service
3002 - Analytics Service
3003 - Social Media Service
3004 - Content Service
3005 - CRM Service
3006 - Automation Service
3007 - Campaign Service
3008 - Engagement Service
```

## Technology Stack

- **Runtime**: Node.js 18+
- **Framework**: NestJS
- **Database**: PostgreSQL 15
- **ORM**: TypeORM
- **Authentication**: JWT
- **Containerization**: Docker & Docker Compose

## Folder Structure

```
CRM_backend/
├── services/
│   ├── api-gateway/
│   │   ├── src/
│   │   │   ├── auth/
│   │   │   ├── proxy/
│   │   │   ├── app.module.ts
│   │   │   └── main.ts
│   │   ├── Dockerfile
│   │   └── package.json
│   ├── admin-service/
│   ├── analytics-service/
│   ├── social-media-service/
│   ├── content-service/
│   ├── crm-service/
│   ├── automation-service/
│   ├── campaign-service/
│   └── engagement-service/
├── docker-compose.yml
├── .env.example
├── README.md
└── ARCHITECTURE.md
```

## Service Responsibilities

### Admin Service
- User and role management
- System configuration
- Subscription management
- Billing operations
- API key vault management
- System audit logs

### Analytics Service
- Engagement metrics calculation
- Report generation
- Performance analysis
- Trend analysis
- Data aggregation

### Social Media Service
- OAuth integrations
- Account management
- Multi-platform support
- Account health monitoring
- Follower tracking

### Content Service
- Content calendar management
- Post scheduling
- Media library management
- AI suggestions
- Content approval workflows

### CRM Service
- Lead management
- Contact database
- Sales pipeline management
- Interaction history
- Contact segmentation

### Automation Service
- Workflow creation and execution
- Chatbot management
- Email/SMS sequences
- Message classification
- Automation logging

### Campaign Service
- Campaign creation and management
- A/B testing
- Budget tracking
- ROI calculation
- Performance comparison

### Engagement Service
- Unified inbox management
- Comment handling
- Review monitoring
- Response templates
- Customer surveys

## Data Flow

1. **Client Request** → API Gateway
2. **Authentication** → JWT validation
3. **Routing** → Appropriate microservice
4. **Processing** → Service logic execution
5. **Database** → Service-specific schema
6. **Response** → Back through API Gateway to client

## Scaling Considerations

- Each service can be scaled independently
- Load balancing can be added at the API Gateway level
- Database connection pooling should be configured
- Consider message queues (RabbitMQ, Kafka) for async operations
- Implement caching strategies (Redis) for frequently accessed data

## Security

- JWT-based authentication
- CORS configuration
- Environment variable management
- API key vault for third-party integrations
- Database credentials in environment variables
- Service-to-service authentication (future enhancement)

## Monitoring & Logging

- Each service logs to stdout (Docker captures)
- Centralized logging can be added (ELK stack, Datadog)
- Health check endpoints on each service
- Performance monitoring recommendations

## Deployment

### Docker Compose (Development)
```bash
docker-compose up -d
```

### Production Considerations
- Use Kubernetes for orchestration
- Implement service mesh (Istio)
- Add API Gateway (Kong, AWS API Gateway)
- Implement distributed tracing
- Add centralized logging
- Configure auto-scaling policies

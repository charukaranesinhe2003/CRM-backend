# CRM Backend - Microservices Architecture

## Overview
Backend microservices built with NestJS, PostgreSQL, and Docker. Each service runs on a different port and communicates through an API Gateway.

## Services

### API Gateway (Port 3000)
- Central entry point for all frontend requests
- Routes requests to appropriate microservices
- Handles authentication and CORS

### Admin Service (Port 3001)
- Role-based authorization
- Team profile management
- System configuration
- Subscription plan control
- Billing and payment management

### Analytics Service (Port 3002)
- Engagement analytics
- CRM reports
- Team performance reports
- Content performance analysis

### Social Media Service (Port 3003)
- OAuth account connections
- Multi-platform dashboard
- Unified inbox
- Account health monitoring

### Content Service (Port 3004)
- Content calendar management
- Post scheduling
- Media library
- AI-powered suggestions

### CRM Service (Port 3005)
- Lead management
- Contact database
- Sales pipeline
- Interaction history

### Automation Service (Port 3006)
- Workflow builder
- Auto-reply chatbots
- Triggered sequences
- Message classification

### Campaign Service (Port 3007)
- Campaign creation and management
- A/B testing
- Budget tracking
- ROI calculation

### Engagement Service (Port 3008)
- Unified inbox
- Comment management
- Review monitoring
- Customer satisfaction surveys

## Getting Started

### Prerequisites
- Docker and Docker Compose
- Node.js 18+ (for local development)

### Setup

1. Clone the repository
2. Copy `.env.example` to `.env` and configure variables
3. Start all services:
   ```bash
   docker-compose up -d
   ```

4. Check service health:
   ```bash
   curl http://localhost:3000/health
   ```

### Database
PostgreSQL runs in Docker on port 5432. Database credentials are in `.env`.

### Development
For local development without Docker:
```bash
cd services/admin-service
npm install
npm run dev
```

## Architecture

```
Frontend (React Microservices)
        ↓
API Gateway (Port 3000)
        ↓
┌───────┬───────┬───────┬───────┬───────┬───────┬───────┬───────┐
│Admin  │Analytics│Social │Content│ CRM  │Automation│Campaign│Engagement
│3001   │3002    │3003   │3004   │3005  │3006     │3007    │3008
└───────┴───────┴───────┴───────┴───────┴───────┴───────┴───────┘
        ↓
    PostgreSQL (Port 5432)
```

## Environment Variables
See `.env.example` for all available configuration options.

## Docker Commands

Start services:
```bash
docker-compose up -d
```

Stop services:
```bash
docker-compose down
```

View logs:
```bash
docker-compose logs -f [service-name]
```

Rebuild services:
```bash
docker-compose up -d --build
```

# AI Customer Support Platform

[![Node.js](https://img.shields.io/badge/Node.js-20.x-339933?logo=node.js)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)](https://reactjs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb)](https://mongodb.com/atlas)
[![Redis](https://img.shields.io/badge/Redis-ElastiCache-DC382D?logo=redis)](https://redis.io)
[![AWS](https://img.shields.io/badge/AWS-ECS_Fargate-FF9900?logo=amazonaws)](https://aws.amazon.com)
[![Stripe](https://img.shields.io/badge/Stripe-Payments-635BFF?logo=stripe)](https://stripe.com)
[![OpenAI](https://img.shields.io/badge/OpenAI-GPT--4_Turbo-412991?logo=openai)](https://openai.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A production-grade multi-tenant SaaS platform that lets businesses deploy AI-powered
customer support chatbots. Built as a full-stack portfolio project demonstrating
real-world SaaS architecture, AI integration, async processing, and AWS deployment.

<!-- ## Live Demo
- **Platform:** https://app.yourplatform.com
- **API Docs:** https://api.yourplatform.com/api/docs
- **Demo Workspace:** Use workspace key `ws_demo_abc123` in the widget below -->

## Architecture
```
Browser → CloudFront CDN → Application Load Balancer
                                    ↓
                          ECS Fargate (Node.js API)
                          ├── Auth   (JWT + refresh rotation)
                          ├── Chat   → BullMQ Queue → AI Worker → Socket.io
                          ├── Dash   → MongoDB Aggregations
                          └── Pay    → Stripe Webhooks
                                    ↓
                     ┌─────────────────────────────┐
                     │  MongoDB Atlas  │  Redis      │
                     │  (persistent)   │  (cache,    │
                     │                 │  queue,     │
                     │                 │  sockets)   │
                     └─────────────────────────────┘
```

## Tech Stack
| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, TailwindCSS |
| Backend | Node.js 20, Express 4, MVC pattern |
| Database | MongoDB Atlas (Mongoose ODM) |
| Cache / Queue | Redis (ElastiCache), BullMQ |
| Real-time | Socket.io with Redis adapter |
| AI | OpenAI GPT-4 Turbo |
| Auth | JWT (15min) + refresh rotation, bcrypt |
| Payments | Stripe Checkout + Webhooks |
| Infra | AWS ECS Fargate, ALB, CloudFront, S3 |
| CI/CD | CodePipeline + CodeBuild + CodeDeploy |
| IaC | Terraform |
| Monitoring | CloudWatch + Winston structured logs |

## Key Features
- **Multi-tenant** — each business gets an isolated workspace (data never crosses)
- **AI chatbot** — GPT-4 Turbo with conversation context and Redis response caching
- **Async AI queue** — BullMQ with priority by plan, retry/backoff, Bull Board UI
- **Real-time chat** — Socket.io with Redis adapter for horizontal scaling
- **Feature flags** — plan-based access control with percentage rollout
- **API Gateway pattern** — single middleware chain for auth, rate limiting, versioning
- **Full OpenAPI spec** — Swagger UI at /api/docs with reusable schemas
- **Stripe billing** — Free / Pro / Enterprise plans with webhook-driven state
- **AWS production** — ECS Fargate, auto-scaling, blue/green deploy, WAF

## Getting Started

### Prerequisites
- Node.js >= 20.x
- Docker (for local MongoDB + Redis via docker-compose)
- OpenAI API key
- Stripe test keys

### Local Setup
```bash
# 1. Clone and install
git clone https://github.com/yourusername/ai-support-platform.git
cd ai-support-platform

# 2. Start local services (MongoDB + Redis)
docker-compose up -d

# 3. Backend setup
cd backend
cp .env.example .env      # fill in your API keys
npm install
npm run dev               # starts on http://localhost:5000

# 4. Frontend setup
cd ../frontend
cp .env.example .env      # set VITE_API_URL=http://localhost:5000
npm install
npm run dev               # starts on http://localhost:5173

# 5. Start AI worker (separate process)
cd ../backend
npm run worker            # starts BullMQ worker
```

### Environment Variables
```env
# .env.example
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/ai-support
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-64-char-random-string
JWT_REFRESH_SECRET=your-other-64-char-string
OPENAI_API_KEY=sk-proj-...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
CLIENT_URL=http://localhost:5173
API_SECRET_KEY='your_secret_key'
GOOGLE_REDIRECT_URI=your_redirect_url
GOOGLE_CLIENT_ID=your_client_ID
GOOGLE_CLIENT_SECRET=your_client_secret_key
RESET_PASSWORD_SECRET='your_secret_key'
SMTP_USER=your_smtp_user_credential
SMTP_PASSWORD=your_smtp_password
SENDER_MAIL=your_email
SESSION_SECRET='your_secret_key'
```

### Running Tests
```bash
npm test                  # unit + integration tests
npm run test:coverage     # with coverage report
npm run test:e2e          # Playwright E2E (requires running servers)
```

## Project Structure
```
backend/
├── src/
│   ├── config/        # DB, Redis, Socket, Swagger, Stripe, OpenAI
│   ├── controllers/   # authController, chatController, ...
│   ├── middleware/     # auth, tenant, rateLimiter, planLimits, validator
│   ├── models/         # User, Workspace, Conversation, Message, ...
│   ├── routes/         # authRoutes, chatRoutes, dashboardRoutes, ...
│   ├── services/       # aiService, cacheService, featureFlags, stripeService
│   └── utils/          # logger, errorHandler, AppError
├── workers/
│   └── aiWorker.js    # BullMQ worker process
└── tests/
    ├── unit/
    ├── integration/
    └── e2e/
```

## Deployment (AWS)
See the [AWS Deployment Guide](docs/aws-deployment.md) for full Terraform setup.
Quick summary:
1. Push to main → CodePipeline triggers automatically
2. CodeBuild runs tests + builds Docker image → pushes to ECR
3. CodeDeploy blue/green deploy to ECS Fargate
4. CloudWatch monitors — auto-rollback if 5xx > 5%

## License
MIT — see [LICENSE](LICENSE)

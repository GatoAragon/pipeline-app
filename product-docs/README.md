# Pipeline CRM Agent

An AI-powered sales pipeline CRM with intelligent prospect analysis, deployed as a **React SPA** on **AWS CloudFront/S3** with an AI agent backend on **AWS Bedrock AgentCore** using **Anthropic Claude**. The agent automates lead scoring, intent signal detection, and prospect intelligence to help sales teams close deals faster.

## Problem

Sales teams waste 30-40% of their time manually researching prospects, interpreting engagement signals, and prioritizing leads. Traditional CRMs store data but don't surface actionable intelligence — reps are left guessing which deals to pursue and when to engage. The original `pipeline-app` (Express.js + vanilla JS) tracked prospects and signals in flat-file JSON, with no automation, no scalability, and no AI-driven insights.

## Solution

Pipeline CRM Agent modernizes the legacy sales CRM into a cloud-native, AI-first platform:

- **Prospect Intelligence Agent** — Automatically enriches prospect profiles with firmographic data, technographic signals, and org charts from ZoomInfo and Clearbit APIs.
- **Intent Analytics Agent** — Monitors and scores buyer intent signals (content downloads, pricing page visits, competitor research) to detect purchase readiness.
- **Lead Scoring Agent** — Synthesizes prospect data, intent signals, and historical win/loss patterns to produce dynamic lead scores with plain-language explanations.
- **Supervisor Agent** — Orchestrates sub-agents, maintains conversation context, and delivers unified recommendations to sales reps via natural language.

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | React, Vite, TailwindCSS | Single-page application for pipeline management |
| CDN / Hosting | AWS CloudFront, S3 | Static asset delivery and SPA hosting |
| Authentication | Amazon Cognito | User auth, JWT tokens, role-based access |
| API Layer | AWS API Gateway (REST) | Request routing, throttling, auth integration |
| AI Orchestration | AWS Bedrock AgentCore | Agent runtime, tool orchestration, memory |
| LLM | Anthropic Claude (via Bedrock) | Reasoning, summarization, scoring explanations |
| Compute | AWS Lambda | Business logic, data transforms, API handlers |
| Database | Amazon DynamoDB | Prospects, deals, activities, scores |
| Object Storage | Amazon S3 | Documents, attachments, agent artifacts |
| Enrichment | ZoomInfo API, Clearbit API | Firmographic and technographic data |
| Observability | Amazon CloudWatch, AWS X-Ray | Logs, metrics, distributed tracing |
| IaC | AWS CDK (TypeScript) | Infrastructure as code |

## Documentation

| Document | Description |
|----------|-------------|
| [PRD.md](./PRD.md) | Product requirements, user stories, success metrics |
| [TECHNICAL_SPEC.md](./TECHNICAL_SPEC.md) | System design, API contracts, agent definitions |
| [DATA_MODEL.md](./DATA_MODEL.md) | DynamoDB table schemas, GSIs, access patterns |

## Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              FRONTEND                                        │
│                                                                             │
│   React SPA (Vite + TailwindCSS)                                            │
│   ┌─────────────────────────────────────────────────────────┐               │
│   │  Pipeline Board │ Prospect Detail │ AI Chat │ Analytics │               │
│   └─────────────────────────────┬───────────────────────────┘               │
└─────────────────────────────────┼───────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         AWS CLOUDFRONT + S3                                  │
│                     (Static hosting, HTTPS, caching)                         │
└─────────────────────────────────┬───────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                        AMAZON COGNITO                                        │
│                  (JWT auth, user pools, MFA)                                 │
└─────────────────────────────────┬───────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                      AWS API GATEWAY (REST)                                  │
│              /prospects  /deals  /signals  /agent/chat                       │
└──────────┬──────────────────────────────────────────┬───────────────────────┘
           │                                          │
           ▼                                          ▼
┌─────────────────────┐              ┌────────────────────────────────────────┐
│   AWS LAMBDA        │              │      AWS BEDROCK AGENTCORE             │
│                     │              │                                        │
│ • CRUD Handlers     │              │  ┌──────────────────────────────┐      │
│ • Data Transforms   │              │  │   Supervisor Agent (Claude)  │      │
│ • Webhook Receivers │              │  │   - Orchestration            │      │
│                     │              │  │   - Conversation Memory      │      │
└────────┬────────────┘              │  └──────┬───────────┬───────────┘      │
         │                           │         │           │                  │
         │                           │         ▼           ▼                  │
         │                           │  ┌────────────┐ ┌────────────────┐     │
         │                           │  │ Prospect   │ │ Intent         │     │
         │                           │  │ Intelligence│ │ Analytics      │     │
         │                           │  │ Agent      │ │ Agent          │     │
         │                           │  └─────┬──────┘ └───────┬────────┘     │
         │                           │        │                │              │
         │                           │        │    ┌───────────┘              │
         │                           │        │    │                          │
         │                           │        ▼    ▼                          │
         │                           │  ┌────────────────┐                    │
         │                           │  │  Lead Scoring  │                    │
         │                           │  │  Agent         │                    │
         │                           │  └───────┬────────┘                    │
         │                           │          │                             │
         │                           └──────────┼─────────────────────────────┘
         │                                      │
         ▼                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                            DATA LAYER                                        │
│                                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │
│  │  DynamoDB    │  │  S3          │  │  ZoomInfo    │  │  Clearbit    │    │
│  │              │  │              │  │  API         │  │  API         │    │
│  │ • Prospects  │  │ • Documents  │  │              │  │              │    │
│  │ • Deals     │  │ • Artifacts  │  │ • Firmograph │  │ • Technograph│    │
│  │ • Activities│  │ • Exports    │  │ • Org Charts │  │ • Enrichment │    │
│  │ • Scores    │  │              │  │              │  │              │    │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘    │
└─────────────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         OBSERVABILITY                                        │
│                                                                             │
│  ┌──────────────────────┐  ┌──────────────────────┐                         │
│  │  Amazon CloudWatch   │  │  AWS X-Ray           │                         │
│  │                      │  │                      │                         │
│  │  • Agent metrics     │  │  • Distributed traces│                         │
│  │  • Lambda logs       │  │  • Latency analysis  │                         │
│  │  • Custom dashboards │  │  • Error tracking    │                         │
│  └──────────────────────┘  └──────────────────────┘                         │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Getting Started

```bash
# Clone the repository
git clone https://github.com/your-org/pipeline-crm-agent.git
cd pipeline-crm-agent

# Install dependencies
npm install

# Configure AWS credentials
aws configure --profile pipeline-crm
export AWS_PROFILE=pipeline-crm

# Deploy infrastructure (DynamoDB, Cognito, API Gateway, Bedrock Agents)
cd infra
npx cdk bootstrap
npx cdk deploy --all

# Start the React frontend locally
cd ../frontend
cp .env.example .env.local   # Set API Gateway URL + Cognito pool IDs
npm run dev

# Run agent locally (for development)
cd ../agents
npm run dev:supervisor

# Run tests
npm test
```

## Status

| Milestone | Status |
|-----------|--------|
| Legacy app analysis & data model design | ✅ Complete |
| React frontend scaffold | 🚧 In Progress |
| Cognito auth integration | 🚧 In Progress |
| API Gateway + Lambda CRUD | ⬚ Not Started |
| Bedrock Supervisor Agent | ⬚ Not Started |
| Prospect Intelligence sub-agent | ⬚ Not Started |
| Intent Analytics sub-agent | ⬚ Not Started |
| Lead Scoring sub-agent | ⬚ Not Started |
| CloudWatch/X-Ray observability | ⬚ Not Started |
| Production deployment | ⬚ Not Started |

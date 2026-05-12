# Pipeline CRM Agent — Data Model Specification

## Overview

This document defines the complete data model for the Pipeline CRM Agent, a modernized sales intelligence platform built on DynamoDB + OpenSearch Serverless. The system manages prospect pipelines, lead scoring, intent signals, weekly account reports, and AI-driven outreach recommendations for sales teams selling developer tools (Cloud IDE, VDI, Kubernetes, AI/ML platforms).

---

## 1. TypeScript Interfaces

```typescript
/** Core prospect representing a company in the pipeline */
export interface Prospect {
  userId: string;
  companyName: string;
  dealCount: number;
  stage: "identified" | "qualified" | "engaged" | "negotiating" | "closed-won" | "closed-lost";
  estimatedACV: number;
  industry: string;
  territory: string;
  ownerEmail: string;
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
  tags: string[];
  notes: string;
}

/** Individual lead contact within a prospect company */
export interface Lead {
  userId: string;
  leadId: string;
  name: string;
  company: string;
  title: string;
  email: string;
  linkedInUrl: string;
  reason: string;
  score: number; // 0-100
  status: "new" | "contacted" | "responded" | "meeting-scheduled" | "opportunity" | "disqualified";
  touchpoints: TouchPoint[];
  lastContactedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Intent signal capturing buying behavior for a company in a given week */
export interface IntentSignal {
  companyName: string;
  weekDate: string; // ISO week start date (Monday)
  signalType: "job-posting" | "tech-blog" | "funding" | "conference" | "product-launch" | "hiring-surge" | "vendor-eval";
  strength: "low" | "medium" | "high" | "critical";
  score: number; // 0-100
  source: string;
  description: string;
  relatedKeywords: string[];
  detectedAt: string;
  expiresAt: string;
  ttl: number; // Unix epoch for DynamoDB TTL
}

/** Single interaction or communication with a lead */
export interface TouchPoint {
  channel: "email" | "linkedin" | "phone" | "meeting" | "event" | "slack" | "nooks";
  date: string;
  notes: string;
  status: "completed" | "pending" | "no-response" | "replied";
  sentiment?: "positive" | "neutral" | "negative";
  nextAction?: string;
}

/** Weekly account report with strategy and visit tracking */
export interface Account {
  name: string;
  strategy: string;
  visits: number;
  oss: string; // Open-source usage signals
  nooksSignals: string;
  nooksNotes: string;
  employment: number;
  whyEcon: string; // Economic rationale
  zoominfo: ZoomInfoEntry[];
}

export interface ZoomInfoEntry {
  score: number;
  strength: "A" | "B" | "C" | "D";
}

/** Weekly sales report aggregating accounts */
export interface WeeklyReport {
  userId: string;
  weekLabel: string;
  weekDate: string;
  accounts: Account[];
  totalVisits: number;
  pipelineAdded: number;
  revenueForecasted: number;
  createdAt: string;
}

/** AI-generated outreach recommendation */
export interface OutreachRecommendation {
  recommendationId: string;
  userId: string;
  leadId: string;
  companyName: string;
  channel: "email" | "linkedin" | "phone" | "event";
  priority: "low" | "medium" | "high" | "urgent";
  reasoning: string;
  suggestedMessage: string;
  triggerSignal: string;
  confidence: number; // 0.0-1.0
  generatedAt: string;
  expiresAt: string;
  acted: boolean;
}

/** Conversation session for AI agent interactions */
export interface ConversationSession {
  sessionId: string;
  userId: string;
  startedAt: string;
  lastMessageAt: string;
  messageCount: number;
  context: {
    activeCompany?: string;
    activeLead?: string;
    intent?: string;
  };
  messages: ConversationMessage[];
  ttl: number;
}

export interface ConversationMessage {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: string;
  toolCalls?: string[];
}

/** User profile for the sales rep */
export interface UserProfile {
  userId: string;
  email: string;
  name: string;
  team: string;
  territory: string[];
  quota: number;
  pipelineTarget: number;
  preferences: {
    defaultView: "pipeline" | "leads" | "signals";
    notificationChannels: ("email" | "slack" | "sms")[];
    signalThreshold: number;
  };
  createdAt: string;
}
```

---

## 2. Mock Data

### Prospects

```json
[
  {
    "userId": "rep-001",
    "companyName": "Equinix",
    "dealCount": 3,
    "stage": "negotiating",
    "estimatedACV": 480000,
    "industry": "Data Center / Colocation",
    "territory": "West",
    "ownerEmail": "jmartin@ourcompany.io",
    "createdAt": "2024-09-15T08:00:00Z",
    "updatedAt": "2025-01-10T14:22:00Z",
    "tags": ["enterprise", "multi-cloud", "kubernetes"],
    "notes": "Evaluating Cloud IDE for 200+ SRE team. Budget approved Q1."
  },
  {
    "userId": "rep-001",
    "companyName": "CoreWeave",
    "dealCount": 2,
    "stage": "engaged",
    "estimatedACV": 320000,
    "industry": "GPU Cloud / AI Infrastructure",
    "territory": "East",
    "ownerEmail": "jmartin@ourcompany.io",
    "createdAt": "2024-11-01T10:30:00Z",
    "updatedAt": "2025-01-08T09:15:00Z",
    "tags": ["gpu-cloud", "ai-ml", "kubernetes", "high-growth"],
    "notes": "Rapid headcount growth. Need VDI for remote ML engineers."
  },
  {
    "userId": "rep-001",
    "companyName": "Lambda Labs",
    "dealCount": 1,
    "stage": "qualified",
    "estimatedACV": 150000,
    "industry": "AI/ML Hardware & Cloud",
    "territory": "West",
    "ownerEmail": "jmartin@ourcompany.io",
    "createdAt": "2024-12-05T11:00:00Z",
    "updatedAt": "2025-01-06T16:45:00Z",
    "tags": ["ai-ml", "developer-tools", "startup"],
    "notes": "CTO interested in standardized dev environments for ML team."
  },
  {
    "userId": "rep-001",
    "companyName": "Crusoe Energy",
    "dealCount": 1,
    "stage": "identified",
    "estimatedACV": 200000,
    "industry": "Sustainable AI Infrastructure",
    "territory": "West",
    "ownerEmail": "jmartin@ourcompany.io",
    "createdAt": "2025-01-02T09:00:00Z",
    "updatedAt": "2025-01-02T09:00:00Z",
    "tags": ["sustainability", "gpu-cloud", "data-center"],
    "notes": "Building out engineering org. Posted 15 Kubernetes roles last month."
  },
  {
    "userId": "rep-001",
    "companyName": "Applied Digital",
    "dealCount": 2,
    "stage": "engaged",
    "estimatedACV": 250000,
    "industry": "HPC / Data Center",
    "territory": "Central",
    "ownerEmail": "jmartin@ourcompany.io",
    "createdAt": "2024-10-20T14:00:00Z",
    "updatedAt": "2025-01-09T11:30:00Z",
    "tags": ["hpc", "ai-infrastructure", "enterprise"],
    "notes": "VP Eng requesting POC for 50 developers. Security review in progress."
  },
  {
    "userId": "rep-001",
    "companyName": "Cerebras",
    "dealCount": 1,
    "stage": "qualified",
    "estimatedACV": 180000,
    "industry": "AI Chips / Hardware",
    "territory": "West",
    "ownerEmail": "jmartin@ourcompany.io",
    "createdAt": "2024-11-18T08:30:00Z",
    "updatedAt": "2025-01-07T10:00:00Z",
    "tags": ["ai-chips", "hardware", "developer-tools"],
    "notes": "Compiler team needs reproducible dev environments. Current Dockerfiles are fragile."
  },
  {
    "userId": "rep-001",
    "companyName": "Together AI",
    "dealCount": 2,
    "stage": "negotiating",
    "estimatedACV": 275000,
    "industry": "AI/ML Platform",
    "territory": "West",
    "ownerEmail": "jmartin@ourcompany.io",
    "createdAt": "2024-10-01T13:00:00Z",
    "updatedAt": "2025-01-11T08:45:00Z",
    "tags": ["ai-platform", "open-source", "high-growth"],
    "notes": "Series A closed. Scaling from 40 to 120 engineers. Need Cloud IDE + GPU access."
  },
  {
    "userId": "rep-001",
    "companyName": "Scale AI",
    "dealCount": 3,
    "stage": "engaged",
    "estimatedACV": 520000,
    "industry": "Data Labeling / AI",
    "territory": "West",
    "ownerEmail": "jmartin@ourcompany.io",
    "createdAt": "2024-08-22T10:00:00Z",
    "updatedAt": "2025-01-10T17:00:00Z",
    "tags": ["enterprise", "ai-ml", "security-sensitive"],
    "notes": "Government contracts require air-gapped dev environments. Strong fit for VDI."
  },
  {
    "userId": "rep-001",
    "companyName": "Anyscale",
    "dealCount": 1,
    "stage": "qualified",
    "estimatedACV": 160000,
    "industry": "Distributed Computing",
    "territory": "West",
    "ownerEmail": "jmartin@ourcompany.io",
    "createdAt": "2024-12-10T15:00:00Z",
    "updatedAt": "2025-01-05T12:30:00Z",
    "tags": ["ray", "distributed", "open-source"],
    "notes": "Ray contributors need consistent environments across OSS and enterprise work."
  },
  {
    "userId": "rep-001",
    "companyName": "Modal",
    "dealCount": 1,
    "stage": "identified",
    "estimatedACV": 120000,
    "industry": "Serverless AI Infrastructure",
    "territory": "West",
    "ownerEmail": "jmartin@ourcompany.io",
    "createdAt": "2025-01-03T09:30:00Z",
    "updatedAt": "2025-01-03T09:30:00Z",
    "tags": ["serverless", "ai-infrastructure", "startup"],
    "notes": "Small but elite eng team. May value Cloud IDE for onboarding speed."
  },
  {
    "userId": "rep-001",
    "companyName": "Replicate",
    "dealCount": 1,
    "stage": "identified",
    "estimatedACV": 95000,
    "industry": "ML Model Hosting",
    "territory": "West",
    "ownerEmail": "jmartin@ourcompany.io",
    "createdAt": "2025-01-04T11:00:00Z",
    "updatedAt": "2025-01-04T11:00:00Z",
    "tags": ["ml-ops", "open-source", "developer-tools"],
    "notes": "Heavy OSS contributors. Cog framework devs would benefit from templated workspaces."
  },
  {
    "userId": "rep-001",
    "companyName": "Weights & Biases",
    "dealCount": 2,
    "stage": "engaged",
    "estimatedACV": 210000,
    "industry": "MLOps / Experiment Tracking",
    "territory": "West",
    "ownerEmail": "jmartin@ourcompany.io",
    "createdAt": "2024-10-15T09:00:00Z",
    "updatedAt": "2025-01-09T14:20:00Z",
    "tags": ["mlops", "developer-tools", "enterprise"],
    "notes": "Engineering leadership evaluating standardized environments. Pain point: 2-day onboarding."
  }
]
```

### Leads

```json
[
  {
    "userId": "rep-001",
    "leadId": "lead-eq-001",
    "name": "Sarah Chen",
    "company": "Equinix",
    "title": "VP of Platform Engineering",
    "email": "schen@equinix.com",
    "linkedInUrl": "https://linkedin.com/in/sarahchen-equinix",
    "reason": "Posted about Kubernetes standardization challenges on LinkedIn",
    "score": 87,
    "status": "meeting-scheduled",
    "touchpoints": [
      { "channel": "linkedin", "date": "2024-12-15T10:00:00Z", "notes": "Connected, mentioned Cloud IDE", "status": "replied", "sentiment": "positive" },
      { "channel": "email", "date": "2024-12-20T14:00:00Z", "notes": "Sent case study on dev environment standardization", "status": "replied", "sentiment": "positive" },
      { "channel": "meeting", "date": "2025-01-08T16:00:00Z", "notes": "Demo scheduled for Jan 15", "status": "completed", "sentiment": "positive" }
    ],
    "lastContactedAt": "2025-01-08T16:00:00Z",
    "createdAt": "2024-12-10T08:00:00Z",
    "updatedAt": "2025-01-08T16:05:00Z"
  },
  {
    "userId": "rep-001",
    "leadId": "lead-cw-001",
    "name": "Marcus Rivera",
    "company": "CoreWeave",
    "title": "Director of Engineering",
    "email": "mrivera@coreweave.com",
    "linkedInUrl": "https://linkedin.com/in/marcusrivera",
    "reason": "Hiring 30+ ML engineers, need standardized GPU dev environments",
    "score": 79,
    "status": "responded",
    "touchpoints": [
      { "channel": "nooks", "date": "2024-12-28T11:00:00Z", "notes": "Cold call — interested but busy until Jan", "status": "replied", "sentiment": "neutral" },
      { "channel": "email", "date": "2025-01-05T09:00:00Z", "notes": "Follow-up with GPU workspace template info", "status": "replied", "sentiment": "positive" }
    ],
    "lastContactedAt": "2025-01-05T09:00:00Z",
    "createdAt": "2024-12-20T10:00:00Z",
    "updatedAt": "2025-01-05T09:10:00Z"
  },
  {
    "userId": "rep-001",
    "leadId": "lead-tai-001",
    "name": "Priya Sharma",
    "company": "Together AI",
    "title": "Head of Infrastructure",
    "email": "psharma@together.ai",
    "linkedInUrl": "https://linkedin.com/in/priyasharma-infra",
    "reason": "Scaling eng team 3x post-funding, blogged about dev environment pain",
    "score": 92,
    "status": "opportunity",
    "touchpoints": [
      { "channel": "event", "date": "2024-11-15T09:00:00Z", "notes": "Met at KubeCon, exchanged cards", "status": "completed", "sentiment": "positive" },
      { "channel": "email", "date": "2024-11-20T10:00:00Z", "notes": "Sent personalized ROI analysis", "status": "replied", "sentiment": "positive" },
      { "channel": "meeting", "date": "2024-12-10T15:00:00Z", "notes": "Technical deep-dive with her team", "status": "completed", "sentiment": "positive" },
      { "channel": "meeting", "date": "2025-01-07T14:00:00Z", "notes": "Procurement discussion, need security questionnaire", "status": "completed", "sentiment": "positive" }
    ],
    "lastContactedAt": "2025-01-07T14:00:00Z",
    "createdAt": "2024-11-15T09:30:00Z",
    "updatedAt": "2025-01-07T14:30:00Z"
  },
  {
    "userId": "rep-001",
    "leadId": "lead-wb-001",
    "name": "Alex Petrov",
    "company": "Weights & Biases",
    "title": "Senior Engineering Manager",
    "email": "apetrov@wandb.com",
    "linkedInUrl": "https://linkedin.com/in/alexpetrov-wandb",
    "reason": "Tweeted frustration about 2-day developer onboarding process",
    "score": 74,
    "status": "contacted",
    "touchpoints": [
      { "channel": "linkedin", "date": "2025-01-03T10:00:00Z", "notes": "Engaged with his tweet, sent DM about onboarding automation", "status": "no-response" },
      { "channel": "email", "date": "2025-01-08T09:00:00Z", "notes": "Sent comparison: 2-day vs 10-min onboarding with Cloud IDE", "status": "pending" }
    ],
    "lastContactedAt": "2025-01-08T09:00:00Z",
    "createdAt": "2025-01-03T10:15:00Z",
    "updatedAt": "2025-01-08T09:05:00Z"
  }
]
```

### Intent Signals

```json
[
  {
    "companyName": "Equinix",
    "weekDate": "2025-01-06",
    "signalType": "job-posting",
    "strength": "high",
    "score": 82,
    "source": "LinkedIn Jobs",
    "description": "Posted 8 roles for 'Platform Engineer' mentioning Kubernetes, Terraform, and developer experience",
    "relatedKeywords": ["kubernetes", "developer-experience", "platform-engineering", "terraform"],
    "detectedAt": "2025-01-07T06:00:00Z",
    "expiresAt": "2025-02-07T06:00:00Z",
    "ttl": 1738908000
  },
  {
    "companyName": "CoreWeave",
    "weekDate": "2025-01-06",
    "signalType": "hiring-surge",
    "strength": "critical",
    "score": 95,
    "source": "Glassdoor + LinkedIn",
    "description": "30 new ML Engineer postings in 7 days. All mention GPU cluster access and remote-first.",
    "relatedKeywords": ["gpu", "ml-engineer", "remote", "cloud-development"],
    "detectedAt": "2025-01-08T08:00:00Z",
    "expiresAt": "2025-01-22T08:00:00Z",
    "ttl": 1737532800
  },
  {
    "companyName": "Together AI",
    "weekDate": "2025-01-06",
    "signalType": "funding",
    "strength": "critical",
    "score": 98,
    "source": "TechCrunch",
    "description": "Closed $450M Series A. Plans to triple engineering headcount from 40 to 120.",
    "relatedKeywords": ["series-a", "scaling", "hiring", "ai-infrastructure"],
    "detectedAt": "2025-01-06T12:00:00Z",
    "expiresAt": "2025-04-06T12:00:00Z",
    "ttl": 1743944400
  },
  {
    "companyName": "Crusoe Energy",
    "weekDate": "2025-01-06",
    "signalType": "job-posting",
    "strength": "high",
    "score": 78,
    "source": "Indeed + Company Careers",
    "description": "15 Kubernetes and infrastructure roles posted. Building new GPU data centers.",
    "relatedKeywords": ["kubernetes", "infrastructure", "gpu", "data-center"],
    "detectedAt": "2025-01-06T14:00:00Z",
    "expiresAt": "2025-02-06T14:00:00Z",
    "ttl": 1738850400
  },
  {
    "companyName": "Scale AI",
    "weekDate": "2025-01-06",
    "signalType": "vendor-eval",
    "strength": "high",
    "score": 85,
    "source": "G2 + Internal Champion",
    "description": "Security team reviewing cloud development environment vendors for FedRAMP compliance.",
    "relatedKeywords": ["fedramp", "security", "vdi", "air-gapped", "compliance"],
    "detectedAt": "2025-01-09T10:00:00Z",
    "expiresAt": "2025-02-09T10:00:00Z",
    "ttl": 1739095200
  }
]
```

---

## 3. DynamoDB Table Schemas

### Prospects Table

| Attribute | Type | Role |
|-----------|------|------|
| `userId` | String | Partition Key (PK) |
| `companyName` | String | Sort Key (SK) |
| `dealCount` | Number | — |
| `stage` | String | — |
| `estimatedACV` | Number | — |
| `industry` | String | — |
| `territory` | String | — |
| `ownerEmail` | String | — |
| `tags` | List\<String\> | — |
| `notes` | String | — |
| `createdAt` | String | — |
| `updatedAt` | String | — |

**GSI-1: StageIndex**
- PK: `stage`
- SK: `updatedAt`
- Projection: ALL

**GSI-2: TerritoryIndex**
- PK: `territory`
- SK: `estimatedACV`
- Projection: ALL

---

### Leads Table

| Attribute | Type | Role |
|-----------|------|------|
| `userId` | String | Partition Key (PK) |
| `leadId` | String | Sort Key (SK) |
| `name` | String | — |
| `company` | String | — |
| `title` | String | — |
| `email` | String | — |
| `linkedInUrl` | String | — |
| `reason` | String | — |
| `score` | Number | — |
| `status` | String | — |
| `touchpoints` | List\<Map\> | — |
| `lastContactedAt` | String | — |
| `createdAt` | String | — |
| `updatedAt` | String | — |

**GSI-1: CompanyLeadsIndex**
- PK: `company`
- SK: `score`
- Projection: ALL

**GSI-2: StatusIndex**
- PK: `status`
- SK: `updatedAt`
- Projection: KEYS_ONLY + `name`, `company`, `score`

---

### IntentSignals Table

| Attribute | Type | Role |
|-----------|------|------|
| `companyName` | String | Partition Key (PK) |
| `weekDate` | String | Sort Key (SK) |
| `signalType` | String | — |
| `strength` | String | — |
| `score` | Number | — |
| `source` | String | — |
| `description` | String | — |
| `relatedKeywords` | List\<String\> | — |
| `detectedAt` | String | — |
| `expiresAt` | String | — |
| `ttl` | Number | TTL attribute (auto-delete expired signals) |

**GSI-1: SignalTypeIndex**
- PK: `signalType`
- SK: `score`
- Projection: ALL

**GSI-2: StrengthDateIndex**
- PK: `strength`
- SK: `detectedAt`
- Projection: ALL

**TTL Configuration:** Enabled on `ttl` attribute. Expired signals are removed automatically. Default TTL: 30 days for `job-posting`, 90 days for `funding`, 14 days for `hiring-surge`.

---

### Sessions Table

| Attribute | Type | Role |
|-----------|------|------|
| `sessionId` | String | Partition Key (PK) |
| `userId` | String | — |
| `startedAt` | String | — |
| `lastMessageAt` | String | — |
| `messageCount` | Number | — |
| `context` | Map | — |
| `messages` | List\<Map\> | — |
| `ttl` | Number | TTL attribute |

**GSI-1: UserSessionsIndex**
- PK: `userId`
- SK: `startedAt`
- Projection: KEYS_ONLY + `lastMessageAt`, `messageCount`

**TTL Configuration:** Sessions expire after 24 hours of inactivity. `ttl` = `lastMessageAt` + 86400.

---

### AccountIntelligence Table

| Attribute | Type | Role |
|-----------|------|------|
| `companyName` | String | Partition Key (PK) |
| `industry` | String | — |
| `employeeCount` | Number | — |
| `annualRevenue` | Number | — |
| `techStack` | List\<String\> | — |
| `competitors` | List\<String\> | — |
| `recentNews` | List\<Map\> | — |
| `economicDrivers` | String | — |
| `zoominfo` | Map | — |
| `lastEnriched` | String | — |
| `updatedAt` | String | — |

**GSI-1: IndustryIndex**
- PK: `industry`
- SK: `employeeCount`
- Projection: ALL

---

## 4. OpenSearch Index Mappings

### Index: `sales-playbooks`

Used for RAG retrieval of sales strategies, objection handling, and competitive intelligence.

```json
{
  "mappings": {
    "properties": {
      "playbook_id": { "type": "keyword" },
      "title": { "type": "text", "analyzer": "english" },
      "category": { "type": "keyword" },
      "industry": { "type": "keyword" },
      "persona": { "type": "keyword" },
      "content": { "type": "text", "analyzer": "english" },
      "content_vector": {
        "type": "knn_vector",
        "dimension": 1536,
        "method": {
          "name": "hnsw",
          "space_type": "cosinesimil",
          "engine": "nmslib",
          "parameters": {
            "ef_construction": 512,
            "m": 16
          }
        }
      },
      "tags": { "type": "keyword" },
      "effectiveness_score": { "type": "float" },
      "last_updated": { "type": "date" },
      "created_by": { "type": "keyword" }
    }
  },
  "settings": {
    "index": {
      "knn": true,
      "number_of_shards": 2,
      "number_of_replicas": 1
    }
  }
}
```

### Index: `account-history`

Stores vectorized account interaction history for contextual retrieval during AI conversations.

```json
{
  "mappings": {
    "properties": {
      "entry_id": { "type": "keyword" },
      "company_name": { "type": "keyword" },
      "user_id": { "type": "keyword" },
      "entry_type": { "type": "keyword" },
      "date": { "type": "date" },
      "summary": { "type": "text", "analyzer": "english" },
      "summary_vector": {
        "type": "knn_vector",
        "dimension": 1536,
        "method": {
          "name": "hnsw",
          "space_type": "cosinesimil",
          "engine": "nmslib",
          "parameters": {
            "ef_construction": 512,
            "m": 16
          }
        }
      },
      "participants": { "type": "keyword" },
      "outcome": { "type": "keyword" },
      "next_steps": { "type": "text" },
      "sentiment": { "type": "keyword" },
      "deal_stage_at_time": { "type": "keyword" }
    }
  },
  "settings": {
    "index": {
      "knn": true,
      "number_of_shards": 2,
      "number_of_replicas": 1
    }
  }
}
```

### Index: `intent-signals-search`

Full-text and vector search over aggregated intent signals for pattern detection.

```json
{
  "mappings": {
    "properties": {
      "signal_id": { "type": "keyword" },
      "company_name": { "type": "keyword" },
      "week_date": { "type": "date" },
      "signal_type": { "type": "keyword" },
      "strength": { "type": "keyword" },
      "score": { "type": "integer" },
      "description": { "type": "text", "analyzer": "english" },
      "description_vector": {
        "type": "knn_vector",
        "dimension": 1536,
        "method": {
          "name": "hnsw",
          "space_type": "cosinesimil",
          "engine": "nmslib",
          "parameters": {
            "ef_construction": 256,
            "m": 16
          }
        }
      },
      "keywords": { "type": "keyword" },
      "source": { "type": "keyword" },
      "detected_at": { "type": "date" }
    }
  },
  "settings": {
    "index": {
      "knn": true,
      "number_of_shards": 1,
      "number_of_replicas": 1
    }
  }
}
```

---

## 5. Validation Rules

### Field Constraints

| Field | Rule | Error Code |
|-------|------|------------|
| `userId` | `/^rep-\d{3,6}$/` | `ERR_INVALID_USER_ID` |
| `leadId` | `/^lead-[a-z]{2,4}-\d{3}$/` | `ERR_INVALID_LEAD_ID` |
| `sessionId` | `/^sess-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/` | `ERR_INVALID_SESSION_ID` |
| `email` | `/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/` | `ERR_INVALID_EMAIL` |
| `companyName` | 1–100 characters, non-empty | `ERR_INVALID_COMPANY_NAME` |
| `score` (Lead) | Integer 0–100 | `ERR_SCORE_OUT_OF_RANGE` |
| `confidence` (Recommendation) | Float 0.0–1.0 | `ERR_CONFIDENCE_OUT_OF_RANGE` |
| `estimatedACV` | Positive integer, max 10,000,000 | `ERR_INVALID_ACV` |
| `stage` | One of: `identified`, `qualified`, `engaged`, `negotiating`, `closed-won`, `closed-lost` | `ERR_INVALID_STAGE` |
| `status` (Lead) | One of: `new`, `contacted`, `responded`, `meeting-scheduled`, `opportunity`, `disqualified` | `ERR_INVALID_LEAD_STATUS` |
| `channel` (TouchPoint) | One of: `email`, `linkedin`, `phone`, `meeting`, `event`, `slack`, `nooks` | `ERR_INVALID_CHANNEL` |
| `strength` (Signal) | One of: `low`, `medium`, `high`, `critical` | `ERR_INVALID_STRENGTH` |
| `weekDate` | `/^\d{4}-\d{2}-\d{2}$/` (must be a Monday) | `ERR_INVALID_WEEK_DATE` |
| `linkedInUrl` | `/^https:\/\/linkedin\.com\/in\/[\w-]+$/` | `ERR_INVALID_LINKEDIN_URL` |
| `touchpoints` | Max 50 per lead | `ERR_TOO_MANY_TOUCHPOINTS` |
| `messages` (Session) | Max 200 per session | `ERR_SESSION_MESSAGE_LIMIT` |
| `tags` | Max 20, each 1–50 characters | `ERR_INVALID_TAGS` |

### Business Rules

| Rule | Description | Error Code |
|------|-------------|------------|
| Duplicate prospect | Cannot create two prospects with same `userId` + `companyName` | `ERR_DUPLICATE_PROSPECT` |
| Stage regression | Cannot move from `closed-won` back to `identified` | `ERR_INVALID_STAGE_TRANSITION` |
| Score auto-decay | Lead scores decay by 2 points/week if no touchpoint added | N/A (background job) |
| Signal dedup | Same `companyName` + `weekDate` + `signalType` cannot be inserted twice | `ERR_DUPLICATE_SIGNAL` |
| Stale lead alert | Leads with `lastContactedAt` > 14 days trigger a notification | N/A (background job) |

---

## 6. Data Freshness SLAs

| Data Type | Refresh Frequency | Staleness Threshold | Source |
|-----------|-------------------|---------------------|--------|
| Intent Signals | Every 6 hours | 24 hours | Job postings, news APIs, G2, TrustRadius |
| Lead Scores | Real-time (on touchpoint creation) + daily batch recalc | 1 hour | Internal scoring engine |
| Account Intelligence | Weekly enrichment | 7 days | ZoomInfo, Clearbit, LinkedIn |
| Prospect Stage | Real-time (user-driven) | N/A | Manual + CRM sync |
| Outreach Recommendations | Generated on-demand + nightly batch | 12 hours | AI engine (Bedrock) |
| Session Context | Real-time | N/A (TTL-based expiry at 24h) | Conversation agent |
| Weekly Reports | Generated every Monday 06:00 UTC | 7 days | Aggregation pipeline |
| OpenSearch Vectors | Indexed within 15 minutes of source update | 30 minutes | DynamoDB Streams → Lambda → OpenSearch |
| Playbook Content | On publish (manual) | N/A | Sales enablement team |

### Consistency Model

- **DynamoDB:** Eventually consistent reads by default. Strongly consistent reads used for:
  - Lead status transitions
  - Prospect stage updates
  - Session message appends (conditional writes with version checks)

- **OpenSearch:** Near-real-time (NRT) indexing with refresh interval of 1 second. Vectors are available for search within 15 minutes of DynamoDB write via Streams pipeline.

- **Cross-service:** DynamoDB is the source of truth. OpenSearch is a read-optimized projection. In case of divergence, DynamoDB wins and a reconciliation job runs every 4 hours.

---

## 7. Access Patterns Summary

| Access Pattern | Table | Key Condition |
|----------------|-------|---------------|
| Get all prospects for a user | Prospects | PK = `userId` |
| Get prospect by company | Prospects | PK = `userId`, SK = `companyName` |
| List prospects by stage | Prospects (GSI-1) | PK = `stage`, SK between dates |
| Get leads for a user sorted by score | Leads | PK = `userId` (+ client-side sort or GSI) |
| Get all leads for a company | Leads (GSI-1) | PK = `company` |
| Get intent signals for company (last 4 weeks) | IntentSignals | PK = `companyName`, SK >= 4-weeks-ago |
| Get critical signals this week | IntentSignals (GSI-2) | PK = `critical`, SK = this week |
| Load conversation session | Sessions | PK = `sessionId` |
| Get user's recent sessions | Sessions (GSI-1) | PK = `userId`, SK descending |
| Get account intelligence | AccountIntelligence | PK = `companyName` |
| Semantic search: find similar deals | OpenSearch `account-history` | kNN on `summary_vector` |
| RAG: retrieve relevant playbook | OpenSearch `sales-playbooks` | kNN on `content_vector` + filter by `industry` |

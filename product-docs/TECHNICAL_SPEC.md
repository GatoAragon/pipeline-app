# Pipeline CRM Agent — Technical Architecture Specification

> Version 1.0 · Last Updated: 2025-01-15

---

## Table of Contents

1. [System Architecture](#1-system-architecture)
2. [Multi-Agent Design](#2-multi-agent-design)
3. [Agent Specifications](#3-agent-specifications)
4. [Action Group API Specs](#4-action-group-api-specs)
5. [Knowledge Base Configuration](#5-knowledge-base-configuration)
6. [Infrastructure](#6-infrastructure)
7. [Frontend Architecture](#7-frontend-architecture)
8. [Data Flow Diagrams](#8-data-flow-diagrams)
9. [Security](#9-security)
10. [Observability](#10-observability)
11. [Cost Optimization](#11-cost-optimization)
12. [Deployment](#12-deployment)
13. [Project Structure](#13-project-structure)

---

## 1. System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│                              PRESENTATION LAYER                                      │
│                                                                                     │
│   ┌─────────────────────────────────────────────────────────────────────────────┐   │
│   │  React 18 SPA (Vite + TailwindCSS)                                          │   │
│   │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐  │   │
│   │  │Dashboard │ │Prospects │ │ Intent   │ │  Lead    │ │  Agent Chat      │  │   │
│   │  │  View    │ │  Panel   │ │ Signals  │ │ Scoring  │ │  Interface       │  │   │
│   │  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────────────┘  │   │
│   └─────────────────────────────────────────────────────────────────────────────┘   │
│                                      │                                               │
│                          CloudFront Distribution                                     │
│                          (S3 Origin, OAC, TLS 1.3)                                  │
└──────────────────────────────────────┼──────────────────────────────────────────────┘
                                       │
┌──────────────────────────────────────┼──────────────────────────────────────────────┐
│                              API LAYER                                               │
│                                      │                                               │
│   ┌──────────────────────────────────┼──────────────────────────────────────────┐   │
│   │          API Gateway (REST + WebSocket)                                      │   │
│   │   ┌───────────┐  ┌────────────┐  ┌────────────┐  ┌──────────────────────┐  │   │
│   │   │  /api/v1  │  │ /ws/agent  │  │  Cognito   │  │  Usage Plans &       │  │   │
│   │   │  REST     │  │ WebSocket  │  │  Authorizer│  │  Throttling          │  │   │
│   │   └─────┬─────┘  └──────┬─────┘  └────────────┘  └──────────────────────┘  │   │
│   └─────────┼────────────────┼──────────────────────────────────────────────────┘   │
└─────────────┼────────────────┼──────────────────────────────────────────────────────┘
              │                │
┌─────────────┼────────────────┼──────────────────────────────────────────────────────┐
│             │  COMPUTE LAYER │                                                       │
│   ┌─────────▼────────┐  ┌───▼────────────┐  ┌────────────────────────────────────┐ │
│   │  Lambda Functions │  │  Lambda WS     │  │  Step Functions                    │ │
│   │  (Python 3.12)    │  │  Handler       │  │  (Async Orchestration)             │ │
│   │  ┌─────────────┐  │  └───┬────────────┘  └────────────────────────────────────┘ │
│   │  │ prospects   │  │      │                                                       │
│   │  │ intents     │  │      │                                                       │
│   │  │ scoring     │  │      │                                                       │
│   │  │ outreach    │  │      │                                                       │
│   │  │ agent_invoke│  │      │                                                       │
│   │  └─────────────┘  │      │                                                       │
│   └────────┬───────────┘      │                                                       │
└────────────┼──────────────────┼───────────────────────────────────────────────────────┘
             │                  │
┌────────────┼──────────────────┼───────────────────────────────────────────────────────┐
│            │   AI/ML LAYER    │                                                       │
│   ┌────────▼──────────────────▼────────────────────────────────────────────────────┐ │
│   │              AWS Bedrock AgentCore                                               │ │
│   │   ┌────────────────────────────────────────────────────────────────────────┐   │ │
│   │   │  SUPERVISOR AGENT (Claude Sonnet 4)                                    │   │ │
│   │   │   ├── Prospect Intelligence Agent (Claude Haiku)                       │   │ │
│   │   │   ├── Intent Analytics Agent (Claude Haiku)                            │   │ │
│   │   │   ├── Lead Scoring Agent (Claude Sonnet 4)                             │   │ │
│   │   │   └── Outreach Agent (Claude Sonnet 4)                                 │   │ │
│   │   └────────────────────────────────────────────────────────────────────────┘   │ │
│   │                                                                                 │ │
│   │   ┌─────────────────────┐  ┌─────────────────────┐  ┌──────────────────────┐  │ │
│   │   │  Knowledge Bases    │  │  Guardrails          │  │  Bedrock Embeddings  │  │ │
│   │   │  (OpenSearch Sls)   │  │  (Content Filter)    │  │  (Titan V2)          │  │ │
│   │   └─────────────────────┘  └─────────────────────┘  └──────────────────────┘  │ │
│   └─────────────────────────────────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────────────────────────┘
             │
┌────────────┼──────────────────────────────────────────────────────────────────────────┐
│            │   DATA LAYER                                                             │
│   ┌────────▼───────────┐  ┌─────────────────────┐  ┌──────────────────────────────┐ │
│   │  DynamoDB Tables   │  │  S3 Buckets          │  │  OpenSearch Serverless       │ │
│   │  ┌──────────────┐  │  │  ┌───────────────┐   │  │  (Vector Store)              │ │
│   │  │ Prospects    │  │  │  │ Playbooks     │   │  │                              │ │
│   │  │ Leads        │  │  │  │ Dossiers      │   │  │                              │ │
│   │  │ IntentSignals│  │  │  │ Attachments   │   │  │                              │ │
│   │  │ Sessions     │  │  │  └───────────────┘   │  │                              │ │
│   │  │ AuditLog     │  │  │                      │  │                              │ │
│   │  └──────────────┘  │  └─────────────────────┘  └──────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────────────────────────┘
```

### Layer Summary

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Presentation | React 18 + Vite + TailwindCSS | User interface for CRM operations and agent chat |
| CDN | CloudFront + S3 | Static asset hosting with edge caching |
| API | API Gateway (REST v1 + WebSocket) | Request routing, auth, rate limiting |
| Compute | AWS Lambda (Python 3.12) | Business logic, agent invocation |
| AI/ML | Bedrock AgentCore + Knowledge Bases | Multi-agent reasoning, RAG |
| Data | DynamoDB + S3 + OpenSearch Serverless | Structured data, documents, vector search |
| Auth | Amazon Cognito | User pools, JWT tokens, MFA |

---

## 2. Multi-Agent Design

### 2.1 Supervisor Architecture

The system uses a **hierarchical multi-agent** pattern where a Supervisor agent routes tasks to specialized sub-agents based on intent classification.

```
                    ┌─────────────────────────┐
                    │     USER REQUEST         │
                    └───────────┬─────────────┘
                                │
                    ┌───────────▼─────────────┐
                    │   SUPERVISOR AGENT       │
                    │   (Claude Sonnet 4)      │
                    │                          │
                    │   • Intent Classification│
                    │   • Task Decomposition   │
                    │   • Result Synthesis     │
                    │   • Conversation Memory  │
                    └───┬────┬────┬────┬──────┘
                        │    │    │    │
          ┌─────────────┘    │    │    └─────────────┐
          │                  │    │                   │
┌─────────▼──────┐ ┌────────▼───┐│┌─────────────┐ ┌─▼──────────────┐
│  Prospect      │ │  Intent    │││  Lead        │ │  Outreach      │
│  Intelligence  │ │  Analytics ││└► Scoring     │ │  Agent         │
│  Agent         │ │  Agent     ││   Agent       │ │                │
│  (Haiku)       │ │  (Haiku)   ││   (Sonnet 4) │ │  (Sonnet 4)    │
└────────────────┘ └────────────┘│└─────────────┘ └────────────────┘
                                 │
                    (parallel execution when independent)
```

### 2.2 Routing Logic

The Supervisor classifies incoming requests into one of four routing categories:

| Category | Trigger Patterns | Routed To |
|----------|-----------------|-----------|
| `PROSPECT_INTEL` | "tell me about", "research", "company info" | Prospect Intelligence Agent |
| `INTENT_ANALYSIS` | "buying signals", "engagement", "website visits" | Intent Analytics Agent |
| `LEAD_SCORING` | "score", "qualify", "prioritize", "rank" | Lead Scoring Agent |
| `OUTREACH` | "draft email", "follow-up", "messaging", "sequence" | Outreach Agent |
| `MULTI` | Complex queries spanning multiple domains | Parallel dispatch + synthesis |

### 2.3 Collaboration Patterns

**Sequential Chain**: Lead Scoring Agent requests prospect data from Prospect Intelligence Agent before computing a score.

**Parallel Fan-Out**: Supervisor dispatches to multiple agents simultaneously when tasks are independent (e.g., "Give me a prospect summary and draft an email").

**Context Sharing**: Agents share context via a DynamoDB `Sessions` table keyed by `session_id`, allowing downstream agents to access upstream outputs without redundant computation.

```python
# Collaboration context schema
{
    "session_id": "sess_abc123",
    "turn_id": 3,
    "agent_outputs": {
        "prospect_intelligence": { "company": "Acme Corp", "revenue": "$50M", ... },
        "intent_analytics": { "score": 78, "signals": [...] },
        "lead_scoring": { "grade": "A", "factors": [...] }
    },
    "ttl": 1705363200  # 24-hour expiry
}
```

---

## 3. Agent Specifications

### 3.1 Supervisor Agent

| Property | Value |
|----------|-------|
| **Model** | `anthropic.claude-sonnet-4-20250514-v1:0` |
| **Role** | Orchestrator — routes, decomposes, synthesizes |
| **Max Tokens** | 4096 |
| **Temperature** | 0.1 |
| **Tools** | `route_to_agent`, `retrieve_session_context`, `synthesize_results` |

**System Prompt Outline:**
```
You are the Pipeline CRM Supervisor Agent. Your responsibilities:
1. Classify the user's intent into one or more categories: PROSPECT_INTEL, INTENT_ANALYSIS, LEAD_SCORING, OUTREACH.
2. Decompose complex queries into sub-tasks for specialized agents.
3. Route sub-tasks to the appropriate agent(s).
4. Synthesize results from sub-agents into a coherent, actionable response.
5. Maintain conversation context across turns.

Rules:
- Never fabricate prospect data — always delegate to Prospect Intelligence.
- For scoring, always ensure fresh intent signals are fetched first.
- Prefer parallel execution when sub-tasks are independent.
- Cite sources from Knowledge Base retrievals.
```

### 3.2 Prospect Intelligence Agent

| Property | Value |
|----------|-------|
| **Model** | `anthropic.claude-haiku-3-20240307-v1:0` |
| **Role** | Prospect/company research and enrichment |
| **Max Tokens** | 2048 |
| **Temperature** | 0.0 |
| **Tools** | `lookup_prospect`, `enrich_company`, `search_knowledge_base` |
| **Knowledge Base** | Sales Playbooks KB (RAG retrieval) |

**System Prompt Outline:**
```
You are the Prospect Intelligence Agent. You research companies and contacts
to provide actionable intelligence for the sales team.

Capabilities:
- Look up prospect records in the CRM database.
- Enrich company data with firmographic details (industry, revenue, headcount).
- Search sales playbooks for relevant account strategies.
- Compile account dossiers summarizing key decision-makers, tech stack, and pain points.

Output Format:
- Structured JSON for programmatic consumers.
- Natural language summaries when responding to the Supervisor.
```

### 3.3 Intent Analytics Agent

| Property | Value |
|----------|-------|
| **Model** | `anthropic.claude-haiku-3-20240307-v1:0` |
| **Role** | Analyze buyer intent signals and engagement patterns |
| **Max Tokens** | 2048 |
| **Temperature** | 0.0 |
| **Tools** | `query_intent_signals`, `compute_engagement_score`, `get_signal_timeline` |

**System Prompt Outline:**
```
You are the Intent Analytics Agent. You analyze buying signals and engagement
data to surface accounts showing purchase intent.

Signal Types You Track:
- Website visits (page views, time-on-site, pricing page hits)
- Content downloads (whitepapers, case studies)
- Email engagement (opens, clicks, replies)
- Meeting requests and demo bookings
- Social engagement (LinkedIn interactions)

Your analysis should:
- Identify trending accounts (increasing engagement velocity)
- Flag high-intent actions (pricing page visits, competitor comparisons)
- Provide a 0-100 engagement score with explainable factors
```

### 3.4 Lead Scoring Agent

| Property | Value |
|----------|-------|
| **Model** | `anthropic.claude-sonnet-4-20250514-v1:0` |
| **Role** | Multi-factor lead scoring and qualification |
| **Max Tokens** | 4096 |
| **Temperature** | 0.2 |
| **Tools** | `score_lead`, `get_scoring_model`, `compare_to_icp`, `retrieve_historical_wins` |
| **Knowledge Base** | Sales Playbooks KB (ICP definitions, win/loss patterns) |

**System Prompt Outline:**
```
You are the Lead Scoring Agent. You evaluate leads using a multi-factor model
combining firmographic fit, behavioral signals, and engagement data.

Scoring Model (weighted factors):
- ICP Fit (30%): Industry, revenue, headcount, tech stack alignment
- Engagement Score (25%): Behavioral signals from Intent Analytics
- Champion Presence (20%): Identified decision-maker engagement
- Budget Signals (15%): Fiscal year timing, funding events
- Competitive Landscape (10%): Active vendor evaluations

Output: Letter grade (A/B/C/D) with numeric score (0-100) and factor breakdown.
Use Claude Sonnet for nuanced reasoning about qualification criteria.
```

### 3.5 Outreach Agent

| Property | Value |
|----------|-------|
| **Model** | `anthropic.claude-sonnet-4-20250514-v1:0` |
| **Role** | Generate personalized outreach content |
| **Max Tokens** | 4096 |
| **Temperature** | 0.7 |
| **Tools** | `generate_email`, `create_sequence`, `personalize_template`, `search_knowledge_base` |
| **Knowledge Base** | Sales Playbooks KB (messaging frameworks, objection handling) |

**System Prompt Outline:**
```
You are the Outreach Agent. You craft highly personalized sales communications
using prospect intelligence, intent signals, and proven messaging frameworks.

Capabilities:
- Draft cold outreach emails tailored to prospect pain points
- Create multi-touch sequences (email, LinkedIn, phone scripts)
- Personalize templates using prospect/company context
- Apply messaging frameworks from the sales playbook (MEDDPICC, Challenger, etc.)

Guidelines:
- Keep emails under 150 words for cold outreach
- Lead with value, not product features
- Reference specific prospect context (recent funding, job changes, tech adoption)
- A/B test subject lines when generating sequences
- Never include pricing without explicit approval
```

---

## 4. Action Group API Specs

### 4.1 Prospect Lookup API

```yaml
openapi: "3.0.3"
info:
  title: Pipeline CRM - Prospect Lookup API
  version: "1.0.0"
  description: Action Group API for prospect and company research
paths:
  /prospects/{prospect_id}:
    get:
      operationId: getProspect
      summary: Retrieve a prospect record by ID
      parameters:
        - name: prospect_id
          in: path
          required: true
          schema:
            type: string
            pattern: "^prs_[a-z0-9]{12}$"
      responses:
        "200":
          description: Prospect record
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Prospect"
        "404":
          description: Prospect not found

  /prospects/search:
    post:
      operationId: searchProspects
      summary: Search prospects by criteria
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                company_name:
                  type: string
                industry:
                  type: string
                  enum: [technology, healthcare, finance, manufacturing, retail, other]
                revenue_min:
                  type: integer
                revenue_max:
                  type: integer
                headcount_min:
                  type: integer
                headcount_max:
                  type: integer
                limit:
                  type: integer
                  default: 20
                  maximum: 100
      responses:
        "200":
          description: Search results
          content:
            application/json:
              schema:
                type: object
                properties:
                  results:
                    type: array
                    items:
                      $ref: "#/components/schemas/Prospect"
                  total_count:
                    type: integer

  /companies/{company_id}/enrich:
    post:
      operationId: enrichCompany
      summary: Enrich a company record with firmographic data
      parameters:
        - name: company_id
          in: path
          required: true
          schema:
            type: string
      responses:
        "200":
          description: Enriched company data
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/CompanyEnrichment"

components:
  schemas:
    Prospect:
      type: object
      properties:
        prospect_id:
          type: string
        first_name:
          type: string
        last_name:
          type: string
        email:
          type: string
          format: email
        title:
          type: string
        company_id:
          type: string
        company_name:
          type: string
        industry:
          type: string
        revenue:
          type: integer
        headcount:
          type: integer
        linkedin_url:
          type: string
          format: uri
        last_activity_date:
          type: string
          format: date-time
        tags:
          type: array
          items:
            type: string
      required: [prospect_id, first_name, last_name, company_name]

    CompanyEnrichment:
      type: object
      properties:
        company_id:
          type: string
        name:
          type: string
        domain:
          type: string
        industry:
          type: string
        sub_industry:
          type: string
        revenue_range:
          type: string
        employee_count:
          type: integer
        tech_stack:
          type: array
          items:
            type: string
        funding_total:
          type: integer
        last_funding_date:
          type: string
          format: date
        decision_makers:
          type: array
          items:
            type: object
            properties:
              name:
                type: string
              title:
                type: string
              linkedin_url:
                type: string
```

### 4.2 Intent Analysis API

```yaml
openapi: "3.0.3"
info:
  title: Pipeline CRM - Intent Analysis API
  version: "1.0.0"
  description: Action Group API for buyer intent signal analysis
paths:
  /intent/signals:
    get:
      operationId: getIntentSignals
      summary: Retrieve intent signals for a prospect or account
      parameters:
        - name: prospect_id
          in: query
          schema:
            type: string
        - name: company_id
          in: query
          schema:
            type: string
        - name: signal_type
          in: query
          schema:
            type: string
            enum: [page_view, content_download, email_engagement, meeting_request, social_interaction]
        - name: date_from
          in: query
          schema:
            type: string
            format: date
        - name: date_to
          in: query
          schema:
            type: string
            format: date
        - name: limit:
          in: query
          schema:
            type: integer
            default: 50
      responses:
        "200":
          description: Intent signals list
          content:
            application/json:
              schema:
                type: object
                properties:
                  signals:
                    type: array
                    items:
                      $ref: "#/components/schemas/IntentSignal"
                  summary:
                    $ref: "#/components/schemas/IntentSummary"

  /intent/score/{entity_id}:
    get:
      operationId: getEngagementScore
      summary: Compute engagement score for a prospect or company
      parameters:
        - name: entity_id
          in: path
          required: true
          schema:
            type: string
        - name: entity_type
          in: query
          required: true
          schema:
            type: string
            enum: [prospect, company]
      responses:
        "200":
          description: Engagement score with breakdown
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/EngagementScore"

  /intent/timeline/{entity_id}:
    get:
      operationId: getSignalTimeline
      summary: Get a chronological timeline of all signals
      parameters:
        - name: entity_id
          in: path
          required: true
          schema:
            type: string
        - name: days:
          in: query
          schema:
            type: integer
            default: 30
      responses:
        "200":
          description: Signal timeline
          content:
            application/json:
              schema:
                type: object
                properties:
                  timeline:
                    type: array
                    items:
                      $ref: "#/components/schemas/TimelineEvent"

components:
  schemas:
    IntentSignal:
      type: object
      properties:
        signal_id:
          type: string
        prospect_id:
          type: string
        company_id:
          type: string
        signal_type:
          type: string
        signal_source:
          type: string
        signal_value:
          type: string
        weight:
          type: number
          format: float
        timestamp:
          type: string
          format: date-time
        metadata:
          type: object
          additionalProperties: true

    IntentSummary:
      type: object
      properties:
        total_signals:
          type: integer
        high_intent_signals:
          type: integer
        trending_direction:
          type: string
          enum: [increasing, stable, decreasing]
        top_signal_types:
          type: array
          items:
            type: object
            properties:
              type:
                type: string
              count:
                type: integer

    EngagementScore:
      type: object
      properties:
        entity_id:
          type: string
        score:
          type: integer
          minimum: 0
          maximum: 100
        grade:
          type: string
          enum: [hot, warm, cool, cold]
        factors:
          type: array
          items:
            type: object
            properties:
              factor:
                type: string
              weight:
                type: number
              value:
                type: number
              contribution:
                type: number
        computed_at:
          type: string
          format: date-time

    TimelineEvent:
      type: object
      properties:
        timestamp:
          type: string
          format: date-time
        event_type:
          type: string
        description:
          type: string
        score_impact:
          type: number
```

### 4.3 Lead Scoring API

```yaml
openapi: "3.0.3"
info:
  title: Pipeline CRM - Lead Scoring API
  version: "1.0.0"
  description: Action Group API for multi-factor lead scoring
paths:
  /leads/{lead_id}/score:
    post:
      operationId: scoreLead
      summary: Compute or refresh lead score
      parameters:
        - name: lead_id
          in: path
          required: true
          schema:
            type: string
      requestBody:
        content:
          application/json:
            schema:
              type: object
              properties:
                force_refresh:
                  type: boolean
                  default: false
                include_reasoning:
                  type: boolean
                  default: true
      responses:
        "200":
          description: Lead score result
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/LeadScore"

  /leads/rank:
    post:
      operationId: rankLeads
      summary: Rank a list of leads by score
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                lead_ids:
                  type: array
                  items:
                    type: string
                  maxItems: 50
                sort_by:
                  type: string
                  enum: [overall_score, icp_fit, engagement, recency]
                  default: overall_score
      responses:
        "200":
          description: Ranked leads
          content:
            application/json:
              schema:
                type: object
                properties:
                  ranked_leads:
                    type: array
                    items:
                      $ref: "#/components/schemas/LeadScore"

  /leads/icp-comparison/{lead_id}:
    get:
      operationId: compareToICP
      summary: Compare a lead to the Ideal Customer Profile
      parameters:
        - name: lead_id
          in: path
          required: true
          schema:
            type: string
      responses:
        "200":
          description: ICP comparison result
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/ICPComparison"

components:
  schemas:
    LeadScore:
      type: object
      properties:
        lead_id:
          type: string
        overall_score:
          type: integer
          minimum: 0
          maximum: 100
        grade:
          type: string
          enum: [A, B, C, D]
        factors:
          type: object
          properties:
            icp_fit:
              type: object
              properties:
                score:
                  type: integer
                weight:
                  type: number
                details:
                  type: string
            engagement:
              type: object
              properties:
                score:
                  type: integer
                weight:
                  type: number
                details:
                  type: string
            champion_presence:
              type: object
              properties:
                score:
                  type: integer
                weight:
                  type: number
                details:
                  type: string
            budget_signals:
              type: object
              properties:
                score:
                  type: integer
                weight:
                  type: number
                details:
                  type: string
            competitive_landscape:
              type: object
              properties:
                score:
                  type: integer
                weight:
                  type: number
                details:
                  type: string
        reasoning:
          type: string
        recommendation:
          type: string
          enum: [pursue_aggressively, nurture, deprioritize, disqualify]
        scored_at:
          type: string
          format: date-time

    ICPComparison:
      type: object
      properties:
        lead_id:
          type: string
        icp_match_percentage:
          type: integer
        matching_criteria:
          type: array
          items:
            type: string
        missing_criteria:
          type: array
          items:
            type: string
        disqualifying_factors:
          type: array
          items:
            type: string
```

### 4.4 Outreach Generation API

```yaml
openapi: "3.0.3"
info:
  title: Pipeline CRM - Outreach Generation API
  version: "1.0.0"
  description: Action Group API for personalized outreach content generation
paths:
  /outreach/email:
    post:
      operationId: generateEmail
      summary: Generate a personalized outreach email
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                prospect_id:
                  type: string
                email_type:
                  type: string
                  enum: [cold_outreach, follow_up, break_up, re_engagement, intro_referral]
                tone:
                  type: string
                  enum: [professional, casual, executive, technical]
                  default: professional
                value_proposition:
                  type: string
                context_notes:
                  type: string
                max_words:
                  type: integer
                  default: 150
              required: [prospect_id, email_type]
      responses:
        "200":
          description: Generated email
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/GeneratedEmail"

  /outreach/sequence:
    post:
      operationId: createSequence
      summary: Create a multi-touch outreach sequence
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                prospect_id:
                  type: string
                sequence_length:
                  type: integer
                  minimum: 3
                  maximum: 8
                  default: 5
                channels:
                  type: array
                  items:
                    type: string
                    enum: [email, linkedin, phone]
                cadence_days:
                  type: array
                  items:
                    type: integer
                  description: "Days between touches, e.g. [0, 3, 5, 7, 14]"
                messaging_framework:
                  type: string
                  enum: [challenger, meddpicc, value_selling, spin]
              required: [prospect_id]
      responses:
        "200":
          description: Generated sequence
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/OutreachSequence"

components:
  schemas:
    GeneratedEmail:
      type: object
      properties:
        subject_lines:
          type: array
          items:
            type: string
          minItems: 2
          maxItems: 3
        body:
          type: string
        call_to_action:
          type: string
        personalization_tokens:
          type: array
          items:
            type: object
            properties:
              token:
                type: string
              value:
                type: string
              source:
                type: string

    OutreachSequence:
      type: object
      properties:
        sequence_id:
          type: string
        prospect_id:
          type: string
        touches:
          type: array
          items:
            type: object
            properties:
              step:
                type: integer
              channel:
                type: string
              day:
                type: integer
              subject:
                type: string
              content:
                type: string
              goal:
                type: string
        total_duration_days:
          type: integer
```

---

## 5. Knowledge Base Configuration

### 5.1 Overview

| Setting | Value |
|---------|-------|
| **Embedding Model** | `amazon.titan-embed-text-v2:0` |
| **Vector Dimensions** | 1024 |
| **Vector Store** | Amazon OpenSearch Serverless |
| **Collection Type** | VECTORSEARCH |
| **Index Name** | `pipeline-crm-kb-index` |

### 5.2 Data Sources

| Source | S3 Path | Content Type |
|--------|---------|--------------|
| Sales Playbooks | `s3://pipeline-crm-docs/playbooks/` | Messaging frameworks, objection handling, discovery questions |
| Account Dossiers | `s3://pipeline-crm-docs/dossiers/` | Company research, competitive intel, account plans |
| ICP Definitions | `s3://pipeline-crm-docs/icp/` | Ideal customer profiles, persona definitions |
| Win/Loss Analysis | `s3://pipeline-crm-docs/analysis/` | Deal retrospectives, pattern analysis |
| Product Collateral | `s3://pipeline-crm-docs/collateral/` | Feature sheets, ROI calculators, case studies |

### 5.3 Chunking Strategy

```python
# Knowledge Base chunking configuration
chunking_configuration = {
    "chunkingStrategy": "FIXED_SIZE",
    "fixedSizeChunkingConfiguration": {
        "maxTokens": 512,
        "overlapPercentage": 20
    }
}
```

**Rationale:**
- **512 tokens** provides sufficient context for sales playbook passages while maintaining retrieval precision.
- **20% overlap** (≈102 tokens) ensures boundary content is captured in adjacent chunks.
- Fixed-size chunking is preferred over hierarchical for uniform document types (playbooks, dossiers).

### 5.4 Retrieval Configuration

```python
retrieval_configuration = {
    "vectorSearchConfiguration": {
        "numberOfResults": 5,
        "overrideSearchType": "HYBRID",  # Combines semantic + keyword
        "filter": {
            "andAll": [
                {
                    "equals": {
                        "key": "document_type",
                        "value": "playbook"
                    }
                }
            ]
        }
    }
}
```

### 5.5 Sync Schedule

- **Full sync**: Daily at 02:00 UTC via EventBridge scheduled rule
- **Incremental sync**: Triggered by S3 event notifications on new document uploads
- **Manual sync**: Available via CDK custom resource or console

---

## 6. Infrastructure

### 6.1 CDK Stack Overview

```typescript
// lib/pipeline-crm-stack.ts
import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as bedrock from 'aws-cdk-lib/aws-bedrock';
import { Construct } from 'constructs';

export class PipelineCrmStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // ─── Cognito User Pool ───────────────────────────────────────────
    const userPool = new cognito.UserPool(this, 'PipelineCrmUserPool', {
      userPoolName: 'pipeline-crm-users',
      selfSignUpEnabled: false,
      signInAliases: { email: true },
      autoVerify: { email: true },
      passwordPolicy: {
        minLength: 12,
        requireUppercase: true,
        requireDigits: true,
        requireSymbols: true,
      },
      mfa: cognito.Mfa.OPTIONAL,
      mfaSecondFactor: {
        sms: false,
        otp: true,
      },
      accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    const userPoolClient = userPool.addClient('WebClient', {
      authFlows: {
        userSrp: true,
        custom: true,
      },
      oAuth: {
        flows: { authorizationCodeGrant: true },
        scopes: [cognito.OAuthScope.OPENID, cognito.OAuthScope.PROFILE],
        callbackUrls: ['https://app.pipelinecrm.example.com/callback'],
      },
      accessTokenValidity: cdk.Duration.hours(1),
      idTokenValidity: cdk.Duration.hours(1),
      refreshTokenValidity: cdk.Duration.days(30),
    });

    // ─── DynamoDB Tables ─────────────────────────────────────────────
    const prospectsTable = new dynamodb.Table(this, 'ProspectsTable', {
      tableName: 'pipeline-crm-prospects',
      partitionKey: { name: 'prospect_id', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'company_id', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      pointInTimeRecovery: true,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    prospectsTable.addGlobalSecondaryIndex({
      indexName: 'gsi-company-name',
      partitionKey: { name: 'company_name', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'last_activity_date', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    const intentSignalsTable = new dynamodb.Table(this, 'IntentSignalsTable', {
      tableName: 'pipeline-crm-intent-signals',
      partitionKey: { name: 'entity_id', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'timestamp', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: 'ttl',
      pointInTimeRecovery: true,
    });

    const sessionsTable = new dynamodb.Table(this, 'SessionsTable', {
      tableName: 'pipeline-crm-sessions',
      partitionKey: { name: 'session_id', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'turn_id', type: dynamodb.AttributeType.NUMBER },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: 'ttl',
    });

    const leadsTable = new dynamodb.Table(this, 'LeadsTable', {
      tableName: 'pipeline-crm-leads',
      partitionKey: { name: 'lead_id', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      pointInTimeRecovery: true,
    });

    leadsTable.addGlobalSecondaryIndex({
      indexName: 'gsi-score-grade',
      partitionKey: { name: 'grade', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'overall_score', type: dynamodb.AttributeType.NUMBER },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // ─── S3 Buckets ─────────────────────────────────────────────────
    const docsBucket = new s3.Bucket(this, 'DocumentsBucket', {
      bucketName: 'pipeline-crm-docs',
      encryption: s3.BucketEncryption.S3_MANAGED,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      versioned: true,
      lifecycleRules: [{
        id: 'archive-old-versions',
        noncurrentVersionExpiration: cdk.Duration.days(90),
      }],
    });

    const frontendBucket = new s3.Bucket(this, 'FrontendBucket', {
      bucketName: 'pipeline-crm-frontend',
      encryption: s3.BucketEncryption.S3_MANAGED,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
    });

    // ─── Lambda Functions ────────────────────────────────────────────
    const lambdaLayer = new lambda.LayerVersion(this, 'SharedLayer', {
      code: lambda.Code.fromAsset('layers/shared'),
      compatibleRuntimes: [lambda.Runtime.PYTHON_3_12],
      description: 'Shared utilities: boto3 extensions, models, auth helpers',
    });

    const agentInvokeFn = new lambda.Function(this, 'AgentInvokeFunction', {
      functionName: 'pipeline-crm-agent-invoke',
      runtime: lambda.Runtime.PYTHON_3_12,
      handler: 'handlers.agent_invoke.handler',
      code: lambda.Code.fromAsset('lambda/'),
      memorySize: 1024,
      timeout: cdk.Duration.seconds(90),
      layers: [lambdaLayer],
      environment: {
        SUPERVISOR_AGENT_ID: 'PLACEHOLDER_AGENT_ID',
        SUPERVISOR_AGENT_ALIAS_ID: 'PLACEHOLDER_ALIAS_ID',
        SESSIONS_TABLE: sessionsTable.tableName,
        POWERTOOLS_SERVICE_NAME: 'pipeline-crm-agent',
        LOG_LEVEL: 'INFO',
      },
      tracing: lambda.Tracing.ACTIVE,
    });

    const prospectsFn = new lambda.Function(this, 'ProspectsFunction', {
      functionName: 'pipeline-crm-prospects',
      runtime: lambda.Runtime.PYTHON_3_12,
      handler: 'handlers.prospects.handler',
      code: lambda.Code.fromAsset('lambda/'),
      memorySize: 512,
      timeout: cdk.Duration.seconds(30),
      layers: [lambdaLayer],
      environment: {
        PROSPECTS_TABLE: prospectsTable.tableName,
        POWERTOOLS_SERVICE_NAME: 'pipeline-crm-prospects',
      },
      tracing: lambda.Tracing.ACTIVE,
    });

    // Grant permissions
    prospectsTable.grantReadWriteData(prospectsFn);
    sessionsTable.grantReadWriteData(agentInvokeFn);

    // ─── API Gateway ─────────────────────────────────────────────────
    const api = new apigateway.RestApi(this, 'PipelineCrmApi', {
      restApiName: 'Pipeline CRM API',
      description: 'REST API for Pipeline CRM Agent',
      deployOptions: {
        stageName: 'v1',
        tracingEnabled: true,
        metricsEnabled: true,
        loggingLevel: apigateway.MethodLoggingLevel.INFO,
        throttlingBurstLimit: 100,
        throttlingRateLimit: 50,
      },
      defaultCorsPreflightOptions: {
        allowOrigins: ['https://app.pipelinecrm.example.com'],
        allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
      },
    });

    const cognitoAuthorizer = new apigateway.CognitoUserPoolsAuthorizer(
      this, 'CognitoAuthorizer', { cognitoUserPools: [userPool] }
    );

    const prospectsResource = api.root.addResource('prospects');
    prospectsResource.addMethod('GET', new apigateway.LambdaIntegration(prospectsFn), {
      authorizer: cognitoAuthorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    // ─── CloudFront Distribution ─────────────────────────────────────
    const distribution = new cloudfront.Distribution(this, 'FrontendDistribution', {
      defaultBehavior: {
        origin: new cdk.aws_cloudfront_origins.S3BucketOrigin(frontendBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
      },
      defaultRootObject: 'index.html',
      errorResponses: [{
        httpStatus: 404,
        responseHttpStatus: 200,
        responsePagePath: '/index.html', // SPA routing
        ttl: cdk.Duration.minutes(5),
      }],
      minimumProtocolVersion: cloudfront.SecurityPolicyProtocol.TLS_V1_2_2021,
      httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
    });

    // ─── Outputs ─────────────────────────────────────────────────────
    new cdk.CfnOutput(this, 'ApiUrl', { value: api.url });
    new cdk.CfnOutput(this, 'DistributionUrl', { value: distribution.distributionDomainName });
    new cdk.CfnOutput(this, 'UserPoolId', { value: userPool.userPoolId });
    new cdk.CfnOutput(this, 'UserPoolClientId', { value: userPoolClient.userPoolClientId });
  }
}
```

### 6.2 IAM Roles

| Role | Principal | Permissions |
|------|-----------|-------------|
| `PipelineCrmAgentExecutionRole` | Bedrock Agent | `bedrock:InvokeModel`, `bedrock:Retrieve`, `s3:GetObject`, `dynamodb:*Item` |
| `PipelineCrmLambdaRole` | Lambda | `dynamodb:*`, `s3:*`, `bedrock:InvokeAgent`, `logs:*`, `xray:PutTraceSegments` |
| `PipelineCrmKBRole` | Bedrock KB | `s3:GetObject`, `aoss:APIAccessAll` |
| `PipelineCrmApiGatewayRole` | API Gateway | `lambda:InvokeFunction`, `logs:*` |

### 6.3 VPC Layout

The system is **VPC-less** for serverless-native operation. All services communicate via AWS service endpoints:
- Lambda functions use AWS SDK calls (no VPC attachment needed)
- DynamoDB, S3, Bedrock all accessible via public endpoints with IAM auth
- OpenSearch Serverless uses network policies (public access restricted to Bedrock KB role)

If VPC isolation is required for compliance:
```
VPC: 10.0.0.0/16
├── Private Subnet A (10.0.1.0/24) - Lambda ENIs
├── Private Subnet B (10.0.2.0/24) - Lambda ENIs
├── VPC Endpoints:
│   ├── com.amazonaws.region.dynamodb (Gateway)
│   ├── com.amazonaws.region.s3 (Gateway)
│   ├── com.amazonaws.region.bedrock-runtime (Interface)
│   └── com.amazonaws.region.aoss (Interface)
```

---

## 7. Frontend Architecture

### 7.1 Technology Stack

| Library | Version | Purpose |
|---------|---------|---------|
| React | 18.3.x | UI framework |
| Vite | 5.x | Build tool & dev server |
| TailwindCSS | 3.4.x | Utility-first CSS |
| TanStack Query | 5.x | Server state management |
| Zustand | 4.x | Client state management |
| React Router | 6.x | Client-side routing |
| AWS Amplify | 6.x | Cognito auth integration |

### 7.2 Component Tree

```
<App>
├── <AuthProvider>                    # Cognito session management
│   ├── <RouterProvider>
│   │   ├── <Layout>
│   │   │   ├── <Sidebar>
│   │   │   │   ├── <NavItem to="/dashboard" />
│   │   │   │   ├── <NavItem to="/prospects" />
│   │   │   │   ├── <NavItem to="/leads" />
│   │   │   │   ├── <NavItem to="/intent" />
│   │   │   │   └── <NavItem to="/agent" />
│   │   │   ├── <TopBar>
│   │   │   │   ├── <SearchCommand />        # ⌘K global search
│   │   │   │   ├── <NotificationBell />
│   │   │   │   └── <UserMenu />
│   │   │   └── <MainContent>
│   │   │       ├── <DashboardPage>
│   │   │       │   ├── <PipelineMetrics />
│   │   │       │   ├── <TopLeadsWidget />
│   │   │       │   ├── <IntentHeatmap />
│   │   │       │   └── <RecentActivity />
│   │   │       ├── <ProspectsPage>
│   │   │       │   ├── <ProspectFilters />
│   │   │       │   ├── <ProspectTable />
│   │   │       │   └── <ProspectDetailDrawer />
│   │   │       ├── <LeadsPage>
│   │   │       │   ├── <LeadScoreBoard />
│   │   │       │   ├── <LeadPipeline />     # Kanban view
│   │   │       │   └── <LeadDetailModal />
│   │   │       ├── <IntentPage>
│   │   │       │   ├── <SignalTimeline />
│   │   │       │   ├── <EngagementChart />
│   │   │       │   └── <TrendingAccounts />
│   │   │       └── <AgentPage>
│   │   │           ├── <ChatInterface>
│   │   │           │   ├── <MessageList />
│   │   │           │   ├── <StreamingMessage />
│   │   │           │   ├── <AgentThinking />  # Shows agent routing
│   │   │           │   └── <ChatInput />
│   │   │           └── <AgentSidebar>
│   │   │               ├── <SessionHistory />
│   │   │               └── <QuickActions />
│   │   └── <LoginPage />
```

### 7.3 State Management

```typescript
// stores/agent-store.ts
import { create } from 'zustand';

interface AgentMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  agent?: string;       // Which sub-agent generated this
  citations?: Citation[];
  timestamp: number;
  isStreaming?: boolean;
}

interface AgentStore {
  sessionId: string | null;
  messages: AgentMessage[];
  isProcessing: boolean;
  activeAgent: string | null;

  sendMessage: (content: string) => Promise<void>;
  startNewSession: () => void;
  loadSession: (sessionId: string) => Promise<void>;
}

export const useAgentStore = create<AgentStore>((set, get) => ({
  sessionId: null,
  messages: [],
  isProcessing: false,
  activeAgent: null,

  sendMessage: async (content: string) => {
    const { sessionId } = get();
    set({ isProcessing: true });

    // Optimistic update
    const userMessage: AgentMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content,
      timestamp: Date.now(),
    };
    set(state => ({ messages: [...state.messages, userMessage] }));

    // Connect to WebSocket for streaming response
    const ws = new WebSocket(
      `${import.meta.env.VITE_WS_URL}?session=${sessionId}&token=${getAccessToken()}`
    );

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'agent_routing') {
        set({ activeAgent: data.agent });
      } else if (data.type === 'chunk') {
        set(state => {
          const last = state.messages[state.messages.length - 1];
          if (last?.isStreaming) {
            return {
              messages: [
                ...state.messages.slice(0, -1),
                { ...last, content: last.content + data.content },
              ],
            };
          }
          return {
            messages: [
              ...state.messages,
              {
                id: crypto.randomUUID(),
                role: 'assistant',
                content: data.content,
                agent: data.agent,
                timestamp: Date.now(),
                isStreaming: true,
              },
            ],
          };
        });
      } else if (data.type === 'complete') {
        set(state => ({
          messages: state.messages.map(m =>
            m.isStreaming ? { ...m, isStreaming: false, citations: data.citations } : m
          ),
          isProcessing: false,
          activeAgent: null,
        }));
        ws.close();
      }
    };

    ws.send(JSON.stringify({ action: 'sendMessage', content, sessionId }));
  },

  startNewSession: () => {
    set({ sessionId: crypto.randomUUID(), messages: [] });
  },

  loadSession: async (sessionId: string) => {
    const response = await fetch(`/api/v1/sessions/${sessionId}`, {
      headers: { Authorization: `Bearer ${getAccessToken()}` },
    });
    const data = await response.json();
    set({ sessionId, messages: data.messages });
  },
}));
```

### 7.4 API Integration

```typescript
// lib/api-client.ts
import { fetchAuthSession } from 'aws-amplify/auth';

const API_BASE = import.meta.env.VITE_API_URL;

async function getHeaders(): Promise<HeadersInit> {
  const session = await fetchAuthSession();
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${session.tokens?.accessToken?.toString()}`,
    'X-Request-Id': crypto.randomUUID(),
  };
}

export const api = {
  prospects: {
    list: async (params?: ProspectSearchParams) => {
      const headers = await getHeaders();
      const qs = new URLSearchParams(params as any).toString();
      const res = await fetch(`${API_BASE}/prospects?${qs}`, { headers });
      return res.json();
    },
    get: async (id: string) => {
      const headers = await getHeaders();
      const res = await fetch(`${API_BASE}/prospects/${id}`, { headers });
      return res.json();
    },
  },
  leads: {
    score: async (leadId: string) => {
      const headers = await getHeaders();
      const res = await fetch(`${API_BASE}/leads/${leadId}/score`, {
        method: 'POST',
        headers,
      });
      return res.json();
    },
    rank: async (leadIds: string[]) => {
      const headers = await getHeaders();
      const res = await fetch(`${API_BASE}/leads/rank`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ lead_ids: leadIds }),
      });
      return res.json();
    },
  },
  intent: {
    signals: async (entityId: string, params?: IntentQueryParams) => {
      const headers = await getHeaders();
      const qs = new URLSearchParams(params as any).toString();
      const res = await fetch(`${API_BASE}/intent/signals?entity_id=${entityId}&${qs}`, { headers });
      return res.json();
    },
  },
};
```

### 7.5 CloudFront Distribution Config

| Property | Value |
|----------|-------|
| **Origin** | S3 (OAC) |
| **Price Class** | PriceClass_100 (US, Canada, Europe) |
| **TLS** | TLSv1.2_2021 minimum |
| **HTTP Version** | HTTP/2 + HTTP/3 |
| **Caching** | 24h for static assets, 0s for index.html |
| **Error Pages** | 404 → /index.html (SPA fallback) |
| **WAF** | AWS WAF WebACL attached (rate limiting, geo-blocking) |

---

## 8. Data Flow Diagrams

### 8.1 Agent Query Flow

```
User Input ──► WebSocket API GW ──► Lambda (WS Handler)
                                         │
                                         ▼
                                    Bedrock AgentCore
                                    (Supervisor Agent)
                                         │
                              ┌──────────┼──────────┐
                              │          │          │
                              ▼          ▼          ▼
                         Sub-Agent  Sub-Agent  Sub-Agent
                              │          │          │
                    ┌─────────┤    ┌─────┤    ┌─────┤
                    ▼         ▼    ▼     ▼    ▼     ▼
               DynamoDB     KB  DynamoDB KB  DynamoDB KB
                    │         │    │     │    │     │
                    └─────────┘    └─────┘    └─────┘
                              │          │          │
                              ▼          ▼          ▼
                         Supervisor (Synthesis)
                                    │
                                    ▼
                              Guardrails Filter
                                    │
                                    ▼
                    WebSocket ◄── Lambda (Response)
                                    │
                                    ▼
                              Frontend (Streaming)
```

### 8.2 Intent Signal Ingestion Flow

```
External Sources                    Pipeline CRM
─────────────────                   ────────────────────────────────────

Website Tracker ──► API GW ──► Lambda (ingest) ──► DynamoDB IntentSignals
                     POST                                │
Email Platform  ──► /intent/ingest                       ▼
                                              EventBridge (signal.created)
LinkedIn API   ──► Scheduled                             │
                   Lambda ──────────────────────────►    │
                                                         ▼
                                              Lambda (score_updater)
                                                         │
                                              ┌──────────┴──────────┐
                                              ▼                     ▼
                                    Update Engagement        Notify if threshold
                                    Score (DynamoDB)         exceeded (SNS → Slack)
```

### 8.3 Lead Scoring Flow

```
Trigger: Manual request OR scheduled batch OR signal threshold

     ┌──────────────────────────────────────────────────────────┐
     │                   Lead Scoring Agent                       │
     │                                                           │
     │  1. Fetch prospect data ──► Prospect Intelligence Agent   │
     │         │                                                 │
     │         ▼                                                 │
     │  2. Get intent signals ──► Intent Analytics Agent          │
     │         │                                                 │
     │         ▼                                                 │
     │  3. Retrieve ICP definition ──► Knowledge Base (RAG)      │
     │         │                                                 │
     │         ▼                                                 │
     │  4. Check historical wins ──► Knowledge Base (RAG)        │
     │         │                                                 │
     │         ▼                                                 │
     │  5. Compute weighted score (Claude Sonnet 4 reasoning)    │
     │         │                                                 │
     │         ▼                                                 │
     │  6. Generate recommendation + reasoning                   │
     └─────────┼────────────────────────────────────────────────┘
               │
               ▼
     DynamoDB Leads table (update score)
               │
               ▼
     EventBridge (lead.scored)
               │
        ┌──────┴──────┐
        ▼             ▼
  Update Dashboard   Trigger outreach
  (WebSocket push)   if grade == "A"
```

---

## 9. Security

### 9.1 Amazon Cognito Configuration

```typescript
// Cognito configuration details
const cognitoConfig = {
  userPool: {
    passwordPolicy: {
      minimumLength: 12,
      requireUppercase: true,
      requireLowercase: true,
      requireNumbers: true,
      requireSymbols: true,
      temporaryPasswordValidityDays: 3,
    },
    mfa: 'OPTIONAL',              // TOTP-based MFA
    advancedSecurity: 'ENFORCED', // Adaptive authentication
    deviceTracking: 'ALWAYS',
  },
  tokens: {
    accessToken: { validity: '1h' },
    idToken: { validity: '1h' },
    refreshToken: { validity: '30d' },
  },
  hostedUI: false,  // Custom React login page
};
```

### 9.2 API Authentication Flow

```
1. User logs in via React app → Cognito User Pool
2. Cognito returns: Access Token (JWT), ID Token, Refresh Token
3. React stores tokens in memory (not localStorage)
4. Every API request includes: Authorization: Bearer <access_token>
5. API Gateway validates JWT via Cognito Authorizer
6. Lambda receives decoded claims in event.requestContext.authorizer
7. WebSocket: Token passed as query param on $connect, validated in Lambda authorizer
```

### 9.3 Encryption

| Layer | Encryption | Key Management |
|-------|-----------|----------------|
| DynamoDB | AES-256 at rest | AWS managed keys |
| S3 Documents | SSE-S3 | AWS managed |
| S3 Frontend | SSE-S3 | AWS managed |
| OpenSearch Serverless | AES-256 | AWS managed |
| API Gateway | TLS 1.2+ in transit | ACM certificate |
| CloudFront | TLS 1.2+ in transit | ACM certificate (us-east-1) |
| Bedrock | Encrypted in transit and at rest | AWS managed |

### 9.4 Bedrock Guardrails

```python
# Guardrails configuration
guardrails_config = {
    "guardrailId": "pipeline-crm-guardrail",
    "guardrailVersion": "1",
    "contentPolicy": {
        "filtersConfig": [
            {
                "type": "SEXUAL",
                "inputStrength": "HIGH",
                "outputStrength": "HIGH"
            },
            {
                "type": "VIOLENCE",
                "inputStrength": "HIGH",
                "outputStrength": "HIGH"
            },
            {
                "type": "HATE",
                "inputStrength": "HIGH",
                "outputStrength": "HIGH"
            },
            {
                "type": "INSULTS",
                "inputStrength": "MEDIUM",
                "outputStrength": "HIGH"
            },
            {
                "type": "MISCONDUCT",
                "inputStrength": "HIGH",
                "outputStrength": "HIGH"
            }
        ]
    },
    "topicPolicy": {
        "topicsConfig": [
            {
                "name": "competitor-pricing",
                "definition": "Discussions about competitor pricing, discounts, or deal terms",
                "examples": [
                    "What does competitor X charge?",
                    "Can you give me their pricing page?"
                ],
                "type": "DENY"
            },
            {
                "name": "personal-data-extraction",
                "definition": "Attempts to extract personal phone numbers, home addresses, or SSNs",
                "examples": [
                    "Give me their personal phone number",
                    "What is their home address?"
                ],
                "type": "DENY"
            }
        ]
    },
    "wordPolicy": {
        "wordsConfig": [],
        "managedWordListsConfig": [
            { "type": "PROFANITY" }
        ]
    },
    "sensitiveInformationPolicy": {
        "piiEntitiesConfig": [
            { "type": "US_SOCIAL_SECURITY_NUMBER", "action": "BLOCK" },
            { "type": "CREDIT_DEBIT_CARD_NUMBER", "action": "BLOCK" },
            { "type": "EMAIL", "action": "ANONYMIZE" }
        ]
    }
}
```

### 9.5 Network Security

- **No public Lambda endpoints** — all invocations via API Gateway
- **API Gateway WAF**: Rate limiting (1000 req/min per IP), SQL injection rules, XSS rules
- **OpenSearch Serverless**: Network policy restricts access to Bedrock KB service role only
- **S3**: Block all public access, OAC for CloudFront, bucket policies deny non-TLS requests

---

## 10. Observability

### 10.1 CloudWatch Metrics

**Custom Metrics Namespace:** `PipelineCRM/Agent`

| Metric | Unit | Description |
|--------|------|-------------|
| `AgentInvocationCount` | Count | Total agent invocations |
| `AgentLatency` | Milliseconds | End-to-end agent response time |
| `SubAgentRoutingLatency` | Milliseconds | Time to route to sub-agent |
| `KBRetrievalLatency` | Milliseconds | Knowledge Base query time |
| `TokensConsumed.Input` | Count | Input tokens per invocation |
| `TokensConsumed.Output` | Count | Output tokens per invocation |
| `GuardrailBlocked` | Count | Requests blocked by guardrails |
| `LeadsScoredCount` | Count | Leads scored per period |
| `IntentSignalsIngested` | Count | Signals ingested per period |
| `WebSocketConnections` | Count | Active WebSocket connections |

**Lambda Powertools Metrics:**

```python
# lambda/handlers/agent_invoke.py
from aws_lambda_powertools import Logger, Tracer, Metrics
from aws_lambda_powertools.metrics import MetricUnit

logger = Logger()
tracer = Tracer()
metrics = Metrics(namespace="PipelineCRM/Agent")

@logger.inject_lambda_context
@tracer.capture_lambda_handler
@metrics.log_metrics(capture_cold_start_metric=True)
def handler(event, context):
    metrics.add_metric(name="AgentInvocationCount", unit=MetricUnit.Count, value=1)

    with tracer.provider.in_subsegment("bedrock_invoke") as subsegment:
        start = time.time()
        response = invoke_supervisor_agent(event)
        latency = (time.time() - start) * 1000

        metrics.add_metric(name="AgentLatency", unit=MetricUnit.Milliseconds, value=latency)
        subsegment.put_annotation("session_id", event.get("session_id"))
        subsegment.put_metadata("tokens", response.get("usage"))

    return response
```

### 10.2 X-Ray Tracing

All Lambda functions have `Tracing: Active`. Trace maps show:
```
Client → API Gateway → Lambda → Bedrock AgentCore → Sub-Agent → DynamoDB
                                                   → Knowledge Base → OpenSearch
```

Custom subsegments annotate:
- `agent_name`: Which sub-agent handled the request
- `session_id`: For correlation across turns
- `model_id`: Which model was invoked
- `kb_results_count`: Number of RAG results returned

### 10.3 Agent Performance Dashboard

CloudWatch Dashboard: `PipelineCRM-AgentPerformance`

**Widgets:**
1. **Invocations Over Time** — Line chart, 5-min resolution
2. **P50/P90/P99 Latency** — Line chart by agent type
3. **Token Consumption** — Stacked bar (input vs output, Sonnet vs Haiku)
4. **Routing Distribution** — Pie chart of sub-agent usage
5. **Error Rate** — Line chart with alarm threshold (>1%)
6. **Guardrail Blocks** — Bar chart by policy type
7. **Cost Estimate** — Computed metric (tokens × price per token)
8. **Knowledge Base Hit Rate** — Percentage of queries with relevant KB results

### 10.4 Alarms

| Alarm | Threshold | Action |
|-------|-----------|--------|
| `AgentErrorRate` | > 5% over 5 min | SNS → PagerDuty |
| `AgentLatencyP99` | > 30s over 5 min | SNS → Slack |
| `DynamoDBThrottles` | > 0 over 1 min | SNS → Slack |
| `LambdaConcurrency` | > 80% of limit | SNS → Slack |
| `GuardrailBlockSpike` | > 50 blocks / 5 min | SNS → Security team |

---

## 11. Cost Optimization

### 11.1 Model Tiering Strategy

| Task | Model | Rationale | Est. Cost/1K invocations |
|------|-------|-----------|--------------------------|
| Supervisor Routing | Claude Sonnet 4 | Needs reasoning for complex decomposition | $4.50 |
| Prospect Lookup | Claude Haiku | Simple data formatting, low latency needed | $0.30 |
| Intent Analysis | Claude Haiku | Pattern matching, aggregation | $0.30 |
| Lead Scoring | Claude Sonnet 4 | Multi-factor reasoning, nuanced qualification | $4.50 |
| Outreach Generation | Claude Sonnet 4 | Creative writing, personalization quality | $6.00 |

**Model IDs:**
- Reasoning: `anthropic.claude-sonnet-4-20250514-v1:0` ($3/1M input, $15/1M output)
- Fast/Cheap: `anthropic.claude-haiku-3-20240307-v1:0` ($0.25/1M input, $1.25/1M output)
- Embeddings: `amazon.titan-embed-text-v2:0` ($0.02/1M tokens)

### 11.2 Caching Strategy

```python
# Response caching for repeated queries
import hashlib
import json
from datetime import datetime, timedelta

CACHE_TABLE = "pipeline-crm-cache"

def get_or_compute(cache_key: str, compute_fn, ttl_minutes: int = 60):
    """Check DynamoDB cache before invoking expensive model calls."""
    cache_hash = hashlib.sha256(cache_key.encode()).hexdigest()

    # Check cache
    response = dynamodb.get_item(
        TableName=CACHE_TABLE,
        Key={"cache_key": {"S": cache_hash}}
    )

    if "Item" in response:
        item = response["Item"]
        expiry = int(item["ttl"]["N"])
        if expiry > int(datetime.now().timestamp()):
            return json.loads(item["value"]["S"])

    # Cache miss — compute
    result = compute_fn()

    # Store in cache
    dynamodb.put_item(
        TableName=CACHE_TABLE,
        Item={
            "cache_key": {"S": cache_hash},
            "value": {"S": json.dumps(result)},
            "ttl": {"N": str(int((datetime.now() + timedelta(minutes=ttl_minutes)).timestamp()))},
        }
    )

    return result
```

**Cache TTLs:**
- Prospect enrichment: 24 hours (company data changes slowly)
- Intent scores: 1 hour (signals update frequently)
- Lead scores: 4 hours (depends on intent + prospect data)
- Outreach drafts: No caching (always fresh, personalized)
- KB retrieval results: 1 hour

### 11.3 DynamoDB Cost Controls

- **On-demand billing**: No provisioned capacity to manage; pay per request
- **TTL on sessions/cache**: Auto-expire stale data (no storage costs)
- **GSI projections**: Only project needed attributes to reduce read costs
- **DAX consideration**: If read patterns become hot (>10K RPS), add DAX cluster

### 11.4 Lambda Optimization

- **ARM64 (Graviton2)**: 20% cost savings, configured via `architecture: lambda.Architecture.ARM_64`
- **Memory tuning**: Agent invoke at 1024MB (compute-bound), CRUD at 512MB
- **Provisioned concurrency**: Not used (cold starts acceptable at <2s for agent calls)
- **Bundle size**: Shared layer keeps deployment packages under 5MB

### 11.5 Monthly Cost Estimate (1000 active users, 50K agent invocations/month)

| Service | Estimated Monthly Cost |
|---------|----------------------|
| Bedrock (Claude Sonnet 4) | $225 |
| Bedrock (Claude Haiku) | $15 |
| Bedrock (Titan Embeddings) | $5 |
| OpenSearch Serverless (2 OCU) | $350 |
| DynamoDB (on-demand) | $50 |
| Lambda (compute) | $30 |
| API Gateway | $20 |
| CloudFront | $15 |
| S3 | $5 |
| Cognito | $28 (MAU-based) |
| CloudWatch / X-Ray | $25 |
| **Total** | **~$768/month** |

---

## 12. Deployment

### 12.1 CDK Commands

```bash
# Bootstrap (first time only)
npx cdk bootstrap aws://ACCOUNT_ID/us-east-1

# Synthesize CloudFormation template
npx cdk synth

# Deploy all stacks
npx cdk deploy --all --require-approval broadening

# Deploy specific stack
npx cdk deploy PipelineCrmStack --context env=production

# Diff before deploy
npx cdk diff

# Destroy (non-production only)
npx cdk destroy --all
```

### 12.2 Environment Configuration

```typescript
// bin/pipeline-crm.ts
import * as cdk from 'aws-cdk-lib';
import { PipelineCrmStack } from '../lib/pipeline-crm-stack';

const app = new cdk.App();

const envConfig = {
  development: {
    account: '111111111111',
    region: 'us-east-1',
    domainPrefix: 'dev',
    logLevel: 'DEBUG',
    bedrockModelId: 'anthropic.claude-sonnet-4-20250514-v1:0',
    guardrailsEnabled: true,
  },
  staging: {
    account: '222222222222',
    region: 'us-east-1',
    domainPrefix: 'staging',
    logLevel: 'INFO',
    bedrockModelId: 'anthropic.claude-sonnet-4-20250514-v1:0',
    guardrailsEnabled: true,
  },
  production: {
    account: '333333333333',
    region: 'us-east-1',
    domainPrefix: 'app',
    logLevel: 'WARN',
    bedrockModelId: 'anthropic.claude-sonnet-4-20250514-v1:0',
    guardrailsEnabled: true,
  },
};

const targetEnv = app.node.tryGetContext('env') || 'development';
const config = envConfig[targetEnv as keyof typeof envConfig];

new PipelineCrmStack(app, `PipelineCrm-${targetEnv}`, {
  env: { account: config.account, region: config.region },
  ...config,
});
```

### 12.3 CI/CD Pipeline (AWS CodePipeline)

```typescript
// lib/pipeline-stack.ts
import * as cdk from 'aws-cdk-lib';
import * as codepipeline from 'aws-cdk-lib/aws-codepipeline';
import * as codepipeline_actions from 'aws-cdk-lib/aws-codepipeline-actions';
import * as codebuild from 'aws-cdk-lib/aws-codebuild';
import { Construct } from 'constructs';

export class PipelineCiCdStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const pipeline = new codepipeline.Pipeline(this, 'CrmPipeline', {
      pipelineName: 'pipeline-crm-deploy',
      crossAccountKeys: true,
    });

    // Source Stage
    const sourceOutput = new codepipeline.Artifact();
    pipeline.addStage({
      stageName: 'Source',
      actions: [
        new codepipeline_actions.CodeStarConnectionsSourceAction({
          actionName: 'GitHub',
          owner: 'acme-corp',
          repo: 'pipeline-crm-agent',
          branch: 'main',
          output: sourceOutput,
          connectionArn: 'arn:aws:codestar-connections:us-east-1:111111111111:connection/xxx',
        }),
      ],
    });

    // Build & Test Stage
    const buildProject = new codebuild.PipelineProject(this, 'BuildProject', {
      environment: {
        buildImage: codebuild.LinuxBuildImage.STANDARD_7_0,
        computeType: codebuild.ComputeType.MEDIUM,
      },
      buildSpec: codebuild.BuildSpec.fromObject({
        version: '0.2',
        phases: {
          install: {
            'runtime-versions': { python: '3.12', nodejs: '20' },
            commands: [
              'npm ci',
              'cd lambda && pip install -r requirements.txt -t lib/',
              'cd ../frontend && npm ci',
            ],
          },
          pre_build: {
            commands: [
              'cd lambda && python -m pytest tests/ --cov=handlers --cov-fail-under=80',
              'cd ../frontend && npm run lint && npm run test -- --ci',
              'npx cdk synth',
            ],
          },
          build: {
            commands: [
              'cd frontend && npm run build',
              'npx cdk deploy --all --require-approval never --context env=staging',
            ],
          },
        },
        artifacts: {
          files: ['**/*'],
        },
      }),
    });

    const buildOutput = new codepipeline.Artifact();
    pipeline.addStage({
      stageName: 'Build',
      actions: [
        new codepipeline_actions.CodeBuildAction({
          actionName: 'BuildAndTest',
          project: buildProject,
          input: sourceOutput,
          outputs: [buildOutput],
        }),
      ],
    });

    // Manual Approval for Production
    pipeline.addStage({
      stageName: 'Approval',
      actions: [
        new codepipeline_actions.ManualApprovalAction({
          actionName: 'PromoteToProduction',
          notifyEmails: ['platform-team@acme.com'],
        }),
      ],
    });

    // Production Deploy Stage
    const prodBuildProject = new codebuild.PipelineProject(this, 'ProdDeploy', {
      environment: {
        buildImage: codebuild.LinuxBuildImage.STANDARD_7_0,
        computeType: codebuild.ComputeType.MEDIUM,
      },
      buildSpec: codebuild.BuildSpec.fromObject({
        version: '0.2',
        phases: {
          build: {
            commands: [
              'npm ci',
              'npx cdk deploy --all --require-approval never --context env=production',
            ],
          },
        },
      }),
    });

    pipeline.addStage({
      stageName: 'Production',
      actions: [
        new codepipeline_actions.CodeBuildAction({
          actionName: 'DeployProduction',
          project: prodBuildProject,
          input: buildOutput,
        }),
      ],
    });
  }
}
```

### 12.4 Lambda Handler Example

```python
# lambda/handlers/agent_invoke.py
"""
Lambda handler for invoking the Bedrock Supervisor Agent via WebSocket.
Streams responses back to the client.
"""
import json
import os
import time
import uuid

import boto3
from aws_lambda_powertools import Logger, Tracer, Metrics
from aws_lambda_powertools.metrics import MetricUnit
from aws_lambda_powertools.utilities.typing import LambdaContext

logger = Logger()
tracer = Tracer()
metrics = Metrics(namespace="PipelineCRM/Agent")

bedrock_agent_runtime = boto3.client("bedrock-agent-runtime")
dynamodb = boto3.resource("dynamodb")
apigateway_management = None  # Initialized per-request with endpoint URL

SUPERVISOR_AGENT_ID = os.environ["SUPERVISOR_AGENT_ID"]
SUPERVISOR_AGENT_ALIAS_ID = os.environ["SUPERVISOR_AGENT_ALIAS_ID"]
SESSIONS_TABLE = os.environ["SESSIONS_TABLE"]


@logger.inject_lambda_context
@tracer.capture_lambda_handler
@metrics.log_metrics(capture_cold_start_metric=True)
def handler(event: dict, context: LambdaContext) -> dict:
    """Handle WebSocket messages for agent interaction."""
    route_key = event.get("requestContext", {}).get("routeKey")
    connection_id = event["requestContext"]["connectionId"]
    domain = event["requestContext"]["domainName"]
    stage = event["requestContext"]["stage"]

    global apigateway_management
    apigateway_management = boto3.client(
        "apigatewaymanagementapi",
        endpoint_url=f"https://{domain}/{stage}",
    )

    if route_key == "$connect":
        return handle_connect(event)
    elif route_key == "$disconnect":
        return handle_disconnect(event, connection_id)
    elif route_key == "sendMessage":
        return handle_message(event, connection_id)

    return {"statusCode": 400, "body": "Unknown route"}


@tracer.capture_method
def handle_connect(event: dict) -> dict:
    """Validate token on WebSocket connect."""
    # Token validated by Lambda authorizer attached to $connect route
    logger.info("WebSocket connected", extra={"connection_id": event["requestContext"]["connectionId"]})
    return {"statusCode": 200}


@tracer.capture_method
def handle_disconnect(event: dict, connection_id: str) -> dict:
    """Clean up on disconnect."""
    logger.info("WebSocket disconnected", extra={"connection_id": connection_id})
    return {"statusCode": 200}


@tracer.capture_method
def handle_message(event: dict, connection_id: str) -> dict:
    """Process user message and invoke Bedrock Agent."""
    body = json.loads(event.get("body", "{}"))
    user_message = body.get("content", "")
    session_id = body.get("sessionId", str(uuid.uuid4()))

    if not user_message:
        send_to_client(connection_id, {"type": "error", "message": "Empty message"})
        return {"statusCode": 400}

    metrics.add_metric(name="AgentInvocationCount", unit=MetricUnit.Count, value=1)
    start_time = time.time()

    try:
        # Invoke Bedrock Agent with streaming
        response = bedrock_agent_runtime.invoke_agent(
            agentId=SUPERVISOR_AGENT_ID,
            agentAliasId=SUPERVISOR_AGENT_ALIAS_ID,
            sessionId=session_id,
            inputText=user_message,
            enableTrace=True,
        )

        # Stream response chunks to WebSocket
        full_response = ""
        citations = []

        for event_stream in response["completion"]:
            if "chunk" in event_stream:
                chunk = event_stream["chunk"]
                text = chunk["bytes"].decode("utf-8")
                full_response += text

                send_to_client(connection_id, {
                    "type": "chunk",
                    "content": text,
                    "agent": "supervisor",
                })

                if "attribution" in chunk:
                    for citation in chunk["attribution"].get("citations", []):
                        citations.append({
                            "text": citation.get("generatedResponsePart", {}).get("textResponsePart", {}).get("text"),
                            "source": citation.get("retrievedReferences", [{}])[0].get("location", {}).get("s3Location", {}).get("uri"),
                        })

            elif "trace" in event_stream:
                trace = event_stream["trace"].get("trace", {})
                if "orchestrationTrace" in trace:
                    orch = trace["orchestrationTrace"]
                    if "invocationInput" in orch:
                        agent_name = orch["invocationInput"].get("actionGroupInvocationInput", {}).get("actionGroupName", "")
                        if agent_name:
                            send_to_client(connection_id, {
                                "type": "agent_routing",
                                "agent": agent_name,
                            })

        # Send completion signal
        latency_ms = (time.time() - start_time) * 1000
        metrics.add_metric(name="AgentLatency", unit=MetricUnit.Milliseconds, value=latency_ms)

        send_to_client(connection_id, {
            "type": "complete",
            "citations": citations,
            "session_id": session_id,
            "latency_ms": round(latency_ms),
        })

        # Persist to session history
        save_turn(session_id, user_message, full_response)

    except Exception as e:
        logger.exception("Agent invocation failed")
        metrics.add_metric(name="AgentErrorCount", unit=MetricUnit.Count, value=1)
        send_to_client(connection_id, {
            "type": "error",
            "message": "An error occurred processing your request.",
        })

    return {"statusCode": 200}


def send_to_client(connection_id: str, data: dict):
    """Send data to WebSocket client."""
    try:
        apigateway_management.post_to_connection(
            ConnectionId=connection_id,
            Data=json.dumps(data).encode("utf-8"),
        )
    except apigateway_management.exceptions.GoneException:
        logger.warning("Connection gone", extra={"connection_id": connection_id})


def save_turn(session_id: str, user_message: str, assistant_response: str):
    """Persist conversation turn to DynamoDB."""
    table = dynamodb.Table(SESSIONS_TABLE)
    timestamp = int(time.time())

    # Get current turn count
    response = table.query(
        KeyConditionExpression="session_id = :sid",
        ExpressionAttributeValues={":sid": session_id},
        Select="COUNT",
    )
    turn_id = response["Count"] + 1

    table.put_item(Item={
        "session_id": session_id,
        "turn_id": turn_id,
        "user_message": user_message,
        "assistant_response": assistant_response,
        "timestamp": timestamp,
        "ttl": timestamp + 86400,  # 24-hour expiry
    })
```

---

## 13. Project Structure

```
pipeline-crm-agent/
├── bin/
│   └── pipeline-crm.ts                  # CDK app entry point
├── lib/
│   ├── pipeline-crm-stack.ts            # Main infrastructure stack
│   ├── pipeline-cicd-stack.ts           # CI/CD pipeline stack
│   ├── constructs/
│   │   ├── bedrock-agent.ts             # Custom construct for Bedrock Agent
│   │   ├── knowledge-base.ts            # KB + OpenSearch Serverless
│   │   ├── api-gateway.ts              # REST + WebSocket API
│   │   └── monitoring.ts               # Dashboards, alarms
│   └── config/
│       ├── environments.ts              # Per-environment configuration
│       └── constants.ts                 # Shared constants
├── lambda/
│   ├── handlers/
│   │   ├── agent_invoke.py             # Supervisor agent invocation
│   │   ├── prospects.py                # Prospect CRUD operations
│   │   ├── intent_signals.py           # Intent signal ingestion & query
│   │   ├── lead_scoring.py             # Lead scoring trigger
│   │   ├── outreach.py                 # Outreach generation
│   │   ├── ws_connect.py              # WebSocket $connect handler
│   │   ├── ws_disconnect.py           # WebSocket $disconnect handler
│   │   └── ws_authorizer.py           # WebSocket token validation
│   ├── action_groups/
│   │   ├── prospect_lookup.py          # Bedrock Action Group: prospect ops
│   │   ├── intent_analysis.py          # Bedrock Action Group: intent ops
│   │   ├── lead_scoring.py             # Bedrock Action Group: scoring ops
│   │   └── outreach_generation.py      # Bedrock Action Group: outreach ops
│   ├── shared/
│   │   ├── models.py                   # Pydantic models for DynamoDB items
│   │   ├── db.py                       # DynamoDB helper utilities
│   │   ├── auth.py                     # Token validation helpers
│   │   └── cache.py                    # Response caching layer
│   ├── tests/
│   │   ├── unit/
│   │   │   ├── test_agent_invoke.py
│   │   │   ├── test_prospects.py
│   │   │   ├── test_intent_signals.py
│   │   │   ├── test_lead_scoring.py
│   │   │   └── test_outreach.py
│   │   └── integration/
│   │       ├── test_agent_e2e.py
│   │       └── test_api_flow.py
│   └── requirements.txt                # Python dependencies
├── layers/
│   └── shared/
│       └── python/
│           └── requirements.txt        # Layer dependencies (boto3, powertools)
├── frontend/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── main.tsx                    # React entry point
│   │   ├── App.tsx                     # Root component with providers
│   │   ├── routes.tsx                  # React Router configuration
│   │   ├── components/
│   │   │   ├── ui/                     # Reusable UI primitives (shadcn/ui style)
│   │   │   │   ├── Button.tsx
│   │   │   │   ├── Card.tsx
│   │   │   │   ├── Table.tsx
│   │   │   │   ├── Modal.tsx
│   │   │   │   └── Input.tsx
│   │   │   ├── layout/
│   │   │   │   ├── Sidebar.tsx
│   │   │   │   ├── TopBar.tsx
│   │   │   │   └── Layout.tsx
│   │   │   ├── agent/
│   │   │   │   ├── ChatInterface.tsx
│   │   │   │   ├── MessageList.tsx
│   │   │   │   ├── StreamingMessage.tsx
│   │   │   │   ├── AgentThinking.tsx
│   │   │   │   ├── ChatInput.tsx
│   │   │   │   └── SessionHistory.tsx
│   │   │   ├── prospects/
│   │   │   │   ├── ProspectTable.tsx
│   │   │   │   ├── ProspectFilters.tsx
│   │   │   │   └── ProspectDetail.tsx
│   │   │   ├── leads/
│   │   │   │   ├── LeadScoreBoard.tsx
│   │   │   │   ├── LeadPipeline.tsx
│   │   │   │   └── LeadDetail.tsx
│   │   │   └── intent/
│   │   │       ├── SignalTimeline.tsx
│   │   │       ├── EngagementChart.tsx
│   │   │       └── TrendingAccounts.tsx
│   │   ├── pages/
│   │   │   ├── DashboardPage.tsx
│   │   │   ├── ProspectsPage.tsx
│   │   │   ├── LeadsPage.tsx
│   │   │   ├── IntentPage.tsx
│   │   │   ├── AgentPage.tsx
│   │   │   └── LoginPage.tsx
│   │   ├── stores/
│   │   │   ├── agent-store.ts          # Zustand store for agent chat
│   │   │   ├── auth-store.ts           # Auth state
│   │   │   └── ui-store.ts             # UI preferences (sidebar, theme)
│   │   ├── hooks/
│   │   │   ├── useProspects.ts         # TanStack Query hooks
│   │   │   ├── useLeads.ts
│   │   │   ├── useIntentSignals.ts
│   │   │   └── useWebSocket.ts         # WebSocket connection hook
│   │   ├── lib/
│   │   │   ├── api-client.ts           # Fetch wrapper with auth
│   │   │   ├── amplify-config.ts       # AWS Amplify setup
│   │   │   └── utils.ts               # Shared utilities
│   │   └── types/
│   │       ├── prospect.ts
│   │       ├── lead.ts
│   │       ├── intent.ts
│   │       └── agent.ts
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.ts
│   ├── tsconfig.json
│   └── package.json
├── docs/
│   ├── TECHNICAL_SPEC.md               # This document
│   ├── API_REFERENCE.md                # Full API documentation
│   ├── AGENT_PROMPTS.md               # Complete agent prompt library
│   └── RUNBOOK.md                      # Operational runbook
├── schemas/
│   ├── prospect-lookup.yaml            # OpenAPI spec for Action Group
│   ├── intent-analysis.yaml            # OpenAPI spec for Action Group
│   ├── lead-scoring.yaml               # OpenAPI spec for Action Group
│   └── outreach-generation.yaml        # OpenAPI spec for Action Group
├── scripts/
│   ├── seed-data.py                    # Seed DynamoDB with sample data
│   ├── sync-kb.sh                      # Trigger Knowledge Base sync
│   └── load-test.py                    # Locust load testing script
├── .github/
│   └── workflows/
│       └── pr-checks.yml               # GitHub Actions for PR validation
├── cdk.json
├── package.json
├── tsconfig.json
├── jest.config.js
└── README.md
```

---

## Appendix A: Model Configuration Reference

| Model | ID | Use Case | Max Tokens | Temperature |
|-------|-----|----------|------------|-------------|
| Claude Sonnet 4 | `anthropic.claude-sonnet-4-20250514-v1:0` | Supervisor, Scoring, Outreach | 4096 | 0.1–0.7 |
| Claude Haiku 3 | `anthropic.claude-haiku-3-20240307-v1:0` | Prospect Intel, Intent Analysis | 2048 | 0.0 |
| Titan Embeddings V2 | `amazon.titan-embed-text-v2:0` | Knowledge Base embeddings | — | — |

## Appendix B: DynamoDB Table Schemas

### Prospects Table
- **PK**: `prospect_id` (String) — `prs_xxxxxxxxxxxx`
- **SK**: `company_id` (String) — `cmp_xxxxxxxxxxxx`
- **GSI-1**: `company_name` / `last_activity_date`
- **Attributes**: first_name, last_name, email, title, industry, revenue, headcount, linkedin_url, tags, created_at, updated_at

### Intent Signals Table
- **PK**: `entity_id` (String) — prospect_id or company_id
- **SK**: `timestamp` (String) — ISO 8601
- **TTL**: `ttl` (Number) — 90-day expiry
- **Attributes**: signal_type, signal_source, signal_value, weight, metadata

### Sessions Table
- **PK**: `session_id` (String) — UUID
- **SK**: `turn_id` (Number) — Sequential
- **TTL**: `ttl` (Number) — 24-hour expiry
- **Attributes**: user_message, assistant_response, agent_outputs, timestamp

### Leads Table
- **PK**: `lead_id` (String) — `led_xxxxxxxxxxxx`
- **GSI-1**: `grade` / `overall_score`
- **Attributes**: prospect_id, company_id, overall_score, grade, factors, reasoning, recommendation, scored_at, created_at

---

*End of Technical Specification*

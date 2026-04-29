# CallMe — Cloud Call Center Premium

> **CCaaS AI-First** — Alternative moderne a VICIdial
> Developpe par **Ainsi Consulting**

## Architecture

```
callme-monorepo/
├── backend/           # Node.js + Express + TypeScript + Prisma
│   ├── src/
│   │   ├── auth/              # JWT Auth multi-tenant
│   │   ├── users/             # CRUD utilisateurs
│   │   ├── leads/             # CRM leads
│   │   ├── contacts/          # CRM contacts enrichis
│   │   ├── calls/             # Gestion appels
│   │   ├── campaigns/         # Gestion campagnes (4 modes dialer)
│   │   ├── reports/           # Rapports & KPIs
│   │   ├── ai-orchestrator/   # Proxy vers service IA
│   │   ├── telephony/         # Adapter FreeSWITCH ESL
│   │   ├── websocket/         # Socket.io temps reel
│   │   └── shared/            # Middleware, types, Prisma
│   ├── prisma/                # Schema & migrations
│   └── tests/                 # Test stubs
├── frontend/          # React 18 + Vite + Tailwind (Glassmorphisme)
│   └── src/
│       ├── pages/
│       │   ├── admin/         # Dashboard, Users, Campaigns, Leads,
│       │   │                  # Calls, Contacts, Reports, IVR Editor, Settings
│       │   ├── agent/         # Softphone, Leads, Calls
│       │   └── supervisor/    # Wallboard, Agents, Calls Live, Reports
│       ├── components/        # Layout, Shared (DataTable, StatCard, NotificationBell)
│       ├── store/             # Zustand (auth, socket)
│       └── services/          # API client Axios
├── ai/                # Python + FastAPI
│   └── main.py                # 10 endpoints IA (STT, LLM, Sentiment,
│                              # Quality, Agent Assist, Fraud, Biometrics, TTS, Coaching)
├── telephony/         # FreeSWITCH configuration
│   └── freeswitch/conf/       # Dialplan, SIP profiles (WebRTC/WSS)
├── infrastructure/    # DevOps
│   ├── kubernetes/            # Deployments, Services, Ingress
│   └── terraform/             # AWS (VPC, EKS, RDS, ElastiCache, S3)
├── docs/              # Documentation
│   ├── SPECIFICATION_TECHNIQUE.md
│   ├── architecture.md
│   ├── api_specs.md
│   └── DATABASE_SCHEMA.md
├── docker-compose.yml # 6 services (postgres, redis, backend, frontend, ai, freeswitch)
└── .env.example
```

## Quick Start

```bash
# Install
npm install

# Dev (frontend + backend)
npm run dev

# Docker Compose (tous les services)
docker-compose up -d

# Build production
npm run build
```

## Stack Technique

| Couche | Technologies |
|--------|-------------|
| Backend | Node.js 20+, Express, TypeScript, Prisma, PostgreSQL, Redis, Socket.io |
| Frontend | React 18, Vite, Tailwind CSS 3.4, Zustand, Recharts |
| IA | Python, FastAPI, OpenAI Whisper, GPT-4 |
| Telephonie | FreeSWITCH, WebRTC/WSS, SIP |
| Infra | Docker, Kubernetes, Terraform (AWS) |

## Fonctionnalites

- **Multi-tenant** : Isolation complete par organisation
- **4 modes Dialer** : Manual, Preview, Progressive, Predictive
- **IA temps reel** : Transcription, sentiment, suggestions, scoring qualite
- **Softphone WebRTC** : Dial pad, transcription live, script d'appel
- **Wallboard Superviseur** : Agents live, file d'attente, alertes IA
- **Editeur IVR** : Configuration drag-and-drop des flux telephoniques
- **CRM** : Leads + Contacts avec tags, scoring, recherche
- **Detection de fraude** : Analyse en temps reel des appels
- **Coaching IA** : Evaluation et recommandations pour les agents
- **Notifications** : Systeme d'alertes temps reel via WebSocket
- **Design** : Glassmorphisme premium orange gradient + blanc

## Documentation

- [Specification Technique](docs/SPECIFICATION_TECHNIQUE.md)
- [Architecture](docs/architecture.md)
- [API Specs](docs/api_specs.md)
- [Schema BDD](docs/DATABASE_SCHEMA.md)

---

**CallMe v0.2.0** — Developpe par **Ainsi Consulting**

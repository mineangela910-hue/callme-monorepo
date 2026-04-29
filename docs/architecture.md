# Architecture Technique — CallMe Cloud Call Center

## Vue d'ensemble

CallMe est une solution CCaaS (Contact Center as a Service) "AI-First" conçue comme alternative moderne à VICIdial. L'architecture suit un modèle microservices avec isolation multi-tenant.

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENTS (Navigateurs)                     │
│   Agent Interface │ Supervisor Wallboard │ Admin Dashboard        │
└────────┬─────────────────┬──────────────────┬────────────────────┘
         │                 │                  │
         │    WebRTC/WSS   │    HTTPS/WSS     │
         │                 │                  │
┌────────▼─────────────────▼──────────────────▼────────────────────┐
│                     FRONTEND (React 18 + Vite)                    │
│   ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────┐    │
│   │  Auth     │  │  Agent   │  │  Superv  │  │  Admin       │    │
│   │  Store    │  │  Softph  │  │  Wallbd  │  │  Dashboard   │    │
│   └──────────┘  └──────────┘  └──────────┘  └──────────────┘    │
│   ┌──────────┐  ┌──────────┐  ┌──────────┐                      │
│   │  Socket  │  │  Notif   │  │  IVR     │                      │
│   │  Store   │  │  System  │  │  Editor  │                      │
│   └──────────┘  └──────────┘  └──────────┘                      │
└────────┬─────────────────────────────────────────────────────────┘
         │ API REST + WebSocket
┌────────▼─────────────────────────────────────────────────────────┐
│                     API GATEWAY (Express.js)                      │
│   ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────────┐   │
│   │ Auth │ │Users │ │Leads │ │Calls │ │Camps │ │ Reports  │   │
│   └──────┘ └──────┘ └──────┘ └──────┘ └──────┘ └──────────┘   │
│   ┌──────────┐ ┌──────────┐ ┌──────────┐                       │
│   │ Contacts │ │ AI Orch  │ │ Telephony│                       │
│   └──────────┘ └──────────┘ └──────────┘                       │
└────────┬──────────────┬──────────────┬───────────────────────────┘
         │              │              │
    ┌────▼────┐   ┌────▼─────┐  ┌────▼──────┐
    │PostgreSQL│   │  Redis   │  │ FreeSWITCH│
    │ (Prisma) │   │ (Cache)  │  │  (VoIP)   │
    └─────────┘   └──────────┘  └───────────┘
         │
    ┌────▼────────────────────────────────────┐
    │          SERVICE IA (FastAPI)            │
    │  ┌────────┐ ┌────────┐ ┌────────────┐  │
    │  │Whisper │ │  GPT-4 │ │ Sentiment  │  │
    │  │  STT   │ │ Assist │ │  Analysis  │  │
    │  └────────┘ └────────┘ └────────────┘  │
    │  ┌────────┐ ┌────────┐ ┌────────────┐  │
    │  │ Fraud  │ │  TTS   │ │  Coaching  │  │
    │  │Detect  │ │        │ │    IA      │  │
    │  └────────┘ └────────┘ └────────────┘  │
    │  ┌──────────────┐                       │
    │  │   Voice      │                       │
    │  │  Biometrics  │                       │
    │  └──────────────┘                       │
    └─────────────────────────────────────────┘
```

## Stack Technique

| Couche | Technologie | Version |
|--------|-------------|---------|
| Frontend | React + TypeScript | 18.3 |
| Build | Vite | 6.x |
| Styling | Tailwind CSS | 3.4 |
| State | Zustand | 5.x |
| Charts | Recharts | 2.15 |
| Backend | Node.js + Express | 20+ / 4.21 |
| ORM | Prisma | 6.5 |
| DB | PostgreSQL | 15+ |
| Cache | Redis | 7+ |
| WebSocket | Socket.io | 4.8 |
| Auth | JWT (jsonwebtoken) | 9.x |
| Validation | Zod | 3.24 |
| AI Service | Python + FastAPI | 3.11+ / 0.110 |
| STT | OpenAI Whisper API | latest |
| LLM | GPT-4 (via OpenAI) | latest |
| Telephony | FreeSWITCH | 1.10 |
| Containers | Docker + Compose | 24+ |
| Orchestration | Kubernetes | 1.28+ |

## Modules Backend

### 1. Auth (`/auth`)
- Login/Register avec JWT (access + refresh tokens)
- Création auto du tenant à l'inscription
- Hash bcrypt des mots de passe
- Middleware d'authentification sur toutes les routes protégées

### 2. Users (`/users`)
- CRUD complet avec isolation par `tenantId`
- Rôles: ADMIN, MANAGER, SUPERVISOR, AGENT
- Gestion des statuts: ACTIVE, INACTIVE, SUSPENDED

### 3. Leads (`/leads`)
- Gestion CRM des prospects
- Scoring, sources, statuts (NEW → CONVERTED/LOST)
- Recherche full-text

### 4. Contacts (`/contacts`)
- Gestion des contacts CRM enrichis
- Tags, localisation, lien avec les leads
- Recherche multi-critères

### 5. Calls (`/calls`)
- Gestion du cycle de vie des appels
- Directions: INBOUND, OUTBOUND
- Statuts: RINGING, IN_PROGRESS, COMPLETED, etc.
- Analyse IA rattachée (sentiment, qualité)

### 6. Campaigns (`/campaigns`)
- 4 modes de dialer: Manual, Preview, Progressive, Predictive
- Configuration flexible (dialerConfig JSON)
- Affectation d'agents aux campagnes

### 7. Reports (`/reports`)
- Statistiques temps réel et historiques
- Dashboard KPIs
- Export de données

### 8. AI Orchestrator (`/ai`)
- Proxy vers le service IA Python
- Endpoints: transcribe, summarize, sentiment, quality-score, agent-assist, fraud-detection, voice-biometrics, tts, coaching

### 9. Telephony Adapter (`/telephony`)
- Interface ESL avec FreeSWITCH
- Contrôle d'appels: originate, hangup, transfer, hold, mute
- Supervision: spy (listen/whisper/barge)
- Enregistrement: start/stop

## Modules Frontend

### Pages Agent
- **Softphone** : Dial pad, contrôles d'appel, transcription live, suggestions IA, sentiment en temps réel
- **Leads** : Liste des leads assignés avec actions rapides
- **Appels** : Historique des appels de l'agent

### Pages Superviseur
- **Wallboard** : Grille d'agents en temps réel, file d'attente, alertes IA
- **Agents** : Gestion détaillée des agents
- **Appels Live** : Suivi des appels en cours avec écoute/whisper/barge
- **Rapports** : Analyse de performance

### Pages Admin
- **Dashboard** : KPIs globaux, actions rapides, activité récente
- **Utilisateurs** : CRUD utilisateurs
- **Campagnes** : Gestion des campagnes
- **Leads** : Gestion CRM
- **Contacts** : Gestion des contacts enrichis
- **Appels** : Vue globale des appels
- **Rapports** : Rapports avancés
- **Éditeur IVR** : Configuration drag-and-drop des flux IVR
- **Paramètres** : Configuration système

## Sécurité

1. **Multi-tenant** : Isolation par `tenantId` sur tous les modèles Prisma
2. **JWT** : Access token (15min) + Refresh token (7j)
3. **RBAC** : Permissions granulaires par rôle
4. **Rate Limiting** : 100 req/15min sur les endpoints API
5. **Helmet** : Headers de sécurité HTTP
6. **CORS** : Origines autorisées configurables
7. **Bcrypt** : Hash des mots de passe (12 rounds)

## Flux de Données Temps Réel

```
Agent Action → WebSocket → Backend → Redis PubSub → WebSocket → Supervisor UI
     ↓
FreeSWITCH ESL → Audio Stream → AI Service (Whisper) → Transcription
     ↓
Transcription → Sentiment Analysis → Agent Assist (GPT-4) → Suggestions
     ↓
Results → WebSocket → Agent UI + Supervisor Wallboard
```

## Déploiement

### Docker Compose (Développement)
```bash
docker-compose up -d
```
Services: postgres, redis, backend, frontend, ai-service, freeswitch

### Kubernetes (Production)
Manifestes dans `/infrastructure/kubernetes/`:
- backend-deployment.yaml (2 replicas, health checks)
- Configs pour HPA, Ingress, Secrets

---

*Développé par **Ainsi Consulting** — CallMe Cloud Call Center v0.2.0*

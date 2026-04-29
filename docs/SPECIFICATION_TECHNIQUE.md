# Spécification Technique — CallMe Cloud Call Center

**Version:** 0.2.0
**Développé par:** Ainsi Consulting
**Date:** Avril 2025

---

## 1. Présentation Générale

CallMe est une solution CCaaS (Contact Center as a Service) "AI-First" de nouvelle génération, conçue comme alternative moderne et scalable à VICIdial. La plateforme intègre des capacités d'Intelligence Artificielle avancées pour optimiser la performance des agents, renforcer la sécurité, améliorer la supervision en temps réel et faciliter la montée en compétences.

### 1.1 Objectifs
- Fournir une plateforme de centre d'appels complète, multi-tenant et cloud-native
- Intégrer l'IA à chaque étape de l'interaction client
- Offrir une UX premium avec design glassmorphisme
- Assurer la scalabilité et la modularité via une architecture microservices

### 1.2 Utilisateurs Cibles
| Rôle | Description | Accès |
|------|-------------|-------|
| **ADMIN** | Administrateur système | Configuration complète, gestion utilisateurs, IVR, rapports |
| **MANAGER** | Responsable opérationnel | Gestion campagnes, leads, rapports |
| **SUPERVISOR** | Superviseur d'équipe | Wallboard temps réel, écoute/whisper/barge, alertes IA |
| **AGENT** | Agent téléphonique | Softphone, leads assignés, suggestions IA |

---

## 2. Architecture Technique

### 2.1 Stack Technologique

#### Backend
| Composant | Technologie | Justification |
|-----------|-------------|---------------|
| Runtime | Node.js 20+ | Performance I/O, écosystème npm |
| Framework | Express 4.21 | Maturité, flexibilité middleware |
| Langage | TypeScript 5.7 | Typage statique, maintenabilité |
| ORM | Prisma 6.5 | Type-safety, migrations, introspection |
| Base de données | PostgreSQL 15+ | Fiabilité, JSON, full-text search |
| Cache | Redis 7+ | Sessions, pub/sub temps réel |
| WebSocket | Socket.io 4.8 | Bi-directionnel, rooms, namespaces |
| Auth | JWT (jsonwebtoken 9) | Stateless, scalable |
| Validation | Zod 3.24 | Schema validation TypeScript-native |

#### Frontend
| Composant | Technologie | Justification |
|-----------|-------------|---------------|
| Framework | React 18.3 | Composants, hooks, écosystème |
| Build | Vite 6.x | HMR rapide, ESBuild |
| Styling | Tailwind CSS 3.4 | Utility-first, design system |
| State | Zustand 5 | Léger, simple, TypeScript |
| Charts | Recharts 2.15 | Composants React natifs |
| HTTP | Axios 1.7 | Interceptors, retry |
| Icons | Lucide React | Cohérent, léger |

#### Service IA
| Composant | Technologie | Justification |
|-----------|-------------|---------------|
| Framework | FastAPI 0.110 | Async, auto-docs, performances |
| STT | OpenAI Whisper API | Précision état de l'art |
| LLM | GPT-4 (OpenAI) | Compréhension contextuelle |
| Sentiment | NLP natif + API | Temps réel sans latence |
| TTS | Configurable (API) | Synthèse vocale IVR |

#### Téléphonie
| Composant | Technologie | Justification |
|-----------|-------------|---------------|
| PBX | FreeSWITCH 1.10 | Flexible, WebRTC natif |
| Protocoles | SIP, WebRTC/WSS | Standard industrie |
| Codecs | OPUS, PCMU, PCMA | Qualité HD + compatibilité |
| Interface | ESL (Event Socket) | Contrôle programmatique |

### 2.2 Modèle de Données

#### Entités Principales
```
Tenant (1) ──── (*) User
   │                  │
   │                  │
   ├── (*) Lead ──── (*) Call ──── (1) Recording
   │         │              │          (1) CallAIAnalysis
   │         │              │
   │    (1) Contact    (*) Campaign ──── (*) CampaignAgent
   │
   └── (*) Contact
```

#### Tenant (Multi-tenant)
```prisma
model Tenant {
  id        String       @id @default(uuid())
  name      String
  slug      String       @unique
  plan      Plan         // BASIC | PRO | ENTERPRISE
  status    TenantStatus // ACTIVE | SUSPENDED | DELETED
  maxAgents Int          @default(10)
  settings  Json         @default("{}")
}
```

#### User
```prisma
model User {
  id           String     @id @default(uuid())
  tenantId     String
  email        String
  passwordHash String
  role         UserRole   // ADMIN | MANAGER | SUPERVISOR | AGENT
  status       UserStatus // ACTIVE | INACTIVE | SUSPENDED
  extension    String?
  @@unique([tenantId, email])
}
```

#### Call
```prisma
model Call {
  id          String        @id @default(uuid())
  tenantId    String
  leadId      String?
  agentId     String?
  campaignId  String?
  direction   CallDirection // INBOUND | OUTBOUND
  status      CallStatus    // RINGING | IN_PROGRESS | COMPLETED | MISSED | FAILED | TRANSFERRED
  phoneNumber String
  duration    Int           @default(0)
  disposition String?
}
```

#### Campaign
```prisma
model Campaign {
  id           String         @id @default(uuid())
  tenantId     String
  name         String
  type         CampaignType   // MANUAL | PREVIEW | PROGRESSIVE | PREDICTIVE
  status       CampaignStatus // DRAFT | ACTIVE | PAUSED | COMPLETED | ARCHIVED
  dialerConfig Json
  maxConcurrent Int
  callsPerAgent Int
}
```

---

## 3. Modules Fonctionnels

### 3.1 Authentification & Autorisation

**Flux d'authentification:**
```
1. POST /auth/register → Crée Tenant + User (ADMIN) → JWT access + refresh
2. POST /auth/login → Vérifie credentials → JWT access (15min) + refresh (7j)
3. Middleware authMiddleware → Extrait JWT → Injecte req.user { userId, tenantId, role }
4. POST /auth/refresh → Nouveau couple de tokens
```

**Matrice de Permissions:**
| Permission | ADMIN | MANAGER | SUPERVISOR | AGENT |
|------------|-------|---------|------------|-------|
| users:read/write/delete | R/W/D | R/W | R | - |
| leads:read/write/delete | R/W/D | R/W/D | R/W | R/W |
| calls:read/write | R/W | R/W | R/W | R/W |
| calls:listen/barge | L/B | L/B | L/B | - |
| campaigns:read/write/delete | R/W/D | R/W | R | R |
| reports:read/export | R/E | R/E | R | - |
| settings:read/write | R/W | R | - | - |
| ai:read/configure | R/C | R | R | R |

### 3.2 Moteur de Téléphonie

**Gestion des Appels:**
- Originate : Initier un appel via ESL FreeSWITCH
- Hangup : Raccrocher un canal
- Transfer : Blind ou attended transfer
- Hold/Unhold : Mise en attente
- Mute/Unmute : Couper le micro
- Conference : Créer/rejoindre une conférence

**Supervision:**
- Listen (monitor) : Écoute discrète d'un appel
- Whisper : Chuchotement à l'agent uniquement
- Barge-in : Intervention dans l'appel

**Enregistrement:**
- Démarrage/arrêt d'enregistrement par appel
- Stockage sécurisé avec métadonnées
- Transcription automatique post-appel

**Modes Dialer:**
| Mode | Description | Ratio |
|------|-------------|-------|
| Manual | L'agent compose manuellement | 1:1 |
| Preview | L'agent voit la fiche avant appel | 1:1 |
| Progressive | Appel auto après disponibilité | 1:1 |
| Predictive | Algorithme prédictif multi-appels | N:1 |

### 3.3 Service d'Intelligence Artificielle

**Pipeline Audio Temps Réel:**
```
Appel → FreeSWITCH Audio Stream → WebSocket → AI Service
  → Whisper (STT) → Transcription texte
    → Analyse de Sentiment (score + label)
    → Agent Assist (suggestions GPT-4)
    → Détection de Fraude (mots-clés + patterns)
  → Résultats → WebSocket → Frontend (Agent + Superviseur)
```

**Endpoints IA:**

| Endpoint | Fonction | Modèle |
|----------|----------|--------|
| `/transcribe` | Speech-to-Text | Whisper |
| `/summarize` | Résumé d'appel | GPT-4 |
| `/sentiment` | Analyse de sentiment | NLP natif |
| `/quality-score` | Scoring qualité agent | Scoring algorithmique |
| `/agent-assist` | Suggestions temps réel | GPT-4 |
| `/fraud-detection` | Détection de fraude | ML (mots-clés) |
| `/voice-biometrics` | Biométrie vocale | Stub (intégration tierce) |
| `/tts` | Synthèse vocale | API configurable |
| `/coaching` | Coaching IA agent | GPT-4 |

### 3.4 Frontend — Design System

**Identité Visuelle:**
- Palette primaire : Orange gradient (`#fff7ed` → `#7c2d12`)
- Fond : Gradient linéaire `135deg, #fff7ed 0%, #ffffff 50%, #ffedd5 100%`
- Style : Glassmorphisme premium (backdrop-blur, bg-white/40, border-white/30)
- Police : Inter (system-ui fallback)
- Branding : "CallMe" — "by Ainsi Consulting"

**Composants Réutilisables:**
| Classe CSS | Usage |
|------------|-------|
| `.glass-card` | Carte semi-transparente avec blur |
| `.glass-card-solid` | Carte plus opaque |
| `.glass-button` | Bouton gradient orange |
| `.glass-button-secondary` | Bouton secondaire translucide |
| `.glass-input` | Champ de saisie translucide |
| `.glass-badge` | Badge/pill |
| `.glass-sidebar` | Sidebar avec blur |
| `.glass-header` | Header avec blur |
| `.gradient-text` | Texte gradient orange |
| `.stat-card` | Carte statistique avec hover |
| `.sidebar-link` | Lien de navigation sidebar |

**Interfaces Principales:**

1. **Agent Softphone** : Dial pad WebRTC, transcription live, sentiment, suggestions IA, script d'appel
2. **Supervisor Wallboard** : Grille agents temps réel, file d'attente, alertes IA, KPIs live
3. **Admin Dashboard** : KPIs globaux, actions rapides, activité récente, performance
4. **Éditeur IVR** : Interface drag-and-drop pour configurer les flux IVR
5. **Contacts CRM** : Gestion contacts avec tags, scoring, recherche multi-critères

---

## 4. Communication Temps Réel

### 4.1 WebSocket Architecture
```
Client (React) ←→ Socket.io Server ←→ Redis PubSub ←→ Autres instances Backend
                      ↕
                   Rooms:
                   - tenant:{tenantId}
                   - call:{callId}
                   - agent:{agentId}
```

### 4.2 Events
| Direction | Event | Données |
|-----------|-------|---------|
| Client→Server | `agent:status` | `{ status }` |
| Server→Client | `agent:status_update` | `{ userId, status, currentCallId }` |
| Server→Client | `queue:update` | `[{ callId, phoneNumber, waitTime }]` |
| Server→Client | `ai:alert` | `{ title, message }` |
| Server→Client | `call:sentiment_update` | `{ callId, sentiment, agentId }` |
| Server→Client | `notification` | `{ type, title, message }` |

### 4.3 Système de Notifications
- Notifications stockées dans le store Zustand (max 50)
- Types : `info`, `warning`, `error`, `success`, `ai_alert`
- Badge compteur non-lus dans le header
- Panel déroulant avec historique

---

## 5. Infrastructure & Déploiement

### 5.1 Docker Compose (Développement)
```yaml
services:
  postgres:  # Port 5432, DB: callme_dev
  redis:     # Port 6379
  backend:   # Port 3000, dépend de postgres + redis
  frontend:  # Port 5173 (dev) / 80 (prod)
  ai-service: # Port 8000
  freeswitch: # Ports 5060 (SIP), 5066 (WS), 7443 (WSS)
```

### 5.2 Kubernetes (Production)
- Deployment avec 2+ replicas et autoscaling HPA
- Health checks: liveness (`/health`) + readiness
- Resource limits: 256Mi-512Mi RAM, 100m-500m CPU
- Secrets Kubernetes pour variables sensibles
- Ingress avec TLS

### 5.3 Variables d'Environnement
```env
# Base de données
DATABASE_URL=postgresql://callme:callme_dev@localhost:5432/callme_dev

# Redis
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=<secret-production>
JWT_REFRESH_SECRET=<secret-production>

# AI Service
AI_SERVICE_URL=http://ai-service:8000
OPENAI_API_KEY=<clé-api>

# FreeSWITCH
FREESWITCH_ESL_HOST=freeswitch
FREESWITCH_ESL_PORT=8021
FREESWITCH_ESL_PASSWORD=<password>

# Frontend
VITE_API_URL=http://localhost:3000
```

---

## 6. Sécurité

### 6.1 Mesures Implémentées
- Authentification JWT avec rotation de tokens
- Isolation multi-tenant stricte (tenantId obligatoire sur tous les modèles)
- Rate limiting (100 req/15min)
- Headers de sécurité (Helmet.js)
- Hash bcrypt (12 rounds) pour les mots de passe
- CORS configurable
- Validation d'entrée avec Zod
- Pas de secrets dans le code source (.env.example uniquement)

### 6.2 Détection de Fraude IA
- Analyse des mots-clés suspects en temps réel
- Score de risque (LOW/MEDIUM/HIGH)
- Alertes automatiques au superviseur
- Biométrie vocale (vérification/enrôlement)

---

## 7. Performance & Scalabilité

### 7.1 Optimisations
- Index PostgreSQL sur tenantId, agentId, campaignId, startedAt
- Redis pour cache et sessions
- WebSocket rooms pour cibler les broadcasts
- Lazy loading des pages frontend (React.lazy)
- Compression des assets (Vite build)

### 7.2 Métriques Cibles
| Métrique | Cible |
|----------|-------|
| Temps de réponse API (P95) | < 200ms |
| Latence WebSocket | < 50ms |
| Transcription STT | < 2s |
| Analyse sentiment | < 500ms |
| Agent Assist | < 3s |
| Capacité agents simultanés | 500+ par instance |

---

## 8. Roadmap

### Phase 1 (Complétée) ✓
- Architecture monorepo
- Backend complet (Auth, Users, Leads, Calls, Campaigns, Reports)
- Frontend glassmorphisme (15+ pages)
- Service IA basique (transcription, résumé, sentiment, qualité)
- Config FreeSWITCH
- Docker Compose + K8s

### Phase 2 (Actuelle) ✓
- Contacts CRM enrichis
- AI Orchestrator backend
- Telephony adapter (ESL)
- Agent Assist, Fraud Detection, Voice Biometrics, TTS, Coaching IA
- Éditeur IVR drag-and-drop
- Système de notifications temps réel
- WebSocket store + live updates
- Documentation technique complète
- Infrastructure Terraform
- Tests stubs

### Phase 3 (Planifiée)
- WebRTC intégration complète (SIP.js)
- Predictive dialer algorithme
- Base de connaissances vectorielle (RAG)
- Tableau de bord analytics avancé
- Intégration CRM tiers (Salesforce, HubSpot)
- Mobile responsive complet
- Audit de sécurité
- Tests E2E (Playwright)

---

*Document de Spécification Technique — CallMe v0.2.0*
*Développé par **Ainsi Consulting***

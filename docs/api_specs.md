# API Specifications — CallMe v0.2.0

Base URL: `http://localhost:3000/api/v1`

## Authentication

Toutes les routes protégées requièrent un header:
```
Authorization: Bearer <jwt_token>
```

### POST `/auth/register`
Créer un compte et un tenant.

**Body:**
```json
{
  "tenantName": "Mon Entreprise",
  "tenantSlug": "mon-entreprise",
  "email": "admin@example.com",
  "password": "secret123",
  "firstName": "Jean",
  "lastName": "Martin"
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "user": { "id": "uuid", "email": "admin@example.com", "role": "ADMIN" },
    "tenant": { "id": "uuid", "name": "Mon Entreprise", "slug": "mon-entreprise" },
    "token": "jwt...",
    "refreshToken": "jwt..."
  }
}
```

### POST `/auth/login`
```json
{ "email": "admin@example.com", "password": "secret123" }
```

### POST `/auth/refresh`
```json
{ "refreshToken": "jwt..." }
```

### GET `/auth/me`
Retourne l'utilisateur courant.

### GET `/auth/permissions`
Retourne les permissions du rôle courant.

---

## Users

### GET `/users`
Liste les utilisateurs du tenant.

**Query:** `?search=&role=AGENT&status=ACTIVE&page=1&limit=20`

### GET `/users/:id`
### POST `/users`
```json
{
  "email": "agent@example.com",
  "password": "secret123",
  "firstName": "Marie",
  "lastName": "Dupont",
  "role": "AGENT",
  "extension": "1001"
}
```
### PUT `/users/:id`
### DELETE `/users/:id`

---

## Leads

### GET `/leads`
**Query:** `?search=&status=NEW&source=MANUAL&page=1&limit=20`

### GET `/leads/:id`
### POST `/leads`
```json
{
  "firstName": "Pierre",
  "lastName": "Bernard",
  "phone": "+33612345678",
  "email": "pierre@example.com",
  "company": "BigCo",
  "source": "CAMPAIGN",
  "score": 75
}
```
### PUT `/leads/:id`
### DELETE `/leads/:id`

---

## Contacts

### GET `/contacts`
**Query:** `?search=&page=1&limit=20`

### GET `/contacts/:id`
### POST `/contacts`
```json
{
  "leadId": "uuid",
  "firstName": "Jean",
  "lastName": "Martin",
  "phone": "+33612345678",
  "email": "jean@example.com",
  "company": "Tech Corp",
  "address": "10 rue de Paris",
  "city": "Paris",
  "country": "France",
  "tags": ["VIP", "Enterprise"]
}
```
### PUT `/contacts/:id`
### DELETE `/contacts/:id`

---

## Calls

### GET `/calls`
**Query:** `?direction=INBOUND&status=COMPLETED&agentId=uuid&startDate=&endDate=&page=1&limit=20`

### GET `/calls/:id`
### POST `/calls`
```json
{
  "leadId": "uuid",
  "agentId": "uuid",
  "campaignId": "uuid",
  "direction": "OUTBOUND",
  "phoneNumber": "+33612345678"
}
```
### PUT `/calls/:id`
### DELETE `/calls/:id`

---

## Campaigns

### GET `/campaigns`
**Query:** `?status=ACTIVE&type=PREDICTIVE&page=1&limit=20`

### GET `/campaigns/:id`
### POST `/campaigns`
```json
{
  "name": "Campagne Q1",
  "description": "Campagne commerciale Q1 2025",
  "type": "PROGRESSIVE",
  "maxConcurrent": 5,
  "callsPerAgent": 2,
  "script": "Bonjour, je vous appelle de...",
  "dialerConfig": { "maxRetries": 3, "retryDelay": 300 }
}
```
### PUT `/campaigns/:id`
### DELETE `/campaigns/:id`

---

## Reports

### GET `/reports/dashboard`
Retourne les KPIs du tableau de bord.

**Response:**
```json
{
  "success": true,
  "data": {
    "totalAgents": 25,
    "activeAgents": 18,
    "totalLeads": 1500,
    "totalCalls": 8750,
    "todayCalls": 245,
    "activeCampaigns": 4,
    "avgCallDuration": 208
  }
}
```

---

## AI Orchestrator

### GET `/ai/health`
Vérifier la disponibilité du service IA.

### POST `/ai/transcribe`
```json
{ "audioUrl": "https://storage/recordings/call-123.wav", "language": "fr" }
```

### POST `/ai/summarize`
```json
{ "text": "Transcription de l'appel...", "maxLength": 200 }
```

### POST `/ai/sentiment`
```json
{ "text": "Le client est très satisfait du service..." }
```

**Response:**
```json
{ "success": true, "data": { "score": 0.85, "label": "POSITIVE", "confidence": 0.92 } }
```

### POST `/ai/quality-score`
```json
{ "transcription": "...", "agentId": "uuid" }
```

### POST `/ai/agent-assist`
```json
{
  "transcription": "Le client demande des informations sur...",
  "context": { "campaign": "Q1 Sales" },
  "leadInfo": { "company": "BigCo", "score": 85 }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "suggestions": ["Proposez le plan Premium", "Mentionnez la promo -20%"],
    "knowledge_results": [{"title": "FAQ Produit", "content": "..."}],
    "next_best_action": "Upgrade vers Premium",
    "script_prompt": "Permettez-moi de vous présenter..."
  }
}
```

### POST `/ai/fraud-detection`
```json
{ "callId": "uuid", "transcription": "...", "metadata": {} }
```

### POST `/ai/voice-biometrics`
```json
{ "audioUrl": "...", "speakerId": "spk_001", "action": "verify" }
```

### POST `/ai/tts`
```json
{ "text": "Bienvenue chez CallMe", "voice": "fr-FR-Standard-A", "speed": 1.0 }
```

### POST `/ai/coaching`
```json
{ "agentId": "uuid", "callIds": ["uuid1", "uuid2"], "type": "evaluation" }
```

---

## Telephony

### POST `/telephony/originate`
```json
{ "destination": "+33612345678", "callerId": "+33100000001", "agentExtension": "1001" }
```

### POST `/telephony/hangup`
```json
{ "channelUuid": "fs-uuid" }
```

### POST `/telephony/transfer`
```json
{ "channelUuid": "fs-uuid", "destination": "1002", "transferType": "blind" }
```

### POST `/telephony/hold`
```json
{ "channelUuid": "fs-uuid", "action": "hold" }
```

### POST `/telephony/mute`
```json
{ "channelUuid": "fs-uuid", "action": "mute" }
```

### POST `/telephony/conference`
```json
{ "conferenceId": "conf-001", "action": "create" }
```

### POST `/telephony/spy`
```json
{ "targetExtension": "1001", "supervisorExtension": "2001", "mode": "whisper" }
```

### POST `/telephony/recording`
```json
{ "channelUuid": "fs-uuid", "action": "start", "filePath": "/recordings/call-123.wav" }
```

### GET `/telephony/status`
### GET `/telephony/channels`

---

## WebSocket Events

Connect: `io(API_URL, { auth: { token } })`

### Client → Server
| Event | Payload | Description |
|-------|---------|-------------|
| `agent:status` | `{ status: 'AVAILABLE' }` | Changement de statut agent |
| `call:join` | `{ callId }` | Rejoindre un appel (room) |
| `call:leave` | `{ callId }` | Quitter un appel |

### Server → Client
| Event | Payload | Description |
|-------|---------|-------------|
| `agent:status_update` | `{ userId, status, ... }` | MAJ statut agent |
| `queue:update` | `[{ callId, phoneNumber, waitTime }]` | MAJ file d'attente |
| `ai:alert` | `{ title, message }` | Alerte IA |
| `call:sentiment_update` | `{ callId, sentiment, agentId }` | MAJ sentiment |
| `notification` | `{ type, title, message }` | Notification générique |

---

## Codes d'Erreur

| Code | Description |
|------|-------------|
| 400 | Validation error (corps de requête invalide) |
| 401 | Non authentifié (token manquant/expiré) |
| 403 | Non autorisé (permissions insuffisantes) |
| 404 | Ressource non trouvée |
| 409 | Conflit (email déjà utilisé, etc.) |
| 429 | Rate limit dépassé |
| 500 | Erreur serveur |
| 503 | Service IA indisponible |

---

*Développé par **Ainsi Consulting** — CallMe v0.2.0*

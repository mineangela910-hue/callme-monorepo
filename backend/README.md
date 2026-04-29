# CallMe Backend

Backend API Node.js/TypeScript pour la plateforme CallMe Cloud Call Center.

## Stack
- **Runtime:** Node.js 20+
- **Framework:** Express 4.21
- **Langage:** TypeScript 5.7
- **ORM:** Prisma 6.5
- **Base de données:** PostgreSQL 15+
- **Cache:** Redis 7+
- **WebSocket:** Socket.io 4.8
- **Auth:** JWT
- **Validation:** Zod

## Installation
```bash
npm install
npx prisma generate
```

## Développement
```bash
# Démarrer le serveur de développement
npm run dev

# Migrations base de données
npm run db:migrate

# Seed de données démo
npm run db:seed

# Prisma Studio (GUI BDD)
npm run db:studio
```

## API Routes

| Prefix | Module | Description |
|--------|--------|-------------|
| `/api/v1/auth` | Auth | Login, Register, Refresh, Me |
| `/api/v1/users` | Users | CRUD utilisateurs |
| `/api/v1/leads` | Leads | CRUD leads CRM |
| `/api/v1/contacts` | Contacts | CRUD contacts enrichis |
| `/api/v1/calls` | Calls | CRUD appels |
| `/api/v1/campaigns` | Campaigns | CRUD campagnes |
| `/api/v1/reports` | Reports | Dashboard, statistiques |
| `/api/v1/ai` | AI Orchestrator | Proxy vers service IA |
| `/api/v1/telephony` | Telephony | Contrôle FreeSWITCH |

## Scripts
```bash
npm run build      # Compilation TypeScript
npm run lint       # ESLint
npm run typecheck  # Vérification types
npm run test       # Jest
```

## Variables d'Environnement
Voir `../.env.example` pour la liste complète.

---
*Développé par Ainsi Consulting*

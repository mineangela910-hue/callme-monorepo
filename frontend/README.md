# CallMe Frontend

Interface utilisateur React/TypeScript pour la plateforme CallMe Cloud Call Center.

## Stack
- **Framework:** React 18.3
- **Build:** Vite 6.x
- **Styling:** Tailwind CSS 3.4 (glassmorphisme orange)
- **State:** Zustand 5
- **Charts:** Recharts 2.15
- **Icons:** Lucide React
- **HTTP:** Axios

## Installation
```bash
npm install
```

## Développement
```bash
npm run dev       # Serveur dev (port 5173)
npm run build     # Build production
npm run preview   # Prévisualisation build
```

## Pages

### Auth
- `/login` — Connexion
- `/register` — Création de compte

### Admin / Manager
- `/admin` — Dashboard KPIs
- `/admin/users` — Gestion utilisateurs
- `/admin/campaigns` — Gestion campagnes
- `/admin/leads` — Gestion leads
- `/admin/calls` — Vue appels
- `/admin/contacts` — CRM contacts
- `/admin/reports` — Rapports
- `/admin/ivr-editor` — Éditeur de flux IVR
- `/admin/settings` — Paramètres

### Agent
- `/agent` — Softphone (dial pad, transcription live, IA)
- `/agent/leads` — Leads assignés
- `/agent/calls` — Historique appels

### Superviseur
- `/supervisor` — Wallboard temps réel
- `/supervisor/agents` — Gestion agents
- `/supervisor/calls` — Appels live
- `/supervisor/reports` — Rapports

## Design System
Style glassmorphisme premium avec gradient orange et blanc.
Composants CSS : `.glass-card`, `.glass-button`, `.glass-input`, `.gradient-text`

---
*Développé par Ainsi Consulting*

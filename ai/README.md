# CallMe AI Service

Service d'Intelligence Artificielle Python/FastAPI pour la plateforme CallMe.

## Stack
- **Framework:** FastAPI
- **STT:** OpenAI Whisper API
- **LLM:** GPT-4 (OpenAI)
- **Sentiment:** NLP natif + API

## Installation
```bash
pip install -r requirements.txt
```

## Démarrage
```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

## Endpoints

| Endpoint | Méthode | Description |
|----------|---------|-------------|
| `/health` | GET | Health check |
| `/api/v1/transcribe` | POST | Transcription audio (Whisper) |
| `/api/v1/summarize` | POST | Résumé d'appel (GPT-4) |
| `/api/v1/sentiment` | POST | Analyse de sentiment |
| `/api/v1/quality-score` | POST | Scoring qualité agent |
| `/api/v1/agent-assist` | POST | Suggestions temps réel (GPT-4) |
| `/api/v1/fraud-detection` | POST | Détection de fraude |
| `/api/v1/voice-biometrics` | POST | Biométrie vocale |
| `/api/v1/tts` | POST | Synthèse vocale |
| `/api/v1/coaching` | POST | Coaching IA agent |

## Mode Démo
Sans `OPENAI_API_KEY`, les endpoints retournent des données de démonstration réalistes.

---
*Développé par Ainsi Consulting*

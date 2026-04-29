# CALLME AI Service

Python-based AI/ML service for:
- Call transcription (Whisper)
- Call summarization (GPT-4)
- Quality scoring
- Sentiment analysis
- Agent coaching

## Services

### Transcription
- Whisper (OpenAI)
- Faster Whisper (optimized)
- Local models (Ollama)

### Summarization
- GPT-4 (premium)
- Claude (fallback)
- Local LLM (Ollama)

### Quality Scoring
- Script compliance
- Voice quality
- Objection handling
- Closing effectiveness

## API

```
POST /api/v1/transcribe
POST /api/v1/summarize
POST /api/v1/quality-score
```

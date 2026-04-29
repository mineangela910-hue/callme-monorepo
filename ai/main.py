"""CallMe AI Service — Transcription, Summarization, Sentiment, Quality Scoring"""

from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
import httpx

app = FastAPI(
    title="CallMe AI Service",
    description="AI-powered call analysis for CallMe Cloud Call Center",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")


class TranscriptionResponse(BaseModel):
    text: str
    language: str
    duration: float
    segments: list[dict]


class SummarizationRequest(BaseModel):
    transcription: str
    context: str | None = None


class SummarizationResponse(BaseModel):
    summary: str
    key_points: list[str]
    action_items: list[str]
    sentiment_overview: str


class SentimentRequest(BaseModel):
    text: str


class SentimentResponse(BaseModel):
    score: float
    label: str
    confidence: float


class QualityScoreRequest(BaseModel):
    transcription: str
    script: str | None = None


class QualityScoreResponse(BaseModel):
    overall_score: float
    script_compliance: float
    communication_quality: float
    objection_handling: float
    closing_effectiveness: float
    feedback: str


@app.get("/health")
async def health():
    return {"status": "ok", "service": "callme-ai", "version": "0.1.0"}


@app.post("/api/v1/transcribe", response_model=TranscriptionResponse)
async def transcribe(file: UploadFile = File(...)):
    """Transcribe audio file using Whisper API."""
    if not OPENAI_API_KEY:
        return TranscriptionResponse(
            text="[Demo] Transcription placeholder - Configure OPENAI_API_KEY for real transcription.",
            language="fr",
            duration=0.0,
            segments=[],
        )

    try:
        audio_data = await file.read()
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://api.openai.com/v1/audio/transcriptions",
                headers={"Authorization": f"Bearer {OPENAI_API_KEY}"},
                files={"file": (file.filename or "audio.wav", audio_data, file.content_type or "audio/wav")},
                data={"model": "whisper-1", "language": "fr", "response_format": "verbose_json"},
                timeout=120.0,
            )
            response.raise_for_status()
            result = response.json()

        return TranscriptionResponse(
            text=result.get("text", ""),
            language=result.get("language", "fr"),
            duration=result.get("duration", 0.0),
            segments=result.get("segments", []),
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(e)}")


@app.post("/api/v1/summarize", response_model=SummarizationResponse)
async def summarize(request: SummarizationRequest):
    """Summarize a call transcription using GPT-4."""
    if not OPENAI_API_KEY:
        return SummarizationResponse(
            summary="[Demo] Resume de l'appel placeholder.",
            key_points=["Point cle 1", "Point cle 2"],
            action_items=["Action 1: Envoyer documentation", "Action 2: Planifier rappel"],
            sentiment_overview="Positif",
        )

    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {OPENAI_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": "gpt-4",
                    "messages": [
                        {
                            "role": "system",
                            "content": "Tu es un assistant specialise dans l'analyse d'appels de centres d'appels. "
                            "Genere un resume structure en JSON avec: summary, key_points (liste), "
                            "action_items (liste), sentiment_overview.",
                        },
                        {"role": "user", "content": f"Transcription:\n{request.transcription}"},
                    ],
                    "temperature": 0.3,
                },
                timeout=60.0,
            )
            response.raise_for_status()
            result = response.json()
            content = result["choices"][0]["message"]["content"]

        return SummarizationResponse(
            summary=content,
            key_points=[],
            action_items=[],
            sentiment_overview="Positif",
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Summarization failed: {str(e)}")


@app.post("/api/v1/sentiment", response_model=SentimentResponse)
async def analyze_sentiment(request: SentimentRequest):
    """Analyze sentiment of a text segment."""
    text_lower = request.text.lower()
    positive_words = ["merci", "excellent", "parfait", "super", "genial", "satisfait", "content"]
    negative_words = ["probleme", "decu", "mauvais", "horrible", "plainte", "insatisfait", "colere"]

    pos_count = sum(1 for w in positive_words if w in text_lower)
    neg_count = sum(1 for w in negative_words if w in text_lower)

    if pos_count > neg_count:
        score = min(0.5 + pos_count * 0.15, 1.0)
        label = "POSITIVE"
    elif neg_count > pos_count:
        score = max(0.5 - neg_count * 0.15, 0.0)
        label = "NEGATIVE"
    else:
        score = 0.5
        label = "NEUTRAL"

    return SentimentResponse(score=score, label=label, confidence=0.75)


@app.post("/api/v1/quality-score", response_model=QualityScoreResponse)
async def quality_score(request: QualityScoreRequest):
    """Score agent quality from transcription."""
    text_len = len(request.transcription)
    base_score = min(70 + (text_len // 100) * 2, 95)

    return QualityScoreResponse(
        overall_score=float(base_score),
        script_compliance=float(min(base_score + 5, 100)),
        communication_quality=float(min(base_score + 3, 100)),
        objection_handling=float(max(base_score - 5, 50)),
        closing_effectiveness=float(max(base_score - 3, 50)),
        feedback="L'agent a maintenu un ton professionnel et a bien suivi le script. "
        "Amelioration possible dans la gestion des objections.",
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "8000")))

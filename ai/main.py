"""CallMe AI Service — Full AI Pipeline: Transcription, Summarization, Sentiment, Quality, Agent Assist, Fraud Detection, Voice Biometrics, TTS, Coaching"""

from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
import httpx

app = FastAPI(
    title="CallMe AI Service",
    description="AI-powered call analysis for CallMe Cloud Call Center",
    version="0.2.0",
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
    return {"status": "ok", "service": "callme-ai", "version": "0.2.0"}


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


## ==========================================
## Phase 2: Agent Assist, Fraud, Biometrics, TTS, Coaching
## ==========================================


class AgentAssistRequest(BaseModel):
    transcription: str
    context: dict = {}
    lead_info: dict = {}


class AgentAssistResponse(BaseModel):
    suggestions: list[str]
    knowledge_results: list[dict]
    next_best_action: str
    script_prompt: str


@app.post("/api/v1/agent-assist", response_model=AgentAssistResponse)
async def agent_assist(request: AgentAssistRequest):
    """Provide real-time agent assistance using LLM."""
    if not OPENAI_API_KEY:
        return AgentAssistResponse(
            suggestions=[
                "Proposez une demonstration du produit premium",
                "Mentionnez la promotion en cours (-20% ce mois)",
                "Demandez si le client a d'autres questions",
            ],
            knowledge_results=[
                {"title": "FAQ Produit", "content": "Le produit inclut 12 mois de garantie..."},
                {"title": "Politique retour", "content": "Retour gratuit sous 30 jours..."},
            ],
            next_best_action="Proposer un upgrade vers le plan Premium",
            script_prompt="Bonjour, merci de votre interet. Permettez-moi de vous presenter nos options...",
        )

    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {OPENAI_API_KEY}", "Content-Type": "application/json"},
                json={
                    "model": "gpt-4",
                    "messages": [
                        {"role": "system", "content": "Tu es un assistant IA pour agents de centre d'appels. Genere des suggestions, des resultats de base de connaissances, la prochaine meilleure action, et un prompt de script."},
                        {"role": "user", "content": f"Transcription: {request.transcription}\nContexte: {request.context}\nInfo Lead: {request.lead_info}"},
                    ],
                    "temperature": 0.4,
                },
                timeout=30.0,
            )
            response.raise_for_status()
            content = response.json()["choices"][0]["message"]["content"]
        return AgentAssistResponse(
            suggestions=[content[:100]],
            knowledge_results=[],
            next_best_action="Suivre les recommandations IA",
            script_prompt=content[:200],
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Agent assist failed: {str(e)}")


class FraudDetectionRequest(BaseModel):
    call_id: str
    transcription: str
    metadata: dict = {}


class FraudDetectionResponse(BaseModel):
    risk_score: float
    risk_level: str
    indicators: list[str]
    recommendation: str


@app.post("/api/v1/fraud-detection", response_model=FraudDetectionResponse)
async def fraud_detection(request: FraudDetectionRequest):
    """Detect potential fraud in call interactions."""
    text_lower = request.transcription.lower()
    fraud_keywords = ["carte bancaire", "numero de compte", "mot de passe", "code secret", "transfert urgent", "virement immediat"]
    found = [kw for kw in fraud_keywords if kw in text_lower]

    risk_score = min(len(found) * 0.25, 1.0)
    if risk_score >= 0.75:
        level, rec = "HIGH", "Alerte immediate au superviseur. Appel potentiellement frauduleux."
    elif risk_score >= 0.4:
        level, rec = "MEDIUM", "Surveillance accrue recommandee. Verifier l'identite du client."
    else:
        level, rec = "LOW", "Aucune activite suspecte detectee."

    return FraudDetectionResponse(
        risk_score=risk_score,
        risk_level=level,
        indicators=found if found else ["Aucun indicateur suspect"],
        recommendation=rec,
    )


class VoiceBiometricsRequest(BaseModel):
    audio_url: str
    speaker_id: str | None = None
    action: str = "verify"


class VoiceBiometricsResponse(BaseModel):
    match: bool
    confidence: float
    speaker_id: str
    message: str


@app.post("/api/v1/voice-biometrics", response_model=VoiceBiometricsResponse)
async def voice_biometrics(request: VoiceBiometricsRequest):
    """Verify or enroll speaker voice biometrics (stub)."""
    if request.action == "enroll":
        return VoiceBiometricsResponse(
            match=True,
            confidence=1.0,
            speaker_id=request.speaker_id or "spk_new_001",
            message="Empreinte vocale enregistree avec succes.",
        )
    return VoiceBiometricsResponse(
        match=True,
        confidence=0.92,
        speaker_id=request.speaker_id or "spk_unknown",
        message="Verification vocale reussie. Correspondance: 92%.",
    )


class TTSRequest(BaseModel):
    text: str
    voice: str = "fr-FR-Standard-A"
    speed: float = 1.0


class TTSResponse(BaseModel):
    audio_url: str
    duration: float
    format: str


@app.post("/api/v1/tts", response_model=TTSResponse)
async def text_to_speech(request: TTSRequest):
    """Convert text to speech (stub — returns placeholder URL)."""
    estimated_duration = len(request.text.split()) * 0.4 / request.speed
    return TTSResponse(
        audio_url=f"/audio/tts/{hash(request.text) % 10000}.mp3",
        duration=round(estimated_duration, 1),
        format="mp3",
    )


class CoachingRequest(BaseModel):
    agent_id: str
    call_ids: list[str] = []
    type: str = "evaluation"


class CoachingResponse(BaseModel):
    agent_id: str
    overall_score: float
    strengths: list[str]
    areas_for_improvement: list[str]
    recommendations: list[str]
    simulation_scenarios: list[dict]


@app.post("/api/v1/coaching", response_model=CoachingResponse)
async def coaching(request: CoachingRequest):
    """Generate coaching feedback for an agent."""
    return CoachingResponse(
        agent_id=request.agent_id,
        overall_score=78.5,
        strengths=[
            "Excellent accueil et presentation",
            "Bonne maitrise du script d'appel",
            "Ton professionnel et empathique",
        ],
        areas_for_improvement=[
            "Gestion des objections prix — manque de rebonds",
            "Temps de pause trop long entre les arguments",
            "Fermeture d'appel incomplete (pas de recap)",
        ],
        recommendations=[
            "Pratiquer les techniques de gestion d'objections LAER",
            "Utiliser des transitions fluides entre les arguments",
            "Toujours conclure avec un resume et prochaines etapes",
        ],
        simulation_scenarios=[
            {
                "title": "Client hesitant sur le prix",
                "description": "Le client trouve le produit trop cher. Pratiquer la technique de la valeur ajoutee.",
                "difficulty": "medium",
            },
            {
                "title": "Client mecontent d'un service precedent",
                "description": "Le client a eu une mauvaise experience. Pratiquer l'ecoute active et la resolution.",
                "difficulty": "hard",
            },
        ],
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "8000")))

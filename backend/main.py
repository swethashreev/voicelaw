import sys
import os
import asyncio

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from typing import Literal, Optional
from fastapi.middleware.cors import CORSMiddleware

from services.privacy_filter import PrivacyFilter
from services.legal_ai import LegalAI
from services.risk_assessment import RiskAssessor
from services.bhashini import BhashiniService
from services.legal_chat import (
    LegalAssistantError,
    LegalAssistantNotConfigured,
    LegalAssistantProviderError,
    LegalChatAssistant,
)
from services.legal_retrieval import IndiaCodeRetriever

app = FastAPI(
    title="VoiceLaw Backend", 
    description="AI legal information, official Indian law references, and multilingual assistance",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ProcessRequest(BaseModel):
    extracted_text: str
    target_language: str = "hi"
    
class ProcessResponse(BaseModel):
    original_text: str
    scrubbed_text: str
    legal_context: str
    explanation: str
    risk_level: str
    risk_color: str
    action_item: str
    risk_title: Optional[str] = None
    audio_url: Optional[str] = None

class TranslateUIRequest(BaseModel):
    texts: list[str]
    target_language: str

class ConversationTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)

class ChatRequest(BaseModel):
    extracted_text: str = Field(default="", max_length=24000)
    message: str = Field(min_length=1, max_length=4000)
    target_language: Literal[
        "en-IN",
        "hi-IN",
        "ta-IN",
        "te-IN",
        "ml-IN",
        "kn-IN",
        "bn-IN",
        "mr-IN",
        "gu-IN",
        "pa-IN",
        "ur-IN",
    ] = "en-IN"
    conversation_history: list[ConversationTurn] = Field(default_factory=list, max_length=20)

class LegalReference(BaseModel):
    title: str
    url: str
    act_number: Optional[str] = None
    year: Optional[str] = None
    jurisdiction: Optional[str] = None

class ChatResponse(BaseModel):
    reply: str
    audio_url: Optional[str] = None
    references: list[LegalReference] = Field(default_factory=list)
    source_warning: Optional[str] = None

privacy_filter = PrivacyFilter()
legal_ai = LegalAI()
risk_assessor = RiskAssessor()
bhashini = BhashiniService()
legal_chat = LegalChatAssistant()
legal_retriever = IndiaCodeRetriever()

@app.post("/api/v1/translate_ui")
async def translate_ui(request: TranslateUIRequest):
    try:
        # Join texts with a unique delimiter to translate in one single request
        delimiter = " \n|||\n "
        combined_text = delimiter.join(request.texts)
        translated_combined = bhashini.translate(combined_text, request.target_language)
        
        # Split back out
        translated_texts = [t.strip() for t in translated_combined.split("|||")]
        
        # Fallback if split count doesn't match
        if len(translated_texts) != len(request.texts):
            translated_texts = []
            for text in request.texts:
                translated_texts.append(bhashini.translate(text, request.target_language))
                
        return {"translated_texts": translated_texts}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

FRONTEND_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "frontend")
FRONTEND_DIST_DIR = os.path.join(FRONTEND_DIR, "dist")
FRONTEND_PATH = os.path.join(FRONTEND_DIST_DIR, "index.html")

if os.path.isdir(os.path.join(FRONTEND_DIST_DIR, "assets")):
    app.mount(
        "/assets",
        StaticFiles(directory=os.path.join(FRONTEND_DIST_DIR, "assets")),
        name="frontend-assets",
    )

@app.get("/")
def read_root():
    if os.path.exists(FRONTEND_PATH):
        return FileResponse(FRONTEND_PATH)
    return {"status": "VoiceLaw Backend is running."}

@app.get("/api/status")
def api_status():
    return {"status": "VoiceLaw Backend is running."}

@app.post("/api/v1/process", response_model=ProcessResponse)
async def process_document(request: ProcessRequest):
    try:
        scrubbed_text = privacy_filter.anonymize(request.extracted_text)
        
        # Step 1: Document classification (Legal dispute vs. Academic/Personal non-legal record)
        classification = legal_ai.classify_document(scrubbed_text)
        
        # Step 2: Legal identification using InLegalBERT
        legal_context = legal_ai.find_law(scrubbed_text, classification)
        
        # Step 3: Risk and urgency evaluation
        risk_result = risk_assessor.assess_risk(scrubbed_text, legal_context, classification)
        
        # Step 4: Plain language explanation (Educational note vs. Legal notice breakdown)
        explanation_english = legal_ai.explain_in_plain_language(scrubbed_text, legal_context, classification)
        
        # Step 5: Translate to chosen language (Bhashini Pipeline)
        translated_explanation = bhashini.translate(explanation_english, request.target_language)
        translated_action = bhashini.translate(risk_result["action"], request.target_language)
        risk_title_raw = risk_result.get("title", f"{risk_result['color']} RISK LEVEL")
        translated_risk_title = bhashini.translate(risk_title_raw, request.target_language)
        translated_legal_context = bhashini.translate(legal_context, request.target_language)
        
        # Step 6: Generate Native Cloud Audio
        audio_url = bhashini.generate_audio(translated_explanation, request.target_language)
        
        return ProcessResponse(
            original_text=request.extracted_text,
            scrubbed_text=scrubbed_text,
            legal_context=translated_legal_context,
            explanation=translated_explanation,
            risk_level=risk_result["level"],
            risk_color=risk_result["color"],
            action_item=translated_action,
            risk_title=translated_risk_title,
            audio_url=audio_url
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/v1/chat", response_model=ChatResponse)
async def chat_with_ai(request: ChatRequest):
    if not request.message.strip():
        raise HTTPException(status_code=422, detail="A message is required.")
    if not legal_chat.is_configured:
        raise HTTPException(
            status_code=503,
            detail="The legal assistant is not configured yet. Set OPENAI_API_KEY and restart the backend.",
        )
    message = privacy_filter.anonymize(request.message.strip())
    document_text = privacy_filter.anonymize(request.extracted_text)
    history = [
        {
            "role": turn.role,
            "content": privacy_filter.anonymize(turn.content),
        }
        for turn in request.conversation_history[-20:]
    ]
    references, source_warning = await asyncio.to_thread(
        legal_retriever.retrieve,
        message,
        document_text,
    )
    try:
        reply = await asyncio.to_thread(
            legal_chat.respond,
            document_text,
            message,
            history,
            request.target_language,
            references,
            source_warning,
        )
    except LegalAssistantNotConfigured as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except LegalAssistantProviderError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
    except LegalAssistantError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error

    audio_url = await asyncio.to_thread(
        bhashini.generate_audio,
        reply,
        request.target_language,
    )
    return ChatResponse(
        reply=reply,
        audio_url=audio_url or None,
        references=references,
        source_warning=source_warning or None,
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

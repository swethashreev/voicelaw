# VoiceLaw

VoiceLaw is a multilingual legal-information assistant for understanding Indian legal documents and notices. It combines document OCR, privacy filtering, legal-context analysis, plain-language explanations, risk indicators, translation, and conversational assistance in a React interface.

> VoiceLaw provides general legal information, not legal advice. It should not replace a qualified advocate or official legal documents.

## Features

- Upload PDF or image documents and extract text with OCR.
- Paste or edit extracted document text.
- Remove common Aadhaar, phone, PAN, and email identifiers before provider requests.
- Analyze documents for legal context, urgency, risk, and recommended next steps.
- Chat in English and major Indian languages.
- Retrieve public India Code references when available.
- Generate translated audio for explanations.
- Review and listen to the extracted or analyzed document content.

## Project Structure

```text
backend/                  FastAPI API and legal-assistance services
frontend/                 React and Vite user interface
supabase/functions/       Optional Supabase Edge Function for Lexora AI
```

## Technology

- Frontend: React 19, Vite, Tailwind CSS, PDF.js, Tesseract.js
- Backend: Python, FastAPI, Pydantic
- AI and translation: OpenAI-compatible APIs, InLegalBERT-compatible workflows, Bhashini
- Optional serverless function: Supabase Edge Functions with Deno

## Getting Started

### Prerequisites

- Node.js 18 or newer
- Python 3.10 or newer
- An OpenAI-compatible provider API key
- Optional Bhashini credentials for translations and audio

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

The development server uses Vite's default address, usually `http://localhost:5173`.

### Backend

From the repository root:

```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

Copy `backend/.env.example` values into the environment used to launch the API, then start it:

```powershell
$env:OPENAI_API_KEY = "replace-with-your-provider-key"
$env:OPENAI_BASE_URL = "https://api.openai.com/v1"
$env:OPENAI_MODEL = "gpt-4o-mini"
python -m uvicorn main:app --reload
```

The backend is available at `http://localhost:8000` by default. API documentation is at `http://localhost:8000/docs`.

To use a different backend address in the frontend, set `VITE_API_BASE` before starting Vite:

```powershell
$env:VITE_API_BASE = "http://localhost:8000"
```

## Environment Variables

| Variable | Purpose |
| --- | --- |
| `OPENAI_API_KEY` | API key for the configured OpenAI-compatible provider |
| `OPENAI_BASE_URL` | Provider API base URL |
| `OPENAI_MODEL` | Provider model name |
| `OPENAI_TIMEOUT_SECONDS` | Optional chat-provider timeout |
| `GEMINI_API_KEY` | Supabase Lexora Edge Function Gemini API key |
| `VITE_API_BASE` | Optional frontend backend URL |

Never commit API keys or `.env` files.

## Supabase Edge Function

The optional `lexora-ai` function requires `GEMINI_API_KEY` and can be deployed with the Supabase CLI:

```powershell
supabase functions deploy lexora-ai --project-ref <project-ref>
supabase secrets set GEMINI_API_KEY=<your-key>
```

## Tests

Run the focused backend test suite:

```powershell
cd backend
python -m unittest discover -s tests
```

Build the frontend:

```powershell
cd frontend
npm run build
```

## Privacy

The backend filters common personal identifiers before sending document text to the configured chat provider. Name and address detection are not provided, so users should avoid sharing unnecessary personal details.

## Disclaimer

VoiceLaw is an informational and assistive application. Laws, section titles, notices, deadlines, and case-specific applicability can change. Verify official records and consult a qualified advocate for legal decisions.

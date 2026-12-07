# VoiceLaw backend

## Conversational legal assistant

The chat endpoint uses an OpenAI-compatible Chat Completions API. Copy `.env.example` values into the environment used to launch Uvicorn, provide your own API key, and restart the backend. `OPENAI_BASE_URL` and `OPENAI_MODEL` can point to another compatible provider. The key is read only by the backend and is never sent to the browser.

The assistant returns a configuration error rather than falling back to canned legal answers when no key is configured. Do not commit provider credentials.

For each chat turn, the backend sends the current document text and latest message after common Aadhaar, phone, PAN, and email patterns have been filtered, plus up to 20 prior turns, to the configured LLM provider. Name and address detection is not provided. Avoid including details that do not need to be shared with that provider.

## Official legal references

The backend searches India Code's public catalogue for relevant central section records. Responses include the section title, number, Act name, and official link. The catalogue response does not provide the full statutory text. The assistant is instructed not to treat a section title as verification of its detailed wording, deadlines, amendments, or case-specific applicability. Check the linked official record and consult qualified counsel for case-specific advice. If the catalogue is unavailable, the chat response includes a source warning.

## Run

From this directory, set the environment values and start the API:

```powershell
$env:OPENAI_API_KEY = "your-key"
python -m uvicorn main:app --reload
```

Run focused service tests with:

```powershell
python -m unittest discover -s tests
```

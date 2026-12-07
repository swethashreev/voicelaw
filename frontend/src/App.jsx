import { useRef, useState } from "react"

import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  AudioLines,
  BadgeCheck,
  BookOpenText,
  Check,
  ChevronDown,
  CircleAlert,
  Clock3,
  ExternalLink,
  FileCheck2,
  FileText,
  Globe2,
  Headphones,
  LoaderCircle,
  LockKeyhole,
  MessageCircle,
  Mic,
  Paperclip,
  Plus,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  X,
} from "lucide-react"

const API_BASE =
  import.meta.env.VITE_API_BASE ||
  `${window.location.protocol}//${window.location.hostname}:8000`

const LANGUAGES = [
  { code: "en-IN", label: "English", native: "English" },

  { code: "hi-IN", label: "Hindi", native: "हिन्दी" },

  { code: "ta-IN", label: "Tamil", native: "தமிழ்" },

  { code: "te-IN", label: "Telugu", native: "తెలుగు" },

  { code: "bn-IN", label: "Bengali", native: "বাংলা" },

  { code: "mr-IN", label: "Marathi", native: "मराठी" },

  { code: "gu-IN", label: "Gujarati", native: "ગુજરાતી" },

  { code: "kn-IN", label: "Kannada", native: "ಕನ್ನಡ" },

  { code: "ml-IN", label: "Malayalam", native: "മലയാളം" },

  { code: "pa-IN", label: "Punjabi", native: "ਪੰਜਾਬੀ" },

  { code: "ur-IN", label: "Urdu", native: "اردو" },
]

const SAMPLES = [
  {
    name: "Rental notice",

    icon: "01",

    text: "LEGAL NOTICE: You are hereby directed to vacate the residential premises within 15 days. The landlord claims rent arrears and threatens to file an eviction suit. Please explain what this notice means and what I should check before responding.",
  },

  {
    name: "Cheque notice",

    icon: "02",

    text: "DEMAND NOTICE UNDER SECTION 138 NEGOTIABLE INSTRUMENTS ACT: A cheque issued by me has been returned unpaid with the remark 'funds insufficient'. This notice asks me to make payment within 15 days or face further legal proceedings. What does this mean?",
  },

  {
    name: "Consumer complaint",

    icon: "03",

    text: "CONSUMER DISPUTE: The refrigerator purchased under my invoice has stopped working. The service center refused a warranty repair. I want to understand my options under the Consumer Protection Act, 2019.",
  },
]

const WELCOME_MESSAGES = {
  "en-IN":
    "Hello, I’m VoiceLaw — an AI legal information assistant, not a lawyer. Tell me a little about what happened, and I’ll help you understand the information and what details may matter.",
  "hi-IN":
    "नमस्ते, मैं VoiceLaw हूँ—एक AI कानूनी जानकारी सहायक, वकील नहीं। क्या हुआ, थोड़ा बताइए; मैं आपकी स्थिति समझने में मदद करूँगा।",
  "ta-IN":
    "வணக்கம், நான் VoiceLaw — ஒரு AI சட்டத் தகவல் உதவியாளர்; வழக்கறிஞர் அல்ல. என்ன நடந்தது என்பதைச் சுருக்கமாகச் சொல்லுங்கள்; உங்கள் நிலைமையைப் புரிந்துகொள்ள உதவுகிறேன்.",
  "te-IN":
    "నమస్కారం, నేను VoiceLaw — న్యాయవాది కాదు, AI చట్టపరమైన సమాచార సహాయకుడిని. ఏమి జరిగిందో కొంచెం చెప్పండి; మీ పరిస్థితిని అర్థం చేసుకోవడంలో సహాయపడతాను.",
  "ml-IN":
    "നമസ്കാരം, ഞാൻ VoiceLaw — അഭിഭാഷകൻ അല്ല, AI നിയമവിവര സഹായി. എന്താണ് സംഭവിച്ചതെന്ന് കുറച്ച് പറയൂ; നിങ്ങളുടെ സാഹചര്യം മനസ്സിലാക്കാൻ സഹായിക്കാം.",
  "kn-IN":
    "ನಮಸ್ಕಾರ, ನಾನು VoiceLaw — ವಕೀಲನಲ್ಲ, AI ಕಾನೂನು ಮಾಹಿತಿ ಸಹಾಯಕ. ಏನಾಯಿತು ಎಂದು ಸ್ವಲ್ಪ ತಿಳಿಸಿ; ನಿಮ್ಮ ಪರಿಸ್ಥಿತಿಯನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳಲು ಸಹಾಯ ಮಾಡುತ್ತೇನೆ.",
}

function getWelcomeMessage(language) {
  return {
    role: "assistant",
    text: WELCOME_MESSAGES[language] || WELCOME_MESSAGES["en-IN"],
  }
}

function getSuggestedQuestions(text) {
  const content = text.toLowerCase()

  if (/rent|tenant|landlord|lease|evict|property/.test(content)) {
    return [
      "What deadline should I look for?",

      "What records may be useful?",

      "What details depend on my state?",
    ]
  }

  if (/cheque|check|138|dishonou?r/.test(content)) {
    return [
      "What dates in this notice matter?",

      "What documents should I keep?",

      "What should I clarify before replying?",
    ]
  }

  if (/fir|police|arrest|bail|criminal/.test(content)) {
    return [
      "What details in this notice matter?",

      "What should I do if there is a court date?",

      "Where can I get urgent legal help?",
    ]
  }

  if (/consumer|refund|warranty|defect|product/.test(content)) {
    return [
      "What proof should I keep?",

      "What options might be available?",

      "What details should I clarify?",
    ]
  }

  return [
    "I received a legal notice. What should I check?",

    "What details do you need to understand my situation?",

    "Which documents might be relevant?",
  ]
}

function getRiskStyle(color) {
  if (color === "Red") {
    return {
      label: "Needs urgent attention",

      className: "risk-red",

      Icon: CircleAlert,
    }
  }

  if (color === "Yellow") {
    return {
      label: "Time-sensitive",

      className: "risk-yellow",

      Icon: Clock3,
    }
  }

  if (color === "Info" || color === "Neutral") {
    return {
      label: "Document information",

      className: "risk-blue",

      Icon: FileCheck2,
    }
  }

  return {
    label: "Routine review",

    className: "risk-green",

    Icon: ShieldCheck,
  }
}

async function extractPdfText(file) {
  const [pdfjs, workerUrl] = await Promise.all([
    import("pdfjs-dist"),

    import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
  ])

  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl.default

  const document = await pdfjs.getDocument({ data: await file.arrayBuffer() })
    .promise

  const pages = []

  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber)

    const content = await page.getTextContent()

    pages.push(content.items.map((item) => item.str).join(" "))
  }

  return pages.join("\n\n").trim()
}

async function extractImageText(file, onProgress) {
  const { createWorker } = await import("tesseract.js")

  const worker = await createWorker("eng", 1, {
    logger: (event) => {
      if (event.status === "recognizing text") {
        onProgress(`Reading image… ${Math.round(event.progress * 100)}%`)
      } else if (event.status === "loading language traineddata") {
        onProgress("Preparing text recognition…")
      }
    },
  })

  try {
    const {
      data: { text },
    } = await worker.recognize(file)

    return text.trim()
  } finally {
    await worker.terminate()
  }
}

async function getDocumentText(file, onProgress) {
  const extension = file.name.split(".").pop()?.toLowerCase()

  if (file.type === "application/pdf" || extension === "pdf") {
    onProgress("Extracting text from PDF…")

    const text = await extractPdfText(file)

    if (!text) {
      throw new Error(
        "This PDF has no selectable text. Upload a clear photo of the page or paste its text instead.",
      )
    }

    return text
  }

  if (file.type.startsWith("image/")) {
    return extractImageText(file, onProgress)
  }

  if (["txt", "md"].includes(extension)) {
    onProgress("Reading your file…")

    return (await file.text()).trim()
  }

  throw new Error("Choose a PDF, image, or plain-text file.")
}

function App() {
  const [language, setLanguage] = useState("en-IN")

  const [draft, setDraft] = useState("")

  const [documentName, setDocumentName] = useState("")

  const [analysis, setAnalysis] = useState(null)

  const [documentText, setDocumentText] = useState("")

  const [messages, setMessages] = useState(() => [getWelcomeMessage(language)])

  const [question, setQuestion] = useState("")

  const [busy, setBusy] = useState(false)

  const [chatBusy, setChatBusy] = useState(false)

  const [progress, setProgress] = useState("")

  const [error, setError] = useState("")

  const [dragging, setDragging] = useState(false)

  const [showOriginal, setShowOriginal] = useState(false)

  const fileInput = useRef(null)

  async function analyzeText(text, name = "", targetLanguage = language) {
    const cleanText = text.trim()

    if (!cleanText) {
      setError("Add some document text or choose a sample to get started.")

      return
    }

    setBusy(true)

    setError("")

    setProgress("Reviewing document and preparing your plain-language summary…")

    setAnalysis(null)

    setMessages([getWelcomeMessage(targetLanguage)])

    setDocumentText(cleanText)

    setDocumentName(name)

    try {
      const response = await fetch(`${API_BASE}/api/v1/process`, {
        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify({
          extracted_text: cleanText,

          target_language: targetLanguage,
        }),
      })

      if (!response.ok) {
        const detail = await response.json().catch(() => null)

        throw new Error(
          detail?.detail || `Analysis failed (${response.status}).`,
        )
      }

      const result = await response.json()

      setAnalysis(result)

      setDraft(cleanText)

      setMessages([getWelcomeMessage(targetLanguage)])

      setTimeout(
        () =>
          document
            .getElementById("analysis")
            ?.scrollIntoView({ behavior: "smooth" }),

        60,
      )
    } catch (requestError) {
      setError(
        requestError.message ||
          "Could not reach the VoiceLaw service. Check that the backend is running and try again.",
      )
    } finally {
      setBusy(false)

      setProgress("")
    }
  }

  async function handleFile(file) {
    if (!file) return

    setBusy(true)

    setError("")

    setProgress("Opening your document…")

    try {
      const text = await getDocumentText(file, setProgress)

      if (!text) {
        throw new Error(
          "No readable text was found. Try a clearer image or paste the text.",
        )
      }

      setDraft(text)

      await analyzeText(text, file.name)
    } catch (fileError) {
      setError(
        fileError.message || "We couldn't read this file. Try another format.",
      )

      setBusy(false)

      setProgress("")
    }
  }

  async function sendQuestion(text = question) {
    const message = text.trim()

    if (!message || chatBusy) return

    setQuestion("")

    setError("")

    setMessages((current) => [...current, { role: "user", text: message }])

    setChatBusy(true)

    try {
      const response = await fetch(`${API_BASE}/api/v1/chat`, {
        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify({
          extracted_text: analysis?.scrubbed_text || documentText,

          message,

          target_language: language,

          conversation_history: messages

            .filter((item) => !item.error)

            .slice(-20)

            .map(({ role, text }) => ({ role, content: text })),
        }),
      })

      if (!response.ok) {
        const detail = await response.json().catch(() => null)

        throw new Error(
          detail?.detail || `Assistant request failed (${response.status}).`,
        )
      }

      const result = await response.json()

      setMessages((current) => [
        ...current,

        {
          role: "assistant",

          text: result.reply,

          audio: result.audio_url,

          references: result.references || [],

          sourceWarning: result.source_warning || "",
        },
      ])
    } catch (requestError) {
      setMessages((current) => [
        ...current,

        {
          role: "assistant",

          text:
            requestError.message ||
            "The assistant could not respond. Please try again.",

          error: true,
        },
      ])
    } finally {
      setChatBusy(false)
    }
  }

  function startVoiceInput() {
    const Recognition =
      window.SpeechRecognition || window.webkitSpeechRecognition

    if (!Recognition) {
      setError(
        "Voice input isn't available in this browser. You can type your question instead.",
      )

      return
    }

    const recognition = new Recognition()

    recognition.lang = language

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript

      setQuestion(transcript)

      sendQuestion(transcript)
    }

    recognition.onerror = () => {
      setError(
        "Voice input couldn't start. Please check microphone access or type your question.",
      )
    }

    recognition.start()
  }

  function resetWorkspace() {
    setAnalysis(null)

    setDocumentText("")

    setDraft("")

    setDocumentName("")

    setMessages([getWelcomeMessage(language)])

    setError("")

    setShowOriginal(false)

    if (fileInput.current) fileInput.current.value = ""
  }

  function clearChat() {
    setMessages([getWelcomeMessage(language)])

    setQuestion("")

    setError("")
  }

  const risk = analysis ? getRiskStyle(analysis.risk_color) : null

  return (
    <div className="min-h-screen">
      <div className="topline">
        <div className="shell topline-inner">
          <span>
            <span className="status-dot" /> A clearer way to understand legal
            paperwork
          </span>
          <span className="topline-note">Built for people, not paperwork</span>
        </div>
      </div>

      <header className="site-header">
        <div className="shell header-inner">
          <a className="brand" href="#" aria-label="VoiceLaw home">
            <span className="brand-mark">
              <Scale size={23} strokeWidth={1.8} />
            </span>
            <span className="brand-word">
              voice<span>law</span>
            </span>
          </a>
          <nav className="main-nav" aria-label="Main navigation">
            <a href="#how-it-works">How it works</a>
            <a href="#analysis">Your workspace</a>
            <a href="#privacy">Privacy</a>
          </nav>
          <label className="language-picker">
            <Globe2 size={16} aria-hidden="true" />
            <select
              aria-label="Choose your language"
              value={language}
              onChange={(event) => {
                const nextLanguage = event.target.value
                setLanguage(nextLanguage)
                if (messages.length === 1) {
                  setMessages([getWelcomeMessage(nextLanguage)])
                }
              }}
            >
              {LANGUAGES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.native} · {item.label}
                </option>
              ))}
            </select>
            <ChevronDown size={14} aria-hidden="true" />
          </label>
        </div>
      </header>

      <main>
        <section className="hero shell">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="eyebrow-line" /> LEGAL CLARITY, IN YOUR LANGUAGE
            </div>
            <h1>
              When the law feels complicated, <em>start here.</em>
            </h1>
            <p className="hero-description">
              Understand a notice, agreement, or legal document in plain
              language. Get the key points, possible urgency, and thoughtful
              next steps — without the legal jargon.
            </p>
            <a className="text-link" href="#workspace">
              Make sense of a document <ArrowDown size={16} />
            </a>
            <div className="hero-assurance">
              <span>
                <ShieldCheck size={16} /> Private by design
              </span>
              <span>
                <Globe2 size={16} /> 11 Indian languages
              </span>
              <span>
                <BookOpenText size={16} /> Made for awareness
              </span>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="art-sun" />
            <div className="art-paper">
              <div className="paper-top">
                <span>DOCUMENT NO. 0142</span>
                <span className="paper-stamp">NOTICE</span>
              </div>
              <div className="paper-title-line" />
              <div className="paper-rule long" />
              <div className="paper-rule" />
              <div className="paper-highlight">
                <Sparkles size={14} /> Plain-language summary
              </div>
              <div className="paper-rule long" />
              <div className="paper-rule medium" />
              <div className="paper-signature">Know what to do next.</div>
            </div>
            <div className="art-note">
              <span className="note-icon">
                <Check size={15} />
              </span>
              <span>
                <b>Clarity, not counsel</b>
                <small>Understand the words first</small>
              </span>
            </div>
            <div className="art-orbit orbit-one" />
            <div className="art-orbit orbit-two" />
          </div>
        </section>

        <section className="trust-strip">
          <div className="shell trust-inner">
            <span>FOR EVERYDAY LEGAL QUESTIONS</span>
            <div>
              <FileText size={17} /> Notices & letters
            </div>
            <div>
              <BookOpenText size={17} /> Agreements
            </div>
            <div>
              <BadgeCheck size={17} /> Rights & next steps
            </div>
          </div>
        </section>

        <section id="workspace" className="shell workspace-section">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" /> YOUR PRIVATE WORKSPACE
              </div>
              <h2>Let’s look at it together.</h2>
            </div>
            {analysis && (
              <button
                className="quiet-button"
                onClick={resetWorkspace}
                type="button"
              >
                <Plus size={16} /> Start over
              </button>
            )}
          </div>

          {error && (
            <div className="error-banner" role="alert">
              <CircleAlert size={18} />
              <span>{error}</span>
              <button aria-label="Dismiss error" onClick={() => setError("")}>
                <X size={16} />
              </button>
            </div>
          )}

          <div className="workspace-grid">
            <section
              className="panel intake-panel"
              aria-labelledby="intake-title"
            >
              <div className="panel-heading">
                <span className="step-number">01</span>
                <div>
                  <h3 id="intake-title">Bring your document</h3>
                  <p>Upload a file or paste the text below.</p>
                </div>
              </div>

              <label
                className={`upload-zone ${dragging ? "is-dragging" : ""}`}
                htmlFor="document-file"
                onDragOver={(event) => {
                  event.preventDefault()
                  setDragging(true)
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => {
                  event.preventDefault()

                  setDragging(false)

                  handleFile(event.dataTransfer.files[0])
                }}
              >
                <span className="upload-icon">
                  <Upload size={20} />
                </span>
                <span className="upload-copy">
                  <b>
                    Drop a file here, or <u>browse</u>
                  </b>
                  <small>
                    PDF, image, or text file · Your original stays in this
                    browser
                  </small>
                </span>
                <input
                  id="document-file"
                  ref={fileInput}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md,application/pdf,image/*,text/plain,text/markdown"
                  className="sr-only"
                  aria-label="Choose a PDF, image, or text file"
                  onChange={(event) => handleFile(event.target.files[0])}
                />
              </label>
              <div className="or-divider">
                <span>OR PASTE YOUR TEXT</span>
              </div>
              {documentName && (
                <div className="file-chip">
                  <FileCheck2 size={16} />
                  <span>{documentName}</span>
                  <button
                    type="button"
                    aria-label="Remove file"
                    onClick={() => setDocumentName("")}
                  >
                    <X size={15} />
                  </button>
                </div>
              )}
              <textarea
                aria-label="Paste document text"
                className="document-input"
                placeholder="Paste the text of a notice, agreement, or letter here…"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                rows={7}
              />
              <div className="input-footer">
                <span>
                  <LockKeyhole size={13} /> Common ID and contact patterns are
                  filtered
                </span>
                <span>{draft.length.toLocaleString()} characters</span>
              </div>
              <button
                className="primary-button analyze-button"
                disabled={busy || !draft.trim()}
                onClick={() => analyzeText(draft, documentName)}
                type="button"
              >
                {busy ? (
                  <LoaderCircle className="spin" size={17} />
                ) : (
                  <Sparkles size={17} />
                )}
                {busy ? progress || "Working…" : "Explain this document"}
                {!busy && <ArrowRight size={17} />}
              </button>

              <div className="sample-area">
                <span className="sample-label">
                  Not ready with a document? Try a sample
                </span>
                <div className="sample-list">
                  {SAMPLES.map((sample) => (
                    <button
                      type="button"
                      key={sample.name}
                      disabled={busy}
                      onClick={() => {
                        setDraft(sample.text)
                        setDocumentName("")
                        analyzeText(sample.text)
                      }}
                    >
                      <span>{sample.icon}</span>
                      {sample.name}
                      <ArrowRight size={14} />
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section
              id="analysis"
              className="panel results-panel"
              aria-labelledby="results-title"
            >
              <div className="panel-heading">
                <span className="step-number">02</span>
                <div>
                  <h3 id="results-title">Your plain-language guide</h3>
                  <p>A starting point to help you understand.</p>
                </div>
              </div>

              {!analysis && !busy ? (
                <div className="empty-state">
                  <div className="empty-illustration">
                    <MessageCircle size={25} />
                    <Sparkles className="empty-sparkle" size={16} />
                  </div>
                  <h4>Your explanation will appear here.</h4>
                  <p>
                    Share a document or try a sample. We’ll highlight what it
                    says and suggest questions to ask next.
                  </p>
                  <div className="empty-points">
                    <span>
                      <Check size={14} /> The key points, in everyday language
                    </span>
                    <span>
                      <Check size={14} /> Possible urgency to be aware of
                    </span>
                    <span>
                      <Check size={14} /> A private, contextual AI conversation
                    </span>
                  </div>
                </div>
              ) : busy && !analysis ? (
                <div className="loading-state" aria-live="polite">
                  <LoaderCircle className="spin" size={28} />
                  <b>Making sense of your document</b>
                  <span>{progress || "Please wait a moment…"}</span>
                </div>
              ) : (
                <div className="analysis-content">
                  <div className={`risk-card ${risk.className}`}>
                    <div className="risk-icon">
                      <risk.Icon size={20} />
                    </div>
                    <div>
                      <span className="risk-overline">AWARENESS CHECK</span>
                      <h4>{analysis.risk_title || risk.label}</h4>
                      <p>{analysis.action_item}</p>
                    </div>
                  </div>
                  <div className="summary-block">
                    <div className="result-label">
                      <span>
                        <Sparkles size={15} /> THE SHORT VERSION
                      </span>
                      {analysis.audio_url && (
                        <button
                          className="listen-button"
                          type="button"
                          onClick={() => new Audio(analysis.audio_url).play()}
                        >
                          <Volume2 size={15} /> Listen
                        </button>
                      )}
                    </div>
                    <p className="summary-text">{analysis.explanation}</p>
                  </div>
                  <div className="law-card">
                    <div className="law-icon">
                      <BookOpenText size={17} />
                    </div>
                    <div>
                      <span className="result-label">
                        LEGAL REFERENCES IDENTIFIED
                      </span>
                      <p>{analysis.legal_context}</p>
                    </div>
                  </div>
                  <button
                    className="text-button original-toggle"
                    type="button"
                    onClick={() => setShowOriginal((visible) => !visible)}
                    aria-expanded={showOriginal}
                  >
                    {showOriginal ? (
                      <ArrowUp size={15} />
                    ) : (
                      <ArrowDown size={15} />
                    )}
                    {showOriginal
                      ? "Hide privacy-processed text"
                      : "View privacy-processed text"}
                  </button>
                  {showOriginal && (
                    <pre className="scrubbed-text">
                      {analysis.scrubbed_text || documentText}
                    </pre>
                  )}
                  <div className="guidance-note">
                    <ShieldCheck size={16} />
                    <span>
                      This is general legal information, not legal advice. Laws
                      and deadlines depend on your situation — consider speaking
                      with a qualified lawyer or legal-aid service.
                    </span>
                  </div>
                </div>
              )}

              <div className="assistant">
                <div className="assistant-heading">
                  <div className="assistant-avatar">
                    <AudioLines size={17} />
                  </div>
                  <div>
                    <h4>VoiceLaw AI assistant</h4>
                    <p>
                      Legal information, in a conversation that keeps context.
                    </p>
                  </div>
                  <button
                    className="clear-chat-button"
                    type="button"
                    onClick={clearChat}
                    disabled={chatBusy}
                    title="Clear conversation"
                    aria-label="Clear conversation"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                {analysis && (
                  <div className="chat-attachment">
                    <FileCheck2 size={13} />
                    <span>{documentName || "Document analysis attached"}</span>
                  </div>
                )}
                {messages.length <= 1 && language === "en-IN" && (
                  <div className="suggested-questions">
                    {getSuggestedQuestions(
                      analysis?.scrubbed_text || documentText,
                    ).map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => sendQuestion(suggestion)}
                        disabled={chatBusy}
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}
                {messages.length > 0 && (
                  <div className="chat-log" aria-live="polite">
                    {messages.map((item, index) => (
                      <div
                        className={`chat-message ${
                          item.role === "user" ? "from-user" : "from-assistant"
                        } ${item.error ? "chat-error" : ""}`}
                        key={`${index}-${item.role}`}
                      >
                        <p>{item.text}</p>
                        {item.audio && (
                          <button
                            aria-label="Play response audio"
                            type="button"
                            onClick={() => new Audio(item.audio).play()}
                          >
                            <Headphones size={14} />
                          </button>
                        )}
                        {item.sourceWarning && (
                          <div className="source-warning">
                            {item.sourceWarning}
                          </div>
                        )}
                        {item.references?.length > 0 && (
                          <div className="chat-references">
                            <span>Official references · India Code</span>
                            {item.references.map((reference) => (
                              <a
                                key={`${reference.url}-${reference.title}`}
                                href={reference.url}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <BookOpenText size={13} />
                                <span>
                                  {reference.title}
                                  {reference.year ? ` · ${reference.year}` : ""}
                                </span>
                                <ExternalLink size={12} />
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                    {chatBusy && (
                      <div className="chat-message from-assistant typing">
                        <span />
                        <span />
                        <span />
                      </div>
                    )}
                  </div>
                )}
                <form
                  className="chat-form"
                  onSubmit={(event) => {
                    event.preventDefault()
                    sendQuestion()
                  }}
                >
                  <button
                    type="button"
                    className="voice-button"
                    onClick={() => fileInput.current?.click()}
                    aria-label="Attach a document"
                    disabled={chatBusy}
                  >
                    <Paperclip size={17} />
                  </button>
                  <button
                    type="button"
                    className="voice-button"
                    onClick={startVoiceInput}
                    aria-label="Ask by voice"
                    disabled={chatBusy}
                  >
                    <Mic size={17} />
                  </button>
                  <input
                    aria-label="Ask a follow-up question"
                    placeholder={
                      analysis
                        ? "Ask about a phrase, deadline, or next step…"
                        : "Tell me a little about your situation…"
                    }
                    value={question}
                    onChange={(event) => setQuestion(event.target.value)}
                    disabled={chatBusy}
                  />
                  <button
                    className="send-button"
                    aria-label="Send question"
                    type="submit"
                    disabled={!question.trim() || chatBusy}
                  >
                    {chatBusy ? (
                      <LoaderCircle className="spin" size={17} />
                    ) : (
                      <Send size={16} />
                    )}
                  </button>
                </form>
                <div className="chat-footnote">
                  <LockKeyhole size={12} /> Common Aadhaar, phone, PAN, and
                  email patterns are filtered before AI processing. Names and
                  addresses may remain; avoid sharing sensitive details.
                </div>
              </div>
            </section>
          </div>
        </section>

        <section id="how-it-works" className="how-section">
          <div className="shell">
            <div className="how-heading">
              <div className="eyebrow">
                <span className="eyebrow-line" /> SIMPLE BY DESIGN
              </div>
              <h2>From legal language to a clearer next step.</h2>
              <p>
                Understand the document before deciding what to do about it.
              </p>
            </div>
            <div className="steps-grid">
              <div className="how-step">
                <span>01</span>
                <div className="how-icon">
                  <Paperclip size={19} />
                </div>
                <h3>Share the document</h3>
                <p>
                  Upload a PDF, scan an image, or paste its text. Your original
                  stays in your browser.
                </p>
              </div>
              <div className="how-step">
                <span>02</span>
                <div className="how-icon">
                  <ShieldCheck size={19} />
                </div>
                <h3>Review with care</h3>
                <p>
                  Personal identifiers are filtered before text is sent for
                  explanation.
                </p>
              </div>
              <div className="how-step">
                <span>03</span>
                <div className="how-icon">
                  <Sparkles size={19} />
                </div>
                <h3>Get plain-language context</h3>
                <p>
                  See an explanation, potential urgency, and references in your
                  chosen language.
                </p>
              </div>
              <div className="how-step">
                <span>04</span>
                <div className="how-icon">
                  <MessageCircle size={19} />
                </div>
                <h3>Ask what’s unclear</h3>
                <p>
                  Ask follow-up questions and use the guidance to prepare for
                  qualified help.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="privacy" className="shell privacy-section">
          <div className="privacy-icon">
            <LockKeyhole size={21} />
          </div>
          <div>
            <span className="eyebrow">YOUR INFORMATION MATTERS</span>
            <h2>Privacy is part of the process.</h2>
            <p>
              Your uploaded file is read in your browser. Extracted text and
              chat messages are sent to the VoiceLaw service and configured AI
              provider for answers. Common Aadhaar, phone, PAN, and email
              patterns are filtered, but names and addresses may remain. Avoid
              sharing information you don't need to.
            </p>
          </div>
          <a href="#workspace" className="text-link">
            Back to workspace <ArrowRight size={15} />
          </a>
        </section>

        <section className="closing-note shell">
          <Scale size={20} />
          <p>
            VoiceLaw supports legal awareness — it does not replace a lawyer,
            legal aid, or emergency services.
          </p>
          <a href="tel:15100">
            Need legal aid? Call 15100 <ArrowRight size={14} />
          </a>
        </section>
      </main>

      <footer className="site-footer">
        <div className="shell footer-inner">
          <a className="brand footer-brand" href="#">
            <span className="brand-mark">
              <Scale size={19} />
            </span>
            <span className="brand-word">
              voice<span>law</span>
            </span>
          </a>
          <span>Making legal information easier to understand.</span>
          <span>© {new Date().getFullYear()} VoiceLaw</span>
        </div>
      </footer>
    </div>
  )
}

export default App

# PrepPilot — AI Interview Preparation Assistant

<p align="center">
  <img src="docs/previews/1-resume-upload.png" alt="1. Resume Upload & Onboarding" />
  <img src="docs/previews/2-dashboard.jpg" alt="2. PrepPilot Practice Rounds Hub" />
  <img src="docs/previews/3-online-assessment.png" alt="3. Round 1: Online Assessment (40 MCQs)" />
  <img src="docs/previews/4-technical-coding.png" alt="4. Round 2: Technical Coding Round IDE" />
  <img src="docs/previews/5-voice-interview.png" alt="5. Live Voice AI Interview Room" />
</p>

An end-to-end, AI-powered engineering interview preparation studio. PrepPilot parses your resume into a structured candidate profile and guides you through a complete hiring loop — from a **40-question Online Assessment** and a **LeetCode-style Coding IDE** to **real-time Voice AI interviews** (Managerial, Leadership, Group Discussion, and HR), **Project Pitch coaching**, and **downloadable evaluation dossiers** — powered by Groq LPU inference and browser-native Web Speech APIs.

🌐 **Live Deployment**: [https://prep-pilot-flax.vercel.app/](https://prep-pilot-flax.vercel.app/)

![React](https://img.shields.io/badge/React-19.2.7-61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-~6.0.2-3178c6)
![Vite](https://img.shields.io/badge/Vite-8.1.1-646cff)
![Tailwind](https://img.shields.io/badge/Tailwind%20CSS-v4.3-38bdf8)
![Groq](https://img.shields.io/badge/Groq-openai%2Fgpt--oss--120b-f97316)
![Supabase](https://img.shields.io/badge/Supabase-Client%20%2B%20LocalStorage-3ecf8e)

---

## ✨ Key Features

### 1. 📄 Resume Onboarding, Intelligence & Critique
- **One-Step Setup**: Upload a `.pdf`, `.txt`, or `.md` resume (or paste raw text) — plus inline Groq API key entry during first-time onboarding if not yet configured.
- **Client-Side PDF Extraction**: Dynamically loads PDF.js (`v3.4.120`) in the browser (`src/utils/pdfParser.ts`) and parses up to 8,000 characters via `groqService.deepParseResume`.
- **Structured Profile Extraction**: Automatically extracts candidate full name, target role, experience level (`Junior`, `Mid-Level`, `Senior`, `Lead`), skills, projects (with tailored interview questions), work experience, and achievements.
- **Grouped Technical Stack**: Organizes extracted skills into scannable categories (*Languages & CS Core*, *Frontend & Frameworks*, *Backend & Databases*, *AI, Cloud & DevOps*, and *Tools & Other*).
- **ATS & Recruiter Critique**: Flags resume issues across `formatting`, `impact_metrics`, `content`, and `technical_depth` with impact explanations, concrete fixes, and actionable tips (with a one-click **Refresh** re-screen).

### 2. 📝 Round 1 — Online Assessment (40 MCQs)
- **40 Questions Across 7 Core Topics**: Generated via 4 parallel Groq batches (`max_tokens: 4096`) spanning **Quantitative Aptitude**, **Logical Reasoning**, **Verbal Ability**, **OOPS**, **DBMS**, **OS**, and **Computer Networks**, with automatic padding from a built-in 40-question fallback bank (`src/data/oaFallbackBank.ts`) so the exam always runs reliably even offline or without an API key.
- **Exam Experience**: 40-minute countdown timer, 1–40 Question Palette (color-coded for *Answered*, *Flagged*, and *Unvisited*), Previous/Next navigation, and auto-submit on timeout.
- **Topic Scorecard & Answer Key**: Displays percentage score, 60% cutoff status, per-category breakdown bars, and a full 40-question review with explanations.

### 3. 💻 Round 2 — Technical Coding Round & Integrated IDE
- **Curated LeetCode Bank + AI Generation**: Choose **Easy**, **Medium**, or **Hard** to draw a random problem from an 18-problem bank (6 Easy, 6 Medium, 6 Hard in `src/data/leetcodeProblems.ts`) or generate a fresh problem via `groqService.generateCodingProblem`.
- **Theme-Aware Multi-Language Editor**: Split-pane workspace with line numbers, Tab-indentation support, and starter templates for **JavaScript**, **TypeScript**, **Python**, **Java**, and **C++**.
- **Test Execution & AI Grading**: Runs live in-browser test cases natively for JavaScript and uses `groqService.evaluateCodingSolution` for dry-run verification, time/space complexity analysis, score (`0–100`), feedback, and optimal approach explanations across all 5 languages.

### 4. 🎙️ Rounds 3 & 4 — Full-Duplex Voice AI Interview Room
- **Specialized Voice Rounds**:
  - **Managerial Round**: Engineering ownership, delivery vs. technical debt trade-offs, and cross-functional conflict.
  - **Leadership Round**: Ambiguity navigation, high-stakes execution, influence without authority, and mentoring.
  - **Group Discussion (GD) Round**: 5-minute uninterrupted speech mode (disables turn-interruption timers) structured around Introduction, For, Against, and Conclusion.
  - **HR & Cultural Fit Round**: Behavioral STAR scenarios, company values alignment, and career motivation.
- **Phone-Call Voice Pipeline**: Auto-activates the microphone upon joining and immediately after AI speech ends (`window.speechSynthesis`), with automatic `SpeechRecognition` reconnection (`200 ms` retry fallback) and manual transcript editing fallback.
- **Hesitation Detection & Hints**:
  - **2.4 s Pause Completion**: In conversational mode, waits `2,400 ms` of silence after `>= 4` words before submitting the turn so candidates can breathe naturally.
  - **14 s Hesitation Nudge**: If the finalized buffer remains empty for `14,000 ms`, calls `groqService.generateConversationalTurn(..., isCandidateHesitating = true)` to reassure the candidate and surface an optional hint banner (also triggerable manually via the **Raise Hand** button).
- **Real-Time Tech Speech Normalizer**: 28 regex rules fixing common phonetic STT errors (`rock/grok` → `Groq`, `rag us/ragas` → `RAGAS`, `quadrant` → `Qdrant`, `pine cone` → `Pinecone`, `lang chain` → `LangChain`, `lang graph` → `LangGraph`, `fast api` → `FastAPI`, `super base` → `Supabase`, `post gres` → `PostgreSQL`, `k8s` → `Kubernetes`, `a s t` → `AST`, `d s a` → `DSA`, etc.).
- **Animated Interviewer Avatar**: SVG interviewer with eye-blinking, mouth-talking animations, 9-bar voice spectrum, and live closed captions (`CC`).

### 5. 🚀 Learn to Talk About Your Projects (Project Coach)
- **Flexible Project Ingestion**:
  - Paste any **public GitHub repository URL** (fetches repo metadata, root file tree, `package.json`, and `README.md` client-side via GitHub API / raw content),
  - Upload a **`.txt` or `.md` file**,
  - Paste raw project notes, or
  - One-click select a project already extracted from your resume.
- **Coached Q&A with Marks**: AI generates 5 progressive questions (architecture pitch, stack choices, deep dive, hardest bug/bottleneck, scaling), accepts **voice or typed** answers, grades each response **`0–10`** (`/100` overall), and explains strengths, missed points, and a better spoken pitch.

### 6. 📊 Evaluation Dossiers, Unified History & Clean UI
- **Hiring Committee Dossiers**: Pass (`>= 70%`) / Needs Preparation badge, 4 dynamic round-specific criteria cards, executive summary memo, question-by-question model answers, and one-click `.txt` dossier export.
- **Unified History Tab**: Clean 2-column history cards across Online Assessments, Coding Submissions, Project Pitch Sessions, and Voice Interviews.
- **Floating Capsule Navbar & Dual Theme**: Glassmorphic floating header with Light/Dark theme persistence (`localStorage`), clear non-blurred Settings modal, and custom background SVG cards.

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React `19.2.7` + TypeScript `~6.0.2` |
| **Build Tool** | Vite `8.1.1` (`@vitejs/plugin-react` `6.0.3`) |
| **Styling** | Tailwind CSS `v4.3.2` (`@tailwindcss/vite`) + Material 3 / Custom CSS Tokens |
| **LLM Inference** | Groq Cloud Chat Completions (`openai/gpt-oss-120b` primary, with `qwen/qwen3.8-27b`, `openai/gpt-oss-20b`, `groq/compound`, `groq/compound-mini` fallbacks) |
| **Voice & Speech** | Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition` + `window.speechSynthesis`) |
| **Persistence** | `@supabase/supabase-js` (`2.110.0`) with automatic `localStorage` fallback |
| **Icons** | `lucide-react` (`1.23.0`) + Custom Inline SVGs |
| **PDF Parsing** | Client-side PDF.js (`3.4.120`) |
| **Linting** | `oxlint` (`1.71.0`) |

---

## ⏱️ Voice-to-LLM Latency & Hesitation Instrumentation

PrepPilot includes built-in client-side timing instrumentation (`performance.now()`) across both the Groq API layer (`src/services/groq.ts`) and the voice interview room (`src/components/MockInterview.tsx`):

- **Per-API-Call Groq Metrics (`GroqCallMetric`)**: Tracks `operation`, winning `model`, `durationMs`, and `timestamp` across the latest 50 calls (`getLastGroqMetric`, `getGroqMetricsHistory`).
- **Per-Turn End-to-End Metrics (`TurnLatencyMetric`)**:
  - `turnType`: `'auto_silence' | 'manual_submit' | 'hesitation_timeout' | 'manual_hint'`
  - `silenceDebounceMs`: Time from last `SpeechRecognition.onresult` event to turn trigger (`~2,400 ms` for `auto_silence`, `~14,000 ms` for `hesitation_timeout`)
  - `evalLlmMs`: Groq round-trip for `evaluateAnswer`
  - `dbSaveMs`: Database / `localStorage` persistence time
  - `turnLlmMs`: Groq round-trip for `generateConversationalTurn`
  - `llmRoundTripMs`: Combined LLM inference time per turn (`evalLlmMs + turnLlmMs`)
  - `postSilenceProcessingMs`: Total processing latency from turn trigger until AI response text is ready
  - `ttsStartDelayMs`: Time from `window.speechSynthesis.speak()` to `utterance.onstart`
  - `voiceToResponseReadyMs` & `voiceToAudioStartMs`: Full end-to-end latency from candidate's last spoken word to AI response ready / audio start
- **Live Observability**:
  - Displays a live `LLM <ms> • Voice→AI <s>` badge (with full breakdown tooltip) in the interview room top bar.
  - Logs structured events (`[PrepPilot][Groq]`, `[PrepPilot][Latency]`, `[PrepPilot][TTS Start]`) to the console and exposes session data on `window.__PREPPILOT_LATENCY__`.

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** >= 18
- **npm** >= 9
- A free **Groq API Key** ([console.groq.com/keys](https://console.groq.com/keys))

### Installation

```bash
# Clone the repository
git clone https://github.com/LikhithSP/AI-Interview-Preparation-Assistant.git
cd AI-Interview-Preparation-Assistant

# Install dependencies
npm install

# Start local Vite dev server
npm run dev
```

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Starts Vite development server (`http://localhost:5173`) |
| `npm run build` | Runs TypeScript check (`tsc -b`) and builds production bundle into `dist/` |
| `npm run lint` | Runs `oxlint` across the codebase |
| `npm run preview` | Serves the production `dist/` build locally |

---

## ⚙️ Configuration & Storage

PrepPilot runs completely client-side with `localStorage` fallback out of the box—no backend setup is required.

### Groq API Key
1. Enter your key directly on the **Resume Upload** onboarding card or in the **Settings** modal (`localStorage` key: `groq_api_key`), **OR**
2. Copy `.env.example` to `.env` (or set Vercel Environment Variables):

```env
VITE_GROQ_API_KEY=gsk_your_groq_api_key_here
```

### Optional Supabase Cloud Sync
To store `profiles`, `interviews`, and `interview_questions` in Supabase instead of `localStorage`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

*(OA results, Coding attempts, and Project Pitch sessions are persisted in `localStorage` under `interview_prep_oa_results`, `interview_prep_coding_results`, and `interview_prep_project_sessions`.)*

---

## 📁 Project Architecture

```text
├── .github/workflows/
│   └── ci.yml                           # GitHub Actions CI (lint & production build)
├── docs/
│   ├── assets/                          # Archived legacy preview screenshots
│   └── previews/
│       ├── 1-resume-upload.png          # Resume upload & onboarding screen
│       ├── 2-dashboard.jpg              # Practice rounds hub & hero banner
│       ├── 3-online-assessment.png      # Round 1: 40-MCQ Online Assessment
│       ├── 4-technical-coding.png       # Round 2: LeetCode coding IDE
│       └── 5-voice-interview.png        # Live full-duplex voice interview room
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── assets/
│   │   └── interview-illustration.png   # Hero banner illustration
│   ├── data/
│   │   ├── oaFallbackBank.ts            # 40-question OA fallback MCQ bank (7 topics)
│   │   └── leetcodeProblems.ts          # 18 Easy/Medium/Hard LeetCode problems + JS tests
│   ├── components/
│   │   ├── Dashboard.tsx                # Greeting header, 4 round cards, grouped skills & critique, history
│   │   ├── OnlineAssessment.tsx         # 40-MCQ timed exam, 1-40 palette, topic breakdown & review
│   │   ├── TechnicalCodingRound.tsx     # Split-pane LeetCode IDE, 5 languages, JS runner & AI grader
│   │   ├── ProjectCoach.tsx             # GitHub/TXT/MD project ingestion & graded Q&A coach
│   │   ├── MockInterview.tsx            # Full-duplex voice room, animated avatar, hesitation & latency
│   │   ├── Evaluation.tsx               # Hiring dossier scorecard, criteria breakdown & TXT export
│   │   ├── SettingsModal.tsx            # Theme & Groq API key modal
│   │   └── InterviewSetupModal.tsx      # Legacy 3-step interview setup modal
│   ├── services/
│   │   ├── groq.ts                      # Groq API client, model fallback, prompts & call metrics
│   │   └── supabase.ts                  # Hybrid Supabase / LocalStorage data layer
│   ├── utils/
│   │   └── pdfParser.ts                 # Dynamic client-side PDF.js text extractor
│   ├── App.tsx                          # Floating capsule glass navbar & view router
│   ├── index.css                        # Design tokens, dark/light surfaces, avatar animations
│   └── main.tsx                         # React entry point
├── .env.example                         # Environment variable template
├── LICENSE                              # MIT License
├── package.json
├── tsconfig.json / tsconfig.app.json
└── vite.config.ts
```

---

## 🌐 Browser Compatibility

- **Google Chrome / Microsoft Edge (Recommended)**: Full support for continuous Web Speech API (`webkitSpeechRecognition`) and `speechSynthesis` in Voice Interviews and Project Coach.
- **Safari / Firefox**: Supports OA, Technical Coding IDE, Resume Critique, typed answers in Project Coach, and manual transcript input in Voice Interviews.

---

## 📄 License

Distributed under the MIT License. See [LICENSE](LICENSE) for details.

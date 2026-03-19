# 🧠 MBIE — Multimodal Behavioral Intelligence Engine

> **Real-time AI-powered interview analysis platform** that combines facial affect recognition, vocal confidence scoring, speech-to-text NLP, and behavioral pattern detection into a unified intelligence dashboard.

---

## 📸 Overview

MBIE analyzes candidates across **four simultaneous modalities** during live interviews:

| Modality | What It Measures |
|---|---|
| 👁️ **Facial / Visual** | Eye contact, gaze vector, head pose, microexpressions, blink rate, dominant emotion |
| 🎙️ **Vocal / Audio** | Confidence score, WPM, filler word rate, pitch, tonality, pause duration, dB level |
| 🧾 **NLP / Transcript** | STAR structure, entity extraction, keyword density, sentiment, narrative coherence |
| 🔗 **Multimodal Fusion** | Authenticity index (cross-modal coherence), stress level, deception risk |

All signals are streamed in real-time via WebSocket and fused into **6 competency scores** and a single **composite hire/no-hire verdict**.

---

## 🏗️ Architecture

```
mbie/
├── backend/                    # Node.js / Express API
│   ├── server.js               # Entry point — Express + Socket.IO
│   ├── config/
│   │   ├── database.js         # MongoDB connection
│   │   └── logger.js           # Winston logger
│   ├── middleware/
│   │   ├── auth.js             # JWT protect + RBAC authorize
│   │   └── errorHandler.js     # Global error handler
│   ├── models/
│   │   ├── User.js             # Interviewer accounts (hashed passwords, JWT)
│   │   ├── Candidate.js        # Candidate profile + aggregate scores
│   │   └── Session.js          # Full interview session (signals, responses, scores)
│   ├── routes/
│   │   ├── auth.js             # POST /login, /register, GET /me
│   │   ├── sessions.js         # CRUD + lifecycle + signal streaming
│   │   ├── candidates.js       # CRUD + search/filter
│   │   ├── analysis.js         # Frame, audio, transcript, score computation
│   │   └── reports.js          # Session report + cohort stats
│   └── services/
│       ├── analysisService.js  # Core AI pipeline (facial, vocal, NLP, scoring)
│       └── socketService.js    # WebSocket event handlers + signal fusion
│
└── frontend/                   # React 18 SPA
    └── src/
        ├── App.jsx             # Router + auth guard
        ├── components/
        │   ├── Layout.jsx      # Sidebar nav + notification toasts
        │   ├── SignalPanel.jsx  # Left panel — live behavioral signals
        │   └── ScorePanel.jsx  # Right panel — radar + competency bars + insights
        ├── pages/
        │   ├── LoginPage.jsx   # JWT authentication
        │   ├── DashboardPage.jsx
        │   ├── SessionPage.jsx # Main live interview view (the engine)
        │   ├── CandidatesPage.jsx
        │   └── ReportPage.jsx
        ├── hooks/
        │   ├── useSocket.js    # Socket.IO connection + event wiring
        │   └── useMediaCapture.js  # Webcam + mic access, frame/audio emit
        └── utils/
            ├── api.js          # Axios instance + all API calls
            └── store.js        # Zustand stores (auth, session, UI)
```

---

## ⚡ Quick Start

### Prerequisites

- Node.js ≥ 18
- MongoDB (local or Atlas)
- npm or yarn

### 1. Clone

```bash
git clone https://github.com/your-org/mbie.git
cd mbie
```

### 2. Backend setup

```bash
cd backend
npm install

# Copy and configure environment
cp .env.example .env
# Edit .env — set MONGODB_URI, JWT_SECRET at minimum

# Start dev server (with nodemon)
npm run dev
# → http://localhost:5000
```

### 3. Frontend setup

```bash
cd ../frontend
npm install

# Optional: create .env.local
echo "REACT_APP_API_URL=http://localhost:5000/api" > .env.local
echo "REACT_APP_SOCKET_URL=http://localhost:5000" >> .env.local

npm start
# → http://localhost:3000
```

---

## 🔧 Environment Variables

All variables live in `backend/.env`. Copy from `.env.example`.

### Required

| Variable | Description |
|---|---|
| `PORT` | Server port (default: `5000`) |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret for signing JWTs — **change in production** |

### AI / ML Services (optional for full functionality)

| Variable | Description |
|---|---|
| `OPENAI_API_KEY` | Used for Whisper STT and GPT-4 NLP fallback |
| `ANTHROPIC_API_KEY` | Used for Claude NLP analysis of transcripts |
| `FACE_MODEL_ENDPOINT` | URL of your facial analysis microservice (FastAPI/Python) |
| `EMOTION_MODEL_URL` | URL of emotion classification model endpoint |
| `STT_PROVIDER` | `openai` \| `azure` \| `deepgram` |

> **Without AI keys**, the system runs in **demo/stub mode** — all signals are simulated with realistic random values. This is perfect for UI development and testing.

### Storage (optional)

| Variable | Description |
|---|---|
| `AWS_ACCESS_KEY_ID` | For S3 recording storage |
| `AWS_SECRET_ACCESS_KEY` | S3 secret |
| `AWS_BUCKET_NAME` | S3 bucket name |
| `UPLOAD_DIR` | Local upload directory (default: `./uploads`) |

---

## 📡 API Reference

### Auth

```
POST   /api/auth/register     Create account
POST   /api/auth/login        Login → JWT
GET    /api/auth/me           Current user
POST   /api/auth/logout       Logout
```

### Sessions

```
GET    /api/sessions                   List sessions
POST   /api/sessions                   Create session
GET    /api/sessions/:id               Get session
PUT    /api/sessions/:id               Update session
DELETE /api/sessions/:id               Delete session (admin)
POST   /api/sessions/:id/start         Start session
POST   /api/sessions/:id/end           End session
GET    /api/sessions/:id/signals       Get signal history
POST   /api/sessions/:id/signals       Push signal snapshot
POST   /api/sessions/:id/responses     Submit Q&A response
```

### Analysis

```
POST   /api/analysis/frame                          Analyze video frame (base64)
POST   /api/analysis/audio-chunk                    Analyze audio chunk (base64)
POST   /api/analysis/transcript                     NLP analysis on transcript
POST   /api/analysis/session/:id/compute-scores     Final score computation
POST   /api/analysis/upload-recording/:id           Upload full recording
```

### Reports

```
GET    /api/reports/session/:sessionId   Full session report
GET    /api/reports/cohort               Cohort-level statistics (admin)
```

### Health

```
GET    /health   Server status + version
```

---

## 🔌 WebSocket Events

Connect to `ws://localhost:5000` with Socket.IO.

### Client → Server

| Event | Payload | Description |
|---|---|---|
| `join_session` | `{ sessionId, userId, role }` | Join a session room |
| `video_frame` | `{ sessionId, frameData, timestamp }` | Base64 JPEG frame |
| `audio_chunk` | `{ sessionId, audioData, sampleRate }` | Base64 WebM audio chunk |
| `transcript_update` | `{ sessionId, partial, isFinal }` | Live STT text |
| `leave_session` | `{ sessionId }` | Leave room |

### Server → Client

| Event | Payload | Description |
|---|---|---|
| `signal_update` | Full signal object | Fused behavioral snapshot |
| `frame_analysis` | Facial analysis result | Landmarks, gaze, emotions |
| `audio_analysis` | Vocal features | WPM, confidence, pitch |
| `transcript_update` | `{ partial, isFinal }` | STT echo |
| `session_alert` | `{ alertType, payload }` | Behavioral flag (stress spike, etc.) |
| `participant_joined` | `{ userId, role }` | Someone joined the room |
| `participant_left` | `{ userId }` | Someone left the room |

---

## 🧬 AI Pipeline

### Facial Analysis
- **Production**: FastAPI microservice using [MediaPipe](https://mediapipe.dev/) for 468 landmark detection + [DeepFace](https://github.com/serengil/deepface) for emotion classification
- **Outputs**: gaze vector, head pose (yaw/pitch/roll), emotion breakdown, blink rate, microexpression flags

### Vocal Analysis
- **Production**: [OpenAI Whisper](https://openai.com/whisper) for STT + [openSMILE](https://audeering.github.io/opensmile/) or [pyAudioAnalysis](https://github.com/tyiannak/pyAudioAnalysis) for vocal feature extraction
- **Outputs**: WPM, filler rate, pitch (Hz), energy, confidence score, tonality classification

### NLP / Transcript Analysis
- **Production**: [Claude API](https://anthropic.com) for structured NLP (STAR detection, entity extraction, sentiment) — see `analysisService.callClaudeForNLP()`
- **Outputs**: STAR completeness score, named entities, keywords, sentiment, narrative coherence, specificity

### Multimodal Fusion
- **Authenticity Index**: Cross-modal coherence — if vocal confidence is high but stress microexpressions are detected, the score is penalized
- **Stress Level**: Weighted combination of facial stress emotion + vocal confidence inversion
- **Competency Scores**: Weighted blend of NLP response quality + live signal averages

---

## 🗄️ Data Models

### Session Schema (key fields)

```js
{
  sessionId:       String,      // Unique session identifier
  candidate:       ObjectId,    // → Candidate
  interviewer:     ObjectId,    // → User
  status:          'scheduled' | 'active' | 'completed' | 'cancelled',
  signalHistory:   [SignalSnapshot],   // Time-series of live signals
  responses:       [QuestionResponse], // Per-question NLP + signal data
  competencyScores: {
    communication, leadership, analytical,
    adaptability, techDepth, empathy,       // all 0–100
  },
  compositeScore:  Number,       // 0–100
  verdict:         'strong_hire' | 'hire' | 'hold' | 'no_hire' | 'strong_no_hire',
  insights:        [{ type, text, confidence, signalSource }],
}
```

---

## 🚀 Production Deployment

### Backend (Railway / Render / EC2)

```bash
NODE_ENV=production
MONGODB_URI_PROD=mongodb+srv://...
JWT_SECRET=<strong-random-secret>
```

```bash
npm start
```

### Frontend (Vercel / Netlify)

```bash
npm run build
# Deploy the /build directory
```

Set env vars:
```
REACT_APP_API_URL=https://your-api.railway.app/api
REACT_APP_SOCKET_URL=https://your-api.railway.app
```

### Python ML Microservices (optional)

The facial and vocal analysis can be run as separate FastAPI services. Recommended stack:
- `deepface` + `mediapipe` for facial analysis
- `opensmile` or `librosa` for vocal feature extraction
- `faster-whisper` for local STT
- Deploy on GPU instance (e.g., AWS g4dn.xlarge) for real-time performance

---

## 🧪 Testing

```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

---

## 🔒 Security Notes

- All routes are JWT-protected. Tokens expire per `JWT_EXPIRES_IN` (default: 7 days).
- Role-based access: `admin` > `interviewer` > `viewer`
- File uploads are validated by MIME type and capped at `MAX_FILE_SIZE_MB`
- Rate limiting: 100 requests per 15 minutes per IP on `/api/*`
- Helmet.js sets security headers on all responses
- **GDPR / Privacy**: Video and audio data should be handled per your regional data privacy laws. Consider end-to-end encryption for recordings and explicit candidate consent flows before deployment.

---

## 🗺️ Roadmap

- [ ] Python facial analysis microservice (MediaPipe + DeepFace)
- [ ] Local Whisper STT integration
- [ ] Candidate consent flow + recording controls
- [ ] Multi-interviewer collaborative sessions
- [ ] Historical trend analysis across sessions
- [ ] Export to PDF / ATS integration (Greenhouse, Lever)
- [ ] Mobile-responsive interviewer view
- [ ] Question bank management
- [ ] Batch scoring for async video interviews

---

## 📄 License

MIT © MBIE Project

---

> Built with Node.js, React, Socket.IO, MongoDB, and a suite of AI/ML services. Designed for ethical, bias-aware behavioral analysis to augment — not replace — human judgment in hiring.

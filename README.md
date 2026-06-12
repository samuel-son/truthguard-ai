# TruthGuard AI 🛡️
### AI Hallucination Detection and Verification System

> A full-stack web application that detects, verifies, and explains possible hallucinations in AI-generated responses. Built as a university final-year project demonstrating AI, NLP, Information Retrieval, Fact Verification, and Explainable AI.

---

## 📋 Table of Contents
- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Setup Guide](#setup-guide)
- [API Documentation](#api-documentation)
- [Database Schema](#database-schema)
- [Security](#security)

---

## Overview

TruthGuard AI accepts a user's question, generates an AI response, breaks it into individual factual claims, verifies each claim against trusted sources, and provides confidence scores with evidence-backed explanations. Hallucinations are highlighted and explained.

### Target Users
Students · Researchers · Lecturers · Journalists · Content creators · General public

---

## Features

### Module 1: User Authentication
- ✅ Registration with full name, email, password (min 8 chars, uppercase, number)
- ✅ Login with email/password via Firebase Auth
- ✅ Forgot password / email-based reset
- ✅ Secure logout
- ✅ Protected routes

### Module 2: Dashboard
- ✅ Statistics: Total Questions, Verified, Hallucinations, Accuracy
- ✅ Recent activity table with scores and dates
- ✅ Quick-start analysis CTA

### Module 3: AI Analysis Pipeline
- ✅ Question input with 2000-char limit
- ✅ AI response generation (GPT-4o-mini)
- ✅ Automatic claim extraction
- ✅ Per-claim fact verification via web search + AI
- ✅ 4-tier status badges: Verified · Partially Verified · Unverified · Hallucination Detected
- ✅ Confidence scores 0–100% with progress bars
- ✅ Supporting evidence with source links
- ✅ Overall reliability score

### Module 4: History
- ✅ Full analysis history with search
- ✅ Date range filtering
- ✅ Pagination

### Module 5: Reports
- ✅ Professional academic PDF export (pdfkit)
- ✅ Includes all claims, evidence, scores, and summary

### Module 6: Admin Panel
- ✅ Total users, analyses, hallucinations
- ✅ Bar + pie charts (recharts)
- ✅ Top users by activity
- ✅ System-wide recent activity

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router v6, Recharts |
| Backend | Node.js, Express.js |
| Database | Firebase Firestore |
| Auth | Firebase Authentication |
| AI | OpenAI GPT-4o-mini |
| Fact Search | Google Custom Search API |
| PDF | PDFKit |
| Styling | Custom CSS (dark theme) |

---

## Architecture

```
User Browser
     │
     ▼
React Frontend (port 3000)
  ├── Firebase Auth (client-side auth)
  └── REST API calls ──────────────────────────────────────┐
                                                           │
                                                    Express Backend (port 5000)
                                                      ├── Auth middleware (Firebase Admin)
                                                      ├── Rate limiting (express-rate-limit)
                                                      ├── Analysis pipeline:
                                                      │     ├── OpenAI GPT-4o-mini (generate + extract + verify)
                                                      │     └── Google Custom Search (evidence gathering)
                                                      ├── PDF generation (PDFKit)
                                                      └── Firebase Firestore (persistence)
```

### Analysis Pipeline Flow
```
Question Input
     │
     ▼
[1] Generate AI Answer (GPT-4o-mini)
     │
     ▼
[2] Extract Factual Claims (GPT-4o-mini → JSON)
     │
     ▼
[3] For each claim (parallel):
     ├── Search Google Custom Search (trusted domains)
     └── Verify claim against evidence (GPT-4o-mini)
     │
     ▼
[4] Calculate Reliability Score (weighted + hallucination penalty)
     │
     ▼
[5] Generate Summary (GPT-4o-mini)
     │
     ▼
[6] Persist to Firestore
     │
     ▼
[7] Return full result to frontend
```

---

## Setup Guide

### Prerequisites
- Node.js v18+
- Firebase project (Firestore + Authentication enabled)
- OpenAI API key
- Google Custom Search API key + Engine ID (optional but recommended)

### Step 1: Clone the Repository
```bash
git clone https://github.com/samuel-son/truthguard-ai.git
cd truthguard-ai
npm run install:all
```

### Step 2: Firebase Setup
1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create a new project
3. Enable **Authentication** → Email/Password sign-in
4. Enable **Firestore Database** (start in production mode)
5. Go to **Project Settings → Service Accounts** → Generate new private key (for backend)
6. Go to **Project Settings → General** → Your apps → Add Web app (for frontend)

### Step 3: Backend Configuration
```bash
cd backend
cp .env.example .env
```

Fill in `.env`:
```env
PORT=5000
OPENAI_API_KEY=sk-...
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY_ID=...
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-...@your-project.iam.gserviceaccount.com
FIREBASE_CLIENT_ID=...
GOOGLE_SEARCH_API_KEY=...         # Optional
GOOGLE_SEARCH_ENGINE_ID=...       # Optional
FRONTEND_URL=http://localhost:3000
```

### Step 4: Frontend Configuration
```bash
cd frontend
cp .env.example .env
```

Fill in `.env`:
```env
REACT_APP_FIREBASE_API_KEY=...
REACT_APP_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=your-project-id
REACT_APP_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=...
REACT_APP_FIREBASE_APP_ID=...
REACT_APP_API_URL=http://localhost:5000/api
```

### Step 5: Google Custom Search (Optional but recommended)
1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Enable **Custom Search JSON API**
3. Create API credentials → copy key to `GOOGLE_SEARCH_API_KEY`
4. Go to [Programmable Search Engine](https://programmablesearchengine.google.com)
5. Create engine → Search the entire web → copy Engine ID

### Step 6: Run Development Servers
```bash
# From root directory — runs both servers concurrently
npm run dev

# Or run separately:
cd backend && npm run dev     # Port 5000
cd frontend && npm start      # Port 3000
```

### Step 7: Set Admin User (Optional)
After registering, make your account admin:
```bash
# While in development mode, POST to:
POST http://localhost:5000/api/auth/set-admin
Authorization: Bearer <your-firebase-token>
Body: {}
```

Then log out and log back in.

---

## API Documentation

### Authentication
All protected endpoints require: `Authorization: Bearer <Firebase ID Token>`

### Endpoints

#### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create Firestore user profile |
| GET | `/api/auth/me` | Get current user profile |
| POST | `/api/auth/verify-token` | Validate token |

#### Analysis
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/analysis/analyze` | Run full analysis pipeline |
| GET | `/api/analysis/result/:questionId` | Fetch existing result |

**POST /api/analysis/analyze**
```json
// Request
{ "question": "What is the capital of Ghana?" }

// Response
{
  "questionId": "abc123",
  "responseId": "def456",
  "question": "What is the capital of Ghana?",
  "answer": "The capital of Ghana is Accra...",
  "claims": [
    {
      "id": "claim_1",
      "text": "The capital of Ghana is Accra",
      "status": "verified",
      "confidenceScore": 98,
      "explanation": "Confirmed by multiple government and encyclopedic sources.",
      "verdict": "Supported by strong evidence",
      "sources": [...]
    }
  ],
  "reliabilityScore": 95,
  "hallucinationsCount": 0,
  "totalClaims": 3,
  "summary": { "overallAssessment": "...", "keyFindings": [...], "recommendations": [...] }
}
```

#### History
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/history?limit=10&startDate=&endDate=` | Get user history |

#### Reports
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/reports/generate/:questionId` | Generate + download PDF |

#### Admin (Admin only)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/admin/stats` | System-wide statistics |
| GET | `/api/admin/users` | All users list |

---

## Database Schema

### Firestore Collections

#### `users/{uid}`
```
fullName: string
email: string
createdAt: timestamp
totalQuestions: number
totalVerifications: number
isAdmin: boolean
```

#### `questions/{id}`
```
userId: string (ref → users)
question: string
createdAt: timestamp
```

#### `responses/{id}`
```
questionId: string (ref → questions)
response: string
reliabilityScore: number (0–100)
hallucinationsCount: number
totalClaims: number
verifiedClaims: number
summary: object { overallAssessment, keyFindings[], recommendations[] }
createdAt: timestamp
```

#### `claims/{id}`
```
responseId: string (ref → responses)
claimText: string
status: "verified" | "partially_verified" | "unverified" | "hallucination"
confidenceScore: number (0–100)
explanation: string
verdict: string
sources: array [{ title, snippet, link, source, isTrusted }]
type: "fact" | "date" | "statistic" | "event" | "definition"
createdAt: timestamp
```

#### `reports/{id}`
```
responseId: string (ref → responses)
pdfPath: string
createdAt: timestamp
```

---

## Security

| Feature | Implementation |
|---|---|
| Authentication | Firebase Auth ID tokens verified server-side |
| Authorization | Admin custom claims via Firebase |
| Rate Limiting | 100 req/15min global; 5 req/min for analysis |
| Input Validation | express-validator on all inputs |
| CORS | Restricted to frontend origin |
| Headers | Helmet.js security headers |
| API Keys | Server-side only (never exposed to frontend) |

---

## Confidence Score Rules

| Score | Status | Label |
|---|---|---|
| 90–100 | verified | Highly Reliable |
| 70–89 | verified | Reliable |
| 55–84 | partially_verified | Needs Review |
| 30–54 | unverified | Low Reliability |
| 0–29 | hallucination | Possible Hallucination |

---

## Deployment

### Backend (Railway / Render / Heroku)
```bash
cd backend
# Set all .env variables in your hosting dashboard
npm start
```

### Frontend (Vercel / Netlify)
```bash
cd frontend
npm run build
# Deploy /build folder
# Set REACT_APP_* env vars in hosting dashboard
```

---

## Test Cases

### Authentication
- ✅ Register with valid data → success
- ✅ Register with duplicate email → error
- ✅ Register with weak password → validation error
- ✅ Login with wrong password → error
- ✅ Forgot password → email sent

### Analysis
- ✅ Valid question → full pipeline runs
- ✅ Empty question → validation error
- ✅ Question with clear facts → high confidence score
- ✅ Question with false premise → hallucination detected
- ✅ Rate limit exceeded → 429 error

### History & Reports
- ✅ History loads after analysis
- ✅ Date filter returns correct range
- ✅ PDF exports successfully with all data

---

*TruthGuard AI — Built for academic integrity and factual verification.*

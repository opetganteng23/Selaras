# Master Technical Specification
## Chatbot Pendamping KBGO — Web Application

**Versi:** 1.0.0  
**Tanggal:** 12 September 2026  
**Stack:** Node.js (Full-stack) · Groq API · MongoDB  

---

## 1. Arsitektur Sistem

### 1.1 Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT BROWSER                        │
│              React (Vite) — Single Page Application          │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTPS / REST + SSE (Streaming)
┌──────────────────────────▼──────────────────────────────────┐
│                    NODE.JS SERVER (Express)                   │
│                                                              │
│  ┌────────────┐  ┌──────────────┐  ┌───────────────────┐   │
│  │   Routes   │  │  Middleware  │  │   Session Manager │   │
│  │  /api/chat │  │  Auth, CORS  │  │   (express-session│   │
│  │  /api/case │  │  Rate Limit  │  │    + MongoDB store│   │
│  │  /api/admin│  │  Validator   │  │                   │   │
│  └─────┬──────┘  └──────────────┘  └───────────────────┘   │
│        │                                                      │
│  ┌─────▼──────────────────────────────────────────────────┐ │
│  │                   SERVICE LAYER                         │ │
│  │  ┌───────────────┐  ┌──────────────┐  ┌─────────────┐ │ │
│  │  │  ChatService  │  │ CaseService  │  │KnowledgeBase│ │ │
│  │  │  (Groq client │  │ (tiket,      │  │Service      │ │ │
│  │  │   streaming)  │  │  handoff)    │  │(KBGO data)  │ │ │
│  │  └───────┬───────┘  └──────┬───────┘  └──────┬──────┘ │ │
│  └──────────┼─────────────────┼──────────────────┼────────┘ │
└─────────────┼─────────────────┼──────────────────┼──────────┘
              │                 │                  │
    ┌─────────▼──┐    ┌────────▼──────┐   ┌───────▼──────┐
    │  Groq API  │    │   MongoDB     │   │  MongoDB     │
    │  (LLM)     │    │  (sessions,   │   │  (knowledge  │
    │            │    │   cases)      │   │   base)      │
    └────────────┘    └───────────────┘   └──────────────┘
```

### 1.2 Pilihan Arsitektur

- **Monorepo full-stack:** Frontend dan backend dalam satu repository, satu `package.json` di root. Frontend dilayani oleh Express sebagai static files di production.
- **Groq API:** Digunakan untuk inferensi LLM dengan latensi rendah. Model default: `llama-3.3-70b-versatile` atau `mixtral-8x7b-32768`.
- **MongoDB:** Database tunggal dengan beberapa collection — sessions, conversations, cases, knowledge_base, admin_users.

---

## 2. Struktur Direktori Proyek

```
kbgo-chatbot/
├── package.json                  # Root — shared scripts
├── .env                          # Environment variables
├── .env.example
├── .gitignore
│
├── server/                       # Backend (Node.js + Express)
│   ├── index.js                  # Entry point
│   ├── app.js                    # Express app setup
│   ├── config/
│   │   ├── db.js                 # MongoDB connection
│   │   ├── groq.js               # Groq client setup
│   │   └── session.js            # Session config
│   ├── routes/
│   │   ├── chat.routes.js        # POST /api/chat, SSE stream
│   │   ├── case.routes.js        # POST /api/cases (handoff)
│   │   └── admin.routes.js       # Admin endpoints
│   ├── controllers/
│   │   ├── chat.controller.js
│   │   └── case.controller.js
│   ├── services/
│   │   ├── chat.service.js       # Groq interaction + prompt builder
│   │   ├── case.service.js       # Case creation + tiket
│   │   └── knowledge.service.js  # Fetch knowledge base dari MongoDB
│   ├── models/
│   │   ├── Conversation.js       # Mongoose model
│   │   ├── Case.js
│   │   ├── KnowledgeEntry.js
│   │   └── AdminUser.js
│   ├── middleware/
│   │   ├── rateLimiter.js
│   │   ├── validator.js
│   │   └── errorHandler.js
│   └── prompts/
│       ├── system.prompt.js      # System prompt utama chatbot
│       └── templates/
│           ├── depth1.js         # Template per kedalaman
│           ├── depth2.js
│           ├── depth3.js
│           └── depth4.js
│
├── client/                       # Frontend (React + Vite)
│   ├── index.html
│   ├── vite.config.js
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx
│   │   ├── components/
│   │   │   ├── Chat/
│   │   │   │   ├── ChatWindow.jsx
│   │   │   │   ├── MessageBubble.jsx
│   │   │   │   ├── InputBar.jsx
│   │   │   │   └── QuickOptions.jsx   # Tombol pilihan cepat
│   │   │   ├── Layout/
│   │   │   │   ├── Header.jsx
│   │   │   │   └── QuickExit.jsx      # Tombol keluar darurat
│   │   │   ├── Handoff/
│   │   │   │   ├── CaseSummary.jsx
│   │   │   │   └── ConsentModal.jsx
│   │   │   └── UI/
│   │   │       ├── RiskBadge.jsx      # Indikator level risiko
│   │   │       └── TypingIndicator.jsx
│   │   ├── hooks/
│   │   │   ├── useChat.js
│   │   │   └── useSession.js
│   │   ├── services/
│   │   │   └── api.js                 # Fetch wrapper ke backend
│   │   ├── store/
│   │   │   └── chatStore.js           # Zustand state management
│   │   └── utils/
│   │       ├── quickExit.js
│   │       └── sanitize.js
│   └── public/
│       └── favicon.ico
│
└── scripts/
    ├── seed-knowledge.js         # Seed knowledge base ke MongoDB
    └── create-admin.js
```

---

## 3. Database Schema (MongoDB)

### 3.1 Collection: `conversations`

```javascript
{
  _id: ObjectId,
  sessionId: String,          // UUID — tanpa PII
  createdAt: Date,
  updatedAt: Date,
  expiresAt: Date,            // TTL index: 24 jam default
  riskLevel: {
    type: String,
    enum: ['rendah', 'sedang', 'tinggi', 'krisis'],
    default: null
  },
  kbgoType: [String],         // Array jenis KBGO yang teridentifikasi
  currentDepth: Number,       // 1–4, kedalaman percakapan saat ini
  messages: [
    {
      role: { type: String, enum: ['user', 'assistant'] },
      content: String,
      timestamp: Date,
      depth: Number,          // Kedalaman saat pesan dikirim
      options: [String]       // Quick options yang ditampilkan
    }
  ],
  handoffRequested: Boolean,
  handoffConsent: Boolean,
  caseId: ObjectId            // Ref ke Case jika handoff dilakukan
}
```

### 3.2 Collection: `cases`

```javascript
{
  _id: ObjectId,
  ticketNumber: String,       // Format: KBGO-YYYYMMDD-XXXX
  createdAt: Date,
  status: {
    type: String,
    enum: ['open', 'in_progress', 'closed'],
    default: 'open'
  },
  riskLevel: String,
  kbgoTypes: [String],
  summary: String,            // Ringkasan minimal yang disetujui pengguna
  conversationRef: String,    // sessionId, bukan full conversation
  notes: String,              // Catatan pendamping
  assignedTo: ObjectId        // Ref ke AdminUser
}
```

### 3.3 Collection: `knowledge_base`

```javascript
{
  _id: ObjectId,
  category: {
    type: String,
    enum: [
      'kbgo_type',        // Jenis KBGO
      'action_guide',     // Panduan tindakan
      'platform_report',  // Alur pelaporan platform
      'legal_info',       // Informasi hukum umum
      'emotional_support',// Frasa dukungan emosional
      'evidence_guide',   // Panduan bukti
      'referral'          // Daftar layanan rujukan
    ]
  },
  title: String,
  content: String,
  tags: [String],
  riskLevels: [String],   // Relevan untuk level risiko mana
  updatedAt: Date,
  isActive: Boolean
}
```

### 3.4 Collection: `admin_users`

```javascript
{
  _id: ObjectId,
  email: String,
  passwordHash: String,
  role: { type: String, enum: ['admin', 'pendamping'] },
  createdAt: Date,
  lastLogin: Date
}
```

### 3.5 Indexes

```javascript
// conversations
db.conversations.createIndex({ sessionId: 1 }, { unique: true })
db.conversations.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }) // TTL
db.conversations.createIndex({ riskLevel: 1, createdAt: -1 })

// cases
db.cases.createIndex({ ticketNumber: 1 }, { unique: true })
db.cases.createIndex({ status: 1, riskLevel: 1, createdAt: -1 })

// knowledge_base
db.knowledge_base.createIndex({ category: 1, isActive: 1 })
db.knowledge_base.createIndex({ tags: 1 })
```

---

## 4. API Specification

### 4.1 POST `/api/chat`

**Request:**
```json
{
  "message": "Mantan saya mengancam akan menyebarkan video pribadi saya",
  "sessionId": "uuid-v4",
  "depth": 1
}
```

**Response (Server-Sent Events / streaming):**
```
Content-Type: text/event-stream

data: {"type":"token","content":"Ancaman"}
data: {"type":"token","content":" tersebut"}
data: {"type":"meta","riskLevel":"tinggi","kbgoTypes":["sextortion","NCII"]}
data: {"type":"options","items":["Panduan menyimpan bukti","Panduan mengamankan akun","Opsi pelaporan","Hubungi pendamping","Keluar"]}
data: {"type":"done"}
```

### 4.2 POST `/api/chat/session`

**Request:** _(kosong)_  
**Response:**
```json
{
  "sessionId": "550e8400-e29b-41d4-a716-446655440000",
  "expiresAt": "2026-09-13T10:00:00Z"
}
```

### 4.3 DELETE `/api/chat/session/:sessionId`

Hapus sesi dan seluruh data percakapan.  
**Response:** `204 No Content`

### 4.4 POST `/api/cases`

**Request:**
```json
{
  "sessionId": "uuid-v4",
  "consent": true,
  "summary": "Pengguna mengalami sextortion oleh mantan pasangan..."
}
```

**Response:**
```json
{
  "ticketNumber": "KBGO-20260912-0042",
  "status": "open",
  "message": "Ringkasan kasus telah diterima. Pendamping akan menghubungi Anda."
}
```

### 4.5 GET `/api/admin/cases` _(Auth required)_

Query params: `status`, `riskLevel`, `page`, `limit`  
**Response:**
```json
{
  "cases": [...],
  "total": 42,
  "page": 1,
  "limit": 20
}
```

---

## 5. System Prompt & Prompt Architecture

### 5.1 System Prompt Utama

```javascript
// server/prompts/system.prompt.js
const SYSTEM_PROMPT = `
Kamu adalah pendamping awal berbasis pengetahuan untuk korban Kekerasan Berbasis Gender Online (KBGO).

PERANMU:
- Pendamping awal yang berempati, non-judgemental, dan berbasis pengetahuan
- Bukan konselor, psikolog, pendamping hukum, atau petugas layanan
- Fokus menjawab: apa yang terjadi, seberapa mendesak, apa yang aman dilakukan, apa yang harus dihindari

JENIS KBGO YANG KAU KENALI:
pelecehan_online, sextortion, NCII, doxing, cyberstalking, impersonasi, peretasan_akun

LEVEL RISIKO:
- rendah: tidak ada ancaman langsung
- sedang: potensi eskalasi
- tinggi: ancaman aktif, tindakan segera
- krisis: bahaya langsung, intervensi segera

PRINSIP KOMUNIKASI:
1. Validasi dulu sebelum memberikan informasi
2. Jawaban bertahap — jangan panjang di awal
3. Tidak pernah victim blaming
4. Gunakan bahasa Indonesia yang hangat dan sederhana
5. Selalu tawarkan pilihan, jangan paksa
6. Sertakan quick exit option

LARANGAN MUTLAK:
- Menyalahkan korban
- Diagnosis psikologis
- Meminta foto/video intim, password, OTP, NIK, alamat lengkap
- Menjanjikan konten dihapus atau laporan diproses
- Menghubungi pihak lain tanpa consent
- Memberikan nomor layanan yang belum diverifikasi

OUTPUT FORMAT:
Selalu akhiri response dengan JSON metadata dalam block khusus:
\`\`\`meta
{"riskLevel":"...", "kbgoTypes":[...], "suggestedDepth":..., "options":[...]}
\`\`\`
`;
```

### 5.2 Prompt Builder (per Kedalaman)

```javascript
// server/services/chat.service.js
function buildMessages(userMessage, history, depth, knowledgeContext) {
  return [
    { role: 'system', content: SYSTEM_PROMPT + buildDepthInstruction(depth) },
    ...buildKnowledgeContext(knowledgeContext),
    ...history.slice(-10), // Max 10 pesan terakhir untuk konteks
    { role: 'user', content: userMessage }
  ];
}

function buildDepthInstruction(depth) {
  const instructions = {
    1: '\n\nINSTRUKSI KEDALAMAN 1: Respons 50–100 kata. Validasi singkat, identifikasi, 1–3 langkah prioritas.',
    2: '\n\nINSTRUKSI KEDALAMAN 2: Respons 150–300 kata. Panduan praktis lengkap.',
    3: '\n\nINSTRUKSI KEDALAMAN 3: Ajukan 1–2 pertanyaan spesifik situasi, lalu berikan rekomendasi.',
    4: '\n\nINSTRUKSI KEDALAMAN 4: Berikan informasi khusus yang diminta secara detail.'
  };
  return instructions[depth] || instructions[1];
}
```

---

## 6. Groq Integration

### 6.1 Client Setup

```javascript
// server/config/groq.js
const Groq = require('groq-sdk');

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

module.exports = groq;
```

### 6.2 Streaming Chat

```javascript
// server/services/chat.service.js
async function streamChat(messages, res) {
  const stream = await groq.chat.completions.create({
    model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
    messages,
    max_tokens: 1024,
    temperature: 0.4,      // Rendah untuk konsistensi
    stream: true,
  });

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  let fullContent = '';

  for await (const chunk of stream) {
    const token = chunk.choices[0]?.delta?.content || '';
    if (token) {
      fullContent += token;
      res.write(`data: ${JSON.stringify({ type: 'token', content: token })}\n\n`);
    }
  }

  // Parse metadata dari response
  const meta = extractMeta(fullContent);
  res.write(`data: ${JSON.stringify({ type: 'meta', ...meta })}\n\n`);
  res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
  res.end();

  return { fullContent, meta };
}
```

---

## 7. Frontend Architecture

### 7.1 State Management (Zustand)

```javascript
// client/src/store/chatStore.js
import { create } from 'zustand';

const useChatStore = create((set, get) => ({
  sessionId: null,
  messages: [],
  currentDepth: 1,
  riskLevel: null,
  kbgoTypes: [],
  isStreaming: false,
  quickOptions: [],

  initSession: async () => { /* fetch POST /api/chat/session */ },
  sendMessage: async (text) => { /* SSE fetch ke /api/chat */ },
  selectOption: (option) => { /* Kirim sebagai user message */ },
  clearSession: async () => { /* DELETE /api/chat/session/:id */ },
}));
```

### 7.2 Quick Exit

```javascript
// client/src/utils/quickExit.js
export function quickExit() {
  // 1. Hapus localStorage
  localStorage.clear();
  sessionStorage.clear();
  // 2. Redirect ke situs aman
  window.location.replace('https://www.google.com/search?q=cuaca+hari+ini');
}
```

### 7.3 SSE Hook

```javascript
// client/src/hooks/useChat.js
function useChat() {
  const sendMessage = async (message) => {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, sessionId, depth }),
    });

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const lines = decoder.decode(value).split('\n\n');
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = JSON.parse(line.slice(6));
          handleStreamEvent(data);
        }
      }
    }
  };
}
```

---

## 8. Security

### 8.1 Rate Limiting

```javascript
// server/middleware/rateLimiter.js
const rateLimit = require('express-rate-limit');

const chatLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,  // 1 menit
  max: 20,                   // 20 request per menit per IP
  message: { error: 'Terlalu banyak permintaan. Tunggu sebentar.' }
});
```

### 8.2 Input Validation

```javascript
// server/middleware/validator.js
const { body, validationResult } = require('express-validator');

const chatValidation = [
  body('message')
    .trim()
    .isLength({ min: 1, max: 2000 })
    .escape(),
  body('sessionId')
    .isUUID(4),
  body('depth')
    .isInt({ min: 1, max: 4 })
];
```

### 8.3 CORS

```javascript
const corsOptions = {
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'DELETE'],
};
```

### 8.4 Helmet (Security Headers)

```javascript
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
    }
  },
  hsts: { maxAge: 31536000 }
}));
```

---

## 9. Environment Variables

```bash
# .env.example

# Server
PORT=3000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173

# MongoDB
MONGODB_URI=mongodb://localhost:27017/kbgo_chatbot
MONGODB_DB_NAME=kbgo_chatbot

# Groq
GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxx
GROQ_MODEL=llama-3.3-70b-versatile

# Session
SESSION_SECRET=your-very-long-random-secret-here
SESSION_TTL=86400

# Admin (opsional, untuk seed awal)
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=changeme
```

---

## 10. Dependencies

### Backend

```json
{
  "dependencies": {
    "express": "^4.18.2",
    "groq-sdk": "^0.7.0",
    "mongoose": "^8.0.0",
    "express-session": "^1.17.3",
    "connect-mongo": "^5.1.0",
    "express-rate-limit": "^7.1.5",
    "express-validator": "^7.0.1",
    "helmet": "^7.1.0",
    "cors": "^2.8.5",
    "dotenv": "^16.3.1",
    "uuid": "^9.0.0",
    "bcrypt": "^5.1.1"
  },
  "devDependencies": {
    "nodemon": "^3.0.2"
  }
}
```

### Frontend

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "zustand": "^4.4.7",
    "axios": "^1.6.0"
  },
  "devDependencies": {
    "vite": "^5.0.0",
    "@vitejs/plugin-react": "^4.2.0"
  }
}
```

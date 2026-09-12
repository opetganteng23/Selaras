# Build Instructions
## Chatbot Pendamping KBGO — Setup & Deployment

**Versi:** 1.0.0  
**Tanggal:** 12 September 2026  

---

## Prasyarat

| Tool | Versi Minimum | Catatan |
|------|--------------|---------|
| Node.js | 20.x LTS | Gunakan [nvm](https://github.com/nvm-sh/nvm) |
| npm | 10.x | Ikut dengan Node.js |
| MongoDB | 7.0+ | Lokal atau MongoDB Atlas |
| Git | 2.x | — |
| Groq API Key | — | Daftar di [console.groq.com](https://console.groq.com) |

---

## 1. Inisialisasi Proyek

### 1.1 Buat Struktur Direktori

```bash
mkdir kbgo-chatbot && cd kbgo-chatbot
git init
```

### 1.2 Setup Root `package.json`

```bash
cat > package.json << 'EOF'
{
  "name": "kbgo-chatbot",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "concurrently \"npm run dev:server\" \"npm run dev:client\"",
    "dev:server": "nodemon server/index.js",
    "dev:client": "cd client && npm run dev",
    "build": "cd client && npm run build",
    "start": "NODE_ENV=production node server/index.js",
    "seed": "node scripts/seed-knowledge.js",
    "create-admin": "node scripts/create-admin.js"
  },
  "devDependencies": {
    "concurrently": "^8.2.2",
    "nodemon": "^3.0.2"
  }
}
EOF

npm install
```

---

## 2. Setup Backend (Server)

### 2.1 Buat Direktori & Install Dependencies

```bash
mkdir -p server/{config,routes,controllers,services,models,middleware,prompts/templates}

cd server
npm init -y
npm install express groq-sdk mongoose express-session connect-mongo \
  express-rate-limit express-validator helmet cors dotenv uuid bcrypt

cd ..
```

### 2.2 Entry Point

```bash
cat > server/index.js << 'EOF'
require('dotenv').config({ path: '../.env' });
const app = require('./app');
const { connectDB } = require('./config/db');

const PORT = process.env.PORT || 3000;

async function start() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
}

start().catch(console.error);
EOF
```

### 2.3 Express App Setup

```bash
cat > server/app.js << 'EOF'
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const path = require('path');

const chatRoutes = require('./routes/chat.routes');
const caseRoutes = require('./routes/case.routes');
const adminRoutes = require('./routes/admin.routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Security headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
    }
  }
}));

// CORS
app.use(cors({
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'DELETE'],
}));

app.use(express.json({ limit: '10kb' }));

// Session
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret-change-me',
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI,
    ttl: parseInt(process.env.SESSION_TTL || '86400'),
  }),
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'strict',
    maxAge: parseInt(process.env.SESSION_TTL || '86400') * 1000,
  }
}));

// API Routes
app.use('/api/chat', chatRoutes);
app.use('/api/cases', caseRoutes);
app.use('/api/admin', adminRoutes);

// Serve frontend in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/dist/index.html'));
  });
}

app.use(errorHandler);

module.exports = app;
EOF
```

### 2.4 Database Connection

```bash
cat > server/config/db.js << 'EOF'
const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/kbgo_chatbot';
  await mongoose.connect(uri);
  console.log('✅ MongoDB connected');

  // TTL index untuk auto-delete sessions
  const Conversation = require('../models/Conversation');
  await Conversation.collection.createIndex(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
  );
}

module.exports = { connectDB };
EOF
```

### 2.5 Groq Client

```bash
cat > server/config/groq.js << 'EOF'
const Groq = require('groq-sdk');

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

module.exports = groq;
EOF
```

### 2.6 Conversation Model

```bash
cat > server/models/Conversation.js << 'EOF'
const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  role: { type: String, enum: ['user', 'assistant'], required: true },
  content: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  depth: Number,
  options: [String],
});

const conversationSchema = new mongoose.Schema({
  sessionId: { type: String, required: true, unique: true, index: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, default: () => new Date(Date.now() + 24 * 60 * 60 * 1000) },
  riskLevel: {
    type: String,
    enum: ['rendah', 'sedang', 'tinggi', 'krisis'],
    default: null
  },
  kbgoTypes: [String],
  currentDepth: { type: Number, default: 1 },
  messages: [messageSchema],
  handoffRequested: { type: Boolean, default: false },
  handoffConsent: { type: Boolean, default: false },
  caseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Case' },
});

conversationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('Conversation', conversationSchema);
EOF
```

### 2.7 Case Model

```bash
cat > server/models/Case.js << 'EOF'
const mongoose = require('mongoose');

const caseSchema = new mongoose.Schema({
  ticketNumber: { type: String, unique: true },
  createdAt: { type: Date, default: Date.now },
  status: {
    type: String,
    enum: ['open', 'in_progress', 'closed'],
    default: 'open'
  },
  riskLevel: String,
  kbgoTypes: [String],
  summary: String,
  conversationRef: String,
  notes: String,
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser' },
});

caseSchema.pre('save', function (next) {
  if (!this.ticketNumber) {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.floor(Math.random() * 9000 + 1000);
    this.ticketNumber = `KBGO-${date}-${rand}`;
  }
  next();
});

module.exports = mongoose.model('Case', caseSchema);
EOF
```

### 2.8 System Prompt

```bash
cat > server/prompts/system.prompt.js << 'EOF'
const SYSTEM_PROMPT = `
Kamu adalah pendamping awal berbasis pengetahuan untuk korban Kekerasan Berbasis Gender Online (KBGO) di Indonesia.

PERANMU:
- Pendamping awal yang berempati, non-judgemental, dan berbasis pengetahuan
- BUKAN konselor, psikolog, pendamping hukum, atau petugas layanan
- Jawab: apa yang terjadi, seberapa mendesak, apa yang aman dilakukan, apa yang harus dihindari

JENIS KBGO YANG DIKENALI:
pelecehan_online, sextortion, NCII, doxing, cyberstalking, impersonasi, peretasan_akun, lainnya

LEVEL RISIKO:
- rendah: tidak ada ancaman langsung
- sedang: potensi eskalasi
- tinggi: ancaman aktif, perlu tindakan segera
- krisis: bahaya langsung, perlu intervensi segera

PRINSIP:
1. Validasi perasaan sebelum memberikan informasi
2. Jawaban bertahap — singkat di awal
3. TIDAK PERNAH victim blaming
4. Bahasa Indonesia yang hangat, sederhana, tidak menggurui
5. Selalu tawarkan pilihan, jangan paksa
6. Selalu sertakan opsi keluar atau berhenti

LARANGAN MUTLAK:
- Victim blaming
- Diagnosis psikologis
- Meminta foto/video intim, password, OTP, NIK, alamat lengkap
- Menjanjikan konten dihapus atau laporan diproses
- Menghubungi pihak lain tanpa consent pengguna
- Memberikan nomor layanan yang belum diverifikasi

AKHIRI SETIAP RESPONSE dengan blok metadata berikut (WAJIB, pisahkan dengan "---META---"):
---META---
{"riskLevel":"rendah|sedang|tinggi|krisis","kbgoTypes":["..."],"suggestedDepth":1,"options":["pilihan1","pilihan2"]}
`;

const DEPTH_INSTRUCTIONS = {
  1: '\nINSTRUKSI: Respons maksimal 100 kata. Validasi singkat + identifikasi + 1-3 langkah prioritas. Tawaran untuk lanjut.',
  2: '\nINSTRUKSI: Respons 150-300 kata. Panduan praktis: apa yang harus dilakukan, apa yang jangan dilakukan, cara simpan bukti, amankan akun, opsi pelaporan.',
  3: '\nINSTRUKSI: Ajukan 1-2 pertanyaan spesifik situasi saja, lalu berikan rekomendasi yang lebih personal berdasarkan jawaban.',
  4: '\nINSTRUKSI: Berikan informasi khusus yang diminta secara lengkap dan jelas. Sebutkan batasan kemampuan chatbot jika diperlukan.',
};

function buildSystemPrompt(depth = 1) {
  return SYSTEM_PROMPT + (DEPTH_INSTRUCTIONS[depth] || DEPTH_INSTRUCTIONS[1]);
}

module.exports = { buildSystemPrompt };
EOF
```

### 2.9 Chat Service

```bash
cat > server/services/chat.service.js << 'EOF'
const groq = require('../config/groq');
const { buildSystemPrompt } = require('../prompts/system.prompt');
const Conversation = require('../models/Conversation');

function extractMeta(content) {
  const parts = content.split('---META---');
  if (parts.length < 2) return {};
  try {
    return JSON.parse(parts[1].trim());
  } catch {
    return {};
  }
}

function cleanContent(content) {
  return content.split('---META---')[0].trim();
}

async function streamChatResponse(sessionId, userMessage, depth, res) {
  // Ambil history conversation
  let conversation = await Conversation.findOne({ sessionId });
  if (!conversation) {
    conversation = new Conversation({ sessionId });
  }

  const historyMessages = conversation.messages.slice(-10).map(m => ({
    role: m.role,
    content: m.content,
  }));

  const messages = [
    { role: 'system', content: buildSystemPrompt(depth) },
    ...historyMessages,
    { role: 'user', content: userMessage },
  ];

  // Setup SSE
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const stream = await groq.chat.completions.create({
    model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
    messages,
    max_tokens: 1024,
    temperature: 0.4,
    stream: true,
  });

  let fullContent = '';

  for await (const chunk of stream) {
    const token = chunk.choices[0]?.delta?.content || '';
    if (token) {
      fullContent += token;
      const visibleToken = token.replace('---META---', '');
      if (visibleToken) {
        res.write(`data: ${JSON.stringify({ type: 'token', content: visibleToken })}\n\n`);
      }
    }
  }

  const meta = extractMeta(fullContent);
  const cleanedContent = cleanContent(fullContent);

  // Simpan ke database
  conversation.messages.push({ role: 'user', content: userMessage, depth });
  conversation.messages.push({
    role: 'assistant',
    content: cleanedContent,
    depth,
    options: meta.options || [],
  });
  if (meta.riskLevel) conversation.riskLevel = meta.riskLevel;
  if (meta.kbgoTypes) conversation.kbgoTypes = meta.kbgoTypes;
  conversation.currentDepth = meta.suggestedDepth || depth;
  conversation.updatedAt = new Date();
  await conversation.save();

  res.write(`data: ${JSON.stringify({ type: 'meta', ...meta })}\n\n`);
  res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
  res.end();
}

module.exports = { streamChatResponse };
EOF
```

### 2.10 Chat Routes

```bash
cat > server/routes/chat.routes.js << 'EOF'
const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { body, param, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');
const { streamChatResponse } = require('../services/chat.service');
const Conversation = require('../models/Conversation');

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { error: 'Terlalu banyak permintaan. Tunggu sebentar.' }
});

// Buat session baru
router.post('/session', async (req, res) => {
  const sessionId = uuidv4();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  res.json({ sessionId, expiresAt });
});

// Hapus session
router.delete('/session/:sessionId', [
  param('sessionId').isUUID(4),
], async (req, res) => {
  await Conversation.deleteOne({ sessionId: req.params.sessionId });
  res.status(204).end();
});

// Chat dengan streaming
router.post('/', chatLimiter, [
  body('message').trim().isLength({ min: 1, max: 2000 }),
  body('sessionId').isUUID(4),
  body('depth').isInt({ min: 1, max: 4 }),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { message, sessionId, depth } = req.body;

  try {
    await streamChatResponse(sessionId, message, depth, res);
  } catch (err) {
    console.error('Chat error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Terjadi kesalahan. Coba lagi.' });
    }
  }
});

module.exports = router;
EOF
```

### 2.11 Case Routes

```bash
cat > server/routes/case.routes.js << 'EOF'
const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Case = require('../models/Case');
const Conversation = require('../models/Conversation');

router.post('/', [
  body('sessionId').isUUID(4),
  body('consent').isBoolean().equals('true'),
  body('summary').trim().isLength({ min: 10, max: 1000 }),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { sessionId, summary } = req.body;

  const conversation = await Conversation.findOne({ sessionId });
  if (!conversation) return res.status(404).json({ error: 'Sesi tidak ditemukan' });

  const newCase = new Case({
    riskLevel: conversation.riskLevel,
    kbgoTypes: conversation.kbgoTypes,
    summary,
    conversationRef: sessionId,
  });

  await newCase.save();

  conversation.handoffConsent = true;
  conversation.caseId = newCase._id;
  await conversation.save();

  res.status(201).json({
    ticketNumber: newCase.ticketNumber,
    status: newCase.status,
    message: 'Ringkasan kasus telah diterima. Pendamping akan segera menghubungi.',
  });
});

module.exports = router;
EOF
```

### 2.12 Error Handler

```bash
cat > server/middleware/errorHandler.js << 'EOF'
function errorHandler(err, req, res, next) {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production'
      ? 'Terjadi kesalahan pada server'
      : err.message
  });
}

module.exports = errorHandler;
EOF
```

### 2.13 Admin Routes (Minimal)

```bash
cat > server/routes/admin.routes.js << 'EOF'
const express = require('express');
const router = express.Router();
const Case = require('../models/Case');

// Simple auth middleware (ganti dengan JWT di production)
function requireAdmin(req, res, next) {
  const key = req.headers['x-admin-key'];
  if (key !== process.env.ADMIN_SECRET_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

router.get('/cases', requireAdmin, async (req, res) => {
  const { status, riskLevel, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (riskLevel) filter.riskLevel = riskLevel;

  const [cases, total] = await Promise.all([
    Case.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit)),
    Case.countDocuments(filter),
  ]);

  res.json({ cases, total, page: parseInt(page), limit: parseInt(limit) });
});

router.patch('/cases/:id/status', requireAdmin, async (req, res) => {
  const { status } = req.body;
  const updated = await Case.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true }
  );
  res.json(updated);
});

module.exports = router;
EOF
```

---

## 3. Setup Frontend (Client)

### 3.1 Buat Project React dengan Vite

```bash
npm create vite@latest client -- --template react
cd client
npm install zustand
cd ..
```

### 3.2 Vite Config (Proxy ke Backend)

```bash
cat > client/vite.config.js << 'EOF'
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      }
    }
  }
});
EOF
```

### 3.3 Store Zustand

```bash
mkdir -p client/src/store client/src/hooks client/src/components/Chat client/src/utils

cat > client/src/store/chatStore.js << 'EOF'
import { create } from 'zustand';

const useChatStore = create((set, get) => ({
  sessionId: null,
  messages: [],
  currentDepth: 1,
  riskLevel: null,
  kbgoTypes: [],
  isStreaming: false,
  quickOptions: [],
  streamingContent: '',

  initSession: async () => {
    const res = await fetch('/api/chat/session', { method: 'POST' });
    const data = await res.json();
    set({ sessionId: data.sessionId });
    return data.sessionId;
  },

  sendMessage: async (text) => {
    const { sessionId, currentDepth, messages } = get();
    const sid = sessionId || await get().initSession();

    set(state => ({
      messages: [...state.messages, { role: 'user', content: text }],
      isStreaming: true,
      streamingContent: '',
      quickOptions: [],
    }));

    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text, sessionId: sid, depth: currentDepth }),
    });

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let fullContent = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const lines = decoder.decode(value).split('\n\n');
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        try {
          const data = JSON.parse(line.slice(6));
          if (data.type === 'token') {
            fullContent += data.content;
            set({ streamingContent: fullContent });
          } else if (data.type === 'meta') {
            set({
              riskLevel: data.riskLevel || null,
              kbgoTypes: data.kbgoTypes || [],
              currentDepth: data.suggestedDepth || currentDepth,
              quickOptions: data.options || [],
            });
          } else if (data.type === 'done') {
            set(state => ({
              messages: [...state.messages, { role: 'assistant', content: fullContent }],
              isStreaming: false,
              streamingContent: '',
            }));
          }
        } catch {}
      }
    }
  },

  clearSession: async () => {
    const { sessionId } = get();
    if (sessionId) {
      await fetch(`/api/chat/session/${sessionId}`, { method: 'DELETE' });
    }
    set({ sessionId: null, messages: [], riskLevel: null, kbgoTypes: [], currentDepth: 1 });
  },
}));

export default useChatStore;
EOF
```

### 3.4 Quick Exit Utility

```bash
cat > client/src/utils/quickExit.js << 'EOF'
export function quickExit() {
  try {
    localStorage.clear();
    sessionStorage.clear();
  } catch {}
  window.location.replace('https://www.google.com/search?q=cuaca+hari+ini');
}
EOF
```

### 3.5 Komponen Chat Utama

```bash
cat > client/src/components/Chat/ChatWindow.jsx << 'EOF'
import { useEffect, useRef } from 'react';
import useChatStore from '../../store/chatStore';
import MessageBubble from './MessageBubble';
import QuickOptions from './QuickOptions';
import InputBar from './InputBar';
import { quickExit } from '../../utils/quickExit';

export default function ChatWindow() {
  const { messages, isStreaming, streamingContent, quickOptions, sendMessage, initSession } = useChatStore();
  const bottomRef = useRef(null);

  useEffect(() => { initSession(); }, []);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, streamingContent]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', maxWidth: 680, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ padding: '12px 16px', background: '#7c3aed', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>Pendamping KBGO</strong>
        <button
          onClick={quickExit}
          style={{ background: '#dc2626', color: '#fff', border: 'none', borderRadius: 6, padding: '6px 14px', cursor: 'pointer', fontWeight: 600 }}
        >
          Keluar Cepat ✕
        </button>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {messages.length === 0 && (
          <div style={{ background: '#f3f4f6', borderRadius: 12, padding: 16, fontSize: 14, color: '#374151' }}>
            <strong>Halo, saya di sini untuk membantu.</strong><br />
            Ceritakan apa yang sedang terjadi. Semua yang kamu ceritakan bersifat rahasia. Kamu tidak sendirian.
          </div>
        )}
        {messages.map((msg, i) => <MessageBubble key={i} message={msg} />)}
        {isStreaming && streamingContent && (
          <MessageBubble message={{ role: 'assistant', content: streamingContent, streaming: true }} />
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick Options */}
      {quickOptions.length > 0 && !isStreaming && (
        <QuickOptions options={quickOptions} onSelect={sendMessage} />
      )}

      {/* Input */}
      <InputBar onSend={sendMessage} disabled={isStreaming} />
    </div>
  );
}
EOF
```

```bash
cat > client/src/components/Chat/MessageBubble.jsx << 'EOF'
export default function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  return (
    <div style={{ display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start' }}>
      <div style={{
        maxWidth: '80%',
        background: isUser ? '#7c3aed' : '#f3f4f6',
        color: isUser ? '#fff' : '#111',
        borderRadius: 14,
        padding: '10px 14px',
        fontSize: 14,
        lineHeight: 1.6,
        whiteSpace: 'pre-wrap',
      }}>
        {message.content}
        {message.streaming && <span style={{ opacity: 0.5 }}>▌</span>}
      </div>
    </div>
  );
}
EOF
```

```bash
cat > client/src/components/Chat/QuickOptions.jsx << 'EOF'
export default function QuickOptions({ options, onSelect }) {
  return (
    <div style={{ padding: '8px 16px', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {options.map((opt, i) => (
        <button
          key={i}
          onClick={() => onSelect(opt)}
          style={{
            background: '#ede9fe',
            color: '#5b21b6',
            border: '1px solid #c4b5fd',
            borderRadius: 20,
            padding: '6px 14px',
            fontSize: 13,
            cursor: 'pointer',
            fontWeight: 500,
          }}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}
EOF
```

```bash
cat > client/src/components/Chat/InputBar.jsx << 'EOF'
import { useState } from 'react';

export default function InputBar({ onSend, disabled }) {
  const [value, setValue] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!value.trim() || disabled) return;
    onSend(value.trim());
    setValue('');
  };

  return (
    <form onSubmit={handleSubmit} style={{ padding: 12, display: 'flex', gap: 8, borderTop: '1px solid #e5e7eb' }}>
      <input
        value={value}
        onChange={e => setValue(e.target.value)}
        placeholder="Ketik pesanmu di sini..."
        disabled={disabled}
        style={{
          flex: 1, padding: '10px 14px', borderRadius: 24,
          border: '1px solid #d1d5db', fontSize: 14, outline: 'none',
        }}
      />
      <button
        type="submit"
        disabled={disabled || !value.trim()}
        style={{
          background: '#7c3aed', color: '#fff', border: 'none',
          borderRadius: 24, padding: '10px 20px', cursor: 'pointer',
          fontWeight: 600, fontSize: 14,
        }}
      >
        Kirim
      </button>
    </form>
  );
}
EOF
```

### 3.6 App.jsx

```bash
cat > client/src/App.jsx << 'EOF'
import ChatWindow from './components/Chat/ChatWindow';

export default function App() {
  return <ChatWindow />;
}
EOF
```

---

## 4. Environment Variables

```bash
cp .env.example .env
# Lalu edit .env dan isi nilai berikut:
```

```bash
cat > .env.example << 'EOF'
PORT=3000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173

MONGODB_URI=mongodb://localhost:27017/kbgo_chatbot
MONGODB_DB_NAME=kbgo_chatbot

GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxx
GROQ_MODEL=llama-3.3-70b-versatile

SESSION_SECRET=ganti-dengan-string-random-panjang-minimal-32-karakter
SESSION_TTL=86400

ADMIN_SECRET_KEY=ganti-dengan-key-admin-yang-aman
EOF
```

---

## 5. Seed Knowledge Base

```bash
mkdir -p scripts

cat > scripts/seed-knowledge.js << 'EOF'
require('dotenv').config();
const mongoose = require('mongoose');
const KnowledgeEntry = require('../server/models/KnowledgeEntry');

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);

  const entries = [
    {
      category: 'kbgo_type',
      title: 'Sextortion',
      content: 'Pemerasan menggunakan ancaman penyebaran konten intim. Pelaku biasanya meminta uang, konten tambahan, atau pertemuan fisik.',
      tags: ['sextortion', 'pemerasan', 'konten intim'],
      riskLevels: ['tinggi', 'krisis'],
      isActive: true,
    },
    {
      category: 'kbgo_type',
      title: 'NCII (Non-Consensual Intimate Images)',
      content: 'Penyebaran foto atau video intim seseorang tanpa persetujuannya. Disebut juga revenge porn.',
      tags: ['NCII', 'revenge porn', 'konten intim'],
      riskLevels: ['sedang', 'tinggi', 'krisis'],
      isActive: true,
    },
    {
      category: 'action_guide',
      title: 'Cara Menyimpan Bukti Digital',
      content: 'Screenshot seluruh percakapan, termasuk profil pelaku, tanggal, waktu, dan konten ancaman. Simpan di lokasi aman yang tidak dapat diakses pelaku. Catat URL, nama akun, dan nomor telepon jika ada.',
      tags: ['bukti', 'screenshot', 'dokumentasi'],
      riskLevels: ['sedang', 'tinggi', 'krisis'],
      isActive: true,
    },
    {
      category: 'action_guide',
      title: 'Cara Mengamankan Akun',
      content: 'Ganti kata sandi akun utama (email, media sosial) dari perangkat yang aman. Aktifkan autentikasi dua faktor. Cabut akses aplikasi pihak ketiga yang mencurigakan. Periksa sesi aktif dan akhiri sesi yang tidak dikenal.',
      tags: ['keamanan akun', 'password', '2FA'],
      riskLevels: ['rendah', 'sedang', 'tinggi'],
      isActive: true,
    },
  ];

  await KnowledgeEntry.deleteMany({});
  await KnowledgeEntry.insertMany(entries);
  console.log('✅ Knowledge base seeded');
  process.exit(0);
}

seed().catch(err => { console.error(err); process.exit(1); });
EOF
```

Buat model untuk KnowledgeEntry:

```bash
cat > server/models/KnowledgeEntry.js << 'EOF'
const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  category: {
    type: String,
    enum: ['kbgo_type', 'action_guide', 'platform_report', 'legal_info', 'emotional_support', 'evidence_guide', 'referral'],
    required: true,
  },
  title: { type: String, required: true },
  content: { type: String, required: true },
  tags: [String],
  riskLevels: [String],
  updatedAt: { type: Date, default: Date.now },
  isActive: { type: Boolean, default: true },
});

schema.index({ category: 1, isActive: 1 });
schema.index({ tags: 1 });

module.exports = mongoose.model('KnowledgeEntry', schema);
EOF
```

---

## 6. Menjalankan Aplikasi

### Development

```bash
# Terminal 1 — pastikan MongoDB running
mongod --dbpath ./data/db

# Terminal 2 — jalankan backend + frontend bersamaan
npm run dev
```

Akses:
- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:3000/api`

### Seed knowledge base (pertama kali)

```bash
npm run seed
```

### Production Build

```bash
npm run build
NODE_ENV=production npm start
```

Di production, Express akan menyajikan file static dari `client/dist/`.

---

## 7. Checklist Sebelum Go-Live

- [ ] Ganti semua nilai `.env.example` dengan nilai production yang aman
- [ ] `SESSION_SECRET` minimal 32 karakter random
- [ ] MongoDB menggunakan koneksi dengan auth (username/password)
- [ ] HTTPS aktif (gunakan Nginx sebagai reverse proxy + Let's Encrypt)
- [ ] Rate limiter dikonfigurasi sesuai kebutuhan
- [ ] Tombol Quick Exit mengarah ke URL yang aman
- [ ] Knowledge base sudah diisi dan diverifikasi oleh tim
- [ ] Endpoint admin dilindungi dengan auth yang lebih kuat (JWT)
- [ ] TTL index di MongoDB aktif (data percakapan auto-delete)
- [ ] Monitoring error aktif (Sentry atau equivalent)

---

## 8. Deployment dengan Nginx (Opsional)

```nginx
server {
    listen 443 ssl;
    server_name yourdomain.id;

    ssl_certificate /etc/letsencrypt/live/yourdomain.id/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.id/privkey.pem;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;

        # SSE support
        proxy_set_header X-Accel-Buffering no;
        proxy_buffering off;
        proxy_read_timeout 300s;
    }
}
```

---

## 9. Perintah Berguna

```bash
# Lihat log MongoDB
tail -f /var/log/mongodb/mongod.log

# Cek koneksi Groq API
curl https://api.groq.com/openai/v1/models \
  -H "Authorization: Bearer $GROQ_API_KEY"

# Reset semua data percakapan (development)
mongosh kbgo_chatbot --eval "db.conversations.deleteMany({})"

# Lihat cases yang open
mongosh kbgo_chatbot --eval "db.cases.find({status:'open'}).pretty()"
```

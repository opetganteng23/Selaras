# Master Technical Specification
## Berani Bicara, Chatbot Pendamping KBGO (Silaras)

**Versi:** 2.0.0
**Tanggal:** 12 September 2026
**Stack:** Node.js (Full-stack) . Anthropic Claude API . MongoDB Atlas . PM2 . Caddy

---

## 1. Arsitektur Sistem

### 1.1 Overview

```
CLIENT BROWSER
  React (Vite) - Single Page Application, React Router
  Rute publik: chatbot (/)
  Rute admin: /admin/login, /admin/register, /admin (dashboard, dilindungi JWT)
        |
        | HTTPS / REST + SSE (streaming)
        v
CADDY (reverse proxy, Docker, port 80/443)
  Menerbitkan dan memperpanjang sertifikat SSL otomatis (Let's Encrypt)
  Meneruskan beranibicara.ailabs.or.id ke 172.19.0.1:5008
        |
        v
NODE.JS SERVER (Express, dijalankan via PM2, port 5008)
  Routes: /api/auth, /api/chat, /api/cases, /api/admin
  Middleware: helmet, cors, rate limit, express-validator, JWT auth
  Service layer: chat (Claude streaming), auth (OTP + JWT), case, knowledge
        |
   -----+---------------------+------------------
   |                          |                  |
   v                          v                  v
Claude API (LLM)       MongoDB Atlas       SMTP (Gmail)
                        (conversations,     Kirim kode OTP
                         cases,             untuk login/register
                         knowledge_base,
                         admin_users,
                         otps, ai_configs)
```

### 1.2 Pilihan Arsitektur

- **Monorepo full-stack:** frontend dan backend dalam satu repository. Frontend dilayani oleh Express sebagai static files di production (`client/dist`).
- **Anthropic Claude API:** digunakan untuk inferensi LLM lewat `@anthropic-ai/sdk`. Model aktif dikonfigurasi lewat panel admin (default `claude-sonnet-5-5`). Fallback server-side aktif, jadi jika model menolak karena filter keamanan, API mencoba ulang di model cadangan dalam panggilan yang sama.
- **MongoDB Atlas:** database cloud, satu cluster dengan beberapa collection.
- **Autentikasi dua langkah:** setiap login dan pendaftaran akun admin/pendamping wajib melalui kode OTP yang dikirim ke email, selain kata sandi.
- **Deployment tanpa Docker untuk aplikasi ini:** dijalankan langsung dengan PM2 di server, diposisikan di belakang Caddy sebagai reverse proxy bersama untuk banyak domain di server yang sama.

---

## 2. Struktur Direktori Proyek

```
berani-bicara/
├── package.json                  # Root, shared scripts
├── .env                          # Environment variables (tidak masuk git)
├── .env.example
├── .gitignore
│
├── server/                       # Backend (Node.js + Express)
│   ├── index.js                  # Entry point
│   ├── app.js                    # Express app setup, trust proxy, middleware
│   ├── config/
│   │   ├── db.js                 # Koneksi MongoDB
│   │   ├── anthropic.js          # Anthropic client
│   │   └── mailer.js             # Nodemailer transport (SMTP)
│   ├── routes/
│   │   ├── auth.routes.js        # Register/login OTP, refresh, logout, me
│   │   ├── chat.routes.js        # POST /api/chat, SSE stream
│   │   ├── case.routes.js        # POST /api/cases (handoff)
│   │   └── admin.routes.js       # CRUD users, AI config, knowledge base, cases
│   ├── services/
│   │   ├── chat.service.js       # Claude interaction, prompt builder, streaming
│   │   ├── auth.service.js       # Alur register/login
│   │   ├── otp.service.js        # Generate, kirim, verifikasi OTP
│   │   ├── token.service.js      # Sign/verify JWT access & refresh token
│   │   ├── email.service.js      # Kirim email OTP
│   │   ├── case.service.js       # Case creation, tiket
│   │   └── knowledge.service.js  # Query basis pengetahuan
│   ├── models/
│   │   ├── Conversation.js
│   │   ├── Case.js
│   │   ├── KnowledgeEntry.js
│   │   ├── AdminUser.js          # name, email, passwordHash, role, isVerified, isActive
│   │   ├── Otp.js                # email, codeHash, purpose, attempts, expiresAt (TTL)
│   │   └── AiConfig.js           # model, temperature, maxTokens, extraInstructions
│   ├── middleware/
│   │   ├── auth.js               # requireAuth (JWT), requireRole
│   │   └── errorHandler.js
│   ├── utils/
│   │   └── sanitizeText.js       # Hapus emoji dan em dash dari output LLM
│   └── prompts/
│       └── system.prompt.js      # System prompt utama chatbot, per kedalaman
│
├── client/                       # Frontend (React + Vite)
│   ├── index.html                # Judul, meta tag, font Poppins, favicon
│   ├── vite.config.js
│   ├── public/
│   │   └── favicon.png
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx               # React Router: chatbot publik + admin terproteksi
│   │   ├── assets/
│   │   │   └── logo.png
│   │   ├── styles/
│   │   │   ├── global.css        # Font Poppins, warna dasar off-white
│   │   │   └── theme.js          # Token warna: primary teal, background off-white
│   │   ├── components/
│   │   │   ├── Chat/             # ChatWindow, MessageBubble, InputBar, QuickOptions
│   │   │   ├── Layout/           # Header dengan tombol Keluar Cepat
│   │   │   ├── Handoff/          # ConsentModal, CaseSummary
│   │   │   ├── UI/               # RiskBadge, TypingIndicator
│   │   │   └── Admin/            # AuthLayout, ProtectedRoute, AdminHeader,
│   │   │                         # UsersTab, AiConfigTab, KnowledgeTab, CasesTab
│   │   ├── pages/
│   │   │   ├── AdminLogin.jsx    # Kredensial lalu verifikasi OTP
│   │   │   ├── AdminRegister.jsx # Pendaftaran lalu verifikasi OTP
│   │   │   └── AdminDashboard.jsx
│   │   ├── store/
│   │   │   ├── chatStore.js      # Zustand, state percakapan
│   │   │   └── authStore.js      # Zustand, access token dan user admin
│   │   ├── services/
│   │   │   ├── api.js            # Fetch wrapper untuk handoff kasus
│   │   │   └── adminApi.js       # Fetch wrapper dengan auto refresh token
│   │   └── utils/
│   │       ├── quickExit.js
│   │       └── sanitize.js
│
└── scripts/
    ├── seed-knowledge.js         # Isi awal basis pengetahuan
    └── create-admin.js           # Buat/perbarui akun admin dari .env
```

---

## 3. Database Schema (MongoDB)

### 3.1 Collection: `conversations`

```javascript
{
  _id: ObjectId,
  sessionId: String,          // UUID, tanpa PII
  createdAt: Date,
  updatedAt: Date,
  expiresAt: Date,            // TTL index, 24 jam default
  riskLevel: { type: String, enum: ['rendah', 'sedang', 'tinggi', 'krisis'], default: null },
  kbgoTypes: [String],
  currentDepth: Number,        // 1 sampai 4
  messages: [
    {
      role: { type: String, enum: ['user', 'assistant'] },
      content: String,
      timestamp: Date,
      depth: Number,
      options: [String]
    }
  ],
  handoffRequested: Boolean,
  handoffConsent: Boolean,
  caseId: ObjectId
}
```

### 3.2 Collection: `cases`

```javascript
{
  _id: ObjectId,
  ticketNumber: String,       // Format: KBGO-YYYYMMDD-XXXX
  createdAt: Date,
  status: { type: String, enum: ['open', 'in_progress', 'closed'], default: 'open' },
  riskLevel: String,
  kbgoTypes: [String],
  summary: String,
  conversationRef: String,    // sessionId
  notes: String,
  assignedTo: ObjectId        // Ref ke AdminUser
}
```

### 3.3 Collection: `knowledge_base` (model `KnowledgeEntry`)

```javascript
{
  _id: ObjectId,
  category: {
    type: String,
    enum: ['kbgo_type', 'action_guide', 'platform_report', 'legal_info',
           'emotional_support', 'evidence_guide', 'referral']
  },
  title: String,
  content: String,
  tags: [String],
  riskLevels: [String],
  updatedAt: Date,
  isActive: Boolean
}
```

Dikelola dari panel admin: tambah manual satu per satu, atau unggah massal lewat file JSON berisi array objek dengan bentuk yang sama.

### 3.4 Collection: `admin_users` (model `AdminUser`)

```javascript
{
  _id: ObjectId,
  name: String,
  email: String,               // unik, huruf kecil
  passwordHash: String,
  role: { type: String, enum: ['admin', 'pendamping'], default: 'pendamping' },
  isVerified: Boolean,          // true setelah OTP pendaftaran diverifikasi
  isActive: Boolean,
  createdAt: Date,
  lastLogin: Date
}
```

### 3.5 Collection: `otps` (model `Otp`)

```javascript
{
  _id: ObjectId,
  email: String,
  codeHash: String,             // kode 6 digit di-hash dengan bcrypt
  purpose: { type: String, enum: ['register', 'login'] },
  attempts: Number,             // maksimal 5 percobaan
  consumed: Boolean,
  createdAt: Date,
  expiresAt: Date               // TTL index, default 5 menit
}
```

### 3.6 Collection: `ai_configs` (model `AiConfig`)

```javascript
{
  _id: ObjectId,
  key: 'default',                // singleton
  model: String,                 // nama model Claude aktif
  temperature: Number,           // 0 sampai 1
  maxTokens: Number,             // 128 sampai 4096
  extraInstructions: String,     // disisipkan ke system prompt
  updatedAt: Date,
  updatedBy: ObjectId            // Ref ke AdminUser
}
```

### 3.7 Indexes

```javascript
db.conversations.createIndex({ sessionId: 1 }, { unique: true })
db.conversations.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
db.conversations.createIndex({ riskLevel: 1, createdAt: -1 })

db.cases.createIndex({ ticketNumber: 1 }, { unique: true })
db.cases.createIndex({ status: 1, riskLevel: 1, createdAt: -1 })

db.knowledgeentries.createIndex({ category: 1, isActive: 1 })
db.knowledgeentries.createIndex({ tags: 1 })

db.otps.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })

db.adminusers.createIndex({ email: 1 }, { unique: true })
```

---

## 4. Autentikasi (OTP + JWT)

Setiap login dan pendaftaran akun wajib dua langkah: kata sandi (atau data pendaftaran) lalu kode OTP 6 digit yang dikirim ke email lewat SMTP.

### 4.1 Alur Pendaftaran

1. `POST /api/auth/register` dengan `name`, `email`, `password`. Akun dibuat dengan `isVerified: false`, kode OTP dikirim ke email.
2. `POST /api/auth/register/verify` dengan `email`, `code`. Jika valid, akun ditandai terverifikasi dan langsung diberi access token serta refresh token.

### 4.2 Alur Login

1. `POST /api/auth/login` dengan `email`, `password`. Jika kredensial benar dan akun aktif serta terverifikasi, kode OTP dikirim ke email.
2. `POST /api/auth/login/verify` dengan `email`, `code`. Jika valid, diberi access token dan refresh token.

### 4.3 Token

- **Access token:** JWT umur pendek (`JWT_EXPIRES_IN`, default 15 menit), dikirim di body response dan disimpan di memori frontend (Zustand), dilampirkan sebagai header `Authorization: Bearer` pada setiap request admin.
- **Refresh token:** JWT umur panjang (`JWT_REFRESH_EXPIRES_IN`, default 7 hari), disimpan sebagai cookie httpOnly, secure, sameSite strict, scoped ke path `/api/auth`.
- `POST /api/auth/refresh` menerbitkan access token baru dari refresh token cookie. Frontend memanggil ini otomatis saat access token kedaluwarsa atau saat memuat ulang halaman admin.
- `POST /api/auth/logout` menghapus cookie refresh token.

### 4.4 Peran (Role)

- `admin`: akses penuh ke panel admin, dapat mengelola pengguna, konfigurasi AI, dan basis pengetahuan.
- `pendamping`: akun hasil pendaftaran mandiri, dapat ditingkatkan menjadi admin oleh admin lain lewat panel Users.

---

## 5. API Specification

### 5.1 Auth

| Method | Path | Deskripsi |
|---|---|---|
| POST | `/api/auth/register` | Mulai pendaftaran, kirim OTP |
| POST | `/api/auth/register/verify` | Verifikasi OTP pendaftaran, terbitkan token |
| POST | `/api/auth/login` | Validasi kredensial, kirim OTP |
| POST | `/api/auth/login/verify` | Verifikasi OTP login, terbitkan token |
| POST | `/api/auth/refresh` | Perbarui access token dari refresh token cookie |
| POST | `/api/auth/logout` | Hapus refresh token cookie |
| GET | `/api/auth/me` | Info pengguna dari access token (butuh auth) |

### 5.2 Chat (publik, tanpa auth)

**POST `/api/chat/session`**
Response: `{ "sessionId": "uuid-v4", "expiresAt": "..." }`

**POST `/api/chat`**
Request: `{ "message": "...", "sessionId": "uuid-v4", "depth": 1 }`
Response (SSE):
```
data: {"type":"token","content":"..."}
data: {"type":"meta","riskLevel":"tinggi","kbgoTypes":["sextortion"],"suggestedDepth":2,"options":["...","..."]}
data: {"type":"done"}
```

**DELETE `/api/chat/session/:sessionId`**
Hapus sesi dan riwayat percakapan. Response: `204 No Content`

### 5.3 Handoff (publik, dengan consent eksplisit)

**POST `/api/cases`**
Request: `{ "sessionId": "uuid-v4", "consent": true, "summary": "..." }`
Response: `{ "ticketNumber": "KBGO-20260912-0042", "status": "open", "message": "..." }`

### 5.4 Admin (butuh access token, role admin)

| Method | Path | Deskripsi |
|---|---|---|
| GET | `/api/admin/cases` | Daftar kasus, filter status/riskLevel, paginasi |
| PATCH | `/api/admin/cases/:id/status` | Ubah status kasus |
| GET | `/api/admin/users` | Daftar pengguna admin/pendamping |
| POST | `/api/admin/users` | Buat pengguna baru (langsung terverifikasi) |
| PATCH | `/api/admin/users/:id` | Ubah nama, peran, status aktif, atau kata sandi |
| DELETE | `/api/admin/users/:id` | Hapus pengguna (tidak bisa hapus akun sendiri) |
| GET | `/api/admin/ai-config` | Ambil konfigurasi model AI aktif |
| PUT | `/api/admin/ai-config` | Ubah model, temperature, maxTokens, instruksi tambahan |
| GET | `/api/admin/knowledge` | Daftar entri basis pengetahuan |
| POST | `/api/admin/knowledge` | Tambah entri manual |
| PATCH | `/api/admin/knowledge/:id` | Ubah entri |
| DELETE | `/api/admin/knowledge/:id` | Hapus entri |
| POST | `/api/admin/knowledge/upload` | Unggah file JSON berisi array entri (multipart, field `file`) |

---

## 6. System Prompt & Streaming

### 6.1 Prinsip Prompt (`server/prompts/system.prompt.js`)

- Peran pendamping awal, bukan konselor/psikolog/pendamping hukum.
- Mengenali jenis KBGO: pelecehan_online, sextortion, NCII, doxing, cyberstalking, impersonasi, peretasan_akun, lainnya.
- Klasifikasi risiko: rendah, sedang, tinggi, krisis.
- Larangan mutlak: victim blaming, diagnosis psikologis, meminta data sensitif, menjanjikan hasil pasti, menghubungi pihak lain tanpa consent.
- Format penulisan wajib: tanpa emoji atau ikon, tanpa tanda hubung panjang (em dash), gunakan koma atau titik sebagai gantinya.
- Setiap respons diakhiri blok metadata tersembunyi setelah marker `---META---` berisi JSON `riskLevel`, `kbgoTypes`, `suggestedDepth`, `options`.
- Instruksi tambahan dari panel admin (`AiConfig.extraInstructions`) disisipkan ke system prompt sebelum dikirim ke model.

### 6.2 Streaming dan Pemisahan Metadata

Claude mengirim token beberapa karakter setiap potongan, sehingga marker `---META---` hampir selalu terpecah lintas potongan. `chat.service.js` menahan buffer ekor sepanjang marker dikurangi satu karakter sebelum mengirim setiap potongan ke klien, memastikan marker dan JSON metadata tidak pernah bocor ke teks yang tampil ke pengguna. Setelah metadata terdeteksi, sisa stream tidak lagi diteruskan sebagai teks, hanya dipakai untuk mem-parsing JSON.

Setiap token yang dikirim ke klien juga disaring lewat `stripEmojiAndDashes` sebagai jaring pengaman kedua di luar instruksi prompt.

### 6.3 Konfigurasi Model

Model, effort, dan maxTokens dibaca dari koleksi `ai_configs` (singleton, dibuat otomatis dengan nilai default saat pertama diakses) dan bisa diubah admin tanpa mengubah kode maupun deploy ulang. Jika model yang tersimpan bukan model Claude (misalnya sisa konfigurasi Groq), dipakai `claude-sonnet-5-5`. Temperature tidak dipakai lagi karena Claude Sonnet 5.5 menolak nilai temperature non-default.

---

## 7. Frontend Architecture

### 7.1 Routing

```
/                    ChatWindow (publik)
/admin/login         Login admin, dua langkah: kredensial lalu OTP
/admin/register      Pendaftaran akun pendamping, dua langkah: form lalu OTP
/admin               Dashboard admin (ProtectedRoute, butuh role admin)
```

### 7.2 State Management (Zustand)

- `chatStore.js`: sessionId, messages, currentDepth, riskLevel, kbgoTypes, isStreaming, quickOptions, streamingContent.
- `authStore.js`: accessToken, user, bootstrap (memanggil `/api/auth/refresh` saat aplikasi dimuat untuk memulihkan sesi dari cookie), logout.

### 7.3 Admin API Client

`services/adminApi.js` melampirkan `Authorization: Bearer <accessToken>` pada setiap request. Jika server membalas 401, klien otomatis memanggil `/api/auth/refresh` sekali lalu mengulang request asli sebelum menyerah.

### 7.4 Desain

- Font: Poppins (Google Fonts), diterapkan global.
- Warna dasar: cloud white (`#f7f8fc`), aksen ungu (`#5e2a86`, `#b06fe0`) diambil dari logo Berani Bicara, didefinisikan sebagai token CSS di `styles/global.css` dan `styles/theme.js`. Font: Fredoka untuk judul, Nunito untuk teks. Nama situs dan nama AI ada di `client/src/config/brand.js`.
- Tanpa emoji atau ikon grafis, tanpa tanda hubung panjang, di seluruh salinan UI.
- Tombol Keluar Cepat pada header menghapus local storage dan mengalihkan ke halaman pencarian netral.

---

## 8. Security

- **Rate limiting:** `express-rate-limit` pada endpoint chat dan auth, `app.set('trust proxy', 1)` diaktifkan agar IP asli terbaca benar di belakang Caddy.
- **Validasi input:** `express-validator` pada seluruh body dan parameter request.
- **CORS:** origin dibatasi ke `CLIENT_ORIGIN`, `credentials: true` untuk mendukung cookie refresh token.
- **Helmet:** Content-Security-Policy dasar, mengizinkan Google Fonts.
- **Kata sandi:** di-hash dengan bcrypt (cost factor 12).
- **OTP:** kode di-hash dengan bcrypt sebelum disimpan, kedaluwarsa 5 menit, maksimal 5 percobaan verifikasi, TTL index MongoDB menghapus dokumen kedaluwarsa otomatis.
- **Refresh token:** cookie httpOnly, secure di production, sameSite strict, scoped ke `/api/auth`.
- **Data minimal:** percakapan disimpan tanpa PII eksplisit, sesi punya TTL 24 jam, dapat dihapus kapan saja oleh pengguna.

---

## 9. Environment Variables

```bash
PORT=5008
NODE_ENV=production
CLIENT_ORIGIN=https://beranibicara.ailabs.or.id

MONGODB_URI=mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/kbgo_chatbot
MONGODB_DB_NAME=kbgo_chatbot

ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxxxxxxxxx
ANTHROPIC_MODEL=claude-sonnet-5-5

SESSION_SECRET=...
SESSION_TTL=86400

ADMIN_SECRET_KEY=...

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=...
SMTP_PASS=...
SMTP_FROM_NAME=Berani Bicara

JWT_SECRET=...
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=...
JWT_REFRESH_EXPIRES_IN=7d

OTP_TTL_SECONDS=300

ADMIN_EMAIL=...
ADMIN_PASSWORD=...
ADMIN_NAME=...
```

---

## 10. Deployment

### 10.1 Infrastruktur

- **Server:** Biznet Gio Cloud, Ubuntu 22.04, diakses via SSH dengan key pair.
- **Domain:** `beranibicara.ailabs.or.id`, DNS A record mengarah ke IP server.
- **Proses manager:** PM2, dijalankan sebagai user non-root (`ailolabs`), nama proses `beranibicara`, port internal `5008`.
- **Reverse proxy dan SSL:** Caddy (berjalan dalam kontainer Docker bersama untuk semua domain di server ini), menerbitkan dan memperbarui sertifikat Let's Encrypt secara otomatis, meneruskan trafik dari `beranibicara.ailabs.or.id` ke `172.19.0.1:5008` (alamat gateway Docker menuju proses host).
- **Database:** MongoDB Atlas, cluster terpisah dari server aplikasi.

### 10.2 Langkah Deploy

```bash
# Di server, sekali di awal
git clone https://github.com/opetganteng23/Selaras.git /home/ailolabs/apps/beranibicara
cd /home/ailolabs/apps/beranibicara
npm install
cd server && npm install && cd ..
cd client && npm install && npm run build && cd ..

# Salin .env produksi (tidak lewat git)
# lalu jalankan skrip inisialisasi
node scripts/seed-knowledge.js
node scripts/create-admin.js

# Jalankan dengan PM2
pm2 start server/index.js --name beranibicara --time
pm2 save
```

### 10.3 Redeploy

```bash
cd /home/ailolabs/apps/beranibicara
git pull origin main
cd client && npm run build && cd ..
pm2 restart beranibicara
```

### 10.4 Menambahkan Domain ke Caddy

Entry ditambahkan ke `/home/ailolabs/ailabs-deploy/Caddyfile` mengikuti pola domain lain di server yang sama:

```
beranibicara.ailabs.or.id {
    reverse_proxy 172.19.0.1:5008
}
```

Lalu diterapkan tanpa downtime domain lain:

```bash
docker exec ailabs-deploy-caddy-1 caddy validate --config /etc/caddy/Caddyfile
docker exec ailabs-deploy-caddy-1 caddy reload --config /etc/caddy/Caddyfile
```

Caddy otomatis mengurus permintaan sertifikat Let's Encrypt untuk domain baru saat reload, tidak perlu langkah certbot manual.

---

## 11. Dependencies

### Backend (`server/package.json`)

```json
{
  "dependencies": {
    "express": "^4.18.2",
    "@anthropic-ai/sdk": "^1.20.0",
    "mongoose": "^8.0.0",
    "express-session": "^1.17.3",
    "connect-mongo": "^5.1.0",
    "express-rate-limit": "^7.1.5",
    "express-validator": "^7.0.1",
    "helmet": "^7.1.0",
    "cors": "^2.8.5",
    "dotenv": "^16.3.1",
    "uuid": "^9.0.0",
    "bcrypt": "^5.1.1",
    "jsonwebtoken": "^9.0.3",
    "nodemailer": "^10.0.8",
    "multer": "^2.3.0",
    "cookie-parser": "^1.4.7"
  }
}
```

### Frontend (`client/package.json`)

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^7.18.3",
    "zustand": "^4.4.7"
  },
  "devDependencies": {
    "vite": "^5.0.0",
    "@vitejs/plugin-react": "^4.2.0"
  }
}
```

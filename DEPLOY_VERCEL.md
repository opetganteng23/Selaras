# Deploy cadangan di Vercel

Konfigurasi ini membuat Selaras bisa jalan di Vercel tanpa mengubah deploy utama
(server Biznet Gio tetap pakai `server/index.js` + pm2 seperti biasa).

- `client/` dibangun sebagai situs statis (`client/dist`).
- `api/index.js` menjalankan Express app yang sama sebagai serverless function.
  Semua `/api/*` diarahkan ke sana, rute lain diarahkan ke `index.html` (SPA).
- Koneksi MongoDB di-cache agar dipakai ulang antar request.

## 1. Database (MongoDB Atlas, gratis)

Vercel tidak bisa memakai MongoDB yang ada di server Biznet (ikut down, dan tidak
terbuka ke internet). Buat cluster gratis:

1. Daftar di https://www.mongodb.com/cloud/atlas lalu buat cluster **M0 (Free)**,
   region terdekat (mis. Singapore / Jakarta bila tersedia).
2. **Database Access**: buat user + password.
3. **Network Access**: tambahkan `0.0.0.0/0` (Vercel tidak punya IP tetap).
4. **Connect > Drivers**: salin connection string, isi password, dan tambahkan nama
   database, contoh `mongodb+srv://user:pass@cluster0.xxxx.mongodb.net/kbgo_chatbot?retryWrites=true&w=majority`.
5. Isi data awal dari komputer lokal (pakai `.env` yang `MONGODB_URI`-nya diarahkan ke Atlas):
   - `npm run create-admin` (pakai `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`)
   - `npm run seed` untuk knowledge base
   - Jika punya backup data lama: `mongorestore --uri "<URI Atlas>" <folder-dump>`

## 2. Import ke Vercel

1. https://vercel.com/new > Import repo `opetganteng23/Selaras`.
2. Framework Preset: **Other**. Root Directory: biarkan kosong (root repo).
   Build/Install/Output sudah diatur oleh `vercel.json`, tidak perlu diubah.
3. Isi **Environment Variables** (Production) sebelum klik Deploy:

| Nama | Isi |
| --- | --- |
| `NODE_ENV` | `production` |
| `MONGODB_URI` | connection string Atlas |
| `ANTHROPIC_API_KEY` | API key Claude (atau isi nanti dari panel admin) |
| `ANTHROPIC_MODEL` | `claude-sonnet-5-5` |
| `SESSION_SECRET` | string acak panjang, **sama dengan server utama** bila memakai data hasil restore (dipakai untuk mendekripsi API key yang disimpan dari panel) |
| `ENCRYPTION_KEY` | isi hanya jika server utama memakainya |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | string acak panjang |
| `JWT_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN` | opsional, samakan dengan server utama |
| `CLIENT_ORIGIN` | domain Vercel, mis. `https://selaras.vercel.app` (boleh beberapa, pisahkan koma) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM_NAME` | jika fitur email/OTP dipakai |
| `OTP_TTL_SECONDS`, `SESSION_TTL` | opsional |

Buat string acak: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

Jangan pernah menaruh kunci di repo atau di chat.

## 3. Domain cadangan

- Paling cepat: pakai domain `*.vercel.app` yang langsung diberikan.
- Subdomain sendiri: Vercel > Project > Settings > Domains > tambah, mis.
  `cadangan.beranibicara.ailabs.or.id`, lalu di DNS `ailabs.or.id` buat
  `CNAME cadangan -> cname.vercel-dns.com`.
- Untuk memindah domain utama sementara: ubah record domain utama ke Vercel
  (CNAME ke `cname.vercel-dns.com`, atau A record `76.76.21.21` untuk apex),
  pakai TTL rendah (300) agar mudah dikembalikan ke Biznet saat pulih.
  Tambahkan domain itu juga ke `CLIENT_ORIGIN`.

## Catatan

- Durasi function maksimal 60 detik (`maxDuration` di `vercel.json`), cukup untuk
  jawaban chat yang di-stream.
- Rate limit chat/login dihitung per instance serverless, jadi lebih longgar
  dibanding server utama.
- Percakapan tetap kedaluwarsa 24 jam lewat TTL index MongoDB, sama seperti biasa.

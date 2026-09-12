# Product Requirements Document (PRD)
## Chatbot Pendamping KBGO — Kekerasan Berbasis Gender Online

**Versi:** 1.0.0  
**Tanggal:** 12 September 2026  
**Status:** Draft  

---

## 1. Latar Belakang & Visi Produk

### 1.1 Latar Belakang

Kekerasan Berbasis Gender Online (KBGO) mencakup berbagai bentuk kejahatan digital seperti pelecehan online, sextortion, Non-Consensual Intimate Images (NCII), doxing, cyberstalking, impersonasi, dan peretasan akun. Korban seringkali membutuhkan pendampingan awal yang cepat, empatik, dan non-judgemental — namun akses ke pendamping manusia tidak selalu tersedia 24/7.

### 1.2 Visi Produk

Membangun chatbot berbasis pengetahuan yang berperan sebagai **pendamping awal** bagi korban KBGO — bukan sekadar FAQ, tetapi juga bukan pengganti konselor, psikolog, pendamping hukum, atau petugas layanan. Chatbot hadir untuk menjawab: *apa yang sedang terjadi, seberapa mendesak situasinya, apa yang aman dilakukan sekarang, apa yang harus dihindari, dan bantuan mana yang sesuai.*

### 1.3 Batasan Produk

Chatbot **tidak** akan:
- Menentukan siapa yang bersalah
- Memberikan diagnosis psikologis
- Memastikan pasal hukum yang digunakan
- Memprediksi hasil hukum sebuah kasus

---

## 2. Target Pengguna

| Segmen | Deskripsi |
|--------|-----------|
| **Korban Langsung** | Individu yang sedang atau baru saja mengalami KBGO dan membutuhkan panduan awal |
| **Keluarga/Teman Korban** | Orang-orang terdekat yang ingin membantu korban |
| **Pendamping Komunitas** | Relawan atau tenaga pendamping non-profesional |

**Karakteristik Pengguna Utama:**
- Sedang dalam kondisi panik atau tertekan
- Membutuhkan respons cepat dan sederhana, bukan penjelasan akademik
- Mungkin menggunakan perangkat yang tidak sepenuhnya aman
- Membutuhkan rasa percaya dan kerahasiaan tinggi

---

## 3. Fitur & Fungsionalitas

### 3.1 Enam Fungsi Inti Chatbot

#### F1 — Identifikasi Awal
Chatbot membantu pengguna memahami apakah pengalaman yang diceritakan termasuk dalam kategori:
- Pelecehan online
- Sextortion / pemerasan seksual
- NCII (Non-Consensual Intimate Images)
- Doxing
- Cyberstalking
- Impersonasi akun
- Peretasan akun
- Bentuk KBGO lainnya

#### F2 — Edukasi Kontekstual
Chatbot menjelaskan:
- Mengapa tindakan tersebut berbahaya
- Faktor risiko yang ada
- Kemungkinan dampak jangka pendek dan panjang
- Hak-hak korban

#### F3 — Triase Risiko
Chatbot mengelompokkan situasi ke dalam empat level:
- 🟢 **Rendah** — Tidak ada ancaman langsung, situasi terkendali
- 🟡 **Sedang** — Ada potensi eskalasi, perlu tindakan preventif
- 🔴 **Tinggi** — Ancaman aktif, perlu tindakan segera
- 🆘 **Krisis** — Bahaya langsung, perlu intervensi segera

#### F4 — Panduan Tindakan
Chatbot memberikan langkah-langkah konkret:
- Cara menyimpan bukti digital
- Cara mengamankan akun
- Cara mengurangi paparan online
- Cara melaporkan konten ke platform
- Kapan dan bagaimana mencari tempat aman

#### F5 — Dukungan Emosional Awal
- Respons empatik dan non-victim-blaming
- Validasi perasaan korban
- Membantu pengguna memilih satu langkah yang dapat dilakukan segera

#### F6 — Rujukan & Handoff
- Dengan persetujuan eksplisit pengguna, chatbot membuat ringkasan kasus minimal
- Ringkasan diteruskan ke pendamping manusia dalam bentuk tiket

---

### 3.2 Sistem Kedalaman Respons (4 Level)

#### Kedalaman 1 — Jawaban Cepat (50–100 kata)
- Digunakan pada respons pertama
- Validasi singkat + identifikasi awal
- 1–3 langkah prioritas
- Pilihan untuk melanjutkan ke level berikutnya

#### Kedalaman 2 — Panduan Praktis (150–300 kata)
- Apa yang harus dilakukan sekarang
- Apa yang jangan dilakukan
- Cara menyimpan bukti
- Cara mengamankan akun
- Pilihan pelaporan
- Kapan harus meminta bantuan manusia

#### Kedalaman 3 — Pendampingan Berbasis Situasi
Chatbot mengajukan pertanyaan terfokus:
- Apakah ancaman masih berlangsung?
- Apakah pelaku mengetahui lokasi pengguna?
- Apakah pelaku memiliki akses ke akun atau perangkat?
- Apakah konten sudah disebarkan?
- Apakah pengguna merasa aman saat ini?
- Bantuan apa yang paling dibutuhkan?

#### Kedalaman 4 — Informasi Khusus (On-demand)
Tersedia hanya jika pengguna meminta:
- Penjelasan jenis-jenis KBGO
- Panduan dokumentasi bukti
- Alur pelaporan per platform
- Informasi umum pilihan hukum
- Persiapan sebelum bertemu pendamping
- Hak privasi dan penggunaan data
- Dukungan bagi teman atau keluarga korban

---

### 3.3 Batasan yang Tidak Boleh Dilanggar

Chatbot **dilarang keras**:
- Menyalahkan korban (victim blaming)
- Menentukan pelaku bersalah secara pasti
- Memberikan diagnosis psikologis
- Menjanjikan konten pasti dihapus
- Menjanjikan laporan pasti diproses
- Memaksa korban untuk melapor
- Meminta foto, video intim, atau konten sensitif
- Meminta kata sandi, OTP, NIK, atau alamat lengkap
- Menyarankan korban menemui atau membalas pelaku
- Menghubungi pihak lain tanpa persetujuan pengguna
- Memberikan nomor layanan yang belum diverifikasi

---

## 4. Alur Pengguna (User Flow)

```
Pengguna Membuka Aplikasi
         │
         ▼
Layar Selamat Datang + Disclaimer Privasi
         │
         ▼
Pengguna Menceritakan Situasi
         │
         ▼
Chatbot → Kedalaman 1 (Validasi + Identifikasi + Triase Awal)
         │
    ┌────┴────┐
    ▼         ▼
Pengguna   Pengguna
Lanjut     Keluar / Tombol Keluar Cepat
    │
    ▼
Kedalaman 2 (Panduan Praktis)
    │
    ├─ Simpan Bukti
    ├─ Amankan Akun
    ├─ Laporkan Konten
    ├─ Hubungi Pendamping ──► Ringkasan Kasus + Consent ──► Tiket
    └─ Keluar Cepat
```

---

## 5. Keamanan & Privasi

### 5.1 Prinsip Privasi
- **Data minimal** — hanya kumpulkan yang benar-benar dibutuhkan
- **Tidak ada PII sensitif** — chatbot tidak meminta NIK, alamat, atau kata sandi
- **Persetujuan eksplisit** — setiap handoff ke pendamping manusia membutuhkan consent
- **Tombol keluar cepat** — pengguna dapat menutup sesi dan menghapus riwayat kapan saja

### 5.2 Keamanan Sesi
- Sesi tidak disimpan secara permanen tanpa consent
- Riwayat percakapan dapat dihapus oleh pengguna
- Tidak ada pelacakan lintas sesi tanpa izin

---

## 6. Metrik Keberhasilan

| Metrik | Target |
|--------|--------|
| Waktu respons pertama chatbot | < 2 detik |
| Completion rate alur Kedalaman 1 | > 80% |
| Tingkat kepuasan pengguna | > 4.0/5.0 |
| Akurasi identifikasi jenis KBGO | > 85% |
| Tingkat eskalasi ke pendamping manusia | Dapat dimonitor |
| Uptime sistem | > 99.5% |

---

## 7. Roadmap

### Phase 1 — MVP (Bulan 1–2)
- Kedalaman 1 & 2
- Identifikasi 5 jenis KBGO utama
- Triase risiko dasar
- Tombol keluar cepat

### Phase 2 — Enhanced (Bulan 3–4)
- Kedalaman 3 & 4
- Sistem handoff ke pendamping manusia
- Knowledge base yang dapat diperbarui
- Dashboard admin

### Phase 3 — Scale (Bulan 5–6)
- Integrasi multi-lembaga
- Analitik anonim untuk laporan dampak
- Multi-bahasa (Indonesia + daerah)
- API untuk integrasi pihak ketiga

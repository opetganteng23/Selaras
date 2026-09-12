require('dotenv').config();
// Must resolve mongoose from server/node_modules so this shares the same
// singleton connection as the KnowledgeEntry model, otherwise the model
// stays on a disconnected instance and every query hangs until it times out.
const mongoose = require('../server/node_modules/mongoose');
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
      title: 'NCII, Non Consensual Intimate Images',
      content: 'Penyebaran foto atau video intim seseorang tanpa persetujuannya. Disebut juga revenge porn.',
      tags: ['NCII', 'revenge porn', 'konten intim'],
      riskLevels: ['sedang', 'tinggi', 'krisis'],
      isActive: true,
    },
    {
      category: 'kbgo_type',
      title: 'Doxing',
      content: 'Penyebaran data pribadi seseorang, seperti alamat, nomor telepon, atau tempat kerja, tanpa izin dengan tujuan mengintimidasi atau membahayakan.',
      tags: ['doxing', 'data pribadi'],
      riskLevels: ['sedang', 'tinggi'],
      isActive: true,
    },
    {
      category: 'kbgo_type',
      title: 'Cyberstalking',
      content: 'Pemantauan atau pengintaian seseorang secara terus menerus melalui media digital, seringkali disertai ancaman atau intimidasi.',
      tags: ['cyberstalking', 'pengintaian'],
      riskLevels: ['sedang', 'tinggi', 'krisis'],
      isActive: true,
    },
    {
      category: 'action_guide',
      title: 'Cara Menyimpan Bukti Digital',
      content: 'Ambil tangkapan layar seluruh percakapan, termasuk profil pelaku, tanggal, waktu, dan konten ancaman. Simpan di lokasi aman yang tidak dapat diakses pelaku. Catat URL, nama akun, dan nomor telepon jika ada.',
      tags: ['bukti', 'tangkapan layar', 'dokumentasi'],
      riskLevels: ['sedang', 'tinggi', 'krisis'],
      isActive: true,
    },
    {
      category: 'action_guide',
      title: 'Cara Mengamankan Akun',
      content: 'Ganti kata sandi akun utama, email dan media sosial, dari perangkat yang aman. Aktifkan autentikasi dua faktor. Cabut akses aplikasi pihak ketiga yang mencurigakan. Periksa sesi aktif dan akhiri sesi yang tidak dikenal.',
      tags: ['keamanan akun', 'kata sandi', 'autentikasi dua faktor'],
      riskLevels: ['rendah', 'sedang', 'tinggi'],
      isActive: true,
    },
  ];

  await KnowledgeEntry.deleteMany({});
  await KnowledgeEntry.insertMany(entries);
  console.log('Knowledge base seeded');
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});

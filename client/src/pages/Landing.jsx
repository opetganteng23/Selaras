import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import logo from '../assets/logo.png';
import { quickExit } from '../utils/quickExit';

function scrollToSection(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
}

export default function Landing() {
  const navigate = useNavigate();
  const [heroImage, setHeroImage] = useState('');

  useEffect(() => {
    fetch('/api/site-config')
      .then((res) => res.json())
      .then((data) => setHeroImage(data.heroImage || ''))
      .catch(() => {});
  }, []);

  return (
    <div className="bb-page">
      <div className="nav">
        <button className="brand" onClick={() => navigate('/')}>
          <img src={logo} alt="Berani Bicara" />
        </button>
        <div className="nav-links">
          <a onClick={() => scrollToSection('s-features')}>Cara kerja</a>
          <a onClick={() => scrollToSection('s-guide')}>Panduan</a>
          <a onClick={() => navigate('/admin/login')}>Masuk pendamping</a>
        </div>
        <button className="nav-cta" onClick={() => navigate('/chat')}>Mulai bicara</button>
      </div>

      <div className="hero">
        <div>
          <div className="hero-eyebrow"><span className="dot"></span> Ruang aman, tanpa perlu masuk akun</div>
          <h1>Kamu tidak sendirian menghadapi ini.</h1>
          <p className="lead">
            Berani Bicara adalah pendamping awal untuk siapa pun yang mengalami kekerasan berbasis
            gender online. Cerita kamu didengar, langkahmu dijelaskan, tanpa menghakimi dan tanpa
            perlu identitas.
          </p>
          <div className="hero-actions">
            <button className="btn-primary" onClick={() => navigate('/chat')}>Mulai bicara sekarang</button>
            <button className="btn-ghost" onClick={() => scrollToSection('s-guide')}>Lihat cara kerjanya</button>
          </div>
          <div className="hero-trust">
            <div className="item">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 2l7 3v6c0 5-3.4 8.7-7 11-3.6-2.3-7-6-7-11V5l7-3z" stroke="#1aa7c4" strokeWidth="1.8" /></svg>
              Percakapan tidak menyimpan identitasmu
            </div>
            <div className="item">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M4 6h16M4 12h16M4 18h10" stroke="#1aa7c4" strokeWidth="1.8" strokeLinecap="round" /></svg>
              Bisa keluar cepat kapan saja
            </div>
            <div className="item">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="#1aa7c4" strokeWidth="1.8" /><path d="M12 7v5l3 3" stroke="#1aa7c4" strokeWidth="1.8" strokeLinecap="round" /></svg>
              Tersedia siang dan malam
            </div>
          </div>
        </div>

        <div className="hero-visual">
          {heroImage ? (
            <img src={heroImage} alt="Berani Bicara" className="hero-image" />
          ) : (
            <>
              <div className="float-badge"><span className="d"></span> Tingkat risiko: rendah</div>
              <div className="bubble-card">
                <div className="bc-head">
                  <div className="bc-avatar">
                    <svg viewBox="0 0 24 24" fill="none"><path d="M4 5h16v10H8l-4 4V5z" fill="#fff" /></svg>
                  </div>
                  <div>
                    <div className="bc-name">Berani Bicara</div>
                    <div className="bc-sub">Pendamping awal</div>
                  </div>
                </div>
                <div className="msg bot">Halo, terima kasih sudah berani cerita. Boleh aku tahu, ini soal apa yang sedang kamu alami?</div>
                <div className="msg user">Foto saya disebar tanpa izin di grup chat.</div>
                <div className="msg bot">Aku dengar kamu, dan ini bukan salahmu. Mau aku bantu jelaskan langkah amanmu dulu, atau kamu ingin cerita lebih dulu?</div>
                <div className="chip-row">
                  <div className="chip">Jelaskan langkah aman</div>
                  <div className="chip">Aku ingin cerita dulu</div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="section" id="s-features">
        <div className="section-head">
          <div className="section-tag">Kenapa Berani Bicara</div>
          <h2>Didampingi dengan cara yang tepat, sejak pesan pertama</h2>
          <p className="sub">
            Dibangun khusus untuk menemani korban kekerasan berbasis gender online, dari pelecehan
            online hingga penyebaran konten tanpa persetujuan.
          </p>
        </div>
        <div className="grid-3">
          <div className="feat-card">
            <div className="feat-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M12 21s-7-4.35-9.5-9C.5 7.8 3 4 6.5 4c2 0 3.4 1.1 4 2.2C11.1 5.1 12.5 4 14.5 4 18 4 20.5 7.8 21.5 12 19 16.65 12 21 12 21z" stroke="#0d7c93" strokeWidth="1.6" /></svg></div>
            <h3>Tanpa menghakimi</h3>
            <p>Setiap cerita didengar apa adanya. Tidak ada pertanyaan yang menyalahkan, tidak ada asumsi tentang kesalahanmu.</p>
          </div>
          <div className="feat-card">
            <div className="feat-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M12 3l8 4v5c0 5-3.4 8.5-8 9-4.6-.5-8-4-8-9V7l8-4z" stroke="#0d7c93" strokeWidth="1.6" /></svg></div>
            <h3>Identitas terlindungi</h3>
            <p>Kamu bisa cerita tanpa nama, tanpa akun. Data sensitif tidak pernah diminta dalam percakapan.</p>
          </div>
          <div className="feat-card">
            <div className="feat-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M9 12l2 2 4-4M21 12c0 5-3.4 8.7-9 9-5.6-.3-9-4-9-9s3.4-8.7 9-9c5.6.3 9 4 9 9z" stroke="#0d7c93" strokeWidth="1.6" /></svg></div>
            <h3>Langkah yang jelas</h3>
            <p>Dari cara mengumpulkan bukti, melapor ke platform, hingga tersambung ke pendamping manusia bila kamu setuju.</p>
          </div>
        </div>
      </div>

      <div className="section" id="s-guide">
        <div className="section-head">
          <div className="section-tag">Cara kerja</div>
          <h2>Tiga langkah sederhana untuk mulai bicara</h2>
        </div>
        <div className="steps">
          <div className="step-row">
            <div className="step-num">1</div>
            <div>
              <h4>Ceritakan apa yang terjadi</h4>
              <p>Tulis dengan kata-katamu sendiri, sesantai atau seringkas apapun. Berani Bicara akan menyesuaikan pertanyaan dengan situasimu.</p>
            </div>
          </div>
          <div className="step-row">
            <div className="step-num">2</div>
            <div>
              <h4>Dapatkan penjelasan dan pilihan langkah</h4>
              <p>Kamu akan diberi pilihan langkah konkret sesuai jenis kekerasan dan tingkat risikonya, bukan jawaban umum yang sama untuk semua orang.</p>
            </div>
          </div>
          <div className="step-row">
            <div className="step-num">3</div>
            <div>
              <h4>Pilih untuk lanjut sendiri atau tersambung ke pendamping</h4>
              <p>Jika kamu butuh bantuan lebih lanjut, kamu bisa memilih untuk kasusmu diteruskan ke pendamping manusia, dengan persetujuanmu terlebih dahulu.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="cta-band">
        <h2>Kamu boleh mulai dari mana saja kamu merasa siap</h2>
        <p>Tidak perlu tahu harus mulai dari mana. Cukup ketik apa yang sedang kamu rasakan.</p>
        <button className="btn-primary" onClick={() => navigate('/chat')}>Mulai bicara sekarang</button>
      </div>

      <footer>
        <div className="brand"><img src={logo} style={{ height: 26 }} alt="Berani Bicara" /></div>
        <div className="foot-links">
          <a onClick={() => navigate('/admin/login')}>Masuk pendamping</a>
          <a onClick={() => navigate('/admin/register')}>Daftar pendamping</a>
        </div>
        <button className="exit-link" onClick={quickExit}>Keluar cepat</button>
      </footer>
    </div>
  );
}

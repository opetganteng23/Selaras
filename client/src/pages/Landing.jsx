import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import logo from '../assets/logo.png';
import logoMark from '../assets/logo-mark.png';
import { quickExit } from '../utils/quickExit';
import { SITE_NAME, AI_NAME } from '../config/brand';
import useReveal from '../hooks/useReveal';
import BgBlobs from '../components/UI/BgBlobs';
import A11yButton from '../components/UI/A11yButton';
import useA11yStore from '../store/a11yStore';

const ICON_STROKE = '#7a3fb8';

function scrollToSection(id, e) {
  e?.preventDefault();
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = useA11yStore.getState().reduceMotion;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  // Pindahkan fokus ke bagian tujuan agar pembaca layar ikut berpindah.
  el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}

export default function Landing() {
  const navigate = useNavigate();
  const [heroImage, setHeroImage] = useState('');
  const [scrolled, setScrolled] = useState(false);
  useReveal();

  useEffect(() => {
    fetch('/api/site-config')
      .then((res) => res.json())
      .then((data) => setHeroImage(data.heroImage || ''))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="bb-page">
      <a href="#main" className="skip-link" onClick={(e) => scrollToSection('main', e)}>Lewati ke isi utama</a>
      <BgBlobs />

      <nav className={`nav ${scrolled ? 'scrolled' : ''}`} aria-label="Navigasi utama">
        <button type="button" className="brand" onClick={() => navigate('/')} aria-label={`${SITE_NAME}, beranda`}>
          <img src={logoMark} alt="" />
          <span aria-hidden="true">{SITE_NAME}</span>
        </button>
        <div className="nav-links">
          <a href="#s-features" onClick={(e) => scrollToSection('s-features', e)}>Kenapa kami</a>
          <a href="#s-guide" onClick={(e) => scrollToSection('s-guide', e)}>Cara kerja</a>
          <Link to="/admin/login">Masuk pendamping</Link>
        </div>
        <div className="nav-actions">
          <A11yButton />
          <button type="button" className="nav-exit" onClick={quickExit} aria-label="Keluar cepat, pindah ke situs netral dan hapus jejak di perangkat">
            Keluar cepat
          </button>
          <button type="button" className="nav-cta" onClick={() => navigate('/chat')}>Mulai bicara</button>
        </div>
      </nav>

      <main id="main">
      <section className="hero" aria-label="Pengantar">
        <div>
          <div className="hero-eyebrow"><span className="dot"></span> Ruang aman, tanpa perlu masuk akun</div>
          <h1>Kamu tidak <span className="hl">sendirian</span> menghadapi ini.</h1>
          <p className="lead">
            {SITE_NAME} menemani siapa pun yang mengalami kekerasan berbasis gender online.
            Ceritakan pada {AI_NAME}, kamu akan didengar dan dibantu memahami langkah aman,
            tanpa dihakimi dan tanpa perlu identitas.
          </p>
          <div className="hero-actions">
            <button type="button" className="btn-primary" onClick={() => navigate('/chat')}>Mulai bicara dengan {AI_NAME}</button>
            <button type="button" className="btn-ghost" onClick={(e) => scrollToSection('s-guide', e)}>Lihat cara kerjanya</button>
          </div>
          <div className="hero-trust">
            <div className="item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2l7 3v6c0 5-3.4 8.7-7 11-3.6-2.3-7-6-7-11V5l7-3z" stroke={ICON_STROKE} strokeWidth="1.8" /></svg>
              Identitasmu tidak disimpan
            </div>
            <div className="item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 3H5a2 2 0 00-2 2v14a2 2 0 002 2h4M16 17l5-5-5-5M21 12H9" stroke={ICON_STROKE} strokeWidth="1.8" strokeLinecap="round" /></svg>
              Bisa keluar cepat kapan saja
            </div>
            <div className="item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke={ICON_STROKE} strokeWidth="1.8" /><path d="M12 7v5l3 3" stroke={ICON_STROKE} strokeWidth="1.8" strokeLinecap="round" /></svg>
              Tersedia siang dan malam
            </div>
          </div>
        </div>

        <div className="hero-visual">
          {heroImage ? (
            <img src={heroImage} alt={SITE_NAME} className="hero-image" />
          ) : (
            <div className="hero-stage">
              <div className="float-badge" aria-hidden="true"><span className="d"></span> Tingkat risiko: rendah</div>
              <img src={logo} alt={SITE_NAME} className="hero-logo" />
              <div className="bubble-card" aria-hidden="true">
                <div className="bc-head">
                  <div className="bc-avatar"><img src={logoMark} alt="" /></div>
                  <div>
                    <div className="bc-name">{AI_NAME}</div>
                    <div className="bc-sub">Pendamping awal, online</div>
                  </div>
                </div>
                <div className="msg bot">Halo, terima kasih sudah berani cerita. Ini soal apa yang sedang kamu alami?</div>
                <div className="msg user">Foto saya disebar tanpa izin di grup chat.</div>
                <div className="msg bot">Aku dengar kamu, dan ini bukan salahmu. Mau aku jelaskan langkah amanmu dulu?</div>
                <div className="chip-row">
                  <div className="chip">Jelaskan langkah aman</div>
                  <div className="chip">Aku ingin cerita dulu</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="section" id="s-features">
        <div className="section-head center reveal">
          <div className="section-tag">Kenapa {SITE_NAME}</div>
          <h2>Didampingi dengan cara yang tepat, <span className="hl-text">sejak pesan pertama</span></h2>
          <p className="sub">
            Dibuat khusus untuk menemani korban kekerasan berbasis gender online, dari pelecehan
            online hingga penyebaran konten tanpa persetujuan.
          </p>
        </div>

        <div className="bento">
          <article className="bento-card hero-card reveal d1">
            <div className="bento-glow" aria-hidden="true" />
            <div className="bento-badge">Prinsip utama</div>
            <h3>Tanpa menghakimi</h3>
            <p>Setiap cerita didengar apa adanya. Tidak ada pertanyaan yang menyalahkan, tidak ada asumsi tentang kesalahanmu.</p>
            <div className="bento-chat" aria-hidden="true">
              <div className="bc-line user">Aku malu, ini salahku ya?</div>
              <div className="bc-line bot"><img src={logoMark} alt="" />Bukan. Yang terjadi padamu bukan salahmu.</div>
            </div>
            <img src={logoMark} alt="" className="bento-mascot" aria-hidden="true" />
          </article>

          <article className="bento-card reveal d2">
            <div className="icon-tile tile-violet" aria-hidden="true">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none"><path d="M12 3l8 4v5c0 5-3.4 8.5-8 9-4.6-.5-8-4-8-9V7l8-4z" fill="rgba(255,255,255,.25)" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" /><path d="M9 12l2 2 4-4" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </div>
            <h3>Identitas terlindungi</h3>
            <p>Cerita tanpa nama, tanpa akun. Data sensitif tidak pernah diminta dalam percakapan.</p>
            <div className="pill-row">
              <span className="mini-pill">Tanpa akun</span>
              <span className="mini-pill">Tanpa nama</span>
              <span className="mini-pill">Keluar cepat</span>
            </div>
          </article>

          <article className="bento-card reveal d3">
            <div className="icon-tile tile-lilac" aria-hidden="true">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none"><path d="M4 19V5M4 5h11l-1.5 3.5L15 12H4" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="rgba(255,255,255,.25)" /><circle cx="18.5" cy="17.5" r="2.5" stroke="#fff" strokeWidth="1.8" /></svg>
            </div>
            <h3>Langkah yang jelas</h3>
            <p>Dari cara menyimpan bukti, melapor ke platform, hingga tersambung ke pendamping manusia bila kamu setuju.</p>
            <ul className="check-list">
              <li>Simpan bukti dengan aman</li>
              <li>Laporkan ke platform</li>
              <li>Hubungi pendamping</li>
            </ul>
          </article>
        </div>
      </section>

      <section className="section steps-section" id="s-guide">
        <div className="section-head center reveal">
          <div className="section-tag">Cara kerja</div>
          <h2>Tiga langkah sederhana untuk <span className="hl-text">mulai bicara</span></h2>
          <p className="sub">Tidak ada formulir panjang. Kamu yang menentukan seberapa jauh ingin melangkah.</p>
        </div>

        <ol className="stepper reveal">
          <li className="step reveal d1">
            <div className="step-node" aria-hidden="true"><span>1</span></div>
            <div className="step-card">
              <h4>Ceritakan apa yang terjadi</h4>
              <p>Tulis dengan kata-katamu sendiri, sesantai atau seringkas apa pun. {AI_NAME} menyesuaikan pertanyaan dengan situasimu.</p>
              <div className="step-preview" aria-hidden="true">
                <div className="fake-input">Aku mau cerita soal akun palsu<span className="caret" /></div>
              </div>
            </div>
          </li>
          <li className="step reveal d2">
            <div className="step-node" aria-hidden="true"><span>2</span></div>
            <div className="step-card">
              <h4>Dapatkan penjelasan dan pilihan langkah</h4>
              <p>Pilihan langkah konkret sesuai jenis kekerasan dan tingkat risikonya, bukan jawaban umum yang sama untuk semua orang.</p>
              <div className="step-preview" aria-hidden="true">
                <span className="mini-chip">Amankan akun</span>
                <span className="mini-chip">Simpan bukti</span>
                <span className="mini-chip">Lapor</span>
              </div>
            </div>
          </li>
          <li className="step reveal d3">
            <div className="step-node" aria-hidden="true"><span>3</span></div>
            <div className="step-card">
              <h4>Lanjut sendiri atau tersambung ke pendamping</h4>
              <p>Jika butuh bantuan lebih lanjut, kasusmu bisa diteruskan ke pendamping manusia, dengan persetujuanmu terlebih dahulu.</p>
              <div className="step-preview" aria-hidden="true">
                <div className="consent"><span className="toggle"><span /></span>Aku setuju diteruskan ke pendamping</div>
              </div>
            </div>
          </li>
        </ol>
      </section>

      <div className="cta-band reveal">
        <h2>Kamu boleh mulai dari mana saja kamu merasa siap</h2>
        <p>Tidak perlu tahu harus mulai dari mana. Cukup ketik apa yang sedang kamu rasakan.</p>
        <button type="button" className="btn-primary" onClick={() => navigate('/chat')}>Mulai bicara sekarang</button>
      </div>
      </main>

      <footer>
        <div className="brand"><img src={logoMark} alt="" /><span>{SITE_NAME}</span></div>
        <nav className="foot-links" aria-label="Tautan pendamping">
          <Link to="/admin/login">Masuk pendamping</Link>
          <Link to="/admin/register">Daftar pendamping</Link>
        </nav>
        <button type="button" className="exit-link" onClick={quickExit}>Keluar cepat</button>
      </footer>
    </div>
  );
}

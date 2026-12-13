import useA11yStore from '../../store/a11yStore';
import useDialog from '../../hooks/useDialog';
import { canSpeak } from '../../utils/speech';
import { AI_NAME } from '../../config/brand';

const SIZES = [
  { value: 'normal', label: 'Normal' },
  { value: 'besar', label: 'Besar' },
  { value: 'sangat-besar', label: 'Sangat besar' },
];

function Switch({ id, label, hint, checked, onChange, disabled }) {
  return (
    <div className="a11y-row">
      <div className="a11y-row-text">
        <span id={`${id}-label`} className="a11y-row-label">{label}</span>
        {hint && <span id={`${id}-hint`} className="a11y-row-hint">{hint}</span>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={`a11y-switch ${checked ? 'on' : ''}`}
        onClick={onChange}
        disabled={disabled}
      >
        <span aria-hidden="true" />
      </button>
    </div>
  );
}

export default function A11yPanel() {
  const s = useA11yStore();
  const ref = useDialog(s.closePanel);
  const speechOk = canSpeak();

  return (
    <div className="a11y-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) s.closePanel(); }}>
      <div
        ref={ref}
        className="a11y-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="a11y-title"
        tabIndex={-1}
      >
        <div className="a11y-head">
          <h2 id="a11y-title">Aksesibilitas dan privasi</h2>
          <button type="button" className="a11y-close" onClick={s.closePanel} aria-label="Tutup pengaturan">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
          </button>
        </div>

        <section aria-labelledby="a11y-sec-view">
          <h3 id="a11y-sec-view">Tampilan</h3>
          <div className="a11y-row a11y-row-col">
            <span id="a11y-size-label" className="a11y-row-label">Ukuran teks</span>
            <div className="a11y-seg" role="group" aria-labelledby="a11y-size-label">
              {SIZES.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={s.textSize === opt.value}
                  className={s.textSize === opt.value ? 'on' : ''}
                  onClick={() => s.setPref('textSize', opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <Switch
            id="a11y-contrast"
            label="Kontras tinggi"
            hint="Teks lebih gelap dan garis lebih tegas."
            checked={s.highContrast}
            onChange={() => s.togglePref('highContrast')}
          />
          <Switch
            id="a11y-motion"
            label="Kurangi animasi"
            hint="Matikan gerakan dan efek melayang."
            checked={s.reduceMotion}
            onChange={() => s.togglePref('reduceMotion')}
          />
        </section>

        <section aria-labelledby="a11y-sec-private">
          <h3 id="a11y-sec-private">Privasi di tempat ramai</h3>
          <Switch
            id="a11y-privacy"
            label="Layar privat"
            hint="Layar menjadi gelap agar tidak bisa diintip. Pembaca layar tetap bersuara dan tetap bisa dipakai. Pintasan: Alt + Shift + L."
            checked={s.privacyScreen}
            onChange={() => s.togglePref('privacyScreen')}
          />
          <Switch
            id="a11y-read"
            label={`Bacakan balasan ${AI_NAME}`}
            hint={speechOk
              ? 'Memakai suara bawaan perangkat. Gunakan earphone atau TWS di tempat umum. Biarkan mati bila kamu sudah memakai pembaca layar.'
              : 'Perangkat atau browser ini belum mendukung suara bawaan.'}
            checked={s.readAloud}
            onChange={() => s.togglePref('readAloud')}
            disabled={!speechOk}
          />
          <Switch
            id="a11y-remember"
            label="Ingat pengaturan di perangkat ini"
            hint="Bila mati, pengaturan hilang saat tab ditutup sehingga tidak meninggalkan jejak di perangkat bersama."
            checked={s.remember}
            onChange={() => s.togglePref('remember')}
          />
        </section>

        <section aria-labelledby="a11y-sec-keys" className="a11y-keys">
          <h3 id="a11y-sec-keys">Pintasan keyboard</h3>
          <ul>
            <li><kbd>Esc</kbd> tiga kali cepat: keluar cepat ke situs netral</li>
            <li><kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>L</kbd>: nyalakan atau matikan layar privat</li>
            <li><kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>A</kbd>: buka pengaturan ini</li>
            <li><kbd>Enter</kbd> di kolom cerita: kirim pesan</li>
          </ul>
          <p className="a11y-note">
            Tips: VoiceOver di iPhone punya Tirai Layar (ketuk tiga kali dengan tiga jari) dan
            TalkBack di Android punya Sembunyikan layar. Keduanya bisa dipakai bersama {AI_NAME}.
          </p>
        </section>
      </div>
    </div>
  );
}

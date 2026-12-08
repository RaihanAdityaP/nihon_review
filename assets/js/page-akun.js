// page-akun.js — halaman Akun: daftar / masuk / keluar / lupa password / status sinkronisasi.
// Tampilan: kartu sambutan, label jelas di tiap kolom, lihat/sembunyikan password, ukuran kekuatan password,
// konfirmasi password saat daftar, tombol dengan status "memproses", dan layar "cek email" setelah daftar.
function akEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
let AK_MODE = 'masuk', AK_MSG = '', AK_RECOVERY = false, AK_EMAIL = '', AK_BUSY = false;   // AK_MODE: masuk | daftar | lupa | cek

function akCss() {
  if (document.getElementById('aku-css')) return;
  const st = document.createElement('style'); st.id = 'aku-css';
  st.textContent = '.aku{max-width:420px;margin:1rem auto 0;display:flex;flex-direction:column;gap:1rem}' +
    '.aku-hero{display:flex;align-items:center;gap:.9rem}.aku-seal{width:3.2rem;height:3.2rem;flex:none;border-radius:12px;background:var(--accent);color:#fff;font-family:var(--font-display);font-size:1.7rem;display:flex;align-items:center;justify-content:center;box-shadow:var(--shadow);transform:rotate(-4deg)}' +
    '.aku-hero h2{font-family:var(--font-display);font-size:1.3rem;line-height:1.2}.aku-hero p{font-size:.84rem;color:var(--text2);margin-top:.15rem}' +
    '.aku-perks{display:flex;flex-wrap:wrap;gap:.4rem}.aku-perks span{font-size:.72rem;font-family:var(--font-mono);color:var(--text2);background:var(--bg3);border:1px solid var(--border);border-radius:999px;padding:.25rem .65rem}' +
    '.aku-card{background:var(--bg2);border:1px solid var(--border);border-radius:18px;padding:1.2rem;display:flex;flex-direction:column;gap:.95rem;box-shadow:var(--shadow)}' +
    '.aku-tabs{display:grid;grid-template-columns:1fr 1fr;background:var(--bg3);border-radius:999px;padding:3px}.aku-tabs button{border:none;background:none;color:var(--text2);padding:.55rem;border-radius:999px;cursor:pointer;font-family:var(--font-mono);font-size:.78rem;transition:background .18s,color .18s}' +
    '.aku-tabs button[aria-pressed="true"]{background:var(--accent);color:#fff}' +
    '.aku-f{display:flex;flex-direction:column;gap:.35rem}.aku-f label{font-size:.76rem;font-family:var(--font-mono);color:var(--text2);letter-spacing:.03em}' +
    '.aku-in{position:relative;display:flex;align-items:center}.aku-in input{width:100%;padding:.8rem .9rem;padding-right:3.4rem;background:var(--bg);color:var(--text);border:1.5px solid var(--border);border-radius:12px;font:inherit;font-size:.95rem;transition:border-color .15s,box-shadow .15s}' +
    '.aku-in input:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 18%,transparent)}.aku-in input.bad{border-color:var(--red)}' +
    '.aku-eye{position:absolute;right:.4rem;border:none;background:none;color:var(--text3);font-family:var(--font-mono);font-size:.68rem;cursor:pointer;padding:.45rem .55rem;border-radius:8px}.aku-eye:hover{color:var(--accent)}' +
    '.aku-hint{font-size:.74rem;color:var(--text3);min-height:1em}.aku-hint.bad{color:var(--red)}.aku-hint.ok{color:var(--green)}' +
    '.aku-meter{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-top:.1rem}.aku-meter i{height:4px;border-radius:2px;background:var(--border);transition:background .2s}' +
    '.aku-meter[data-s="1"] i:nth-child(-n+1){background:var(--red)}.aku-meter[data-s="2"] i:nth-child(-n+2){background:var(--accent4)}.aku-meter[data-s="3"] i:nth-child(-n+3){background:var(--accent3)}.aku-meter[data-s="4"] i{background:var(--green)}' +
    '.aku-go{position:relative;border:none;background:var(--accent);color:#fff;padding:.9rem;border-radius:12px;font-family:var(--font-mono);font-size:.84rem;letter-spacing:.06em;cursor:pointer;font-weight:700;transition:transform .12s,opacity .15s}' +
    '.aku-go:active{transform:scale(.985)}.aku-go[disabled]{opacity:.7;cursor:progress}.aku-go.loading::after{content:"";display:inline-block;width:.85em;height:.85em;margin-left:.6em;border:2px solid rgba(255,255,255,.45);border-top-color:#fff;border-radius:50%;vertical-align:-.1em;animation:akuSpin .7s linear infinite}' +
    '@keyframes akuSpin{to{transform:rotate(360deg)}}' +
    '.aku-alt{background:none;border:1.5px solid var(--border);color:var(--text);padding:.75rem;border-radius:12px;font-family:var(--font-mono);font-size:.78rem;cursor:pointer}.aku-alt:hover{border-color:var(--accent);color:var(--accent)}.aku-alt.danger:hover{border-color:var(--red);color:var(--red)}' +
    '.aku-link{background:none;border:none;color:var(--text3);text-decoration:underline;cursor:pointer;font-size:.8rem;padding:0;align-self:flex-start;font-family:inherit}.aku-link:hover{color:var(--accent)}' +
    '.aku-msg{display:flex;gap:.55rem;align-items:flex-start;padding:.65rem .8rem;border-radius:10px;background:var(--bg3);border:1px solid var(--border);font-size:.84rem;line-height:1.5}.aku-msg::before{content:"i";flex:none;width:1.25rem;height:1.25rem;border-radius:50%;background:var(--accent3);color:#fff;font-size:.72rem;font-weight:700;display:flex;align-items:center;justify-content:center;margin-top:.05rem}' +
    '.aku-msg.bad{border-color:color-mix(in srgb,var(--red) 55%,var(--border))}.aku-msg.bad::before{content:"!";background:var(--red)}' +
    '.aku-avatar{width:3.4rem;height:3.4rem;border-radius:50%;background:var(--accent);color:#fff;font-family:var(--font-display);font-size:1.5rem;display:flex;align-items:center;justify-content:center;flex:none}' +
    '.aku-who{display:flex;align-items:center;gap:.85rem}.aku-who b{display:block;word-break:break-all;font-size:.98rem}.aku-who small{color:var(--text2);font-size:.78rem}' +
    '.aku-pill{display:inline-flex;align-items:center;gap:.4rem;font-family:var(--font-mono);font-size:.7rem;color:var(--text2);background:var(--bg3);border:1px solid var(--border);border-radius:999px;padding:.25rem .7rem;align-self:flex-start}.aku-pill::before{content:"";width:.5rem;height:.5rem;border-radius:50%;background:var(--green)}.aku-pill.off::before{background:var(--text3)}' +
    '.aku-list{list-style:none;display:flex;flex-direction:column;gap:.45rem;font-size:.84rem;color:var(--text2)}.aku-list li{display:flex;gap:.55rem;align-items:flex-start;line-height:1.5}.aku-list li::before{content:"✓";color:var(--green);font-weight:700;flex:none}' +
    '.aku-big{font-size:2.6rem;text-align:center;line-height:1}.aku-center{text-align:center;display:flex;flex-direction:column;gap:.6rem;align-items:stretch}.aku-center h3{font-family:var(--font-display);font-size:1.15rem}.aku-center p{font-size:.88rem;color:var(--text2);line-height:1.6;word-break:break-word}';
  document.head.appendChild(st);
}
function akMsg(t, bad) { AK_MSG = t ? `<div class="aku-msg${bad ? ' bad' : ''}">${akEsc(t)}</div>` : ''; const m = document.getElementById('akMsg'); if (m) m.outerHTML = `<div id="akMsg">${AK_MSG}</div>`; }
function akErr(e) { const m = String((e && e.message) || e || ''); return /Invalid login/i.test(m) ? 'Email atau password salah.' : /Email not confirmed/i.test(m) ? 'Email belum dikonfirmasi. Cek kotak masuk (dan spam).' : /already registered/i.test(m) ? 'Email ini sudah terdaftar. Coba masuk.' : /Password should be/i.test(m) ? 'Password terlalu pendek (minimal 6 karakter).' : /rate limit|too many/i.test(m) ? 'Terlalu sering mencoba. Tunggu beberapa menit, lalu coba lagi.' : /Failed to fetch|NetworkError|Load failed/i.test(m) ? 'Tidak bisa terhubung. Cek koneksi internetmu.' : m || 'Terjadi kesalahan.'; }
function akEmailOk(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
function akStrength(pw) {
  if (!pw) return { s: 0, t: '' };
  if (pw.length < 6) return { s: 1, t: 'Terlalu pendek (minimal 6 karakter)' };
  let sc = 0;
  if (pw.length >= 8) sc++;
  if (pw.length >= 12) sc++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) sc++;
  if (/\d/.test(pw)) sc++;
  if (/[^A-Za-z0-9]/.test(pw)) sc++;
  const s = Math.max(1, Math.min(4, sc));
  return { s, t: ['', 'Lemah', 'Cukup', 'Bagus', 'Kuat'][s] };
}
function akField(id, label, type, ph, ac, extra) {
  const pw = type === 'password';
  return `<div class="aku-f"><label for="${id}">${label}</label><div class="aku-in"><input id="${id}" type="${type}" placeholder="${ph}" autocomplete="${ac}" ${extra || ''}>${pw ? `<button type="button" class="aku-eye" onclick="akEye('${id}',this)" aria-label="Lihat password">lihat</button>` : ''}</div></div>`;
}
function akEye(id, btn) { const i = document.getElementById(id); if (!i) return; const show = i.type === 'password'; i.type = show ? 'text' : 'password'; btn.textContent = show ? 'tutup' : 'lihat'; btn.setAttribute('aria-label', show ? 'Sembunyikan password' : 'Lihat password'); }
function akOnPw() {
  const pw = (document.getElementById('akPw') || {}).value || '';
  const m = document.getElementById('akMeter'), h = document.getElementById('akPwHint');
  if (m && h) { const r = akStrength(pw); m.dataset.s = r.s; h.textContent = r.t; h.className = 'aku-hint' + (pw && pw.length < 6 ? ' bad' : ''); }
  akOnPw2();
}
function akOnPw2() {
  const a = document.getElementById('akPw'), b = document.getElementById('akPw2'), h = document.getElementById('akPw2Hint'); if (!a || !b || !h) return;
  if (!b.value) { h.textContent = ''; h.className = 'aku-hint'; b.classList.remove('bad'); return; }
  const ok = a.value === b.value; h.textContent = ok ? 'Password cocok' : 'Password belum sama'; h.className = 'aku-hint ' + (ok ? 'ok' : 'bad'); b.classList.toggle('bad', !ok);
}
function akOnEmail() { const e = document.getElementById('akEmail'); if (e) { AK_EMAIL = e.value; e.classList.remove('bad'); } }
function akWhen(last) { try { const w = last ? new Date(last).toLocaleString('id-ID') : ''; return /invalid/i.test(w) ? '' : w; } catch (e) { return ''; } }

function akRender() {
  akCss();
  const box = document.getElementById('akBox'), a = NR.auth, u = a && a.user;
  if (box) box.className = 'aku';
  if (!NR.enabled) { box.innerHTML = '<div class="aku-card"><b>Belum terhubung ke Supabase.</b><p style="font-size:.88rem;color:var(--text2);line-height:1.6">Isi <code>SUPABASE_URL</code> dan <code>SUPABASE_ANON_KEY</code> di <code>assets/config.js</code> (lihat SETUP.md). Sampai itu, app tetap jalan dan progres tersimpan di perangkat ini saja.</p></div>'; return; }
  if (!a) { box.innerHTML = '<div class="aku-card">Memuat modul akun…</div>'; return; }
  if (AK_RECOVERY) {
    box.innerHTML = `<div class="aku-hero"><div class="aku-seal">鍵</div><div><h2>Password baru</h2><p>Pilih password baru untuk akunmu.</p></div></div>
      <form class="aku-card" onsubmit="event.preventDefault();akNewPw()">${akField('akPw', 'Password baru', 'password', 'Minimal 6 karakter', 'new-password', 'oninput="akOnPw()"')}
      <div class="aku-meter" id="akMeter" data-s="0"><i></i><i></i><i></i><i></i></div><div class="aku-hint" id="akPwHint"></div>
      <button class="aku-go" id="akBtn" type="submit">Simpan password</button><div id="akMsg">${AK_MSG}</div></form>`;
    return;
  }
  if (u) {
    const when = akWhen(a.lastSync());
    const ini = akEsc((u.email || '?').trim().charAt(0).toUpperCase());
    box.innerHTML = `<div class="aku-card"><div class="aku-who"><div class="aku-avatar">${ini}</div><div><b>${akEsc(u.email)}</b><small>Sudah masuk</small></div></div>
      <span class="aku-pill${when ? '' : ' off'}" id="akStat">${when ? 'Terakhir sinkron: ' + akEsc(when) : 'Belum pernah sinkron'}</span>
      <ul class="aku-list"><li>Riwayat quiz dan progres belajar</li><li>Pengaturan baca dan tampilan</li><li>Pertanyaan AI Kensetsu yang kamu simpan</li><li><span><b>API key AI tidak pernah dikirim</b>, tetap hanya di perangkat ini.</span></li></ul>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:.6rem"><button class="aku-alt" onclick="akSync()">Sinkronkan</button><button class="aku-alt danger" onclick="akOut()">Keluar</button></div><div id="akMsg">${AK_MSG}</div></div>`;
    return;
  }
  if (AK_MODE === 'cek') {
    box.innerHTML = `<div class="aku-card aku-center"><div class="aku-big" style="color:var(--accent);display:flex;justify-content:center"><svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg></div><h3>Cek emailmu</h3><p>Tautan konfirmasi sudah dikirim ke <b>${akEsc(AK_EMAIL)}</b>. Buka tautannya (cek folder spam juga), lalu kembali dan masuk.</p>
      <button class="aku-go" onclick="akMode('masuk')">Ke halaman masuk</button></div>`;
    return;
  }
  if (AK_MODE === 'lupa') {
    box.innerHTML = `<div class="aku-hero"><div class="aku-seal">鍵</div><div><h2>Lupa password?</h2><p>Kami kirim tautan untuk membuat password baru.</p></div></div>
      <form class="aku-card" onsubmit="event.preventDefault();akForgot()" novalidate>${akField('akEmail', 'Email', 'email', 'nama@email.com', 'email', 'oninput="akOnEmail()" inputmode="email"')}
      <button class="aku-go" id="akBtn" type="submit">Kirim tautan reset</button><button type="button" class="aku-link" onclick="akMode('masuk')">← Kembali ke masuk</button><div id="akMsg">${AK_MSG}</div></form>`;
    const e = document.getElementById('akEmail'); if (e) e.value = AK_EMAIL;
    return;
  }
  const login = AK_MODE === 'masuk';
  box.innerHTML = `<div class="aku-hero"><div class="aku-seal">復</div><div><h2>${login ? 'Selamat datang kembali' : 'Buat akun'}</h2><p>${login ? 'Masuk untuk melanjutkan belajar.' : 'Gratis. Progresmu aman dan ikut ke perangkat lain.'}</p></div></div>
    <div class="aku-perks"><span>Progres tersimpan</span><span>Sinkron antar perangkat</span><span>API key tetap di HP</span></div>
    <form class="aku-card" onsubmit="event.preventDefault();akGo()" novalidate>
      <div class="aku-tabs"><button type="button" aria-pressed="${login}" onclick="akMode('masuk')">Masuk</button><button type="button" aria-pressed="${!login}" onclick="akMode('daftar')">Daftar</button></div>
      ${akField('akEmail', 'Email', 'email', 'nama@email.com', 'email', 'oninput="akOnEmail()" inputmode="email"')}
      ${akField('akPw', 'Password', 'password', login ? 'Password-mu' : 'Minimal 6 karakter', login ? 'current-password' : 'new-password', login ? '' : 'oninput="akOnPw()"')}
      ${login ? '' : `<div class="aku-meter" id="akMeter" data-s="0"><i></i><i></i><i></i><i></i></div><div class="aku-hint" id="akPwHint"></div>
      ${akField('akPw2', 'Ulangi password', 'password', 'Ketik sekali lagi', 'new-password', 'oninput="akOnPw2()"')}<div class="aku-hint" id="akPw2Hint"></div>`}
      <button class="aku-go" id="akBtn" type="submit">${login ? 'Masuk' : 'Buat akun'}</button>
      ${login ? '<button type="button" class="aku-link" onclick="akMode(\'lupa\')">Lupa password?</button>' : ''}
      <div id="akMsg">${AK_MSG}</div></form>`;
  const e = document.getElementById('akEmail'); if (e) e.value = AK_EMAIL;
}
function akMode(m) { akOnEmail(); AK_MODE = m; AK_MSG = ''; akRender(); }
function akBusy(on, label) { AK_BUSY = on; const b = document.getElementById('akBtn'); if (!b) return; b.disabled = on; b.classList.toggle('loading', on); if (label) b.textContent = label; }
async function akGo() {
  if (AK_BUSY) return;
  const eEl = document.getElementById('akEmail'), pEl = document.getElementById('akPw');
  const email = eEl.value.trim(), pw = pEl.value, login = AK_MODE === 'masuk';
  AK_EMAIL = email;
  if (!akEmailOk(email)) { eEl.classList.add('bad'); eEl.focus(); akMsg('Format email belum benar.', true); return; }
  if (!pw) { pEl.focus(); akMsg('Isi password-nya.', true); return; }
  if (!login) {
    if (pw.length < 6) { pEl.focus(); akMsg('Password minimal 6 karakter.', true); return; }
    const p2 = document.getElementById('akPw2');
    if (p2 && p2.value !== pw) { p2.classList.add('bad'); p2.focus(); akMsg('Kedua password belum sama.', true); return; }
  }
  const idle = login ? 'Masuk' : 'Buat akun';
  akMsg(''); akBusy(true, login ? 'Memproses' : 'Membuat akun');
  try {
    if (login) { const r = await NR.auth.signIn(email, pw); if (r.error) throw r.error; }
    else {
      const r = await NR.auth.signUp(email, pw); if (r.error) throw r.error;
      if (r.data.user && r.data.user.identities && r.data.user.identities.length === 0) { akBusy(false, idle); akMsg('Email ini sudah terdaftar. Coba masuk.', true); return; }
      if (!r.data.session) { AK_MODE = 'cek'; AK_BUSY = false; akRender(); return; }
    }
  } catch (e) { akBusy(false, idle); akMsg(akErr(e), true); return; }
  akBusy(false, idle);
}
async function akForgot() {
  if (AK_BUSY) return;
  const eEl = document.getElementById('akEmail'), email = eEl.value.trim(); AK_EMAIL = email;
  if (!akEmailOk(email)) { eEl.classList.add('bad'); eEl.focus(); akMsg('Isi email yang benar dulu.', true); return; }
  akBusy(true, 'Mengirim');
  try { const r = await NR.auth.resetPassword(email); if (r.error) throw r.error; akBusy(false, 'Kirim tautan reset'); akMsg('Tautan reset dikirim ke ' + email + ' (cek folder spam).'); }
  catch (e) { akBusy(false, 'Kirim tautan reset'); akMsg(akErr(e), true); }
}
async function akNewPw() {
  if (AK_BUSY) return;
  const pw = document.getElementById('akPw').value;
  if (pw.length < 6) { akMsg('Password minimal 6 karakter.', true); return; }
  akBusy(true, 'Menyimpan');
  try { const r = await NR.auth.updatePassword(pw); if (r.error) throw r.error; AK_RECOVERY = false; AK_BUSY = false; AK_MSG = '<div class="aku-msg">Password diganti.</div>'; akRender(); }
  catch (e) { akBusy(false, 'Simpan password'); akMsg(akErr(e), true); }
}
async function akSync() {
  akMsg('Menyinkronkan…');
  try {
    const ch = await NR.auth.syncNow({ noReload: true });
    akMsg(ch ? 'Selesai. Ada data baru dari akun, muat ulang halaman lain untuk melihatnya.' : 'Selesai, sudah yang terbaru.');
    const st = document.getElementById('akStat'), w = akWhen(NR.auth.lastSync());
    if (st && w) { st.textContent = 'Terakhir sinkron: ' + w; st.classList.remove('off'); }
  } catch (e) { akMsg(akErr(e), true); }
}
async function akOut() { await NR.auth.signOut(); }

function initAkun() {
  akRender();
  if (!NR.enabled) return;
  NR.loadAccount().then(a => {
    a.on((ev) => { if (ev === 'recovery') AK_RECOVERY = true; if (ev === 'signed-in' || ev === 'signed-out' || ev === 'recovery') { AK_MSG = ''; if (ev === 'signed-out') AK_MODE = 'masuk'; akRender(); } });
    akRender();
  }).catch(e => { document.getElementById('akBox').innerHTML = `<div class="aku-card">Gagal memuat modul akun: ${akEsc(e.message)}</div>`; });
}

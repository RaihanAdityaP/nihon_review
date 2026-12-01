// page-akun.js — halaman Akun: daftar / masuk / keluar / lupa password / status sinkronisasi.
function akEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
let AK_MODE = 'masuk', AK_MSG = '', AK_RECOVERY = false;

function akMsg(t, bad) { AK_MSG = t ? `<div class="ak-msg${bad ? ' bad' : ''}">${akEsc(t)}</div>` : ''; const m = document.getElementById('akMsg'); if (m) m.outerHTML = `<div id="akMsg">${AK_MSG}</div>`; }
function akErr(e) { const m = String((e && e.message) || e || ''); return /Invalid login/i.test(m) ? 'Email atau password salah.' : /Email not confirmed/i.test(m) ? 'Email belum dikonfirmasi. Cek kotak masuk (dan spam).' : /already registered/i.test(m) ? 'Email ini sudah terdaftar. Coba masuk.' : /Password should be/i.test(m) ? 'Password terlalu pendek (minimal 6 karakter).' : m || 'Terjadi kesalahan.'; }

function akRender() {
  const box = document.getElementById('akBox'), a = NR.auth, u = a && a.user;
  if (!NR.enabled) { box.innerHTML = '<div class="ak-card"><b>Belum terhubung ke Supabase.</b><p>Isi <code>SUPABASE_URL</code> dan <code>SUPABASE_ANON_KEY</code> di <code>assets/config.js</code> (lihat SETUP.md). Sampai itu, app tetap jalan dan progres tersimpan di perangkat ini saja.</p></div>'; return; }
  if (!a) { box.innerHTML = '<div class="ak-card">Memuat modul akun…</div>'; return; }
  if (AK_RECOVERY) { box.innerHTML = `<div class="ak-card"><b>Password baru</b><input class="input-ai" id="akPw" type="password" placeholder="Password baru (min. 6 karakter)" autocomplete="new-password"><button class="ks-btn" onclick="akNewPw()">Simpan password</button><div id="akMsg">${AK_MSG}</div></div>`; return; }
  if (u) {
    const last = a.lastSync();
    box.innerHTML = `<div class="ak-card"><div class="ak-who">${akEsc(u.email)}</div>
      <div class="ak-sub" id="akStat">${last ? 'Terakhir sinkron: ' + new Date(last).toLocaleString('id-ID') : 'Belum pernah sinkron.'}</div>
      <p class="ak-note">Yang ikut tersimpan di akun: riwayat quiz, pengaturan baca, dan preferensi tampilan. <b>API key AI tidak pernah dikirim</b> — tetap hanya di perangkat ini.</p>
      <div class="ak-row"><button class="ks-btn" onclick="akSync()">Sinkronkan sekarang</button><button class="ks-btn" onclick="akOut()">Keluar</button></div><div id="akMsg">${AK_MSG}</div></div>`;
    return;
  }
  const login = AK_MODE === 'masuk';
  box.innerHTML = `<div class="ak-card">
    <div class="ak-tabs"><button aria-pressed="${login}" onclick="akMode('masuk')">Masuk</button><button aria-pressed="${!login}" onclick="akMode('daftar')">Daftar</button></div>
    <input class="input-ai" id="akEmail" type="email" placeholder="Email" autocomplete="email">
    <input class="input-ai" id="akPw" type="password" placeholder="Password${login ? '' : ' (min. 6 karakter)'}" autocomplete="${login ? 'current-password' : 'new-password'}" onkeydown="if(event.key==='Enter')akGo()">
    <button class="ks-btn" onclick="akGo()">${login ? 'Masuk' : 'Buat akun'}</button>
    ${login ? '<button class="ak-link" onclick="akForgot()">Lupa password?</button>' : ''}
    <div id="akMsg">${AK_MSG}</div></div>`;
}
function akMode(m) { AK_MODE = m; AK_MSG = ''; akRender(); }
async function akGo() {
  const email = document.getElementById('akEmail').value.trim(), pw = document.getElementById('akPw').value;
  if (!email || !pw) { akMsg('Isi email dan password.', true); return; }
  akMsg('Memproses…');
  try {
    if (AK_MODE === 'masuk') { const r = await NR.auth.signIn(email, pw); if (r.error) throw r.error; }
    else {
      const r = await NR.auth.signUp(email, pw); if (r.error) throw r.error;
      if (r.data.user && r.data.user.identities && r.data.user.identities.length === 0) { akMsg('Email ini sudah terdaftar. Coba masuk.', true); return; }
      if (!r.data.session) { akMsg('Akun dibuat. Cek email untuk konfirmasi, lalu masuk.'); return; }
    }
  } catch (e) { akMsg(akErr(e), true); }
}
async function akForgot() {
  const email = document.getElementById('akEmail').value.trim();
  if (!email) { akMsg('Isi emailnya dulu, lalu ketuk "Lupa password?".', true); return; }
  try { const r = await NR.auth.resetPassword(email); if (r.error) throw r.error; akMsg('Tautan reset dikirim ke email (cek spam).'); } catch (e) { akMsg(akErr(e), true); }
}
async function akNewPw() {
  const pw = document.getElementById('akPw').value;
  try { const r = await NR.auth.updatePassword(pw); if (r.error) throw r.error; AK_RECOVERY = false; AK_MSG = '<div class="ak-msg">Password diganti.</div>'; akRender(); } catch (e) { akMsg(akErr(e), true); }
}
async function akSync() { akMsg('Menyinkronkan…'); const ch = await NR.auth.syncNow({ noReload: true }); akMsg(ch ? 'Selesai. Ada data baru dari akun — muat ulang halaman lain untuk melihatnya.' : 'Selesai, sudah yang terbaru.'); const last = NR.auth.lastSync(), s = document.getElementById('akStat'); if (s && last) s.textContent = 'Terakhir sinkron: ' + new Date(last).toLocaleString('id-ID'); }
async function akOut() { await NR.auth.signOut(); }

function initAkun() {
  akRender();
  if (!NR.enabled) return;
  NR.loadAccount().then(a => {
    a.on((ev) => { if (ev === 'recovery') AK_RECOVERY = true; if (ev === 'signed-in' || ev === 'signed-out' || ev === 'recovery') { AK_MSG = ''; akRender(); } });
    akRender();
  }).catch(e => { document.getElementById('akBox').innerHTML = `<div class="ak-card">Gagal memuat modul akun: ${akEsc(e.message)}</div>`; });
}

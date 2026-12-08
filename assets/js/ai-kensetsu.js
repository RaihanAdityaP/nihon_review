// ai-kensetsu.js — tab "Kensetsu" di halaman AI: tanya jawab soal isi buku SSW Kensetsu.
// Jawaban disusun dari kutipan buku yang paling cocok dengan pertanyaan (bukan seluruh buku),
// dan pertanyaan + jawaban bisa disimpan. Daftar simpanan memakai kunci nihongo_ks_ai_qa,
// jadi ikut tersinkron ke akun lewat nr-account.js (awalan nihongo_).
(function () {
  const QA_KEY = 'nihongo_ks_ai_qa';
  const AUTO_KEY = 'nihongo_ks_ai_auto';
  const MAX_CTX = 3000;          // batas karakter kutipan yang dikirim ke AI (hemat token)
  let IDX = null, CUR = null, BUSY = false;

  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const plain = s => String(s || '').replace(/([\u4e00-\u9fff々]+)\{[^}]*\}/g, '$1');

  // ─── penyimpanan ───
  function loadQA() { try { const a = JSON.parse(localStorage.getItem(QA_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function storeQA(a) { try { localStorage.setItem(QA_KEY, JSON.stringify(a)); } catch (e) {} }
  function isAuto() { try { return localStorage.getItem(AUTO_KEY) === '1'; } catch (e) { return false; } }

  // ─── indeks teks buku ───
  function flat(v) { return Array.isArray(v) ? v.map(flat).join(' | ') : String(v == null ? '' : v); }
  function build() {
    if (IDX) return IDX;
    IDX = [];
    if (typeof KENSETSU === 'undefined') return IDX;
    let page = null;
    KENSETSU.chapters.forEach(ch => ch.sections.forEach(s => {
      const st = plain(s.t);
      (s.b || []).forEach(b => {
        if (b[0] === 'pb') { page = b[1]; return; }
        if (b[0] === 'div') return;
        const jp = plain(b[0] === 'tbl' ? flat(b[1]) : b[1]);
        const id = b[0] === 'tbl' ? flat(b[2]) : (b[2] || '');
        if (!jp && !id) return;
        IDX.push({ sid: s.id, st, stLow: st.toLowerCase(), ch: ch.n, p: page, jp, id, low: String(id).toLowerCase() });
      });
    }));
    return IDX;
  }

  const STOP = new Set('yang dan atau di ke dari untuk dengan pada adalah itu ini apa apakah bagaimana mengapa kenapa kapan siapa dimana berapa saya kamu dalam akan bisa harus tidak ada sebagai oleh juga lebih sudah jika kalau buku jelaskan tolong artinya maksud maksudnya'.split(' '));
  function qTokens(q) {
    const lat = [...new Set((q.toLowerCase().match(/[a-zà-ÿ0-9]{3,}/g) || []).filter(w => !STOP.has(w)))];
    const grams = new Set();
    (q.match(/[\u3040-\u30ff\u4e00-\u9fff々ー]{2,}/g) || []).forEach(r => {
      if (r.length <= 3) grams.add(r);
      for (let i = 0; i < r.length - 1; i++) grams.add(r.slice(i, i + 2));
    });
    return { lat, jp: [...grams] };
  }
  function pick(q, chap) {
    const T = qTokens(q), scored = [];
    build().forEach(e => {
      if (chap && String(e.ch) !== chap) return;
      let sc = 0;
      T.lat.forEach(w => {
        if (e.low.includes(w)) sc += 2 + Math.min(3, e.low.split(w).length - 1);
        if (e.stLow.includes(w)) sc += 3;
      });
      T.jp.forEach(g => { if (e.jp.includes(g)) sc += 1.5; if (e.st.includes(g)) sc += 2; });
      if (sc > 0) scored.push({ e, sc });
    });
    scored.sort((a, b) => b.sc - a.sc);
    let text = '', used = 0;
    const refs = [], seen = new Set();
    for (const { e } of scored) {
      if (used >= 8) break;
      const part = `[${e.sid} ${e.st}${e.p ? ' · hal.' + e.p : ''}]\nJP: ${e.jp.slice(0, 240)}${e.id ? '\nID: ' + String(e.id).slice(0, 380) : ''}\n`;
      if (text.length + part.length > MAX_CTX) continue;
      text += part + '\n'; used++;
      if (!seen.has(e.sid)) { seen.add(e.sid); refs.push({ id: e.sid, t: e.st, p: e.p }); }
    }
    return { text: text.trim(), refs };
  }

  // ─── AI ───
  function needKey() {
    try { const sp = localStorage.getItem(AI_PROVIDER_STORE); if (sp && AI_ENDPOINTS[sp]) AI_PROVIDER = sp; } catch (e) {}
    return !localStorage.getItem(AI_KEY_STORE + '_' + AI_PROVIDER);
  }
  function aiErr(err) {
    const m = String((err && err.message) || err || ''), code = (m.match(/API error (\d+)/) || [])[1];
    if (code === '401' || code === '403') return 'API key ditolak provider. Cek key di Pengaturan AI di atas.';
    if (code === '413') return 'Kutipan terlalu besar untuk batas token AI-mu. Persempit ke satu bab, atau pilih model lain.';
    if (code === '429') return 'Kena batas pemakaian AI (token/menit). Tunggu sebentar, lalu coba lagi.';
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Tidak bisa menghubungi provider AI. Cek koneksi internet.';
    return m || 'Terjadi kesalahan.';
  }
  async function callRetry(messages) {
    for (let t = 0; ; t++) {
      try { return await callAI(messages); }
      catch (err) {
        if (/API error 429/.test(String((err && err.message) || err)) && t < 2) { await new Promise(r => setTimeout(r, 7000)); continue; }
        throw err;
      }
    }
  }
  const SYS = 'Kamu asisten belajar untuk pekerja asing (SSW Kensetsu / konstruksi) di Jepang. Jawab dalam bahasa Indonesia yang sederhana dan singkat. ' +
    'Utamakan KUTIPAN BUKU yang diberikan; sebut nomor sub-bab (mis. 3.2.1) bila memakainya. Untuk istilah Jepang tulis kanji, cara baca (hiragana), dan artinya. ' +
    'Jika kutipan tidak memuat jawabannya, katakan "Tidak ada di kutipan buku", lalu beri jawaban singkat dari pengetahuan umum dan beri label "(di luar buku)". Jangan mengarang isi buku.';

  // ─── tampilan ───
  function md(t) {
    const out = []; let ul = false;
    String(t || '').split('\n').forEach(raw => {
      const l = esc(raw).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
      const m = l.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/);
      if (m) { if (!ul) { out.push('<ul>'); ul = true; } out.push('<li>' + m[1] + '</li>'); }
      else { if (ul) { out.push('</ul>'); ul = false; } if (l.trim()) out.push('<p>' + l + '</p>'); }
    });
    if (ul) out.push('</ul>');
    return out.join('');
  }
  function refsHtml(refs) {
    if (!refs || !refs.length) return '';
    return '<div class="kq-refs">' + refs.map(r => `<a class="kq-ref" href="../kensetsu/#p${r.p || ''}" title="Buka di buku">${esc(r.id)} · ${esc(String(r.t).slice(0, 18))}${r.p ? ' · hal.' + r.p : ''}</a>`).join('') + '</div>';
  }
  function fmtDate(ts) { try { return new Date(ts).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } }
  function css() {
    if ($('kq-css')) return;
    const st = document.createElement('style'); st.id = 'kq-css';
    st.textContent = '.kq-wrap{max-width:680px;margin:0 auto}.kq-q{width:100%;min-height:92px;resize:vertical;font-family:var(--font-body);font-size:.95rem;line-height:1.55;padding:.8rem .9rem;background:var(--bg2);color:var(--text);border:1.5px solid var(--border);border-radius:var(--r)}' +
      '.kq-q:focus{outline:none;border-color:var(--accent)}.kq-row{display:flex;gap:.5rem;align-items:center;flex-wrap:wrap;margin:.6rem 0}.kq-row select{flex:1;min-width:0;background:var(--bg2);color:var(--text);border:1px solid var(--border);padding:.5rem .6rem;font-family:var(--font-mono);font-size:.74rem;border-radius:var(--r)}' +
      '.kq-ex{display:flex;gap:.4rem;flex-wrap:wrap;margin:.2rem 0 .4rem}.kq-ex button{font-family:var(--font-body);font-size:.78rem;background:var(--bg3);border:1px solid var(--border);color:var(--text2);padding:.3rem .7rem;border-radius:999px;cursor:pointer}.kq-ex button:hover{border-color:var(--accent);color:var(--accent)}' +
      '.kq-auto{display:flex;align-items:center;gap:.45rem;font-family:var(--font-mono);font-size:.7rem;color:var(--text3);cursor:pointer}.kq-err{color:var(--red);font-size:.85rem;margin:.5rem 0}' +
      '.kq-card{background:var(--bg2);border:1px solid var(--border);border-left:3px solid var(--accent);padding:.9rem 1rem;margin:1rem 0;border-radius:var(--r)}.kq-card .kq-qq{font-weight:700;font-size:.95rem;margin-bottom:.5rem;overflow-wrap:anywhere}' +
      '.kq-a p{margin:.4rem 0;line-height:1.7;font-size:.93rem;overflow-wrap:anywhere}.kq-a ul{margin:.4rem 0 .4rem 1.1rem}.kq-a li{margin:.2rem 0;line-height:1.65;font-size:.93rem}' +
      '.kq-refs{display:flex;gap:.35rem;flex-wrap:wrap;margin-top:.6rem}.kq-ref{font-family:var(--font-mono);font-size:.66rem;color:var(--accent2);border:1px solid var(--border);padding:.2rem .5rem;border-radius:999px;text-decoration:none;background:var(--bg3)}' +
      '.kq-act{display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.8rem}.kq-act button{font-family:var(--font-mono);font-size:.72rem;background:none;border:1px solid var(--border);color:var(--text2);padding:.45rem .8rem;cursor:pointer;border-radius:var(--r)}.kq-act button:hover{border-color:var(--accent);color:var(--accent)}.kq-act .on{border-color:var(--accent);color:var(--accent);background:color-mix(in srgb,var(--accent) 10%,transparent)}' +
      '.kq-sv{margin-top:1.6rem}.kq-sv h3{font-family:var(--font-display);font-size:1.05rem;margin-bottom:.5rem}.kq-sv-search{width:100%;margin-bottom:.6rem}' +
      '.kq-item{background:var(--bg2);border:1px solid var(--border);border-radius:var(--r);margin-bottom:.5rem}.kq-item summary{cursor:pointer;padding:.7rem .85rem;list-style:none;display:flex;flex-direction:column;gap:.15rem}.kq-item summary::-webkit-details-marker{display:none}' +
      '.kq-item .t{font-weight:700;font-size:.9rem;overflow-wrap:anywhere}.kq-item .m{font-family:var(--font-mono);font-size:.64rem;color:var(--text3)}.kq-item[open] summary{border-bottom:1px solid var(--border)}.kq-item .b{padding:.6rem .85rem .8rem}' +
      '.kq-empty{font-size:.88rem;color:var(--text3);padding:1rem 0;text-align:center}';
    document.head.appendChild(st);
  }

  function chapOptions() {
    if (typeof KENSETSU === 'undefined') return '';
    return KENSETSU.chapters.map(c => `<option value="${esc(c.n)}">Bab ${esc(c.n)} · ${esc(plain(c.title).slice(0, 22))}</option>`).join('');
  }
  const EXAMPLES = ['Apa itu 安全帯 dan kapan dipakai?', 'Jam kerja dan lembur diatur bagaimana?', 'Apa arti 墨出し dan fungsinya?', 'Bagaimana cara mencegah jatuh dari ketinggian?'];

  function mount() {
    if ($('aiPanelKensetsu')) return;
    css();
    const bar = $('aiTabBar'), anchor = $('aiPanelMenulis');
    if (!bar || !anchor) return;
    const btn = document.createElement('button');
    btn.className = 'cat-btn'; btn.textContent = 'Kensetsu';
    btn.setAttribute('onclick', "aiSwitchTab('kensetsu',this)");
    bar.appendChild(btn);
    const p = document.createElement('div');
    p.id = 'aiPanelKensetsu'; p.style.display = 'none';
    p.innerHTML = `<div class="kq-wrap">
      <div class="sec-sub">Tanya apa saja soal isi buku SSW Kensetsu. AI menjawab dari kutipan buku yang paling cocok, dan pertanyaanmu bisa disimpan.</div>
      <textarea id="akQ" class="kq-q" placeholder="Tulis pertanyaan… (Indonesia atau Jepang)"></textarea>
      <div class="kq-ex" id="akEx">${EXAMPLES.map(e => `<button type="button" data-q="${esc(e)}">${esc(e)}</button>`).join('')}</div>
      <div class="kq-row"><select id="akScope" aria-label="Cari di"><option value="">Cari di seluruh buku</option>${chapOptions()}</select>
        <label class="kq-auto"><input type="checkbox" id="akAuto"> simpan otomatis</label></div>
      <button class="start-btn" id="akGo" style="margin-top:.4rem">Tanya AI</button>
      <div class="kq-err" id="akErr" hidden></div>
      <div id="akAns"></div>
      <div class="kq-sv"><h3>Pertanyaan tersimpan <span id="akCnt" style="font-family:var(--font-mono);font-size:.7rem;color:var(--text3)"></span></h3>
        <input type="search" id="akSearch" class="input-ai kq-sv-search" placeholder="Cari di pertanyaan tersimpan…" autocomplete="off">
        <div id="akList"></div></div>
    </div>`;
    anchor.insertAdjacentElement('afterend', p);
    $('akGo').onclick = ask;
    $('akQ').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) ask(); });
    $('akEx').onclick = e => { const b = e.target.closest('button[data-q]'); if (b) { $('akQ').value = b.dataset.q; $('akQ').focus(); } };
    $('akAuto').checked = isAuto();
    $('akAuto').onchange = function () { try { localStorage.setItem(AUTO_KEY, this.checked ? '1' : '0'); } catch (e) {} };
    $('akSearch').oninput = renderList;
    $('akAns').onclick = e => {
      const b = e.target.closest('button[data-a]'); if (!b) return;
      if (b.dataset.a === 'save') toggleSave();
      else if (b.dataset.a === 'copy') copyAns(b);
      else if (b.dataset.a === 'again') ask();
    };
    $('akList').onclick = e => {
      const b = e.target.closest('button[data-a]'); if (!b) return;
      const it = loadQA().find(x => x.id === b.dataset.id); if (!it) return;
      if (b.dataset.a === 'del') { if (confirm('Hapus pertanyaan ini dari simpanan?')) { storeQA(loadQA().filter(x => x.id !== it.id)); if (CUR && CUR.id === it.id) CUR.id = null; renderAns(); renderList(); } }
      else if (b.dataset.a === 'reuse') { $('akQ').value = it.q; $('akScope').value = it.scope || ''; $('akQ').scrollIntoView({ block: 'center', behavior: 'smooth' }); $('akQ').focus(); }
      else if (b.dataset.a === 'copy') copyText(it.q + '\n\n' + it.a, b);
    };
    renderList();
  }

  function renderAns() {
    const box = $('akAns'); if (!box) return;
    if (!CUR) { box.innerHTML = ''; return; }
    const saved = !!CUR.id && loadQA().some(x => x.id === CUR.id);
    box.innerHTML = `<div class="kq-card"><div class="kq-qq">${esc(CUR.q)}</div><div class="kq-a">${md(CUR.a)}</div>${refsHtml(CUR.refs)}
      <div class="kq-act"><button data-a="save" class="${saved ? 'on' : ''}">${saved ? 'Tersimpan ✓' : 'Simpan'}</button><button data-a="copy">Salin</button><button data-a="again">Tanya ulang</button></div></div>`;
  }
  function renderList() {
    const el = $('akList'); if (!el) return;
    const q = ($('akSearch').value || '').trim().toLowerCase();
    const all = loadQA();
    const list = all.filter(x => !q || x.q.toLowerCase().includes(q) || String(x.a).toLowerCase().includes(q));
    $('akCnt').textContent = all.length ? '(' + all.length + ')' : '';
    if (!all.length) { el.innerHTML = '<div class="kq-empty">Belum ada. Tekan Simpan di bawah jawaban, atau nyalakan "simpan otomatis".</div>'; return; }
    if (!list.length) { el.innerHTML = '<div class="kq-empty">Tidak ketemu.</div>'; return; }
    el.innerHTML = list.map(x => `<details class="kq-item"><summary><span class="t">${esc(x.q)}</span><span class="m">${fmtDate(x.ts)}${x.scope ? ' · Bab ' + esc(x.scope) : ''}</span></summary>
      <div class="b"><div class="kq-a">${md(x.a)}</div>${refsHtml(x.refs)}
      <div class="kq-act"><button data-a="reuse" data-id="${esc(x.id)}">Tanya lagi</button><button data-a="copy" data-id="${esc(x.id)}">Salin</button><button data-a="del" data-id="${esc(x.id)}">Hapus</button></div></div></details>`).join('');
  }
  function toggleSave() {
    if (!CUR) return;
    let a = loadQA();
    if (CUR.id && a.some(x => x.id === CUR.id)) { a = a.filter(x => x.id !== CUR.id); CUR.id = null; }
    else {
      const dup = a.find(x => x.q.trim().toLowerCase() === CUR.q.trim().toLowerCase());
      if (dup) { Object.assign(dup, { a: CUR.a, refs: CUR.refs, scope: CUR.scope, ts: Date.now() }); CUR.id = dup.id; }
      else { CUR.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5); a.unshift({ id: CUR.id, q: CUR.q, a: CUR.a, refs: CUR.refs, scope: CUR.scope, ts: Date.now() }); }
    }
    storeQA(a); renderAns(); renderList();
  }
  function copyText(t, btn) {
    const done = () => { if (btn) { const o = btn.textContent; btn.textContent = 'Tersalin ✓'; setTimeout(() => btn.textContent = o, 1400); } };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, done); else done();
  }
  function copyAns(btn) { if (CUR) copyText(CUR.q + '\n\n' + CUR.a, btn); }

  async function ask() {
    if (BUSY) return;
    const q = ($('akQ').value || '').trim(), err = $('akErr');
    err.hidden = true;
    if (!q) { err.textContent = 'Tulis pertanyaanmu dulu.'; err.hidden = false; return; }
    if (needKey()) { err.innerHTML = 'Belum ada API key. Isi dulu di Pengaturan AI di bagian atas halaman ini.'; err.hidden = false; return; }
    const scope = $('akScope').value, ctx = pick(q, scope), go = $('akGo');
    BUSY = true; go.disabled = true; go.textContent = 'Mencari di buku…';
    $('akAns').innerHTML = '<div class="kq-empty">Menyusun jawaban…</div>';
    try {
      const out = await callRetry([
        { role: 'system', content: SYS },
        { role: 'user', content: `KUTIPAN BUKU:\n${ctx.text || '(tidak ada kutipan yang cocok)'}\n\nPERTANYAAN: ${q}` }
      ]);
      CUR = { id: null, q, a: String(out).trim(), refs: ctx.refs, scope };
      if (isAuto()) { toggleSave(); } else renderAns();
      renderAns();
      $('akAns').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } catch (e) {
      $('akAns').innerHTML = ''; err.textContent = 'Gagal: ' + aiErr(e); err.hidden = false;
    } finally { BUSY = false; go.disabled = false; go.textContent = 'Tanya AI'; }
  }

  window.initAIKensetsu = mount;
})();

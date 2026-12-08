// page-materi.js — bagian dari NihonReview
// ─────────────────────────────────────────────────────
// MATERI (kamus terpadu) — kotoba, kata kerja, kata sifat, counter dalam satu tempat,
// disaring pakai tombol filter (jenis kata, JLPT, sumber, dan khusus kata kerja: kelompok & 自動詞/他動詞).
// Kata kerja dari Buku otomatis ikut masuk (lihat kamus-core.js).
// ─────────────────────────────────────────────────────
const KAMUS_VISIBLE_SOURCES = new Set(['Kotoba', 'Kata Kerja', 'Kata Sifat', 'Counter']);
let kamusPage = 1;
const KAMUS_PAGE_SIZE = 40;
let kamusFilter = null;

let kamusLastCount = 0;
function initKamusFilters() {
  kamusFilter = createFilterBar(document.getElementById('kamusFilters'), [
    { id: 'jenis', label: 'Jenis kata', options: [['Kata Kerja', 'Kata Kerja'], ['Kotoba', 'Kotoba'], ['Kata Sifat', 'Kata Sifat'], ['Counter', 'Counter']] },
    { id: 'kk', label: 'Kelompok', options: [['1', 'Kelompok I'], ['2', 'Kelompok II'], ['3', 'Kelompok III']], show: () => kamusFilter && kamusFilter.has('jenis', 'Kata Kerja'),
      hiddenHint: () => (kamusFilter && !kamusFilter.has('jenis', 'Kata Sifat')) ? 'Pilih “Kata Kerja” atau “Kata Sifat” pada Jenis kata untuk filter lanjutan (kelompok, 自動詞 / 他動詞, い / な).' : '' },
    { id: 'vt', label: 'Jenis kata kerja', options: [['jidoushi', '自動詞 Jidoushi'], ['tadoushi', '他動詞 Tadoushi'], ['none', 'Belum diberi jenis']], show: () => kamusFilter && kamusFilter.has('jenis', 'Kata Kerja') },
    { id: 'ks', label: 'Jenis kata sifat', options: [['i', 'い (adjektiva-i)'], ['na', 'な (adjektiva-na)']], show: () => kamusFilter && kamusFilter.has('jenis', 'Kata Sifat') },
    { id: 'lv', label: 'JLPT', options: FILTER_LEVEL_OPTIONS },
    { id: 'src', label: 'Sumber', options: [['Materi', 'Materi']].concat(Object.values(BOOKS).map(b => [b.label, b.label])) }
  ], () => renderKamusResults(true), {
    quick: 'jenis',
    countFn: () => kamusLastCount,
    search: { inputId: 'kamusSearchInput', placeholder: 'Cari kana, romaji, kanji, arti, atau n5 / n4…', historyKey: 'materi', onInput: () => renderKamusResults(true) }
  });
  kamusFilter.render();
  // tautan lama / pintasan: materi/?jenis=kata-kerja langsung memilih filter Kata Kerja
  try {
    const j = new URLSearchParams(location.search).get('jenis');
    const map = { 'kata-kerja': 'Kata Kerja', kotoba: 'Kotoba', 'kata-sifat': 'Kata Sifat', counter: 'Counter' };
    if (j && map[j]) kamusFilter.state.jenis.add(map[j]);
  } catch (e) {}
  kamusFilter.render();
  ktInitFromUrl(); ktRenderBar();
}
// nama lama dipertahankan biar halaman lain tidak patah
function renderKamusChips() { if (!kamusFilter) initKamusFilters(); }
function renderKamusLevelChips() {}

function kamusGoPage(p) {
  kamusPage = p;
  renderKamusResults();
  document.getElementById('kamusResults').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function kamusToggleJump(el, totalPages) { pagerToggleJump(el, totalPages, 'kamusGoPage', 'renderKamusResults'); }

function kamusMatches(w, f, q, lvQ) {
  if (f.any('jenis') ? !f.has('jenis', w.source) : !KAMUS_VISIBLE_SOURCES.has(w.source)) return false;
  if (lvQ) { if (String(w.lv) !== lvQ) return false; } else if (!filterLevelMatch(f.state.lv, w.lv)) return false;
  if (f.any('src') && !f.has('src', w.src || 'Materi')) return false;
  if (KT_TEMA.size && !(w.source === 'Kotoba' && (w.src || 'Materi') === 'Materi' && KT_TEMA.has(w.group))) return false;   // tema kotoba (lihat bagian bawah file)
  if (KT_BUKU.size && !(w.source === 'Kotoba' && KT_BUKU.has(w.group))) return false;   // bab/tema buku (lihat bagian bawah file)
  if (f.any('ks') && !(w.source === 'Kata Sifat' && f.has('ks', w.ks))) return false;
  if (f.any('kk') && !(w.source === 'Kata Kerja' && f.has('kk', String(w.kk)))) return false;
  if (f.any('vt')) {
    if (w.source !== 'Kata Kerja') return false;
    const ok = (f.has('vt', 'jidoushi') && vbTypeMatches(w.type, 'jidoushi')) || (f.has('vt', 'tadoushi') && vbTypeMatches(w.type, 'tadoushi')) || (f.has('vt', 'none') && !w.type);
    if (!ok) return false;
  }
  if (!q) return true;
  return (w.kana || '').toLowerCase().includes(q) || (w.romaji || '').toLowerCase().includes(q) || (w.kanji || '').includes(q) || (w.arti || '').toLowerCase().includes(q) || (w.group || '').toLowerCase().includes(q) ||
    (w.masu && ((w.masu.kana || '').includes(q) || (w.masu.romaji || '').toLowerCase().includes(q)));
}

function renderKamusResults(resetPage) {
  buildKamusIndex();
  if (!kamusFilter) initKamusFilters();
  if (resetPage) kamusPage = 1;
  const qEl = document.getElementById('kamusSearchInput');
  let q = qEl ? qEl.value.trim().toLowerCase() : '';
  // ketik "n5" / "n4" / ... di kolom cari = pintasan buat filter level
  let lvQ = '';
  const lvQuery = q.match(/^n([1-5])$/);
  if (lvQuery) { lvQ = lvQuery[1]; q = ''; }
  const filtered = KAMUS_ALL.filter(w => kamusMatches(w, kamusFilter, q, lvQ));
  kamusLastCount = filtered.length;
  kamusFilter.refreshCount();

  const totalPages = Math.max(1, Math.ceil(filtered.length / KAMUS_PAGE_SIZE));
  if (kamusPage > totalPages) kamusPage = totalPages;
  const start = (kamusPage - 1) * KAMUS_PAGE_SIZE;
  const pageItems = filtered.slice(start, start + KAMUS_PAGE_SIZE);

  const countEl = document.getElementById('kamusCount');
  if (countEl) countEl.innerHTML = `<span>HASIL</span><span>${filtered.length} entri</span>`;
  const el = document.getElementById('kamusResults');
  if (!el) return;
  if (!filtered.length) { el.innerHTML = `<div class="kamus-empty">Gak ketemu. Coba kata kunci atau filter lain.</div>`; return; }
  el.innerHTML = kamusItemsHtml(pageItems) + pagerHtml(kamusPage, totalPages, 'kamusGoPage', 'kamusToggleJump');
  bindKamusItemClicks(el);
}

// ─────────────────────────────────────────────────────
// JELAJAHI — pilih dari daftar, bukan cari satu-satu. Tiga pintu, satu lembar:
//   Tema       : 77 tema kotoba materi (Hewan, Makanan, Waktu, …)
//   Kata kerja : kelompok I/II/III, 自動詞/他動詞, dan sumber
//   Buku       : kotoba tiap kyoukasho (Buku Modul, Irodori, Irodori A2, SSW Kensetsu) per bab dan tema
// Pilihan memakai filter yang sama dengan hasil pencarian, jadi bisa digabung dengan kolom cari dan JLPT.
// ─────────────────────────────────────────────────────
const KT_TEMA = new Set(), KT_BUKU = new Set();
let ktList = null, ktBk = null, ktSort = 'asli', ktMode = 'tema', ktBook = null;
const ktEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ktMono = n => (String(n).trim().charAt(0) || '?').toUpperCase();   // huruf pertama sebagai penanda kartu
const KT_ROMAN = { '1': 'I', '2': 'II', '3': 'III' };
const KT_TITLES = { tema: 'Tema kotoba', kk: 'Kata kerja', buku: 'Buku dan bab' };
const KT_HINTS = { tema: 'Cari tema… (mis. makanan, waktu)', kk: 'Cari kelompok atau sumber…', buku: 'Cari bab atau tema di buku ini…' };

// ── data ──
function ktBuildList() {   // tema kotoba materi
  if (ktList) return ktList;
  buildKamusIndex();
  const m = new Map();
  KAMUS_ALL.forEach(w => { if (w.source === 'Kotoba' && (w.src || 'Materi') === 'Materi' && w.group) m.set(w.group, (m.get(w.group) || 0) + 1); });
  ktList = Array.from(m, ([name, n], i) => ({ name, n, i }));
  return ktList;
}
function ktBukuData() {    // [{ src, n, babs:[{ bab, n, items:[{ group, name, n }] }] }]
  if (ktBk) return ktBk;
  buildKamusIndex();
  const books = new Map();
  KAMUS_ALL.forEach(w => {
    if (w.source !== 'Kotoba' || !w.src || w.src === 'Materi' || !w.group) return;
    const seg = w.group.split(' · ');
    if (seg.length < 3) return;
    const b = books.get(w.src) || (books.set(w.src, { src: w.src, n: 0, babs: new Map() }), books.get(w.src));
    const bab = b.babs.get(seg[1]) || (b.babs.set(seg[1], { bab: seg[1], n: 0, items: new Map() }), b.babs.get(seg[1]));
    const it = bab.items.get(w.group) || (bab.items.set(w.group, { group: w.group, name: seg.slice(2).join(' · '), n: 0 }), bab.items.get(w.group));
    it.n++; bab.n++; b.n++;
  });
  const num = s => parseInt((String(s).match(/\d+/) || [0])[0], 10);
  ktBk = Array.from(books.values()).map(b => ({ src: b.src, n: b.n, babs: Array.from(b.babs.values()).sort((x, y) => num(x.bab) - num(y.bab)).map(x => ({ bab: x.bab, n: x.n, items: Array.from(x.items.values()) })) }));
  return ktBk;
}
function ktKkData() {      // bagian-bagian untuk kata kerja; tiap item = satu nilai di filter yang sudah ada
  buildKamusIndex();
  const kk = KAMUS_ALL.filter(w => w.source === 'Kata Kerja'), cnt = fn => kk.filter(fn).length;
  const srcs = [['Materi', 'Materi']].concat(Object.values(BOOKS).map(b => [b.label, b.label]));
  return [
    { id: 'kk', title: 'Kelompok', items: [['1', 'Kelompok I'], ['2', 'Kelompok II'], ['3', 'Kelompok III']].map(([k, l]) => ({ key: k, name: l, n: cnt(w => String(w.kk) === k) })) },
    { id: 'vt', title: '自動詞 / 他動詞', items: [['jidoushi', '自動詞 Jidoushi'], ['tadoushi', '他動詞 Tadoushi'], ['none', 'Belum diberi jenis']].map(([k, l]) => ({ key: k, name: l, n: cnt(w => k === 'none' ? !w.type : vbTypeMatches(w.type, k)) })) },
    { id: 'src', title: 'Sumber', items: srcs.map(([k, l]) => ({ key: k, name: l, n: cnt(w => (w.src || 'Materi') === k) })).filter(x => x.n > 0) }
  ];
}
function ktKkSel() { const s = kamusFilter ? kamusFilter.state : null; return s ? (s.kk.size + s.vt.size) : 0; }
function ktCount(mode) { return mode === 'tema' ? KT_TEMA.size : mode === 'buku' ? KT_BUKU.size : ktKkSel(); }

// ── pilihan ──
function ktSyncJenis(kind) {   // memilih sesuatu = samakan pill "Jenis kata" dan buang filter lanjutan yang tidak relevan
  if (!kamusFilter) return;
  const st = kamusFilter.state;
  st.jenis.clear(); st.jenis.add(kind);
  if (kind === 'Kotoba') { ['kk', 'vt', 'ks', 'src'].forEach(id => st[id] && st[id].clear()); }
  kamusFilter.render();
}
function ktInitFromUrl() {
  try { const t = new URLSearchParams(location.search).get('tema'); if (t && ktBuildList().some(x => x.name === t)) KT_TEMA.add(t); } catch (e) {}
  if (KT_TEMA.size) ktSyncJenis('Kotoba');
}
function ktPick(mode, sec, key) {
  if (mode === 'tema') { KT_BUKU.clear(); if (KT_TEMA.has(key)) KT_TEMA.delete(key); else KT_TEMA.add(key); if (KT_TEMA.size) ktSyncJenis('Kotoba'); }
  else if (mode === 'buku') { KT_TEMA.clear(); if (KT_BUKU.has(key)) KT_BUKU.delete(key); else KT_BUKU.add(key); if (KT_BUKU.size) ktSyncJenis('Kotoba'); }
  else if (kamusFilter) {
    KT_TEMA.clear(); KT_BUKU.clear();
    const set = kamusFilter.state[sec]; if (set.has(key)) set.delete(key); else set.add(key);
    const st = kamusFilter.state; st.jenis.clear(); st.jenis.add('Kata Kerja'); if (st.ks) st.ks.clear(); kamusFilter.render();
  }
}
function ktPickBab(book, bab) {   // pilih / lepas semua tema dalam satu bab
  const b = ktBukuData().find(x => x.src === book), bb = b && b.babs.find(x => x.bab === bab); if (!bb) return;
  const all = bb.items.every(i => KT_BUKU.has(i.group));
  KT_TEMA.clear();
  bb.items.forEach(i => all ? KT_BUKU.delete(i.group) : KT_BUKU.add(i.group));
  if (KT_BUKU.size) ktSyncJenis('Kotoba');
  ktAfter();
}
function ktAfter() { renderKamusResults(true); ktRenderBar(); ktRenderTiles(); }
function ktToggle(name) { ktPick('tema', '', name); ktAfter(); }
function ktTile(el) { ktPick(el.dataset.m, el.dataset.s, el.dataset.k); ktAfter(); }
function ktChipX(el) { ktPick(el.dataset.m, el.dataset.s, el.dataset.k); ktAfter(); }
function ktClearMode() {
  if (ktMode === 'tema') KT_TEMA.clear();
  else if (ktMode === 'buku') KT_BUKU.clear();
  else if (kamusFilter) { kamusFilter.state.kk.clear(); kamusFilter.state.vt.clear(); kamusFilter.state.src.clear(); kamusFilter.render(); }
  ktAfter();
}
function ktClear() { KT_TEMA.clear(); KT_BUKU.clear(); if (kamusFilter) { kamusFilter.state.kk.clear(); kamusFilter.state.vt.clear(); kamusFilter.render(); } ktAfter(); }
function ktSetSort(k) { ktSort = k; ktRenderTiles(); }
function ktSetBook(src) { ktBook = src; ktRenderTiles(); }

// ── tampilan ──
function ktCss() {
  if (document.getElementById('kt-css')) return;
  const st = document.createElement('style'); st.id = 'kt-css';
  st.textContent = '.kt-bar{margin:.2rem 0 .9rem;display:flex;flex-direction:column;gap:.55rem}.kt-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.45rem}' +
    '.kt-open{position:relative;display:flex;flex-direction:column;align-items:center;gap:.15rem;text-align:center;border:1.5px solid var(--border);background:var(--bg2);color:var(--text);border-radius:14px;padding:.65rem .3rem;cursor:pointer;font:inherit;min-width:0}' +
    '.kt-open:hover,.kt-open.has{border-color:var(--accent)}.kt-open-i{font-family:var(--font-display);font-size:1.5rem;line-height:1;color:var(--accent)}.kt-open b{font-size:.82rem}.kt-open small{font-family:var(--font-mono);font-size:.62rem;color:var(--text3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}' +
    '.kt-badge{position:absolute;top:.3rem;right:.4rem;min-width:1.15rem;height:1.15rem;border-radius:999px;background:var(--accent);color:#fff;font-size:.66rem;display:flex;align-items:center;justify-content:center;padding:0 .3rem}' +
    '.kt-sel{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center}' +
    '.kt-chip{border:1.5px solid var(--accent);color:var(--accent);background:transparent;border-radius:999px;padding:.3rem .75rem;font:inherit;font-size:.8rem;cursor:pointer;max-width:100%;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.kt-clear{border:0;background:transparent;color:var(--text3);font:inherit;font-size:.78rem;text-decoration:underline;cursor:pointer;padding:.3rem .4rem}' +
    '.kt-sheet{position:fixed;inset:0;z-index:2000;display:none;background:rgba(0,0,0,.5);align-items:flex-end;justify-content:center}.kt-sheet.show{display:flex}' +
    '.kt-panel{width:100%;max-width:680px;height:88vh;max-height:88vh;display:flex;flex-direction:column;background:var(--bg,#fff);color:var(--text);border:1px solid var(--border);border-radius:20px 20px 0 0;overflow:hidden}' +
    '.kt-head{display:flex;align-items:center;justify-content:space-between;padding:.9rem 1rem .4rem}.kt-head b{font-size:1.05rem}' +
    '.kt-x{border:0;background:var(--bg2);color:var(--text);width:2.1rem;height:2.1rem;border-radius:50%;font-size:1rem;cursor:pointer}' +
    '.kt-tools{padding:0 1rem .6rem;display:flex;flex-direction:column;gap:.5rem}' +
    '.kt-q{width:100%;box-sizing:border-box;border:1.5px solid var(--border);background:var(--bg2);color:var(--text);border-radius:999px;padding:.6rem 1rem;font:inherit;font-size:.9rem}' +
    '.kt-seg{display:flex;gap:.35rem;align-items:center;font-size:.75rem;color:var(--text3);overflow-x:auto}.kt-seg:empty{display:none}.kt-seg button{flex:none;border:1px solid var(--border);background:transparent;color:var(--text);border-radius:999px;padding:.25rem .65rem;font:inherit;font-size:.75rem;cursor:pointer}' +
    '.kt-seg button[aria-pressed="true"]{border-color:var(--accent);color:var(--accent)}' +
    '.kt-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.5rem;overflow-y:auto;padding:.2rem 1rem 1rem;flex:1;align-content:start}' +
    '.kt-sec{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;font-family:var(--font-mono);font-size:.7rem;color:var(--text3);margin-top:.5rem;letter-spacing:.04em}.kt-sec button{border:1px solid var(--border);background:transparent;color:var(--text2);font:inherit;font-size:.68rem;border-radius:999px;padding:.15rem .6rem;cursor:pointer}' +
    '.kt-tile{display:flex;align-items:center;gap:.6rem;text-align:left;border:1.5px solid var(--border);background:var(--bg2);color:var(--text);border-radius:12px;padding:.6rem .7rem;cursor:pointer;min-width:0;font:inherit}' +
    '.kt-tile.on{border-color:var(--accent);color:var(--accent)}' +
    '.kt-ic{flex:none;width:1.9rem;height:1.9rem;border-radius:9px;background:var(--bg3);color:var(--text2);display:flex;align-items:center;justify-content:center;font-family:var(--font-display);font-size:.95rem;font-weight:700;line-height:1}.kt-tile.on .kt-ic{background:var(--accent);color:#fff}.kt-tn{display:flex;flex-direction:column;min-width:0}' +
    '.kt-tn b{font-size:.84rem;font-weight:600;overflow-wrap:anywhere;line-height:1.25}.kt-tn small{font-family:var(--font-mono);font-size:.68rem;color:var(--text3)}' +
    '.kt-empty{grid-column:1/-1;text-align:center;color:var(--text3);padding:2rem 0;font-size:.9rem}' +
    '.kt-foot{display:flex;gap:.6rem;padding:.7rem 1rem calc(.7rem + env(safe-area-inset-bottom,0px));border-top:1px solid var(--border)}' +
    '.kt-foot button{flex:1;border-radius:999px;padding:.7rem;font:inherit;font-size:.9rem;cursor:pointer;border:1.5px solid var(--border);background:transparent;color:var(--text)}' +
    '.kt-foot .kt-ok{flex:2;background:var(--accent);border-color:var(--accent);color:#fff;font-weight:600}';
  document.head.appendChild(st);
}
function ktChips() {
  const out = [];
  KT_TEMA.forEach(n => out.push({ m: 'tema', s: '', k: n, l: n }));
  KT_BUKU.forEach(g => out.push({ m: 'buku', s: '', k: g, l: g }));
  if (kamusFilter) {
    const st = kamusFilter.state, names = {};
    ktKkData().forEach(sec => sec.items.forEach(i => { names[sec.id + ':' + i.key] = i.name; }));
    ['kk', 'vt'].forEach(id => st[id].forEach(k => out.push({ m: 'kk', s: id, k, l: names[id + ':' + k] || k })));
  }
  return out;
}
function ktRenderBar() {
  ktCss();
  const f = document.getElementById('kamusFilters'); if (!f) return;
  let box = document.getElementById('kamusTema');
  if (!box) { box = document.createElement('div'); box.id = 'kamusTema'; f.insertAdjacentElement('afterend', box); }
  const nb = ktBukuData().reduce((a, b) => a + b.babs.length, 0);
  const btn = (m, ic, t, sub) => { const c = ktCount(m); return `<button type="button" class="kt-open${c ? ' has' : ''}" onclick="ktOpen('${m}')">${c ? `<span class="kt-badge">${c}</span>` : ''}<span class="kt-open-i">${ic}</span><b>${t}</b><small>${sub}</small></button>`; };
  const chips = ktChips();
  box.innerHTML = `<div class="kt-bar"><div class="kt-3">${btn('tema', '題', 'Tema', ktBuildList().length + ' tema')}${btn('kk', '動', 'Kata kerja', 'kelompok · jenis')}${btn('buku', '本', 'Buku', nb + ' bab')}</div>
    ${chips.length ? `<div class="kt-sel">${chips.map(c => `<button type="button" class="kt-chip" data-m="${c.m}" data-s="${c.s}" data-k="${ktEsc(c.k)}" onclick="ktChipX(this)" title="${ktEsc(c.l)}">${ktEsc(c.l)} ✕</button>`).join('')}<button type="button" class="kt-clear" onclick="ktClear()">Hapus semua</button></div>` : ''}</div>`;
}
function ktOpen(mode) {
  ktCss();
  ktMode = mode || ktMode;
  if (ktMode === 'buku' && !ktBook) ktBook = (ktBukuData()[0] || {}).src || null;
  let sh = document.getElementById('ktSheet');
  if (!sh) {
    sh = document.createElement('div'); sh.id = 'ktSheet'; sh.className = 'kt-sheet';
    sh.addEventListener('click', e => { if (e.target === sh) ktClose(); });
    document.body.appendChild(sh);
  }
  sh.innerHTML = `<div class="kt-panel" role="dialog" aria-label="${KT_TITLES[ktMode]}">
    <div class="kt-head"><b>${KT_TITLES[ktMode]}</b><button type="button" class="kt-x" onclick="ktClose()" aria-label="Tutup">✕</button></div>
    <div class="kt-tools">
      <input type="search" id="ktQ" class="kt-q" placeholder="${KT_HINTS[ktMode]}" oninput="ktRenderTiles()" autocomplete="off">
      <div class="kt-seg" id="ktSeg"></div>
    </div>
    <div class="kt-grid" id="ktGrid"></div>
    <div class="kt-foot"><button type="button" onclick="ktClearMode()">Hapus pilihan</button><button type="button" class="kt-ok" id="ktOk" onclick="ktClose()"></button></div>
  </div>`;
  sh.classList.add('show'); document.body.style.overflow = 'hidden';
  ktRenderTiles();
}
function ktClose() { const sh = document.getElementById('ktSheet'); if (sh) sh.classList.remove('show'); document.body.style.overflow = ''; }
function ktTileHtml(mode, sec, key, icon, name, sub, on) {
  return `<button type="button" class="kt-tile${on ? ' on' : ''}" data-m="${mode}" data-s="${sec}" data-k="${ktEsc(key)}" onclick="ktTile(this)"><span class="kt-ic">${icon}</span><span class="kt-tn"><b>${ktEsc(name)}</b><small>${sub}${on ? ' · ✓' : ''}</small></span></button>`;
}
function ktRenderTiles() {
  const grid = document.getElementById('ktGrid'); if (!grid) return;
  const qEl = document.getElementById('ktQ'), q = qEl ? qEl.value.trim().toLowerCase() : '';
  const seg = document.getElementById('ktSeg'); let html = '';
  if (ktMode === 'tema') {
    let items = ktBuildList().filter(x => !q || x.name.toLowerCase().includes(q));
    if (ktSort === 'banyak') items = items.slice().sort((a, b) => b.n - a.n || a.i - b.i);
    else if (ktSort === 'az') items = items.slice().sort((a, b) => a.name.localeCompare(b.name, 'id'));
    html = items.map(x => ktTileHtml('tema', '', x.name, ktMono(x.name), x.name, x.n + ' kata', KT_TEMA.has(x.name))).join('');
    if (seg) seg.innerHTML = '<span>Urut:</span>' + [['asli', 'Asli'], ['banyak', 'Terbanyak'], ['az', 'A–Z']].map(([k, l]) => `<button type="button" aria-pressed="${ktSort === k}" onclick="ktSetSort('${k}')">${l}</button>`).join('');
  } else if (ktMode === 'kk') {
    ktKkData().forEach(sec => {
      const items = sec.items.filter(i => !q || i.name.toLowerCase().includes(q) || sec.title.toLowerCase().includes(q));
      if (!items.length) return;
      html += `<div class="kt-sec"><span>${ktEsc(sec.title)}</span></div>` + items.map(i => ktTileHtml('kk', sec.id, i.key, sec.id === 'kk' ? (KT_ROMAN[i.key] || '?') : sec.id === 'vt' ? ({ jidoushi: '自', tadoushi: '他' }[i.key] || '–') : ktMono(i.name), i.name, i.n + ' kata kerja', kamusFilter.state[sec.id].has(i.key))).join('');
    });
    if (seg) seg.innerHTML = '';
  } else {
    const books = ktBukuData();
    if (seg) seg.innerHTML = books.map(b => `<button type="button" aria-pressed="${b.src === ktBook}" onclick="ktSetBook(this.dataset.b)" data-b="${ktEsc(b.src)}">${ktEsc(b.src)} · ${b.n}</button>`).join('');
    const b = books.find(x => x.src === ktBook) || books[0];
    if (b) b.babs.forEach(bab => {
      const items = bab.items.filter(i => !q || i.name.toLowerCase().includes(q) || bab.bab.toLowerCase().includes(q));
      if (!items.length) return;
      const all = bab.items.every(i => KT_BUKU.has(i.group));
      html += `<div class="kt-sec"><span>${ktEsc(bab.bab)} · ${bab.n} kata</span><button type="button" data-b="${ktEsc(b.src)}" data-bab="${ktEsc(bab.bab)}" onclick="ktPickBab(this.dataset.b,this.dataset.bab)">${all ? 'Lepas semua' : 'Pilih semua'}</button></div>` +
        items.map(i => ktTileHtml('buku', '', i.group, (bab.bab.match(/\d+/) || ['•'])[0], i.name, i.n + ' kata', KT_BUKU.has(i.group))).join('');
    });
  }
  grid.innerHTML = html || '<div class="kt-empty">Tidak ketemu.</div>';
  const ok = document.getElementById('ktOk');
  if (ok) ok.textContent = ktChips().length ? `Lihat ${kamusLastCount} hasil` : 'Tutup';
}

// page-materi.js — bagian dari NihonReview
// ─────────────────────────────────────────────────────
// MATERI (kamus terpadu) — kotoba, kata kerja, kata sifat, counter dalam satu tempat.
// Tidak ada lagi tombol filter / pill jenis kata: memilih dilakukan lewat ENAM KOTAK di bawah kolom cari
//   Tema · Kata kerja · Kata sifat · Counter · Buku · Level JLPT   (lihat bagian JELAJAHI di bawah file ini).
// Kata kerja dari Buku otomatis ikut masuk (lihat kamus-core.js).
// ─────────────────────────────────────────────────────
const KAMUS_VISIBLE_SOURCES = new Set(['Kotoba', 'Kata Kerja', 'Kata Sifat', 'Counter']);
let kamusPage = 1;
const KAMUS_PAGE_SIZE = 40;
let kamusFilter = null;   // sekarang cuma bar pencarian (kolom cari + riwayat); tidak ada grup filter

let kamusLastCount = 0;
function initKamusFilters() {
  kamusFilter = createFilterBar(document.getElementById('kamusFilters'), [], () => renderKamusResults(true), {
    countFn: () => kamusLastCount,
    search: { inputId: 'kamusSearchInput', placeholder: 'Cari kana, romaji, kanji, arti, atau n5 / n4…', historyKey: 'materi', onInput: () => renderKamusResults(true) }
  });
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

// Aturan gabungan: kotak kategori (Tema, Buku, Kata kerja, Kata sifat, Counter) saling MENAMBAH (hasilnya gabungan semua pilihan);
// kotak Level JLPT MENYEMPITKAN hasil dari semua kategori. Tanpa pilihan kategori = semua kategori tampil.
function ktAnyClause() { return !!(KT_TEMA.size || KT_BUKU.size || KT_KS.size || KT_CT.size || KT_KK.size || KT_VT.size || KT_SRC.size); }
function ktClauseMatch(w) {
  if (KT_TEMA.size && w.source === 'Kotoba' && (w.src || 'Materi') === 'Materi' && KT_TEMA.has(w.group)) return true;   // tema kotoba
  if (KT_BUKU.size && w.source === 'Kotoba' && KT_BUKU.has(w.group)) return true;                                       // bab/tema buku
  if (KT_KS.size && w.source === 'Kata Sifat' && KT_KS.has(w.ks)) return true;                                          // kata sifat い / な
  if (KT_CT.size && w.source === 'Counter' && KT_CT.has(w.group)) return true;                                          // counter
  if ((KT_KK.size || KT_VT.size || KT_SRC.size) && w.source === 'Kata Kerja') {                                          // kata kerja (kelompok, jenis, sumber saling menyempitkan)
    if (KT_KK.size && !KT_KK.has(String(w.kk))) return false;
    if (KT_SRC.size && !KT_SRC.has(w.src || 'Materi')) return false;
    if (KT_VT.size) return (KT_VT.has('jidoushi') && vbTypeMatches(w.type, 'jidoushi')) || (KT_VT.has('tadoushi') && vbTypeMatches(w.type, 'tadoushi')) || (KT_VT.has('none') && !w.type);
    return true;
  }
  return false;
}
function kamusMatches(w, q, lvQ) {
  if (!KAMUS_VISIBLE_SOURCES.has(w.source)) return false;
  if (lvQ && String(w.lv) !== lvQ) return false;
  if (KT_LV.size && !filterLevelMatch(KT_LV, w.lv)) return false;
  if (ktAnyClause() && !ktClauseMatch(w)) return false;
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
  const filtered = KAMUS_ALL.filter(w => kamusMatches(w, q, lvQ));
  kamusLastCount = filtered.length;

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
// JELAJAHI — pilih dari daftar, bukan cari satu-satu. Enam kotak, satu lembar tiap kotak:
//   Tema        : tema kotoba materi (Hewan, Makanan, Waktu, …)
//   Kata kerja  : kelompok I/II/III, 自動詞/他動詞, dan sumber
//   Kata sifat  : い (adjektiva-i) dan な (adjektiva-na)
//   Counter     : kelompok kata bantu bilangan (〜にん, 〜まい, …)
//   Buku        : kotoba tiap buku (Buku Modul, Irodori, Irodori A2, SSW Kensetsu) per bab dan tema
//   Level JLPT  : N5 … N1 dan tanpa level
// Setiap lembar punya tombol "Pilih semua". Semua kotak bisa dipakai BERSAMAAN: Tema + Kata sifat + Counter dst. digabung;
// Level JLPT menyempitkan hasil gabungan itu. Bisa juga digabung dengan kolom cari (ketik n5 / n4 untuk pintasan level).
// ─────────────────────────────────────────────────────
const KT_TEMA = new Set(), KT_BUKU = new Set(), KT_KK = new Set(), KT_VT = new Set(), KT_SRC = new Set(), KT_KS = new Set(), KT_CT = new Set(), KT_LV = new Set();
const KT_SETS = { tema: KT_TEMA, buku: KT_BUKU, kk: KT_KK, vt: KT_VT, src: KT_SRC, ks: KT_KS, ct: KT_CT, lv: KT_LV };   // id bagian → set pilihannya
const KT_MODE_SETS = { tema: ['tema'], buku: ['buku'], kk: ['kk', 'vt', 'src'], ks: ['ks'], ct: ['ct'], lv: ['lv'] };       // kotak → id bagian miliknya
let ktList = null, ktBk = null, ktSort = 'asli', ktMode = 'tema', ktBook = null;
const ktEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ktMono = n => (String(n).trim().charAt(0) || '?').toUpperCase();   // huruf pertama sebagai penanda kartu
const KT_ROMAN = { '1': 'I', '2': 'II', '3': 'III' };
const KT_TITLES = { tema: 'Tema kotoba', kk: 'Kata kerja', ks: 'Kata sifat', ct: 'Counter', buku: 'Buku dan bab', lv: 'Level JLPT' };
const KT_HINTS = { tema: 'Cari tema… (mis. makanan, waktu)', kk: 'Cari kelompok atau sumber…', ks: 'Cari jenis kata sifat…', ct: 'Cari counter… (mis. orang, lembar)', lv: 'Cari level…', buku: 'Cari bab atau tema di buku ini…' };
const KT_NOUN = { tema: 'tema', buku: 'tema buku', kk: 'pilihan', vt: 'pilihan', src: 'sumber', ks: 'pilihan', ct: 'counter', lv: 'level' };
const ktSetFor = (m, s) => KT_SETS[s || m];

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
function ktBookKeys(b) { return b ? b.babs.reduce((a, bab) => a.concat(bab.items.map(i => i.group)), []) : []; }   // semua tema dalam satu buku
function ktSections(mode) {   // bagian-bagian untuk kotak kata kerja / kata sifat; tiap item = satu nilai di set pilihan
  buildKamusIndex();
  if (mode === 'ks') {
    const ks = KAMUS_ALL.filter(w => w.source === 'Kata Sifat'), cnt = k => ks.filter(w => w.ks === k).length;
    return [{ id: 'ks', title: 'Jenis', items: [['i', 'い (adjektiva-i)', 'い'], ['na', 'な (adjektiva-na)', 'な']].map(([k, l, ic]) => ({ key: k, name: l, icon: ic, n: cnt(k) })) }];
  }
  if (mode === 'ct') {
    const m = new Map();
    KAMUS_ALL.forEach(w => { if (w.source === 'Counter') m.set(w.group, (m.get(w.group) || 0) + 1); });
    return [{ id: 'ct', title: 'Kelompok counter', items: Array.from(m, ([g, n]) => ({ key: g, name: g, icon: g.replace(/^〜/, '').charAt(0) || '数', n })) }];
  }
  if (mode === 'lv') {
    const vis = KAMUS_ALL.filter(w => KAMUS_VISIBLE_SOURCES.has(w.source));
    return [{ id: 'lv', title: 'Level JLPT', items: FILTER_LEVEL_OPTIONS.map(([k, l]) => ({ key: k, name: l, icon: k === 'none' ? '–' : k, n: vis.filter(w => k === 'none' ? !w.lv : String(w.lv) === k).length })) }];
  }
  const kk = KAMUS_ALL.filter(w => w.source === 'Kata Kerja'), cnt = fn => kk.filter(fn).length;
  const srcs = [['Materi', 'Materi']].concat(Object.values(BOOKS).map(b => [b.label, b.label]));
  return [
    { id: 'kk', title: 'Kelompok', items: [['1', 'Kelompok I'], ['2', 'Kelompok II'], ['3', 'Kelompok III']].map(([k, l]) => ({ key: k, name: l, icon: KT_ROMAN[k], n: cnt(w => String(w.kk) === k) })) },
    { id: 'vt', title: '自動詞 / 他動詞', items: [['jidoushi', '自動詞 Jidoushi', '自'], ['tadoushi', '他動詞 Tadoushi', '他'], ['none', 'Belum diberi jenis', '–']].map(([k, l, ic]) => ({ key: k, name: l, icon: ic, n: cnt(w => k === 'none' ? !w.type : vbTypeMatches(w.type, k)) })) },
    { id: 'src', title: 'Sumber', items: srcs.map(([k, l]) => ({ key: k, name: l, icon: ktMono(l), n: cnt(w => (w.src || 'Materi') === k) })).filter(x => x.n > 0) }
  ];
}
function ktCount(mode) { return KT_MODE_SETS[mode].reduce((a, id) => a + KT_SETS[id].size, 0); }
function ktSubFor(mode) {
  if (mode === 'tema') return ktBuildList().length + ' tema';
  if (mode === 'kk') return 'kelompok · jenis';
  if (mode === 'ks') return 'い · な';
  if (mode === 'ct') return ktSections('ct')[0].items.length + ' kelompok';
  if (mode === 'lv') return 'N5 – N1';
  return ktBukuData().reduce((a, b) => a + b.babs.length, 0) + ' bab';
}

// ── pilihan ──
function ktInitFromUrl() {
  try {
    const q = new URLSearchParams(location.search);
    const t = q.get('tema'); if (t && ktBuildList().some(x => x.name === t)) KT_TEMA.add(t);
    // tautan lama: materi/?jenis=kata-kerja atau kata-sifat → langsung memilih semuanya
    const j = q.get('jenis');
    if (j === 'kata-kerja') ['1', '2', '3'].forEach(k => KT_KK.add(k));
    else if (j === 'kata-sifat') ['i', 'na'].forEach(k => KT_KS.add(k));
    else if (j === 'counter') ktSections('ct')[0].items.forEach(i => KT_CT.add(i.key));
  } catch (e) {}
}
function ktPick(mode, sec, key) {
  const set = ktSetFor(mode, sec);
  if (set.has(key)) set.delete(key); else set.add(key);
}
function ktToggleMany(set, keys) {   // semua sudah terpilih → lepas semuanya; selain itu → pilih semuanya
  const all = keys.length > 0 && keys.every(k => set.has(k));
  keys.forEach(k => all ? set.delete(k) : set.add(k));
}
function ktAllKeys(mode, sec, q) {   // kunci yang dicakup tombol "Pilih semua" (mengikuti kata di kolom cari lembar)
  if (mode === 'tema') return ktBuildList().filter(x => !q || x.name.toLowerCase().includes(q)).map(x => x.name);
  if (mode === 'buku') return ktBookKeys(ktBukuData().find(x => x.src === ktBook));   // satu buku utuh, tidak terpengaruh kolom cari
  const s = ktSections(mode).find(x => x.id === sec);
  return s ? s.items.filter(i => !q || i.name.toLowerCase().includes(q) || s.title.toLowerCase().includes(q)).map(i => i.key) : [];
}
function ktAll(el) {   // tombol "Pilih semua" (tema / kata kerja / kata sifat / satu buku)
  const m = el.dataset.m, s = el.dataset.s || '';
  const qEl = document.getElementById('ktQ'), q = qEl ? qEl.value.trim().toLowerCase() : '';
  ktToggleMany(ktSetFor(m, s), ktAllKeys(m, s, q));
  ktAfter();
}
function ktPickBab(book, bab) {   // pilih / lepas semua tema dalam satu bab
  const b = ktBukuData().find(x => x.src === book), bb = b && b.babs.find(x => x.bab === bab); if (!bb) return;
  ktToggleMany(KT_BUKU, bb.items.map(i => i.group));
  ktAfter();
}
function ktAfter() { renderKamusResults(true); ktRenderBar(); ktRenderTiles(); }
function ktTile(el) { ktPick(el.dataset.m, el.dataset.s, el.dataset.k); ktAfter(); }
function ktChipX(el) {
  const set = ktSetFor(el.dataset.m, el.dataset.s);
  if (el.dataset.k === '__all') set.clear(); else if (set.has(el.dataset.k)) set.delete(el.dataset.k);
  ktAfter();
}
function ktClearMode() { KT_MODE_SETS[ktMode].forEach(id => KT_SETS[id].clear()); ktAfter(); }
function ktClear() { Object.values(KT_SETS).forEach(s => s.clear()); ktAfter(); }
function ktSetSort(k) { ktSort = k; ktRenderTiles(); }
function ktSetBook(src) { ktBook = src; ktRenderTiles(); }

// ── tampilan ──
function ktCss() {
  if (document.getElementById('kt-css')) return;
  const st = document.createElement('style'); st.id = 'kt-css';
  st.textContent = '.kt-bar{margin:.2rem 0 .9rem;display:flex;flex-direction:column;gap:.55rem}.kt-6{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.45rem}' +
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
    '.kt-sec{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:.5rem;font-family:var(--font-mono);font-size:.7rem;color:var(--text3);margin-top:.5rem;letter-spacing:.04em}.kt-sec button{flex:none;border:1px solid var(--border);background:transparent;color:var(--text2);font:inherit;font-size:.68rem;border-radius:999px;padding:.15rem .6rem;cursor:pointer}' +
    '.kt-sec button.all{border-color:var(--accent);color:var(--accent)}' +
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
function ktChips() {   // chip pilihan aktif; kalau satu kelompok pilihan > 6, diringkas jadi satu chip
  const out = [];
  const names = {};
  ['kk', 'ks', 'ct', 'lv'].forEach(m => ktSections(m).forEach(sec => sec.items.forEach(i => { names[sec.id + ':' + i.key] = i.name; })));
  const total = { tema: ktBuildList().length, buku: ktBukuData().reduce((a, b) => a + ktBookKeys(b).length, 0), ct: ktSections('ct')[0].items.length };
  [['tema', ''], ['buku', ''], ['kk', 'kk'], ['kk', 'vt'], ['kk', 'src'], ['ks', 'ks'], ['ct', 'ct'], ['lv', 'lv']].forEach(([m, s]) => {
    const set = ktSetFor(m, s); if (!set.size) return;
    if (set.size > 6) {
      const noun = KT_NOUN[s || m];
      out.push({ m, s, k: '__all', l: (total[m] && set.size === total[m] ? 'Semua ' + noun : set.size + ' ' + noun + ' dipilih') });
    } else set.forEach(k => out.push({ m, s, k, l: names[(s || m) + ':' + k] || k }));
  });
  return out;
}
function ktRenderBar() {
  ktCss();
  const f = document.getElementById('kamusFilters'); if (!f) return;
  let box = document.getElementById('kamusTema');
  if (!box) { box = document.createElement('div'); box.id = 'kamusTema'; f.insertAdjacentElement('afterend', box); }
  const btn = (m, ic, t) => { const c = ktCount(m); return `<button type="button" class="kt-open${c ? ' has' : ''}" onclick="ktOpen('${m}')">${c ? `<span class="kt-badge">${c}</span>` : ''}<span class="kt-open-i">${ic}</span><b>${t}</b><small>${ktSubFor(m)}</small></button>`; };
  const chips = ktChips();
  box.innerHTML = `<div class="kt-bar"><div class="kt-6">${btn('tema', '題', 'Tema')}${btn('kk', '動', 'Kata kerja')}${btn('ks', '形', 'Kata sifat')}${btn('ct', '数', 'Counter')}${btn('buku', '本', 'Buku')}${btn('lv', '級', 'Level JLPT')}</div>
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
function ktSecHtml(label, mode, sec, onclick, allOn, onLabel, offLabel, extra) {   // baris judul bagian + tombol Pilih semua
  return `<div class="kt-sec"><span>${ktEsc(label)}</span><button type="button" class="${allOn ? '' : 'all'}" data-m="${mode}" data-s="${sec}"${extra || ''} onclick="${onclick}">${allOn ? offLabel : onLabel}</button></div>`;
}
function ktRenderTiles() {
  const grid = document.getElementById('ktGrid'); if (!grid) return;
  const qEl = document.getElementById('ktQ'), q = qEl ? qEl.value.trim().toLowerCase() : '';
  const seg = document.getElementById('ktSeg'); let html = '';
  if (ktMode === 'tema') {
    let items = ktBuildList().filter(x => !q || x.name.toLowerCase().includes(q));
    if (ktSort === 'banyak') items = items.slice().sort((a, b) => b.n - a.n || a.i - b.i);
    else if (ktSort === 'az') items = items.slice().sort((a, b) => a.name.localeCompare(b.name, 'id'));
    if (items.length) html += ktSecHtml(items.length + ' tema', 'tema', '', 'ktAll(this)', items.every(x => KT_TEMA.has(x.name)), 'Pilih semua', 'Lepas semua');
    html += items.map(x => ktTileHtml('tema', '', x.name, ktMono(x.name), x.name, x.n + ' kata', KT_TEMA.has(x.name))).join('');
    if (seg) seg.innerHTML = '<span>Urut:</span>' + [['asli', 'Asli'], ['banyak', 'Terbanyak'], ['az', 'A–Z']].map(([k, l]) => `<button type="button" aria-pressed="${ktSort === k}" onclick="ktSetSort('${k}')">${l}</button>`).join('');
  } else if (ktMode !== 'buku') {   // kata kerja, kata sifat, counter, level
    const noun = { kk: 'kata kerja', ks: 'kata sifat', ct: 'kata', lv: 'kata' }[ktMode];
    ktSections(ktMode).forEach(sec => {
      const items = sec.items.filter(i => !q || i.name.toLowerCase().includes(q) || sec.title.toLowerCase().includes(q));
      if (!items.length) return;
      html += ktSecHtml(sec.title, ktMode, sec.id, 'ktAll(this)', items.every(i => KT_SETS[sec.id].has(i.key)), 'Pilih semua', 'Lepas semua') +
        items.map(i => ktTileHtml(ktMode, sec.id, i.key, i.icon || ktMono(i.name), i.name, i.n + ' ' + noun, KT_SETS[sec.id].has(i.key))).join('');
    });
    if (seg) seg.innerHTML = '';
  } else {
    const books = ktBukuData();
    if (seg) seg.innerHTML = books.map(b => `<button type="button" aria-pressed="${b.src === ktBook}" onclick="ktSetBook(this.dataset.b)" data-b="${ktEsc(b.src)}">${ktEsc(b.src)} · ${b.n}</button>`).join('');
    const b = books.find(x => x.src === ktBook) || books[0];
    if (b) {
      const keys = ktBookKeys(b), allBook = keys.length > 0 && keys.every(k => KT_BUKU.has(k));
      html += ktSecHtml('Seluruh ' + b.src + ' · ' + b.n + ' kata', 'buku', '', 'ktAll(this)', allBook, 'Pilih semua buku', 'Lepas semua buku');
      b.babs.forEach(bab => {
        const items = bab.items.filter(i => !q || i.name.toLowerCase().includes(q) || bab.bab.toLowerCase().includes(q));
        if (!items.length) return;
        const all = bab.items.every(i => KT_BUKU.has(i.group));
        html += ktSecHtml(bab.bab + ' · ' + bab.n + ' kata', 'buku', '', 'ktPickBab(this.dataset.b,this.dataset.bab)', all, 'Pilih semua', 'Lepas semua', ` data-b="${ktEsc(b.src)}" data-bab="${ktEsc(bab.bab)}"`) +
          items.map(i => ktTileHtml('buku', '', i.group, (bab.bab.match(/\d+/) || ['•'])[0], i.name, i.n + ' kata', KT_BUKU.has(i.group))).join('');
      });
    }
  }
  grid.innerHTML = html || '<div class="kt-empty">Tidak ketemu.</div>';
  const ok = document.getElementById('ktOk');
  if (ok) ok.textContent = ktChips().length ? `Lihat ${kamusLastCount} hasil` : 'Tutup';
}

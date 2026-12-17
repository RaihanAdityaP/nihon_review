// page-moji.js — bagian dari NihonReview
// ─────────────────────────────────────────────────────
// MOJI — halaman sendiri (Hiragana / Katakana / Kanji dalam satu halaman, dipisah lewat tab).
// Hiragana & Katakana tampil sebagai TABEL kana (baris a-i-u-e-o); kalau sedang mencari,
// atau di tab Kanji, tampil sebagai daftar. Tab Kanji punya kotak filter ala Materi (Sumber · Tema).
// ─────────────────────────────────────────────────────
const MOJI_TABS = [
  { key: 'hiragana', label: 'Hiragana' },
  { key: 'katakana', label: 'Katakana' },
  { key: 'kanji',    label: 'Kanji' }
];
const MOJI_SOURCE = { hiragana: 'Hiragana', katakana: 'Katakana', kanji: 'Kanji' };
let mojiActiveTab = 'hiragana';
let mojiPage = 1;
const MOJI_PAGE_SIZE = 40;
let mojiFilter = null;   // kolom cari + riwayat
let mojiTF = null;       // kotak filter (khusus tab Kanji)
let mojiLastCount = 0;

function mojiKanjiSources() {
  const n = {};
  KANJI.forEach(k => { const s = k.sumber || 'modul'; n[s] = (n[s] || 0) + 1; });
  const names = { modul: 'Modul (Hari)', irodori: 'Irodori' };
  return Object.keys(n).map(s => ({ key: s, name: names[s] || s, sub: n[s] + ' kanji' }));
}
function mojiKanjiTemas() {
  const order = [], cnt = {};
  KANJI.forEach(k => { if (!k.tema) return; if (!(k.tema in cnt)) { cnt[k.tema] = 0; order.push(k.tema); } cnt[k.tema]++; });
  return order.map(t => ({ key: t, name: t, sub: cnt[t] + ' kanji' }));
}
function initMojiFilters() {
  mojiFilter = createFilterBar(document.getElementById('mojiFilters'), [], () => renderMojiResults(true), {
    countFn: () => mojiLastCount,
    search: { inputId: 'mojiSearchInput', placeholder: 'Cari karakter, cara baca, atau arti…', historyKey: 'moji', onInput: () => renderMojiResults(true) }
  });
  mojiFilter.render();
  mojiTF = createTileFilter({
    mount: document.getElementById('mojiTiles'),
    cols: 2,
    count: () => mojiLastCount,
    onChange: () => renderMojiResults(true),
    tiles: [
      { id: 'sumber', icon: '本', title: 'Sumber', noun: 'sumber', search: 'Cari sumber…', visible: () => mojiActiveTab === 'kanji',
        sub: () => mojiKanjiSources().length + ' sumber', sections: () => [{ title: 'Sumber kanji', items: mojiKanjiSources() }] },
      { id: 'tema', icon: '題', title: 'Tema', noun: 'tema', search: 'Cari tema kanji…', visible: () => mojiActiveTab === 'kanji',
        sub: () => mojiKanjiTemas().length + ' tema', sections: () => [{ title: 'Tema kanji', items: mojiKanjiTemas() }] }
    ]
  });
  mojiTF.render();
}
function renderMojiTabs() {
  const el = document.getElementById('mojiTabs');
  if (!el) return;
  el.innerHTML = MOJI_TABS.map(t => `<button class="cat-btn${t.key === mojiActiveTab ? ' active' : ''}" onclick="switchMojiTab('${t.key}', this)">${t.label}</button>`).join('');
}
function switchMojiTab(key, btn) {
  mojiActiveTab = key;
  document.querySelectorAll('#mojiTabs .cat-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  if (mojiTF) { mojiTF.get('sumber').clear(); mojiTF.get('tema').clear(); mojiTF.render(); }
  renderMojiResults(true);
}
function mojiGoPage(p) {
  mojiPage = p;
  renderMojiResults();
  document.getElementById('mojiResults').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function mojiToggleJump(el, totalPages) { pagerToggleJump(el, totalPages, 'mojiGoPage', 'renderMojiResults'); }

// ─── TABEL KANA ───
// Kelompok data (H / K di data.js) dipetakan ke bagian tabel lewat namanya.
const MOJI_SECTIONS = [
  { label: 'Dasar · Gojuuon',        grid: true,  test: g => /^(Vokal Dasar|Baris )/.test(g) },
  { label: 'Dakuten & Handakuten',      grid: true,  test: g => /^(Dakuten|Handakuten)/.test(g) },
  { label: 'Kombinasi · Youon',       grid: true,  test: g => /^Combo/.test(g) },
  { label: 'Lainnya',                   grid: false, test: () => true }
];
function mojiRowLabel(g) {
  if (/^Vokal Dasar/.test(g)) return 'A';
  const m = g.match(/^(?:Baris|Dakuten|Handakuten|Combo)\s+(.+)$/);
  return m ? m[1].replace(/\s*\+\s*/, '·') : g;
}
// kolom ditentukan dari huruf vokal terakhir romaji: a i u e o ( "n" di tengah )
function mojiCol(r) {
  const ch = String(r || '').replace(/\*/g, '').slice(-1);
  const v = { a: 0, i: 1, u: 2, e: 3, o: 4, n: 2 }[ch];
  return v === undefined ? -1 : v;
}
function mojiCellHtml(w) {
  const len = Math.min(3, [...w.kana].length);
  return `<button type="button" class="mj-cell l${len}" data-i="${KAMUS_ALL.indexOf(w)}"><span class="mj-k">${w.kana}</span><span class="mj-r">${w.romaji}</span></button>`;
}
function mojiChartHtml(items) {
  const byGroup = new Map();
  items.forEach(w => { if (!byGroup.has(w.group)) byGroup.set(w.group, []); byGroup.get(w.group).push(w); });
  const secs = MOJI_SECTIONS.map(s => ({ s, groups: [] }));
  byGroup.forEach((list, g) => { secs.find(x => x.s.test(g)).groups.push([g, list]); });
  let html = '';
  secs.forEach(({ s, groups }) => {
    if (!groups.length) return;
    html += `<div class="mj-sec">${s.label}</div>`;
    groups.forEach(([g, list]) => {
      if (!s.grid) { html += `<div class="mj-gh">${g}</div><div class="mj-flow">${list.map(mojiCellHtml).join('')}</div>`; return; }
      const cols = list.map(w => mojiCol(w.romaji));
      const ok = cols.every(c => c >= 0) && new Set(cols).size === cols.length;
      const cells = [null, null, null, null, null];
      list.forEach((w, i) => { cells[ok ? cols[i] : i] = w; });
      html += `<div class="mj-row"><div class="mj-rl">${mojiRowLabel(g)}</div>${cells.map(w => w ? mojiCellHtml(w) : '<div class="mj-empty"></div>').join('')}</div>`;
    });
  });
  return html;
}

function renderMojiResults(resetPage) {
  buildKamusIndex();
  if (resetPage) mojiPage = 1;
  const src = MOJI_SOURCE[mojiActiveTab];
  const qEl = document.getElementById('mojiSearchInput');
  const q = qEl ? qEl.value.trim().toLowerCase() : '';
  const isKanji = mojiActiveTab === 'kanji';
  const sumber = mojiTF ? mojiTF.get('sumber') : new Set();
  const tema = mojiTF ? mojiTF.get('tema') : new Set();
  const filtered = KAMUS_ALL.filter(w => {
    if (w.source !== src) return false;
    if (isKanji && sumber.size && !sumber.has(w.sumber)) return false;
    if (isKanji && tema.size && !tema.has(w.group)) return false;
    if (!q) return true;
    return (w.kana || '').toLowerCase().includes(q) || (w.kanji || '').includes(q) || (w.arti || '').toLowerCase().includes(q) || (w.group || '').toLowerCase().includes(q) ||
      (w.romaji || '').toLowerCase().includes(q) ||
      (w.onyomi || []).some(x => x.includes(q)) || (w.kunyomi || []).some(x => x.includes(q));
  });
  mojiLastCount = filtered.length;
  if (mojiFilter) mojiFilter.refreshCount();

  const countEl = document.getElementById('mojiCount');
  if (countEl) countEl.innerHTML = `<span>HASIL</span><span>${filtered.length} ${mojiActiveTab}</span>`;
  const el = document.getElementById('mojiResults');
  if (!el) return;
  if (!filtered.length) { el.innerHTML = `<div class="kamus-empty">Gak ketemu. Coba kata kunci atau filter lain.</div>`; return; }

  // Hiragana / Katakana tanpa pencarian -> tabel kana
  if (!isKanji && !q) {
    el.innerHTML = `<div class="mj-chart">${mojiChartHtml(filtered)}</div>`;
    el.querySelectorAll('.mj-cell').forEach(c => { c.onclick = () => openKamusSheet(KAMUS_ALL[parseInt(c.dataset.i)]); });
    return;
  }

  // selain itu: daftar (Kanji berhalaman, hasil cari kana tanpa halaman karena jumlahnya kecil)
  const totalPages = isKanji ? Math.max(1, Math.ceil(filtered.length / MOJI_PAGE_SIZE)) : 1;
  if (mojiPage > totalPages) mojiPage = totalPages;
  const start = isKanji ? (mojiPage - 1) * MOJI_PAGE_SIZE : 0;
  const pageItems = isKanji ? filtered.slice(start, start + MOJI_PAGE_SIZE) : filtered;
  el.innerHTML = kamusItemsHtml(pageItems) + (isKanji ? pagerHtml(mojiPage, totalPages, 'mojiGoPage', 'mojiToggleJump') : '');
  bindKamusItemClicks(el);
}

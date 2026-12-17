// page-moji.js — bagian dari NihonReview
// ─────────────────────────────────────────────────────
// MOJI — halaman sendiri (Hiragana / Katakana / Kanji dalam satu halaman, dipisah lewat tab).
// Hiragana & Katakana tampil sebagai TABEL kana (baris a-i-u-e-o); kalau sedang mencari,
// atau di tab Kanji, tampil sebagai daftar seperti biasa.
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
// Sub-filter khusus tab Kanji (sumber: modul vs Irodori) ada di halaman filter, lewat tombol di samping kolom cari.
let mojiFilter = null;
function initMojiFilters() {
  mojiFilter = createFilterBar(document.getElementById('mojiFilters'), [
    { id: 'src', label: 'Sumber kanji', options: [['modul', 'Modul (Hari)'], ['irodori', 'Irodori']], show: () => mojiActiveTab === 'kanji', hiddenHint: 'Filter sumber hanya tersedia di tab Kanji.' }
  ], () => renderMojiResults(true), {
    countFn: () => mojiLastCount,
    search: { inputId: 'mojiSearchInput', placeholder: 'Cari karakter, cara baca, atau arti…', historyKey: 'moji', onInput: () => renderMojiResults(true) }
  });
  mojiFilter.render();
}
let mojiLastCount = 0;
function renderMojiTabs() {
  const el = document.getElementById('mojiTabs');
  if (!el) return;
  el.innerHTML = MOJI_TABS.map(t => `<button class="cat-btn${t.key === mojiActiveTab ? ' active' : ''}" onclick="switchMojiTab('${t.key}', this)">${t.label}</button>`).join('');
}
function switchMojiTab(key, btn) {
  mojiActiveTab = key;
  document.querySelectorAll('#mojiTabs .cat-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  if (mojiFilter) { mojiFilter.state.src.clear(); mojiFilter.render(); }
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
  const filtered = KAMUS_ALL.filter(w => {
    if (w.source !== src) return false;
    if (mojiActiveTab === 'kanji' && mojiFilter && mojiFilter.any('src') && !mojiFilter.has('src', w.sumber)) return false;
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
  if (!filtered.length) { el.innerHTML = `<div class="kamus-empty">Gak ketemu. Coba kata kunci lain.</div>`; return; }

  // Hiragana / Katakana tanpa pencarian -> tabel kana
  if (mojiActiveTab !== 'kanji' && !q) {
    el.innerHTML = `<div class="mj-chart">${mojiChartHtml(filtered)}</div>`;
    el.querySelectorAll('.mj-cell').forEach(c => { c.onclick = () => openKamusSheet(KAMUS_ALL[parseInt(c.dataset.i)]); });
    return;
  }

  // selain itu: daftar (Kanji berhalaman, hasil cari kana tanpa halaman karena jumlahnya kecil)
  const paged = mojiActiveTab === 'kanji';
  const totalPages = paged ? Math.max(1, Math.ceil(filtered.length / MOJI_PAGE_SIZE)) : 1;
  if (mojiPage > totalPages) mojiPage = totalPages;
  const start = paged ? (mojiPage - 1) * MOJI_PAGE_SIZE : 0;
  const pageItems = paged ? filtered.slice(start, start + MOJI_PAGE_SIZE) : filtered;
  el.innerHTML = kamusItemsHtml(pageItems) + (paged ? pagerHtml(mojiPage, totalPages, 'mojiGoPage', 'mojiToggleJump') : '');
  bindKamusItemClicks(el);
}

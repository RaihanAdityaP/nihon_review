// page-bunpou.js — NihonReview · halaman Bunpou (UI v2)
// Daftar ringkas (tema bisa dibuka-tutup) + lembar detail terstruktur.
// Filter ala Materi: kolom cari + tiga kotak (Buku · Tema · Status) — lihat tilefilter.js.
// Data tidak diubah: catatan panjang dipecah otomatis dari label CARA PEMBENTUKAN / FUNGSI / dst.
// ─────────────────────────────────────────────────────

// "Bunpou Tambahan": kelompok di luar buku modul & Irodori (bukan entri BOOKS).
const BUNPOU_TAMBAHAN = { key: 'tambahan', label: 'Bunpou Tambahan' };
function bunpouBookLabel(key) {
  if (key === BUNPOU_TAMBAHAN.key) return BUNPOU_TAMBAHAN.label;
  return BOOKS[key] ? BOOKS[key].label : key;
}
const bpBookOf = g => g.buku || 'minna';   // entri lama tanpa field `buku` dianggap 'minna'
// urutan buku: buku bernomor dulu, lalu Tambahan, lalu buku lain yang kebetulan ada di data
function bpBookKeys() {
  const known = [...Object.keys(BOOKS).filter(k => !BOOKS[k].noBunpou), BUNPOU_TAMBAHAN.key];
  const extra = [];
  BUNPOU.forEach(g => { const b = bpBookOf(g); if (!known.includes(b) && !extra.includes(b)) extra.push(b); });
  return known.concat(extra);
}

// ─── filter: kolom cari + tiga kotak ───
let bunpouFilter = null;   // bar pencarian
let bunpouTF = null;       // kotak Buku / Tema / Status
function bpBookItems() {
  const n = {};
  BUNPOU.forEach(g => { const b = bpBookOf(g); n[b] = (n[b] || 0) + 1; });
  return bpBookKeys().filter(k => n[k]).map(k => ({ key: k, name: bunpouBookLabel(k), sub: n[k] + ' kartu' }));
}
function bpTemaSections() {
  const secs = [];
  bpBookKeys().forEach(bk => {
    const order = [], cnt = {};
    BUNPOU.forEach(g => {
      if (bpBookOf(g) !== bk) return;
      const t = g.tema || 'Lainnya';
      if (!(t in cnt)) { cnt[t] = 0; order.push(t); }
      cnt[t]++;
    });
    if (order.length) secs.push({ title: bunpouBookLabel(bk), items: order.map(t => ({ key: bk + '||' + t, name: t, sub: cnt[t] + ' kartu' })) });
  });
  return secs;
}
function initBunpouFilters() {
  bunpouFilter = createFilterBar(document.getElementById('bunpouFilters'), [], () => filterBunpou(), {
    countFn: () => document.querySelectorAll('#bunpouContent .bp-row:not([hidden])').length,
    search: { inputId: 'bunpouSearchInput', placeholder: 'Cari pola, romaji, atau arti…', historyKey: 'bunpou', onInput: () => filterBunpou() }
  });
  bunpouFilter.render();
  bunpouTF = createTileFilter({
    mount: document.getElementById('bunpouTiles'),
    cols: 3,
    count: () => BP_GROUPS.filter(g => !g.hidden).length,
    onChange: () => filterBunpou(),
    tiles: [
      { id: 'buku', icon: '本', title: 'Buku', noun: 'buku', search: 'Cari buku…', sub: () => bpBookItems().length + ' buku',
        sections: () => [{ title: 'Buku', items: bpBookItems() }] },
      { id: 'tema', icon: '題', title: 'Tema', noun: 'tema', search: 'Cari tema… (mis. Hari 5)',
        sub: () => bpTemaSections().reduce((a, s) => a + s.items.length, 0) + ' tema', sections: bpTemaSections },
      { id: 'status', icon: '済', title: 'Status', noun: 'pilihan', search: 'Cari status…', sub: () => 'belum · paham',
        sections: () => {
          const d = BP_GROUPS.filter(g => bpDone.has(g.id)).length;
          return [{ title: 'Status belajar', items: [
            { key: 'belum', name: 'Belum paham', icon: '未', sub: (BP_GROUPS.length - d) + ' kartu' },
            { key: 'sudah', name: 'Sudah paham', icon: '済', sub: d + ' kartu' }
          ] }];
        } }
    ]
  });
  bunpouTF.render();
}

function resolveBunpouItems(group) {
  // Kartu "Pengulangan dari Hari X" bisa punya refFrom: {tema, judul} yang manggil
  // langsung item dari kartu aslinya (data.js) — jadi gak perlu ditulis ulang manual.
  // Kalau kartu ini juga punya items sendiri (contoh tambahan yang unik), itu digabung
  // di belakang item hasil panggilan tadi.
  const own = group.items || [];
  if (!group.refFrom) return own;
  const source = BUNPOU.find(g => g.tema === group.refFrom.tema && g.judul === group.refFrom.judul);
  return source ? source.items.concat(own) : own;
}

// ─────────────────────────────────────────────────────
// Util kecil
// ─────────────────────────────────────────────────────
function bpEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
function bpStrip(s) { return String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '); }

// Dua format judul:
//  1) "〜らしい — Katanya／Sepertinya ~ (...)"        -> head "〜らしい", sub "Katanya／Sepertinya ~ (...)"
//  2) "〜じん (Menyatakan & menanyakan ...)"       -> head "〜じん", sub "Menyatakan & menanyakan ..."
function bpSplitTitle(j) {
  j = String(j || '').trim();
  const k = j.indexOf(' — ');
  if (k > -1) return { head: j.slice(0, k).trim(), sub: j.slice(k + 3).trim() };
  const last = j.slice(-1);
  if (last === ')' || last === '）') {
    let d = 0;
    for (let i = j.length - 1; i >= 0; i--) {
      const c = j[i];
      if (c === ')' || c === '）') d++;
      else if (c === '(' || c === '（') {
        d--;
        if (d === 0) {
          const head = j.slice(0, i).trim();
          if (head) return { head, sub: j.slice(i + 1, -1).trim() };
          break;
        }
      }
    }
  }
  return { head: j, sub: '' };
}
// label singkat untuk chip pola
function bpPolaShort(it, n) {
  const p = bpStrip(it.pola).trim();
  if (p.startsWith('◆')) return '◆ Perbandingan';
  let s = p.replace(/[（(][^）)]*[）)]/g, '').replace(/\s+/g, ' ').trim();
  if (!s) s = p;
  s = s.length > 16 ? s.slice(0, 15) + '…' : s;
  return (n + 1) + ' · ' + s;
}

// ─── progres "sudah paham" (disimpan di browser) ───
const BP_DONE_KEY = 'nihon_bunpou_done';
let bpDone = new Set();
try { bpDone = new Set(JSON.parse(localStorage.getItem(BP_DONE_KEY) || '[]')); } catch (e) {}
function bpSaveDone() { try { localStorage.setItem(BP_DONE_KEY, JSON.stringify([...bpDone])); } catch (e) {} }

// ─────────────────────────────────────────────────────
// DAFTAR
// ─────────────────────────────────────────────────────
let BP_GROUPS = [];            // registri kartu yang sedang dirender
const bpOpen = new Set();      // tema yang sedang terbuka
let bpOpenInit = false;

function renderBunpou() {
  const el = document.getElementById('bunpouContent');
  if (!el || !Array.isArray(BUNPOU)) return;

  // Kelompokkan array flat BUNPOU berdasarkan buku + `tema`. Semua buku ditampilkan;
  // menyaring buku/tema dilakukan lewat kotak filter (filterBunpou).
  const bookKeys = bpBookKeys();
  const byTema = {};
  const temaOrder = [];
  const meta = {};
  BUNPOU.forEach(group => {
    const bk = bpBookOf(group);
    const t = group.tema || 'Lainnya';
    const key = bk + '||' + t;
    if (!byTema[key]) {
      byTema[key] = []; temaOrder.push(key);
      const bookLabel = bunpouBookLabel(bk);
      meta[key] = { bookIdx: bookKeys.indexOf(bk), tema: t, label: t.startsWith(bookLabel) ? t : bookLabel + ' · ' + t };
    }
    byTema[key].push(group);
  });
  temaOrder.sort((a, b) => (meta[a].bookIdx - meta[b].bookIdx) || 0);

  // default: tema sedikit -> terbuka semua; banyak -> tertutup (dibuka otomatis saat mencari/menyaring)
  if (!bpOpenInit) { if (temaOrder.length <= 3) temaOrder.forEach(k => bpOpen.add(k)); bpOpenInit = true; }

  BP_GROUPS = [];
  let html = `<div class="bp-bar">
    <span id="bpSummary"></span>
    ${temaOrder.length > 1 ? `<span class="bp-bar-btns"><button type="button" class="bp-mini" onclick="bpOpenAll(true)">Buka semua</button><button type="button" class="bp-mini" onclick="bpOpenAll(false)">Tutup semua</button></span>` : ''}
  </div>`;

  temaOrder.forEach(key => {
    const m = meta[key];
    let rows = '';
    byTema[key].forEach((group, gi) => {
      const items = resolveBunpouItems(group);
      const bk = bpBookOf(group);
      const tt = bpSplitTitle(group.judul);
      const id = bk + '|' + (group.tema || 'Lainnya') + '|' + group.judul;
      const idx = BP_GROUPS.length;
      const searchTxt = bpStrip([
        m.label, bunpouBookLabel(bk), group.judul, group.sub || '',
        ...items.map(it => [it.pola, it.romaji, it.arti, it.catatan,
          ...(it.contoh || []).map(e => [e.jp, e.r, e.id].join(' '))].join(' '))
      ].join(' ')).toLowerCase();
      BP_GROUPS.push({ id, book: bk, group, items, head: tt.head, sub: tt.sub, temaLabel: m.label, temaKey: key, search: searchTxt, hidden: false });
      rows += `<button type="button" class="bp-row" data-i="${idx}" onclick="openBunpou(${idx})">
        <span class="bp-row-no">${String(gi + 1).padStart(2, '0')}</span>
        <span class="bp-row-main">
          <span class="bp-row-h">${tt.head}</span>
          ${tt.sub ? `<span class="bp-row-s">${tt.sub}</span>` : ''}
        </span>
        <span class="bp-row-meta"><span class="bp-row-n">${items.length}</span><span class="bp-tick">✓</span></span>
      </button>`;
    });
    const open = bpOpen.has(key);
    html += `<section class="bp-tema${open ? ' open' : ''}" data-k="${bpEsc(key)}">
      <button type="button" class="bp-tema-h" aria-expanded="${open}" onclick="bpToggleTema(this)">
        <span class="bp-tema-t">${m.label}</span>
        <span class="bp-tema-c"></span>
        <span class="bp-arrow">▸</span>
      </button>
      <div class="bp-list">${rows}</div>
    </section>`;
  });
  html += `<div class="bp-empty" hidden>Tidak ada pola yang cocok. Coba kata kunci atau filter lain.</div>`;
  el.innerHTML = html;
  bpRefreshDone();
  filterBunpou();
}

function bpToggleTema(btn) {
  const s = btn.parentElement;
  const open = s.classList.toggle('open');
  btn.setAttribute('aria-expanded', open);
  const k = s.dataset.k;
  if (open) bpOpen.add(k); else bpOpen.delete(k);
}
function bpOpenAll(on) {
  document.querySelectorAll('#bunpouContent .bp-tema').forEach(s => {
    s.classList.toggle('open', on);
    const b = s.querySelector('.bp-tema-h'); if (b) b.setAttribute('aria-expanded', on);
    if (on) bpOpen.add(s.dataset.k); else bpOpen.delete(s.dataset.k);
  });
}

function bpRefreshDone() {
  const c = document.getElementById('bunpouContent');
  if (!c) return;
  const per = {}; let total = 0;
  BP_GROUPS.forEach(g => {
    const d = bpDone.has(g.id); if (d) total++;
    const p = per[g.temaKey] || (per[g.temaKey] = { d: 0, n: 0 });
    p.n++; if (d) p.d++;
  });
  c.querySelectorAll('.bp-row').forEach(r => r.classList.toggle('done', bpDone.has(BP_GROUPS[r.dataset.i].id)));
  c.querySelectorAll('.bp-tema').forEach(s => {
    const p = per[s.dataset.k]; const el = s.querySelector('.bp-tema-c');
    if (p && el) el.textContent = p.d + '/' + p.n;
  });
  const sm = document.getElementById('bpSummary');
  if (sm) sm.textContent = BP_GROUPS.length + ' kartu · ' + total + ' paham';
}

// ─── pencarian + kotak filter. Cari di seluruh isi (pola, romaji, arti, catatan, contoh, nama tema/buku).
// Beberapa pilihan dalam satu kotak = ATAU; antar kotak = DAN. ───
function filterBunpou() {
  const inp = document.getElementById('bunpouSearchInput');
  const q = ((inp && inp.value) || '').trim().toLowerCase();
  const c = document.getElementById('bunpouContent');
  if (!c) return;
  const buku = bunpouTF ? bunpouTF.get('buku') : new Set();
  const tema = bunpouTF ? bunpouTF.get('tema') : new Set();
  const status = bunpouTF ? bunpouTF.get('status') : new Set();
  const byStatus = status.size === 1;
  c.classList.toggle('bp-searching', !!q || buku.size > 0 || tema.size > 0 || byStatus);
  const terms = q.split(/\s+/).filter(Boolean);
  BP_GROUPS.forEach(g => {
    let ok = !q || g.search.includes(q) || terms.every(t => g.search.includes(t));
    if (ok && buku.size && !buku.has(g.book)) ok = false;
    if (ok && tema.size && !tema.has(g.temaKey)) ok = false;
    if (ok && byStatus && status.has('sudah') !== bpDone.has(g.id)) ok = false;
    g.hidden = !ok;
  });
  c.querySelectorAll('.bp-row').forEach(r => { r.hidden = BP_GROUPS[r.dataset.i].hidden; });
  let any = false;
  c.querySelectorAll('.bp-tema').forEach(s => {
    const has = !!s.querySelector('.bp-row:not([hidden])');
    s.hidden = !has; if (has) any = true;
  });
  const em = c.querySelector('.bp-empty'); if (em) em.hidden = any || !BP_GROUPS.length ? true : false;
  if (bunpouFilter) bunpouFilter.refreshCount();
}

// ─────────────────────────────────────────────────────
// PARSER CATATAN -> bagian terstruktur
// ─────────────────────────────────────────────────────
// Catatan lama berupa satu paragraf: "CARA PEMBENTUKAN: ... FUNGSI: ... PERHATIAN: ..."
function bpParseCatatan(txt) {
  txt = String(txt || '').trim();
  if (!txt) return [];
  const parts = txt.split(/(?:^|\s)([A-Z][A-Z／\/ ()&\-]{2,}[A-Z]):\s*/);
  const out = [];
  if (parts[0].trim()) out.push({ label: '', body: parts[0].trim() });
  for (let i = 1; i < parts.length; i += 2) {
    const body = (parts[i + 1] || '').trim();
    if (body) out.push({ label: parts[i], body });
  }
  return out;
}
function bpLabelInfo(label) {
  const L = String(label || '').toUpperCase();
  if (!L) return { name: 'Catatan', cls: 'k-note', rank: 1, show: true };
  if (/^RINGKAS/.test(L)) return { name: 'Intinya', cls: 'k-sum', rank: 0, show: true };
  if (/PEMBENTUKAN|PARTIKEL/.test(L)) return { name: 'Cara membentuk', cls: 'k-form', rank: 1, show: true };
  if (/FUNGSI|PEMAKAIAN/.test(L)) return { name: 'Fungsi', cls: 'k-fn', rank: 2, show: true };
  if (/PENTING|PERHATIAN|PENGECUALIAN|BATASAN|KESALAHAN/.test(L)) return { name: 'Perhatian', cls: 'k-warn', rank: 3, show: true };
  if (/PERBEDAAN/.test(L)) return { name: 'Perbedaan', cls: 'k-warn', rank: 3, show: true };
  if (/PERUBAHAN/.test(L)) return { name: 'Perubahan bentuk', cls: 'k-chg', rank: 4, show: false };
  return { name: L.charAt(0) + L.slice(1).toLowerCase(), cls: 'k-note', rank: 5, show: false };
}

// tandai potongan Jepang di dalam teks penjelasan
const BP_JP_RE = /([〜～\u3040-\u30ff\u4e00-\u9fff][\u3040-\u30ff\u4e00-\u9fff々ー〜～＋・／]*)/g;
function bpJp(s) { return String(s).replace(BP_JP_RE, '<span class="bp-jp">$1</span>'); }

// teks panjang -> langkah bernomor / poin / paragraf pendek
function bpFmtBody(t) {
  t = String(t || '').replace(/\s+/g, ' ').trim();
  if (!t) return '';
  const np = t.split(/\s*\((\d{1,2})\)\s*/);
  if (np.length >= 5) {
    const intro = np[0].trim();
    let lis = '';
    for (let k = 1; k < np.length; k += 2) {
      lis += `<li><span class="bp-num">${np[k]}</span><div>${bpJp((np[k + 1] || '').replace(/[;；]\s*$/, '').trim())}</div></li>`;
    }
    return (intro ? `<p>${bpJp(intro)}</p>` : '') + `<ol class="bp-steps">${lis}</ol>`;
  }
  const sents = t.replace(/([.!?。])\s+(?=[A-Z〜～「（(◆※\u3040-\u30ff\u4e00-\u9fff])/g, '$1\u0001')
    .split('\u0001').map(s => s.trim()).filter(Boolean);
  if (sents.length >= 3) return `<ul class="bp-pts">${sents.map(s => `<li>${bpJp(s)}</li>`).join('')}</ul>`;
  return sents.map(s => `<p>${bpJp(s)}</p>`).join('');
}

function bpRenderExamples(list) {
  if (!list || !list.length) return '';
  const SHOW = 2;
  const one = (e, n) => `<div class="bp-ex"><span class="bp-ex-n">${n + 1}</span><div class="bp-ex-b"><div class="bp-ex-jp">${exJp(e)}</div>${e.r ? `<div class="bp-ex-rom">${e.r}</div>` : ''}<div class="bp-ex-id">${e.id || ''}</div></div></div>`;
  const first = list.slice(0, SHOW).map((e, n) => one(e, n)).join('');
  const rest = list.slice(SHOW).map((e, n) => one(e, n + SHOW)).join('');
  return `<div class="bp-ex-h">Contoh <small>${list.length}</small></div>${first}` +
    (rest ? `<div id="bpMoreEx" hidden>${rest}</div><button type="button" class="bp-more-ex" data-n="${list.length - SHOW}" onclick="bpMoreEx(this)">Tampilkan ${list.length - SHOW} contoh lagi</button>` : '');
}
function bpMoreEx(btn) {
  const w = document.getElementById('bpMoreEx'); if (!w) return;
  w.hidden = !w.hidden;
  btn.textContent = w.hidden ? 'Tampilkan ' + btn.dataset.n + ' contoh lagi' : 'Sembunyikan contoh';
}

function bpRenderPola(it) {
  const isCmp = bpStrip(it.pola).trim().startsWith('◆');
  const secs = bpParseCatatan(it.catatan).map(s => Object.assign({}, s, bpLabelInfo(s.label)));
  secs.sort((a, b) => a.rank - b.rank);
  const shown = isCmp ? secs : secs.filter(s => s.show);
  const more = isCmp ? [] : secs.filter(s => !s.show);
  const polaFu = it.polaFu ? it.polaFu.replace(FURI_RE, '<ruby>$1<rt>$2</rt></ruby>') : (it.pola || '');
  const secHtml = s => `<div class="bp-sec ${s.cls}"><span class="bp-sec-l">${s.name}</span><div class="bp-sec-b">${bpFmtBody(s.body)}</div></div>`;
  let h = '';
  if (isCmp) {
    h += `<div class="bp-compare"><div class="bp-cmp-t">⇄ Perbandingan</div><div class="bp-cmp-s">${polaFu.replace(/^\s*◆\s*/, '')}</div>${it.arti ? `<div class="bp-arti">${it.arti}</div>` : ''}</div>`;
  } else {
    h += `<div class="bp-formula"><div class="bp-formula-jp">${polaFu}</div>${it.romaji ? `<div class="bp-formula-rom">${it.romaji}</div>` : ''}${it.arti ? `<div class="bp-arti">${it.arti}</div>` : ''}</div>`;
  }
  h += shown.map(secHtml).join('');
  if (more.length) {
    h += `<details class="bp-more"><summary>Detail lain <small>${more.length}</small></summary>${more.map(secHtml).join('')}</details>`;
  }
  h += bpRenderExamples(it.contoh);
  return h;
}

// ─────────────────────────────────────────────────────
// LEMBAR DETAIL
// ─────────────────────────────────────────────────────
let bpCur = -1, bpPol = 0, bpPushed = false;

function bpVisible() { const v = []; BP_GROUPS.forEach((g, i) => { if (!g.hidden) v.push(i); }); return v; }

function bpEnsureSheet() {
  if (document.getElementById('bpSheet')) return;
  const d = document.createElement('div');
  d.id = 'bpSheet'; d.className = 'bp-overlay'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-hidden', 'true');
  d.innerHTML = `<div class="bp-sheet">
    <div class="bp-top">
      <button type="button" class="bp-ic" aria-label="Tutup" onclick="closeBunpouSheet()">✕</button>
      <div class="bp-crumb"></div>
      <div class="bp-pos"></div>
    </div>
    <div class="bp-scroll" id="bpScroll"></div>
    <div class="bp-foot">
      <button type="button" class="bp-nav" id="bpPrev" onclick="bpGo(-1)">‹ Sebelumnya</button>
      <button type="button" class="bp-done" id="bpDoneBtn" onclick="bpToggleDone()">✓ Sudah paham</button>
      <button type="button" class="bp-nav" id="bpNext" onclick="bpGo(1)">Berikutnya ›</button>
    </div>
  </div>`;
  document.body.appendChild(d);
  d.addEventListener('click', e => { if (e.target === d) closeBunpouSheet(); });
  document.addEventListener('keydown', e => {
    if (!d.classList.contains('show')) return;
    if (e.key === 'Escape') closeBunpouSheet();
    else if (e.key === 'ArrowRight') bpGo(1);
    else if (e.key === 'ArrowLeft') bpGo(-1);
  });
  window.addEventListener('popstate', () => {
    if (d.classList.contains('show')) { bpPushed = false; bpHide(); }
  });
  const c = document.getElementById('bunpouContent');
  d.classList.toggle('furi-off', !!(c && c.classList.contains('furi-off')));
}

function openBunpou(i) {
  bpEnsureSheet();
  bpCur = i; bpPol = 0;
  const sh = document.getElementById('bpSheet');
  bpPaintSheet();
  sh.classList.add('show'); sh.setAttribute('aria-hidden', 'false');
  document.documentElement.classList.add('fs-lock');
  if (!bpPushed) { try { history.pushState({ bp: 1 }, ''); bpPushed = true; } catch (e) {} }
}
function bpHide() {
  const sh = document.getElementById('bpSheet'); if (!sh) return;
  sh.classList.remove('show'); sh.setAttribute('aria-hidden', 'true');
  document.documentElement.classList.remove('fs-lock');
}
function closeBunpouSheet() {
  bpHide();
  if (bpPushed) { bpPushed = false; try { history.back(); } catch (e) {} }
}

function bpPaintSheet() {
  const g = BP_GROUPS[bpCur]; if (!g) return;
  const sh = document.getElementById('bpSheet');
  const vis = bpVisible(); const pos = vis.indexOf(bpCur);
  sh.querySelector('.bp-crumb').textContent = g.temaLabel;
  sh.querySelector('.bp-pos').textContent = (pos + 1) + ' / ' + vis.length;
  const multi = g.items.length > 1;
  const chips = multi ? `<div class="bp-chips" id="bpChips">${g.items.map((it, n) => `<button type="button" class="bp-chip${n === bpPol ? ' on' : ''}" onclick="bpSetPola(${n})">${bpPolaShort(it, n)}</button>`).join('')}</div>` : '';
  const sc = document.getElementById('bpScroll');
  sc.innerHTML = `<div class="bp-hero">
      <h2 class="bp-h">${g.head}</h2>
      ${g.sub ? `<p class="bp-sub">${g.sub}</p>` : ''}
      ${g.group.sub ? `<p class="bp-gsub">${g.group.sub}</p>` : ''}
    </div>${chips}<div class="bp-body" id="bpPola"></div>`;
  bpPaintPola();
  document.getElementById('bpPrev').disabled = pos <= 0;
  document.getElementById('bpNext').disabled = pos >= vis.length - 1;
  bpPaintDone();
  sc.scrollTop = 0;
}
function bpPaintPola() {
  const g = BP_GROUPS[bpCur]; const box = document.getElementById('bpPola'); if (!g || !box) return;
  const it = g.items[bpPol];
  box.innerHTML = it ? bpRenderPola(it) : '<p class="bp-muted">Belum ada isi.</p>';
}
function bpSetPola(n) {
  bpPol = n;
  document.querySelectorAll('#bpChips .bp-chip').forEach((c, i) => c.classList.toggle('on', i === n));
  bpPaintPola();
  const sc = document.getElementById('bpScroll'), ch = document.getElementById('bpChips');
  if (sc && ch) sc.scrollTop = Math.max(0, ch.offsetTop - 2);
}
function bpGo(dir) {
  const vis = bpVisible(); const pos = vis.indexOf(bpCur); const np = pos + dir;
  if (np < 0 || np >= vis.length) return;
  bpCur = vis[np]; bpPol = 0; bpPaintSheet();
}
function bpPaintDone() {
  const g = BP_GROUPS[bpCur]; const b = document.getElementById('bpDoneBtn'); if (!g || !b) return;
  const d = bpDone.has(g.id);
  b.classList.toggle('on', d);
  b.textContent = d ? '✓ Sudah paham' : 'Tandai paham';
}
function bpToggleDone() {
  const g = BP_GROUPS[bpCur]; if (!g) return;
  if (bpDone.has(g.id)) bpDone.delete(g.id); else bpDone.add(g.id);
  bpSaveDone(); bpRefreshDone(); bpPaintDone();
}

// ─── furigana ───
// Kalimat contoh yang punya kanji menyimpan bacaan di field `fu`, formatnya 漢字[よみ].
// Di sini diubah jadi <ruby>. Tombol ON/OFF cuma menyembunyikan <rt> lewat CSS (class furi-off),
// jadi instan dan pilihannya disimpan di browser.
const FURI_RE = /([\u4e00-\u9fff々ヶ]+(?:か[\u4e00-\u9fff]+)?)\[([^\]]+)\]/g;
function exJp(e) {
  return e.fu ? e.fu.replace(FURI_RE, '<ruby>$1<rt>$2</rt></ruby>') : e.jp;
}
function applyFuri(on) {
  const c = document.getElementById('bunpouContent');
  if (c) c.classList.toggle('furi-off', !on);
  const s = document.getElementById('bpSheet');
  if (s) s.classList.toggle('furi-off', !on);
  const b = document.getElementById('furiBtn');
  if (b) { b.textContent = 'ふりがな ' + (on ? 'ON' : 'OFF'); b.classList.toggle('sel', on); }
}
function toggleFuri() {
  const on = document.getElementById('bunpouContent').classList.contains('furi-off'); // sekarang OFF -> jadi ON
  try { localStorage.setItem('nihon_furi', on ? '1' : '0'); } catch (e) {}
  applyFuri(on);
}
(function initFuri() {
  let on = true;
  try { on = localStorage.getItem('nihon_furi') !== '0'; } catch (e) {}
  applyFuri(on);
})();

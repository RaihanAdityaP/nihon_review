// page-buku.js — bagian dari NihonReview (dipecah dari app.js)
// ─────────────────────────────────────────────────────
// BUKU
// ─────────────────────────────────────────────────────
function switchBukuTab(tab, btn) {
  document.querySelectorAll('#pageBuku > [id^="bukuBab"]').forEach(el => el.style.display = 'none');
  document.getElementById('buku' + tab[0].toUpperCase() + tab.slice(1)).style.display = 'block';
  document.querySelectorAll('#bukuTabs .cat-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

// ─── pilih buku aktif di halaman Buku (BOOKS didefinisikan di data.js) ───
// 'all' = tab "Semua": gabungan semua buku, seperti chip "Semua" di menu Materi.
let currentBookKey = 'all';

function bukuSources() {
  if (currentBookKey === 'all') return Object.entries(BOOKS);
  return BOOKS[currentBookKey] ? [[currentBookKey, BOOKS[currentBookKey]]] : [];
}
// daftar bab datar dari buku yang lagi aktif (dipakai bareng oleh list bab, search, dan jumpToBab)
function bukuBabList() {
  const out = [];
  bukuSources().forEach(([bookKey, book]) => {
    Object.keys(book.data).forEach((babKey, i) => {
      const groups = Object.keys(book.data[babKey]);
      const wordCount = Object.values(book.data[babKey]).reduce((s, g) => s + g.rows.length, 0);
      const parsedNum = parseInt(String(babKey).replace(/^bab/i, ''), 10);
      out.push({ bookKey, bookLabel: book.label, babKey, num: Number.isFinite(parsedNum) ? parsedNum : i + 1, title: groups[0], groupCount: groups.length, wordCount, code: (book.babCodes && book.babCodes[babKey]) || '' });
    });
  });
  return out;
}
function switchBukuBook(bookKey, btn) {
  if (bookKey !== 'all' && !BOOKS[bookKey]) return;
  currentBookKey = bookKey;
  document.querySelectorAll('#bukuBookTabs .cat-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  bukuClearQuery();
  BUKU_SEARCH_INDEX = null; // rebuild index sesuai buku yang aktif
  document.getElementById('bukuSearchResults').innerHTML = '';
  renderBabList();
  renderBukuSearch();   // kalau filter/pencarian sedang aktif, hasilnya ikut ganti buku
}
function renderBukuBookTabs() {
  const el = document.getElementById('bukuBookTabs');
  if (!el) return;
  const tabs = [['all', 'Semua'], ...Object.entries(BOOKS).map(([key, b]) => [key, b.label])];
  el.innerHTML = tabs.map(([key, label]) => `
    <button class="cat-btn${key === currentBookKey ? ' active' : ''}" onclick="switchBukuBook('${key}', this)">${label}</button>
  `).join('');
}
let BUKU_ROWMAP = {};
function renderBukuBab(babKey, elId, bookKey) {
  bookKey = bookKey || currentBookKey;
  const data = (BOOKS[bookKey] && BOOKS[bookKey].data[babKey]) || null;
  if (!data) return;
  const el = document.getElementById(elId);
  let html = '';
  for (const [group, content] of Object.entries(data)) {
    const id = 'buku_' + bookKey + '_' + babKey + '_' + group.replace(/[^a-z0-9]/gi, '_');
    const resolved = content.rows.map(r => ({ ...r, ...resolveEntry(r) }));
    resolved.forEach((r, ri) => { BUKU_ROWMAP[id + '|' + ri] = { r, group, bookKey }; });
    const hasNote = resolved.some(r => r.n);
    const hasKanji = resolved.some(r => r.kj);
    // Pola Kalimat Tanya: render pakai kolom kana=pola, roma=romaji, arti=arti
    html += `<div class="acc-item">
      <div class="acc-head" onclick="togAcc('${id}',this)">
        <div class="acc-left">
          <span class="acc-title">${group}</span>
          <span class="acc-cnt">${resolved.length}</span>
        </div>
        <span class="acc-arrow">▶</span>
      </div>
      <div class="acc-body" id="${id}">
        <div class="tbl-wrap"><table class="ktable ktable-stack">
          <thead><tr>
            ${hasKanji ? '<th style="width:70px">Kanji</th>' : ''}
            <th style="min-width:140px">Kana / Pola</th>
            <th style="min-width:160px">Romaji</th>
            <th style="min-width:120px">Arti</th>
            <th style="width:56px">JLPT</th>
            ${hasNote ? '<th>Penjelasan</th>' : ''}
          </tr></thead>
          <tbody>${resolved.map((row, ri) => `<tr data-rk="${id}|${ri}">
            ${hasKanji ? `<td class="td-kanji">${row.kj || ''}</td>` : ''}
            <td class="td-kana" style="font-size:.9rem">${row.k}${(() => { const bv = bookVerbOf(row, bookKey); return bv && bv.type ? ` <span class="kcat" style="margin-left:.3rem">${vbTypeBadge(bv.type)}</span>` : ''; })()}</td>
            <td class="td-roma">${row.r}</td>
            <td class="td-arti">${row.a}</td>
            <td class="td-lv">${lvBadge(jlptLevelOf(row))}</td>
            ${hasNote ? `<td class="td-note">${row.n || ''}</td>` : ''}
          </tr>`).join('')}</tbody>
        </table></div>
      </div>
    </div>`;
  }
  el.innerHTML = html;
  // ketuk baris kata → lembar detail (kanji, arti, jenis, level), sama seperti di Materi
  el.querySelectorAll('tr[data-rk]').forEach(tr => { tr.onclick = () => bukuOpenRow(tr.dataset.rk); });
}
function bukuOpenRow(key) {
  const m = BUKU_ROWMAP[key]; if (!m) return;
  buildKamusIndex();   // sheet butuh indeks kamus (kata mirip)
  const r = m.r, label = BOOKS[m.bookKey] ? BOOKS[m.bookKey].label : '', bv = bookVerbOf(r, m.bookKey);
  openKamusSheet(bv
    ? { source: 'Kata Kerja', group: 'Kata Kerja - Kelompok ' + VB_ROMAN[bv.g], src: label, kk: bv.g, kana: bv.jisho.kana, romaji: bv.jisho.romaji, kanji: bv.jisho.kanji || '', arti: bv.arti || r.a, note: r.n || '', masu: bv.masu, type: bv.type }
    : { source: 'Kotoba', src: label, group: m.group, kana: r.k, romaji: r.r, kanji: r.kj || '', arti: r.a, note: r.n || '', nolv: !!r.nolv });
}

// ─────────────────────────────────────────────────────
// BAB & KUIS (Buku)
// ─────────────────────────────────────────────────────
function renderBabList() {
  renderBukuBookTabs();
  const el = document.getElementById('babList');
  if (!el) return;
  const babs = bukuBabList();
  const totalWords = babs.reduce((s, b) => s + b.wordCount, 0);
  const isAll = currentBookKey === 'all';
  const bookLabel = isAll ? 'SEMUA BUKU' : (BOOKS[currentBookKey] ? BOOKS[currentBookKey].label : '');

  const infoHtml = `<div class="bab-progress-card">
    <div class="bab-progress-top"><span>TOTAL MATERI — ${bookLabel}</span></div>
    <div class="bab-progress-foot">${babs.length} BAB • ${totalWords} kata total. Klik bab untuk buka daftar kosakatanya.</div>
  </div>`;

  let lastBook = null;
  const cardsHtml = babs.map((b, i) => {
    const header = (isAll && b.bookKey !== lastBook) ? `<div class="sec-header-bunpou">${b.bookLabel}</div>` : '';
    lastBook = b.bookKey;
    return header + `<div class="bab-card">
      <div class="bab-head" data-toggle="${i}" data-babkey="${b.babKey}" data-bookkey="${b.bookKey}">
        <div class="bab-num">${String(b.num).padStart(2, '0')}</div>
        <div class="bab-main">
          <div class="bab-title">${b.title}</div>
          <div class="bab-sub">${b.code ? 'Kode ' + b.code + ' • ' : ''}${b.groupCount} topik • ${b.wordCount} kata</div>
        </div>
        <span class="acc-arrow" id="babArrow${i}">▶</span>
      </div>
      <div class="bab-quiz-panel" id="babBody${i}" style="display:none">
        <button class="bab-quiz-link" onclick="location.href=NIHON_ROOT+'quiz/'">Buka halaman Quiz, lalu pilih materi bab ini secara manual →</button>
        <input type="text" class="kamus-search bab-search" id="babSearch${i}" placeholder="Cari kata di bab ini..." oninput="filterBabWords(${i})">
        <div class="bab-search-info" id="babSearchInfo${i}"></div>
        <div id="babWords${i}"></div>
      </div>
    </div>`;
  }).join('');

  el.innerHTML = infoHtml + cardsHtml;
  el.querySelectorAll('[data-toggle]').forEach(h => {
    h.onclick = () => {
      const i = h.dataset.toggle;
      const panel = document.getElementById('babBody' + i);
      const arrow = document.getElementById('babArrow' + i);
      const opening = panel.style.display === 'none';
      panel.style.display = opening ? 'block' : 'none';
      arrow.style.transform = opening ? 'rotate(90deg)' : 'rotate(0deg)';
      if (opening) {
        const wordsEl = document.getElementById('babWords' + i);
        if (!wordsEl.dataset.loaded) {
          renderBukuBab(h.dataset.babkey, 'babWords' + i, h.dataset.bookkey);
          wordsEl.dataset.loaded = '1';
        }
      }
    };
  });
}

// ─── tombol filter Buku: jenis kata kerja (自動詞/他動詞) + level JLPT ───
// Jenis kata kerja dibaca dari data VERB_TYPES (database); data Buku sendiri tidak diubah. Kata kerja di sini otomatis ikut ke menu Kata Kerja & Materi.
let bukuFilter = null;
let bukuLastCount = 0;
// kosongkan kolom cari lewat event input supaya tombol ✕ dan riwayat ikut tersinkron
function bukuClearQuery() {
  const i = document.getElementById('bukuSearchInput');
  if (i) { i.value = ''; i.dispatchEvent(new Event('input')); }
}
// jenis kata dari Buku: dicocokkan ke daftar Kata Sifat / Counter di Materi; sisanya "Kotoba lain"
let BUKU_KIND_SETS = null;
function bukuKindOf(r) {
  if (!BUKU_KIND_SETS) {
    const adj = new Map(), cnt = new Set();
    Object.entries(KATA_SIFAT).forEach(([g, o]) => o.rows.forEach(x => adj.set(kamusNormK(x.k), g.includes('- な') ? 'adj-na' : 'adj-i')));
    Object.values(COUNTER).forEach(o => o.rows.forEach(x => cnt.add(kamusNormK(x.k))));
    BUKU_KIND_SETS = { adj, cnt };
  }
  const k = kamusNormK(r.k);
  return BUKU_KIND_SETS.adj.get(k) || (BUKU_KIND_SETS.cnt.has(k) ? 'counter' : 'other');
}
function initBukuFilters() {
  bukuFilter = createFilterBar(document.getElementById('bukuFilters'), [
    { id: 'jenis', label: 'Jenis kata', options: [['verb', 'Kata kerja'], ['adj-i', 'Kata sifat い'], ['adj-na', 'Kata sifat な'], ['counter', 'Counter'], ['other', 'Kotoba lain']] },
    { id: 'vt', label: 'Jenis kata kerja', options: [['jidoushi', '自動詞 Jidoushi'], ['tadoushi', '他動詞 Tadoushi'], ['untyped', 'Belum diberi jenis']] },
    { id: 'lv', label: 'JLPT', options: FILTER_LEVEL_OPTIONS },
    { id: 'isi', label: 'Isi', options: [['kanji', 'Ada kanji'], ['note', 'Ada penjelasan']] }
  ], () => renderBukuSearch(), {
    countFn: () => bukuLastCount,
    search: { inputId: 'bukuSearchInput', placeholder: 'Cari kata di semua bab…', historyKey: 'buku', onInput: () => renderBukuSearch() }
  });
  bukuFilter.render();
}
function bukuEntryMatches(w) {
  const f = bukuFilter;
  if (!f) return true;
  if (!filterLevelMatch(f.state.lv, w.lv)) return false;
  if (f.any('jenis') && !f.has('jenis', w.isVerb ? 'verb' : w.kind)) return false;
  if (f.any('vt')) {
    if (!w.isVerb) return false;
    const ok = (f.has('vt', 'jidoushi') && vbTypeMatches(w.vtype, 'jidoushi')) || (f.has('vt', 'tadoushi') && vbTypeMatches(w.vtype, 'tadoushi')) || (f.has('vt', 'untyped') && !w.vtype);
    if (!ok) return false;
  }
  if (f.has('isi', 'kanji') && !w.kanji) return false;
  if (f.has('isi', 'note') && !w.note) return false;
  return true;
}

// ─── search kosakata lintas semua bab di halaman Buku (+ filter) ───
let BUKU_SEARCH_INDEX = null;
function buildBukuSearchIndex() {
  if (BUKU_SEARCH_INDEX) return;
  BUKU_SEARCH_INDEX = [];
  const isAll = currentBookKey === 'all';
  bukuBabList().forEach((b, babIdx) => {
    Object.entries(BOOKS[b.bookKey].data[b.babKey]).forEach(([group, g]) => {
      g.rows.forEach(r => {
        const res = resolveEntry(r);
        const bv = bookVerbOf(r, b.bookKey);
        BUKU_SEARCH_INDEX.push({
          babIdx, babLabel: (isAll ? b.bookLabel + ' · ' : '') + `Bab ${b.num}`, group,
          kana: r.k, romaji: r.r, kanji: res.kj || '', arti: res.a || r.a || '', note: res.n || r.n || '', kind: bukuKindOf(r), lv: jlptLevelOf(r),
          isVerb: !!bv, vtype: bv ? bv.type : null, kk: bv ? bv.g : 0
        });
      });
    });
  });
}
function renderBukuSearch() {
  buildBukuSearchIndex();
  const q = (document.getElementById('bukuSearchInput').value || '').trim().toLowerCase();
  const resEl = document.getElementById('bukuSearchResults');
  const listEl = document.getElementById('babList');
  const filterOn = !!(bukuFilter && bukuFilter.isActive());
  if (!q && !filterOn) { resEl.innerHTML = ''; listEl.style.display = ''; return; }
  listEl.style.display = 'none';
  const all = BUKU_SEARCH_INDEX.filter(w => bukuEntryMatches(w) && (!q ||
    (w.kana || '').toLowerCase().includes(q) || (w.romaji || '').toLowerCase().includes(q) ||
    (w.kanji || '').includes(q) || (w.arti || '').toLowerCase().includes(q)));
  const LIMIT = 150;
  bukuLastCount = all.length;
  if (bukuFilter) bukuFilter.refreshCount();
  const matches = all.slice(0, LIMIT);
  if (!matches.length) { resEl.innerHTML = `<div class="kamus-empty">Gak ketemu di Buku. Coba kata kunci atau filter lain.</div>`; return; }
  resEl.innerHTML = `<div class="kamus-count"><span>HASIL DI BUKU</span><span>${all.length > LIMIT ? 'menampilkan ' + LIMIT + ' dari ' + all.length : all.length} entri</span></div>` +
    matches.map(w => `<div class="kamus-item" onclick="jumpToBab(${w.babIdx})">
      <div class="kbox">${w.kanji ? w.kanji.slice(0, 2) : w.kana.slice(0, 2)}</div>
      <div class="kinfo">
        <div class="ktag"><span class="kcat">${w.babLabel.toUpperCase()}</span><span class="kgrp">${w.group}</span>${w.isVerb && w.vtype ? `<span class="kcat" style="margin-left:.35rem">${vbTypeBadge(w.vtype)}</span>` : ''}${lvBadge(w.lv)}</div>
        <div class="ktitle">${w.arti}</div>
        <div class="ksub">${w.kana}${w.romaji ? ' • ' + w.romaji : ''}</div>
      </div>
    </div>`).join('');
}
function jumpToBab(babIdx) {
  bukuClearQuery();
  renderBukuSearch();
  const head = document.querySelector(`.bab-head[data-toggle="${babIdx}"]`);
  if (head) { head.click(); head.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
}


// ─── search di dalam SATU bab (kotak "Cari kata di bab ini...") ───
// Filter baris per kata (kanji / kana / romaji / arti / penjelasan), topik yang kosong disembunyikan,
// topik yang ada hasilnya dibuka otomatis. Kalau kotak dikosongkan, semua balik seperti semula.
function filterBabWords(i) {
  const head = document.querySelector(`.bab-head[data-toggle="${i}"]`);
  const wordsEl = document.getElementById('babWords' + i);
  const info = document.getElementById('babSearchInfo' + i);
  if (!head || !wordsEl) return;
  const q = (document.getElementById('babSearch' + i).value || '').trim().toLowerCase();
  if (!wordsEl.dataset.loaded) {
    renderBukuBab(head.dataset.babkey, 'babWords' + i, head.dataset.bookkey);
    wordsEl.dataset.loaded = '1';
  }
  let total = 0, shown = 0;
  wordsEl.querySelectorAll('.acc-item').forEach(item => {
    const rows = item.querySelectorAll('tbody tr');
    const body = item.querySelector('.acc-body');
    const headEl = item.querySelector('.acc-head');
    const cnt = item.querySelector('.acc-cnt');
    if (!cnt.dataset.orig) cnt.dataset.orig = cnt.textContent;
    let hit = 0;
    rows.forEach(tr => {
      const ok = !q || tr.textContent.toLowerCase().includes(q);
      tr.style.display = ok ? '' : 'none';
      if (ok) hit++;
    });
    total += rows.length; shown += hit;
    item.style.display = hit ? '' : 'none';
    cnt.textContent = q ? hit + '/' + rows.length : cnt.dataset.orig;
    if (q && hit) { body.classList.add('open'); headEl.classList.add('open'); }
  });
  info.textContent = q ? (shown ? shown + ' dari ' + total + ' kata cocok' : 'Gak ada yang cocok di bab ini.') : '';
}

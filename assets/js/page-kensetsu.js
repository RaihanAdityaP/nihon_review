/* gaya lembar pemisah (Pembuka / Doboku / Kenchiku / Lifeline) disuntik di sini supaya style.css tidak perlu diubah */
(function () { if (document.getElementById('ks-div-css')) return; const st = document.createElement('style'); st.id = 'ks-div-css'; st.textContent = '.ks-grp{display:flex;flex-direction:column;gap:.15rem;margin:1.6rem 0 .4rem;padding:.7rem .9rem;border-left:4px solid var(--accent,#c0392b);border-radius:6px;background:var(--bg2,rgba(127,127,127,.12))}.ks-grp b{font-family:var(--font-display);font-size:1.15rem}.ks-grp span{font-size:.82rem;opacity:.75}.ks-divpage{display:flex;align-items:center;justify-content:center;min-height:55vh}.ks-div{display:flex;flex-direction:column;align-items:center;gap:.6rem;text-align:center;padding:2rem 1rem}.ks-div-l{font-family:var(--font-display);font-size:2.2rem;font-weight:700;letter-spacing:.12em;color:var(--text)}.ks-div-l::before,.ks-div-l::after{content:\'◆\';font-size:.8rem;color:var(--accent);margin:0 .9rem;vertical-align:middle}.ks-div-s{font-family:var(--font-mono);font-size:.78rem;letter-spacing:.3em;color:var(--text3);font-weight:400}.ks-fnav{display:flex;flex-wrap:wrap;gap:.45rem;margin:.2rem 0 1.1rem}.ks-fchip{display:inline-flex;align-items:baseline;gap:.45rem;max-width:100%;border:1.5px solid var(--border);background:var(--bg2);color:var(--text);border-radius:999px;padding:.55rem 1rem;font-family:var(--font-mono);font-size:.84rem;cursor:pointer}.ks-fchip small{font-size:.68rem;color:var(--text3)}.ks-fchip:hover{border-color:var(--accent);color:var(--accent)}.ks-ftag{display:inline-block;margin-left:.55rem;padding:.1rem .55rem;border:1px solid var(--accent);border-radius:999px;font-size:.62rem;letter-spacing:.08em;color:var(--accent);vertical-align:middle}.ks-grp{scroll-margin-top:1rem}.ks-grp small{font-family:var(--font-mono);font-size:.7rem;opacity:.6}.fs-card{min-width:0}.fs-chip{max-width:100%;white-space:normal;text-align:left;line-height:1.35;overflow-wrap:anywhere}.fs-sep{flex-basis:100%;padding:.55rem .5rem .1rem;font-family:var(--font-mono);font-size:.68rem;letter-spacing:.16em;color:var(--text3);text-transform:uppercase}.fs-sep:first-child{padding-top:.1rem}'; document.head.appendChild(st); })();
// page-kensetsu.js — baca buku Kensetsu: daftar bab, pembaca, search, tap kata, rangkuman AI.
// Data: KENSETSU (assets/kensetsu-data.js). Kamus: KAMUS_ALL (kamus-core.js). AI: callAI (ai-settings.js).
const KS_WORDS_KEY = 'nihongo_ks_words';   // hasil "Tanya AI" per kata, disimpan lokal
const KS_SUM_KEY = 'nihongo_ks_sum';       // cache rangkuman AI
let KS_JUMP = null;                        // index paragraf yang dilompati setelah buka sub-bab dari search
let KS_LEX = null, KS_LEX_MAX = 2, KS_CACHE = null, KS_LOCAL = null;

const KS_SECS = [];
KENSETSU.chapters.forEach(ch => ch.sections.forEach((s, i) => KS_SECS.push({ ...s, ch, idx: i })));
// bidang (Pembuka / Doboku / Kenchiku / Lifeline): tiap bab ikut bidang dari lembar pemisah ['div', ...] terakhir sebelum bab itu
const KS_FIELDS = [];
(function ksFields() {
  let cur = null;
  KENSETSU.chapters.forEach(ch => {
    const f = ch.sections[0] && ch.sections[0].b && ch.sections[0].b[0];
    if (f && f[0] === 'div') { cur = { i: KS_FIELDS.length, label: f[1], sub: f[2] || '', chapters: [] }; KS_FIELDS.push(cur); }
    if (!cur) { cur = { i: 0, label: 'Umum', sub: '', chapters: [] }; KS_FIELDS.push(cur); }
    ch.field = cur; cur.chapters.push(ch);
  });
})();
function ksSec(id) { return KS_SECS.find(s => s.id === id) || null; }
// halaman asli buku: penanda ['pb', N] di data → KS_PAGES[N-1] = {n, items:[{sec, idx:[indeks blok], head}]}
const KS_PAGES = [], KS_BLOCKPAGE = {}, KS_PAGE = {};   // KS_PAGE[nomor halaman] = halaman (nomor boleh lompat)
let KS_CUR = 0;
(function ksPaginate() {
  let cur = null;
  KS_SECS.forEach(sec => {
    let first = true;
    sec.b.forEach((b, i) => {
      if (b[0] === 'div') { cur = { n: 100000 + KS_PAGES.length, div: true, label: b[1], sub: b[2] || '', app: false, items: [] }; KS_PAGES.push(cur); return; }   // ['div', 'Lifeline', 'ライフライン'] = lembar pemisah: bukan halaman buku, tidak menambah hitungan halaman; selalu diikuti ['pb', N]
      if (b[0] === 'pb') { cur = { n: b[1], label: b[2] || String(b[1]), app: b[1] >= 1000, items: [] }; KS_PAGES.push(cur); return; }   // pb: ['pb', no, label?]; no ≥ 1000 = halaman lampiran (buku lain)
      if (!cur) { cur = { n: 1, items: [] }; KS_PAGES.push(cur); }
      let it = cur.items[cur.items.length - 1];
      if (!it || it.sec !== sec) { it = { sec, idx: [], head: first }; cur.items.push(it); }
      it.idx.push(i); KS_BLOCKPAGE[sec.id + '_' + i] = cur.n;
      if (first) { sec.startPage = cur.n; first = false; }
    });
    // sub-bab yang cuma judul (tanpa isi, mis. 3.2): tampil di halaman tempat ia mulai
    if (first && cur) { cur.items.push({ sec, idx: [], head: true }); sec.startPage = cur.n; }
  });
  KS_PAGES.forEach((pg, k) => { pg.i = k; KS_PAGE[pg.n] = pg; });
})();
const ksGapTxt = (a, b) => 'hal. ' + a + (b > a ? '–' + b : '') + ' belum ada';
const KS_LAST = (KS_PAGES.filter(p => !p.app && !p.div).pop() || { n: 0 }).n;
const ksPgLb = n => (KS_PAGE[n] && KS_PAGE[n].label) || n;   // nomor halaman yang ditampilkan (lampiran: mis. T100)
const ksChNo = n => n >= 90 ? '付録' : '第' + (n > 10 ? Math.floor(n / 10) : n) + '章';   // n ≥ 11 = bab versi bidang lain: puluhan = nomor bab (51 = bab 5 Kenchiku, 61 = bab 6 Kenchiku; 52 = bab 5 Lifeline, 62/72 = bab 6/7 Lifeline kalau sudah ada)       // bab ≥ 90 = lampiran (buku lain dari sensei)
function ksPageOf(id, i) { return KS_BLOCKPAGE[id + '_' + i]; }
function ksEsc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function ksPlain(s) { return String(s).replace(/([\u4e00-\u9fff々]+)\{[^}]*\}/g, '$1'); }
function ksLoad(key) { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { return {}; } }
function ksSave(key, o) { try { localStorage.setItem(key, JSON.stringify(o)); } catch (e) {} }

// ─── kamus: surface → entri, dibangun sekali dari KAMUS_ALL ───
const KS_KANJI = /[\u4e00-\u9fff々]/, KS_KATA = /[\u30a1-\u30faー]/, KS_HIRA_ONLY = /^[\u3040-\u309fー]+$/;   // KS_KATA tanpa ・ (U+30FB)
function ksAddSurface(map, s, i) {
  s = (s || '').replace(/【な】|（な）|\(na\)|[~〜\s]/gi, '');
  if (!s) return;
  const hasK = KS_KANJI.test(s);
  if (KS_HIRA_ONLY.test(s) ? s.length < 4 : s.length < 2) return;   // buang kata terlalu pendek (partikel, dll)
  if (!hasK && !KS_KATA.test(s) && !KS_HIRA_ONLY.test(s)) return;
  if (!map.has(s)) map.set(s, i);
}
function ksBuildLex() {
  if (KS_LEX) return;
  buildKamusIndex();
  KS_LEX = new Map();
  KAMUS_ALL.forEach((w, i) => {
    if (!['Kotoba', 'Kata Kerja', 'Kata Sifat', 'Counter'].includes(w.source)) return;
    (w.kanji || '').split(/[／/]/).forEach(k => ksAddSurface(KS_LEX, k, i));
    if (!w.kanji || KS_KATA.test(w.kana)) (w.kana || '').split(/[／/]/).forEach(k => ksAddSurface(KS_LEX, k, i));
    if (w.source === 'Kata Kerja') {
      // bentuk berimbuhan (行われ-, 進め-, ...): pakai batang kanji-nya
      const stem = (w.masu && w.masu.kanji ? w.masu.kanji : '').replace(/ます$/, '');
      if (stem.length >= 2 && KS_KANJI.test(stem)) ksAddSurface(KS_LEX, stem, i);
    }
  });
  KS_LEX.forEach((_, k) => { if (k.length > KS_LEX_MAX) KS_LEX_MAX = Math.min(k.length, 14); });
}
function ksLocal() { return KS_LOCAL || (KS_LOCAL = ksLoad(KS_WORDS_KEY)); }   // hasil Tanya AI, hanya di browser ini
function ksCache() { return KS_CACHE || (KS_CACHE = Object.assign({}, ksLocal())); }

function ksMatchAt(t, i) {
  for (let L = Math.min(KS_LEX_MAX, t.length - i); L >= 2; L--) {
    const sub = t.substr(i, L);
    if (ksCache()[sub]) return { len: L, c: sub };
    if (KS_LEX.has(sub)) return { len: L, i: KS_LEX.get(sub) };
  }
  return null;
}
// ─── furigana: "漢字{よみ}" → teks polos + anotasi {s,e,r} (posisi di teks polos) ───
function ksParse(t) {
  let plain = '', ann = [], last = 0, m;
  const re = /([\u4e00-\u9fff々]+)\{([^}]*)\}/g;
  while ((m = re.exec(t))) {
    plain += t.slice(last, m.index);
    ann.push({ s: plain.length, e: plain.length + m[1].length, r: m[2] });
    plain += m[1]; last = re.lastIndex;
  }
  return { plain: plain + t.slice(last), ann };
}
// teks polos → daftar token: w (ada di kamus), c (hasil Tanya AI), u (belum ada), p (huruf biasa)
function ksTokens(t) {
  const out = [], isWordCh = ch => KS_KANJI.test(ch) || KS_KATA.test(ch);
  let i = 0;
  while (i < t.length) {
    const m = ksMatchAt(t, i);
    if (m) { out.push(m.c ? { s: i, e: i + m.len, k: 'c' } : { s: i, e: i + m.len, k: 'w', i: m.i }); i += m.len; continue; }
    if (isWordCh(t[i])) {
      let j = i + 1;
      const isK = KS_KANJI.test(t[i]);   // satu kata belum-dikenal = satu jenis huruf (kanji ATAU katakana)
      while (j < t.length && isWordCh(t[j]) && KS_KANJI.test(t[j]) === isK && !ksMatchAt(t, j)) j++;
      out.push({ s: i, e: j, k: j - i >= 2 ? 'u' : 'p' }); i = j; continue;
    }
    out.push({ s: i, e: i + 1, k: 'p' }); i++;
  }
  return out;
}
// batas token tidak boleh memotong satu blok furigana: token yang menyentuh blok seperti itu digabung
function ksMergeRuby(tokens, ann, t) {
  let changed = true;
  while (changed) {
    changed = false;
    for (const a of ann) {
      const hit = tokens.filter(k => k.s < a.e && k.e > a.s);
      if (hit.length > 1 && hit.some(k => (k.s > a.s && k.s < a.e) || (k.e > a.s && k.e < a.e))) {
        const s = Math.min(...hit.map(k => k.s)), e = Math.max(...hit.map(k => k.e));
        const merged = { s, e, k: e - s >= 2 ? 'u' : 'p' };
        tokens = tokens.filter(k => !(k.s >= s && k.e <= e));
        tokens.push(merged); tokens.sort((x, y) => x.s - y.s); changed = true; break;
      }
    }
  }
  return tokens;
}
function ksInner(t, s, e, ann) {
  let out = '', i = s;
  ann.filter(a => a.s >= s && a.e <= e).forEach(a => {
    out += ksEsc(t.slice(i, a.s)) + `<ruby>${ksEsc(t.slice(a.s, a.e))}<rt>${ksEsc(a.r)}</rt></ruby>`; i = a.e;
  });
  return out + ksEsc(t.slice(i, e));
}
// teks (dengan furigana opsional) → HTML: ruby + kata bisa di-tap
function ksRender(raw) {
  const { plain: t, ann } = ksParse(raw);
  const toks = ksMergeRuby(ksTokens(t), ann, t);
  return toks.map(k => {
    const inner = ksInner(t, k.s, k.e, ann), txt = ksEsc(t.slice(k.s, k.e));
    if (k.k === 'w') return `<span class="ks-w" data-i="${k.i}">${inner}</span>`;
    if (k.k === 'c') return `<span class="ks-w ks-c" data-u="${txt}">${inner}</span>`;
    if (k.k === 'u') return `<span class="ks-u" data-u="${txt}">${inner}</span>`;
    return inner;
  }).join('');
}
// ruby saja, tanpa tap kata (dipakai di daftar isi — barisnya sudah berupa link; judul di halaman baca pakai ksRender)
function ksRb(raw) { const { plain: t, ann } = ksParse(raw); return ksInner(t, 0, t.length, ann); }

// ─── daftar isi (目次) ───
// kelompok (Pembuka / Doboku / Kenchiku / …) = bab yang sub-bab pertamanya diawali blok ['div', label, sub]
function ksGrpHead(ch) { const fd = ch.field; if (!fd || fd.chapters[0] !== ch) return ''; return `<div class="ks-grp" id="ksF${fd.i}"><b>${ksEsc(fd.label)}</b>${fd.sub ? `<span>${ksEsc(fd.sub)}</span>` : ''}<small>${fd.chapters.length} bab</small></div>`; }
function ksJumpField(i) { const e = document.getElementById('ksF' + i); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
const ksChNum = n => n > 10 ? Math.floor(n / 10) : n;
// id buku bidang lain berawalan T (Kenchiku) / L (Lifeline): T5.1.1 = 5.1.1 di buku Kenchiku supaya tidak bentrok dengan id buku utama; di daftar isi awalan T disembunyikan
const ksIdLb = id => /^[TL]\d+$/.test(id) ? '·' : id.replace(/^[TL](?=\d)/, '');
function ksList() {
  const el = document.getElementById('ksList');
  const nav = KS_FIELDS.length > 1 ? '<nav class="ks-fnav" aria-label="Bidang">' + KS_FIELDS.map(fd => `<button class="ks-fchip" onclick="ksJumpField(${fd.i})">${ksEsc(fd.label)}<small>${fd.chapters.length} bab</small></button>`).join('') + '</nav>' : '';
  el.innerHTML = '<div class="ks-toc"><div id="ksResume">' + ksResumeHtml() + '</div>' + nav + KENSETSU.chapters.map(ch => ksGrpHead(ch) + `
    <section class="ks-ch">
      <div class="ks-ch-head">
        <div class="ks-ch-no">${ksChNo(ch.n)}${KS_FIELDS.length > 1 ? `<span class="ks-ftag">${ksEsc(ch.field.label)}</span>` : ''}</div>
        <div class="ks-ch-t">${ksRb(ch.title)}</div>
        <button class="ks-btn ks-btn-sm" onclick="ksSummarizeChapter(${ch.n})">✦ Rangkum bab</button>
      </div>
      <div class="ks-sum" id="ksChSum${ch.n}" hidden></div>
      ${KS_SECS.filter(x => x.ch === ch && !x.nohead).map(s => `
        <a class="ks-row ks-d${s.id.split('.').length}" href="#p${s.startPage}">
          <span class="ks-row-n">${ksIdLb(s.id)}</span>
          <span class="ks-row-t">${ksRb(s.t)}</span>
          <span class="ks-row-dots"></span>
          <span class="ks-row-p">${ksPgLb(s.startPage)}</span>
        </a>`).join('')}
    </section>`).join('') + '</div>';
}

// ─── preferensi baca: furigana, terjemahan semua, ukuran huruf ───
function ksPref(k, d) { try { const v = localStorage.getItem('nihongo_ks_' + k); return v === null ? d : v; } catch (e) { return d; } }
function ksSetPref(k, v) { try { localStorage.setItem('nihongo_ks_' + k, v); } catch (e) {} }
function ksApplyPrefs() {
  const furi = ksPref('furi', '1') !== '0', mode = ksMode(), fs = parseInt(ksPref('fs', '0')) || 0;
  ['ksRead', 'ksHome'].forEach(id => { const e = document.getElementById(id); if (e) e.classList.toggle('nofuri', !furi); });
  const body = document.getElementById('ksBody');
  if (body) { body.classList.toggle('show-all', mode === 'dua'); body.classList.toggle('id-top', ksPref('idtop', '0') === '1'); body.classList.toggle('mode-id', mode === 'id'); }
  document.querySelectorAll('#ksSeg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === mode));
  const rd = document.getElementById('ksRead'); if (rd) rd.style.setProperty('--ks-fs', (1 + fs * 0.1).toFixed(2));
  const so = document.getElementById('ksSwOrder'), idTop = ksPref('idtop', '0') === '1'; if (so) so.setAttribute('aria-pressed', idTop);
  const ov = document.getElementById('ksOrderVal'); if (ov) ov.textContent = idTop ? 'di atas' : 'di bawah';
  const sf = document.getElementById('ksSwFuri'), fv = document.getElementById('ksFsVal');
  if (sf) sf.setAttribute('aria-pressed', furi);
  if (fv) fv.textContent = Math.round((1 + fs * 0.1) * 100) + '%';
}
// mode bahasa: jp = Jepang saja · dua = Jepang + terjemahan di bawahnya · id = teks Jepang diganti terjemahan Indonesia
function ksMode() { const m = ksPref('mode', ksPref('alltr', '0') === '1' ? 'dua' : 'jp'); return ['jp', 'dua', 'id'].includes(m) ? m : 'jp'; }
function ksSetMode(m) { ksSetPref('mode', m); ksApplyPrefs(); }
function ksTogglePref(k) { ksSetPref(k, ksPref(k, k === 'furi' ? '1' : '0') === '1' ? '0' : '1'); ksApplyPrefs(); }
function ksStepFont(d) { ksSetPref('fs', Math.max(-2, Math.min(5, (parseInt(ksPref('fs', '0')) || 0) + d))); ksApplyPrefs(); }
function ksToggleTools(e) {
  if (e) e.stopPropagation();
  const p = document.getElementById('ksPop'); if (!p) return;
  p.hidden = !p.hidden;
}
document.addEventListener('click', e => { const p = document.getElementById('ksPop'); if (p && !p.hidden && !e.target.closest('.ks-tools')) p.hidden = true; });

// ─── pembaca (halaman buku) ───
function ksPrevHasTr(sec, i) { for (let k = i - 1; k >= 0; k--) { const x = sec.b[k]; if (x[0] === 'pb') continue; return !!(x[2] && x[0] !== 'tbl'); } return false; }
function ksBlock(b, key, cont) {
  const [type, jp, id] = b;
  if (type === 'tbl') {
    const mk = (rows, cls, fb) => `<div class="ks-tbl-wrap ${cls}"><table class="ks-tbl">${rows.map((r, ri) => '<tr>' + r.map((c, ci) => { const t = fb ? (c ? ksEsc(c) : ksRender(jp[ri][ci])) : ksRender(c); return ri === 0 ? `<th>${t}</th>` : `<td>${t}</td>`; }).join('') + '</tr>').join('')}</table></div>`;
    // elemen ke-3 blok tabel = terjemahan (array baris x kolom); sel kosong → jatuh ke teks Jepang
    return mk(jp, 'ks-tbl-jp', false) + (Array.isArray(id) ? mk(id, 'ks-tbl-tr', true) : '');
  }
  if (type === 'pb' || type === 'div') return '';
  // elemen ke-3 blok 'f' = path gambar di bucket Supabase 'book-images' (atau URL penuh)
  if (type === 'f') return (id && window.NR ? `<img class="ks-img" loading="lazy" alt="" src="${ksEsc(NR.imgUrl(id))}">` : '') + `<div class="ks-fig"><span class="ks-fig-l">図</span>${ksRender(jp)}</div>`;
  if (cont && !id) return `<div class="ks-b ks-p ks-pc ks-cont" id="${key}"><div class="ks-jp">${ksRender(jp)}</div></div>`;
  const tr = id ? `<div class="ks-tr">${ksEsc(id)}</div>` : `<div class="ks-tr ks-tr-empty">Belum diterjemahkan</div>`;
  return `<div class="ks-b ks-${type === 'pc' ? 'p ks-pc' : type}${id ? '' : ' ks-notr'}" id="${key}">
    <div class="ks-jp">${type === 'li' ? '<span class="ks-dot">・</span>' : ''}${ksRender(jp)}</div>
    <button class="ks-yaku${id ? ' has' : ''}" aria-label="Terjemahan" title="Terjemahan / Jepang" onclick="this.parentNode.classList.toggle('open')"><span class="y1">訳</span><span class="y2">日</span></button>
    ${tr}
  </div>`;
}
function ksPgName(p) { return p.div ? '◆ ' + p.label : (p.app ? 'Lampiran ' : 'Hal. ') + p.label; }
function ksPageLabel(pg) { if (pg.div) return pg.sub || pg.label; const sc = (pg.items.find(it => !it.sec.nohead) || pg.items[0]).sec; return sc.nohead ? ksChNo(sc.ch.n) + ' ' + ksPlain(sc.ch.title) : sc.id + ' ' + ksPlain(sc.t); }
function ksPageText(pg) { return pg.items.map(it => ksBlocksText(it.idx.map(i => it.sec.b[i]))).join('\n'); }
function ksReadPage(n) {
  const pg = KS_PAGE[n], el = document.getElementById('ksRead');
  if (!pg) { location.hash = ''; return; }
  KS_CUR = n;
  if (!KS_KEEP) ksSaveLast(n, KS_RESUME !== null ? KS_RESUME : 0);
  const prev = KS_PAGES[pg.i - 1], next = KS_PAGES[pg.i + 1];
  if (pg.div) { ksReadDivider(pg, prev, next, el); return; }
  const sumCached = ksLoad(KS_SUM_KEY)[ksSumKey('pg' + n, ksPageText(pg))];
  const first = pg.items[0].sec;
  const hasOpen = pg.items.some(it => it.head && it.sec.idx === 0);
  const content = pg.items.map(it => {
    const sc = it.sec; let h = '';
    if (it.head && sc.idx === 0) h += `<div class="ks-chopen"><span>${ksChNo(sc.ch.n)}</span><b>${ksRender(sc.ch.title)}</b></div>`;
    if (it.head && !sc.nohead) h += `<h2 class="ks-h2${sc.id.split('.').length > 2 ? ' ks-h2-s' : ''}"><span class="ks-h2-n">${sc.id}</span><span class="ks-h2-t">${ksRender(sc.t)}</span></h2>`;
    return h + it.idx.map(i => ksBlock(sc.b[i], 'ksb_' + sc.id + '_' + i, sc.b[i][0] === 'pc' && ksPrevHasTr(sc, i))).join('');
  }).join('');
  el.innerHTML = `
    <div class="ks-tools">
      <div class="ks-bar2">
        <a class="ks-bi" href="#" aria-label="Kembali ke daftar isi" title="Daftar isi"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></a>
        <label class="ks-bpg"><span class="ks-bpg-t">${pg.app ? 'Lampiran ' + pg.label : 'Hal. ' + n}<small>${pg.app ? '' : ' / ' + KS_LAST}</small></span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg><select aria-label="Pilih halaman" onchange="ksGoPage(this.value)">${KS_PAGES.map(p => `<option value="${p.n}"${p.n === n ? ' selected' : ''}>${p.div ? '◆ ' + p.label : p.app ? 'Lampiran ' + p.label : 'Hal. ' + p.n + ' / ' + KS_LAST}</option>`).join('')}</select></label>
        <button class="ks-bi" aria-label="Rangkum halaman ini" title="Rangkum halaman ini" onclick="ksSummarizePage()"><span class="ks-star">✦</span><span class="ks-lbl">Rangkum</span></button>
        <button class="ks-bi" aria-label="Pengaturan baca" title="Tampilan" onclick="ksToggleTools(event)"><span class="ks-aa">Aa</span></button>
      </div>
      <div class="ks-pop" id="ksPop" hidden>
        <div class="ks-pop-row"><span>Furigana</span><button class="ks-sw" id="ksSwFuri" aria-pressed="true" onclick="ksTogglePref('furi')"></button></div>
        <div class="ks-pop-row ks-pop-col"><span>Bahasa bacaan</span><div class="ks-seg" id="ksSeg"><button data-m="jp" onclick="ksSetMode('jp')">日本語</button><button data-m="dua" onclick="ksSetMode('dua')">Dua-duanya</button><button data-m="id" onclick="ksSetMode('id')">Indonesia</button></div></div>
        <div class="ks-pop-row"><span>Terjemahan Indonesia: <b id="ksOrderVal">di bawah</b> <small>(mode Dua-duanya)</small></span><button class="ks-sw" id="ksSwOrder" aria-pressed="false" onclick="ksTogglePref('idtop')"></button></div>
        <div class="ks-pop-row"><span>Ukuran huruf</span><span class="ks-step"><button onclick="ksStepFont(-1)" aria-label="Kecilkan">A−</button><b id="ksFsVal">100%</b><button onclick="ksStepFont(1)" aria-label="Besarkan">A+</button></span></div>
      </div>
    </div>
    <article class="ks-page">
      ${hasOpen ? '' : `<div class="ks-run"><span>${ksChNo(first.ch.n)} ${ksRb(first.ch.title)}</span></div>`}
      <div class="ks-sum" id="ksSecSum" ${sumCached ? '' : 'hidden'}>${sumCached ? ksSumHtml(sumCached) : ''}</div>
      <div class="ks-body" id="ksBody">${content}</div>
      <div class="ks-folio">${n}</div>
    </article>
    <nav class="ks-nav">
      ${prev ? `<a class="ks-navcard" href="#p${prev.n}"><small>← Sebelumnya${!prev.app && !prev.div && !pg.app && prev.n !== n - 1 ? ` (${ksGapTxt(prev.n + 1, n - 1)})` : ''}</small><span>${prev.div ? ksEsc(ksPgName(prev)) : ksPgName(prev) + ' · ' + ksEsc(ksPageLabel(prev))}</span></a>` : '<span></span>'}
      ${next ? `<a class="ks-navcard ks-navcard-r" href="#p${next.n}"><small>${!next.app && !next.div && !pg.app && next.n !== n + 1 ? `(${ksGapTxt(n + 1, next.n - 1)}) ` : ''}Berikutnya →</small><span>${next.div ? ksEsc(ksPgName(next)) : ksPgName(next) + ' · ' + ksEsc(ksPageLabel(next))}</span></a>` : '<span></span>'}
    </nav>`;
  ksApplyPrefs();
  document.getElementById('ksBody').onclick = ksWordClick;
  // geser kiri/kanan = halaman berikutnya/sebelumnya
  // (pinch-zoom / dua jari / sedang di-zoom TIDAK dihitung sebagai geser halaman)
  const art = el.querySelector('.ks-page'); let sx = 0, sy = 0, ok = false;
  const zoomed = () => window.visualViewport && window.visualViewport.scale > 1.02;
  art.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; ok = e.touches.length === 1 && !zoomed() && !e.target.closest('.ks-tbl-wrap'); }, { passive: true });
  art.addEventListener('touchmove', e => { if (e.touches.length > 1) ok = false; }, { passive: true });
  art.addEventListener('touchend', e => {
    if (!ok || zoomed()) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 70 && Math.abs(dy) < 45 && Math.abs(dx) > Math.abs(dy) * 2) ksStep(dx < 0 ? 1 : -1);
  }, { passive: true });
  if (KS_JUMP !== null) {
    const t = document.getElementById(KS_JUMP);
    KS_JUMP = null;
    if (t) { t.scrollIntoView({ block: 'center' }); t.classList.add('flash'); setTimeout(() => t.classList.remove('flash'), 1800); return; }
  }
  if (KS_RESUME !== null) {   // dari kartu "Lanjutkan membaca": kembali ke posisi terakhir
    const r = KS_RESUME; KS_RESUME = null;
    const go = () => window.scrollTo(0, Math.max(0, r * (document.documentElement.scrollHeight - window.innerHeight)));
    go(); requestAnimationFrame(() => { go(); setTimeout(go, 250); });
    return;
  }
  if (!KS_KEEP) window.scrollTo(0, 0);
}
function ksReadDivider(pg, prev, next, el) {
  const nm = p => ksEsc(ksPgName(p)) + (p.div ? '' : ' · ' + ksEsc(ksPageLabel(p)));
  el.innerHTML = `
    <div class="ks-tools"><div class="ks-bar2">
      <a class="ks-bi" href="#" aria-label="Kembali ke daftar isi" title="Daftar isi"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></a>
      <label class="ks-bpg"><span class="ks-bpg-t">◆ ${ksEsc(pg.label)}</span><select aria-label="Pilih halaman" onchange="ksGoPage(this.value)">${KS_PAGES.map(p => `<option value="${p.n}"${p.n === pg.n ? ' selected' : ''}>${p.div ? '◆ ' + p.label : p.app ? 'Lampiran ' + p.label : 'Hal. ' + p.n + ' / ' + KS_LAST}</option>`).join('')}</select></label>
    </div></div>
    <article class="ks-page ks-divpage"><div class="ks-div"><span class="ks-div-l">${ksEsc(pg.label)}</span>${pg.sub ? `<b class="ks-div-s">${ksEsc(pg.sub)}</b>` : ''}</div></article>
    <nav class="ks-nav">
      ${prev ? `<a class="ks-navcard" href="#p${prev.n}"><small>← Sebelumnya</small><span>${nm(prev)}</span></a>` : '<span></span>'}
      ${next ? `<a class="ks-navcard ks-navcard-r" href="#p${next.n}"><small>Berikutnya →</small><span>${nm(next)}</span></a>` : '<span></span>'}
    </nav>`;
  const art = el.querySelector('.ks-page'); let sx = 0, sy = 0;
  art.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  art.addEventListener('touchend', e => { const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; if (Math.abs(dx) > 70 && Math.abs(dy) < 45 && Math.abs(dx) > Math.abs(dy) * 2) ksStep(dx < 0 ? 1 : -1); }, { passive: true });
  window.scrollTo(0, 0);
}
function ksGoPage(n) { n = parseInt(n); if (KS_PAGE[n]) location.hash = '#p' + n; }
function ksStep(d) { const pg = KS_PAGE[KS_CUR], t = pg && KS_PAGES[pg.i + d]; if (t) ksGoPage(t.n); }
document.addEventListener('keydown', e => {
  if (!KS_CUR || document.getElementById('ksRead').hidden || /INPUT|TEXTAREA|SELECT/.test((e.target.tagName || ''))) return;
  if (document.querySelector('.fs-overlay.show, .kamus-overlay.show')) return;
  if (e.key === 'ArrowRight') ksStep(1); else if (e.key === 'ArrowLeft') ksStep(-1);
});

// ─── routing via hash ───
function ksRoute() {
  const raw = decodeURIComponent(location.hash.replace(/^#/, ''));
  const m = raw.match(/^p(\d+)$/);
  let n = m ? parseInt(m[1]) : (ksSec(raw) ? ksSec(raw).startPage : 0);
  const show = !!KS_PAGE[n];
  if (!m && show) history.replaceState(null, '', '#p' + n);   // tautan lama #1.5.1 → #p4
  document.getElementById('ksHome').hidden = show;
  document.getElementById('ksRead').hidden = !show;
  if (show) ksReadPage(n); else { KS_CUR = 0; ksResumeRefresh(); ksSearch(); }
}
function ksOpen(id, paraIdx) {
  const has = paraIdx !== undefined && paraIdx !== null;
  const n = has ? ksPageOf(id, paraIdx) : ksSec(id).startPage;
  KS_JUMP = has ? 'ksb_' + id + '_' + paraIdx : null;
  if (location.hash === '#p' + n) ksRoute(); else location.hash = '#p' + n;
}

// ─── search: jp (tanpa furigana) + terjemahan + judul sub-bab, dengan filter (komponen filter-sheet) ───
let KS_SEARCH_T = null, KS_FS = null;
const KS_TYPE_LABEL = { p: 'Paragraf', h: 'Judul kecil', li: 'Butir', f: 'Keterangan gambar' };
function ksFilterState() { return KS_FS ? KS_FS.getState() : { where: [], field: [], ch: [], types: [] }; }
function ksFlat(s) { return String(s).toLowerCase().replace(/\s+/g, ''); }
function ksHits(q, f) {
  const where = f.where.length ? f.where : ['jp', 'id', 'judul'];
  const hits = [];
  KS_SECS.forEach(s => {
    if (f.field && f.field.length && !f.field.includes(String(s.ch.field.i))) return;
    if (f.ch.length && !f.ch.includes(String(s.ch.n))) return;
    if ((q ? ksFlat(s.id + ksPlain(s.t)).includes(q) : (f.where.length === 1 && f.where[0] === 'judul')) && where.includes('judul') && !f.types.length) hits.push({ s, i: null, txt: s.id + ' ' + ksPlain(s.t), kind: 'judul' });
    s.b.forEach((b, i) => {
      if (b[0] === 'tbl' || b[0] === 'pb' || b[0] === 'div') return;
      if (f.types.length && !f.types.includes(b[0] === 'pc' ? 'p' : b[0])) return;
      const tr = b[0] !== 'f' && typeof b[2] === 'string' ? b[2] : '';   // elemen ke-3 blok 'f' = path gambar, bukan terjemahan
      if (!q) {   // tanpa kata kunci: daftar blok sesuai "Cari di" (hanya Terjemahan → tampilkan terjemahannya)
        if (f.where.length === 1 && f.where[0] === 'id') { if (tr) hits.push({ s, i, txt: tr, kind: 'ID' }); return; }
        if (f.where.length === 1 && f.where[0] === 'judul') return;
        hits.push({ s, i, txt: ksPlain(b[1]), kind: 'JP' }); return;
      }
      if (where.includes('jp') && ksFlat(ksPlain(b[1])).includes(q)) hits.push({ s, i, txt: ksPlain(b[1]), kind: 'JP' });
      if (where.includes('id') && tr && ksFlat(tr).includes(q)) hits.push({ s, i, txt: tr, kind: 'ID' });
    });
  });
  return hits;
}
function ksQuery() { return ksFlat(document.getElementById('ksQ').value || ''); }
function ksOnSearch() { clearTimeout(KS_SEARCH_T); KS_SEARCH_T = setTimeout(ksSearch, 160); }
function ksInitFilter() {
  const chs = KENSETSU.chapters;
  KS_FS = createFilterSheet({
    title: 'Filter',
    groups: [
      { key: 'where', label: 'CARI DI', type: 'multi', options: [{ v: 'jp', t: 'Teks Jepang' }, { v: 'id', t: 'Terjemahan' }, { v: 'judul', t: 'Judul' }], hint: 'Kosong = cari di semuanya.' },
      ...(KS_FIELDS.length > 1 ? [{ key: 'field', label: 'BIDANG', type: 'multi', options: KS_FIELDS.map(fd => ({ v: String(fd.i), t: fd.label })), hint: 'Kosong = semua bidang.' }] : []),
      { key: 'ch', label: 'BAB', type: 'multi', options: [].concat(...KS_FIELDS.map(fd => (KS_FIELDS.length > 1 ? [{ sep: fd.label }] : []).concat(fd.chapters.map(c => ({ v: String(c.n), t: c.n >= 90 ? 'Lampiran' : 'Bab ' + ksChNum(c.n) }))))) },
      { key: 'types', label: 'JENIS BAGIAN', type: 'multi', options: Object.keys(KS_TYPE_LABEL).map(k => ({ v: k, t: KS_TYPE_LABEL[k] })), hint: 'Memilih jenis bagian menyembunyikan hasil dari judul sub-bab.' }
    ],
    count: st => ksHits(ksQuery(), st).length,
    onApply: () => { ksSearch(); ksFilterBadge(); }
  });
  ksFilterBadge();
}
function ksFilterBadge() {
  const n = KS_FS ? KS_FS.activeCount() : 0, b = document.getElementById('ksFilterBtn');
  if (b) b.innerHTML = 'Filter' + (n ? ` <span class="fs-badge">${n}</span>` : '');
}
function ksSearch() {
  const raw = (document.getElementById('ksQ').value || '').trim(), q = ksQuery(), f = ksFilterState();
  const box = document.getElementById('ksResults'), list = document.getElementById('ksList');
  const active = KS_FS && KS_FS.activeCount() > 0;
  if (!q && !active) { box.innerHTML = ''; list.hidden = false; return; }
  list.hidden = true;
  const hits = ksHits(q, f);
  if (!hits.length) { box.innerHTML = '<div class="ks-empty">Tidak ada hasil.</div>'; return; }
  const re = raw ? new RegExp(ksEsc(raw).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi') : null;
  box.innerHTML = `<div class="ks-count">${hits.length} hasil${hits.length > 50 ? ' (50 pertama)' : ''}</div>` + hits.slice(0, 50).map(h => {
    const snip = h.txt;
    let p = raw ? snip.toLowerCase().indexOf(raw.toLowerCase()) : 0;
    if (p < 0) p = 0;
    const a = Math.max(0, p - 24), b = Math.min(snip.length, p + (raw ? raw.length : 0) + 40);
    const e = ksEsc(snip.slice(a, b));
    return `<div class="ks-hit" onclick="ksOpen('${h.s.id}'${h.i === null ? '' : ',' + h.i})">
      <div class="ks-hit-h"><b>${h.s.id}</b> ${ksEsc(ksPlain(h.s.t))} · hal. ${ksPgLb(h.i === null ? h.s.startPage : ksPageOf(h.s.id, h.i))} <span class="kcat">${h.kind}</span></div>
      <div class="ks-hit-t">${a > 0 ? '…' : ''}${re ? e.replace(re, m => '<mark>' + m + '</mark>') : e}${b < snip.length ? '…' : ''}</div>
    </div>`;
  }).join('');
}

// ─── popup kata ───
function ksSheetEl() {
  let ov = document.getElementById('ksOverlay');
  if (ov) return ov;
  ov = document.createElement('div');
  ov.id = 'ksOverlay'; ov.className = 'kamus-overlay';
  ov.innerHTML = `<div class="kamus-sheet"><div class="kamus-sheet-close"><button onclick="ksCloseSheet()">✕</button></div>
    <div class="kamus-sheet-body" id="ksSheetBody"></div></div>`;
  document.body.appendChild(ov);
  ov.addEventListener('click', e => { if (e.target === ov) ksCloseSheet(); });
  return ov;
}
function ksCloseSheet() { const ov = document.getElementById('ksOverlay'); if (ov) ov.classList.remove('show'); }
function ksWordClick(e) {
  const w = e.target.closest('.ks-w, .ks-u');
  if (!w) return;
  ksBuildLex();
  const blk = w.closest('.ks-b');
  const ctx = blk ? blk.querySelector('.ks-jp').textContent : '';
  if (w.dataset.i !== undefined) { openKamusSheet(KAMUS_ALL[parseInt(w.dataset.i)]); return; }
  ksOpenUnknown(w.dataset.u, ctx);
}
function ksOpenUnknown(word, ctx) {
  const ov = ksSheetEl(), body = document.getElementById('ksSheetBody');
  const c = ksCache()[word];
  body.dataset.word = word; body.dataset.ctx = ctx || '';
  body.innerHTML = `<div class="ks-sheet-lbl">${c ? 'HASIL AI · TERSIMPAN' : 'BELUM ADA DI KAMUS'}</div>
    <div class="ks-word">${ksEsc(word)}</div>
    <div id="ksSheetRes">${c ? ksWordResHtml(c) : '<div class="ks-muted">Ketuk <b>Tanya AI</b> untuk cara baca dan artinya.</div>'}</div>
    <div class="ks-sheet-act">
      <button class="ks-btn" id="ksAskBtn" onclick="ksAskWord()">✦ ${c ? 'Tanya ulang' : 'Tanya AI'}</button>
      ${c ? '<button class="ks-btn" onclick="ksForgetWord()">Hapus</button>' : ''}
    </div>`;
  ov.classList.add('show');
}
function ksWordResHtml(c) {
  const w = document.getElementById('ksSheetBody') ? document.getElementById('ksSheetBody').dataset.word : '';
  return `${c.yomi && c.yomi !== w ? `<div class="ks-yomi">${ksEsc(c.yomi)}</div>` : ''}<div class="kamus-sheet-arti">${ksEsc(c.arti || '')}</div>${c.catatan ? `<div class="kamus-note-box">${ksEsc(c.catatan)}</div>` : ''}`;
}
function ksNeedAI() {
  const sp = localStorage.getItem(AI_PROVIDER_STORE);
  if (sp && AI_ENDPOINTS[sp]) AI_PROVIDER = sp;
  return !localStorage.getItem(AI_KEY_STORE + '_' + AI_PROVIDER);
}
const KS_NOKEY = 'Belum ada API key. Atur dulu di menu <a href="../ai/">AI練習</a>, lalu coba lagi.';
async function ksAskWord() {
  const body = document.getElementById('ksSheetBody'), res = document.getElementById('ksSheetRes');
  const word = body.dataset.word, ctx = body.dataset.ctx;
  if (ksNeedAI()) { res.innerHTML = `<div class="ks-muted">${KS_NOKEY}</div>`; return; }
  const btn = document.getElementById('ksAskBtn'); btn.disabled = true;
  res.innerHTML = '<div class="ks-muted">Menanyakan ke AI…</div>';
  try {
    const out = await ksCallAI([
      { role: 'system', content: 'Kamu kamus Jepang-Indonesia untuk pelajar bahasa Jepang di bidang konstruksi (SSW Kensetsu). Jawab HANYA JSON valid tanpa teks lain.' },
      { role: 'user', content: `Kata: ${word}\nKalimat asal: ${ctx.slice(0, 300)}\n\nBalas JSON: {"yomi":"cara baca hiragana","arti":"arti singkat bahasa Indonesia","catatan":"satu kalimat penjelasan/nuansa dalam konteks konstruksi"}` }
    ]);
    const m = out.match(/\{[\s\S]*\}/);
    const obj = JSON.parse(m ? m[0] : out);
    const c = { yomi: String(obj.yomi || ''), arti: String(obj.arti || ''), catatan: String(obj.catatan || '') };
    ksLocal()[word] = c; ksSave(KS_WORDS_KEY, ksLocal()); ksCache()[word] = c;
    ksOpenUnknown(word, ctx);
    const b = document.getElementById('ksBody'); if (b) ksRefreshTokens();
  } catch (err) {
    res.innerHTML = `<div class="ks-muted">Gagal: ${ksEsc(ksAiErr(err))}</div>`;
    btn.disabled = false;
  }
}
function ksForgetWord() {
  const word = document.getElementById('ksSheetBody').dataset.word;
  delete ksLocal()[word]; ksSave(KS_WORDS_KEY, ksLocal()); delete ksCache()[word];
  ksCloseSheet(); ksRefreshTokens();
}
let KS_KEEP = false;   // true = render ulang halaman TANPA lompat ke atas (dipakai setelah Tanya AI)
function ksRefreshTokens() {
  if (!KS_CUR || document.getElementById('ksRead').hidden) return;
  const rd = document.getElementById('ksRead'), y = window.scrollY, h = rd.offsetHeight;
  const open = [...document.querySelectorAll('.ks-b.open')].map(e => e.id);
  rd.style.minHeight = h + 'px';   // tahan tinggi supaya halaman tidak menciut lalu loncat
  KS_KEEP = true;
  try { ksReadPage(KS_CUR); } finally { KS_KEEP = false; }
  open.forEach(i => { const e = document.getElementById(i); if (e) e.classList.add('open'); });
  window.scrollTo(0, y);
  requestAnimationFrame(() => { window.scrollTo(0, y); rd.style.minHeight = ''; });
}

// ─── rangkuman AI ───
function ksBlocksText(blocks) {
  return blocks.filter(b => b[0] !== 'pb' && b[0] !== 'div').map(b => {
    if (b[0] === 'tbl') return b[1].map(r => r.map(ksPlain).join(' | ')).join('\n');
    return ksPlain(b[1]);   // Jepang saja: terjemahan/path gambar (b[2]) tidak dikirim ke AI supaya muat di batas token
  }).join('\n');
}
function ksSecText(s) { return ksBlocksText(s.b); }
function ksSumKey(id, text) { let h = 0; for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0; return id + '|' + text.length + '|' + h; }
function ksMd(t) {
  const lines = ksEsc(t).split('\n'); let html = '', inList = false;
  lines.forEach(l => {
    const li = l.match(/^\s*[-*•]\s+(.*)/), fmt = s => s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    if (li) { if (!inList) { html += '<ul>'; inList = true; } html += '<li>' + fmt(li[1]) + '</li>'; }
    else { if (inList) { html += '</ul>'; inList = false; } if (l.trim()) html += '<p>' + fmt(l) + '</p>'; }
  });
  return html + (inList ? '</ul>' : '');
}
function ksSumHtml(text, id) { return `<div class="ks-sum-h">RANGKUMAN AI</div>${ksMd(text)}`; }
// ── pemanggilan AI yang tahan batas token provider (Groq gratis ±6.000 token/menit) ──
const KS_CHUNK = 2200;   // karakter Jepang per permintaan (± <4.500 token, termasuk prompt)
function ksChunks(text, max) {
  const out = []; let cur = '';
  const push = t => { if (cur && (cur + '\n' + t).length > max) { out.push(cur); cur = ''; } cur = cur ? cur + '\n' + t : t; };
  text.split('\n').forEach(line => {
    if (line.length <= max) { push(line); return; }
    line.split(/(?<=。)/).forEach(sent => { while (sent.length > max) { push(sent.slice(0, max)); sent = sent.slice(max); } if (sent) push(sent); });
  });
  if (cur) out.push(cur);
  return out;
}
function ksWaitSec(m) { const w = String(m).match(/try again in ([\d.]+)\s*(ms|s|m)\b/i); if (!w) return 0; return parseFloat(w[1]) * (w[2].toLowerCase() === 'ms' ? 0.001 : w[2].toLowerCase() === 'm' ? 60 : 1); }
function ksAiErr(err) {
  const m = String((err && err.message) || err || ''), code = (m.match(/API error (\d+)/) || [])[1];
  if (code === '401' || code === '403') return 'API key ditolak provider. Cek key di menu AI練習.';
  if (code === '413') return 'Teks terlalu besar untuk batas token AI-mu. Coba lagi, atau pilih model lain di menu AI練習.';
  if (code === '429') { const w = ksWaitSec(m); return 'Kena batas pemakaian AI (token/menit). Tunggu ' + (w ? '±' + Math.ceil(w) + ' detik' : 'sebentar') + ', lalu coba lagi.'; }
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Tidak bisa menghubungi provider AI. Cek koneksi internet.';
  return m;
}
async function ksCallAI(messages, onWait) {
  for (let t = 0; ; t++) {
    try { return await callAI(messages); }
    catch (err) {
      const m = String((err && err.message) || err);
      if (/API error 429/.test(m) && t < 3) {   // batas per menit: tunggu sesuai saran provider lalu ulangi
        const sec = Math.min(Math.max(ksWaitSec(m) + 1, 4), 30);
        if (onWait) onWait(Math.ceil(sec));
        await new Promise(r => setTimeout(r, sec * 1000));
        continue;
      }
      throw err;
    }
  }
}
const KS_SUM_SYS = 'Kamu asisten belajar untuk pekerja asing (SSW Kensetsu) di Jepang. Rangkum bacaan dalam bahasa Indonesia yang sederhana. Format: 3-6 poin singkat berawalan "- ". Sebut istilah Jepang penting beserta arti Indonesianya dalam kurung. Jangan menambah informasi di luar teks.';
async function ksRunSummary(box, key, label, text) {
  box.hidden = false;
  if (ksNeedAI()) { box.innerHTML = `<div class="ks-muted">${KS_NOKEY}</div>`; return; }
  const chunks = ksChunks(text, KS_CHUNK);
  const say = (m) => { box.innerHTML = `<div class="ks-muted">${m}</div>`; };
  try {
    const parts = [];
    for (let i = 0; i < chunks.length; i++) {
      const tag = chunks.length > 1 ? ` (${i + 1}/${chunks.length})` : '';
      say('AI sedang merangkum…' + tag);
      const sys = chunks.length > 1 ? KS_SUM_SYS.replace('3-6 poin', '2-4 poin') : KS_SUM_SYS;
      parts.push(await ksCallAI([
        { role: 'system', content: sys },
        { role: 'user', content: `Rangkum bagian buku berikut (${label}${chunks.length > 1 ? ', bagian ' + (i + 1) + ' dari ' + chunks.length : ''}):\n\n${chunks[i]}` }
      ], sec => say(`Menunggu batas AI ${sec} detik…${tag}`)));
    }
    let out = parts[0];
    if (parts.length > 1) {
      say('Menggabungkan rangkuman…');
      out = await ksCallAI([
        { role: 'system', content: KS_SUM_SYS },
        { role: 'user', content: `Gabungkan rangkuman bagian-bagian berikut (${label}) menjadi satu rangkuman utuh:\n\n${parts.join('\n\n')}` }
      ], sec => say(`Menunggu batas AI ${sec} detik…`));
    }
    const sums = ksLoad(KS_SUM_KEY); sums[key] = out; ksSave(KS_SUM_KEY, sums);
    box.innerHTML = ksSumHtml(out) + '<button class="smbtn" style="margin-top:.6rem" onclick="this.parentNode.hidden=true">Tutup</button>';
  } catch (err) { box.innerHTML = `<div class="ks-muted">Gagal: ${ksEsc(ksAiErr(err))}</div>`; }
}
function ksSummarizePage() {
  const pg = KS_PAGE[KS_CUR], text = ksPageText(pg);
  ksRunSummary(document.getElementById('ksSecSum'), ksSumKey('pg' + KS_CUR, text), 'halaman ' + ksPgLb(KS_CUR) + ' (' + ksPageLabel(pg) + ')', text);
}
function ksSummarizeChapter(n) {
  const ch = KENSETSU.chapters.find(c => c.n === n);
  // bab panjang: tiap sub-bab diwakili judul + ±450 karakter pertamanya (maks 6 bagian ≈ 13.000 karakter)
  const text = ch.sections.map(s => `## ${s.id} ${ksPlain(s.t)}\n${ksSecText(s).slice(0, 450)}`).join('\n\n').slice(0, KS_CHUNK * 6);
  ksRunSummary(document.getElementById('ksChSum' + n), ksSumKey('ch' + n, text), ksChNo(n) + ' ' + ksPlain(ch.title), text);
}

window.addEventListener('hashchange', ksRoute);
function initKensetsu() {
  document.body.classList.add('ks-on');   // matikan efek berat (noise fixed + blur header) di halaman ini
  ksBuildLex(); ksList(); ksInitFilter(); ksRoute(); ksApplyPrefs();
  let st; window.addEventListener('scroll', () => { if (!KS_CUR || document.getElementById('ksRead').hidden) return; clearTimeout(st); st = setTimeout(ksSaveScroll, 350); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) ksSaveScroll(); });
  window.addEventListener('pagehide', ksSaveScroll);
}

// ─── lanjutkan membaca ───
// Halaman terakhir + posisi scroll disimpan di nihongo_ks_last (ikut tersinkron ke akun). Posisi disimpan sebagai
// pecahan 0..1 dari panjang halaman, jadi tetap pas walau ukuran huruf atau layar berbeda.
const KS_LAST_KEY = 'nihongo_ks_last';
let KS_RESUME = null;
function ksSaveLast(n, r) { try { localStorage.setItem(KS_LAST_KEY, JSON.stringify({ n, r: Math.round(r * 1000) / 1000, ts: Date.now() })); } catch (e) {} }
function ksSaveScroll() {
  if (!KS_CUR || !KS_PAGE[KS_CUR] || document.getElementById('ksRead').hidden) return;
  const room = document.documentElement.scrollHeight - window.innerHeight;
  ksSaveLast(KS_CUR, room > 0 ? Math.min(1, Math.max(0, window.scrollY / room)) : 0);
}
function ksLastGet() { try { const o = JSON.parse(localStorage.getItem(KS_LAST_KEY) || 'null'); return o && KS_PAGE[o.n] ? o : null; } catch (e) { return null; } }
function ksAgo(ts) {
  const m = Math.floor((Date.now() - (ts || 0)) / 60000);
  if (!ts || m < 0) return '';
  if (m < 1) return 'baru saja';
  if (m < 60) return m + ' menit lalu';
  if (m < 1440) return Math.floor(m / 60) + ' jam lalu';
  return Math.floor(m / 1440) + ' hari lalu';
}
function ksResumeHtml() {
  const o = ksLastGet(); if (!o) return '';
  const pg = KS_PAGE[o.n], ago = ksAgo(o.ts), pct = Math.round((pg.i + 1) / KS_PAGES.length * 100);
  const where = pg.div ? ksEsc(pg.sub || pg.label) : ksEsc(ksPageLabel(pg));
  return `<button type="button" class="ks-resume" onclick="ksResume()"><span class="ks-resume-i"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg></span><span class="ks-resume-t"><small>LANJUTKAN MEMBACA${ago ? ' · ' + ago : ''}</small><b>${ksEsc(ksPgName(pg))}${pg.div ? '' : ' / ' + KS_LAST}</b><span>${where}</span></span><span class="ks-resume-p">${pct}%</span></button>`;
}
function ksResumeRefresh() { const el = document.getElementById('ksResume'); if (el) el.innerHTML = ksResumeHtml(); }
function ksResume() { const o = ksLastGet(); if (!o) return; KS_RESUME = o.r || 0; location.hash = '#p' + o.n; }
(function () {
  if (document.getElementById('ks-resume-css')) return;
  const st = document.createElement('style'); st.id = 'ks-resume-css';
  st.textContent = '#ksResume:empty{display:none}.ks-resume{display:flex;align-items:center;gap:.85rem;width:100%;text-align:left;margin:.2rem 0 1rem;padding:.85rem 1rem;background:var(--bg2);color:var(--text);border:1.5px solid var(--accent);border-radius:14px;cursor:pointer;font:inherit;box-shadow:var(--shadow)}' +
    '.ks-resume-i{flex:none;width:2.4rem;height:2.4rem;border-radius:50%;background:var(--accent);color:#fff;display:flex;align-items:center;justify-content:center;font-size:.9rem}' +
    '.ks-resume-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:.1rem}.ks-resume-t small{font-family:var(--font-mono);font-size:.64rem;letter-spacing:.06em;color:var(--accent)}.ks-resume-t b{font-size:1rem}' +
    '.ks-resume-t span{font-size:.8rem;color:var(--text2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ks-resume-p{flex:none;font-family:var(--font-mono);font-size:.74rem;color:var(--text3)}';
  document.head.appendChild(st);
})();

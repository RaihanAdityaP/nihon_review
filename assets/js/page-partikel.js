// page-partikel.js — NihonReview · halaman Partikel (UI v2)
// Daftar ringkas per jenis + filter ala Materi (kolom cari + kotak Jenis · Status) + lembar detail (penjelasan + contoh berromaji).
// Pakai gaya daftar & lembar dari bunpou.css (kelas bp-*), kotak filter dari tilefilter.css, sedikit tambahan di partikel.css.
// ─────────────────────────────────────────────────────

const PT_GRP_RANK = { dasar: 0, adv: 1, konj: 2, pola: 3 };
const PT_GRP_OPTS = [['dasar', 'Partikel Dasar'], ['adv', 'Partikel Lanjutan'], ['konj', 'Konjungsi Gramatikal'], ['pola', 'Pola Tata Bahasa']];
const PT_GRP_ICON = { dasar: 'は', adv: 'で', konj: 'の', pola: '型' };
let PT_ITEMS = [];
let ptFilter = null;   // kolom cari
let ptTF = null;       // kotak Jenis / Status

function ptBuildItems() {
  PT_ITEMS = [];
  (typeof PT !== 'undefined' && Array.isArray(PT) ? PT : []).forEach(p => PT_ITEMS.push(Object.assign({}, p, { grp: 'dasar', grpLabel: 'Partikel Dasar' })));
  const adv = (typeof PT_ADV !== 'undefined' && PT_ADV) || {};
  Object.keys(adv).forEach(k => {
    const g = /Konjungsi/i.test(k) ? 'konj' : /Pola/i.test(k) ? 'pola' : 'adv';
    const label = g === 'adv' ? 'Partikel Lanjutan' : k;
    (adv[k] || []).forEach(p => PT_ITEMS.push(Object.assign({}, p, { grp: g, grpLabel: label })));
  });
  PT_ITEMS.forEach(p => {
    p.id = p.sym + '|' + p.grp;
    p.search = ptStrip([p.sym, p.r, p.name, p.kind, p.desc, p.grpLabel,
      ...(p.ex || []).map(e => [e.jp, e.id, ptRom(e)].join(' '))].join(' ')).toLowerCase();
  });
}

function ptStrip(s) { return String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '); }
function ptEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }

// ─── progres "sudah paham" (disimpan di browser) ───
const PT_DONE_KEY = 'nihon_partikel_done';
let ptDone = new Set();
try { ptDone = new Set(JSON.parse(localStorage.getItem(PT_DONE_KEY) || '[]')); } catch (e) {}
function ptSaveDone() { try { localStorage.setItem(PT_DONE_KEY, JSON.stringify([...ptDone])); } catch (e) {} }

// ─────────────────────────────────────────────────────
// ROMAJI contoh kalimat
// Utama: kamus tulis-tangan (spasi antar kata rapi). Cadangan: konverter otomatis kana→romaji
// untuk kalimat baru yang belum ada di kamus.
// ─────────────────────────────────────────────────────
const PT_ROM = {
  'わたしはがくせいです。': 'Watashi wa gakusei desu.',
  'これはほんです。': 'Kore wa hon desu.',
  'きょうはさむいです。': 'Kyou wa samui desu.',
  'ねこがいます。': 'Neko ga imasu.',
  'わたしはコーヒーがすきです。': 'Watashi wa koohii ga suki desu.',
  'たかいですが、おいしいです。': 'Takai desu ga, oishii desu.',
  'ほんをよみます。': 'Hon o yomimasu.',
  'おちゃをのみます。': 'Ocha o nomimasu.',
  'えきをでます。': 'Eki o demasu.',
  'がっこうにいきます。': 'Gakkou ni ikimasu.',
  'つくえのうえにあります。': 'Tsukue no ue ni arimasu.',
  'さんじにあいましょう。': 'Sanji ni aimashou.',
  'こうえんであそびます。': 'Kouen de asobimasu.',
  'でんしゃでいきます。': 'Densha de ikimasu.',
  'がっこうでテストがあります。': 'Gakkou de tesuto ga arimasu.',
  'かぞくでちちがいちばんせがたかいです。': 'Kazoku de chichi ga ichiban se ga takai desu.',
  'とうきょうへいきます。': 'Toukyou e ikimasu.',
  'うちへかえります。': 'Uchi e kaerimasu.',
  'みぎへまがります。': 'Migi e magarimasu.',
  'わたしのほん': 'Watashi no hon',
  'にほんのきた': 'Nihon no kita',
  'がっこうのせんせい': 'Gakkou no sensei',
  'ねこといぬ': 'Neko to inu',
  'ともだちといきます。': 'Tomodachi to ikimasu.',
  'おちゃとコーヒー': 'Ocha to koohii',
  'わたしもがくせいです。': 'Watashi mo gakusei desu.',
  'これもいいです。': 'Kore mo ii desu.',
  'なにもたべません。': 'Nani mo tabemasen.',
  'これはほんですか？': 'Kore wa hon desu ka?',
  'いきますか？': 'Ikimasu ka?',
  'なんじですか？': 'Nanji desu ka?',
  'いいてんきですね。': 'Ii tenki desu ne.',
  'むずかしいですね。': 'Muzukashii desu ne.',
  'そうですね。': 'Sou desu ne.',
  'これはおいしいですよ。': 'Kore wa oishii desu yo.',
  'もうじかんですよ。': 'Mou jikan desu yo.',
  'だいじょうぶですよ。': 'Daijoubu desu yo.',
  'にほんからきました。': 'Nihon kara kimashita.',
  'くじからはじまります。': 'Kuji kara hajimarimasu.',
  'つかれたから、ねます。': 'Tsukareta kara, nemasu.',
  'えきまであるきます。': 'Eki made arukimasu.',
  'くじまではたらきます。': 'Kuji made hatarakimasu.',
  'ここまででいいです。': 'Koko made de ii desu.',
  'これだけください。': 'Kore dake kudasai.',
  'すこしだけたべた。': 'Sukoshi dake tabeta.',
  'かれだけがしっている。': 'Kare dake ga shitteiru.',
  'ひゃくえんしかない。': 'Hyaku-en shika nai.',
  'かれしかこなかった。': 'Kare shika konakatta.',
  'これしかできない。': 'Kore shika dekinai.',
  'こどもでもわかる。': 'Kodomo demo wakaru.',
  'おちゃでものみますか？': 'Ocha demo nomimasu ka?',
  'でも、むずかしいです。': 'Demo, muzukashii desu.',
  'ねことかいぬとかがすきです。': 'Neko toka inu toka ga suki desu.',
  'えいがとかみたい。': 'Eiga toka mitai.',
  'パンとかかいてきて。': 'Pan toka kaite kite.',
  'やすいし、おいしいし、いいです。': 'Yasui shi, oishii shi, ii desu.',
  'あめだし、さむいし、いきたくない。': 'Ame da shi, samui shi, ikitakunai.',
  'かれはやさしいし、かっこいい。': 'Kare wa yasashii shi, kakkoii.',
  'あめなので、いきません。': 'Ame na node, ikimasen.',
  'びょうきので、やすみます。': 'Byouki node, yasumimasu.',
  'じかんがないので、はやくして。': 'Jikan ga nai node, hayaku shite.',
  'べんきょうしたのに、おちた。': 'Benkyou shita noni, ochita.',
  'たかいのに、まずい。': 'Takai noni, mazui.',
  'はやくきたのに、もうおわった。': 'Hayaku kita noni, mou owatta.',
  'おんがくをききながら、べんきょうする。': 'Ongaku o kikinagara, benkyou suru.',
  'あるきながら、はなす。': 'Aruki nagara, hanasu.',
  'テレビをみながら、たべる。': 'Terebi o minagara, taberu.',
  'しゅくだいをしてから、あそぶ。': 'Shukudai o shite kara, asobu.',
  'てをあらってから、たべる。': 'Te o aratte kara, taberu.',
  'そつぎょうしてから、はたらく。': 'Sotsugyou shite kara, hataraku.',
  'よんだりかいたりした。': 'Yondari kaitari shita.',
  'あめがふったりやんだりしている。': 'Ame ga futtari yandari shiteiru.',
  'うたったりおどったりたのしんだ。': 'Utattari odottari tanoshinda.'
};

const PT_KANA = {
  'あ':'a','い':'i','う':'u','え':'e','お':'o','か':'ka','き':'ki','く':'ku','け':'ke','こ':'ko',
  'さ':'sa','し':'shi','す':'su','せ':'se','そ':'so','た':'ta','ち':'chi','つ':'tsu','て':'te','と':'to',
  'な':'na','に':'ni','ぬ':'nu','ね':'ne','の':'no','は':'ha','ひ':'hi','ふ':'fu','へ':'he','ほ':'ho',
  'ま':'ma','み':'mi','む':'mu','め':'me','も':'mo','や':'ya','ゆ':'yu','よ':'yo',
  'ら':'ra','り':'ri','る':'ru','れ':'re','ろ':'ro','わ':'wa','を':'o','ん':'n',
  'が':'ga','ぎ':'gi','ぐ':'gu','げ':'ge','ご':'go','ざ':'za','じ':'ji','ず':'zu','ぜ':'ze','ぞ':'zo',
  'だ':'da','ぢ':'ji','づ':'zu','で':'de','ど':'do','ば':'ba','び':'bi','ぶ':'bu','べ':'be','ぼ':'bo',
  'ぱ':'pa','ぴ':'pi','ぷ':'pu','ぺ':'pe','ぽ':'po','ぁ':'a','ぃ':'i','ぅ':'u','ぇ':'e','ぉ':'o'
};
const PT_COMBO = { 'ゃ': 'ya', 'ゅ': 'yu', 'ょ': 'yo' };
const PT_PUNCT = { '。': '.', '、': ',', '？': '?', '！': '!', '?': '?', '!': '!', '.': '.', ',': ',', '～': '', '〜': '' };
const PT_ATTACH = ['てから', 'ながら', 'たり'];
function ptToHira(s) { return s.replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)); }
function ptKey(jp) { return ptStrip(jp).replace(/\s+/g, ''); }

// Cadangan: konverter otomatis (kalimat kana saja). Mengembalikan '' kalau ada karakter yang tak dikenal (mis. kanji).
function ptRomajiAuto(jp) {
  const parts = String(jp || '').split(/<b class=['"]ph['"]>(.*?)<\/b>/);
  const chars = [];
  parts.forEach((seg, i) => {
    const ph = i % 2 === 1;
    seg = seg.replace(/<[^>]*>/g, '');
    if (ph) chars.push({ c: '', ph: true, mark: 'start', attach: PT_ATTACH.some(a => seg.startsWith(a)) });
    for (const ch of ptToHira(seg)) chars.push({ c: ch, ph });
    if (ph) chars.push({ c: '', ph: true, mark: 'end' });
  });
  let out = '', ok = true;
  for (let i = 0; i < chars.length; i++) {
    const x = chars[i], c = x.c, prev = i > 0 ? chars[i - 1] : null;
    if (x.mark === 'start') { if (out && !/\s$/.test(out) && !x.attach) out += ' '; continue; }
    if (x.mark === 'end') { out += ' '; continue; }
    if (c === ' ' || c === '\u3000') { if (!/\s$/.test(out)) out += ' '; continue; }
    if (PT_PUNCT[c] !== undefined) { out = out.replace(/\s+$/, '') + PT_PUNCT[c] + ' '; continue; }
    if (c === 'ー') { const m = out.match(/([aiueo])\s*$/); if (m) out += m[1]; continue; }
    if (c === 'っ') {
      const nx = chars.slice(i + 1).find(y => !y.mark), nr = nx ? (PT_KANA[nx.c] || '') : '';
      if (nr) out += nr.startsWith('ch') ? 't' : nr[0];
      continue;
    }
    if (c === 'は') {
      const pv = prev && !prev.mark ? prev : null;
      out += (x.ph || (pv && pv.c !== 'は' && !/[\s。、？！]/.test(pv.c))) ? 'wa' : 'ha';
      continue;
    }
    if (c === 'へ' && x.ph) { out += 'e'; continue; }
    const nx = chars[i + 1];
    if (nx && PT_COMBO[nx.c] && PT_KANA[c]) {
      const base = PT_KANA[c], y = PT_COMBO[nx.c];
      out += base.slice(0, -1) + (/^(shi|chi|ji)$/.test(base) ? y.slice(1) : y);
      i++; continue;
    }
    if (c === 'ん') {
      const n2 = chars.slice(i + 1).find(y => !y.mark);
      out += (n2 && /[あいうえおやゆよ]/.test(n2.c)) ? "n'" : 'n'; continue;
    }
    if (PT_KANA[c]) { out += PT_KANA[c]; continue; }
    if (/[a-zA-Z0-9]/.test(c)) { out += c; continue; }
    ok = false;
  }
  if (!ok) return '';
  out = out.replace(/\s+([.,?!])/g, '$1').replace(/\s+/g, ' ').trim();
  return out.charAt(0).toUpperCase() + out.slice(1);
}
function ptRom(e) { return e.r || PT_ROM[ptKey(e.jp)] || ptRomajiAuto(e.jp); }

// ─────────────────────────────────────────────────────
// DAFTAR
// ─────────────────────────────────────────────────────
const ptOpen = new Set();
let ptOpenInit = false;

function initPartikel() {
  ptBuildItems();
  const fEl = document.getElementById('partikelFilters');
  if (fEl && typeof createFilterBar === 'function') {
    ptFilter = createFilterBar(fEl, [], () => filterPartikel(), {
      countFn: () => document.querySelectorAll('#ptContent .bp-row:not([hidden])').length,
      search: { inputId: 'partikelSearchInput', placeholder: 'Cari partikel, romaji, atau arti…', historyKey: 'partikel', onInput: () => filterPartikel() }
    });
    ptFilter.render();
  }
  ptTF = createTileFilter({
    mount: document.getElementById('partikelTiles'),
    cols: 2,
    count: () => PT_ITEMS.filter(p => !p.hidden).length,
    onChange: () => filterPartikel(),
    tiles: [
      { id: 'jenis', icon: '助', title: 'Jenis', noun: 'jenis', search: 'Cari jenis…', sub: () => PT_GRP_OPTS.length + ' jenis',
        sections: () => [{ title: 'Jenis partikel', items: PT_GRP_OPTS.map(([k, l]) => ({ key: k, name: l, icon: PT_GRP_ICON[k], sub: PT_ITEMS.filter(p => p.grp === k).length + ' kartu' })) }] },
      { id: 'status', icon: '済', title: 'Status', noun: 'pilihan', search: 'Cari status…', sub: () => 'belum · paham',
        sections: () => {
          const d = PT_ITEMS.filter(p => ptDone.has(p.id)).length;
          return [{ title: 'Status belajar', items: [
            { key: 'belum', name: 'Belum paham', icon: '未', sub: (PT_ITEMS.length - d) + ' kartu' },
            { key: 'sudah', name: 'Sudah paham', icon: '済', sub: d + ' kartu' }
          ] }];
        } }
    ]
  });
  ptTF.render();
  renderPartikel();
}

function ptTileSize(sym) { const n = String(sym).length; return n <= 2 ? '' : n <= 4 ? ' md' : ' sm'; }

function renderPartikel() {
  const el = document.getElementById('ptContent');
  if (!el) return;
  const order = [...new Set(PT_ITEMS.map(p => p.grp))].sort((a, b) => PT_GRP_RANK[a] - PT_GRP_RANK[b]);
  if (!ptOpenInit) { order.forEach(g => ptOpen.add(g)); ptOpenInit = true; }
  let html = `<div class="bp-bar"><span id="ptSummary"></span></div>`;
  order.forEach(g => {
    const list = PT_ITEMS.filter(p => p.grp === g);
    const label = list[0].grpLabel;
    const open = ptOpen.has(g);
    html += `<section class="bp-tema${open ? ' open' : ''}" data-k="${ptEsc(g)}">
      <button type="button" class="bp-tema-h" aria-expanded="${open}" onclick="ptToggleSec(this)">
        <span class="bp-tema-t">${label}</span><span class="bp-tema-c"></span><span class="bp-arrow">▸</span>
      </button>
      <div class="bp-list">${list.map(p => {
        const i = PT_ITEMS.indexOf(p);
        return `<button type="button" class="bp-row pt-row" data-i="${i}" onclick="openPartikel(${i})">
          <span class="pt-tile${ptTileSize(p.sym)}">${p.sym}<small>${p.r || ''}</small></span>
          <span class="bp-row-main"><span class="bp-row-h">${p.name || p.kind || ''}</span><span class="bp-row-s">${p.desc || ''}</span></span>
          <span class="bp-row-meta"><span class="bp-row-n">${(p.ex || []).length}</span><span class="bp-tick">✓</span></span>
        </button>`;
      }).join('')}</div>
    </section>`;
  });
  html += `<div class="bp-empty" hidden>Tidak ada partikel yang cocok. Coba kata kunci atau filter lain.</div>`;
  el.innerHTML = html;
  ptRefreshDone();
  filterPartikel();
}
function ptToggleSec(btn) {
  const s = btn.parentElement, open = s.classList.toggle('open');
  btn.setAttribute('aria-expanded', open);
  if (open) ptOpen.add(s.dataset.k); else ptOpen.delete(s.dataset.k);
}
function ptRefreshDone() {
  const c = document.getElementById('ptContent'); if (!c) return;
  const per = {}; let total = 0;
  PT_ITEMS.forEach(p => {
    const d = ptDone.has(p.id); if (d) total++;
    const o = per[p.grp] || (per[p.grp] = { d: 0, n: 0 }); o.n++; if (d) o.d++;
  });
  c.querySelectorAll('.bp-row').forEach(r => r.classList.toggle('done', ptDone.has(PT_ITEMS[r.dataset.i].id)));
  c.querySelectorAll('.bp-tema').forEach(s => {
    const o = per[s.dataset.k], t = s.querySelector('.bp-tema-c'); if (o && t) t.textContent = o.d + '/' + o.n;
  });
  const sm = document.getElementById('ptSummary'); if (sm) sm.textContent = PT_ITEMS.length + ' kartu · ' + total + ' paham';
}

// cari + kotak filter (Jenis, Status). Pilihan dalam satu kotak = ATAU; antar kotak = DAN.
function filterPartikel() {
  const c = document.getElementById('ptContent'); if (!c) return;
  const inp = document.getElementById('partikelSearchInput');
  const q = ((inp && inp.value) || '').trim().toLowerCase();
  const terms = q.split(/\s+/).filter(Boolean);
  const jenis = ptTF ? ptTF.get('jenis') : new Set();
  const status = ptTF ? ptTF.get('status') : new Set();
  c.classList.toggle('bp-searching', !!q || jenis.size > 0 || status.size === 1);
  PT_ITEMS.forEach(p => {
    let ok = !q || p.search.includes(q) || terms.every(t => p.search.includes(t));
    if (ok && jenis.size && !jenis.has(p.grp)) ok = false;
    if (ok && status.size === 1 && status.has('sudah') !== ptDone.has(p.id)) ok = false;
    p.hidden = !ok;
  });
  c.querySelectorAll('.bp-row').forEach(r => { r.hidden = PT_ITEMS[r.dataset.i].hidden; });
  let any = false;
  c.querySelectorAll('.bp-tema').forEach(s => { const has = !!s.querySelector('.bp-row:not([hidden])'); s.hidden = !has; if (has) any = true; });
  const em = c.querySelector('.bp-empty'); if (em) em.hidden = any;
  if (ptFilter) ptFilter.refreshCount();
}

// ─────────────────────────────────────────────────────
// LEMBAR DETAIL
// ─────────────────────────────────────────────────────
let ptCur = -1, ptPushed = false;
const PT_JP_RE = /([〜～\u3040-\u30ff\u4e00-\u9fff][\u3040-\u30ff\u4e00-\u9fff々ー〜～＋・／]*)/g;
function ptJp(s) { return String(s).replace(PT_JP_RE, '<span class="bp-jp">$1</span>'); }

// penjelasan: "(1) ... (2) ..." -> langkah bernomor; selain itu kalimat pendek
function ptFmt(t) {
  t = String(t || '').replace(/\s+/g, ' ').trim();
  if (!t) return '';
  const np = t.split(/\s*\((\d{1,2})\)\s*/);
  if (np.length >= 5) {
    const intro = np[0].trim();
    let lis = '';
    for (let k = 1; k < np.length; k += 2) lis += `<li><span class="bp-num">${np[k]}</span><div>${ptJp((np[k + 1] || '').replace(/[;；]\s*$/, '').trim())}</div></li>`;
    return (intro ? `<p>${ptJp(intro)}</p>` : '') + `<ol class="bp-steps">${lis}</ol>`;
  }
  const sents = t.replace(/([.!?。])\s+(?=[A-Z〜～「（(◆※\u3040-\u30ff\u4e00-\u9fff])/g, '$1\u0001').split('\u0001').map(s => s.trim()).filter(Boolean);
  if (sents.length >= 3) return `<ul class="bp-pts">${sents.map(s => `<li>${ptJp(s)}</li>`).join('')}</ul>`;
  return sents.map(s => `<p>${ptJp(s)}</p>`).join('');
}

function ptEnsureSheet() {
  if (document.getElementById('ptSheet')) return;
  const d = document.createElement('div');
  d.id = 'ptSheet'; d.className = 'bp-overlay'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-hidden', 'true');
  d.innerHTML = `<div class="bp-sheet">
    <div class="bp-top">
      <button type="button" class="bp-ic" aria-label="Tutup" onclick="closePartikelSheet()">✕</button>
      <div class="bp-crumb"></div><div class="bp-pos"></div>
    </div>
    <div class="bp-scroll" id="ptScroll"></div>
    <div class="bp-foot">
      <button type="button" class="bp-nav" id="ptPrev" onclick="ptGo(-1)">‹ Sebelumnya</button>
      <button type="button" class="bp-done" id="ptDoneBtn" onclick="ptToggleDone()">Tandai paham</button>
      <button type="button" class="bp-nav" id="ptNext" onclick="ptGo(1)">Berikutnya ›</button>
    </div>
  </div>`;
  document.body.appendChild(d);
  d.addEventListener('click', e => { if (e.target === d) closePartikelSheet(); });
  document.addEventListener('keydown', e => {
    if (!d.classList.contains('show')) return;
    if (e.key === 'Escape') closePartikelSheet();
    else if (e.key === 'ArrowRight') ptGo(1);
    else if (e.key === 'ArrowLeft') ptGo(-1);
  });
  window.addEventListener('popstate', () => { if (d.classList.contains('show')) { ptPushed = false; ptHide(); } });
}
function ptVisible() { const v = []; PT_ITEMS.forEach((p, i) => { if (!p.hidden) v.push(i); }); return v; }

function openPartikel(i) {
  ptEnsureSheet();
  ptCur = i;
  ptPaintSheet();
  const sh = document.getElementById('ptSheet');
  sh.classList.add('show'); sh.setAttribute('aria-hidden', 'false');
  document.documentElement.classList.add('fs-lock');
  if (!ptPushed) { try { history.pushState({ pt: 1 }, ''); ptPushed = true; } catch (e) {} }
}
function ptHide() {
  const sh = document.getElementById('ptSheet'); if (!sh) return;
  sh.classList.remove('show'); sh.setAttribute('aria-hidden', 'true');
  document.documentElement.classList.remove('fs-lock');
}
function closePartikelSheet() {
  ptHide();
  if (ptPushed) { ptPushed = false; try { history.back(); } catch (e) {} }
}

function ptExHtml(e, n) {
  const r = ptRom(e);
  return `<div class="bp-ex"><span class="bp-ex-n">${n + 1}</span><div class="bp-ex-b"><div class="bp-ex-jp">${e.jp}</div>${r ? `<div class="bp-ex-rom">${r}</div>` : ''}<div class="bp-ex-id">${e.id || ''}</div></div></div>`;
}

function ptPaintSheet() {
  const p = PT_ITEMS[ptCur]; if (!p) return;
  const sh = document.getElementById('ptSheet');
  const vis = ptVisible(), pos = vis.indexOf(ptCur);
  sh.querySelector('.bp-crumb').textContent = p.grpLabel;
  sh.querySelector('.bp-pos').textContent = (pos + 1) + ' / ' + vis.length;
  const kind = p.kind ? `<div class="pt-kind">${p.kind}</div>` : '';
  const sc = document.getElementById('ptScroll');
  sc.innerHTML = `<div class="pt-hero">
      <div class="pt-big${ptTileSize(p.sym)}">${p.sym}</div>
      <div><div class="pt-rom">${p.r || ''}</div>${kind}</div>
    </div>
    <h2 class="pt-name">${p.name || ''}</h2>
    <div class="bp-sec k-fn"><span class="bp-sec-l">Penjelasan</span><div class="bp-sec-b">${ptFmt(p.desc)}</div></div>
    <div class="bp-ex-h">Contoh <small>${(p.ex || []).length}</small></div>
    ${(p.ex || []).map((e, n) => ptExHtml(e, n)).join('')}`;
  document.getElementById('ptPrev').disabled = pos <= 0;
  document.getElementById('ptNext').disabled = pos >= vis.length - 1;
  ptPaintDone();
  sc.scrollTop = 0;
}
function ptGo(dir) {
  const vis = ptVisible(), pos = vis.indexOf(ptCur), np = pos + dir;
  if (np < 0 || np >= vis.length) return;
  ptCur = vis[np]; ptPaintSheet();
}
function ptPaintDone() {
  const p = PT_ITEMS[ptCur], b = document.getElementById('ptDoneBtn'); if (!p || !b) return;
  const d = ptDone.has(p.id);
  b.classList.toggle('on', d); b.textContent = d ? '✓ Sudah paham' : 'Tandai paham';
}
function ptToggleDone() {
  const p = PT_ITEMS[ptCur]; if (!p) return;
  if (ptDone.has(p.id)) ptDone.delete(p.id); else ptDone.add(p.id);
  ptSaveDone(); ptRefreshDone(); ptPaintDone();
}

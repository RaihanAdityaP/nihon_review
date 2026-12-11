// ai-app.js — halaman AI bergaya chatbot: banyak percakapan tersimpan (riwayat), mode dipilih lewat menu.
// Mode: Tanya Sensei (bebas) · Ngobrol/Kaiwa · Latihan Kata · Latihan Kalimat (bunpou) · Tanya Kensetsu (jawab dari kutipan buku). Alat tambahan: Latihan Menulis (ai-hub.js).
// Riwayat disimpan di localStorage (perangkat ini saja). Pemanggilan AI lewat callAI() di ai-settings.js.
(function () {
  'use strict';
  const CH_KEY = 'nihongo_ai_chats_v1', ACT_KEY = 'nihongo_ai_chat_active', CATS_KEY = 'nihongo_ai_cats_';
  const MAX_CHATS = 80, CTX_MSGS = 12;
  const MODES = {
    bebas:  { ic: '先', name: 'Tanya Sensei',     desc: 'Tanya apa saja soal bahasa Jepang', mat: 0 },
    kaiwa:  { ic: '会', name: 'Ngobrol (Kaiwa)',  desc: 'Latihan percakapan dengan materi pilihanmu', mat: 1 },
    kata:   { ic: '語', name: 'Latihan Kata',     desc: 'Dikuis satu per satu dari kotoba pilihanmu', mat: 2 },
    bunpou: { ic: '文', name: 'Latihan Kalimat',  desc: 'Bikin kalimat dengan pola bunpou pilihanmu', mat: 2 },
    kensetsu: { ic: '建', name: 'Tanya Kensetsu',  desc: 'Tanya isi buku SSW Kensetsu, dijawab dari kutipan buku', mat: 0 }
  };
  const TOOLS = [
    { id: 'menulis',  ic: '筆', name: 'Latihan Menulis', desc: 'Tulis tangan di kanvas, dicek AI' }
  ];
  const KS_IDEAS = ['Apa itu 安全帯 dan kapan dipakai?', 'Jam kerja dan lembur diatur bagaimana?', 'Apa arti 墨出し dan fungsinya?', 'Bagaimana cara mencegah jatuh dari ketinggian?'];
  const IDEAS = ['Bedanya は dan が apa?', 'Cara pakai ～ている?', 'Jelaskan partikel に dan で', 'Kapan pakai ～てください?'];
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  let chats = [], cur = null, busy = false, lastErr = null, sheet = null;
  const pend = { mode: 'kaiwa', cats: new Set(), topic: '' };

  // ── penyimpanan ──
  function load() { try { const a = JSON.parse(localStorage.getItem(CH_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function persist() {
    if (cur && cur.msgs.length && !chats.includes(cur)) chats.unshift(cur);
    chats.sort((a, b) => b.u - a.u);
    if (chats.length > MAX_CHATS) chats.length = MAX_CHATS;
    try { localStorage.setItem(CH_KEY, JSON.stringify(chats)); if (cur) localStorage.setItem(ACT_KEY, cur.id); } catch (e) {}
  }
  function blank(mode) { return { id: uid(), mode: mode || 'bebas', title: 'Chat baru', sys: '', msgs: [], t: Date.now(), u: Date.now() }; }
  function keyOk() { try { return !!localStorage.getItem(AI_KEY_STORE + '_' + AI_PROVIDER); } catch (e) { return false; } }

  // ── Tanya Kensetsu: ambil kutipan buku yang paling cocok dengan pertanyaan (bukan seluruh buku) ──
  const SYS_KS = 'Kamu asisten belajar untuk pekerja asing (SSW Kensetsu / konstruksi) di Jepang. Jawab dalam bahasa Indonesia yang sederhana dan singkat. ' +
    'Utamakan KUTIPAN BUKU yang diberikan; sebut nomor sub-bab (mis. 3.2.1) bila memakainya. Untuk istilah Jepang tulis kanji, cara baca (hiragana), dan artinya. ' +
    'Jika kutipan tidak memuat jawabannya, katakan "Tidak ada di kutipan buku", lalu beri jawaban singkat dari pengetahuan umum dan beri label "(di luar buku)". Jangan mengarang isi buku.';
  const KS_STOP = new Set('yang dan atau di ke dari untuk dengan pada adalah itu ini apa apakah bagaimana mengapa kenapa kapan siapa dimana berapa saya kamu dalam akan bisa harus tidak ada sebagai oleh juga lebih sudah jika kalau buku jelaskan'.split(' '));
  let KS_IDX = null;
  const ksPlain = t => String(t || '').replace(/([\u4e00-\u9fff々]+)\{[^}]*\}/g, '$1');
  const ksFlat = v => Array.isArray(v) ? v.map(ksFlat).join(' | ') : String(v == null ? '' : v);
  function ksBuild() {
    if (KS_IDX) return KS_IDX;
    KS_IDX = [];
    if (typeof KENSETSU === 'undefined') return KS_IDX;
    let page = null;
    KENSETSU.chapters.forEach(ch => ch.sections.forEach(sec => {
      const st = ksPlain(sec.t);
      (sec.b || []).forEach(b => {
        if (b[0] === 'pb') { page = b[1]; return; }
        if (b[0] === 'div') return;
        const jp = ksPlain(b[0] === 'tbl' ? ksFlat(b[1]) : b[1]);
        const id = b[0] === 'tbl' ? ksFlat(b[2]) : (b[2] || '');
        if (!jp && !id) return;
        KS_IDX.push({ sid: sec.id, st, stLow: st.toLowerCase(), p: page, jp, id, low: String(id).toLowerCase() });
      });
    }));
    return KS_IDX;
  }
  function ksPick(q) {
    const lat = [...new Set((q.toLowerCase().match(/[a-zà-ÿ0-9]{3,}/g) || []).filter(w => !KS_STOP.has(w)))], grams = new Set();
    (q.match(/[\u3040-\u30ff\u4e00-\u9fff々ー]{2,}/g) || []).forEach(r => { if (r.length <= 3) grams.add(r); for (let i = 0; i < r.length - 1; i++) grams.add(r.slice(i, i + 2)); });
    const scored = [];
    ksBuild().forEach(e => {
      let sc = 0;
      lat.forEach(w => { if (e.low.includes(w)) sc += 2 + Math.min(3, e.low.split(w).length - 1); if (e.stLow.includes(w)) sc += 3; });
      grams.forEach(g => { if (e.jp.includes(g)) sc += 1.5; if (e.st.includes(g)) sc += 2; });
      if (sc > 0) scored.push({ e, sc });
    });
    scored.sort((a, b) => b.sc - a.sc);
    let text = '', used = 0; const refs = [], seen = new Set();
    for (const { e } of scored) {
      if (used >= 8) break;
      const part = `[${e.sid} ${e.st}${e.p ? ' · hal.' + e.p : ''}]\nJP: ${e.jp.slice(0, 240)}${e.id ? '\nID: ' + String(e.id).slice(0, 380) : ''}\n`;
      if (text.length + part.length > 3000) continue;
      text += part + '\n'; used++;
      if (!seen.has(e.sid)) { seen.add(e.sid); refs.push({ id: e.sid, t: e.st.slice(0, 18), p: e.p }); }
    }
    return { text: text.trim(), refs };
  }
  // jawaban tersimpan dari tab Kensetsu lama → jadi chat (sekali saja)
  function migrateKsQA() {
    try {
      if (localStorage.getItem('nihongo_ai_ksqa_migrated')) return;
      const a = JSON.parse(localStorage.getItem('nihongo_ks_ai_qa') || '[]');
      if (Array.isArray(a) && a.length) a.forEach(x => {
        if (!x || !x.q || !x.a) return;
        const c = blank('kensetsu'); c.title = String(x.q).replace(/\s+/g, ' ').slice(0, 42); c.t = c.u = x.ts || Date.now();
        c.msgs = [{ role: 'user', content: x.q }, { role: 'assistant', content: x.a, refs: x.refs || [] }]; chats.push(c);
      });
      localStorage.setItem('nihongo_ai_ksqa_migrated', '1');
      persist();
    } catch (e) {}
  }

  // ── prompt per mode ──
  function packList(items, fmt, budget) {
    const strs = items.map(fmt), total = strs.reduce((n, t) => n + [...t].length + 2, 0);
    if (total > budget) for (let i = strs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [strs[i], strs[j]] = [strs[j], strs[i]]; }
    const out = []; let used = 0;
    for (const t of strs) { const len = [...t].length + 2; if (used + len > budget) continue; out.push(t); used += len; }
    return out.join('; ');
  }
  function materi(cats, kb, bb) {
    const ids = [...cats], isB = id => (QCATS.find(c => c.id === id) || {}).t === 'bunpou';
    const kIds = new Set(ids.filter(id => !isB(id))), bIds = new Set(ids.filter(isB));
    return {
      kotoba: kIds.size ? packList(getAllItems(kIds), it => `${it.kana}=${it.arti}`, kb) : '',
      bunpou: bIds.size ? packList(bunpouFullItems(bIds), it => `${it.pola}(${it.arti})`, bb) : ''
    };
  }
  const SYS_BEBAS = `Kamu adalah Sensei, guru bahasa Jepang yang sabar untuk orang Indonesia.
- Jawab dalam Bahasa Indonesia yang santai tapi jelas dan ringkas.
- Setiap contoh kalimat Jepang sertakan hiragana/romaji dan artinya.
- Kalau pertanyaan kurang jelas, tanya balik satu hal saja.
- Jangan mengarang kata atau tata bahasa yang tidak ada. Kalau tidak yakin, bilang tidak yakin.`;
  function buildSys(mode, cats, topic) {
    if (mode === 'kaiwa') {
      const m = materi(cats, 3000, 1400);
      return `Kamu adalah teman ngobrol bahasa Jepang buat latihan percakapan (kaiwa) orang Indonesia yang lagi belajar bahasa Jepang.
ATURAN KETAT:
- Daftar di bawah adalah SEBAGIAN materi user. Prioritaskan kosakata & pola dari daftar, tapi pilih yang NYAMBUNG dengan percakapan.
- Kata sangat dasar (sapaan, はい/いいえ, です/ます, ありがとう) boleh dipakai walau tidak ada di daftar. Hindari kosakata/grammar sulit lain di luar daftar.
- Kalimat Jepang harus natural dan benar. DILARANG mengarang kata atau bentuk yang tidak ada.
- Tiap kalimat bahasa Jepang kamu, kasih terjemahan Bahasa Indonesia di baris bawahnya.
- Kalau balasan user ada yang salah, koreksi singkat & lembut.
- Balasan singkat (1-3 kalimat), natural seperti chat sungguhan.
- Jangan keluar dari peran sebagai teman ngobrol.
${topic ? `- Topik/skenario: ${topic}.` : '- Topik bebas, mulai dengan sapaan santai.'}

KOSAKATA YANG BOLEH DIPAKAI:
${m.kotoba || '(tidak ada — pakai kosakata paling dasar saja)'}

POLA TATA BAHASA YANG BOLEH DIPAKAI:
${m.bunpou || '(tidak ada — pakai pola paling dasar: です/ます)'}

Mulai percakapan duluan dengan sapaan singkat bahasa Jepang + terjemahannya.`;
    }
    if (mode === 'kata') {
      const m = materi(cats, 3200, 0);
      return `Kamu adalah tutor kosakata bahasa Jepang untuk orang Indonesia. Kuis user SATU soal per pesan dari daftar berikut.
ATURAN:
- Satu soal per pesan, bergantian: Jepang → arti Indonesia, dan Indonesia → tulisan Jepang (hiragana/katakana/kanji). Jangan menampilkan jawaban sebelum user menjawab.
- Setelah user menjawab: tulis ✓ atau ✗, tampilkan jawaban benar (kana + kanji + arti), beri 1 tips singkat untuk mengingat, lalu langsung ajukan soal berikutnya.
- Jawaban yang hampir benar (typo kecil, kana vs kanji) boleh dianggap benar dengan catatan.
- Setiap 5 soal tampilkan skor singkat (mis. "Skor 4/5").
- Kalau user minta berhenti, tampilkan skor akhir dan saran kata yang perlu diulang.
- Hanya pakai kata dari daftar. Jangan mengarang kata.
${topic ? `- Fokus tambahan: ${topic}.` : ''}

DAFTAR KATA (kana=arti):
${m.kotoba || '(kosong)'}

Mulai dengan satu kalimat sapaan singkat lalu soal pertama.`;
    }
    const m = materi(cats, 0, 3200);
    return `Kamu adalah tutor tata bahasa (bunpou) Jepang untuk orang Indonesia. Latih user membuat kalimat dengan pola dari daftar.
ATURAN:
- Satu tugas per pesan: sebut satu pola + artinya, beri situasi singkat, minta user membuat 1 kalimat Jepang dengan pola itu.
- Setelah user menjawab: nilai (✓/✗), koreksi bila perlu dengan kalimat contoh yang benar (hiragana + arti Indonesia), lalu beri tugas berikutnya dengan pola lain.
- Koreksi singkat dan ramah. Jangan memakai grammar sulit di luar daftar.
- Setiap 5 tugas tampilkan skor singkat.
- Kalau user minta berhenti, rangkum pola yang perlu diulang.

POLA TATA BAHASA (pola(arti)):
${m.bunpou || '(kosong)'}

Mulai dengan satu kalimat sapaan singkat lalu tugas pertama.`;
  }

  // ── tampilan pesan ──
  function md(t) {
    let h = esc(t);
    h = h.replace(/```([\s\S]*?)```/g, (m, c) => '<pre>' + c.trim() + '</pre>');
    h = h.replace(/`([^`\n]+)`/g, '<code>$1</code>').replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>');
    const out = []; let list = null;
    h.split('\n').forEach(line => {
      const b = line.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/);
      if (b) { if (!list) { list = []; out.push(list); } list.push(b[1]); }
      else { list = null; out.push(line); }
    });
    return out.map(x => Array.isArray(x) ? '<ul>' + x.map(i => '<li>' + i + '</li>').join('') + '</ul>' : x).join('<br>').replace(/<\/ul><br>/g, '</ul>').replace(/<br><ul>/g, '<ul>');
  }
  function friendly(e) {
    const m = String((e && e.message) || e);
    if (/401|403|invalid.*key|incorrect api/i.test(m)) return 'API key ditolak. Cek lagi key-nya di ⚙ Pengaturan.';
    if (/429|rate|quota/i.test(m)) return 'Kena batas pemakaian AI. Tunggu sebentar lalu coba lagi.';
    if (/Failed to fetch|NetworkError|network/i.test(m)) return 'Koneksi bermasalah. Cek internet lalu coba lagi.';
    return 'Gagal mendapat balasan. ' + m.slice(0, 140);
  }
  function refsHtml(refs) {
    if (!refs || !refs.length) return '';
    return '<div class="aic-refs">' + refs.map(r => `<a href="../kensetsu/#p${r.p || ''}" title="Buka di buku">${esc(r.id)} · ${esc(r.t)}${r.p ? ' · hal.' + r.p : ''}</a>`).join('') + '</div>';
  }
  function renderMsgs() {
    const box = $('aicMsgs'); if (!box) return;
    if (!cur.msgs.length && !busy) { box.innerHTML = emptyHtml(); return; }
    const last = cur.msgs.length - 1;
    box.innerHTML = cur.msgs.map((m, i) => m.role === 'user'
      ? `<div class="aic-m u"><div class="b">${md(m.content)}</div></div>`
      : `<div class="aic-m a"><div class="av" aria-hidden="true">${MODES[cur.mode].ic}</div><div class="bw"><div class="b">${md(m.content)}</div>${refsHtml(m.refs)}<div class="act"><button type="button" onclick="aiApp.copy(${i},this)">Salin</button>${i === last && !busy ? '<button type="button" onclick="aiApp.regen()">Ulangi</button>' : ''}</div></div></div>`).join('') +
      (busy ? '<div class="aic-m a"><div class="av" aria-hidden="true">' + MODES[cur.mode].ic + '</div><div class="bw"><div class="b aic-typing"><i></i><i></i><i></i></div></div></div>' : '') +
      (lastErr ? `<div class="aic-err"><span>${esc(lastErr)}</span><button type="button" onclick="aiApp.retry()">Coba lagi</button></div>` : '');
    box.scrollTop = box.scrollHeight;
  }
  function emptyHtml() {
    if (cur.mode === 'kensetsu') return `<div class="aic-empty"><div class="aic-hello">建設</div><h2>Tanya isi buku Kensetsu</h2><p>Jawaban disusun dari kutipan buku yang paling cocok, lengkap dengan tautan ke halamannya.</p>
      <div class="aic-ideas">${KS_IDEAS.map(q => `<button type="button" onclick="aiApp.send(this.textContent)">${esc(q)}</button>`).join('')}</div></div>`;
    const cards = Object.keys(MODES).map(k => `<button type="button" class="aic-card" onclick="aiApp.pickMode('${k}')"><span class="ic">${MODES[k].ic}</span><b>${MODES[k].name}</b><small>${MODES[k].desc}</small></button>`).join('') +
      TOOLS.map(t => `<button type="button" class="aic-card" onclick="aiOpenTool('${t.id}')"><span class="ic">${t.ic}</span><b>${t.name}</b><small>${t.desc}</small></button>`).join('');
    return `<div class="aic-empty"><div class="aic-hello">先生</div><h2>Mau belajar apa hari ini?</h2><p>Tanya langsung di bawah, atau pilih mode latihan.</p>
      <div class="aic-ideas">${IDEAS.map(q => `<button type="button" onclick="aiApp.send(this.textContent)">${esc(q)}</button>`).join('')}</div>
      <div class="aic-cards">${cards}</div></div>`;
  }
  function renderBar() {
    $('aicTitle').textContent = cur.msgs.length ? cur.title : 'Chat baru';
    $('aicModeBtn').innerHTML = `<span>${MODES[cur.mode].ic}</span>${MODES[cur.mode].name}<em>▾</em>`;
    const inp = $('aicInput'); inp.placeholder = cur.mode === 'kata' || cur.mode === 'bunpou' ? 'Ketik jawabanmu…' : cur.mode === 'kaiwa' ? 'Balas dalam bahasa Jepang…' : cur.mode === 'kensetsu' ? 'Tanya isi buku…' : 'Tanya sesuatu…';
    $('aicSend').disabled = busy || !inp.value.trim();
  }
  function renderAll() { renderBar(); renderMsgs(); renderDrawer(); }

  // ── kirim & balas ──
  async function reply() {
    busy = true; lastErr = null; renderAll();
    try {
      let ctx = cur.msgs.slice(-CTX_MSGS).map(m => ({ role: m.role, content: m.content })); while (ctx.length && ctx[0].role !== 'user') ctx.shift();
      let refs = null;
      if (cur.mode === 'kensetsu' && ctx.length) {   // kutipan buku dicari ulang tiap pertanyaan
        const li = ctx.length - 1, k = ksPick(ctx[li].content); refs = k.refs;
        ctx[li] = { role: 'user', content: `KUTIPAN BUKU:\n${k.text || '(tidak ada kutipan yang cocok)'}\n\nPERTANYAAN: ${ctx[li].content}` };
      }
      const out = await callAI([{ role: 'system', content: cur.sys || (cur.mode === 'kensetsu' ? SYS_KS : SYS_BEBAS) }, ...ctx]);
      if (!out) throw new Error('Balasan kosong dari AI');
      cur.msgs.push(refs ? { role: 'assistant', content: out, refs } : { role: 'assistant', content: out }); cur.u = Date.now(); persist();
    } catch (e) { lastErr = friendly(e); }
    busy = false; renderAll();
  }
  async function send(text) {
    text = String(text == null ? $('aicInput').value : text).trim();
    if (busy || !text) return;
    if (!keyOk()) { openSheet('set'); return; }
    cur.msgs.push({ role: 'user', content: text }); cur.u = Date.now();
    if (cur.title === 'Chat baru') cur.title = text.replace(/\s+/g, ' ').slice(0, 42);
    $('aicInput').value = ''; grow($('aicInput')); persist(); await reply();
  }
  function retry() { if (!busy) reply(); }
  function regen() { if (busy || !cur.msgs.length) return; if (cur.msgs[cur.msgs.length - 1].role === 'assistant') cur.msgs.pop(); persist(); reply(); }
  function copy(i, btn) { const t = cur.msgs[i] && cur.msgs[i].content; if (!t) return; try { navigator.clipboard.writeText(t); btn.textContent = 'Tersalin ✓'; setTimeout(() => { btn.textContent = 'Salin'; }, 1400); } catch (e) {} }
  function grow(el) { el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 140) + 'px'; }

  // ── chat baru / buka / hapus ──
  function open(id) { const c = chats.find(x => x.id === id); if (!c) return; cur = c; lastErr = null; closeDrawer(); renderAll(); try { localStorage.setItem(ACT_KEY, c.id); } catch (e) {} }
  function fresh(mode) { cur = blank(mode); lastErr = null; closeDrawer(); renderAll(); $('aicInput').focus(); }
  function del(id, ev) {
    if (ev) ev.stopPropagation();
    const c = chats.find(x => x.id === id); if (!c || !confirm('Hapus chat "' + c.title + '"?')) return;
    const wasCur = cur && cur.id === id;
    chats = chats.filter(x => x.id !== id);
    if (wasCur) cur = chats[0] || blank('bebas');
    persist(); renderAll();
  }
  function rename(id, ev) {
    if (ev) ev.stopPropagation();
    const c = chats.find(x => x.id === id); if (!c) return;
    const t = prompt('Nama chat', c.title); if (t && t.trim()) { c.title = t.trim().slice(0, 60); persist(); renderAll(); }
  }
  function clearAll() { if (!chats.length || !confirm('Hapus SEMUA riwayat chat di perangkat ini?')) return; chats = []; cur = blank('bebas'); persist(); renderAll(); }

  // ── riwayat (drawer) ──
  function renderDrawer() {
    const q = ($('aicSearch') && $('aicSearch').value || '').trim().toLowerCase(), box = $('aicList'); if (!box) return;
    const list = chats.filter(c => !q || c.title.toLowerCase().includes(q) || c.msgs.some(m => m.content.toLowerCase().includes(q)));
    const day = 86400000, now = new Date(); now.setHours(0, 0, 0, 0); const t0 = now.getTime();
    const grp = c => c.u >= t0 ? 'Hari ini' : c.u >= t0 - day ? 'Kemarin' : c.u >= t0 - 7 * day ? '7 hari terakhir' : 'Lebih lama';
    let html = '', g = '';
    list.forEach(c => {
      const gg = grp(c); if (gg !== g) { g = gg; html += `<div class="aic-g">${g}</div>`; }
      html += `<div class="aic-it${cur && c.id === cur.id ? ' on' : ''}" onclick="aiApp.open('${c.id}')"><span class="ic">${MODES[c.mode] ? MODES[c.mode].ic : '先'}</span><span class="t">${esc(c.title)}</span><button type="button" aria-label="Ganti nama" onclick="aiApp.rename('${c.id}',event)">✎</button><button type="button" aria-label="Hapus" onclick="aiApp.del('${c.id}',event)">✕</button></div>`;
    });
    box.innerHTML = html || `<div class="aic-none">${q ? 'Tidak ketemu.' : 'Belum ada chat tersimpan.'}</div>`;
  }
  function openDrawer() { $('aic').classList.add('drawer-open'); }
  function closeDrawer() { const a = $('aic'); if (a) a.classList.remove('drawer-open'); }

  // ── sheet (menu mode, pilih materi, pengaturan) ──
  function openSheet(name) { sheet = name; document.querySelectorAll('.aic-sheet').forEach(s => { s.hidden = s.dataset.s !== name; }); $('aicOv').hidden = false; document.body.classList.add('aic-lock'); if (name === 'set') { try { toggleAISettings(!keyOk()); } catch (e) {} } }
  function closeSheet() { sheet = null; document.querySelectorAll('.aic-sheet').forEach(s => { s.hidden = true; }); $('aicOv').hidden = true; document.body.classList.remove('aic-lock'); }
  function openModes() {
    $('aicModeList').innerHTML = '<p class="aic-hint">Memilih mode memulai chat baru.</p>' + Object.keys(MODES).map(k => `<button type="button" class="aic-opt${cur.mode === k && !cur.msgs.length ? ' on' : ''}" onclick="aiApp.pickMode('${k}')"><span class="ic">${MODES[k].ic}</span><span><b>${MODES[k].name}</b><small>${MODES[k].desc}</small></span></button>`).join('') +
      '<div class="aic-g">Alat</div>' + TOOLS.map(t => `<button type="button" class="aic-opt" onclick="aiApp.tool('${t.id}')"><span class="ic">${t.ic}</span><span><b>${t.name}</b><small>${t.desc}</small></span></button>`).join('');
    openSheet('mode');
  }
  function tool(id) { closeSheet(); aiOpenTool(id); }
  function pickMode(k) {
    if (!MODES[k].mat) { closeSheet(); if (cur.msgs.length || cur.mode !== k) fresh(k); else { cur.mode = k; renderAll(); $('aicInput').focus(); } return; }
    pend.mode = k; pend.topic = '';
    try { pend.cats = new Set(JSON.parse(localStorage.getItem(CATS_KEY + k) || '[]').filter(id => QCATS.some(c => c.id === id))); } catch (e) { pend.cats = new Set(); }
    $('aicMatTitle').textContent = MODES[k].name;
    $('aicTopic').value = ''; $('aicTopic').placeholder = k === 'kaiwa' ? 'Topik / skenario (opsional): di restoran, beli tiket…' : 'Fokus tambahan (opsional): kata benda, kata kerja…';
    $('aicTopicWrap').hidden = k === 'bunpou';
    $('aicMatQ').value = ''; renderMat(); openSheet('mat');
  }
  function matCats() { return pend.mode === 'bunpou' ? QCATS.filter(c => c.t === 'bunpou') : QCATS; }
  function renderMat() {
    $('aiQog').innerHTML = renderCatGrid(matCats(), pend.cats, 'aiPickCat'); matReady();
    filterCatGrid('aiQog', $('aicMatQ').value);
  }
  function matReady() {
    const n = pend.cats.size, need = MODES[pend.mode].mat === 2;
    $('aicMatCount').textContent = n ? n + ' materi dipilih' : need ? 'Pilih minimal satu materi' : 'Boleh dikosongkan';
    $('aicMatGo').disabled = need && !n;
  }
  function startMode() {
    const k = pend.mode; if (MODES[k].mat === 2 && !pend.cats.size) return;
    if (!keyOk()) { openSheet('set'); return; }
    try { localStorage.setItem(CATS_KEY + k, JSON.stringify([...pend.cats])); } catch (e) {}
    const topic = $('aicTopic').value.trim();
    cur = blank(k); cur.sys = buildSys(k, pend.cats, topic);
    cur.title = MODES[k].name + (topic ? ' · ' + topic.slice(0, 24) : '');
    closeSheet(); closeDrawer();
    // chat baru baru disimpan setelah ada balasan AI; sementara tampil sebagai draft
    cur.msgs = []; renderAll(); startReply();
  }
  async function startReply() {
    busy = true; lastErr = null; renderBar(); renderMsgs();
    try {
      const out = await callAI([{ role: 'system', content: cur.sys }]);
      if (!out) throw new Error('Balasan kosong dari AI');
      cur.msgs.push({ role: 'assistant', content: out }); cur.u = Date.now(); persist();
    } catch (e) { lastErr = friendly(e); }
    busy = false; renderAll();
  }
  window.aiPickCat = function (id, el) {
    if (pend.cats.has(id)) { pend.cats.delete(id); el.classList.remove('sel'); el.querySelector('.qcb').textContent = ''; }
    else { pend.cats.add(id); el.classList.add('sel'); el.querySelector('.qcb').textContent = '✓'; }
    refreshBulkLabels($('aiQog')); matReady();
  };
  CAT_CTX.aiQog = () => ({ set: pend.cats, after: matReady });

  // ── rangka halaman ──
  function build() {
    $('aic').innerHTML = `
      <aside class="aic-drawer" aria-label="Riwayat chat">
        <div class="aic-dh"><b>Riwayat</b><button type="button" class="aic-ib aic-dx" onclick="aiApp.closeDrawer()" aria-label="Tutup">✕</button></div>
        <button type="button" class="aic-new" onclick="aiApp.fresh('bebas')">＋ Chat baru</button>
        <input type="search" id="aicSearch" class="aic-q" placeholder="Cari chat…" oninput="aiApp.renderDrawer()" autocomplete="off">
        <div id="aicList" class="aic-list"></div>
        <button type="button" class="aic-clear" onclick="aiApp.clearAll()">Hapus semua riwayat</button>
      </aside>
      <div class="aic-scrim" onclick="aiApp.closeDrawer()"></div>
      <section class="aic-main">
        <div class="aic-bar">
          <button type="button" class="aic-ib aic-menu" onclick="aiApp.openDrawer()" aria-label="Riwayat chat">☰</button>
          <div class="aic-title" id="aicTitle">Chat baru</div>
          <button type="button" class="aic-ib" onclick="aiApp.fresh('bebas')" aria-label="Chat baru" title="Chat baru">＋</button>
          <button type="button" class="aic-ib" onclick="aiApp.openSheet('set')" aria-label="Pengaturan AI" title="Pengaturan AI">⚙</button>
        </div>
        <div class="aic-msgs" id="aicMsgs" aria-live="polite"></div>
        <div class="aic-comp">
          <button type="button" class="aic-mode" id="aicModeBtn" onclick="aiApp.openModes()"></button>
          <div class="aic-row">
            <textarea id="aicInput" rows="1" enterkeyhint="send" autocomplete="off"></textarea>
            <button type="button" class="aic-send" id="aicSend" onclick="aiApp.send()" aria-label="Kirim" disabled>↑</button>
          </div>
        </div>
      </section>
      <div class="aic-ov" id="aicOv" hidden onclick="aiApp.closeSheet()"></div>
      <div class="aic-sheet" data-s="mode" hidden><div class="aic-sh"><b>Pilih mode</b><button type="button" class="aic-ib" onclick="aiApp.closeSheet()" aria-label="Tutup">✕</button></div><div class="aic-sb" id="aicModeList"></div></div>
      <div class="aic-sheet aic-big" data-s="mat" hidden>
        <div class="aic-sh"><b id="aicMatTitle"></b><button type="button" class="aic-ib" onclick="aiApp.closeSheet()" aria-label="Tutup">✕</button></div>
        <div class="aic-sb">
          <p class="aic-hint">Pilih materi yang boleh dipakai AI.</p>
          <input type="search" id="aicMatQ" class="aic-q" placeholder="Cari materi…" oninput="filterCatGrid('aiQog',this.value)" autocomplete="off">
          <div id="aiQog"></div>
          <div id="aicTopicWrap"><input type="text" id="aicTopic" class="aic-q" autocomplete="off"></div>
        </div>
        <div class="aic-sf"><span id="aicMatCount"></span><button type="button" class="start-btn" id="aicMatGo" onclick="aiApp.startMode()">Mulai</button></div>
      </div>
      <div class="aic-sheet aic-big" data-s="set" hidden>
        <div class="aic-sh"><b>Pengaturan AI</b><button type="button" class="aic-ib" onclick="aiApp.closeSheet()" aria-label="Tutup">✕</button></div>
        <div class="aic-sb"><div id="aiSettingsMount" data-vision="1"></div></div>
      </div>`;
    const inp = $('aicInput');
    inp.addEventListener('input', () => { grow(inp); renderBar(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(min-width:700px)').matches) { e.preventDefault(); send(); } });
  }
  function init() {
    if (!$('aic')) return;
    document.body.classList.add('ai-on');
    const st = document.createElement('style');
    st.textContent = '.aic-refs{display:flex;flex-wrap:wrap;gap:.35rem;margin-top:.4rem}.aic-refs a{border:1px solid var(--border);background:var(--bg);color:var(--text2);border-radius:999px;padding:.2rem .65rem;font-family:var(--font-mono);font-size:.68rem;text-decoration:none}.aic-refs a:hover{border-color:var(--accent);color:var(--accent)}';
    document.head.appendChild(st);
    build();
    if (typeof initAISettings === 'function') initAISettings();
    toggleAISettings(false);
    chats = load(); migrateKsQA();
    let id = null; try { id = localStorage.getItem(ACT_KEY); } catch (e) {}
    cur = chats.find(c => c.id === id) || blank('bebas');   // buka lagi chat terakhir; kalau tidak ada, chat baru
    renderAll();
  }
  window.aiApp = { init, send, retry, regen, copy, open, fresh, del, rename, clearAll, renderDrawer, openDrawer, closeDrawer, openSheet, closeSheet, openModes, pickMode, tool, startMode, openMode: function (k) { aiCloseTool(); closeSheet(); pickMode(k); } };
})();

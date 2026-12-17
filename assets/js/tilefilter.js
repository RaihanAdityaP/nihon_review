// tilefilter.js — NihonReview · filter ala halaman Materi
// Deretan kotak kategori di bawah kolom cari -> tiap kotak membuka lembar berisi kotak-kotak pilihan
// (ada kolom cari & tombol "Pilih semua" per bagian) -> pilihan aktif tampil sebagai chip yang bisa dihapus.
// Aturan gabung: beberapa pilihan dalam satu kotak = ATAU; antar kotak = DAN. Tanpa pilihan = semua.
//
//   const tf = createTileFilter({
//     mount: elemen,                 // tempat deretan kotak
//     cols: 3,                       // jumlah kolom kotak (opsional)
//     tiles: [{ id, icon, title, noun, search,
//               sub: () => 'teks kecil',
//               visible: () => true,                       // opsional: sembunyikan kotak
//               sections: () => [{ title, items:[{ key, name, icon, sub }] }] }],
//     count: () => jumlahHasil,      // untuk tombol "Lihat N hasil"
//     onChange: () => {}             // tiap pilihan berubah
//   });
//   tf.render(); tf.refresh(); tf.get(id) -> Set; tf.has(id,key); tf.any(); tf.clear(); tf.open(id); tf.close();
let TF_SEQ = 0;
function createTileFilter(cfg) {
  const tiles = cfg.tiles || [];
  const sel = {};
  tiles.forEach(t => { sel[t.id] = new Set(); });
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const mono = n => (String(n).trim().charAt(0) || '?').toUpperCase();
  const isVis = t => !t.visible || t.visible();
  const secs = t => ((typeof t.sections === 'function' ? t.sections() : t.sections) || []);
  const nameOf = (t, key) => { for (const s of secs(t)) { const i = s.items.find(x => x.key === key); if (i) return i.name; } return key; };
  const totalOf = t => secs(t).reduce((a, s) => a + s.items.length, 0);
  let openId = null, sheet = null, pushed = false;

  function chips() {
    const out = [];
    tiles.filter(isVis).forEach(t => {
      const set = sel[t.id]; if (!set.size) return;
      if (set.size > 6) out.push({ t: t.id, k: '__all', l: set.size === totalOf(t) ? 'Semua ' + (t.noun || 'pilihan') : set.size + ' ' + (t.noun || 'pilihan') + ' dipilih' });
      else set.forEach(k => out.push({ t: t.id, k, l: nameOf(t, k) }));
    });
    return out;
  }

  function renderBar() {
    const el = cfg.mount; if (!el) return;
    const vt = tiles.filter(isVis);
    if (!vt.length) { el.innerHTML = ''; return; }
    const ch = chips();
    el.innerHTML = `<div class="tf-bar"><div class="tf-6" style="--tf-cols:${cfg.cols || Math.min(3, vt.length)}">${vt.map(t => {
      const c = sel[t.id].size;
      return `<button type="button" class="tf-open${c ? ' has' : ''}" data-t="${esc(t.id)}">${c ? `<span class="tf-badge">${c}</span>` : ''}<span class="tf-open-i">${t.icon}</span><b>${esc(t.title)}</b><small>${esc(t.sub ? t.sub() : '')}</small></button>`;
    }).join('')}</div>${ch.length ? `<div class="tf-sel">${ch.map(c => `<button type="button" class="tf-chip" data-t="${esc(c.t)}" data-k="${esc(c.k)}" title="${esc(c.l)}">${esc(c.l)} ✕</button>`).join('')}<button type="button" class="tf-clear">Hapus semua</button></div>` : ''}</div>`;
    el.onclick = e => {
      const o = e.target.closest('.tf-open'); if (o) { open(o.dataset.t); return; }
      const c = e.target.closest('.tf-chip');
      if (c) { const set = sel[c.dataset.t]; if (c.dataset.k === '__all') set.clear(); else set.delete(c.dataset.k); changed(); return; }
      if (e.target.closest('.tf-clear')) { clearAll(); changed(); }
    };
  }

  function ensureSheet() {
    if (sheet) return;
    sheet = document.createElement('div');
    sheet.id = 'tfs' + (++TF_SEQ); sheet.className = 'tf-sheet';
    sheet.innerHTML = `<div class="tf-panel" role="dialog" aria-modal="true">
      <div class="tf-head"><b class="tf-title"></b><button type="button" class="tf-x" aria-label="Tutup">✕</button></div>
      <div class="tf-tools"><input type="search" class="tf-q" autocomplete="off"></div>
      <div class="tf-grid"></div>
      <div class="tf-foot"><button type="button" class="tf-reset">Hapus pilihan</button><button type="button" class="tf-ok"></button></div>
    </div>`;
    document.body.appendChild(sheet);
    sheet.addEventListener('click', e => {
      if (e.target === sheet || e.target.closest('.tf-x') || e.target.closest('.tf-ok')) { close(); return; }
      if (e.target.closest('.tf-reset')) { if (openId) sel[openId].clear(); changed(); return; }
      const all = e.target.closest('.tf-all');
      if (all) {
        const t = tiles.find(x => x.id === openId), s = secs(t)[+all.dataset.si], keys = visibleItems(t, s).map(i => i.key);
        const every = keys.length > 0 && keys.every(k => sel[openId].has(k));
        keys.forEach(k => every ? sel[openId].delete(k) : sel[openId].add(k));
        changed(); return;
      }
      const tile = e.target.closest('.tf-tile');
      if (tile) { const set = sel[openId], k = tile.dataset.k; if (set.has(k)) set.delete(k); else set.add(k); changed(); }
    });
    sheet.querySelector('.tf-q').addEventListener('input', renderSheet);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheet.classList.contains('show')) close(); });
    window.addEventListener('popstate', () => { if (sheet.classList.contains('show')) { pushed = false; hide(); } });
  }
  function visibleItems(t, s) {
    const q = (sheet.querySelector('.tf-q').value || '').trim().toLowerCase();
    return s.items.filter(i => !q || String(i.name).toLowerCase().includes(q) || String(s.title || '').toLowerCase().includes(q));
  }
  function renderSheet() {
    const t = tiles.find(x => x.id === openId); if (!t || !sheet) return;
    let html = '';
    secs(t).forEach((s, si) => {
      const items = visibleItems(t, s); if (!items.length) return;
      const all = items.every(i => sel[t.id].has(i.key));
      html += `<div class="tf-sec"><span>${esc(s.title || t.title)}</span><button type="button" class="tf-all${all ? '' : ' pri'}" data-si="${si}">${all ? 'Lepas semua' : 'Pilih semua'}</button></div>`;
      html += items.map(i => { const on = sel[t.id].has(i.key); return `<button type="button" class="tf-tile${on ? ' on' : ''}" data-k="${esc(i.key)}"><span class="tf-ic">${i.icon || esc(mono(i.name))}</span><span class="tf-tn"><b>${esc(i.name)}</b><small>${esc(i.sub || '')}${on ? ' · ✓' : ''}</small></span></button>`; }).join('');
    });
    sheet.querySelector('.tf-grid').innerHTML = html || '<div class="tf-empty">Tidak ketemu.</div>';
    const any = tiles.some(x => sel[x.id].size);
    sheet.querySelector('.tf-ok').textContent = any && cfg.count ? 'Lihat ' + cfg.count() + ' hasil' : 'Tutup';
  }

  function open(id) {
    const t = tiles.find(x => x.id === id); if (!t) return;
    ensureSheet(); openId = id;
    sheet.querySelector('.tf-title').textContent = t.title;
    const q = sheet.querySelector('.tf-q'); q.value = ''; q.placeholder = t.search || 'Cari…';
    sheet.classList.add('show'); document.documentElement.classList.add('fs-lock');
    if (!pushed) { try { history.pushState({ tf: 1 }, ''); pushed = true; } catch (e) {} }
    renderSheet();
  }
  function hide() { if (sheet) sheet.classList.remove('show'); document.documentElement.classList.remove('fs-lock'); }
  function close() { hide(); if (pushed) { pushed = false; try { history.back(); } catch (e) {} } }
  function clearAll() { tiles.forEach(t => sel[t.id].clear()); }
  function changed() { if (cfg.onChange) cfg.onChange(); renderBar(); if (sheet && sheet.classList.contains('show')) renderSheet(); }

  return {
    render: renderBar,
    refresh() { renderBar(); if (sheet && sheet.classList.contains('show')) renderSheet(); },
    get: id => sel[id],
    has: (id, k) => sel[id].has(k),
    any: () => tiles.some(t => isVis(t) && sel[t.id].size > 0),
    clear() { clearAll(); renderBar(); },
    open, close
  };
}

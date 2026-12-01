// nr-boot.js — dimuat paling awal di setiap halaman.
// 1) NR.run([...]): memuat script halaman berurutan. Semua data (kotoba, bunpou, kanji, kensetsu, dst) diambil dari
//    Supabase dan di-cache di IndexedDB; kode halaman hanya template yang membaca data itu.
// 2) Update data baru terdeteksi di latar belakang → muncul tombol "Muat ulang".
// 3) Modul akun & sinkronisasi progres (nr-account.js) dimuat setelah halaman siap.
(function () {
  var cfg = window.NR_CONFIG || {};
  var enabled = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && /^https:\/\//.test(cfg.SUPABASE_URL));
  var NR = window.NR = { enabled: enabled, cfg: cfg, remote: null, base: new URL('../../', document.currentScript.src).href };

  // beberapa kode lama memasang DOMContentLoaded: pastikan tetap jalan walau script dimuat belakangan
  var _add = document.addEventListener.bind(document);
  document.addEventListener = function (t, fn, o) {
    if (t === 'DOMContentLoaded' && document.readyState !== 'loading') { setTimeout(fn, 0); return; }
    return _add(t, fn, o);
  };

  function kv(mode, fn) {
    return new Promise(function (res, rej) {
      var r = indexedDB.open('nihonreview', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
      r.onerror = function () { rej(r.error); };
      r.onsuccess = function () {
        var tx = r.result.transaction('kv', mode), q = fn(tx.objectStore('kv'));
        tx.oncomplete = function () { res(q && q.result); }; tx.onerror = function () { rej(tx.error); };
      };
    });
  }
  function kvGet(k) { return kv('readonly', function (s) { return s.get(k); }); }
  function kvSet(k, v) { return kv('readwrite', function (s) { return s.put(v, k); }); }
  function rest(path) {
    // key baru (sb_publishable_…) bukan JWT: kirim lewat header apikey saja. Key lama (eyJ…) boleh juga lewat Authorization.
    var h = { apikey: cfg.SUPABASE_ANON_KEY }; if (/^eyJ/.test(cfg.SUPABASE_ANON_KEY)) h.Authorization = 'Bearer ' + cfg.SUPABASE_ANON_KEY;
    return fetch(cfg.SUPABASE_URL + '/rest/v1/' + path, { headers: h })
      .then(function (r) { if (!r.ok) return r.text().then(function (t) { throw new Error('HTTP ' + r.status + ' pada ' + path.split('?')[0] + ': ' + t.slice(0, 160)); }); return r.json(); });
  }
  function fetchAll() {
    return Promise.all([
      rest('content_version?select=v'),
      rest('content?select=key,data'),
      rest('kensetsu_sections?select=id,ch_n,ch_title,ord,data&order=ord.asc')
    ]).then(function (a) {
      var data = {}; a[1].forEach(function (r) { data[r.key] = r.data; });
      return { v: a[0][0] ? a[0][0].v : 0, data: data, kensetsu: a[2] };
    });
  }
  function timeout(p, ms) { return Promise.race([p, new Promise(function (_, rej) { setTimeout(function () { rej(new Error('timeout')); }, ms); })]); }

  NR.cloudReady = (async function () {
    if (!enabled) return;
    try { NR.remote = await kvGet('content'); } catch (e) {}
    if (!NR.remote) {   // kunjungan pertama (belum ada salinan di browser): tunggu data dari server
      try {
        var all = await timeout(fetchAll(), 15000);
        if (Object.keys(all.data).length || all.kensetsu.length) { NR.remote = all; kvSet('content', all).catch(function () {}); }
        else NR.err = 'Server terhubung, tapi tabel content kosong (jalankan tools/push.mjs) atau belum bisa dibaca (jalankan ulang supabase/schema.sql).';
      } catch (e) { NR.err = e.message; console.warn('[NR] data cloud belum bisa dimuat:', e.message); }
    }
  })();

  // cek update di latar belakang (tidak menghalangi halaman)
  NR.checkUpdates = function () {
    if (!enabled) return;
    rest('content_version?select=v').then(function (r) {
      var v = r[0] ? r[0].v : 0;
      if (NR.remote && NR.remote.v === v) return;
      if (!NR.remote && !v) return;
      return fetchAll().then(function (all) {
        if (!Object.keys(all.data).length && !all.kensetsu.length) return;
        kvSet('content', all).catch(function () {});
        if (NR.remote) toast('Data baru tersedia', 'Muat ulang', function () { location.reload(); });
      });
    }).catch(function () {});
  };

  function toast(msg, btn, fn) {
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:50%;bottom:1rem;transform:translateX(-50%);z-index:9999;background:var(--bg2,#222);color:var(--text,#eee);border:1px solid var(--border,#444);border-radius:999px;padding:.55rem .9rem;font:500 .85rem var(--font-body,sans-serif);display:flex;gap:.7rem;align-items:center;box-shadow:0 10px 30px -10px rgba(0,0,0,.5)';
    d.innerHTML = '<span></span>'; d.firstChild.textContent = msg;
    if (btn) { var b = document.createElement('button'); b.textContent = btn; b.style.cssText = 'border:none;border-radius:999px;background:var(--accent,#c33);color:#fff;padding:.3rem .7rem;cursor:pointer'; b.onclick = fn; d.appendChild(b); }
    var x = document.createElement('button'); x.textContent = '✕'; x.style.cssText = 'border:none;background:none;color:inherit;cursor:pointer'; x.onclick = function () { d.remove(); }; d.appendChild(x);
    document.body.appendChild(d);
  }
  NR.toast = toast;

  // data Supabase → kode JS (dieksekusi di scope global; script halaman memakainya sebagai const biasa)
  function dataSource() {
    var r = NR.remote, out = '';
    if (!r || !r.data) return null;
    // _manifest = daftar semua koleksi data. Kalau ada yang hilang di server, data dianggap belum lengkap.
    var man = r.data._manifest;
    if (!Array.isArray(man) || !man.length || !man.every(function (k) { return k in r.data; })) return null;
    man.forEach(function (k) { if (/^[A-Za-z_]\w*$/.test(k)) out += 'const ' + k + '=' + JSON.stringify(r.data[k]) + ';\n'; });
    return out || null;
  }
  function kensetsuSource() {
    var r = NR.remote; if (!r || !r.kensetsu || !r.kensetsu.length) return null;
    var chs = [], by = {};
    r.kensetsu.forEach(function (s) {
      var c = by[s.ch_n]; if (!c) { c = by[s.ch_n] = { n: s.ch_n, title: s.ch_title, sections: [] }; chs.push(c); }
      c.sections.push(s.data);
    });
    return 'const KENSETSU=' + JSON.stringify({ title: (r.data && r.data.KENSETSU_TITLE) || '', chapters: chs }) + ';\n';
  }
  function replacement(src) {
    if (!NR.remote) return null;
    if (/assets\/data\.js/.test(src)) return dataSource();
    if (/assets\/kensetsu-data\.js/.test(src)) return kensetsuSource();
    return null;
  }

  NR.fatal = function () {
    var m = enabled ? 'Data belum bisa dimuat dari server. Cek koneksi internet lalu muat ulang halaman.' : 'Supabase belum dikonfigurasi. Isi SUPABASE_URL dan SUPABASE_ANON_KEY di assets/config.js (lihat SETUP.md).';
    var d = document.createElement('div');
    d.style.cssText = 'margin:2rem auto;max-width:420px;padding:1rem 1.1rem;border:1px solid var(--border,#444);border-radius:14px;background:var(--bg2,#222);color:var(--text,#eee);font:500 .92rem/1.6 var(--font-body,sans-serif)';
    d.textContent = m + (NR.err ? '\n\nDetail: ' + NR.err : '');
    d.style.whiteSpace = 'pre-line';
    var main = document.querySelector('main'); (main || document.body).prepend(d);
  };

  NR.run = function (items) {
    NR.cloudReady.catch(function () {}).then(function () {
      var i = 0;
      (function next() {
        if (i >= items.length) { NR.afterRun(); return; }
        var it = items[i++], s = document.createElement('script');
        var rep = it.src ? replacement(it.src) : null;
        if (it.src && rep == null && /assets\/(kensetsu-)?data\.js/.test(it.src)) { NR.fatal(); return; }   // data hanya ada di Supabase
        if (it.code != null || rep != null) { s.text = it.code != null ? it.code : rep; document.body.appendChild(s); next(); return; }
        s.src = it.src; s.onload = next; s.onerror = function () { console.error('[NR] gagal memuat', it.src); next(); };
        document.body.appendChild(s);
      })();
    });
  };

  NR.imgUrl = function (p) {
    if (!p) return '';
    if (/^https?:\/\//.test(p)) return p;
    return cfg.SUPABASE_URL + '/storage/v1/object/public/book-images/' + String(p).split('/').map(encodeURIComponent).join('/');
  };

  NR.afterRun = function () {
    if (!enabled) return;
    NR.checkUpdates();
    NR.loadAccount();
  };
  // modul akun (supabase-js dari CDN + nr-account.js), dimuat sekali
  NR.loadAccount = function () {
    if (!enabled) return Promise.reject(new Error('Supabase belum dikonfigurasi (assets/config.js).'));
    if (NR._acc) return NR._acc;
    function load(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('gagal memuat ' + src)); }; document.head.appendChild(s); }); }
    NR._acc = load('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.117.3/dist/umd/supabase.js')
      .then(function () { return load(NR.base + 'assets/js/nr-account.js'); })
      .then(function () { return NR.auth; });
    NR._acc.catch(function (e) { console.warn('[NR]', e.message); });
    return NR._acc;
  };
})();

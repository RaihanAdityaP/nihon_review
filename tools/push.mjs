// Kirim data dari file lokal (tools/seed/) ke Supabase. File seed ini TIDAK dimuat oleh web.
//   node --env-file=tools/.env tools/push.mjs                 → data.js + kensetsu-data.js
//   node --env-file=tools/.env tools/push.mjs --only=kensetsu → hanya kensetsu (juga: --only=data)
//   tambahkan --dry untuk uji tanpa menulis, --prune untuk menghapus sub-bab di cloud yang sudah tidak ada di file
// Setelah push, web otomatis memakai data baru (pengunjung dapat tombol "Muat ulang").
import { loadConsts, api, upsert } from './_lib.mjs';
const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true]));
const only = args.only, dry = !!args.dry;
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('./seed/', import.meta.url));

if (!only || only === 'data') {
  const c = loadConsts(root + 'data.js'), names = Object.keys(c);
  const rows = names.map(k => ({ key: k, data: c[k] })).concat([{ key: '_manifest', data: names }]);   // _manifest = daftar koleksi yang harus ada
  console.log('data.js →', names.map(n => `${n}(${(JSON.stringify(c[n]).length / 1024).toFixed(0)}KB)`).join(' '));
  if (!dry) for (const r of rows) { await upsert('content', [r], 'key'); process.stdout.write('.'); }
  console.log(dry ? '\n(dry-run, tidak ditulis)' : '\nOK content');
}

if (!only || only === 'kensetsu') {
  const { KENSETSU } = loadConsts(root + 'kensetsu-data.js');
  if (!dry) await upsert('content', [{ key: 'KENSETSU_TITLE', data: KENSETSU.title }], 'key');
  const rows = []; let ord = 0;
  for (const ch of KENSETSU.chapters) for (const s of ch.sections) rows.push({ id: s.id, ch_n: ch.n, ch_title: ch.title, ord: ord++, data: s });
  let old = [];
  if (!dry) old = await api('GET', '/rest/v1/kensetsu_sections?select=id,data');
  const oldBy = Object.fromEntries(old.map(o => [o.id, o.data]));
  let kept = 0;
  for (const r of rows) {   // pertahankan path gambar yang sudah diunggah (blok 'f' elemen ke-3), dicocokkan lewat teks keterangannya
    const prev = oldBy[r.id]; if (!prev) continue;
    const imgs = new Map(prev.b.filter(b => b[0] === 'f' && b[2]).map(b => [b[1], b[2]]));
    r.data.b.forEach(b => { if (b[0] === 'f' && !b[2] && imgs.has(b[1])) { b[2] = imgs.get(b[1]); kept++; } });
  }
  console.log(`kensetsu: ${rows.length} sub-bab, ${rows.reduce((n, r) => n + r.data.b.length, 0)} blok, ${kept} gambar dipertahankan`);
  if (!dry) {
    for (let i = 0; i < rows.length; i += 25) { await upsert('kensetsu_sections', rows.slice(i, i + 25), 'id'); process.stdout.write('.'); }
    if (args.prune) { const keep = new Set(rows.map(r => r.id)), gone = old.filter(o => !keep.has(o.id)).map(o => o.id); for (const id of gone) await api('DELETE', `/rest/v1/kensetsu_sections?id=eq.${encodeURIComponent(id)}`); console.log('\ndihapus:', gone.join(', ') || '-'); }
    console.log('\nOK kensetsu_sections');
  } else console.log('(dry-run, tidak ditulis)');
}

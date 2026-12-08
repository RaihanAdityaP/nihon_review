// Unggah gambar buku ke bucket 'book-images' dan pasang ke blok keterangan gambar ('f').
//   node --env-file=tools/.env tools/push-images.mjs ./gambar
// Nama file = <id sub-bab>_<nomor blok>.<webp|jpg|png>, contoh:  3.1.1_2.webp  → sub-bab 3.1.1, blok ke-2 (yang bertipe 'f').
// Nomor blok = urutan di array `b` sub-bab itu (mulai dari 0), sama seperti di kensetsu-data.js.
// Tips: kompres dulu (WebP ~120–250 KB per gambar, lebar maks 1200px) supaya jatah egress 5GB/bulan awet.
import { readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { api } from './_lib.mjs';
import { env, authHeaders } from './_lib.mjs';
const dir = process.argv[2]; if (!dir) { console.error('Pakai: push-images.mjs <folder>'); process.exit(1); }
const MIME = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png' };
const { url, key } = env(), cache = {};
for (const f of readdirSync(dir).sort()) {
  const ext = extname(f).toLowerCase(), m = f.slice(0, -ext.length).match(/^(.+)_(\d+)$/);
  if (!MIME[ext] || !m) { console.log('lewati (nama tidak sesuai):', f); continue; }
  const [, sid, idx] = m, path = `kensetsu/${f.toLowerCase()}`;
  const sec = cache[sid] ??= (await api('GET', `/rest/v1/kensetsu_sections?id=eq.${encodeURIComponent(sid)}&select=data`))[0]?.data;
  if (!sec) { console.log('sub-bab tidak ada di cloud:', f); continue; }
  const blk = sec.b[+idx]; if (!blk || blk[0] !== 'f') { console.log(`blok ${idx} di ${sid} bukan keterangan gambar ('f'):`, f); continue; }
  const r = await fetch(`${url}/storage/v1/object/book-images/${path}`, { method: 'POST', headers: { ...authHeaders(key), 'Content-Type': MIME[ext], 'x-upsert': 'true' }, body: readFileSync(join(dir, f)) });
  if (!r.ok) { console.log('GAGAL upload', f, r.status, (await r.text()).slice(0, 200)); continue; }
  blk[2] = path; console.log('ok', f, '→', blk[1].replace(/\{[^}]*\}/g, '').slice(0, 40));
}
for (const [sid, data] of Object.entries(cache)) if (data) await api('PATCH', `/rest/v1/kensetsu_sections?id=eq.${encodeURIComponent(sid)}`, { body: { data }, headers: { Prefer: 'return=minimal' } });
console.log('selesai.');

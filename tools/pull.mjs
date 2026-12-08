// Unduh data dari Supabase → tools/seed/data.js & tools/seed/kensetsu-data.js  (salinan lokal untuk cadangan; TIDAK dimuat web).
//   node --env-file=tools/.env tools/pull.mjs
// Hanya MEMBACA dari Supabase; tidak mengubah apa pun di sana. Hasilnya bisa di-push lagi dengan push.mjs.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { api } from './_lib.mjs';
const out = fileURLToPath(new URL('./seed/', import.meta.url));
const stamp = '// Diekspor dari Supabase oleh tools/pull.mjs pada ' + new Date().toISOString() + '\n';

const rows = await api('GET', '/rest/v1/content?select=key,data');
const by = Object.fromEntries(rows.map(r => [r.key, r.data]));
const names = by._manifest;
if (!Array.isArray(names) || !names.length) { console.error('Tabel content kosong / tidak punya _manifest — jalankan push.mjs dulu.'); process.exit(1); }
writeFileSync(out + 'data.js', stamp + names.map(n => `const ${n}=${JSON.stringify(by[n])};`).join('\n') + '\n');
console.log('data.js:', names.length, 'koleksi');

const secs = await api('GET', '/rest/v1/kensetsu_sections?select=id,ch_n,ch_title,ord,data&order=ord.asc');
const chs = [], idx = {};
for (const s of secs) { let c = idx[s.ch_n]; if (!c) { c = idx[s.ch_n] = { n: s.ch_n, title: s.ch_title, sections: [] }; chs.push(c); } c.sections.push(s.data); }
const js = chs.map(c => `    { n: ${c.n}, title: ${JSON.stringify(c.title)}, sections: [\n` + c.sections.map(s => {
  const { b, ...rest } = s, head = JSON.stringify(rest).slice(1, -1);
  return `      { ${head}, "b": [\n` + b.map(x => '        ' + JSON.stringify(x)).join(',\n') + '\n      ]}';
}).join(',\n') + '\n    ]}').join(',\n');
writeFileSync(out + 'kensetsu-data.js', stamp + `const KENSETSU = {\n  title: ${JSON.stringify(by.KENSETSU_TITLE || '')},\n  chapters: [\n${js}\n  ]\n};\n`);
console.log('kensetsu-data.js:', secs.length, 'sub-bab');

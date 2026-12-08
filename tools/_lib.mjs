// Pembantu kecil untuk skrip tools/ (tanpa dependensi; butuh Node 20.6+).
// KEY RAHASIA dibaca dari tools/.env (tidak ikut di-commit): SUPABASE_URL & SUPABASE_SERVICE_KEY.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// key baru (sb_secret_…) bukan JWT → hanya header apikey; key lama (eyJ…) juga dikirim sebagai Bearer.
export const authHeaders = key => ({ apikey: key, ...(/^eyJ/.test(key) ? { Authorization: 'Bearer ' + key } : {}) });
export function env() {
  const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, ''), key = process.env.SUPABASE_SERVICE_KEY || '';
  if (!url || !key) { console.error('Isi SUPABASE_URL dan SUPABASE_SERVICE_KEY di tools/.env (salin dari .env.example).'); process.exit(1); }
  return { url, key };
}
export async function api(method, path, { body, headers = {}, raw } = {}) {
  const { url, key } = env();
  const r = await fetch(url + path, { method, headers: { apikey: key, ...(/^eyJ/.test(key) ? { Authorization: 'Bearer ' + key } : {}), ...(body && !raw ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: body ? (raw ? body : JSON.stringify(body)) : undefined });
  const t = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} → ${r.status}: ${t.slice(0, 300)}`);
  return t ? (() => { try { return JSON.parse(t); } catch { return t; } })() : null;
}
export const upsert = (table, rows, onConflict) => api('POST', `/rest/v1/${table}?on_conflict=${onConflict}`, { body: rows, headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } });

// Salin nilai ke bentuk yang aman untuk JSON. Elemen array "bolong" (mis. akibat koma ganda `},,` di file data)
// dibuang, karena JSON mengubahnya jadi null dan membuat kode halaman error. Nilai yang tidak bisa disimpan → error jelas.
function toJson(v, path) {
  if (v === undefined || typeof v === 'function' || typeof v === 'symbol' || (typeof v === 'number' && !Number.isFinite(v)))
    throw new Error(`${path} berisi nilai yang tidak bisa disimpan ke JSON (${String(v)})`);
  if (Array.isArray(v)) { const out = []; for (let i = 0; i < v.length; i++) if (i in v) out.push(toJson(v[i], `${path}[${i}]`)); else console.warn(`  (dibuang) elemen kosong di ${path}[${i}]`); return out; }
  if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = toJson(v[k], `${path}.${k}`); return o; }
  return v;
}
// Jalankan file JS data (deretan `const X = …;`) lalu ambil nilai semua const-nya.
export function loadConsts(file) {
  const src = readFileSync(file, 'utf8');
  const names = [...src.matchAll(/^const (\w+)\s*=/gm)].map(m => m[1]);
  const ctx = vm.createContext({});
  vm.runInContext(src + `;this.__o={${names.join(',')}}`, ctx);
  const out = {};
  for (const n of names) out[n] = toJson(ctx.__o[n], n);
  return out;
}

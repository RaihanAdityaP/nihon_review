# Setup Supabase untuk NihonReview

Semua data (kotoba, bunpou, kanji, kensetsu, dst) sekarang dibaca **dari Supabase saja**. Tidak ada file data di folder web.
Tanpa setup ini app hanya menampilkan pesan "Supabase belum dikonfigurasi". Setelah setup: ada akun dan progres tersimpan di akun.
Pengunjung yang pernah membuka app menyimpan salinan data terakhir di browsernya, jadi tetap bisa membuka app saat offline.
Tidak ada data di kode: kategori quiz, level JLPT, jenis kata kerja, kotoba, bunpou, kanji, kensetsu — semua dari database.
Kelompok kotoba baru di `KT` otomatis muncul sebagai kategori quiz tanpa mengubah kode.

## 0. Soal "API key" — siapa boleh tahu apa

| Key | Taruh di | Rahasia? |
|---|---|---|
| **publishable** (`sb_publishable_…`) atau `anon` (`eyJ…`) | GitHub **Secrets** → dibuat jadi `assets/config.js` saat deploy (tidak ada di repo) | Tidak ada di repo/git. Tapi pasti terlihat di browser pengunjung (DevTools) — itu sifat semua web client; pengamannya RLS di `schema.sql`. |
| **secret** (`sb_secret_…`) atau `service_role` | `tools/.env` **saja** | **YA.** Bisa melewati RLS. Tidak boleh ada di `assets/`, tidak boleh di-commit (`.gitignore` sudah memblokir `.env`). |
| API key Groq (AI) | Browser kamu (menu AI) | Ya. Tidak pernah dikirim ke Supabase (sync mengecualikannya). |

Kalau service_role pernah bocor/ter-commit: Settings → API → rotate/regenerate key.

## 1. Buat project & tabel
1. supabase.com → New project (region terdekat, mis. Singapore).
2. SQL Editor → New query → tempel isi `supabase/schema.sql` → Run.
   Ini membuat: `content`, `kensetsu_sections`, `content_version`, `user_data`, bucket gambar `book-images`, plus RLS.

## 2. Hubungkan web (key tidak masuk repo)
Repo GitHub → Settings → **Pages** → Source: **GitHub Actions**.
Settings → Secrets and variables → Actions → New repository secret:
- `SUPABASE_URL` = Project URL
- `SUPABASE_ANON_KEY` = publishable (atau anon) key — **bukan** secret/service_role.
Tiap push ke `main`, workflow `deploy.yml` membuat `assets/config.js` dari secret itu dan mempublikasikan situs.
Uji lokal: salin `assets/config.example.js` jadi `assets/config.js` (sudah di-.gitignore) lalu isi.

## 3. Auth
Authentication → URL Configuration:
- **Site URL**: alamat webmu (mis. `https://username.github.io/nihon_review/`)
- **Redirect URLs**: tambah `https://username.github.io/nihon_review/akun/` (dan `http://localhost:*/akun/` kalau uji lokal).
Authentication → Providers → Email: aktif. "Confirm email" boleh dimatikan kalau tidak mau repot verifikasi.
(Email bawaan Supabase dibatasi beberapa email/jam; untuk banyak murid pasang SMTP sendiri.)

## 4. Pindahkan data (sekali, lalu tiap update)
Butuh Node 20.6+. Salin `tools/.env.example` → `tools/.env`, isi URL & service key.
```
node --env-file=tools/.env tools/push.mjs --dry     # uji dulu
node --env-file=tools/.env tools/push.mjs           # kirim tools/seed/data.js + tools/seed/kensetsu-data.js
node --env-file=tools/.env tools/push.mjs --only=kensetsu
```
Tiap kali kamu kirim file baru (misal dari hasil kerja bareng Claude): jalankan `push.mjs` lagi. Web langsung memakai data baru;
pengunjung yang sedang membuka dapat tombol **Muat ulang**. Tanpa deploy ulang.

Edit kecil (satu terjemahan/typo): Dashboard → Table Editor → `kensetsu_sections` → edit kolom `data`. Kolom bertipe `json`
(bukan jsonb) agar urutan key terjaga. Setelah itu `content_version` otomatis naik.

### Cadangan (pull)
`node --env-file=tools/.env tools/pull.mjs` mengunduh isi Supabase dan menulisnya ke `tools/seed/data.js` dan `tools/seed/kensetsu-data.js`.
Hanya membaca dari Supabase. Jalankan sebelum perubahan besar atau tiap beberapa minggu. File di `tools/seed/` tidak dimuat web;
ia hanya bahan untuk `push.mjs` dan salinan cadangan (boleh juga disimpan di luar repo).

## 5. Gambar buku
1. Kompres ke WebP (lebar ≤ 1200px, ±120–250 KB). Beri nama `<id sub-bab>_<nomor blok>.webp`, mis. `3.1.1_2.webp`
   (nomor blok = posisi blok `["f", …]` di array `b`, mulai 0).
2. `node --env-file=tools/.env tools/push-images.mjs ./folder-gambar`
Gambar muncul di atas keterangan gambarnya. Jangan taruh foto di repo GitHub.

## 6. Cegah project di-pause (free tier)
Secret yang sama (langkah 2) dipakai `keepalive.yml`, yang memanggil Supabase tiap 3 hari.

## Cara kerja singkat
- `assets/js/nr-boot.js`: memuat script halaman berurutan; data diambil dari cloud dan disimpan di IndexedDB browser. Cloud gagal + belum ada salinan → pesan error.
- `assets/js/nr-account.js`: login + sinkron. Yang disinkron: semua `localStorage` berawalan `nihongo_`/`nihon_` kecuali yang
  mengandung key/token/secret dan cache rangkuman. Riwayat quiz digabung antar-perangkat; sisanya "terbaru menang".
- RLS: konten bisa dibaca publik tapi tidak bisa ditulis anon; `user_data` hanya bisa diakses pemiliknya.

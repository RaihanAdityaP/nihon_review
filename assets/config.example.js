// config.example.js — contoh. Untuk uji lokal: salin jadi assets/config.js dan isi.
// assets/config.js SENGAJA tidak ikut di-commit (.gitignore). Di GitHub Pages file itu dibuat otomatis
// saat deploy dari "Repository secrets" (lihat .github/workflows/deploy.yml dan SETUP.md).
// Hanya publishable/anon key yang boleh di sini — JANGAN service_role / secret key.
window.NR_CONFIG = {
  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: ''
};

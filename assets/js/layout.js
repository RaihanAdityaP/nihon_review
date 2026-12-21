/* layout.js — header, nav, drawer, tema, dan pilihan bahasa. Dimuat paling awal di SETIAP halaman. */
var PAGES = [
 {
  "slug": "home",
  "label": "ホーム",
  "title": "Home",
  "desc": "",
  "group": ""
 },
 {
  "slug": "materi",
  "label": "教材",
  "title": "Materi",
  "desc": "Kamus terpadu: kotoba, kata kerja, kata sifat, dan counter.",
  "group": "materi"
 },
 {
  "slug": "moji",
  "label": "文字",
  "title": "Moji",
  "desc": "Hiragana, katakana, dan kanji dalam satu tempat.",
  "group": "materi"
 },
 {
  "slug": "partikel",
  "label": "助詞",
  "title": "Partikel",
  "desc": "Partikel dasar dan partikel lanjutan.",
  "group": "materi"
 },
 {
  "slug": "kensetsu",
  "label": "建設",
  "title": "Kensetsu",
  "desc": "Buku bacaan SSW Kensetsu: baca, cari, dan rangkum dengan AI.",
  "group": "materi"
 },
 {
  "slug": "bunpou",
  "label": "文法",
  "title": "Bunpou",
  "desc": "Pola kalimat per hari, lengkap dengan contoh.",
  "group": "materi"
 },
 {
  "slug": "quiz",
  "label": "クイズ",
  "title": "Quiz",
  "desc": "Pilih materi moji, kotoba, atau bunpou, lalu kerjakan soal.",
  "group": "latihan"
 },
 {
  "slug": "ai",
  "label": "AI練習",
  "title": "Latihan AI",
  "desc": "Latihan soal buatan AI, chatbot kaiwa, dan latihan menulis kanji.",
  "group": "latihan"
 },
 {
  "slug": "progress",
  "label": "進捗",
  "title": "Progress",
  "desc": "Riwayat sesi dan perkembangan belajarmu.",
  "group": "latihan"
 },
 {
  "slug": "akun",
  "label": "アカウント",
  "title": "Akun",
  "desc": "Masuk untuk menyimpan progres di akun dan sinkron antar perangkat.",
  "group": ""
 }
];
var LANG_UI = "<div class=\"lang\" id=\"langWrap\" data-notr>\n    <button type=\"button\" class=\"lang-btn\" id=\"langBtn\" onclick=\"toggleLangMenu(event)\" aria-label=\"Language / Bahasa / 言語\" aria-haspopup=\"true\" aria-expanded=\"false\">\n      <svg viewBox=\"0 0 24 24\" width=\"15\" height=\"15\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"9\"></circle><path d=\"M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18\"></path></svg>\n      <span id=\"langCur\">ID</span>\n    </button>\n    <div class=\"lang-menu\" id=\"langMenu\" hidden>\n      <button type=\"button\" data-l=\"id\" onclick=\"setLang('id')\">Bahasa Indonesia</button>\n      <button type=\"button\" data-l=\"ja\" onclick=\"setLang('ja')\">日本語</button>\n      <button type=\"button\" data-l=\"en\" onclick=\"setLang('en')\">English</button>\n    </div>\n  </div>";
var LANG_DRAWER = "<div class=\"drawer-lang\" data-notr>\n    <button type=\"button\" data-l=\"id\" onclick=\"setLang('id')\">Indonesia</button>\n    <button type=\"button\" data-l=\"ja\" onclick=\"setLang('ja')\">日本語</button>\n    <button type=\"button\" data-l=\"en\" onclick=\"setLang('en')\">English</button>\n  </div>";
var LANG_CSS = ".lang{position:relative;display:inline-flex;margin-left:.4rem}.lang-btn{display:inline-flex;align-items:center;gap:.35rem;height:38px;padding:0 .75rem;border-radius:999px;border:1px solid var(--border);background:transparent;color:var(--text);font-family:var(--font-mono);font-size:.7rem;cursor:pointer}.lang-btn:hover{border-color:var(--accent);color:var(--accent)}.lang-menu{position:absolute;right:0;top:calc(100% + 6px);min-width:170px;background:var(--bg2);border:1px solid var(--border);border-radius:14px;padding:.3rem;box-shadow:0 10px 30px rgba(0,0,0,.25);z-index:500}.lang-menu[hidden]{display:none}.lang-menu button{display:block;width:100%;text-align:left;border:0;background:transparent;color:var(--text);padding:.65rem .85rem;border-radius:10px;font:inherit;font-size:.9rem;cursor:pointer}.lang-menu button.on{background:var(--bg3);color:var(--accent);font-weight:700}.drawer-lang{display:flex;gap:.4rem;padding:.2rem 1rem 1rem}.drawer-lang button{flex:1;height:40px;border-radius:999px;border:1px solid var(--border);background:transparent;color:var(--text);font:inherit;font-size:.85rem;cursor:pointer}.drawer-lang button.on{background:var(--accent);border-color:var(--accent);color:#fff}";
var TEMPLATE = "<header>\n  <a class=\"logo\" href=\"@@ROOT@@home/\">日本語復習<small>· review</small></a>\n  <!-- desktop nav -->\n  <nav id=\"desktopNav\">@@NAV_D@@</nav>\n  <!-- theme toggle (desktop) -->\n  <button class=\"theme-toggle\" id=\"themeToggleDesktop\" onclick=\"toggleTheme()\" aria-label=\"Ganti tema\">\n    <svg class=\"icon-sun\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"4\"></circle><path d=\"M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41\"></path></svg>\n    <svg class=\"icon-moon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z\"></path></svg>\n  </button>\n  @@LANG@@\n  <!-- burger button (mobile only) -->\n  <button class=\"burger\" id=\"burgerBtn\" onclick=\"toggleMenu()\" aria-label=\"Menu\">\n    <span></span><span></span><span></span>\n  </button>\n</header>\n\n<!-- mobile drawer -->\n<div class=\"drawer-overlay\" id=\"drawerOverlay\" onclick=\"closeMenu()\"></div>\n<div class=\"drawer\" id=\"drawer\">\n  <div class=\"drawer-logo\">日本語復習<small>· review</small></div>\n  <nav class=\"drawer-nav\">@@NAV_M@@</nav>\n  <div class=\"drawer-theme-row\">\n    <button class=\"drawer-theme-btn\" onclick=\"toggleTheme()\">\n      <svg id=\"drawerThemeIconSun\" class=\"icon-sun\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" width=\"18\" height=\"18\"><circle cx=\"12\" cy=\"12\" r=\"4\"></circle><path d=\"M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41\"></path></svg>\n      <svg id=\"drawerThemeIconMoon\" class=\"icon-moon\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" width=\"18\" height=\"18\"><path d=\"M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z\"></path></svg>\n      <span id=\"drawerThemeLabel\">Mode Gelap</span>\n    </button>\n  </div>\n  @@LANG_DRAWER@@\n</div>";
var THEME_KEY = 'nihongo_theme';
var LAST_PAGE_KEY = 'nihongo_last_page';

(function () {
  var script = document.currentScript;
  var ROOT = new URL('../../', script.src).href;      // assets/js/layout.js -> akar situs
  var path = location.pathname.replace(/index\.html$/, '');
  var current = null;
  PAGES.forEach(function (p) { if (path.slice(-(p.slug.length + 2)) === '/' + p.slug + '/') current = p.slug; });
  window.NIHON_ROOT = ROOT; window.NIHON_PAGES = PAGES; window.NIHON_CURRENT = current;

  function links() {
    return PAGES.map(function (p) {
      var on = p.slug === current;
      return '<a href="' + ROOT + p.slug + '/"' + (on ? ' class="active" aria-current="page"' : '') + '>' + p.label + '</a>';
    }).join('\n    ');
  }
  var html = TEMPLATE.split('@@NAV_D@@').join(links()).split('@@NAV_M@@').join(links()).split('@@ROOT@@').join(ROOT)
    .split('@@LANG_DRAWER@@').join(LANG_DRAWER).split('@@LANG@@').join(LANG_UI);
  var st = document.createElement('style'); st.textContent = LANG_CSS; document.head.appendChild(st);
  script.insertAdjacentHTML('beforebegin', html);
  if (current && current !== 'home') { try { localStorage.setItem(LAST_PAGE_KEY, current); } catch (e) {} }
  applyThemeUI(document.documentElement.getAttribute('data-theme') || 'dark');
  // pilihan bahasa (Indonesia · 日本語 · English): i18n.js menerjemahkan teks di halaman ini
  document.write('<script src="' + ROOT + 'assets/js/i18n.js?v=202612181200"><\/script>');
})();

function applyThemeUI(theme) {
  var label = document.getElementById('drawerThemeLabel');
  if (label) label.textContent = theme === 'light' ? 'Mode Terang' : 'Mode Gelap';
}

function toggleTheme() {
  var current = document.documentElement.getAttribute('data-theme') || 'dark';
  var next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
  applyThemeUI(next);
}

function toggleMenu() {
  var drawer = document.getElementById('drawer');
  var overlay = document.getElementById('drawerOverlay');
  var burger = document.getElementById('burgerBtn');
  var open = drawer.classList.contains('open');
  drawer.classList.toggle('open', !open);
  overlay.classList.toggle('open', !open);
  burger.classList.toggle('open', !open);
}

function closeMenu() {
  document.getElementById('drawer').classList.remove('open');
  document.getElementById('drawerOverlay').classList.remove('open');
  document.getElementById('burgerBtn').classList.remove('open');
}

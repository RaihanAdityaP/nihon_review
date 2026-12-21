/* i18n.js — NihonReview · pilihan bahasa: Indonesia (id) · 日本語 (ja) · English (en)
 * Dimuat otomatis oleh layout.js di SETIAP halaman.
 *
 * Cara kerja: teks antarmuka di kode tetap ditulis dalam bahasa Indonesia (itu "kunci"-nya).
 * Saat bahasa bukan Indonesia, setiap teks yang cocok persis dengan satu baris kamus di bawah
 * diganti otomatis — termasuk teks yang dibuat belakangan oleh JavaScript (lewat MutationObserver).
 * Teks yang belum ada di kamus tetap tampil dalam bahasa Indonesia, jadi tidak ada yang rusak.
 *
 * Menambah terjemahan: tambahkan satu baris ["teks Indonesia", "日本語", "English"] di DICT.
 * Teks dengan angka/kata yang berubah-ubah pakai penampung: {n} {m} = angka, {s} = teks apa saja.
 *   ["Lihat {n} hasil", "{n}件を表示", "Show {n} results"]
 * Bagian yang jangan diterjemahkan: beri atribut data-notr pada elemennya.
 */
(function () {
  var KEY = 'nihongo_lang', LANGS = ['id', 'ja', 'en'];
  var lang = 'id';
  try { var saved = localStorage.getItem(KEY); if (LANGS.indexOf(saved) > -1) lang = saved; } catch (e) {}

  var DICT = [
    // ── menu, tema, bahasa ──
    ['Mode Gelap', 'ダークモード', 'Dark mode'],
    ['Mode Terang', 'ライトモード', 'Light mode'],
    ['Ganti tema', 'テーマ切替', 'Toggle theme'],
    ['Menu', 'メニュー', 'Menu'],

    // ── halaman Home ──
    ['復習 · Review harian', '復習 · 毎日のレビュー', '復習 · Daily review'],
    ['Halo! Mau belajar apa hari ini?', 'こんにちは！今日は何を勉強しますか？', 'Hi! What do you want to learn today?'],
    ['Ulas kotoba, moji, dan bunpou, lalu uji dirimu lewat quiz dan latihan bareng AI.', 'ことば・文字・文法を復習して、クイズやAIとの練習で実力を試そう。', 'Review vocabulary, characters, and grammar, then test yourself with quizzes and practice with AI.'],
    ['Lanjutkan belajar →', '学習を続ける →', 'Continue learning →'],
    ['Mulai dari 教材', '教材から始める', 'Start from 教材'],
    ['Terakhir dibuka', '最後に開いたページ', 'Last opened'],
    ['Lanjutkan →', '続ける →', 'Continue →'],
    ['Ringkasan progress', '進捗の概要', 'Progress summary'],
    ['Sesi quiz', 'クイズ回数', 'Quiz sessions'],
    ['Jawaban benar', '正解数', 'Correct answers'],
    ['Akurasi', '正答率', 'Accuracy'],
    ['Terakhir latihan', '最後の練習', 'Last practice'],
    ['Hari ini', '今日', 'Today'],
    ['Kemarin', '昨日', 'Yesterday'],
    ['{n} hari lalu', '{n}日前', '{n} days ago'],
    ['Materi', '教材', 'Materials'],
    ['baca & ulas', '読む・復習', 'read & review'],
    ['Latihan', '練習', 'Practice'],
    ['uji & pantau', 'テスト・記録', 'test & track'],
    ['Akun', 'アカウント', 'Account'],
    ['simpan & sinkron', '保存・同期', 'save & sync'],
    ['Progress dan API key tersimpan lokal di browser ini.', '進捗とAPIキーはこのブラウザ内に保存されます。', 'Progress and API keys are stored locally in this browser.'],
    // kartu halaman
    ['Moji', '文字', 'Characters'],
    ['Partikel', '助詞', 'Particles'],
    ['Kensetsu', '建設', 'Kensetsu'],
    ['Bunpou', '文法', 'Grammar'],
    ['Quiz', 'クイズ', 'Quiz'],
    ['Latihan AI', 'AI練習', 'AI Practice'],
    ['Progress', '進捗', 'Progress'],
    ['Masuk / Daftar', 'ログイン／新規登録', 'Sign in / Sign up'],
    ['Kamus terpadu: kotoba, kata kerja, kata sifat, dan counter.', '統合辞書：ことば・動詞・形容詞・助数詞。', 'Unified dictionary: vocabulary, verbs, adjectives, and counters.'],
    ['Hiragana, katakana, dan kanji dalam satu tempat.', 'ひらがな・カタカナ・漢字をひとつに。', 'Hiragana, katakana, and kanji in one place.'],
    ['Partikel dasar dan partikel lanjutan.', '基本の助詞と応用の助詞。', 'Basic and advanced particles.'],
    ['Buku bacaan SSW Kensetsu: baca, cari, dan rangkum dengan AI.', 'SSW建設の読み物：読む・検索・AI要約。', 'SSW Kensetsu reading book: read, search, and summarize with AI.'],
    ['Pola kalimat per hari, lengkap dengan contoh.', '日ごとの文型と例文。', 'Sentence patterns by day, with examples.'],
    ['Pilih materi moji, kotoba, atau bunpou, lalu kerjakan soal.', '文字・語彙・文法を選んで問題を解こう。', 'Pick moji, kotoba, or bunpou material, then take the quiz.'],
    ['Latihan soal buatan AI, chatbot kaiwa, dan latihan menulis kanji.', 'AI作成の問題、会話チャットボット、漢字の書き取り練習。', 'AI-generated questions, a conversation chatbot, and kanji writing practice.'],
    ['Riwayat sesi dan perkembangan belajarmu.', '学習履歴と成長の記録。', 'Your session history and learning progress.'],
    ['Masuk untuk menyimpan progres di akun dan sinkron antar perangkat.', 'ログインして進捗をアカウントに保存し、端末間で同期。', 'Sign in to save progress to your account and sync across devices.'],

    // ── kolom cari, kotak filter, lembar pilihan ──
    ['Hapus semua', 'すべて解除', 'Clear all'],
    ['Pilih semua', 'すべて選択', 'Select all'],
    ['Lepas semua', 'すべて外す', 'Deselect all'],
    ['Hapus pilihan', '選択を解除', 'Clear selection'],
    ['Tutup', '閉じる', 'Close'],
    ['Selesai', '完了', 'Done'],
    ['Cari…', '検索…', 'Search…'],
    ['Tidak ketemu.', '見つかりません。', 'Not found.'],
    ['Lihat {n} hasil', '{n}件を表示', 'Show {n} results'],
    ['{n} dipilih', '{n}件選択中', '{n} selected'],
    ['{n} buku dipilih', '{n}冊を選択中', '{n} books selected'],
    ['{n} tema dipilih', '{n}テーマを選択中', '{n} themes selected'],
    ['{n} jenis dipilih', '{n}種類を選択中', '{n} types selected'],
    ['{n} sumber dipilih', '{n}件の出典を選択中', '{n} sources selected'],
    ['Buku', 'テキスト', 'Books'],
    ['Tema', 'テーマ', 'Themes'],
    ['Status', '状態', 'Status'],
    ['Jenis', '種類', 'Type'],
    ['Sumber', '出典', 'Source'],
    ['Ujian', '試験', 'Exam'],
    ['Bab', '章', 'Chapter'],
    ['Kata kerja', '動詞', 'Verbs'],
    ['Kata sifat', '形容詞', 'Adjectives'],
    ['Counter', '助数詞', 'Counters'],
    ['Level JLPT', 'JLPTレベル', 'JLPT level'],
    ['{n} tema', '{n}テーマ', '{n} themes'],
    ['{n} kelompok', '{n}グループ', '{n} groups'],
    ['{n} bab', '{n}章', '{n} chapters'],
    ['{n} buku', '{n}冊', '{n} books'],
    ['{n} jenis', '{n}種類', '{n} types'],
    ['{n} sumber', '{n}件の出典', '{n} sources'],
    ['{n} kartu', '{n}件', '{n} cards'],
    ['{n} kanji', '{n}字', '{n} kanji'],
    ['belum · paham', '未理解 · 理解済み', 'not yet · understood'],
    ['Belum paham', '未理解', 'Not understood yet'],
    ['Sudah paham', '理解済み', 'Understood'],
    ['Status belajar', '学習状況', 'Study status'],
    ['Tandai paham', '理解済みにする', 'Mark as understood'],
    ['✓ Sudah paham', '✓ 理解済み', '✓ Understood'],
    ['Cari buku…', '本を検索…', 'Search books…'],
    ['Cari tema… (mis. Hari 5)', 'テーマを検索…（例：ハリ5）', 'Search themes… (e.g. Day 5)'],
    ['Cari jenis…', '種類を検索…', 'Search types…'],
    ['Cari status…', '状態を検索…', 'Search status…'],
    ['Cari sumber…', '出典を検索…', 'Search sources…'],
    ['Cari tema kanji…', '漢字のテーマを検索…', 'Search kanji themes…'],
    ['Cari pola, romaji, atau arti…', '文型・ローマ字・意味で検索…', 'Search patterns, romaji, or meaning…'],
    ['Cari partikel, romaji, atau arti…', '助詞・ローマ字・意味で検索…', 'Search particles, romaji, or meaning…'],
    ['Cari karakter, cara baca, atau arti…', '文字・読み方・意味で検索…', 'Search characters, readings, or meaning…'],
    ['Cari kana, romaji, kanji, arti, atau n5', 'かな・ローマ字・漢字・意味・N5で検索', 'Search kana, romaji, kanji, meaning, or n5'],
    ['HASIL', '結果', 'RESULTS'],

    // ── Bunpou ──
    ['Pola kalimat dan tata bahasa. Cari langsung, atau pilih lewat kotak Buku, Tema, dan Status. Ketuk kartu untuk membaca penjelasannya.', '文型と文法。直接検索するか、「テキスト」「テーマ」「状態」のボックスで絞り込めます。カードをタップすると説明が読めます。', 'Sentence patterns and grammar. Search directly, or filter with the Books, Themes, and Status boxes. Tap a card to read the explanation.'],
    ['Buka semua', 'すべて開く', 'Expand all'],
    ['Tutup semua', 'すべて閉じる', 'Collapse all'],
    ['{n} kartu · {m} paham', '{n}件 · {m}件理解済み', '{n} cards · {m} understood'],
    ['Tidak ada pola yang cocok. Coba kata kunci atau filter lain.', '一致する文型がありません。別のキーワードやフィルターを試してください。', 'No matching patterns. Try another keyword or filter.'],
    ['‹ Sebelumnya', '‹ 前へ', '‹ Previous'],
    ['Berikutnya ›', '次へ ›', 'Next ›'],
    ['Contoh', '例文', 'Examples'],
    ['Penjelasan', '説明', 'Explanation'],
    ['Intinya', '要点', 'In short'],
    ['Cara membentuk', '作り方', 'How to form'],
    ['Fungsi', '役割', 'Function'],
    ['Perhatian', '注意', 'Note'],
    ['Perbedaan', '違い', 'Difference'],
    ['Catatan', 'メモ', 'Notes'],
    ['Perubahan bentuk', '形の変化', 'Form changes'],
    ['Detail lain', 'その他の詳細', 'More details'],
    ['⇄ Perbandingan', '⇄ 比較', '⇄ Comparison'],
    ['◆ Perbandingan', '◆ 比較', '◆ Comparison'],
    ['Tampilkan {n} contoh lagi', 'あと{n}例を表示', 'Show {n} more examples'],
    ['Sembunyikan contoh', '例文を隠す', 'Hide examples'],
    ['Belum ada isi.', 'まだ内容がありません。', 'No content yet.'],

    // ── Partikel ──
    ['Kata bantu yang menentukan fungsi kata dalam kalimat. Cari langsung, atau pilih lewat kotak Jenis dan Status. Ketuk kartu untuk membaca penjelasan dan contohnya.', '文中で語の役割を決める助詞。直接検索するか、「種類」「状態」のボックスで絞り込めます。カードをタップすると説明と例文が読めます。', 'Words that mark the role of other words in a sentence. Search directly, or filter with the Type and Status boxes. Tap a card to read the explanation and examples.'],
    ['Partikel Dasar', '基本の助詞', 'Basic Particles'],
    ['Partikel Lanjutan', '応用の助詞', 'Advanced Particles'],
    ['Konjungsi Gramatikal', '接続助詞', 'Grammatical Conjunctions'],
    ['Pola Tata Bahasa', '文型', 'Grammar Patterns'],
    ['Jenis partikel', '助詞の種類', 'Particle types'],
    ['Tidak ada partikel yang cocok. Coba kata kunci atau filter lain.', '一致する助詞がありません。別のキーワードやフィルターを試してください。', 'No matching particles. Try another keyword or filter.'],

    // ── Moji ──
    ['Hiragana, katakana, dan kanji dalam satu tempat. Ketuk huruf untuk melihat detailnya, atau cari karakter, cara baca, dan arti.', 'ひらがな・カタカナ・漢字をひとつの場所に。文字をタップすると詳細、または文字・読み方・意味で検索できます。', 'Hiragana, katakana, and kanji in one place. Tap a character for details, or search by character, reading, or meaning.'],
    ['Sumber kanji', '漢字の出典', 'Kanji source'],
    ['Tema kanji', '漢字のテーマ', 'Kanji themes'],
    ['Dasar · Gojuuon', '基本 · 五十音', 'Basic · Gojuuon'],
    ['Kombinasi · Youon', '拗音', 'Combinations · Youon'],
    ['Lainnya', 'その他', 'Others'],
    ['Gak ketemu. Coba kata kunci atau filter lain.', '見つかりません。別のキーワードやフィルターを試してください。', 'Not found. Try another keyword or filter.'],

    // ── Quiz ──
    ['Pilih materi dan tipe soal, lalu mulai.', '教材と問題の種類を選んで開始。', 'Choose material and question type, then start.'],
    ['Belum dipilih', '未選択', 'None selected'],
    ['{n} kategori · {m} item', '{n}カテゴリ · {m}項目', '{n} categories · {m} items'],
    ['Kotoba', 'ことば', 'Vocabulary'],
    ['{n} / {m} dipilih', '{n} / {m} 選択中', '{n} / {m} selected'],
    ['Belum ada materi. Ketuk salah satu kotak di atas.', '教材がありません。上のボックスをタップしてください。', 'No material yet. Tap one of the boxes above.'],
    ['Lihat semua kategori', 'すべてのカテゴリを見る', 'View all categories'],
    ['Mode Soal', '出題モード', 'Question mode'],
    ['Pilihan Ganda', '選択式', 'Multiple choice'],
    ['Ketik Jawaban', '入力式', 'Type the answer'],
    ['Tipe Quiz', 'クイズの種類', 'Quiz type'],
    ['(bisa pilih lebih dari satu)', '（複数選択可）', '(you can pick more than one)'],
    ['Kana → Romaji', 'かな → ローマ字', 'Kana → Romaji'],
    ['Romaji → Kana', 'ローマ字 → かな', 'Romaji → Kana'],
    ['Jepang → Indo', '日本語 → インドネシア語', 'Japanese → Indonesian'],
    ['Indo → Jepang', 'インドネシア語 → 日本語', 'Indonesian → Japanese'],
    ['Jumlah Soal', '問題数', 'Number of questions'],
    ['Semua', 'すべて', 'All'],
    ['Opsi lain', 'その他のオプション', 'More options'],
    ['Urutan · Nyawa · Furigana', '順序 · ライフ · ふりがな', 'Order · Lives · Furigana'],
    ['Urutan Soal', '出題順', 'Question order'],
    ['Acak', 'ランダム', 'Random'],
    ['Urut', '順番', 'In order'],
    ['Nyawa', 'ライフ', 'Lives'],
    ['Tanpa Nyawa', 'ライフなし', 'No lives'],
    ['3 Nyawa', 'ライフ3', '3 lives'],
    ['(untuk soal bunpou)', '（文法問題用）', '(for grammar questions)'],
    ['Pilih minimal satu kategori (butuh 4+ item).', 'カテゴリを最低1つ選んでください（4項目以上必要）。', 'Pick at least one category (needs 4+ items).'],
    ['Pilih materi dulu', '先に教材を選んでください', 'Pick material first'],
    ['{n} soal · pilihan ganda', '{n}問 · 選択式', '{n} questions · multiple choice'],
    ['{n} soal · ketik jawaban', '{n}問 · 入力式', '{n} questions · type the answer'],
    ['{n} soal · pilihan ganda · {m} nyawa', '{n}問 · 選択式 · ライフ{m}', '{n} questions · multiple choice · {m} lives'],
    ['{n} soal · ketik jawaban · {m} nyawa', '{n}問 · 入力式 · ライフ{m}', '{n} questions · type the answer · {m} lives'],
    ['Mulai Quiz', 'クイズ開始', 'Start quiz'],
    ['Pilih materi', '教材を選ぶ', 'Choose material'],
    ['Selesai · {n} dipilih', '完了 · {n}件選択', 'Done · {n} selected'],
    ['Materi · Moji', '教材 · 文字', 'Material · Moji'],
    ['Materi · Kotoba', '教材 · ことば', 'Material · Kotoba'],
    ['Materi · Bunpou', '教材 · 文法', 'Material · Bunpou'],
    ['Ketik jawabanmu...', '答えを入力…', 'Type your answer...'],
    ['Cek', '確認', 'Check'],
    ['Ternyata aku benar ✓', '実は正解だった ✓', 'I was actually right ✓'],
    ['Lanjut →', '次へ →', 'Next →'],
    ['Selesai！', 'おつかれさま！', 'Finished!'],
    ['Benar', '正解', 'Correct'],
    ['Salah', '不正解', 'Wrong'],
    ['Ulangi', 'もう一度', 'Retry'],
    ['Pengaturan', '設定', 'Settings'],

    // ── Update terbaru (Home) ──
    ['Update terbaru', '最新アップデート', "What's new"],
    ['Riwayat versi', 'バージョン履歴', 'Version history']
  ];

  // ── menyusun kamus: teks persis → peta; teks bertanda {n}/{m}/{s} → pola ──
  var exact = Object.create(null), tpls = [];
  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  DICT.forEach(function (r) {
    var src = r[0];
    if (/\{[nms]\}/.test(src)) {
      var parts = src.split(/(\{[nms]\})/), re = '', idx = {}, g = 0;
      parts.forEach(function (p) {
        var m = /^\{([nms])\}$/.exec(p);
        if (m) { g++; idx[m[1]] = g; re += m[1] === 's' ? '(.+?)' : '(\\d+)'; }
        else re += esc(p);
      });
      tpls.push({ re: new RegExp('^' + re + '$'), idx: idx, ja: r[1], en: r[2] });
    } else exact[norm(src)] = { ja: r[1], en: r[2] };
  });

  function tr(s, l) {
    if (l === 'id' || !s) return s;
    var t = norm(s); if (!t) return s;
    var out = null, e = exact[t];
    if (e) out = e[l];
    else for (var i = 0; i < tpls.length; i++) {
      var m = tpls[i].re.exec(t);
      if (m) { var ix = tpls[i].idx; out = tpls[i][l].replace(/\{([nms])\}/g, function (x, k) { return m[ix[k]]; }); break; }
    }
    if (out == null) return s;
    var at = s.indexOf(t.charAt(0));
    return (at > 0 ? s.slice(0, at) : '') + out + (/\s$/.test(s) ? ' ' : '');
  }

  // ── menerapkan ke DOM (teks + atribut) ──
  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  function skipEl(el) { return !el || !el.closest || el.closest('[data-notr],script,style,textarea,noscript'); }

  function doText(node) {
    if (skipEl(node.parentNode)) return;
    var cur = node.nodeValue, src;
    if (node.__o !== undefined && cur === node.__o) src = node.__s; else { src = cur; node.__s = cur; }
    var out = tr(src, lang);
    node.__o = out;
    if (out !== cur) node.nodeValue = out;
  }
  function doAttr(el, name) {
    if (skipEl(el)) return;
    var v = el.getAttribute(name); if (v == null) return;
    var st = el.__ia || (el.__ia = {}), rec = st[name], src;
    if (rec && v === rec.o) src = rec.s; else src = v;
    var out = tr(src, lang);
    st[name] = { s: src, o: out };
    if (out !== v) el.setAttribute(name, out);
  }
  function doTree(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1) return;
    if (skipEl(root)) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) doText(n);
    var sel = '[placeholder],[title],[aria-label],[alt]';
    if (root.matches && root.matches(sel)) ATTRS.forEach(function (a) { doAttr(root, a); });
    root.querySelectorAll(sel).forEach(function (el) { ATTRS.forEach(function (a) { doAttr(el, a); }); });
  }

  var mo = null;
  function start() {
    if (mo || !document.body) return;
    mo = new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        if (m.type === 'childList') m.addedNodes.forEach(doTree);
        else if (m.type === 'characterData') doText(m.target);
        else if (m.type === 'attributes') doAttr(m.target, m.attributeName);
      });
      mo.takeRecords();   // buang catatan perubahan yang kita buat sendiri
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  // ── tombol bahasa ──
  function syncUI() {
    var cur = document.getElementById('langCur'); if (cur) cur.textContent = lang.toUpperCase();
    document.querySelectorAll('[data-l]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-l') === lang); });
  }
  function setLang(l) {
    if (LANGS.indexOf(l) < 0) return;
    lang = l;
    try { localStorage.setItem(KEY, l); } catch (e) {}
    document.documentElement.setAttribute('lang', l);
    doTree(document.body);
    if (mo) mo.takeRecords();
    syncUI(); closeLangMenu();
    document.dispatchEvent(new CustomEvent('nihon:lang', { detail: l }));
  }
  function toggleLangMenu(ev) {
    if (ev) ev.stopPropagation();
    var m = document.getElementById('langMenu'); if (!m) return;
    m.hidden = !m.hidden;
    var b = document.getElementById('langBtn'); if (b) b.setAttribute('aria-expanded', String(!m.hidden));
  }
  function closeLangMenu() {
    var m = document.getElementById('langMenu'); if (m) m.hidden = true;
    var b = document.getElementById('langBtn'); if (b) b.setAttribute('aria-expanded', 'false');
  }
  document.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('#langWrap')) closeLangMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLangMenu(); });

  window.setLang = setLang;
  window.toggleLangMenu = toggleLangMenu;
  window.NR_I18N = { get: function () { return lang; }, set: setLang, t: function (s) { return tr(String(s), lang); } };

  document.documentElement.setAttribute('lang', lang);
  start();
  doTree(document.body);
  syncUI();
  document.addEventListener('DOMContentLoaded', function () { start(); doTree(document.body); syncUI(); });
})();

/* changelog.js — riwayat versi NihonReview (dipakai kartu "Update terbaru" di Home).
 * Tambah versi baru di PALING ATAS array. Format: major.minor.patch
 *   major: perombakan besar · minor: fitur baru · patch: perbaikan/konten.
 * date : 'YYYY-MM-DD' (atau 'YYYY-MM' kalau harinya tidak diketahui).
 * items: satu daftar per bahasa.
 * links: tombol menuju fitur yang dibahas. Dua jenis:
 *   { to: 'bunpou/', label: {id, ja, en} }   -> buka halaman itu (alamat relatif dari akar situs)
 *   { act: 'lang',   label: {id, ja, en} }   -> aksi khusus (lang = buka menu pilihan bahasa)
 */
var NR_CHANGELOG = [
  {
    v: '1.2.0', date: '2026-12-29', tag: 'ui',
    title: { id: 'Revamp halaman Kensetsu', ja: '建設ページをリニューアル', en: 'Kensetsu page revamp' },
    items: {
      id: [
        'Filter ala Materi: kotak Ujian, Bab, Status, dan Cari di menggantikan tombol Filter.',
        'Daftar bab jadi akordeon, lengkap dengan penanda selesai dan hitungan progres per bab.',
        'Mode baca baru \"Per kalimat\": kalimat Jepang dipasangkan dengan artinya di bawahnya. Kalau terjemahan belum bisa dipisah, tiap kalimat punya tombol \"Arti kalimat ini\" (AI).',
        'Tombol \"Selesai · lanjut\" di akhir halaman, dan tombol Tanya AI kini melayang di beranda.'
      ],
      ja: [
        '教材ページと同じフィルター：ボタンの代わりに「試験」「章」「状態」「検索範囲」のボックスを追加。',
        '章の一覧をアコーディオンにし、読了マークと章ごとの進捗を表示。',
        '新しい読み方「文ごと」：日本語の各文のすぐ下にその意味を表示。訳を分けられない段落は、各文の「この文の意味」ボタン（AI）で確認できます。',
        'ページ末尾の「読了・次へ」ボタンと、ホームに浮かぶAI質問ボタンを追加。'
      ],
      en: [
        'Materi-style filters: Exam, Chapter, Status, and Search-in boxes replace the Filter button.',
        'The chapter list is now an accordion with done marks and per-chapter progress.',
        'New reading mode \"Per sentence\": each Japanese sentence is paired with its meaning right below it. Where a translation cannot be split, each sentence has a \"Meaning of this sentence\" (AI) button.',
        'A \"Done · next\" button at the end of each page, and a floating Ask AI button on the home view.'
      ]
    },
    links: [
      { to: 'kensetsu/', label: { id: 'Buka Kensetsu', ja: '建設を開く', en: 'Open Kensetsu' } }
    ]
  },
  {
    v: '1.1.0', date: '2026-12-21', tag: 'fitur',
    title: { id: 'Pilihan bahasa & riwayat update', ja: '言語選択とアップデート履歴', en: 'Language switcher & update history' },
    items: {
      id: [
        'Pilihan bahasa Indonesia, 日本語, dan English lewat tombol di bagian atas.',
        'Terjemahan awal untuk menu, Home, filter, serta halaman Bunpou, Partikel, Moji, dan Quiz.',
        'Kartu "Update terbaru" dengan nomor versi dan tombol menuju fiturnya di Home.',
        'Catatan: isi materi (penjelasan bunpou, arti kata) masih berbahasa Indonesia, dan halaman lain diterjemahkan bertahap.'
      ],
      ja: [
        'ヘッダーのボタンからインドネシア語・日本語・英語を切り替えられます。',
        'メニュー、ホーム、フィルター、文法・助詞・文字・クイズページを、まずは翻訳しました。',
        'ホームにバージョン番号と機能へのボタン付きの「最新アップデート」カードを追加。',
        '注：教材の中身（文法の説明や語の意味）はまだインドネシア語で、他のページは順次翻訳します。'
      ],
      en: [
        'Switch between Indonesian, 日本語, and English from the button at the top.',
        'First translations for the menu, Home, filters, and the Bunpou, Particles, Moji, and Quiz pages.',
        'A "What\'s new" card on Home with version numbers and buttons that jump to each feature.',
        'Note: lesson content (grammar explanations, word meanings) is still in Indonesian, and other pages will be translated step by step.'
      ]
    },
    links: [
      { act: 'lang', label: { id: 'Coba ganti bahasa', ja: '言語を切り替えてみる', en: 'Try switching language' } }
    ]
  },
  {
    v: '1.0.1', date: '2026-12-19', tag: 'konten',
    title: { id: 'Bunpou 〜ことがあります (kadang-kadang) diperlengkap', ja: '文法「〜ことがあります（ときどき）」を充実', en: 'Bunpou 〜ことがあります (sometimes) expanded' },
    items: {
      id: [
        'Setiap contoh sekarang punya romaji.',
        'Contoh baru bertema kantor pemerintahan, kucing, anime, dan menteri.',
        'Kartu perbandingan dengan 〜たことがあります (pernah) supaya tidak tertukar.'
      ],
      ja: [
        'すべての例文にローマ字を追加。',
        '役所・猫・アニメ・大臣をテーマにした新しい例文を追加。',
        '〜たことがあります（経験）との違いを比べるカードを追加。'
      ],
      en: [
        'Every example now has romaji.',
        'New examples about government offices, cats, anime, and ministers.',
        'A comparison card with 〜たことがあります (have done) so the two are not mixed up.'
      ]
    },
    links: [
      { to: 'bunpou/', label: { id: 'Buka Bunpou (cari ことが)', ja: '文法を開く（「ことが」で検索）', en: 'Open Bunpou (search ことが)' } }
    ]
  },
  {
    v: '1.0.0', date: '2026-12-18', tag: 'ui',
    title: { id: 'Rombak tampilan', ja: 'UI全面リニューアル', en: 'UI overhaul' },
    items: {
      id: [
        'Bunpou: daftar ringkas per tema, penjelasan dipecah jadi bagian (Intinya, Cara membentuk, Fungsi, Perhatian), contoh berfurigana, dan tombol "Tandai paham".',
        'Partikel: tampilan baru dengan daftar per jenis, penjelasan bernomor, dan romaji di setiap contoh.',
        'Moji: Hiragana dan Katakana tampil sebagai tabel kana (a-i-u-e-o).',
        'Quiz: pengaturan lebih ringkas dengan tiga kotak materi (Moji, Kotoba, Bunpou).',
        'Filter ala Materi: kolom cari, kotak pilihan, dan chip pilihan aktif di Bunpou, Partikel, dan Moji.',
        'SSW Kensetsu dipisah dari Buku Modul di pilihan kategori.'
      ],
      ja: [
        '文法：テーマごとのコンパクトな一覧、説明を「要点・作り方・役割・注意」に分割、ふりがな付き例文、「理解済み」ボタン。',
        '助詞：種類別の一覧、番号付きの説明、全例文にローマ字を追加した新デザイン。',
        '文字：ひらがな・カタカナを五十音表（a-i-u-e-o）で表示。',
        'クイズ：3つの教材ボックス（文字・語彙・文法）で設定をすっきり。',
        '教材ページと同じフィルター：検索バー、選択ボックス、選択中チップ（文法・助詞・文字）。',
        'カテゴリ選択でSSW建設をモジュールテキストから分離。'
      ],
      en: [
        'Bunpou: compact list per theme, explanations split into sections (In short, How to form, Function, Note), furigana examples, and a "Mark as understood" button.',
        'Particles: a new layout with a list per type, numbered explanations, and romaji on every example.',
        'Moji: Hiragana and Katakana now appear as a kana chart (a-i-u-e-o).',
        'Quiz: a tidier setup with three material boxes (Moji, Kotoba, Bunpou).',
        'Materi-style filters: search bar, choice boxes, and active-choice chips on Bunpou, Particles, and Moji.',
        'SSW Kensetsu is now separate from the module books in the category picker.'
      ]
    },
    links: [
      { to: 'bunpou/',   label: { id: 'Buka Bunpou',   ja: '文法を開く',       en: 'Open Bunpou' } },
      { to: 'partikel/', label: { id: 'Buka Partikel', ja: '助詞を開く',       en: 'Open Particles' } },
      { to: 'moji/',     label: { id: 'Buka Moji',     ja: '文字を開く',       en: 'Open Moji' } },
      { to: 'quiz/',     label: { id: 'Buka Quiz',     ja: 'クイズを開く',   en: 'Open Quiz' } }
    ]
  }
];
var NR_VERSION = NR_CHANGELOG[0].v;

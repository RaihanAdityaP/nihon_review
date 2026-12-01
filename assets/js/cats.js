// cats.js — bagian dari NihonReview (dipecah dari app.js)
// ─────────────────────────────────────────────────────
// QUIZ CATEGORIES
// ─────────────────────────────────────────────────────
// QCATS_STATIC (daftar kategori quiz: id, label, jenis, sumber data) berasal dari database, bukan dari file ini.


// Kategori Bunpou TIDAK di-hardcode di sini — otomatis di-generate dari
// field `tema` di array BUNPOU (data.js). Nambah "Hari 11" dkk di data.js
// otomatis muncul di quiz & latihan AI tanpa perlu edit app.js sama sekali.
function slugifyTema(tema) {
  const t = String(tema).trim();
  const mHari = /^Hari\s+(\d+)$/i.exec(t);
  if (mHari) return 'hari' + mHari[1];
  if (/^(Materi|Bunpou) Tambahan$/i.test(t)) return 'tambahan';
  const s = t.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '');
  return s || 'x';
}

function buildBunpouCats() {
  if (!Array.isArray(BUNPOU)) return [];
  const temaOrder = [];
  BUNPOU.forEach(g => { if (g.tema && !temaOrder.includes(g.tema)) temaOrder.push(g.tema); });
  return temaOrder.map(tema => ({
    id: 'bunpou-' + slugifyTema(tema),
    label: 'Bunpou — ' + tema,
    t: 'bunpou',
    tema        // disimpan langsung di sini biar bunpouItems/bunpouFullItems ga perlu temaMap terpisah
  }));
}

// Kategori Kanji (Materi Kanji) juga otomatis di-generate dari field `tema`
// di array KANJI (data.js), pola sama persis kayak buildBunpouCats().
function buildKanjiCats() {
  if (!Array.isArray(KANJI)) return [];
  const temaOrder = [];
  KANJI.forEach(k => { if (k.tema && !temaOrder.includes(k.tema)) temaOrder.push(k.tema); });
  return temaOrder.map(tema => ({
    id: 'kanji-' + slugifyTema(tema),
    label: 'Kanji — ' + tema,
    t: 'kanji',
    tema
  }));
}

// Kelompok kotoba (kunci di KT) yang belum dipakai kategori mana pun otomatis jadi kategori baru:
// menambah kelompok kotoba di database cukup tanpa mengubah kode.
function buildKotobaAutoCats() {
  const used = new Set();
  QCATS_STATIC.forEach(c => { if (c.t === 'kotoba') [].concat(c.kt || c.label || []).forEach(k => used.add(k)); });
  return Object.keys(KT).filter(k => !used.has(k) && KT[k] && KT[k].rows).map(k => ({ id: 'kt-' + slugifyTema(k), label: k, t: 'kotoba', kt: k }));
}

const QCATS = QCATS_STATIC.concat(buildKotobaAutoCats()).concat(buildBunpouCats()).concat(buildKanjiCats());

// jlpt.js — fungsi level JLPT. Datanya (JLPT_LEVELS: { "kana|romaji": N }, 5=N5 … 1=N1) ada di database.
// Kata yang tidak ada di JLPT_LEVELS ditampilkan "—". Level mengikuti daftar komunitas (perkiraan, JLPT tidak punya daftar resmi).
function jlptLevelOf(row) {
  if (row && row.nolv) return null;   // baris ditandai nolv: bunyinya sama dengan kata lain, jadi level JLPT-nya tidak dipinjam
  const v = JLPT_LEVELS[row.k + '|' + row.r];
  return v || null;
}
// badge kecil "N5".."N1"; kata tanpa level tampil "—"
function lvBadge(lv) {
  return lv ? `<span class="lv-badge lv${lv}">N${lv}</span>` : `<span class="lv-badge lv0" title="Tidak ada di daftar JLPT">—</span>`;
}

// quiz-setup.js — NihonReview · Quiz: tampilan pengaturan v2
// Ringkasan materi + preset cepat + lembar "Pilih materi" (memakai grid kategori yang sudah ada di catpicker.js).
// Logika quiz sendiri tetap di page-quiz.js.
// ─────────────────────────────────────────────────────

let qsPushed = false;

function qsSheetEl() { return document.getElementById('qSheet'); }

function openQSheet() {
  const s = qsSheetEl(); if (!s) return;
  s.classList.add('show'); s.setAttribute('aria-hidden', 'false');
  document.documentElement.classList.add('fs-lock');
  if (!qsPushed) { try { history.pushState({ qs: 1 }, ''); qsPushed = true; } catch (e) {} }
  refreshQSummary();
}
function qsHide() {
  const s = qsSheetEl(); if (!s) return;
  s.classList.remove('show'); s.setAttribute('aria-hidden', 'true');
  document.documentElement.classList.remove('fs-lock');
}
function closeQSheet() {
  qsHide();
  if (qsPushed) { qsPushed = false; try { history.back(); } catch (e) {} }
  refreshQSummary();
}

// preset cepat: moji / kotoba / bunpou menambah semua kategori di kelompok itu; "all" & "none" untuk semua
function qPreset(k) {
  if (k === 'none') selAll(false);
  else if (k === 'all') selAll(true);
  else { QCATS.forEach(c => { if (catGroup(c).g === k) SC.add(c.id); }); initQSetup(); }
  refreshQSummary();
}

function refreshQSummary() {
  const cnt = document.getElementById('qsCount');
  if (!cnt) return;
  const sel = QCATS.filter(c => SC.has(c.id));
  const n = sel.length ? getAllItems(SC).length : 0;
  cnt.textContent = sel.length ? sel.length + ' kategori · ' + n + ' item' : 'Belum dipilih';
  const MAXC = 5;
  const ch = document.getElementById('qsChips');
  if (ch) {
    ch.innerHTML = sel.length
      ? sel.slice(0, MAXC).map(c => `<span class="qs-chip">${c.label}</span>`).join('') + (sel.length > MAXC ? `<span class="qs-chip more">+${sel.length - MAXC} lagi</span>` : '')
      : '<span class="qs-empty">Belum ada materi. Pakai preset di bawah atau ketuk "Pilih materi".</span>';
  }
  const sum = document.getElementById('qsSum');
  if (sum) {
    const k = QN === 999 ? n : Math.min(QN, n || QN);
    sum.textContent = sel.length
      ? k + ' soal · ' + (QMODE === 'ketik' ? 'ketik jawaban' : 'pilihan ganda') + (LIVES_CFG ? ' · ' + LIVES_CFG + ' nyawa' : '')
      : 'Pilih materi dulu';
  }
  const sc = document.getElementById('qsSheetCount'); if (sc) sc.textContent = sel.length + ' dipilih';
  const db = document.getElementById('qsDoneBtn'); if (db) db.textContent = sel.length ? 'Selesai · ' + sel.length + ' dipilih' : 'Selesai';
}

// ringkasan ikut berubah setiap kali ada klik/ketik di area pengaturan atau lembar pilih materi
['quizSetup', 'qSheet'].forEach(id => {
  const el = document.getElementById(id); if (!el) return;
  ['click', 'input', 'change'].forEach(ev => el.addEventListener(ev, () => setTimeout(refreshQSummary, 0)));
});

(function () {
  const s = qsSheetEl(); if (!s) return;
  s.addEventListener('click', e => { if (e.target === s) closeQSheet(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && s.classList.contains('show')) closeQSheet(); });
  window.addEventListener('popstate', () => { if (s.classList.contains('show')) { qsPushed = false; qsHide(); refreshQSummary(); } });
})();

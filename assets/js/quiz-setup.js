// quiz-setup.js — NihonReview · Quiz: tampilan pengaturan v2
// Tiga kotak materi (Moji / Kotoba / Bunpou) ala halaman Materi -> tiap kotak membuka lembar kategori
// (grid kategori yang sudah ada di catpicker.js, difilter ke satu kelompok).
// Logika quiz sendiri tetap di page-quiz.js.
// ─────────────────────────────────────────────────────

const QS_GROUP_META = {
  moji:   { icon: '文', title: 'Moji' },
  kotoba: { icon: '語', title: 'Kotoba' },
  bunpou: { icon: '法', title: 'Bunpou' }
};
let qsPushed = false;

function qsSheetEl() { return document.getElementById('qSheet'); }

// kelompok (data-g) ditandai ulang tiap grid dirender ulang
function qsTagGroups() {
  const present = QGROUP_ORDER.filter(G => QCATS.some(c => catGroup(c).g === G.key));
  document.querySelectorAll('#qog > .qgrp').forEach((el, i) => { if (present[i]) el.dataset.g = present[i].key; });
}

function openQSheet(only) {
  const s = qsSheetEl(); if (!s) return;
  qsTagGroups();
  const qog = document.getElementById('qog');
  if (only) qog.dataset.only = only; else delete qog.dataset.only;
  const crumb = document.getElementById('qsSheetTitle');
  if (crumb) crumb.textContent = only && QS_GROUP_META[only] ? 'Materi · ' + QS_GROUP_META[only].title : 'Pilih materi';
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

// "all" / "none" untuk semua kategori sekaligus
function qPreset(k) {
  selAll(k === 'all');
  refreshQSummary();
}

function refreshQSummary() {
  const cnt = document.getElementById('qsCount');
  if (!cnt) return;
  qsTagGroups();
  const sel = QCATS.filter(c => SC.has(c.id));
  const n = sel.length ? getAllItems(SC).length : 0;
  cnt.textContent = sel.length ? sel.length + ' kategori · ' + n + ' item' : 'Belum dipilih';

  // tiga kotak materi
  const tiles = document.getElementById('qsTiles');
  if (tiles) {
    tiles.innerHTML = QGROUP_ORDER.filter(G => QCATS.some(c => catGroup(c).g === G.key)).map(G => {
      const all = QCATS.filter(c => catGroup(c).g === G.key), on = all.filter(c => SC.has(c.id)).length, m = QS_GROUP_META[G.key] || { icon: '•', title: G.key };
      return `<button type="button" class="tf-open${on ? ' has' : ''}" onclick="openQSheet('${G.key}')">${on ? `<span class="tf-badge">${on}</span>` : ''}<span class="tf-open-i">${m.icon}</span><b>${m.title}</b><small>${on} / ${all.length} dipilih</small></button>`;
    }).join('');
  }

  const MAXC = 5;
  const ch = document.getElementById('qsChips');
  if (ch) {
    ch.innerHTML = sel.length
      ? sel.slice(0, MAXC).map(c => `<span class="qs-chip">${c.label}</span>`).join('') + (sel.length > MAXC ? `<span class="qs-chip more">+${sel.length - MAXC} lagi</span>` : '')
      : '<span class="qs-empty">Belum ada materi. Ketuk salah satu kotak di atas.</span>';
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

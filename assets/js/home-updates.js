/* home-updates.js — kartu "Update terbaru" di Home: versi terbaru disorot, versi lama di "Riwayat versi".
 * Tiap versi bisa punya tombol (links di changelog.js) yang membuka halaman fiturnya. */
(function () {
  var UI = {
    id: { head: 'Update terbaru', hist: 'Riwayat versi', now: 'BARU', tag: { ui: 'Tampilan', fitur: 'Fitur', konten: 'Konten' } },
    ja: { head: '最新アップデート', hist: 'バージョン履歴', now: '新着', tag: { ui: 'UI', fitur: '機能', konten: 'コンテンツ' } },
    en: { head: "What's new", hist: 'Version history', now: 'NEW', tag: { ui: 'UI', fitur: 'Feature', konten: 'Content' } }
  };
  var MON = {
    id: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
    en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  };
  function fmt(d, L) {
    var p = String(d).split('-'), y = p[0], m = +p[1], day = p[2] ? +p[2] : 0;
    if (L === 'ja') return y + '年' + m + '月' + (day ? day + '日' : '');
    if (L === 'en') return MON.en[m - 1] + ' ' + (day ? day + ', ' : '') + y;
    return (day ? day + ' ' : '') + MON.id[m - 1] + ' ' + y;
  }
  function lang() { return (window.NR_I18N && window.NR_I18N.get()) || 'id'; }
  function pick(o, L) { return o[L] || o.id; }

  function render() {
    var el = document.getElementById('homeUpdates');
    if (!el || !window.NR_CHANGELOG || !NR_CHANGELOG.length) return;
    var L = lang(), u = UI[L] || UI.id, log = NR_CHANGELOG, root = window.NIHON_ROOT || '../';
    function links(e) {
      if (!e.links || !e.links.length) return '';
      return '<div class="upd-links">' + e.links.map(function (l, i) {
        var txt = pick(l.label, L) + ' <span aria-hidden="true">→</span>';
        if (l.act) return '<button type="button" class="upd-go' + (i === 0 ? ' pri' : '') + '" data-act="' + l.act + '">' + txt + '</button>';
        return '<a class="upd-go' + (i === 0 ? ' pri' : '') + '" href="' + root + l.to + '">' + txt + '</a>';
      }).join('') + '</div>';
    }
    function card(e, isNew) {
      return '<article class="upd' + (isNew ? ' upd-new' : '') + '">' +
        '<div class="upd-top"><span class="upd-v">v' + e.v + '</span>' +
        (isNew ? '<span class="upd-now">' + u.now + '</span>' : '') +
        '<span class="upd-tag">' + (u.tag[e.tag] || e.tag) + '</span>' +
        '<span class="upd-date">' + fmt(e.date, L) + '</span></div>' +
        '<h3 class="upd-title">' + pick(e.title, L) + '</h3>' +
        '<ul class="upd-list">' + pick(e.items, L).map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' +
        links(e) + '</article>';
    }
    var html = '<div class="home-sec-h"><h2 data-notr>' + u.head + '</h2><span class="upd-cur">v' + log[0].v + '</span></div>' + card(log[0], true);
    if (log.length > 1) {
      html += '<details class="upd-hist"><summary data-notr>' + u.hist + ' <small>' + (log.length - 1) + '</small></summary>' +
        log.slice(1).map(function (e) { return card(e, false); }).join('') + '</details>';
    }
    // pertahankan keadaan buka/tutup riwayat saat bahasa diganti
    var wasOpen = el.querySelector('.upd-hist') && el.querySelector('.upd-hist').open;
    el.innerHTML = html;
    if (wasOpen && el.querySelector('.upd-hist')) el.querySelector('.upd-hist').open = true;
  }

  // tombol aksi (bukan tautan halaman)
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-act]');
    if (!b || !document.getElementById('homeUpdates') || !document.getElementById('homeUpdates').contains(b)) return;
    if (b.getAttribute('data-act') === 'lang' && window.toggleLangMenu) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      var m = document.getElementById('langMenu');
      if (m && m.hidden) window.toggleLangMenu(ev); else ev.stopPropagation();
    }
  });

  render();
  document.addEventListener('nihon:lang', render);
})();

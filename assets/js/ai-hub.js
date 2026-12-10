// ai-hub.js — bagian dari NihonReview
// Halaman AI = chat (ai-app.js). Dua alat tambahan dibuka dari menu mode: Latihan Menulis & Tanya Kensetsu.
function aiOpenTool(name) {
  const box = document.getElementById('aicTool'); if (!box) return;
  const ids = { menulis: 'aiPanelMenulis', kensetsu: 'aiPanelKensetsu' };
  Object.keys(ids).forEach(k => { const e = document.getElementById(ids[k]); if (e) e.style.display = k === name ? 'block' : 'none'; });
  document.getElementById('aicToolTitle').textContent = name === 'menulis' ? 'Latihan Menulis' : 'Tanya Kensetsu';
  box.hidden = false; document.body.classList.add('aic-tool-open');
  if (name === 'menulis' && typeof initWSetup === 'function') initWSetup();
  try { history.replaceState(null, '', '#' + name); } catch (e) {}
  box.scrollTop = 0;
}
function aiCloseTool() {
  const box = document.getElementById('aicTool'); if (box) box.hidden = true;
  document.body.classList.remove('aic-tool-open');
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
}
// tombol tab yang disisipkan ai-kensetsu.js memanggil fungsi ini
function aiSwitchTab(tab) { aiOpenTool(tab === 'menulis' ? 'menulis' : 'kensetsu'); }

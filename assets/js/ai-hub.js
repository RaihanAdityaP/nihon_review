// ai-hub.js — bagian dari NihonReview
// Halaman AI = chat (ai-app.js). Satu alat tambahan di luar chat: Latihan Menulis (kanvas). "kensetsu" kini mode chat biasa.
function aiOpenTool(name) {
  if (name === 'kensetsu') { if (window.aiApp) aiApp.openMode('kensetsu'); return; }
  const box = document.getElementById('aicTool'); if (!box) return;
  box.hidden = false; document.body.classList.add('aic-tool-open');
  if (typeof initWSetup === 'function') initWSetup();
  try { history.replaceState(null, '', '#menulis'); } catch (e) {}
  box.scrollTop = 0;
}
function aiCloseTool() {
  const box = document.getElementById('aicTool'); if (box) box.hidden = true;
  document.body.classList.remove('aic-tool-open');
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
}

// nr-account.js — akun (Supabase Auth) + sinkronisasi progres ke tabel user_data.
// Dimuat oleh NR.loadAccount() setelah supabase-js. Hanya memakai ANON key; keamanan data pengguna
// dijaga RLS (tiap baris hanya bisa dibaca/ditulis pemiliknya).
(function () {
  var cfg = window.NR_CONFIG, sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  var LS = window.localStorage;
  var _set = Storage.prototype.setItem, _rem = Storage.prototype.removeItem, _get = Storage.prototype.getItem;
  var META_KEY = 'nr_sync_meta', DIRTY_KEY = 'nr_sync_dirty', STAT_KEY = 'nr_sync_last';
  var PROGRESS = 'nihongo_progress_v2';

  // yang disinkronkan: progres & preferensi (awalan nihongo_/nihon_). TIDAK PERNAH: API key AI, token, cache rangkuman.
  function syncable(k) {
    return /^(nihongo_|nihon_)/.test(k) && !/(^|_)(key|token|secret|password)($|_)/i.test(k) && !/ks_sum|ai_key/i.test(k);
  }
  function jget(k, d) { try { return JSON.parse(_get.call(LS, k)) || d; } catch (e) { return d; } }
  var meta = jget(META_KEY, {}), dirty = jget(DIRTY_KEY, {});   // dirty[key] = 'set' | 'del'
  function persist() { try { _set.call(LS, META_KEY, JSON.stringify(meta)); _set.call(LS, DIRTY_KEY, JSON.stringify(dirty)); } catch (e) {} }

  var user = null, timer = null, busy = false, syncing = false, listeners = [];
  function emit(ev) { listeners.forEach(function (f) { try { f(ev, user); } catch (e) {} }); }

  function touch(k, kind) {
    meta[k] = Date.now(); dirty[k] = kind; persist();
    if (user) { clearTimeout(timer); timer = setTimeout(push, 2000); }
  }
  Storage.prototype.setItem = function (k, v) {
    var same = false;
    if (this === LS && syncable(k)) { try { same = _get.call(LS, k) === String(v); } catch (e) {} }
    _set.call(this, k, v);
    if (this === LS && syncable(k) && !same) touch(k, 'set');
  };
  Storage.prototype.removeItem = function (k) {
    var had = this === LS && syncable(k) && _get.call(LS, k) !== null;
    _rem.call(this, k);
    if (had) touch(k, 'del');
  };

  function mergeProgress(a, b) {   // gabungkan riwayat dua perangkat tanpa saling menimpa
    var seen = {}, all = [].concat(a.sessions || [], b.sessions || []).filter(function (s) { if (!s || seen[s.date]) return false; seen[s.date] = 1; return true; });
    all.sort(function (x, y) { return String(y.date).localeCompare(String(x.date)); });
    return { sessions: all.slice(0, 60), tc: Math.max(a.tc || 0, b.tc || 0), tw: Math.max(a.tw || 0, b.tw || 0) };
  }

  async function push() {
    if (!user || busy) return;
    var keys = Object.keys(dirty); if (!keys.length) return;
    busy = true; emit('syncing');
    try {
      var up = [], del = [];
      keys.forEach(function (k) {
        if (dirty[k] === 'del') del.push(k);
        else { var v = _get.call(LS, k); if (v !== null) up.push({ user_id: user.id, key: k, value: v, updated_at: new Date(meta[k] || Date.now()).toISOString() }); }
      });
      if (up.length) { var r = await sb.from('user_data').upsert(up, { onConflict: 'user_id,key' }); if (r.error) throw r.error; }
      if (del.length) { var d = await sb.from('user_data').delete().eq('user_id', user.id).in('key', del); if (d.error) throw d.error; }
      keys.forEach(function (k) { delete dirty[k]; });
      persist(); _set.call(LS, STAT_KEY, new Date().toISOString()); emit('synced');
    } catch (e) { console.warn('[NR] sync gagal:', e.message || e); emit('error'); }
    busy = false;
  }

  async function pull() {   // true kalau ada data lokal yang berubah
    var r = await sb.from('user_data').select('key,value,updated_at'); if (r.error) throw r.error;
    var remote = {}, changed = false;
    r.data.forEach(function (row) { remote[row.key] = row; });
    Object.keys(remote).forEach(function (k) {
      if (!syncable(k)) return;
      var row = remote[k], rts = Date.parse(row.updated_at), lts = meta[k] || 0, local = _get.call(LS, k);
      if (k === PROGRESS && local !== null && local !== row.value) {
        var m; try { m = mergeProgress(JSON.parse(local), JSON.parse(row.value)); } catch (e) { m = null; }
        if (m) {
          var s = JSON.stringify(m);
          if (s !== local) { _set.call(LS, k, s); changed = true; }
          if (s !== row.value) { meta[k] = Date.now(); dirty[k] = 'set'; } else { meta[k] = rts; delete dirty[k]; }
          return;
        }
      }
      if (rts > lts) { if (local !== row.value) { _set.call(LS, k, row.value); changed = true; } meta[k] = rts; delete dirty[k]; }
      else if (lts > rts && dirty[k] !== 'del') dirty[k] = 'set';
    });
    for (var i = 0; i < LS.length; i++) {   // data lokal yang belum ada di akun → kirim
      var lk = LS.key(i); if (syncable(lk) && !remote[lk] && !dirty[lk]) { dirty[lk] = 'set'; if (!meta[lk]) meta[lk] = Date.now(); }
    }
    Object.keys(dirty).forEach(function (k) { if (dirty[k] === 'del' && !remote[k]) delete dirty[k]; });
    persist(); return changed;
  }

  async function syncNow(opts) {
    if (!user || syncing) return false;
    syncing = true; emit('syncing');
    var changed = false;
    try { changed = await pull(); } catch (e) { console.warn('[NR] pull gagal:', e.message || e); emit('error'); syncing = false; return false; }
    await push();
    syncing = false;
    if (changed && !(opts && opts.noReload)) {
      var last = +sessionStorage.getItem('nr_reload_at') || 0;
      if (Date.now() - last > 20000) { sessionStorage.setItem('nr_reload_at', String(Date.now())); location.reload(); }
    }
    return changed;
  }

  var auth = window.NR.auth = {
    sb: sb,
    get user() { return user; },
    on: function (f) { listeners.push(f); },
    lastSync: function () { return _get.call(LS, STAT_KEY); },
    signUp: function (email, password) { return sb.auth.signUp({ email: email, password: password, options: { emailRedirectTo: location.href.split('#')[0] } }); },
    signIn: function (email, password) { return sb.auth.signInWithPassword({ email: email, password: password }); },
    signOut: function () { return sb.auth.signOut(); },
    resetPassword: function (email) { return sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0] }); },
    updatePassword: function (password) { return sb.auth.updateUser({ password: password }); },
    syncNow: syncNow
  };

  sb.auth.onAuthStateChange(function (ev, session) {
    user = session ? session.user : null;
    emit(ev === 'PASSWORD_RECOVERY' ? 'recovery' : (user ? 'signed-in' : 'signed-out'));
    if (user && (ev === 'SIGNED_IN' || ev === 'INITIAL_SESSION')) setTimeout(function () { syncNow(); }, 0);
  });
  window.addEventListener('online', function () { if (user) push(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && user) push(); });
})();

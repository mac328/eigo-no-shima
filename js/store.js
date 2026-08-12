/* =========================================================
   せいせきの ほぞん
   ・IndexedDB を main、localStorage を ひかえ に つかいます
   ・保護者ページから JSON で 書き出せます
   ========================================================= */
(function (global) {
  'use strict';

  var DB = 'eigoShima', STORE = 'kv', KEY = 'state', LS = 'eigoShima.state';
  var db = null;

  function today(offset) {
    var d = new Date();
    if (offset) d.setDate(d.getDate() + offset);
    var m = ('0' + (d.getMonth() + 1)).slice(-2), dd = ('0' + d.getDate()).slice(-2);
    return d.getFullYear() + '-' + m + '-' + dd;
  }
  function diffDays(a, b) {  // b - a （日数）
    return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000);
  }

  function fresh() {
    return {
      v: 1, created: today(), examDate: null,
      lastPlay: null, streak: 0, bestStreak: 0, days: 0,
      coins: 0, monsters: [], eggDate: null, partner: null, shield: 1, shieldUsed: 0,
      srs: {}, intro: 0,
      totals: { q: 0, ok: 0 }, catStats: {}, log: [],
      sfx: true
    };
  }

  function openDB() {
    return new Promise(function (res) {
      if (!global.indexedDB) return res(null);
      var req;
      try { req = indexedDB.open(DB, 1); } catch (e) { return res(null); }
      req.onupgradeneeded = function () {
        var d = req.result;
        if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE);
      };
      req.onsuccess = function () { db = req.result; res(db); };
      req.onerror = function () { res(null); };
    });
  }

  function idbGet() {
    return new Promise(function (res) {
      if (!db) return res(null);
      try {
        var r = db.transaction(STORE, 'readonly').objectStore(STORE).get(KEY);
        r.onsuccess = function () { res(r.result || null); };
        r.onerror = function () { res(null); };
      } catch (e) { res(null); }
    });
  }

  function idbPut(obj) {
    if (!db) return;
    try { db.transaction(STORE, 'readwrite').objectStore(STORE).put(obj, KEY); } catch (e) {}
  }

  var state = fresh(), saveTimer = null;

  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      idbPut(state);
      try { localStorage.setItem(LS, JSON.stringify(state)); } catch (e) {}
    }, 120);
  }
  function saveNow() {
    clearTimeout(saveTimer);
    idbPut(state);
    try { localStorage.setItem(LS, JSON.stringify(state)); } catch (e) {}
  }

  function load() {
    return openDB().then(idbGet).then(function (fromIdb) {
      var fromLs = null;
      try { fromLs = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) {}
      // 新しいほう（プレイ日数が多いほう）を採用します
      var pick = fromIdb;
      if (fromLs && (!pick || (fromLs.days || 0) > (pick.days || 0))) pick = fromLs;
      if (pick && pick.v) {
        state = Object.assign(fresh(), pick);
        state.srs = pick.srs || {};
        state.catStats = pick.catStats || {};
        state.log = pick.log || [];
        state.totals = pick.totals || { q: 0, ok: 0 };
      }
      return state;
    });
  }

  /* ---------- SRS（まちがえたら すぐ また出る しくみ） ---------- */
  var GAP = [1, 1, 2, 4, 7, 14];   // はこ0〜5 の 次までの日数

  function card(id) {
    if (!state.srs[id]) state.srs[id] = { box: 0, due: today(), seen: 0, ok: 0, ng: 0 };
    return state.srs[id];
  }

  function grade(id, correct, cat) {
    var c = card(id);
    c.seen++;
    if (correct) {
      c.ok++;
      c.box = Math.min(5, c.box + 1);
    } else {
      c.ng++;
      c.box = 0;
    }
    c.due = today(GAP[c.box]);
    state.totals.q++;
    if (correct) state.totals.ok++;
    if (cat) {
      if (!state.catStats[cat]) state.catStats[cat] = { q: 0, ok: 0 };
      state.catStats[cat].q++;
      if (correct) state.catStats[cat].ok++;
    }
    save();
  }

  function dueIds() {
    var t = today(), out = [];
    for (var id in state.srs) {
      if (state.srs[id].due <= t) out.push(id);
    }
    return out;
  }

  function weakIds(limit) {
    var arr = [];
    for (var id in state.srs) {
      var c = state.srs[id];
      if (c.ng > 0) arr.push({ id: id, ng: c.ng, rate: c.ok / Math.max(1, c.seen) });
    }
    arr.sort(function (a, b) { return (b.ng - a.ng) || (a.rate - b.rate); });
    return arr.slice(0, limit || 20);
  }

  /* ---------- 1日1回のしめくくり ---------- */
  function startDay() {
    var t = today();
    if (state.lastPlay === t) return { firstToday: false, saved: false };
    var gap = state.lastPlay ? diffDays(state.lastPlay, t) : 999;
    var saved = false;
    if (gap === 1) {
      state.streak++;
    } else if (gap === 2 && state.shield > 0) {
      // 1日 休んでも 「おまもり」が あれば つながります
      state.shield--;
      state.shieldUsed++;
      state.streak++;
      saved = true;
    } else {
      state.streak = 1;
    }
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    // 7日 つづくたびに おまもりが 1つ もらえます（もてるのは 2つまで）
    if (state.streak % 7 === 0 && state.shield < 2) state.shield++;
    state.lastPlay = t;
    state.days++;
    save();
    return { firstToday: true, saved: saved };
  }

  function pushLog(q, ok) {
    var t = today();
    var last = state.log[state.log.length - 1];
    if (last && last.d === t) { last.q += q; last.ok += ok; }
    else state.log.push({ d: t, q: q, ok: ok });
    if (state.log.length > 200) state.log.shift();
    save();
  }

  function canEgg() { return state.eggDate !== today(); }
  function useEgg() { state.eggDate = today(); save(); }

  function exportJson() {
    var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'eigo-no-shima_' + today() + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
  }

  function importJson(text) {
    var obj = JSON.parse(text);
    if (!obj || !obj.v) throw new Error('データの形が ちがいます');
    state = Object.assign(fresh(), obj);
    saveNow();
  }

  global.Store = {
    load: load, save: save, saveNow: saveNow,
    get state() { return state; },
    today: today, diffDays: diffDays,
    grade: grade, card: card, dueIds: dueIds, weakIds: weakIds,
    startDay: startDay, pushLog: pushLog,
    canEgg: canEgg, useEgg: useEgg,
    exportJson: exportJson, importJson: importJson,
    reset: function () { state = fresh(); saveNow(); }
  };
})(window);

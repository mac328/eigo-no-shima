/* =========================================================
   おと
   ・効果音 … Web Audio でその場で合成（音声ファイルは不要）
   ・英語   … audio/*.mp3 を再生。無ければ端末の読み上げにきりかえ
   ========================================================= */
(function (global) {
  'use strict';

  var ctx = null, master = null, unlocked = false;
  var sfxOn = true;

  function ac() {
    if (!ctx) {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.28;
      master.connect(ctx.destination);
    }
    return ctx;
  }

  function unlock() {
    if (unlocked) return;
    var c = ac();
    if (!c) return;
    if (c.state === 'suspended') c.resume();
    // 無音を1回鳴らして iOS/Fire の制限を解除
    var o = c.createOscillator(), g = c.createGain();
    g.gain.value = 0.0001; o.connect(g); g.connect(master);
    o.start(); o.stop(c.currentTime + 0.02);
    unlocked = true;
  }

  /* 1音鳴らす */
  function tone(freq, start, dur, type, vol, slideTo) {
    var c = ac();
    if (!c || !sfxOn) return;
    var t0 = c.currentTime + start;
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }

  /* ペンタトニック（どう組み合わせても にごらない音階） */
  var PENTA = [523.25, 587.33, 659.25, 783.99, 880.00];
  function note(i) {
    var oct = Math.floor(i / PENTA.length);
    return PENTA[((i % PENTA.length) + PENTA.length) % PENTA.length] * Math.pow(2, oct);
  }

  var SFX = {
    tap: function () { tone(660, 0, 0.07, 'triangle', 0.18); },

    /* せいかい：れんぞくするほど 音が上がっていきます */
    correct: function (combo) {
      var base = Math.min(combo || 0, 14);
      tone(note(base), 0, 0.11, 'triangle', 0.3);
      tone(note(base + 2), 0.075, 0.14, 'triangle', 0.28);
      tone(note(base + 4), 0.15, 0.22, 'sine', 0.24);
    },

    /* まちがい：きつい音は使いません。やさしい2音 */
    miss: function () {
      tone(392, 0, 0.13, 'sine', 0.2);
      tone(329.63, 0.1, 0.22, 'sine', 0.18);
    },

    coin: function (n) {
      var i = n || 0;
      tone(1046.5 + i * 40, 0, 0.06, 'square', 0.14);
      tone(1568 + i * 60, 0.05, 0.12, 'square', 0.11);
    },

    hatchTick: function (n) { tone(300 + n * 70, 0, 0.06, 'sine', 0.16); },

    hatch: function () {
      [0, 1, 2, 3, 4, 6].forEach(function (i, k) {
        tone(note(i + 3), k * 0.07, 0.28, 'triangle', 0.26);
      });
      tone(note(9), 0.5, 0.7, 'sine', 0.22);
    },

    fanfare: function () {
      [[0, 0], [2, .12], [4, .24], [7, .36], [9, .48]].forEach(function (p) {
        tone(note(p[0]), p[1], 0.35, 'triangle', 0.28);
      });
      tone(note(4), 0.62, 0.9, 'sine', 0.2);
      tone(note(7), 0.62, 0.9, 'sine', 0.16);
    },

    swipe: function () { tone(300, 0, 0.16, 'sine', 0.12, 900); },

    setOn: function (v) { sfxOn = !!v; }
  };

  /* =========================================================
     英語の音声
     ========================================================= */
  var alias = {}, cache = {}, mp3Works = null, current = null;

  function setAlias(a) { alias = a || {}; }

  function fileId(id) { return alias[id] || id; }

  function speakFallback(text) {
    if (!global.speechSynthesis) return false;
    try {
      global.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      u.rate = 0.85;
      global.speechSynthesis.speak(u);
      return true;
    } catch (e) { return false; }
  }

  /* id の mp3 を鳴らす。だめなら 読み上げ。 */
  function say(id, text) {
    unlock();
    if (current) { try { current.pause(); } catch (e) {} }
    if (mp3Works === false) { speakFallback(text); return; }

    var fid = fileId(id);
    var a = cache[fid];
    if (!a) {
      a = new Audio('audio/' + fid + '.mp3');
      a.preload = 'auto';
      cache[fid] = a;
    }
    current = a;
    a.currentTime = 0;
    var p = a.play();
    a.onerror = function () { mp3Works = false; speakFallback(text); };
    if (p && p.catch) {
      p.then(function () { mp3Works = true; })
       .catch(function () { speakFallback(text); });
    }
  }

  function prefetch(ids) {
    if (mp3Works === false) return;
    ids.forEach(function (id) {
      var fid = fileId(id);
      if (cache[fid]) return;
      var a = new Audio('audio/' + fid + '.mp3');
      a.preload = 'auto';
      cache[fid] = a;
    });
  }

  global.Snd = { SFX: SFX, say: say, prefetch: prefetch, setAlias: setAlias, unlock: unlock };
})(window);

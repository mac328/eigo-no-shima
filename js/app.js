/* =========================================================
   えいごの島 ぼうけんクエスト  ―  本体
   ========================================================= */
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  var D = {};                 // よみこんだ データ
  var byId = {};              // 単語 id → 単語
  var byCat = {};             // カテゴリ → 単語のはいれつ

  /* =========================================================
     よみこみ
     ========================================================= */
  var FILES = ['words', 'categories', 'sentences', 'grammars', 'conversations',
               'clozes', 'cloze_groups', 'orders', 'order_groups'];

  function boot() {
    var bar = $('#bootBar'), done = 0;
    var jobs = FILES.map(function (n) {
      return fetch('data/' + n + '.json').then(function (r) {
        if (!r.ok) throw new Error(n);
        return r.json();
      }).then(function (j) {
        D[n] = j;
        done++;
        bar.style.width = Math.round(done / (FILES.length + 1) * 100) + '%';
      });
    });

    Promise.all(jobs)
      .then(function () { return Store.load(); })
      .then(function () {
        bar.style.width = '100%';
        index();
        Snd.SFX.setOn(Store.state.sfx !== false);
        bindAll();
        setTimeout(function () { $('#boot').classList.remove('on'); showHome(); }, 250);
      })
      .catch(function (e) {
        $('#boot').innerHTML =
          '<div style="line-height:1.7">データを よみこめませんでした。<br>' +
          '<span style="font-size:1.1rem;opacity:.8">' +
          'ローカルで ひらいた ときは、かんたんな サーバー経由で ひらいてください。<br>' +
          '（例: python -m http.server）<br>' + (e && e.message ? '不足: ' + e.message + '.json' : '') +
          '</span></div>';
      });
  }

  function index() {
    D.words.forEach(function (w) {
      byId[w.id] = w;
      (byCat[w.cat] = byCat[w.cat] || []).push(w);
    });
    // いまの単語リストに ない学習記録は そうじします
    var srs = Store.state.srs, dropped = 0;
    for (var id in srs) {
      if (!byId[id]) { delete srs[id]; dropped++; }
    }
    if (dropped) Store.saveNow();
  }

  /* =========================================================
     こまごました どうぐ
     ========================================================= */
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pick(a, n) { return shuffle(a).slice(0, n); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  }); }

  function screen(id) {
    $$('.screen').forEach(function (s) { s.classList.remove('on'); });
    $('#' + id).classList.add('on');
  }

  /* =========================================================
     ホーム
     ========================================================= */
  var HELLO = [
    'こんにちは！ きょうも いっしょに いこう！',
    'ぼうけんの じゅんび、できてる？',
    'きょうの しま、あたらしい ことばが あるよ！',
    'すこしずつで だいじょうぶ。いこう！'
  ];

  function showHome() {
    var st = Store.state;
    $('#streakNum').textContent = st.streak;
    $('#shieldPill').hidden = !st.shield;
    $('#shieldNum').textContent = st.shield;
    $('#coinNum').textContent = st.coins;
    $('#monNum').textContent = st.monsters.length;
    $('#mokoWrap').innerHTML = Mon.moko('idle');
    drawPartner('#partnerHome', 'float');

    var msg;
    if (st.days === 0) msg = 'はじめまして！ ぼくは モコ。いっしょに ぼうけんしよう！';
    else if (st.lastPlay === Store.today()) msg = 'きょうの ぶんは おわったよ。よく がんばったね！';
    else if (st.streak >= 3) msg = st.streak + '日 れんぞく！ その ちょうし！';
    else msg = HELLO[Math.floor(Math.random() * HELLO.length)];
    $('#speech').textContent = msg;

    var goneToday = (st.lastPlay === Store.today());
    $('#goBtn').textContent = goneToday ? 'もういっかい あそぶ' : 'きょうの ぼうけん';
    $('#goBtn').classList.toggle('done', goneToday);

    if (st.examDate) {
      var left = Store.diffDays(Store.today(), st.examDate);
      $('#daysLeft').hidden = false;
      $('#daysNum').textContent = left >= 0 ? left : '—';
      $('#daysLeft').lastChild.textContent = left >= 0 ? 'えいけんまで' : 'おつかれさま！';
    } else {
      $('#daysLeft').hidden = true;
    }
    screen('home');
  }

  function drawPartner(sel, mood) {
    var el = $(sel);
    if (!el) return;
    var id = Store.state.partner, m = id ? Mon.byId(id) : null;
    el.innerHTML = m ? Mon.art(m, mood || 'float') : '';
  }

  /* =========================================================
     もんだいを つくる
     ========================================================= */

  // 絵だけで こたえられる カテゴリ（絵文字が まぎらわしくない もの）
  /* 絵を そえて 出す カテゴリ（日本語も いっしょに 見せるので まぎれません） */
  var PIC_SHOW = { animal: 1, food: 1, school: 1, family: 1, body: 1, color: 1,
                   number: 1, nature: 1, sport: 1, place: 1, thing: 1,
                   clothes: 1, vehicle: 1 };
  /* 絵「だけ」で こたえる カテゴリ。
     ひと・学用品・服・家のものは 絵文字が にすぎていて 見わけが つかないので 外します
     （おかあさん と おばあさん、本 と ノート など） */
  var PIC_LISTEN = { animal: 1, food: 1, color: 1, number: 1,
                     nature: 1, sport: 1, vehicle: 1 };
  function canPic(w) { return !!PIC_SHOW[w.cat]; }
  function canListenPic(w) { return !!PIC_LISTEN[w.cat]; }

  /* あたらしい単語を 出す じゅんばん
     1層: 数がすくなく 試験に かならず出る もの（さいゆうせん）
     2層: 動詞・形容詞など 文をつくる ほね
     3層: 語彙の はば を ひろげる 名詞
     毎日 40% / 35% / 25% の わりあいで まぜて 出します。
     どの層でも カテゴリを 順ぐりに まわすので、毎日 いろいろな 種類が 出ます。 */
  var TIERS = [
    ['greet', 'question', 'prep', 'number', 'color', 'calendar'],
    ['verb', 'adj', 'family', 'body', 'school'],
    ['food', 'animal', 'place', 'thing', 'nature', 'sport', 'clothes', 'vehicle']
  ];
  var MIX = [0, 1, 2, 0, 1, 0, 1, 2, 0, 1, 2, 0, 1, 0, 1, 2, 0, 1, 2, 0];

  function tierQueue(catList) {
    var st = Store.state;
    var lists = catList.map(function (c) {
      return (byCat[c] || []).filter(function (w) { return !st.srs[w.id]; });
    });
    var out = [], i = 0, any = true, k;
    while (any) {
      any = false;
      for (k = 0; k < lists.length; k++) {
        if (i < lists[k].length) { out.push(lists[k][i]); any = true; }
      }
      i++;
    }
    return out;
  }

  function introQueue() {
    var qs = TIERS.map(tierQueue);
    var idx = [0, 0, 0], out = [], p = 0, k, t;
    var total = qs[0].length + qs[1].length + qs[2].length;
    while (out.length < total) {
      t = MIX[p++ % MIX.length];
      if (idx[t] < qs[t].length) { out.push(qs[t][idx[t]++]); continue; }
      var got = false;
      for (k = 0; k < 3; k++) {
        if (idx[k] < qs[k].length) { out.push(qs[k][idx[k]++]); got = true; break; }
      }
      if (!got) break;
    }
    return out;
  }

  // その日に あたらしく だす 単語の数
  function newPerDay() {
    var st = Store.state;
    var learned = Object.keys(st.srs).length;
    var remain = D.words.length - learned;
    if (remain <= 0) return 0;
    var days = 30;
    if (st.examDate) {
      var d = Store.diffDays(Store.today(), st.examDate);
      if (d > 0) days = d;
    }
    var base = Math.ceil(remain / days);
    // よく あそんでいる 子は 多めに 出します
    var log = st.log.slice(-3), avg = 0;
    if (log.length) {
      log.forEach(function (r) { avg += r.q; });
      avg = avg / log.length;
      if (avg >= 60) base = Math.round(base * 1.8);
      else if (avg >= 35) base = Math.round(base * 1.35);
    }
    return Math.max(6, Math.min(20, base));
  }

  function sessionWords(total, weakOnly) {
    var st = Store.state, i;
    var due = Store.dueIds().filter(function (id) { return byId[id]; });
    var reviews = shuffle(due).map(function (id) { return byId[id]; });

    if (weakOnly) {
      var weak = Store.weakIds(60).map(function (o) { return byId[o.id]; }).filter(Boolean);
      var pool = weak.concat(reviews);
      var seen = {}, out = [];
      for (i = 0; i < pool.length && out.length < total; i++) {
        if (!seen[pool[i].id]) { seen[pool[i].id] = 1; out.push(pool[i]); }
      }
      return out;
    }

    var nNew = Math.min(newPerDay(), Math.ceil(total * 0.7));
    var fresh = introQueue().slice(0, nNew);
    var out2 = fresh.concat(reviews.slice(0, total - fresh.length));
    // それでも足りなければ すでに学習した単語から てきとうに
    if (out2.length < total) {
      var known = D.words.filter(function (w) { return st.srs[w.id]; });
      out2 = out2.concat(pick(known, total - out2.length));
    }
    var uniq = {}, res = [];
    out2.forEach(function (w) { if (w && !uniq[w.id]) { uniq[w.id] = 1; res.push(w); } });
    return res.slice(0, total);
  }

  // ダミーの せんたくし（おなじカテゴリを ゆうせん、表示がかぶらないように）
  function distractors(word, n, field) {
    var same = (byCat[word.cat] || []).filter(function (w) { return w.id !== word.id; });
    var pool = shuffle(same).concat(shuffle(D.words));
    var used = {}, out = [];
    used[word[field]] = 1;
    for (var i = 0; i < pool.length && out.length < n; i++) {
      var w = pool[i];
      if (w.id === word.id) continue;
      if (used[w[field]]) continue;
      used[w[field]] = 1;
      out.push(w);
    }
    return out;
  }

  function qPic2En(w) {
    var d = distractors(w, 3, 'en');
    return {
      kind: 'pic2en', wordId: w.id, cat: w.cat,
      label: 'えを 見て、英語を えらぼう',
      emoji: w.emoji, text: w.ja, textCls: 'small',
      choices: shuffle([w].concat(d)).map(function (x) {
        return { html: esc(x.en), cls: 'en', ok: x.id === w.id, say: [x.aid, x.en] };
      }),
      answer: w.en, answerJa: w.ja, sayId: w.aid, sayText: w.en
    };
  }

  function qJa2En(w) {
    var d = distractors(w, 3, 'en');
    return {
      kind: 'ja2en', wordId: w.id, cat: w.cat,
      label: '日本語に あう 英語は どれ？',
      text: w.ja,
      choices: shuffle([w].concat(d)).map(function (x) {
        return { html: esc(x.en), cls: 'en', ok: x.id === w.id, say: [x.aid, x.en] };
      }),
      answer: w.en, answerJa: w.ja, sayId: w.aid, sayText: w.en
    };
  }

  function qEn2Ja(w) {
    var d = distractors(w, 3, 'ja');
    return {
      kind: 'en2ja', wordId: w.id, cat: w.cat,
      label: '聞いて、いみを えらぼう',
      play: true, text: w.en, textCls: 'en',
      choices: shuffle([w].concat(d)).map(function (x) {
        return { html: esc(x.ja), ok: x.id === w.id };
      }),
      answer: w.en, answerJa: w.ja, sayId: w.aid, sayText: w.en, autoPlay: true
    };
  }

  function qListen2Pic(w) {
    var d = distractors(w, 3, 'emoji');
    return {
      kind: 'listen2pic', wordId: w.id, cat: w.cat,
      label: 'よく 聞いて、えを えらぼう',
      play: true,
      choices: shuffle([w].concat(d)).map(function (x) {
        return { html: '<span class="em">' + x.emoji + '</span>', ok: x.id === w.id };
      }),
      answer: w.en, answerJa: w.ja, sayId: w.aid, sayText: w.en, autoPlay: true
    };
  }

  function qConv(c) {
    var order = shuffle([0, 1, 2]);
    return {
      kind: 'conv', convId: c.id, cat: 'greet',
      label: 'しつもんを 聞いて、こたえを えらぼう',
      play: true, three: true,
      choices: order.map(function (i) {
        return { html: esc(c.choices[i]), cls: 'en', ok: i === 0, say: [c.caid[i], c.choices[i]] };
      }),
      answer: c.choices[0], answerJa: c.qJa, sayId: c.aid, sayText: c.q, autoPlay: true,
      qJa: c.qJa, qEn: c.q
    };
  }

  /* ---------- あなうめマシン（大問1） ---------- */
  function qCloze(z) {
    var parts = z.q.split('{}');
    return {
      kind: 'cloze', clozeId: z.id, cat: z.grp,
      label: 'あなに 入る ことばを えらぼう',
      clozeHtml: esc(parts[0]) + '<span class="blank">?</span>' + esc(parts[1] || ''),
      sub: z.ja,
      choices: shuffle(z.choices.map(function (c, i) {
        return { html: esc(c), cls: 'en', ok: i === 0 };
      })),
      answer: z.choices[0], answerJa: z.ja,
      full: z.full, sayId: z.aid, sayText: z.full.replace(/"/g, '')
    };
  }

  /* ---------- ブロックパズル（大問3・ならびかえ） ---------- */
  function qOrder(o) {
    return {
      kind: 'order', orderId: o.id, cat: o.grp,
      label: '下の ブロックを タップして、上の わくに ならべよう',
      tokens: o.tokens, tail: o.tail,
      sub: o.ja, answer: o.en, answerJa: o.ja,
      sayId: o.aid, sayText: o.en
    };
  }

  /* にがてな ぶんやを 見て、あなうめを えらびます */
  function pickClozes(n, weakOnly) {
    var st = Store.state, scored = [];
    D.clozes.forEach(function (z) {
      var c = st.srs[z.id];
      var score;
      if (weakOnly) {
        if (!c || !c.ng) return;                             // まちがえた ものだけ
        score = 100 + c.ng * 40;
      }
      else if (!c) score = 100;                              // まだ 出していない
      else if (c.due <= Store.today()) score = 200 - c.box * 20;  // 復習の 時期
      else score = -1;                                       // まだ 早い
      // にがてな ぶんやを ゆうせん
      var s2 = st.catStats[z.grp];
      if (s2 && s2.q >= 4) score += (1 - s2.ok / s2.q) * 120;
      if (score > 0) scored.push({ z: z, s: score + Math.random() * 30 });
    });
    scored.sort(function (a, b) { return b.s - a.s; });
    if (scored.length < n) {
      var rest = shuffle(D.clozes).slice(0, n - scored.length);
      return scored.map(function (x) { return x.z; }).concat(rest);
    }
    return scored.slice(0, n).map(function (x) { return x.z; });
  }

  function pickOrders(n, weakOnly) {
    var st = Store.state, scored = [];
    D.orders.forEach(function (o) {
      var c = st.srs[o.id], score;
      if (weakOnly) {
        if (!c || !c.ng) return;
        score = 100 + c.ng * 40;
      }
      else if (!c) score = 100;
      else if (c.due <= Store.today()) score = 200 - c.box * 20;
      else score = -1;
      // 語数が すくない ものから
      score -= o.tokens.length * 4;
      if (score > 0) scored.push({ o: o, s: score + Math.random() * 25 });
    });
    scored.sort(function (a, b) { return b.s - a.s; });
    if (scored.length < n) {
      return scored.map(function (x) { return x.o; })
        .concat(shuffle(D.orders).slice(0, n - scored.length));
    }
    return scored.slice(0, n).map(function (x) { return x.o; });
  }

  /* きょうの ぼうけん = 3ラウンド */
  function buildSession(weakOnly) {
    var words = sessionWords(weakOnly ? 10 : 12, weakOnly);
    if (!words.length) return null;
    var rounds = [];

    // 1. ことばバトル
    var a = words.slice(0, 6);
    var aPic = a.filter(canPic), aTxt = a.filter(function (w) { return !canPic(w); });
    rounds.push({
      name: weakOnly ? 'にがて ばんめん 1' : 'ことばバトル',
      qs: shuffle(aPic.slice(0, 3).map(qPic2En)
        .concat(aPic.slice(3).concat(aTxt).map(qJa2En)))
    });

    // 2. みみたんてい
    var picable = words.filter(canListenPic);
    if (picable.length < 4) {
      var extra = D.words.filter(function (w) {
        return canListenPic(w) && Store.state.srs[w.id] && picable.indexOf(w) < 0;
      });
      picable = picable.concat(pick(extra, 4 - picable.length));
    }
    var convs = pick(D.conversations, picable.length >= 4 ? 2 : 3).map(qConv);
    rounds.push({
      name: 'みみたんてい',
      qs: shuffle(picable.slice(0, 4).map(qListen2Pic)).concat(convs)
    });

    // 3. あなうめマシン（大問1の たいさく）
    rounds.push({
      name: 'あなうめマシン',
      qs: pickClozes(4, weakOnly).map(qCloze)
    });

    // 4. ブロックパズル（大問3の たいさく）
    rounds.push({
      name: 'ブロックパズル',
      qs: pickOrders(3, weakOnly).map(qOrder)
    });

    // 5. しあげ
    var c = words.slice(words.length > 6 ? 6 : 0);
    if (c.length < 4) c = c.concat(pick(words, 4 - c.length));
    rounds.push({
      name: weakOnly ? 'にがて ばんめん 2' : 'しあげの みなと',
      qs: c.slice(0, 4).map(qEn2Ja)
    });

    return rounds;
  }

  /* ちょうせんテスト（本番と おなじ 45問） */
  function buildExam() {
    var W = D.words.filter(function (w) { return Store.state.srs[w.id]; });
    if (W.length < 30) W = D.words.slice(0, 60);
    var rounds = [];

    // 筆記 大問1（15問）… 語彙 10 + あなうめ 5
    var v = pick(W, 10).map(function (w, i) { return i % 2 ? qJa2En(w) : qEn2Ja(w); });
    rounds.push({
      name: 'ひっき だい1もん',
      qs: shuffle(v.concat(pick(D.clozes, 5).map(qCloze)))
    });
    // 筆記 大問2（5問）… 会話の あなうめ に かえて 会話問題
    rounds.push({
      name: 'ひっき だい2もん',
      qs: pick(D.conversations, 5).map(qConv)
    });
    // 筆記 大問3（5問）… ならびかえ
    rounds.push({
      name: 'ひっき だい3もん',
      qs: pick(D.orders, 5).map(qOrder)
    });
    // リスニング（20問）
    var pl = W.filter(canListenPic);
    var l1 = pick(pl.length >= 10 ? pl : D.words.filter(canListenPic), 10).map(qListen2Pic);
    var l2 = pick(D.conversations, 10).map(qConv);
    rounds.push({ name: 'リスニング まえはん', qs: shuffle(l1) });
    rounds.push({ name: 'リスニング こうはん', qs: shuffle(l2) });
    return rounds;
  }

  /* =========================================================
     ゲーム すすこう
     ========================================================= */
  var G = null;

  function startGame(weakOnly, exam) {
    Snd.unlock();
    var rounds = exam ? buildExam() : buildSession(weakOnly);
    if (!rounds) { alert('もんだいが ありません。'); return; }
    G = {
      rounds: rounds, ri: 0, qi: 0,
      combo: 0, bestCombo: 0, right: 0, asked: 0, coins: 0,
      weakOnly: !!weakOnly, exam: !!exam, answered: false
    };
    var sd = Store.startDay();
    if (sd.saved) {
      setTimeout(function () {
        alert('きのうは おやすみだったけど、\nおまもりが 1つ つかわれて\n炎は きえませんでした！');
      }, 300);
    }
    screen('game');
    drawPartner('#partnerGame', 'float');
    startRound();
  }

  var ROUND_TIP = {
    'ブロックパズル': 'ことばを ならべて 文を つくろう！',
    'あなうめマシン': 'あなに 入る ことばを えらぼう！',
    'ことばバトル': 'えと 日本語から 英語を あてよう！',
    'みみたんてい': 'よく 聞いて こたえよう！',
    'しあげの みなと': 'さいごの しあげ！'
  };

  function startRound() {
    var r = G.rounds[G.ri];
    $('#roundName').textContent = r.name;
    var tip = ROUND_TIP[r.name];
    if (tip) {
      var t = $('#roundTip');
      t.innerHTML = '<b>' + esc(r.name) + '</b><span>' + esc(tip) + '</span>';
      t.classList.add('on');
      setTimeout(function () { t.classList.remove('on'); }, 1400);
    }
    $('#dots').innerHTML = r.qs.map(function () { return '<i></i>'; }).join('');
    G.qi = 0;
    // 音声の さきよみ
    Snd.prefetch(r.qs.map(function (q) { return q.sayId; }));
    showQ();
  }

  function showQ() {
    var q = G.rounds[G.ri].qs[G.qi];
    G.answered = false;
    G.cur = q;

    var dots = $$('#dots i');
    dots.forEach(function (d, i) { d.classList.toggle('now', i === G.qi); });

    $('#qLabel').textContent = q.label;
    var em = $('#qEmoji'), tx = $('#qText'), pb = $('#playBtn');
    var cz = $('#qCloze'), sub = $('#qSub'), slot = $('#slots'), box = $('#choices');

    // まず ぜんぶ 消してから、いる ものだけ 出します
    // （前の もんだいの 表示が のこらないように）
    em.hidden = true; em.textContent = '';
    tx.hidden = true; tx.textContent = ''; tx.className = '';
    cz.hidden = true; cz.innerHTML = '';
    sub.hidden = true; sub.textContent = '';
    pb.hidden = true; pb.classList.remove('ring');
    slot.hidden = true; slot.innerHTML = '';
    box.hidden = true; box.innerHTML = '';
    $('#qCard').classList.remove('slim');

    if (q.emoji) { em.hidden = false; em.textContent = q.emoji; }
    if (q.text) { tx.hidden = false; tx.textContent = q.text; tx.className = q.textCls || ''; }
    if (q.clozeHtml) { cz.hidden = false; cz.innerHTML = q.clozeHtml; }
    if (q.sub) { sub.hidden = false; sub.textContent = q.sub; }
    if (q.play) { pb.hidden = false; pb.classList.add('ring'); }

    if (q.kind === 'order') {
      $('#qCard').classList.add('slim');
      slot.hidden = false;
      buildOrderUI(q);
    } else {
      box.hidden = false;
      box.className = q.three ? 'c3' : 'c4';
      box.innerHTML = q.choices.map(function (c, i) {
        return '<button class="choice ' + (c.cls || '') + '" data-i="' + i + '">' + c.html + '</button>';
      }).join('');
    }

    $('#feedback').classList.remove('on');
    $('#comboTag').classList.toggle('on', G.combo >= 2);
    $('#comboTag').textContent = G.combo >= 2 ? G.combo + ' れんぞく!' : '';

    if (q.autoPlay) setTimeout(function () { Snd.say(q.sayId, q.sayText); }, 320);
  }

  /* ---------- ブロックパズルの そうさ ---------- */
  var OD = null;

  function buildOrderUI(q) {
    OD = { picked: [], rest: shuffle(q.tokens.map(function (t, i) { return { t: t, i: i }; })) };
    Store.state.orderSeen = (Store.state.orderSeen || 0) + 1;
    Store.save();
    renderOrder(q);
  }

  function renderOrder(q) {
    var slot = $('#slots');
    var need = q.tokens.length;
    var st = Store.state;
    var html = '';
    // はじめの 5回だけ 使いかたを 出します
    if ((st.orderSeen || 0) < 5 && !OD.picked.length) {
      html += '<div class="howto">下の ことばを タップすると、上の わくに 入るよ！<br>' +
        'ぜんぶ 入れたら「できた！」を おそう。</div>';
    }
    html += '<div class="slotline">';
    for (var i = 0; i < need; i++) {
      var p = OD.picked[i];
      html += p
        ? '<button class="blk put" data-pick="' + i + '">' + esc(p.t) + '</button>'
        : '<span class="blk hole"></span>';
    }
    html += '<span class="tail">' + esc(q.tail || '') + '</span></div>';
    html += '<div class="bank">' + OD.rest.map(function (b, i) {
      return '<button class="blk" data-bank="' + i + '">' + esc(b.t) + '</button>';
    }).join('') + '</div>';
    var left = need - OD.picked.length;
    html += '<div class="obtn">' +
      '<button class="btn ghost" id="orderUndo"' + (OD.picked.length ? '' : ' disabled') + '>1つ もどす</button>' +
      '<button class="btn mango" id="orderGo"' + (left ? ' disabled' : '') + '>' +
      (left ? 'あと ' + left + 'こ' : 'できた！') + '</button>' +
      '</div>';
    slot.innerHTML = html;
  }

  function orderTap(kind, idx) {
    var q = G.cur;
    if (!OD || G.answered) return;
    if (kind === 'bank') {
      if (OD.picked.length >= q.tokens.length) return;
      OD.picked.push(OD.rest.splice(idx, 1)[0]);
    } else if (kind === 'pick') {
      OD.rest.push(OD.picked.splice(idx, 1)[0]);
    } else if (kind === 'undo') {
      if (!OD.picked.length) return;
      OD.rest.push(OD.picked.pop());
    }
    Snd.SFX.tap();
    renderOrder(q);
  }

  function orderSubmit() {
    var q = G.cur;
    if (!OD || G.answered || OD.picked.length < q.tokens.length) return;
    var made = OD.picked.map(function (p) { return p.t; }).join(' ');
    var want = q.tokens.join(' ');
    finishAnswer(made === want);
  }

  function answer(i) {
    if (G.answered) return;
    var q = G.cur, c = q.choices[i];
    var btns = $$('.choice');
    btns.forEach(function (b, k) {
      b.disabled = true;
      if (q.choices[k].ok) b.classList.add(c.ok ? 'right' : 'shown');
      else b.classList.add('dim');
    });
    finishAnswer(c.ok);
  }

  function finishAnswer(ok) {
    var q = G.cur;
    if (G.answered) return;
    G.answered = true;
    G.asked++;

    var dot = $$('#dots i')[G.qi];
    dot.classList.remove('now');
    dot.classList.add(ok ? 'ok' : 'ng');

    var recId = q.wordId || q.clozeId || q.orderId;
    if (recId) Store.grade(recId, ok, q.cat);

    if (q.kind === 'order') {
      var slot = $('#slots');
      slot.querySelectorAll('.blk').forEach(function (b) { b.disabled = true; });
      if (!ok) {
        slot.querySelector('.slotline').insertAdjacentHTML('afterend',
          '<div class="rightline">' + esc(q.answer) + '</div>');
      }
      var gb = $('#orderGo'); if (gb) gb.disabled = true;
    }

    var c = { ok: ok };
    if (c.ok) {
      G.right++;
      G.combo++;
      G.bestCombo = Math.max(G.bestCombo, G.combo);
      G.coins += 3 + Math.min(7, Math.floor(G.combo / 3) * 2);
      Snd.SFX.correct(G.combo);
      drawPartner('#partnerGame', 'happy');
      setTimeout(function () { drawPartner('#partnerGame', 'float'); }, 700);
      feedback(true, q);
      setTimeout(next, (q.kind === 'order' || q.kind === 'cloze') ? 1700 : 1000);
    } else {
      G.combo = 0;
      Snd.SFX.miss();
      feedback(false, q);
    }
  }

  function feedback(ok, q) {
    var fb = $('#feedback');
    $('#fbMoko').innerHTML = Mon.moko(ok ? 'happy' : 'oops');
    var main, sub;
    if (q.kind === 'conv') {
      main = (ok ? 'せいかい！ ' : 'おしい！ こたえは ') + '<b>' + esc(q.answer) + '</b>';
      sub = '<span>' + esc(q.qEn) + '（' + esc(q.qJa) + '）</span>';
    } else if (q.kind === 'cloze') {
      main = (ok ? 'せいかい！ ' : 'おしい！ こたえは ') + '<b>' + esc(q.answer) + '</b>';
      sub = '<span>' + esc(q.full.replace(/"/g, '')) + '<br>' + esc(q.answerJa) + '</span>';
    } else if (q.kind === 'order') {
      main = ok ? 'せいかい！ <b>' + esc(q.answer) + '</b>'
                : 'おしい！ ただしくは <b>' + esc(q.answer) + '</b>';
      sub = '<span>' + esc(q.answerJa) + '</span>';
    } else {
      main = (ok ? 'せいかい！ ' : 'おしい！ こたえは ') + '<b>' + esc(q.answer) + '</b>';
      sub = '<span>' + esc(q.answerJa) + '</span>';
    }
    $('#fbText').innerHTML = main + sub;
    $('#fbNext').style.display = ok ? 'none' : '';
    fb.classList.add('on');
    if (!ok) setTimeout(function () { Snd.say(q.sayId, q.sayText); }, 420);
  }

  var advancing = false;
  function next() {
    if (advancing) return;
    advancing = true;
    setTimeout(function () { advancing = false; }, 250);
    $('#feedback').classList.remove('on');
    G.qi++;
    var r = G.rounds[G.ri];
    if (G.qi < r.qs.length) { setTimeout(showQ, 180); return; }
    G.ri++;
    if (G.ri < G.rounds.length) {
      Snd.SFX.swipe();
      setTimeout(startRound, 400);
      return;
    }
    finish();
  }

  function finish() {
    var st = Store.state;
    st.coins += G.coins;
    Store.pushLog(G.asked, G.right);
    Store.saveNow();

    $('#rTitle').textContent = G.right === G.asked ? 'パーフェクト！' : 'クリア！';
    $('#rRight').textContent = G.right + '/' + G.asked;
    $('#rCombo').textContent = G.bestCombo;
    $('#rCoin').textContent = G.coins;

    $('#newMon').classList.remove('on');
    $('#newMon').innerHTML = '';
    var area = $('#eggArea');
    if (Store.canEgg() && !G.weakOnly) {
      area.style.display = '';
      $('#egg').textContent = '🥚';
      $('#egg').className = '';
      $('#eggHint').textContent = 'たまごを 3かい タップ！';
      eggTaps = 0;
    } else {
      area.style.display = 'none';
    }
    screen('result');
    Snd.SFX.fanfare();
  }

  /* ---------- たまご ---------- */
  var eggTaps = 0;
  function tapEgg() {
    if (!Store.canEgg()) return;
    eggTaps++;
    Snd.SFX.hatchTick(eggTaps);
    var e = $('#egg');
    e.classList.add('shake');
    setTimeout(function () { e.classList.remove('shake'); }, 500);
    if (eggTaps < 3) {
      $('#eggHint').textContent = 'あと ' + (3 - eggTaps) + 'かい！';
      return;
    }
    var m = Mon.roll(Store.state.monsters);
    var isNew = Store.state.monsters.indexOf(m.id) < 0;
    if (isNew) Store.state.monsters.push(m.id);
    else Store.state.coins += 20;
    Store.useEgg();
    Store.saveNow();

    $('#eggArea').style.display = 'none';
    var nm = $('#newMon');
    hatchInto(nm, m, isNew);
    nm.classList.add('on');
    Snd.SFX.hatch();
    $('#monNum').textContent = Store.state.monsters.length;
  }

  /* =========================================================
     ずかん
     ========================================================= */
  var EGG_PRICE = 100;

  function hatchInto(el, m, isNew) {
    el.innerHTML = Mon.art(m, 'cheer') +
      '<div class="nm-name">' + esc(m.name) + '</div>' +
      '<div class="nm-tag">' + (isNew ? 'なかまに なった！' : 'ダブり → コイン +20') + '<br>' +
      Mon.TYPE[m.type].em + ' ' + Mon.TYPE[m.type].label + 'タイプ ・ ' +
      '★'.repeat(m.rare) + '</div>';
  }

  function buyEgg() {
    var st = Store.state;
    if (st.coins < EGG_PRICE) return;
    st.coins -= EGG_PRICE;
    // 買ったたまごは まだ持っていない子が かならず出ます（全部そろうまで）
    var m = Mon.roll(st.monsters, true);
    var isNew = st.monsters.indexOf(m.id) < 0;
    if (isNew) st.monsters.push(m.id); else st.coins += 20;
    Store.saveNow();
    Snd.SFX.hatch();
    var pop = $('#dexPop');
    pop.classList.add('on');
    hatchInto(pop, m, isNew);
    setTimeout(function () { pop.classList.remove('on'); showDex(); }, 2200);
  }

  function showDex() {
    var owned = Store.state.monsters;
    $('#dexCount').textContent = owned.length;
    $('#dexCoin').textContent = Store.state.coins;
    var buy = $('#buyEggBtn');
    buy.disabled = Store.state.coins < EGG_PRICE;
    buy.style.opacity = buy.disabled ? .45 : 1;
    $('#dexGrid').innerHTML = Mon.LIST.map(function (m) {
      if (owned.indexOf(m.id) >= 0) {
        var star = Store.state.partner === m.id ? ' ★' : '';
        return '<div class="mon" data-id="' + m.id + '">' + Mon.art(m, 'idle') +
          '<div class="nm">' + esc(m.name) + star + '</div></div>';
      }
      return '<div class="mon locked"><div class="q">?</div><div class="nm">???</div></div>';
    }).join('');
    $('#dexInfo').classList.remove('on');
    screen('dex');
  }

  function showMonInfo(id) {
    var m = Mon.byId(id);
    if (!m || Store.state.monsters.indexOf(id) < 0) return;
    var t = Mon.TYPE[m.type];
    $('#diArt').innerHTML = Mon.art(m, 'float');
    $('#diNo').textContent = 'No.' + ('0' + m.id).slice(-2);
    $('#diName').textContent = m.name;
    $('#diTags').innerHTML =
      '<span class="tag" style="background:' + t.color + '">' + t.em + ' ' + t.label + 'タイプ</span>' +
      '<span class="tag rare">' + '★'.repeat(m.rare) + ' ' + Mon.RARE_LABEL[m.rare] + '</span>';
    $('#diRows').innerHTML =
      '<div><b>すきな たべもの</b>　<span class="en">' + esc(m.food) + '</span>（' + esc(m.foodJa) + '）</div>' +
      '<div><b>すみか</b>　' + esc(m.home) + '</div>';
    $('#diNote').textContent = m.note;
    var pb = $('#partnerBtn');
    var isP = Store.state.partner === m.id;
    pb.textContent = isP ? 'あいぼう ちゅう ★' : 'あいぼうに する';
    pb.classList.toggle('is', isP);
    pb.dataset.id = m.id;
    $('#dexInfo').classList.add('on');
    var fw = null;
    for (var i = 0; i < D.words.length; i++) {
      if (D.words[i].en.toLowerCase() === m.food.toLowerCase()) { fw = D.words[i]; break; }
    }
    if (fw) Snd.say(fw.aid, fw.en);
  }

  /* =========================================================
     ほごしゃページ
     ========================================================= */
  function doneCount(list) {
    var st = Store.state, n = 0;
    list.forEach(function (x) { if (st.srs[x.id]) n++; });
    return n;
  }

  function showParent() {
    var st = Store.state;
    var learned = Object.keys(st.srs).length;
    var solid = 0;
    for (var id in st.srs) if (st.srs[id].box >= 3) solid++;
    var rate = st.totals.q ? Math.round(st.totals.ok / st.totals.q * 100) : 0;

    var all = D.categories.map(function (c) { return { key: c.key, label: c.label, tag: '語彙' }; })
      .concat(D.cloze_groups.map(function (c) { return { key: c.key, label: c.label, tag: 'あなうめ' }; }))
      .concat(D.order_groups.map(function (c) { return { key: c.key, label: c.label, tag: 'ならびかえ' }; }));
    var cats = all.map(function (c) {
      var s = st.catStats[c.key] || { q: 0, ok: 0 };
      return { label: c.label, tag: c.tag, q: s.q, pct: s.q ? Math.round(s.ok / s.q * 100) : null };
    }).filter(function (c) { return c.q > 0; })
      .sort(function (a, b) { return a.pct - b.pct; });

    var weak = Store.weakIds(20).map(function (o) {
      var w = byId[o.id];
      return w ? { en: w.en, ja: w.ja, ng: o.ng, pct: Math.round(o.rate * 100) } : null;
    }).filter(Boolean);

    var recent = st.log.slice(-14).reverse();

    var h = '';
    h += '<div id="pStats">' +
      '<div class="s"><b>' + st.days + '</b><span>学習日数</span></div>' +
      '<div class="s"><b>' + st.streak + '</b><span>連続日数（最高 ' + st.bestStreak + '）</span></div>' +
      '<div class="s"><b>' + st.totals.q + '</b><span>のべ問題数</span></div>' +
      '<div class="s"><b>' + rate + '%</b><span>通算正答率</span></div>' +
      '<div class="s"><b>' + learned + '</b><span>出題済み単語 / ' + D.words.length + '</span></div>' +
      '<div class="s"><b>' + solid + '</b><span>定着した単語（箱3以上）</span></div>' +
      '<div class="s"><b>' + doneCount(D.clozes) + '</b><span>あなうめ / ' + D.clozes.length + '</span></div>' +
      '<div class="s"><b>' + doneCount(D.orders) + '</b><span>ならびかえ / ' + D.orders.length + '</span></div>' +
      '</div>';

    h += '<p style="font-size:1.05rem;color:#6C8A94">連続日数のおまもり（1日休んでも炎が消えない）: <b>' +
      st.shield + '</b> 個所持 ／ これまでに ' + st.shieldUsed + ' 回使用。7日続くごとに1個もらえます（最大2個）。</p>';

    h += '<h3>試験日</h3><p><input type="date" id="examInput" value="' + (st.examDate || '') + '"> ';
    if (st.examDate) {
      var left = Store.diffDays(Store.today(), st.examDate);
      h += '<span style="margin-left:.6rem">あと <b>' + left + '</b> 日 ／ 1日あたりの新出単語 <b>' + newPerDay() + '</b> 語</span>';
    }
    h += '</p>';

    h += '<h3>分野別の正答率（低い順）</h3>';
    if (!cats.length) h += '<p style="color:#6C8A94">まだデータがありません。</p>';
    else {
      h += '<table><tr><th style="width:6rem">種類</th><th style="width:14rem">分野</th><th style="width:10rem"></th><th>正答率</th><th>出題数</th></tr>';
      cats.forEach(function (c) {
        h += '<tr><td style="color:#6C8A94;font-size:.95rem">' + c.tag + '</td>' +
          '<td>' + esc(c.label) + '</td>' +
          '<td><div class="bar"><i style="width:' + c.pct + '%"></i></div></td>' +
          '<td>' + c.pct + '%</td><td>' + c.q + '</td></tr>';
      });
      h += '</table>';
    }

    var weakS = [];
    D.clozes.concat(D.orders).forEach(function (x) {
      var c = st.srs[x.id];
      if (c && c.ng > 0) {
        weakS.push({
          en: x.full ? x.full.replace(/"/g, '') : x.en,
          ja: x.ja, ng: c.ng, pct: Math.round(c.ok / Math.max(1, c.seen) * 100)
        });
      }
    });
    weakS.sort(function (a, b) { return b.ng - a.ng || a.pct - b.pct; });

    h += '<h3>間違いが多い単語 上位20</h3>';
    if (!weak.length) h += '<p style="color:#6C8A94">まだありません。</p>';
    else {
      h += '<table><tr><th>英語</th><th>意味</th><th>×回数</th><th>正答率</th></tr>';
      weak.forEach(function (w) {
        h += '<tr><td><b>' + esc(w.en) + '</b></td><td>' + esc(w.ja) + '</td><td>' + w.ng + '</td><td>' + w.pct + '%</td></tr>';
      });
      h += '</table>';
    }

    h += '<h3>間違いが多い文 上位15（あなうめ・ならびかえ）</h3>';
    if (!weakS.length) h += '<p style="color:#6C8A94">まだありません。</p>';
    else {
      h += '<table><tr><th style="width:24rem">英文</th><th>意味</th><th>×回数</th><th>正答率</th></tr>';
      weakS.slice(0, 15).forEach(function (x) {
        h += '<tr><td><b>' + esc(x.en) + '</b></td><td style="font-size:1rem">' + esc(x.ja) +
          '</td><td>' + x.ng + '</td><td>' + x.pct + '%</td></tr>';
      });
      h += '</table>';
    }

    h += '<h3>直近の記録</h3>';
    if (!recent.length) h += '<p style="color:#6C8A94">まだありません。</p>';
    else {
      h += '<table><tr><th>日付</th><th>問題数</th><th>正解</th><th>正答率</th></tr>';
      recent.forEach(function (r) {
        h += '<tr><td>' + r.d + '</td><td>' + r.q + '</td><td>' + r.ok + '</td><td>' +
          Math.round(r.ok / Math.max(1, r.q) * 100) + '%</td></tr>';
      });
      h += '</table>';
    }

    h += '<h3>設定・データ</h3>' +
      '<p style="display:flex;gap:.6rem;flex-wrap:wrap;align-items:center">' +
      '<button class="btn" id="expBtn" style="font-size:1.1rem;min-height:2.8rem">成績を書き出す</button>' +
      '<button class="btn" id="impBtn" style="font-size:1.1rem;min-height:2.8rem">成績を読み込む</button>' +
      '<label style="display:inline-flex;gap:.4rem;align-items:center;font-size:1.1rem">' +
      '<input type="checkbox" id="sfxChk" ' + (st.sfx !== false ? 'checked' : '') + '> 効果音を鳴らす</label>' +
      '<button class="btn" id="resetBtn" style="font-size:1.1rem;min-height:2.8rem;background:#B0453A">最初からやり直す</button>' +
      '<input type="file" id="impFile" accept="application/json" hidden>' +
      '</p>' +
      '<p style="font-size:.98rem;color:#6C8A94;line-height:1.7">' +
      '成績はこの端末の中だけに保存されます。ブラウザの閲覧データを消すと失われるので、' +
      'ときどき「成績を書き出す」でバックアップを取っておくと安心です。</p>';

    $('#pBody').innerHTML = h;

    $('#examInput').addEventListener('change', function () {
      st.examDate = this.value || null;
      Store.saveNow();
      showParent();
    });
    $('#expBtn').addEventListener('click', function () { Store.exportJson(); });
    $('#impBtn').addEventListener('click', function () { $('#impFile').click(); });
    $('#impFile').addEventListener('change', function () {
      var f = this.files[0];
      if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        try { Store.importJson(r.result); alert('読み込みました。'); showParent(); }
        catch (e) { alert('読み込めませんでした: ' + e.message); }
      };
      r.readAsText(f);
    });
    $('#sfxChk').addEventListener('change', function () {
      st.sfx = this.checked; Snd.SFX.setOn(this.checked); Store.saveNow();
    });
    $('#resetBtn').addEventListener('click', function () {
      if (confirm('すべての成績とモンスターが消えます。よろしいですか？')) {
        Store.reset(); alert('やり直しました。'); showHome();
      }
    });

    screen('parent');
  }

  /* =========================================================
     そうさの わりあて
     ========================================================= */
  function bindAll() {
    document.addEventListener('pointerdown', function () { Snd.unlock(); }, { once: true });

    $('#goBtn').addEventListener('click', function () { Snd.SFX.tap(); startGame(false); });
    $('#reviseBtn').addEventListener('click', function () {
      Snd.SFX.tap();
      if (!Store.weakIds(1).length && !Store.dueIds().length) {
        $('#speech').textContent = 'にがては まだ ないよ。まずは ぼうけんに いこう！';
        return;
      }
      startGame(true);
    });
    $('#examBtn').addEventListener('click', function () {
      Snd.SFX.tap();
      if (confirm('ほんばんと おなじ 45もんに ちょうせんします。\nとちゅうで やめられます。はじめますか？')) {
        startGame(false, true);
      }
    });
    $('#dexBtn').addEventListener('click', function () { Snd.SFX.tap(); showDex(); });
    $('#buyEggBtn').addEventListener('click', function () { Snd.SFX.tap(); buyEgg(); });
    $('#dexGrid').addEventListener('click', function (e) {
      var el = e.target.closest('.mon');
      if (el && el.dataset.id) { Snd.SFX.tap(); showMonInfo(+el.dataset.id); }
    });
    $('#diClose').addEventListener('click', function () {
      Snd.SFX.tap(); $('#dexInfo').classList.remove('on');
    });
    $('#partnerBtn').addEventListener('click', function () {
      var id = +this.dataset.id;
      Store.state.partner = (Store.state.partner === id) ? null : id;
      Store.saveNow();
      Snd.SFX.coin(3);
      showMonInfo(id);
      showDex();
      $('#dexInfo').classList.add('on');
    });
    $$('.backHome').forEach(function (b) {
      b.addEventListener('click', function () { Snd.SFX.tap(); showHome(); });
    });
    $('#homeBtn').addEventListener('click', function () { Snd.SFX.tap(); showHome(); });
    $('#quitBtn').addEventListener('click', function () {
      if (confirm('やめて ホームに もどりますか？')) showHome();
    });

    $('#choices').addEventListener('click', function (e) {
      var b = e.target.closest('.choice');
      if (b) answer(+b.dataset.i);
    });
    $('#slots').addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.id === 'orderGo') { orderSubmit(); return; }
      if (b.id === 'orderUndo') { orderTap('undo'); return; }
      if (b.dataset.bank !== undefined) orderTap('bank', +b.dataset.bank);
      else if (b.dataset.pick !== undefined) orderTap('pick', +b.dataset.pick);
    });
    $('#playBtn').addEventListener('click', function () {
      if (G && G.cur) Snd.say(G.cur.sayId, G.cur.sayText);
    });
    $('#fbNext').addEventListener('click', next);
    $('#fbText').addEventListener('click', function () {
      if (G && G.cur) Snd.say(G.cur.sayId, G.cur.sayText);
    });
    $('#egg').addEventListener('click', tapEgg);

    // モコを さわると しゃべる
    $('#mokoWrap').addEventListener('click', function () {
      Snd.SFX.tap();
      $('#mokoWrap').innerHTML = Mon.moko('happy');
      setTimeout(function () { $('#mokoWrap').innerHTML = Mon.moko('idle'); }, 700);
    });

    // タイトルを 1.2秒 ながおしで 保護者ページ
    var timer = null;
    var t = $('#title');
    ['pointerdown'].forEach(function (ev) {
      t.addEventListener(ev, function () {
        timer = setTimeout(function () { Snd.SFX.swipe(); showParent(); }, 1200);
      });
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
      t.addEventListener(ev, function () { clearTimeout(timer); });
    });

    // キーボードでも あそべるように（1〜4）
    document.addEventListener('keydown', function (e) {
      if (!$('#game').classList.contains('on')) return;
      var n = parseInt(e.key, 10);
      if (n >= 1 && n <= 4) {
        var b = $$('.choice')[n - 1];
        if (b) b.click();
      }
      if (e.key === ' ') { e.preventDefault(); $('#playBtn').click(); }
    });
  }

  /* スタート */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  // サービスワーカー（オフラインで つかえるように）
  if (navigator.serviceWorker && navigator.serviceWorker.register) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();

/* =========================================================
   モンスター
   ・24体は mon/*.png（南の島の なかまたち）
   ・モコだけ SVG（ひょうじょうを 変えるため）
   ・動きは すべて CSS
   ========================================================= */
(function (global) {
  'use strict';

  var TYPE = {
    fire:  { label: 'ほのお', color: '#FF7A3D', em: '🔥' },
    water: { label: 'みず',   color: '#3FA9E0', em: '💧' },
    grass: { label: 'くさ',   color: '#5FBE55', em: '🌿' },
    earth: { label: 'つち',   color: '#B08A55', em: '🪨' },
    wind:  { label: 'かぜ',   color: '#57C9C0', em: '🍃' },
    dark:  { label: 'やみ',   color: '#9B6BE0', em: '🌙' },
    ice:   { label: 'こおり', color: '#7FD3F5', em: '❄️' },
    light: { label: 'ひかり', color: '#FFC03D', em: '✨' }
  };

  var RARE_LABEL = { 1: 'ふつう', 2: 'ちょっと めずらしい', 3: 'めずらしい', 4: 'とても めずらしい！' };

  /* id は 画像の番号と そろえてあります */
  var LIST = [
    { id: 1, name: 'リーフィ', type: 'grass', rare: 1,
      food: 'leaf', foodJa: 'は', home: 'ジャングルの 入り口',
      note: 'あたまの 葉っぱは 1日に 3まいずつ 生えかわる。ふるい葉は お守りとして 島の 子どもに くばられる。' },
    { id: 2, name: 'マグマロ', type: 'fire', rare: 2,
      food: 'fire', foodJa: 'ひ', home: '火山の ふもと',
      note: 'せなかの とげは おこると まっ赤に 光る。でも おなかが すいた ときも 光るので、島では よく まちがえられる。' },
    { id: 3, name: 'シェルル', type: 'water', rare: 1,
      food: 'shell', foodJa: 'かい', home: 'さんごの うみ',
      note: 'せなかに くっついた 貝と ヒトデは ぜんぶ 友だち。名前も 24こ ぜんぶ おぼえている。' },
    { id: 4, name: 'トゥカポ', type: 'wind', rare: 2,
      food: 'bug', foodJa: 'むし', home: '高い 木の てっぺん',
      note: '大きな くちばしは 見た目より かるくて、中は ほとんど から。おかげで 1日 300キロも とべる。' },
    { id: 5, name: 'ヤシノミ', type: 'earth', rare: 1,
      food: 'rain', foodJa: 'あめ', home: 'すなはまの ヤシの林',
      note: 'かたい からの 中は ジュースで いっぱい。のどが かわいた 旅人に 自分から わけてあげる やさしい子。' },
    { id: 6, name: 'スミルカ', type: 'dark', rare: 2,
      food: 'star', foodJa: 'ほし', home: '海の そこの ほらあな',
      note: 'からだの もようは その日の きぶんで 形が 変わる。ハートの 形に なったら すごく きげんが いい しるし。' },
    { id: 7, name: 'サメガシラ', type: 'water', rare: 3,
      food: 'fish', foodJa: 'さかな', home: 'そとうみの 岩場',
      note: '島いちばんの やりの 名手。でも じつは 生きものを ねらわず、おちた ヤシの実を つきさして あそぶだけ。' },
    { id: 8, name: 'ハナビィ', type: 'grass', rare: 1,
      food: 'honey', foodJa: 'はちみつ', home: '丘の 花ばたけ',
      note: '朝の 6時に かならず 花びらを ひらく。雨の 日でも ひらくので、ときどき ずぶぬれに なっている。' },
    { id: 9, name: 'イワガメ', type: 'earth', rare: 3,
      food: 'grass', foodJa: 'くさ', home: '山の しゃめん',
      note: 'せなかに 生えた ヤシの木は 200年 もの。この子の こうらは 島で いちばん ふるい「生きた 地図」と よばれている。' },
    { id: 10, name: 'ホムラ', type: 'fire', rare: 3,
      food: 'wind', foodJa: 'かぜ', home: '火山の 火口',
      note: '目を とじて すわっている あいだ、島じゅうの たき火が きえない。おこすと 3日 すねる。' },
    { id: 11, name: 'カメレオ', type: 'grass', rare: 2,
      food: 'ant', foodJa: 'アリ', home: '木の みきの うら',
      note: 'まわりの 色に 化けられるが、うれしい ときだけ ぜったいに 金色に なってしまう。かくれんぼは よわい。' },
    { id: 12, name: 'モフユキ', type: 'ice', rare: 4,
      food: 'snow', foodJa: 'ゆき', home: '島で いちばん 高い 山の 上',
      note: '南の島に たった 1ぴきだけの 雪の なかま。この子が くしゃみを すると、島に 1年ぶんの 雨が ふる。' },
    { id: 13, name: 'ウシオ', type: 'earth', rare: 2,
      food: 'cloud', foodJa: 'くも', home: '風の とおる 高原',
      note: 'からだの もようは 生まれた ときの 空の 形。おなじ もようの 子は 2ひきと いない。' },
    { id: 14, name: 'コケガメ', type: 'grass', rare: 1,
      food: 'mushroom', foodJa: 'きのこ', home: 'しめった 森の 中',
      note: 'こうらの コケは どんな けがも なおす 薬になる。ただし 本人が くすぐったがるので めったに とれない。' },
    { id: 15, name: 'ヨルバネ', type: 'dark', rare: 3,
      food: 'butterfly', foodJa: 'チョウ', home: 'ほらあなの 天じょう',
      note: 'まっくらでも 音だけで 30メートル先の 虫を 見つける。でも 首の 花かざりは 目で えらぶ。' },
    { id: 16, name: 'ティキチ', type: 'light', rare: 3,
      food: 'sun', foodJa: 'たいよう', home: '島の まん中の 石だたみ',
      note: 'おめんは 生まれた ときから ついていて はずれない。じつは おめんの 下も おなじ 顔らしい。' },
    { id: 17, name: 'フグリン', type: 'water', rare: 1,
      food: 'salt', foodJa: 'しお', home: 'あさせの 海そうの かげ',
      note: 'おどろくと 3ばいに ふくらむ。そのまま しばらく 元に もどれず、プカプカ 流されていく。' },
    { id: 18, name: 'ヒノカミ', type: 'fire', rare: 4,
      food: 'tree', foodJa: 'き', home: 'ふるい まつりの 広場',
      note: '手に した たいまつは 1000年 きえていない。島の 人は この火から 台所の 火を もらう ならわしがある。' },
    { id: 19, name: 'フラミィ', type: 'wind', rare: 1,
      food: 'flower', foodJa: 'はな', home: '夕やけの みずうみ',
      note: '1本足で 8時間 立ったまま ねむれる。しかも ねている あいだも 首を うごかして 星を 見ている。' },
    { id: 20, name: 'ヤドカーニ', type: 'water', rare: 1,
      food: 'sand', foodJa: 'すな', home: 'なみうちぎわ',
      note: 'せおった 貝は これまで 12回 ひっこした もの。気に入った 貝が 見つかると 3日 かけて そうじする。' },
    { id: 21, name: 'ヒョウマル', type: 'wind', rare: 2,
      food: 'meat', foodJa: 'にく', home: '草原の 見はり岩',
      note: '島で いちばん 足が はやい。ただし 走るのが たのしすぎて、よく 目てき地を とおりすぎる。' },
    { id: 22, name: 'エイシオ', type: 'water', rare: 3,
      food: 'water', foodJa: 'みず', home: 'ふかい うみの 青い みぞ',
      note: 'せなかの もようは 海の 地図。この子の 後ろを ついていくと、ぜったいに まいごに ならない。' },
    { id: 23, name: 'イノシン', type: 'earth', rare: 2,
      food: 'nut', foodJa: '木のみ', home: '森の おくの ぬかるみ',
      note: 'はなで 地面を ほって、地下 1メートルの いもを 見つける。においだけで じゅくし ぐあいまで わかる。' },
    { id: 24, name: 'モリオウ', type: 'grass', rare: 4,
      food: 'moon', foodJa: 'つき', home: '島の いちばん おく',
      note: '島の すべての 木の おうさま。1年に 1回だけ 歩き、そのときに 島じゅうに たねを まいて まわる。' }
  ];

  function byId(id) {
    for (var i = 0; i < LIST.length; i++) if (LIST[i].id === id) return LIST[i];
    return null;
  }

  function file(m) { return 'mon/m' + ('0' + m.id).slice(-2) + '.png'; }

  /* 1体の 絵（動きは CSS クラスで） */
  function art(m, mood, cls) {
    var sp = m.rare >= 3
      ? '<span class="sp sp1"></span><span class="sp sp2"></span><span class="sp sp3"></span>' : '';
    return '<div class="art mn-' + (mood || 'idle') + ' ' + (cls || '') + '">' + sp +
      '<div class="art-in"><img src="' + file(m) + '" alt="' + m.name + '" draggable="false"></div></div>';
  }

  /* =========================================================
     モコ（あんない役）
     ========================================================= */
  function hx(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function th(a) { return '#' + a.map(function (v) { return ('0' + Math.max(0, Math.min(255, Math.round(v))).toString(16)).slice(-2); }).join(''); }
  function sh(c, k) { var r = hx(c); return th(k >= 0 ? r.map(function (v) { return v + (255 - v) * k; }) : r.map(function (v) { return v * (1 + k); })); }

  var BODY = '#3FD3C8', INK = '#0B3A44';
  var LI = sh(BODY, .34), DK = sh(BODY, -.28), OL = sh(BODY, -.60);

  function mokoFace(mood) {
    var lx = 46, rx = 74, y = 72, w = 9.5, h = 12, g = '';
    if (mood === 'happy' || mood === 'cheer') {
      g += '<path d="M' + (lx - 8) + ' ' + (y + 3) + ' q8 -12 16 0" stroke="' + INK + '" stroke-width="4" fill="none" stroke-linecap="round"/>';
      g += '<path d="M' + (rx - 8) + ' ' + (y + 3) + ' q8 -12 16 0" stroke="' + INK + '" stroke-width="4" fill="none" stroke-linecap="round"/>';
      g += '<path d="M50 88 q10 13 20 0 q-10 5 -20 0Z" fill="' + INK + '"/>';
      g += '<g fill="#FF8FA3" opacity=".55"><ellipse cx="31" cy="84" rx="7" ry="4.4"/><ellipse cx="89" cy="84" rx="7" ry="4.4"/></g>';
    } else if (mood === 'oops') {
      g += '<g fill="#fff"><ellipse cx="' + lx + '" cy="' + y + '" rx="11" ry="13"/><ellipse cx="' + rx + '" cy="' + y + '" rx="11" ry="13"/></g>';
      g += '<g fill="' + INK + '"><ellipse cx="' + lx + '" cy="' + (y + 2) + '" rx="6" ry="7"/><ellipse cx="' + rx + '" cy="' + (y + 2) + '" rx="6" ry="7"/></g>';
      g += '<path d="M36 60 L44 64 M84 60 L76 64" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>';
      g += '<path d="M52 90 q8 -7 16 0" stroke="' + INK + '" stroke-width="3.4" fill="none" stroke-linecap="round"/>';
    } else {
      g += '<g class="eyes">';
      [lx, rx].forEach(function (x) {
        g += '<ellipse cx="' + x + '" cy="' + y + '" rx="' + (w + 1.6) + '" ry="' + (h + 1.6) + '" fill="#fff"/>';
        g += '<ellipse cx="' + x + '" cy="' + y + '" rx="' + w + '" ry="' + h + '" fill="' + INK + '"/>';
        g += '<circle cx="' + (x - 3) + '" cy="' + (y - 4.5) + '" r="3.6" fill="#fff"/>';
        g += '<circle cx="' + (x + 3.4) + '" cy="' + (y + 4) + '" r="1.8" fill="#fff" opacity=".85"/>';
      });
      g += '</g>';
      g += '<path d="M52 89 q8 8 16 0" stroke="' + INK + '" stroke-width="3.4" fill="none" stroke-linecap="round"/>';
    }
    return g;
  }

  function moko(mood, cls) {
    var m = mood || 'idle';
    return '<svg viewBox="0 0 120 124" class="art mn-' + m + ' ' + (cls || '') + '">' +
      '<defs><radialGradient id="mkb" cx="38%" cy="24%" r="84%">' +
      '<stop offset="0" stop-color="' + sh(BODY, .45) + '"/><stop offset="55%" stop-color="' + BODY + '"/>' +
      '<stop offset="100%" stop-color="' + sh(BODY, -.20) + '"/></radialGradient>' +
      '<linearGradient id="mkl" x1="0" y1="1" x2="0" y2="0">' +
      '<stop offset="0" stop-color="#FFD24D"/><stop offset="100%" stop-color="#FFF0A8"/></linearGradient></defs>' +
      '<g class="art-in">' +
      '<ellipse cx="60" cy="114" rx="28" ry="5.5" fill="#000" opacity=".18"/>' +
      '<path d="M60 32 L60 14" stroke="' + OL + '" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M60 18 C48 18 42 10 44 2 C54 2 60 10 60 18Z" fill="' + LI + '" stroke="' + OL + '" stroke-width="2"/>' +
      '<path d="M60 20 C72 20 79 13 78 5 C68 5 60 12 60 20Z" fill="' + DK + '" stroke="' + OL + '" stroke-width="2"/>' +
      '<path d="M60 110 C36 110 23 94 23 74 C23 51 39 32 60 32 C81 32 97 51 97 74 C97 94 84 110 60 110Z" ' +
      'fill="url(#mkb)" stroke="' + OL + '" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<ellipse cx="44" cy="109" rx="12.5" ry="7" fill="' + DK + '" stroke="' + OL + '" stroke-width="2.2"/>' +
      '<ellipse cx="76" cy="109" rx="12.5" ry="7" fill="' + DK + '" stroke="' + OL + '" stroke-width="2.2"/>' +
      '<path d="M60 104 C48 104 41 95 41 85 C41 76 49 71 60 71 C71 71 79 76 79 85 C79 95 72 104 60 104Z" fill="' + sh(BODY, .62) + '" opacity=".95"/>' +
      '<ellipse cx="28" cy="93" rx="6.2" ry="9" transform="rotate(-28 28 93)" fill="' + BODY + '" stroke="' + OL + '" stroke-width="2"/>' +
      '<ellipse cx="92" cy="93" rx="6.2" ry="9" transform="rotate(28 92 93)" fill="' + BODY + '" stroke="' + OL + '" stroke-width="2"/>' +
      '<g><path d="M38 66 Q60 78 82 66" stroke="url(#mkl)" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/>' +
      '<circle cx="45" cy="70" r="3.4" fill="#FF8FA3"/><circle cx="60" cy="74" r="3.6" fill="#FFF0A8"/>' +
      '<circle cx="75" cy="70" r="3.4" fill="#FF8FA3"/></g>' +
      mokoFace(m) +
      '<ellipse cx="45" cy="48" rx="12" ry="7" transform="rotate(-24 45 48)" fill="#fff" opacity=".26"/>' +
      '</g></svg>';
  }

  /* たまごから 出る子を えらぶ */
  function roll(owned, newOnly) {
    var weight = { 1: 44, 2: 32, 3: 18, 4: 6 }, pool = [], i, k, w, has;
    for (i = 0; i < LIST.length; i++) {
      has = owned.indexOf(LIST[i].id) >= 0;
      if (newOnly && has) continue;              // 買ったたまごは ダブらせない
      w = weight[LIST[i].rare];
      if (has) w = Math.max(1, Math.round(w * 0.15));
      for (k = 0; k < w; k++) pool.push(LIST[i]);
    }
    if (!pool.length) return roll(owned, false); // ぜんぶ そろっていたら ふつうに
    return pool[Math.floor(Math.random() * pool.length)];
  }

  global.Mon = {
    LIST: LIST, TYPE: TYPE, RARE_LABEL: RARE_LABEL,
    byId: byId, file: file, art: art, moko: moko, roll: roll
  };
})(window);

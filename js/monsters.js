/* =========================================================
   モンスターの絵
   すべて SVG をその場で作ります。画像ファイルは 1 つも使いません。
   ========================================================= */
(function (global) {
  'use strict';

  /* ---- からだの形 ---- */
  var BODY = {
    round: 'M50 92c-21 0-34-14-34-32S31 24 50 24s34 18 34 36-13 32-34 32z',
    tall:  'M50 95c-15 0-24-11-24-26 0-27 8-45 24-45s24 18 24 45c0 15-9 26-24 26z',
    wide:  'M50 90c-25 0-40-10-40-25S25 34 50 34s40 16 40 31-15 25-40 25z',
    drop:  'M50 93c-19 0-32-13-32-29 0-19 16-30 32-52 16 22 32 33 32 52 0 16-13 29-32 29z',
    star:  'M50 92c-20 0-33-13-33-30 0-9 3-14 0-22 8 3 12 0 15-6 4-7 10-11 18-11s14 4 18 11c3 6 7 9 15 6-3 8 0 13 0 22 0 17-13 30-33 30z'
  };

  /* ---- 耳・つの ---- */
  function ears(kind, c) {
    if (kind === 'round')  return '<circle cx="24" cy="30" r="9" fill="' + c + '"/><circle cx="76" cy="30" r="9" fill="' + c + '"/>';
    if (kind === 'pointy') return '<path d="M26 34 L20 8 L42 24Z" fill="' + c + '"/><path d="M74 34 L80 8 L58 24Z" fill="' + c + '"/>';
    if (kind === 'antenna')return '<path d="M50 26 L50 8" stroke="' + c + '" stroke-width="4" stroke-linecap="round"/><circle cx="50" cy="6" r="6" fill="' + c + '"/>';
    if (kind === 'long')   return '<path d="M32 30 C24 4 34 2 38 22" stroke="' + c + '" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M68 30 C76 4 66 2 62 22" stroke="' + c + '" stroke-width="7" fill="none" stroke-linecap="round"/>';
    if (kind === 'fin')    return '<path d="M50 24 C42 6 58 6 50 24Z" fill="' + c + '"/><path d="M50 8 L44 24 L56 24Z" fill="' + c + '"/>';
    return '';
  }

  /* ---- もよう ---- */
  function pattern(kind, c) {
    if (kind === 'spots')  return '<g fill="' + c + '" opacity=".55"><circle cx="33" cy="55" r="6"/><circle cx="68" cy="48" r="4.5"/><circle cx="60" cy="70" r="5"/></g>';
    if (kind === 'stripe') return '<g stroke="' + c + '" stroke-width="5" opacity=".5" stroke-linecap="round"><path d="M30 46 L38 42"/><path d="M28 58 L38 55"/><path d="M30 70 L39 68"/></g>';
    if (kind === 'belly')  return '<ellipse cx="50" cy="76" rx="17" ry="12" fill="' + c + '" opacity=".6"/>';
    if (kind === 'swirl')  return '<path d="M50 62 m-11 0 a11 11 0 1 1 11 11 a7 7 0 1 1-7-7" fill="none" stroke="' + c + '" stroke-width="3.5" opacity=".6"/>';
    return '';
  }

  /* ---- 目と口（きもち） ---- */
  function face(mood, dark) {
    var d = dark || '#123',
        eyeL = 38, eyeR = 62, eyeY = 55;
    var g = '';
    if (mood === 'happy' || mood === 'cheer') {
      g += '<path d="M' + (eyeL - 7) + ' ' + (eyeY + 2) + ' q7 -10 14 0" stroke="' + d + '" stroke-width="4" fill="none" stroke-linecap="round"/>';
      g += '<path d="M' + (eyeR - 7) + ' ' + (eyeY + 2) + ' q7 -10 14 0" stroke="' + d + '" stroke-width="4" fill="none" stroke-linecap="round"/>';
      g += '<path d="M42 68 q8 10 16 0 q-8 4 -16 0Z" fill="' + d + '"/>';
      g += '<g fill="#FF9BA8" opacity=".7"><ellipse cx="27" cy="64" rx="6" ry="4"/><ellipse cx="73" cy="64" rx="6" ry="4"/></g>';
    } else if (mood === 'oops') {
      g += '<g fill="' + d + '"><ellipse cx="' + eyeL + '" cy="' + eyeY + '" rx="5" ry="6"/><ellipse cx="' + eyeR + '" cy="' + eyeY + '" rx="5" ry="6"/></g>';
      g += '<path d="M40 60 L33 56" stroke="' + d + '" stroke-width="3" stroke-linecap="round"/>';
      g += '<path d="M60 60 L67 56" stroke="' + d + '" stroke-width="3" stroke-linecap="round"/>';
      g += '<path d="M43 71 q7 -6 14 0" stroke="' + d + '" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
    } else if (mood === 'think') {
      g += '<g fill="' + d + '"><circle cx="' + eyeL + '" cy="' + eyeY + '" r="6"/><circle cx="' + eyeR + '" cy="' + (eyeY - 1) + '" r="4"/></g>';
      g += '<path d="M44 70 q6 3 12 -1" stroke="' + d + '" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
    } else { /* idle */
      g += '<g fill="' + d + '" class="eyes"><ellipse cx="' + eyeL + '" cy="' + eyeY + '" rx="6" ry="7.5"/><ellipse cx="' + eyeR + '" cy="' + eyeY + '" rx="6" ry="7.5"/></g>';
      g += '<g fill="#fff"><circle cx="' + (eyeL + 2.2) + '" cy="' + (eyeY - 2.5) + '" r="2.2"/><circle cx="' + (eyeR + 2.2) + '" cy="' + (eyeY - 2.5) + '" r="2.2"/></g>';
      g += '<path d="M44 69 q6 6 12 0" stroke="' + d + '" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
    }
    return g;
  }

  /* ---- めずらしい子だけの かざり ---- */
  function aura(rare) {
    if (!rare || rare < 3) return '';
    var s = '<g class="mn-spark" fill="#FFE58A">' +
      '<path d="M14 30 l2.6 6.4 6.4 2.6 -6.4 2.6 -2.6 6.4 -2.6 -6.4 -6.4 -2.6 6.4 -2.6z"/>' +
      '<path d="M88 44 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z"/>' +
      '<path d="M80 18 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6z"/></g>';
    return s;
  }
  function crown() {
    return '<g transform="translate(0,-4)"><path d="M32 20 L38 30 L50 16 L62 30 L68 20 L66 34 L34 34z" ' +
      'fill="#FFD447" stroke="#E0A200" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<circle cx="50" cy="13" r="3.2" fill="#FF6B57"/></g>';
  }

  /* ---- 1体ぶんの SVG ---- */
  function svg(spec, mood, extraClass) {
    var m = mood || 'idle';
    var cls = 'mn ' + (extraClass || '') + ' mn-' + m;
    return '<svg viewBox="-6 -6 112 112" class="' + cls + '" aria-hidden="true">' +
      aura(spec.rare) +
      '<ellipse cx="50" cy="95" rx="26" ry="5" fill="rgba(0,40,50,.22)"/>' +
      '<g class="mn-body">' +
        ears(spec.ear, spec.dark || spec.body) +
        '<path d="' + BODY[spec.shape] + '" fill="' + spec.body + '"/>' +
        pattern(spec.pat, spec.dark || '#fff') +
        face(m, spec.ink) +
        (spec.crown ? crown() : '') +
      '</g></svg>';
  }

  /* =========================================================
     モコ（あいぼう）
     ========================================================= */
  var MOKO = { shape: 'round', body: '#4FE0D2', dark: '#22B8AC', pat: 'belly', ear: 'antenna', ink: '#0E2F39' };

  /* =========================================================
     ずかんの 24体
     ========================================================= */
  var LIST = [
    { id: 1,  name: 'ポポン',    rare: 1, shape: 'round', body: '#FF9A76', dark: '#FF6B57', pat: 'belly',  ear: 'round',   ink: '#5A2418' },
    { id: 2,  name: 'ミズタマ',  rare: 1, shape: 'round', body: '#7FD3F5', dark: '#3FA9E0', pat: 'spots',  ear: 'none',    ink: '#123B52' },
    { id: 3,  name: 'クサリン',  rare: 1, shape: 'wide',  body: '#8FDC7A', dark: '#4FA83E', pat: 'belly',  ear: 'pointy',  ink: '#1E4418' },
    { id: 4,  name: 'コムギ',    rare: 1, shape: 'round', body: '#FFD98A', dark: '#E5A93B', pat: 'stripe', ear: 'long',    ink: '#5B3F12' },
    { id: 5,  name: 'ユキダマ',  rare: 1, shape: 'round', body: '#F2F7FA', dark: '#B9CEDB', pat: 'belly',  ear: 'round',   ink: '#2A4550' },
    { id: 6,  name: 'ノビタケ',  rare: 1, shape: 'tall',  body: '#C7A8F0', dark: '#9B6BE0', pat: 'swirl',  ear: 'antenna', ink: '#3A1E5E' },
    { id: 7,  name: 'イワゴロ',  rare: 1, shape: 'wide',  body: '#B0A99B', dark: '#7C7466', pat: 'spots',  ear: 'none',    ink: '#332F28' },
    { id: 8,  name: 'ハネピー',  rare: 1, shape: 'drop',  body: '#FFC7DE', dark: '#F58BB8', pat: 'belly',  ear: 'fin',     ink: '#69223F' },

    { id: 9,  name: 'メラボウ',  rare: 2, shape: 'drop',  body: '#FF7A4D', dark: '#E04A1E', pat: 'stripe', ear: 'fin',     ink: '#5C1D07' },
    { id: 10, name: 'シオカゼ',  rare: 2, shape: 'tall',  body: '#5EC9C0', dark: '#2E948C', pat: 'swirl',  ear: 'long',    ink: '#0E3B37' },
    { id: 11, name: 'カミナリン', rare: 2, shape: 'star',  body: '#FFE04D', dark: '#E0A800', pat: 'stripe', ear: 'none',    ink: '#54430A' },
    { id: 12, name: 'モリノコ',  rare: 2, shape: 'round', body: '#4FB86A', dark: '#2C7D43', pat: 'spots',  ear: 'pointy',  ink: '#123720' },
    { id: 13, name: 'ホシクズ',  rare: 2, shape: 'star',  body: '#9FB4FF', dark: '#5C77E8', pat: 'swirl',  ear: 'antenna', ink: '#1B2A63' },
    { id: 14, name: 'ネムネコ',  rare: 2, shape: 'wide',  body: '#D9C4A9', dark: '#A98F70', pat: 'stripe', ear: 'pointy',  ink: '#4A3624' },
    { id: 15, name: 'アワブク',  rare: 2, shape: 'round', body: '#A9E9FF', dark: '#5FC6EC', pat: 'spots',  ear: 'fin',     ink: '#134354' },
    { id: 16, name: 'ツキミミ',  rare: 2, shape: 'tall',  body: '#E8DFF5', dark: '#B7A6D6', pat: 'belly',  ear: 'long',    ink: '#3A2C52' },

    { id: 17, name: 'ヒカリオウ', rare: 3, shape: 'star',  body: '#FFD447', dark: '#F2A100', pat: 'swirl',  ear: 'antenna', ink: '#5A3E00' },
    { id: 18, name: 'ウミノヌシ', rare: 3, shape: 'wide',  body: '#2E9BC9', dark: '#136A94', pat: 'stripe', ear: 'fin',     ink: '#062F45' },
    { id: 19, name: 'ヤマオウ',  rare: 3, shape: 'drop',  body: '#7E6A57', dark: '#4E3F31', pat: 'spots',  ear: 'pointy',  ink: '#241C13' },
    { id: 20, name: 'ソラワタリ', rare: 3, shape: 'tall',  body: '#8FE3FF', dark: '#43B7E8', pat: 'swirl',  ear: 'long',    ink: '#0D3B4F' },
    { id: 21, name: 'ハナヒメ',  rare: 3, shape: 'round', body: '#FF9CC8', dark: '#E85FA0', pat: 'belly',  ear: 'fin',     ink: '#6B1741' },
    { id: 22, name: 'カゲマル',  rare: 3, shape: 'drop',  body: '#5B5470', dark: '#332E45', pat: 'swirl',  ear: 'pointy',  ink: '#141221' },

    { id: 23, name: 'ニジイロ',  rare: 4, shape: 'star',  body: '#7BE0C8', dark: '#FF9AD5', pat: 'spots',  ear: 'antenna', ink: '#0F3D3A' },
    { id: 24, name: 'キングモコ', rare: 4, shape: 'round', body: '#FFC03D', dark: '#FF6B57', pat: 'belly',  ear: 'none',    ink: '#5B3200', crown: 1 }
  ];

  var RARE_LABEL = { 1: 'ふつう', 2: 'ちょっと めずらしい', 3: 'めずらしい', 4: 'とても めずらしい！' };

  function byId(id) {
    for (var i = 0; i < LIST.length; i++) if (LIST[i].id === id) return LIST[i];
    return null;
  }

  /* たまごから出るモンスターを えらぶ（レア度で重みづけ） */
  function roll(owned) {
    var weight = { 1: 46, 2: 32, 3: 17, 4: 5 };
    var pool = [], i, m, w;
    for (i = 0; i < LIST.length; i++) {
      m = LIST[i];
      w = weight[m.rare];
      if (owned.indexOf(m.id) >= 0) w = Math.max(1, Math.round(w * 0.15)); // ダブりは出にくく
      for (var k = 0; k < w; k++) pool.push(m);
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  global.Mon = {
    svg: svg, MOKO: MOKO, LIST: LIST, byId: byId, roll: roll, RARE_LABEL: RARE_LABEL,
    moko: function (mood, cls) { return svg(MOKO, mood, cls); }
  };
})(window);

/* モコのうごき（CSS を JS から入れておきます） */
(function () {
  var css = document.createElement('style');
  css.textContent = [
    '.mn-body{transform-origin:50% 92%;}',
    '.mn-idle .mn-body{animation:mnBreathe 2.6s ease-in-out infinite;}',
    '.mn-happy .mn-body{animation:mnJump .55s cubic-bezier(.2,1.4,.4,1);}',
    '.mn-cheer .mn-body{animation:mnJump .55s cubic-bezier(.2,1.4,.4,1) infinite;}',
    '.mn-oops .mn-body{animation:mnWobble .5s ease-in-out;}',
    '.mn-idle .eyes{animation:mnBlink 4.2s infinite;transform-origin:50% 55%;}',
    '@keyframes mnBreathe{0%,100%{transform:scale(1,1)}50%{transform:scale(1.035,.965)}}',
    '@keyframes mnJump{0%{transform:translateY(0) scale(1,1)}25%{transform:translateY(0) scale(1.15,.85)}55%{transform:translateY(-14%) scale(.92,1.08)}100%{transform:translateY(0) scale(1,1)}}',
    '@keyframes mnWobble{0%,100%{transform:rotate(0)}25%{transform:rotate(-5deg)}75%{transform:rotate(5deg)}}',
    '@keyframes mnBlink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.08)}}',
    '.mn-spark{animation:mnSpark 2.2s ease-in-out infinite;transform-origin:50% 50%;}',
    '@keyframes mnSpark{0%,100%{opacity:.35;transform:scale(.9)}50%{opacity:1;transform:scale(1.08)}}'
  ].join('');
  document.head.appendChild(css);
})();

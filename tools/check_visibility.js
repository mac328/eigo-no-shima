/* =========================================================
   「hidden を つけたのに 消えない」を 見つける 検査

   CSS で display: flex / grid などを 指定した 要素は、
   hidden 属性だけでは 消えません。
   実際に この バグで、あなうめの 問題文が ブロックパズルの
   画面に のこったまま に なりました。
   ========================================================= */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const css = fs.readFileSync(path.join(ROOT, 'css/style.css'), 'utf8');
const app = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8');

// 1) hidden を 出し入れしている 要素を コードから 拾う
const ids = new Set();
const re = /\$\('#([\w-]+)'\)[^;\n]*\.hidden\s*=/g;
let m;
while ((m = re.exec(app))) ids.add(m[1]);
// 変数ごしに 触っている ものも 拾う
['qEmoji', 'qText', 'qCloze', 'qSub', 'playBtn', 'slots', 'choices'].forEach(i => ids.add(i));

// 2) 全体に かかる 安全弁が あるか
const hasGuard = /\[hidden\]\s*\{[^}]*display:\s*none\s*!important/.test(css);

// 3) それぞれの 要素に display 指定が あるか
const ng = [];
[...ids].sort().forEach(id => {
  const rule = new RegExp('(^|[\\n}])\\s*#' + id + '\\s*\\{([^}]*)\\}');
  const r = css.match(rule);
  const disp = r && /display:\s*(flex|grid|inline-flex|inline-grid|block|inline-block)/.exec(r[2]);
  const own = new RegExp('#' + id + '\\[hidden\\]').test(css);
  if (disp && !own && !hasGuard) {
    ng.push('#' + id + ' : CSS に display:' + disp[1] + ' があるので hidden が効きません');
  }
});

console.log('hidden を 使う 要素:', ids.size, '個');
console.log('全体の 安全弁 [hidden]{display:none!important}:', hasGuard ? 'あり' : '★なし');
console.log('問題:', ng.length ? ng : 'なし');
process.exit(ng.length || !hasGuard ? 1 : 0);

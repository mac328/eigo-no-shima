/* CSS の 大きさ指定が すべての置き場所で 効いているかを 静的に検査 */
const fs=require('fs');
const css=fs.readFileSync('/home/claude/eigo-no-shima/css/style.css','utf8');
const html=fs.readFileSync('/home/claude/eigo-no-shima/index.html','utf8');

// .art を置いている場所を洗い出す
const holders=['#mokoWrap','#fbMoko','#newMon','.mon','#dexPop','#diArt','#partnerHome','#partnerGame'];
let ng=[];
holders.forEach(h=>{
  const esc=h.replace(/[.#]/g,'\\$&');
  const artRule=new RegExp(esc+'\\s+\\.art\\s*\\{([^}]*)\\}');
  const m=css.match(artRule);
  const imgRule=new RegExp(esc+'\\s+\\.art\\s+img\\s*\\{([^}]*)\\}');
  const im=css.match(imgRule);
  // 入れ物じたいに 高さがあれば .art は 100% で足りる
  const holderRule=new RegExp('(^|\\n)'+esc+'\\s*\\{([^}]*)\\}');
  const hm=css.match(holderRule);
  const holderHasH = hm && /height:\s*[\d.]+rem/.test(hm[2]);
  const hasSize = holderHasH || (m && /height:\s*[\d.]+rem|height:\s*100%/.test(m[1]));
  const hasCap  = im && /max-height:\s*[\d.]+rem/.test(im[1]);
  const isSvgOnly = (h==='#mokoWrap'||h==='#fbMoko');
  if(!hasSize) ng.push(h+' : .art に高さ指定なし');
  else if(!hasCap && !isSvgOnly) ng.push(h+' : img の max-height(rem) がない');
});
// 共通ルールの安全装置
if(!/\.art\s*\{[^}]*min-height:\s*0/.test(css)) ng.push('.art に min-height:0 がない');
if(!/\.art-in\s*\{[^}]*min-height:\s*0/.test(css)) ng.push('.art-in に min-height:0 がない');

console.log('.art の置き場所:', holders.length, '箇所');
console.log('問題:', ng.length ? ng : 'なし');

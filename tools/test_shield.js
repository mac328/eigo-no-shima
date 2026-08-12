/* おまもりの 動きを 日付を動かして 検証 */
const fs=require('fs');
const src=fs.readFileSync('/home/claude/eigo-no-shima/js/store.js','utf8');
const ctx={window:{},localStorage:{getItem:()=>null,setItem:()=>{}},indexedDB:undefined,setTimeout:(f)=>f(),clearTimeout:()=>{},Blob:function(){},URL:{createObjectURL:()=>'',revokeObjectURL:()=>{}},document:{createElement:()=>({click(){},remove(){}}),body:{appendChild(){}}}};
const vm=require('vm');
ctx.global=ctx; vm.createContext(ctx);
vm.runInContext(src.replace('})(window);','})(global);'),ctx);
const Store=ctx.Store;

function setDay(n){ // n日前を「最終プレイ日」に
  const d=new Date(); d.setDate(d.getDate()-n);
  Store.state.lastPlay=d.toISOString().slice(0,10);
}
function reset(streak,shield){
  Store.reset();
  Store.state.streak=streak; Store.state.shield=shield;
}
const cases=[
  ['前日にプレイ / おまもり1', 1, 5, 1],
  ['1日休み / おまもり1',      2, 5, 1],
  ['1日休み / おまもり0',      2, 5, 0],
  ['2日休み / おまもり1',      3, 5, 1],
  ['2日休み / おまもり2',      3, 5, 2],
];
console.log('ケース                        連続 → 連続   おまもり → 残  救済');
cases.forEach(([label,gap,streak,shield])=>{
  reset(streak,shield); setDay(gap);
  const before={s:Store.state.streak,sh:Store.state.shield};
  const r=Store.startDay();
  console.log(
    label.padEnd(26,'　').slice(0,26),
    String(before.s).padStart(3),'→',String(Store.state.streak).padStart(3),
    '   ', before.sh,'→',Store.state.shield,
    '  ', r.saved?'あり':'なし');
});
// 7日ごとの 付与
reset(6,0); setDay(1); Store.startDay();
console.log('\n7日目に到達 → おまもり', Store.state.shield, '個（連続',Store.state.streak,'日）');
reset(13,2); setDay(1); Store.startDay();
console.log('14日目・すでに2個 → おまもり', Store.state.shield, '個（上限2で止まる）');

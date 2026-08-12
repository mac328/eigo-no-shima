/* 純リスニング問題で、選択肢の絵文字が 見分けられるかを検査 */
const fs=require('fs'),path=require('path');
const ROOT='/home/claude/eigo-no-shima';
const W=JSON.parse(fs.readFileSync(path.join(ROOT,'data/words.json'),'utf8'));
const PIC={animal:1,food:1,color:1,number:1,nature:1,sport:1,vehicle:1};
const pool=W.filter(w=>PIC[w.cat]);
const byEmoji={};
pool.forEach(w=>(byEmoji[w.emoji]=byEmoji[w.emoji]||[]).push(w.en));
const dup=Object.entries(byEmoji).filter(([e,v])=>v.length>1);
console.log('純リスニングで使う単語:', pool.length, '語');
console.log('絵文字がかぶっている組:', dup.length, '組');
dup.forEach(([e,v])=>console.log('  ', e, v.join(' / ')));

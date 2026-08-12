const fs=require('fs'),path=require('path'),{JSDOM}=require('jsdom');
const ROOT='/home/claude/eigo-no-shima';
const dom=new JSDOM(fs.readFileSync(path.join(ROOT,'index.html'),'utf8'),{runScripts:'outside-only',pretendToBeVisual:true,url:'http://localhost/'});
const w=dom.window;
w.fetch=u=>Promise.resolve({ok:true,status:200,json:()=>Promise.resolve(JSON.parse(fs.readFileSync(path.join(ROOT,u),'utf8')))});
w.AudioContext=undefined;w.speechSynthesis=undefined;
w.Audio=function(){return{play:()=>Promise.reject(0),pause(){}}};
w.indexedDB=undefined;w.alert=()=>{};w.confirm=()=>true;delete w.navigator.serviceWorker;
const errors=[];const realST=w.setTimeout;let d=0;
w.setTimeout=(f,m)=>{if(typeof f!=='function'||d>40)return realST(f,m);d++;try{f()}catch(e){errors.push(e.message)}finally{d--}return 0};
w.clearTimeout=()=>{};
['js/monsters.js','js/audio.js','js/store.js','js/app.js'].forEach(f=>w.eval(fs.readFileSync(path.join(ROOT,f),'utf8')));
const doc=w.document,$=s=>doc.querySelector(s),click=e=>e.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
setTimeout(()=>{
  // 全モンスターを所持状態にして図鑑を検証
  w.Store.state.monsters = w.Mon.LIST.map(m=>m.id);
  w.Store.state.coins = 500;
  click($('#dexBtn'));
  const cells=[...doc.querySelectorAll('#dexGrid .mon')];
  console.log('図鑑セル:', cells.length, '/ ロック中:', doc.querySelectorAll('#dexGrid .mon.locked').length);
  const imgs=[...doc.querySelectorAll('#dexGrid img')].map(i=>i.getAttribute('src'));
  const missing=imgs.filter(src=>!fs.existsSync(path.join(ROOT,src)));
  console.log('画像参照:', imgs.length, '個 / ファイル欠損:', missing.length, missing.slice(0,3));

  // 24体すべての詳細を開く
  let bad=[];
  w.Mon.LIST.forEach(m=>{
    click(cells[m.id-1]);
    if(!$('#dexInfo').classList.contains('on')) bad.push(m.name+': 開かない');
    const nm=$('#diName').textContent, note=$('#diNote').textContent, rows=$('#diRows').textContent;
    if(nm!==m.name) bad.push(m.name+': 名前ズレ '+nm);
    if(!note || note.length<20) bad.push(m.name+': 説明が短い');
    if(!rows.includes(m.food)) bad.push(m.name+': 食べ物なし');
    click($('#diClose'));
  });
  console.log('詳細画面 24体:', bad.length?bad.slice(0,5):'すべて正常');

  // あいぼう
  click(cells[11]); click($('#partnerBtn'));
  console.log('あいぼう設定:', w.Store.state.partner, '→', w.Mon.byId(w.Store.state.partner).name);
  click($('#diClose')); click(doc.querySelector('#dex .backHome'));
  console.log('ホームのあいぼう表示:', $('#partnerHome').innerHTML.length>50 ? 'あり':'なし');
  click($('#goBtn'));
  console.log('ゲーム中のあいぼう表示:', $('#partnerGame').innerHTML.length>50 ? 'あり':'なし');
  // 1問答える
  const cs=[...doc.querySelectorAll('.choice')];
  const ok=cs.find((c,i)=>true);
  click(cs[0]);
  console.log('回答後もあいぼう表示:', $('#partnerGame').innerHTML.length>50 ? 'あり':'なし');

  // タイプの分布
  const t={}; w.Mon.LIST.forEach(m=>t[w.Mon.TYPE[m.type].label]=(t[w.Mon.TYPE[m.type].label]||0)+1);
  console.log('タイプ分布:', JSON.stringify(t,null,0).replace(/[{}"]/g,''));
  const r={}; w.Mon.LIST.forEach(m=>r['★'+m.rare]=(r['★'+m.rare]||0)+1);
  console.log('レア分布:', JSON.stringify(r).replace(/[{}"]/g,''));
  console.log('\nエラー:', errors.length, [...new Set(errors)].slice(0,5));
},700);

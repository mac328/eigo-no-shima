/* ならびかえの 正誤判定が 正しいかを 直接検証 */
const fs=require('fs'),path=require('path'),{JSDOM}=require('jsdom');
const ROOT='/home/claude/eigo-no-shima';
const dom=new JSDOM(fs.readFileSync(path.join(ROOT,'index.html'),'utf8'),{runScripts:'outside-only',pretendToBeVisual:true,url:'http://localhost/'});
const w=dom.window;
w.fetch=u=>Promise.resolve({ok:true,status:200,json:()=>Promise.resolve(JSON.parse(fs.readFileSync(path.join(ROOT,u),'utf8')))});
w.AudioContext=undefined;w.speechSynthesis=undefined;
w.Audio=function(){this.play=()=>Promise.resolve();this.pause=()=>{};};
w.indexedDB=undefined;w.alert=()=>{};w.confirm=()=>true;delete w.navigator.serviceWorker;
const errors=[];const realST=w.setTimeout;let d=0;
w.setTimeout=(f,m)=>{if(typeof f!=='function'||d>40)return realST(f,m);d++;try{f()}catch(e){errors.push(e.message)}finally{d--}return 0};
w.clearTimeout=()=>{};
['js/monsters.js','js/audio.js','js/store.js','js/app.js'].forEach(f=>w.eval(fs.readFileSync(path.join(ROOT,f),'utf8')));
const doc=w.document,$=s=>doc.querySelector(s),$$=s=>[...doc.querySelectorAll(s)];
const click=e=>e.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));

setTimeout(()=>{
  const orders=JSON.parse(fs.readFileSync(path.join(ROOT,'data/orders.json'),'utf8'));
  const byTokens={}; orders.forEach(o=>byTokens[o.tokens.join(' ')]=o);
  let okCase=0, ngCase=0, wrong=[];

  for(let s=0;s<120;s++){
    click($('#goBtn'));
    let guard=0;
    while($('#game').classList.contains('on') && guard++<400){
      if(!$('#slots').hidden){
        // 和訳から 正解の英文を特定
        const ja=$('#qSub').textContent;
        const target=orders.find(o=>o.ja===ja);
        if(!target){ errors.push('和訳から問題を特定できない: '+ja); break; }
        const want=target.tokens;
        // 正しい順に押す
        const deliberatelyWrong = (s%3===0);
        const seq = deliberatelyWrong ? want.slice().reverse() : want;
        for(const t of seq){
          const bank=$$('#slots .bank .blk');
          const b=bank.find(x=>x.textContent===t);
          if(!b){ errors.push('ブロックが見つからない: '+t); break; }
          click(b);
        }
        click($('#orderGo'));
        const fb=$('#fbText').textContent;
        const judged = fb.indexOf('せいかい')>=0;
        const shouldBe = !deliberatelyWrong || want.join(' ')===seq.join(' ');
        if(judged!==shouldBe) wrong.push(target.en+' / 押した順:'+seq.join(' ')+' / 判定:'+(judged?'○':'×'));
        if(judged) okCase++; else ngCase++;
        const nb=$('#fbNext');
        if(nb.style.display!=='none'&&$('#feedback').classList.contains('on')) click(nb);
        continue;
      }
      const cs=$$('.choice');
      if(!cs.length) break;
      click(cs[0]);
      const nb=$('#fbNext');
      if(nb.style.display!=='none'&&$('#feedback').classList.contains('on')) click(nb);
    }
    if($('#result').classList.contains('on')){
      if($('#eggArea').style.display!=='none'){const e=$('#egg');click(e);click(e);click(e);}
      click($('#homeBtn'));
    }
    const S=w.Store.state, sh=x=>{const dd=new Date(x+'T00:00:00');dd.setDate(dd.getDate()-1);return dd.toISOString().slice(0,10)};
    S.lastPlay=sh(S.lastPlay); if(S.eggDate)S.eggDate=sh(S.eggDate);
    for(const k in S.srs) S.srs[k].due=sh(S.srs[k].due);
  }
  console.log('ならびかえ 検証:', okCase+ngCase, '問（正解と判定', okCase, '/ 不正解と判定', ngCase,'）');
  console.log('判定ミス:', wrong.length, wrong.slice(0,5));
  console.log('エラー:', errors.length, [...new Set(errors)].slice(0,4));
},700);

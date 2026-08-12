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
  // 20日分プレイ
  for(let s=0;s<20;s++){
    click($('#goBtn'));
    let g=0;
    while($('#game').classList.contains('on')&&g++<400){
      if(!$('#slots').hidden){
        const ja=$('#qSub').textContent, t=orders.find(o=>o.ja===ja);
        const seq = (Math.random()<0.6 && t) ? t.tokens : $$('#slots .bank .blk').map(b=>b.textContent);
        for(const tok of seq){const b=$$('#slots .bank .blk').find(x=>x.textContent===tok); if(b)click(b);}
        while($$('#slots .bank .blk').length && $('#orderGo').disabled) click($$('#slots .bank .blk')[0]);
        click($('#orderGo'));
      } else {
        const cs=$$('.choice'); if(!cs.length)break;
        click(cs[Math.random()<0.7?0:Math.floor(Math.random()*cs.length)]);
      }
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
  // 連続日数の おまもり
  const S=w.Store.state;
  console.log('連続日数:', S.streak, ' おまもり所持:', S.shield, ' 使用回数:', S.shieldUsed);
  // 2日空けてみる
  // 「きょうの2日前に 最後にプレイした」状態にする（＝1日 休んだ）
  const skip=new Date(); skip.setDate(skip.getDate()-2);
  S.lastPlay=skip.toISOString().slice(0,10);
  const before=S.streak;
  click($('#goBtn'));
  console.log('1日休んだあと → 連続日数', before, '→', S.streak, '（おまもり残', S.shield,'）');
  click($('#quitBtn'));

  // 保護者ページ
  w.eval('document.querySelector("#title").dispatchEvent(new PointerEvent("pointerdown",{bubbles:true}))');
  const pb=$('#pBody').textContent.replace(/\s+/g,' ');
  console.log('\n保護者ページ:', $('#parent').classList.contains('on')?'開いた':'開かない');
  ['あなうめ','ならびかえ','おまもり','間違いが多い文'].forEach(k=>{
    console.log('  '+k+':', pb.includes(k)?'表示あり':'★表示なし');
  });
  const rows=$$('#pBody table')[0];
  console.log('\n分野別の上位5行:');
  $$('#pBody table tr').slice(1,6).forEach(tr=>{
    console.log('  '+[...tr.children].map(td=>td.textContent.trim()).filter(x=>x).join(' | '));
  });
  console.log('\nエラー:', errors.length, [...new Set(errors)].slice(0,3));
},700);

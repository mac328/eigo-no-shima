/* 第2弾（あなうめ・ならびかえ・45問テスト）の検証 */
const fs=require('fs'),path=require('path'),{JSDOM}=require('jsdom');
const ROOT='/home/claude/eigo-no-shima';
const dom=new JSDOM(fs.readFileSync(path.join(ROOT,'index.html'),'utf8'),{runScripts:'outside-only',pretendToBeVisual:true,url:'http://localhost/'});
const w=dom.window;
w.fetch=u=>Promise.resolve({ok:true,status:200,json:()=>Promise.resolve(JSON.parse(fs.readFileSync(path.join(ROOT,u),'utf8')))});
w.AudioContext=undefined;w.speechSynthesis=undefined;
const played=[];
w.Audio=function(src){this.src=src;this.play=()=>{played.push(src);return Promise.resolve()};this.pause=()=>{};};
w.indexedDB=undefined;w.alert=m=>{};w.confirm=()=>true;delete w.navigator.serviceWorker;
const errors=[];const realST=w.setTimeout;let d=0;
w.setTimeout=(f,m)=>{if(typeof f!=='function'||d>40)return realST(f,m);d++;try{f()}catch(e){errors.push(e.message)}finally{d--}return 0};
w.clearTimeout=()=>{};
['js/monsters.js','js/audio.js','js/store.js','js/app.js'].forEach(f=>w.eval(fs.readFileSync(path.join(ROOT,f),'utf8')));
const doc=w.document,$=s=>doc.querySelector(s),$$=s=>[...doc.querySelectorAll(s)];
const click=e=>e.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));

function playRound(correctRate, stats){
  let guard=0;
  while($('#game').classList.contains('on') && guard++<400){
    const label=$('#qLabel').textContent;
    stats.kinds[label]=(stats.kinds[label]||0)+1;
    stats.q++;
    const slots=$('#slots');
    if(!slots.hidden){
      // ならびかえ
      const bank=$$('#slots .bank .blk');
      if(!bank.length){ errors.push('ならびかえ: ブロックがない'); break; }
      stats.order++;
      const want = w.eval('null');
      // 正解率に応じて 正しい順 or でたらめ
      const n=bank.length;
      if(Math.random()<correctRate){
        // 正しい順を DOM から復元できないので、総当たりで正解を作る
        // → 内部の tokens を使う代わりに、全ブロックを順に押して判定を見る
        for(let k=0;k<n;k++){
          const cur=$$('#slots .bank .blk');
          // 正解の並びは orders.json から取得できないため、ランダム
          click(cur[0]);
        }
      } else {
        for(let k=0;k<n;k++){ const cur=$$('#slots .bank .blk'); click(cur[Math.floor(Math.random()*cur.length)]); }
      }
      const go=$('#orderGo');
      if(!go||go.disabled){ errors.push('ならびかえ: 「できた！」が押せない'); break; }
      // 正解だと自動で次へ進む（テストではタイマー即時実行のため feedback は閉じている）
      const before = $('#fbText').textContent;
      click(go);
      const fbTxt = $('#fbText').textContent;
      if(!fbTxt || fbTxt===before) errors.push('ならびかえ: 判定の文が出ない');
      if(fbTxt.indexOf('せいかい')<0 && fbTxt.indexOf('おしい')<0) errors.push('ならびかえ: 判定文がおかしい '+fbTxt.slice(0,30));
      const nb=$('#fbNext');
      if(nb.style.display!=='none'&&$('#feedback').classList.contains('on')) click(nb);
      continue;
    }
    const cs=$$('.choice');
    if(!cs.length){ errors.push('選択肢が0個: '+label); break; }
    if(label.indexOf('あな')>=0){
      stats.cloze++;
      if($('#qCloze').hidden) errors.push('あなうめ: 問題文が出ていない');
      if($('#qCloze').innerHTML.indexOf('blank')<0) errors.push('あなうめ: 空所がない');
    }
    click(cs[Math.floor(Math.random()*cs.length)]);
    const nb=$('#fbNext');
    if(nb.style.display!=='none'&&$('#feedback').classList.contains('on')) click(nb);
  }
  if(guard>=400) errors.push('ラウンドが終わらない');
}

setTimeout(()=>{
  const st={q:0,cloze:0,order:0,kinds:{}};
  // 通常セッション 200回
  for(let s=0;s<200;s++){
    click($('#goBtn'));
    playRound(0.5, st);
    if($('#result').classList.contains('on')){
      if($('#eggArea').style.display!=='none'){const e=$('#egg');click(e);click(e);click(e);}
      click($('#homeBtn'));
    }
    const S=w.Store.state, sh=x=>{const dd=new Date(x+'T00:00:00');dd.setDate(dd.getDate()-1);return dd.toISOString().slice(0,10)};
    S.lastPlay=sh(S.lastPlay); if(S.eggDate)S.eggDate=sh(S.eggDate);
    for(const k in S.srs) S.srs[k].due=sh(S.srs[k].due);
  }
  console.log('=== 通常セッション 200回 ===');
  console.log('のべ問題数:', st.q, ' 1回あたり:', (st.q/200).toFixed(1),'問');
  Object.entries(st.kinds).sort((a,b)=>b[1]-a[1]).forEach(([k,v])=>console.log('  '+String(v).padStart(5)+'  '+k));

  // 45問テスト
  const ex={q:0,cloze:0,order:0,kinds:{}};
  for(let s=0;s<30;s++){
    click($('#examBtn'));
    playRound(0.5, ex);
    if($('#result').classList.contains('on')) click($('#homeBtn'));
  }
  console.log('\n=== ちょうせんテスト 30回 ===');
  console.log('1回あたり:', (ex.q/30).toFixed(1),'問（目標45問）');
  Object.entries(ex.kinds).forEach(([k,v])=>console.log('  '+String(v/30).padStart(5)+'  '+k));
  console.log('\nエラー:', errors.length);
  [...new Set(errors)].slice(0,6).forEach(e=>console.log('  - '+e));
},800);

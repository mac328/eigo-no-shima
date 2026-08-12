/* 画面に「前のもんだいの のこり」が 出ていないかを 実際に 動かして 検査 */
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

// 種類ごとに「出ていて よい 要素」
const EXPECT={
  pic2en:   {qEmoji:1, qText:1, choices:1},
  ja2en:    {qText:1, choices:1},
  en2ja:    {qText:1, playBtn:1, choices:1},
  listen2pic:{playBtn:1, choices:1},
  conv:     {playBtn:1, choices:1},
  cloze:    {qCloze:1, qSub:1, choices:1},
  order:    {qSub:1, slots:1}
};
const ALL=['qEmoji','qText','qCloze','qSub','playBtn','choices','slots'];

setTimeout(()=>{
  const orders=JSON.parse(fs.readFileSync(path.join(ROOT,'data/orders.json'),'utf8'));
  let checked=0, bad=[];
  for(let s=0;s<150;s++){
    click($('#goBtn'));
    let g=0;
    while($('#game').classList.contains('on')&&g++<400){
      const kind=w.eval('null');
      const label=$('#qLabel').textContent;
      let k=null;
      if(label.indexOf('ブロック')>=0||!$('#slots').hidden) k='order';
      else if(label.indexOf('あな')>=0) k='cloze';
      else if(label.indexOf('えを 見て')>=0) k='pic2en';
      else if(label.indexOf('日本語に')>=0) k='ja2en';
      else if(label.indexOf('いみを')>=0) k='en2ja';
      else if(label.indexOf('えを えらぼう')>=0) k='listen2pic';
      else if(label.indexOf('しつもん')>=0) k='conv';
      if(k){
        checked++;
        const exp=EXPECT[k];
        ALL.forEach(id=>{
          const el=$('#'+id);
          const shown=!el.hidden;
          if(shown && !exp[id]) bad.push(k+': #'+id+' が のこっている（'+ (el.textContent||'').slice(0,25) +'）');
          if(!shown && exp[id]) bad.push(k+': #'+id+' が 出ていない');
        });
        // 中身の 整合
        if(k==='order'){
          const ja=$('#qSub').textContent;
          if(!orders.find(o=>o.ja===ja)) bad.push('order: 和訳が ならびかえの ものでない → '+ja);
        }
      }
      if(!$('#slots').hidden){
        let bank;
        while((bank=$$('#slots .bank .blk')).length) click(bank[0]);
        const go=$('#orderGo'); if(go&&!go.disabled) click(go);
      } else {
        const cs=$$('.choice'); if(!cs.length)break;
        click(cs[Math.floor(Math.random()*cs.length)]);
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
  console.log('画面の 検査:', checked, '問');
  console.log('表示のズレ:', bad.length);
  [...new Set(bad)].slice(0,10).forEach(b=>console.log('  - '+b));
  console.log('エラー:', errors.length, [...new Set(errors)].slice(0,3));
},700);

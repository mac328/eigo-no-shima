/* 出題される音声が 正解と一致しているかを 検証する */
const fs=require('fs'),path=require('path'),{JSDOM}=require('jsdom');
const ROOT='/home/claude/eigo-no-shima';
const dom=new JSDOM(fs.readFileSync(path.join(ROOT,'index.html'),'utf8'),{runScripts:'outside-only',pretendToBeVisual:true,url:'http://localhost/'});
const w=dom.window;
w.fetch=u=>Promise.resolve({ok:true,status:200,json:()=>Promise.resolve(JSON.parse(fs.readFileSync(path.join(ROOT,u),'utf8')))});
w.AudioContext=undefined;w.speechSynthesis=undefined;
w.indexedDB=undefined;w.alert=()=>{};w.confirm=()=>true;delete w.navigator.serviceWorker;
const errors=[], played=[];
// Audio をのっとって「どのmp3を鳴らそうとしたか」を記録
w.Audio=function(src){ this.src=src; this.play=()=>{played.push(src);return Promise.resolve()}; this.pause=()=>{}; };
const realST=w.setTimeout;let d=0;
w.setTimeout=(f,m)=>{if(typeof f!=='function'||d>40)return realST(f,m);d++;try{f()}catch(e){errors.push(e.message)}finally{d--}return 0};
w.clearTimeout=()=>{};
['js/monsters.js','js/audio.js','js/store.js','js/app.js'].forEach(f=>w.eval(fs.readFileSync(path.join(ROOT,f),'utf8')));
const doc=w.document,$=s=>doc.querySelector(s),click=e=>e.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));

setTimeout(()=>{
  const man=JSON.parse(fs.readFileSync(path.join(ROOT,'data/audio_manifest.json'),'utf8'));
  const text={}; man.forEach(a=>text[a.id]=a.text);
  const words=JSON.parse(fs.readFileSync(path.join(ROOT,'data/words.json'),'utf8'));
  const wById={}; words.forEach(x=>wById[x.id]=x);

  let checked=0, bad=[];
  for(let s=0;s<300;s++){
    click($('#goBtn'));
    let g=0;
    while($('#game').classList.contains('on') && g++<400){
      if(!$('#slots').hidden){
        let bank;
        while((bank=[...doc.querySelectorAll('#slots .bank .blk')]).length) click(bank[0]);
        const go=$('#orderGo'); if(go&&!go.disabled) click(go);
        const nb2=$('#fbNext');
        if(nb2.style.display!=='none'&&$('#feedback').classList.contains('on')) click(nb2);
        continue;
      }
      played.length=0;
      const cur = w.eval('null'); // 直接触れないので DOM とマニフェストで照合
      // 再生ボタンを押して どの音声が鳴るか確かめる
      const lbl=$('#qLabel').textContent;
      const isConv = lbl.indexOf('しつもん')>=0 || lbl.indexOf('あな')>=0;
      const pb=$('#playBtn');
      if(!pb.hidden && !isConv){ click(pb); }
      const src=played[played.length-1];
      if(src){
        const aid=src.replace('audio/','').replace('.mp3','');
        const spoken=text[aid];
        // 正解の選択肢を探す
        const cs=[...doc.querySelectorAll('.choice')];
        // 正解判定は答えてから #fbText に出る
        const before=cs.map(c=>c.textContent.trim());
        click(cs[0]);
        const fb=$('#fbText').textContent;
        const m=fb.match(/こたえは\s*(.+?)(?:$|\n)/);
        const shown=($('#fbText').querySelector('b')||{}).textContent;
        checked++;
        if(spoken===undefined) bad.push('音声IDが不明: '+aid);
        else if(shown && spoken.toLowerCase()!==shown.toLowerCase())
          bad.push('不一致: 音声「'+spoken+'」/ 正解「'+shown+'」');
        const nb=$('#fbNext');
        if(nb.style.display!=='none'&&$('#feedback').classList.contains('on')) click(nb);
      } else {
        const cs=[...doc.querySelectorAll('.choice')];
        click(cs[0]);
        const nb=$('#fbNext');
        if(nb.style.display!=='none'&&$('#feedback').classList.contains('on')) click(nb);
      }
    }
    if($('#result').classList.contains('on')){
      if($('#eggArea').style.display!=='none'){const e=$('#egg');click(e);click(e);click(e);}
      click($('#homeBtn'));
    }
    const st=w.Store.state;
    const sh=x=>{const dd=new Date(x+'T00:00:00');dd.setDate(dd.getDate()-1);return dd.toISOString().slice(0,10)};
    st.lastPlay=sh(st.lastPlay); if(st.eggDate) st.eggDate=sh(st.eggDate);
    for(const k in st.srs) st.srs[k].due=sh(st.srs[k].due);
  }
  console.log('音声つき問題の検証:', checked, '問');
  console.log('音声と正解の不一致:', bad.length, '件');
  [...new Set(bad)].slice(0,8).forEach(b=>console.log('  - '+b));
  console.log('エラー:', errors.length, [...new Set(errors)].slice(0,3));
},700);

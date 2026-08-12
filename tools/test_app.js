/* jsdom でアプリを本当に起動して、通しでプレイしてみるテスト */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const ROOT = '/home/claude/eigo-no-shima';
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const dom = new JSDOM(html, {
  runScripts: 'outside-only',
  pretendToBeVisual: true,
  url: 'http://localhost/'
});
const w = dom.window;

// ---- スタブ ----
w.fetch = (url) => {
  const p = path.join(ROOT, url);
  if (!fs.existsSync(p)) return Promise.resolve({ ok: false, status: 404 });
  const txt = fs.readFileSync(p, 'utf8');
  return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(txt)) });
};
w.AudioContext = undefined;          // 効果音なしで動くか確認
w.speechSynthesis = undefined;
w.Audio = function () { return { play: () => Promise.reject(new Error('no audio')), pause(){}, }; };
w.indexedDB = undefined;             // localStorage だけで動くか確認
w.alert = (m) => { console.log('  [alert]', m); };
w.confirm = () => true;
delete w.navigator.serviceWorker;
w.URL.createObjectURL = () => 'blob:x';
w.URL.revokeObjectURL = () => {};

const errors = [];
// アプリ内の setTimeout をその場で実行して、非同期の待ちをなくす
let depth = 0;
const realST = w.setTimeout;
w.setTimeout = function (fn, ms) {
  if (typeof fn !== 'function' || depth > 40) return realST(fn, ms);
  depth++;
  try { fn(); } catch (e) { errors.push('timer: ' + e.message); } finally { depth--; }
  return 0;
};
w.clearTimeout = function () {};
w.addEventListener('error', e => errors.push('window.error: ' + e.message));
w.onerror = (m) => errors.push('onerror: ' + m);

// ---- スクリプト読み込み ----
['js/monsters.js', 'js/audio.js', 'js/store.js', 'js/app.js'].forEach(f => {
  try { w.eval(fs.readFileSync(path.join(ROOT, f), 'utf8')); }
  catch (e) { errors.push('load ' + f + ': ' + e.message); }
});

const doc = w.document;
const $ = s => doc.querySelector(s);

function click(el) {
  if (!el) throw new Error('要素がありません');
  el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
}

function run() {
  const stats = { sessions: 0, questions: 0, correct: 0, kinds: {}, sameChoice: 0 };

  for (let s = 0; s < 500; s++) {
    click($('#goBtn'));
    if (!$('#game').classList.contains('on')) { errors.push('ゲーム画面に入れなかった'); break; }
    stats.sessions++;

    let guard = 0;
    while ($('#game').classList.contains('on') && guard++ < 400) {
      // ならびかえ問題
      if (!$('#slots').hidden) {
        let bank = Array.from(doc.querySelectorAll('#slots .bank .blk'));
        if (!bank.length) { errors.push('ならびかえ: ブロックがない'); break; }
        while ((bank = Array.from(doc.querySelectorAll('#slots .bank .blk'))).length) {
          click(bank[Math.floor(Math.random() * bank.length)]);
        }
        const go = $('#orderGo');
        if (!go || go.disabled) { errors.push('ならびかえ: 送信できない'); break; }
        click(go);
        stats.questions++;
        const nb2 = $('#fbNext');
        if (nb2.style.display !== 'none' && $('#feedback').classList.contains('on')) click(nb2);
        continue;
      }
      const choices = Array.from(doc.querySelectorAll('.choice'));
      if (!choices.length) { errors.push('選択肢が0個'); break; }

      // 表示の重複チェック
      const labels = choices.map(c => c.textContent.trim());
      if (new Set(labels).size !== labels.length) {
        stats.sameChoice++;
        errors.push('選択肢が重複: ' + labels.join(' / '));
      }
      const label = $('#qLabel').textContent;
      stats.kinds[label] = (stats.kinds[label] || 0) + 1;
      stats.questions++;

      // 7割の確率で正解、3割わざと不正解 → 両方の経路を通す
      const idx = Math.random() < 0.7 ? 0 : 1;
      const target = choices[idx] || choices[0];
      click(target);

      const nextBtn = $('#fbNext');
      if (nextBtn.style.display !== 'none' && $('#feedback').classList.contains('on')) click(nextBtn);
      else stats.correct++;
    }
    if (guard >= 400) { errors.push('ラウンドが終わらない（無限ループ）'); break; }

    if ($('#result').classList.contains('on')) {
      const egg = $('#egg');
      if ($('#eggArea').style.display !== 'none') { click(egg); click(egg); click(egg); }
      click($('#homeBtn'));
    } else if (!$('#home').classList.contains('on')) {
      errors.push('結果画面にもホームにも行かなかった');
      break;
    }
    // 次の日に進める
    const st = w.Store.state;
    const d = new Date(st.lastPlay + 'T00:00:00'); d.setDate(d.getDate() - 1);
    st.lastPlay = d.toISOString().slice(0, 10);
    for (const k in st.srs) {
      const c = st.srs[k];
      const dd = new Date(c.due + 'T00:00:00'); dd.setDate(dd.getDate() - 1);
      c.due = dd.toISOString().slice(0, 10);
    }
  }

  // 図鑑・保護者ページ
  try { click($('#dexBtn')); if (!$('#dex').classList.contains('on')) errors.push('図鑑が開かない'); click(doc.querySelector('#dex .backHome')); } catch (e) { errors.push('図鑑: ' + e.message); }
  try { w.eval('document.querySelector("#title").dispatchEvent(new PointerEvent("pointerdown",{bubbles:true}))'); } catch (e) {}

  return stats;
}

setTimeout(() => {
  if (!$('#home').classList.contains('on')) {
    console.log('起動できていません。boot の中身:', $('#boot').textContent.slice(0, 300));
    console.log(errors.slice(0, 10));
    process.exit(1);
  }
  const st = run();
  console.log('\n=== 通しプレイの結果 ===');
  console.log('セッション数 :', st.sessions);
  console.log('のべ問題数   :', st.questions);
  console.log('選択肢の重複 :', st.sameChoice, '件');
  console.log('\n出題タイプの内訳:');
  Object.entries(st.kinds).forEach(([k, v]) => console.log('  ' + v.toString().padStart(5) + '  ' + k));
  const S = w.Store.state;
  console.log('\n学習状況: 出題済み単語', Object.keys(S.srs).length, '/', w.document.title && 495,
    '  通算正答率', Math.round(S.totals.ok / Math.max(1, S.totals.q) * 100) + '%',
    '  モンスター', S.monsters.length, '体');
  console.log('\nエラー:', errors.length, '件');
  [...new Set(errors)].slice(0, 15).forEach(e => console.log('  - ' + e));
  process.exit(errors.length ? 1 : 0);
}, 800);

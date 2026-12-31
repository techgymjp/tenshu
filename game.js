import { createScene, buildKeep, LOW } from './scene.js';
import { CASTLES, IDS, BOSSES } from './castles.js';
import { Sound } from './audio.js';
import { lang, setLang, tr, nameOf, clueOf, applyI18n, fmtDeg, fmtInt } from './i18n.js';

const $ = id => document.getElementById(id);
const TAU = Math.PI * 2, DEG = 180 / Math.PI;
const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
const store = { get: k => { try { return localStorage.getItem('tenshu-' + k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem('tenshu-' + k, v); } catch (e) { /* ignore */ } } };

// Capacitor のアプリの中で動いているときだけ、戻るボタン・共有・振動・広告を使う（Web 版では何もしない）
const cap = window.Capacitor, NATIVE = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
const plugin = n => (NATIVE && cap.Plugins ? cap.Plugins[n] || null : null), Ads = window.Ads;
if (NATIVE) document.body.classList.add('app');

const stage = $('stage'), snd = new Sound();
const loaded = snd.load(p => { $('loadBar').firstElementChild.style.width = `${p * 100}%`; }); // 音は画面の準備と並行して読み込む
let S; try { S = createScene($('cv')); } catch (e) { $('loadBar').textContent = 'WebGL is not available in this browser.'; throw e; }

// ---------------- 状態 ----------------
const G = {
  mode: 'title', // title | play | end
  score: 0, combo: 0, maxCombo: 0, lives: 3, counts: [0, 0, 0, 0, 0, 0], log: [],
  theta: 0, vel: 0, dragging: false, keyDir: 0, keySlow: false,
  round: null, sched: null, paused: false, relax: false, deck: [], bossDeck: [], from: 0, redo: null, redos: 0
};
let clock = 0; // ゲームの時計。音はこの時計に合わせて鳴らす
const audioAt = t => (snd.ac ? snd.ac.currentTime + (t - clock) : 0);
let adBusy = false, howtoOpen = false;
const running = () => !document.hidden && !G.paused && !G.redo && !adBusy && !Ads.showing;
const bestKey = () => (G.relax ? 'best-relax' : 'best');

// ---------------- 表示 ----------------
function hud() {
  $('hudScore').textContent = fmtInt(G.score); $('hudCombo').textContent = fmtInt(G.combo);
  $('hudLives').innerHTML = [0, 1, 2].map(i => `<i class="${i < G.lives ? '' : 'lost'}"></i>`).join(''); $('hudLives').setAttribute('aria-label', `${tr('lives')} ${G.lives}/3`);
}
const tagOf = r => (r.boss ? tr('boss') : tr('level', { n: fmtInt(r.n + 1) })) + ' · ' + nameOf(r.id);
const GN = ['', '', 'PERFECT', 'GOOD', 'NOT BAD', 'BAD'], SUB = ['', 'godS', 'perfS', 'goodS', 'nbS', 'badS'];
const gradeName = g => (g === 1 ? tr('god') : GN[g]);
function chip(cls, html = '') { const c = $('chip'); if (cls) c.style.top = `${document.querySelector('.hud').offsetHeight + 12}px`; c.className = 'chip'; c.innerHTML = html; void c.offsetWidth; if (cls) c.className = 'chip show ' + cls; }
function clue(id) { const c = $('clue'); c.classList.toggle('on', !!id); if (id) { c.innerHTML = '<b></b><span></span>'; c.firstChild.textContent = nameOf(id); c.lastChild.textContent = clueOf(id); } }
function refresh() {
  // web-only:start
  $('storeLink').textContent = ({ ja: 'Android アプリ', es: 'App para Android', pt: 'App para Android', de: 'Android-App', fr: 'Appli Android', it: 'App per Android', ko: 'Android 앱', 'zh-TW': 'Android 應用程式', id: 'Aplikasi Android', ru: 'Android-приложение', vi: 'Ứng dụng Android', tr: 'Android uygulaması', th: 'แอป Android', ar: 'تطبيق Android', hi: 'Android ऐप', bn: 'Android অ্যাপ', ur: 'Android ایپ', sw: 'Programu ya Android', ta: 'Android செயலி' }[lang] || 'Android app') + (lang === 'ja' || lang === 'zh-TW' ? '（Google\u00a0Play）' : ' (Google\u00a0Play)');
  // web-only:end
  applyI18n(); hud(); document.title = tr('title'); $('howtoLink').href = `howto.html?lang=${lang}`; $('sndBtn').classList.toggle('off', snd.muted); $('privacyLink').href = lang === 'ja' ? 'https://techgym.jp/privacy-policy/' : 'https://techgym.jp/privacy-policy-en/';
  if (G.round) $('levelTag').textContent = tagOf(G.round); if (G.mode === 'end') fillEnd();
}

// ---------------- 出題 ----------------
const isBoss = n => n >= 7 && ((n - 7) % 5 === 0 || (n > 14 && Math.random() < 0.2));
const beatOf = n => (G.relax ? 60 / 75 : 60 / Math.min(122, 80 + n * 2.1)); // じっくりはテンポが上がらない
function draw(n) { // 同じ城が続かないよう、使い切るまでは出し直さない
  const max = n < 5 ? 1 : n < 11 ? 2 : 3;
  let i = G.deck.findIndex(k => CASTLES[k].lv <= max);
  if (i < 0) { G.deck = shuffle(IDS.filter(k => CASTLES[k].lv < 9)); i = G.deck.findIndex(k => CASTLES[k].lv <= max); }
  return G.deck.splice(i, 1)[0];
}
function makeRound(n, t0) {
  const boss = isBoss(n), dir = Math.random() < 0.5 ? 1 : -1;
  if (boss && !G.bossDeck.length) G.bossDeck = n < 8 ? ['shimabara', ...shuffle(BOSSES.filter(b => b !== 'shimabara'))] : shuffle(BOSSES);
  return { n, t0, bl: beatOf(n), P: (boss ? 6 : 4) * (G.relax ? 2 : 1), boss, id: boss ? G.bossDeck.shift() : draw(n), season: ['spring', 'summer', 'autumn', 'winter'][Math.floor(n / 2) % 4], air: null,
    offset: rand(50, 310) / DEG, vel0: boss ? dir * rand(9, 12) * (G.relax ? 0.7 : 1) : n >= 4 ? dir * Math.min(G.relax ? 3 : 5, rand(1.5, 2 + n * 0.15)) : 0,
    free: boss, judged: false, grade: 0, keep: null, next: null, last: false };
}
const ensureNext = r => (r.next || r.last ? r.next : (r.next = makeRound(r.n + 1, r.t0 + (r.P + 3) * r.bl + beatOf(r.n + 1))));
const prepare = r => { if (!r.keep) r.keep = buildKeep(r.id, r.season); };
// 季節は 2 城ごとに春夏秋冬と巡り、時刻は 1 城ずれて変わる。時刻の始まりと天気は毎回ちがう
const timeOf = r => (r.boss ? 'night' : ['day', 'dusk', 'night', 'dawn'][(Math.floor((r.n + 1) / 2) + G.from) % 4]);
const airOf = r => pick(r.season === 'winter' ? ['snow', 'snow', 'clear', 'cloudy'] : r.boss ? ['clear', 'clear', 'fog'] : r.n < 1 ? ['clear'] : ['clear', 'clear', 'clear', 'cloudy', 'rain', 'fog']);

// ---------------- 進行 ----------------
let starting = false;
async function startGame(relax = G.relax) {
  if (starting) return; starting = true;
  await Promise.all([loaded, snd.unlock()]); starting = false; // 音の準備がすべて終わってから始める
  dropNext();
  Object.assign(G, { mode: 'play', relax, score: 0, combo: 0, maxCombo: 0, lives: 3, counts: [0, 0, 0, 0, 0, 0], log: [], paused: false, deck: [], bossDeck: [], from: pick([0, 0, 1, 2, 3]), redo: null, redos: 0 }); clearRedo();
  for (const p of ['titlePanel', 'endPanel', 'pauseMenu', 'redo']) $(p).hidden = true;
  stage.classList.remove('title', 'end'); hud(); snd.play('start');
  let n0 = 0;
  // web-only:start
  n0 = Math.max(0, parseInt(new URLSearchParams(location.search).get('lv')) || 0); G.practice = n0 > 0; // 確認用：?lv=N で途中から（記録は残さない）
  // web-only:end
  const r = makeRound(n0, 0); prepare(r); r.t0 = clock + 1.2;
  G.sched = { round: r, idx: -4, time: r.t0 - r.bl }; snd.newMotif(r.n, r.boss); beginRound(r);
}
function beginRound(r) {
  G.round = r; S.setKeep(r.keep); S.setTime(timeOf(r)); S.setWeather(r.air || (r.air = airOf(r))); S.marker.visible = false;
  G.theta = 0; G.vel = r.vel0; G.dragging = false; G.keyDir = 0;
  S.spin.rotation.y = r.offset; S.carrier.position.x = 4.5;
  $('beats').classList.toggle('many', r.P > 6); $('beats').style.setProperty('--n', r.P / 2);
  $('beats').innerHTML = Array.from({ length: r.P }, (_, i) => `<i${i === r.P - 1 ? ' class="k"' : ''}></i>`).join('');
  $('gaugeFill').style.transform = 'scaleX(1)'; $('levelTag').textContent = tagOf(r); stage.classList.toggle('bossMode', r.boss); clue();
  if (r.boss) chip('boss', `<b>${tr('boss')}</b>`); else chip('');
}
// 最後の拍の太鼓の瞬間の向きで判定する
function judge() {
  const r = G.round; r.judged = true; r.snap = { combo: G.combo, maxCombo: G.maxCombo };
  $('beats').querySelectorAll('i').forEach(el => el.classList.add('on'));
  G.vel = 0; G.dragging = false; G.keyDir = 0; stage.classList.remove('dragging');
  const err = Math.abs(wrap(G.theta + r.offset)) * DEG, g = err < 1 ? 1 : err < 6 ? 2 : err < 15 ? 3 : err < 25 ? 4 : 5; r.grade = g;
  let add = 0, bonus = false;
  if (g < 5) {
    add = Math.round(([0, 2000, 1000, 300, 300][g] + (25 - err) * 24) * (1 + Math.min(G.combo, 30) * 0.05) * (r.boss ? 2 : 1));
    G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo); if (G.combo % 10 === 0 && G.lives < 3) { G.lives++; bonus = true; }
  } else { G.combo = 0; G.lives--; }
  G.score += add; G.counts[g]++; if (G.lives <= 0) r.last = true;
  G.log.push({ n: r.n, id: r.id, boss: r.boss, g, err }); hud(); clue(r.id);
  chip('g' + g, `<b>${gradeName(g)}</b><span>${fmtDeg(err)}</span>${add ? `<span>+${fmtInt(add)}</span>` : ''}`);
  snd.play(['', 'god', 'perfect', 'good', 'good', 'bad'][g]); if (bonus) snd.play('bonus', 1, snd.ac ? snd.ac.currentTime + 0.5 : 0);
  if (g === 5) { r.keep.startFall(); r.fallT0 = clock; vibe(60); }
  S.marker.visible = g >= 3; r.judgeT = clock; r.from = G.theta; r.to = G.theta - wrap(G.theta + r.offset); // 本当の正面へ回して見せる
  clearFx(); void stage.offsetWidth;
  if (g === 1) { $('godWord').textContent = tr('god'); $('halo').classList.add('on'); $('godStamp').classList.add('on'); stage.classList.add('shake', 'godFlash'); S.punch(); r.godT0 = clock; }
  if (g <= 2) { $('rays').classList.add('on'); if (g === 1) $('rays').classList.add('god'); else stage.classList.add('flash1'); S.celebrate(g === 1); } else if (g === 5) stage.classList.add('flash4', 'shake');
}
function clearFx() { stage.classList.remove('flash1', 'flash4', 'shake', 'godFlash'); $('rays').classList.remove('on', 'god'); $('halo').classList.remove('on'); $('godStamp').classList.remove('on'); }

function endGame() {
  G.mode = 'end'; G.round = G.sched = null; stage.classList.remove('bossMode'); stage.classList.add('end'); snd.play('over'); chip(''); clue();
  if (!G.practice && G.score > (+store.get(bestKey()) || 0)) store.set(bestKey(), G.score);
  fillEnd(); updateBanner(); $('endPanel').hidden = false; $('endPanel').scrollTop = 0; $('againBtn').focus({ preventScroll: true });
}
const rankOf = s => { let i = 0; [0, 6000, 18000, 40000, 80000].forEach((v, k) => { if (s >= v) i = k; }); return tr('ranks')[i]; };
// シェア：共有するのは Web 版の URL。文にはかならず #techgym を入れる
const SHARE_URL = 'https://techgymjp.github.io/tenshu/';
const shareText = () => `${tr('shareText', { s: fmtInt(G.score), r: rankOf(G.score) })}${G.redos ? ` (${tr('redoUsed', { n: fmtInt(G.redos) })})` : ''} #techgym`;
function fillEnd() {
  $('total').textContent = fmtInt(G.score); $('rank').textContent = rankOf(G.score); $('best').textContent = tr('best', { n: fmtInt(+store.get(bestKey()) || 0) });
  $('tally').replaceChildren(...[1, 2, 3, 4, 5].map(g => cell(gradeName(g), G.counts[g], 'g' + g)), cell(tr('maxCombo'), G.maxCombo, '')); if (G.redos) $('best').textContent += ` · ${tr('redoUsed', { n: fmtInt(G.redos) })}`;
  // web-only:start
  const e = encodeURIComponent, t = shareText();
  $('shX').href = `https://twitter.com/intent/tweet?text=${e(t)}&url=${e(SHARE_URL)}`; $('shLine').href = `https://line.me/R/msg/text/?${e(t + ' ' + SHARE_URL)}`; $('shFb').href = `https://www.facebook.com/sharer/sharer.php?u=${e(SHARE_URL)}&hashtag=${e('#techgym')}`;
  // web-only:end
  $('shNative').hidden = !NATIVE && !navigator.share;
  $('log').replaceChildren(...G.log.map(L => {
    const li = document.createElement('li'); li.className = 'g' + L.g; li.innerHTML = `<img src="images/${L.id}.jpg" alt="" loading="lazy" width="72" height="72"><div><p class="lh"><b></b><span></span></p><p class="nm"></p><p class="cl"></p></div>`;
    const [b, d] = li.querySelectorAll('.lh > *'); b.textContent = gradeName(L.g); d.textContent = fmtDeg(L.err); li.querySelector('.nm').textContent = nameOf(L.id) + (L.boss ? ` · ${tr('boss')}` : ''); li.querySelector('.cl').textContent = clueOf(L.id); return li;
  }));
}
function cell(k, v, c) { const d = document.createElement('div'); d.className = c; const a = document.createElement('small'), b = document.createElement('b'); a.textContent = k; b.textContent = fmtInt(v); d.append(a, b); return d; }

function dropNext() { const r = G.round; if (r && r.next && r.next.keep && r.next.keep !== S.keep) { r.next.keep.dispose(); r.next.keep = null; } }
function goTitle() {
  dropNext(); clearRedo(); $('redo').hidden = true; Object.assign(G, { mode: 'title', paused: false, round: null, sched: null, vel: 0, dragging: false, keyDir: 0, redo: null });
  $('pauseMenu').hidden = $('endPanel').hidden = true; $('titlePanel').hidden = false; stage.classList.add('title'); stage.classList.remove('bossMode', 'end'); clearFx(); chip(''); clue(); S.marker.visible = false; titleT = 99; snd.resume(); updateBanner();
}
function pause() { if (G.mode !== 'play' || G.paused || G.redo) return; G.paused = true; G.dragging = false; G.keyDir = 0; stage.classList.remove('dragging'); snd.suspend(); $('pauseMenu').hidden = false; updateBanner(); }
const resume = () => { if (G.paused) withAd(async () => { await snd.resume(); $('pauseMenu').hidden = true; G.paused = false; }); };

// ---------------- 広告（アプリ版だけ） ----------------
window.AdAudio = { suspend: () => snd.suspend(), resume: () => { if (!document.hidden && !G.paused && !G.redo) snd.resume(); } }; // ads.js が広告の前後に呼ぶ
const updateBanner = () => Ads.setBanner(NATIVE && !adBusy && (howtoOpen || G.mode !== 'play' || G.paused)); // プレイ中は出さない
async function withAd(next) { // 始める・もう一度・再開・タイトルへ戻るときに全画面広告をはさむ
  if (adBusy) return;
  if (Ads.available) { adBusy = true; updateBanner(); try { await Ads.showInterstitial(2500); } catch (e) { /* 出せなくても続ける */ } adBusy = false; }
  await next(); updateBanner();
}
// BAD のあと、広告を最後まで見ればその城をやり直せる（1 ゲーム 5 回まで）
const REDO_MAX = 5, REDO_WAIT = 7;
let redoTimers = [];
function clearRedo() { redoTimers.forEach(clearTimeout); redoTimers = []; }
const canRedo = () => NATIVE && Ads.canReward && G.redos < REDO_MAX;
function askRedo(r) { // ここで時計が止まり、瓦の落ちた城を残したまま待つ
  G.redo = { r }; snd.suspend();
  redoTimers.push(setTimeout(() => {
    if (G.redo?.r !== r) return;
    $('redoNote').textContent = tr('redoNote', { n: fmtInt(REDO_MAX - G.redos) }); $('redoWatch').disabled = false; chip(''); clue(); $('redo').hidden = false;
    const bar = $('redoBar'); bar.style.transition = 'none'; bar.style.transform = 'scaleX(1)'; void bar.offsetWidth; bar.style.transition = `transform ${REDO_WAIT}s linear`; bar.style.transform = 'scaleX(0)';
    redoTimers.push(setTimeout(redoSkip, REDO_WAIT * 1000));
  }, 900));
}
function redoSkip() { if (!G.redo || G.redo.watching) return; clearRedo(); $('redo').hidden = true; G.redo = null; if (!document.hidden) snd.resume(); }
async function redoWatch() {
  const q = G.redo; if (!q || q.watching) return; clearRedo(); q.watching = true; $('redoWatch').disabled = true; $('redoBar').style.transition = 'none';
  const res = await Ads.showRewarded(); q.watching = false; if (res === 'rewarded') await redoRound(q.r); else redoSkip();
}
async function redoRound(r) { // その城の成績を取り消し、同じ城・同じ向きでもう一度
  $('redo').hidden = true; await snd.resume(); G.redos++; G.lives++; G.counts[5]--; G.log.pop(); Object.assign(G, r.snap); hud(); dropNext(); clearFx();
  const q = { ...r, t0: clock + 1.2, free: r.boss, judged: false, grade: 0, keep: null, next: null, last: false, lit: -1, fallT0: 0, godT0: 0, redoAsked: false };
  prepare(q); q.t0 = clock + 1.2; G.redo = null; G.sched = { round: q, idx: -4, time: q.t0 - q.bl }; snd.newMotif(q.n, q.boss); beginRound(q);
}

// ---------------- 入力 ----------------
const canInput = () => G.mode === 'play' && !G.paused && G.round && !G.round.judged && (clock - G.round.t0) / G.round.bl > -0.6;
let lastX = 0, lastT = 0, lastMove = 0;
stage.addEventListener('pointerdown', e => {
  if (e.target.closest('button,a,select,.panel') || !canInput()) return;
  G.dragging = true; stage.classList.add('dragging'); try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  lastX = e.clientX; lastT = lastMove = performance.now();
  if (Math.abs(G.vel) > 0.5) { snd.play('grab'); vibe(20); }
  G.vel = 0; G.round.free = false;
});
stage.addEventListener('pointermove', e => {
  if (!G.dragging) return; if (!canInput()) { G.dragging = false; return; }
  const t = performance.now(), dx = e.clientX - lastX, k = TAU / (Math.min(W, 900) * 1.15), dt = (t - lastT) / 1000;
  G.theta += dx * k; if (dt > 0) G.vel = G.vel * 0.5 + 0.5 * dx * k / dt; lastX = e.clientX; lastT = t; if (dx) lastMove = t;
});
const release = () => {
  if (!G.dragging) return; G.dragging = false; stage.classList.remove('dragging');
  if (performance.now() - lastMove > 70) G.vel = 0; G.vel = Math.max(-25, Math.min(25, G.vel)); if (Math.abs(G.vel) > 3) snd.play('whoosh', Math.min(1, Math.abs(G.vel) / 9));
};
stage.addEventListener('pointerup', release); stage.addEventListener('pointercancel', release);
window.addEventListener('keydown', e => {
  if (e.target.tagName === 'SELECT') return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); if (canInput()) { G.keyDir = e.key === 'ArrowLeft' ? -1 : 1; G.keySlow = e.shiftKey; G.vel = 0; G.round.free = false; } }
  else if (e.key === 'Shift') G.keySlow = true;
  else if (/^(Escape|p)$/i.test(e.key) && G.mode === 'play') { e.preventDefault(); G.paused ? resume() : pause(); }
});
window.addEventListener('keyup', e => { if (e.key.startsWith('Arrow')) G.keyDir = 0; if (e.key === 'Shift') G.keySlow = false; });

// 音はボタンを押したその場で解錠する（広告のあとでは、ブラウザが許さないことがある）
const begin = relax => { snd.unlock(); withAd(() => startGame(relax)); };
$('startBtn').addEventListener('click', () => begin(false)); $('relaxBtn').addEventListener('click', () => begin(true)); $('againBtn').addEventListener('click', () => begin());
$('endTitle').addEventListener('click', () => withAd(goTitle)); $('pauseTitle').addEventListener('click', () => withAd(goTitle)); $('redoWatch').addEventListener('click', redoWatch); $('redoNext').addEventListener('click', redoSkip); $('pauseResume').addEventListener('click', resume); $('pauseBtn').addEventListener('click', pause);
$('sndBtn').addEventListener('click', () => { snd.setMuted(!snd.muted); store.set('muted', snd.muted ? 1 : 0); $('sndBtn').classList.toggle('off', snd.muted); $('sndBtn').setAttribute('aria-pressed', String(!snd.muted)); });
$('lang').addEventListener('change', async e => { await setLang(e.target.value); refresh(); });
// web-only:start
$('copyBtn').addEventListener('click', async () => { try { await navigator.clipboard.writeText(`${shareText()} ${SHARE_URL}`); $('copyBtn').textContent = tr('copied'); } catch (e) { $('copyBtn').textContent = '×'; } setTimeout(() => { $('copyBtn').textContent = tr('copy'); }, 1600); });
// web-only:end
$('shNative').addEventListener('click', () => { const o = { title: tr('title'), text: shareText(), url: SHARE_URL }; (plugin('Share') ? plugin('Share').share({ ...o, dialogTitle: tr('share') }) : navigator.share(o)).catch(() => {}); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.mode === 'play' && !adBusy && !Ads.showing) pause(); snd.suspend(); } else if (!G.paused && !G.redo && !adBusy && !Ads.showing) snd.resume(); });

// アプリの戻るボタン：プレイ中は一時停止、一時停止中は再開、遊び方は閉じる、それ以外は終了
plugin('App')?.addListener('backButton', () => {
  if (adBusy || Ads.showing) return;
  if (howtoOpen) closeHowto('top'); else if (G.mode !== 'play') plugin('App').exitApp(); else if (G.redo) redoSkip(); else if (G.paused) resume(); else pause();
});
// アプリでは遊び方をゲームに重ねて開く（ページを移ると広告の準備をやり直すことになるため）
if (NATIVE) $('howtoLink').addEventListener('click', e => { e.preventDefault(); howtoOpen = true; $('howtoFrame').src = `howto.html?lang=${lang}&embed=1`; $('howtoLayer').hidden = false; updateBanner(); });
async function closeHowto(action, l) {
  if (!howtoOpen) return; howtoOpen = false; $('howtoLayer').hidden = true; $('howtoFrame').src = 'about:blank'; if (l && l !== lang) { await setLang(l); refresh(); }
  if (action === 'play') begin(false); else withAd(() => {});
}
window.addEventListener('message', e => { if (e.source === $('howtoFrame').contentWindow && e.data?.howto) closeHowto(e.data.howto, e.data.lang); });
if (NATIVE) {
  $('legal').hidden = false; $('buildInfo').textContent = window.APP_VERSION || ''; $('shNative').setAttribute('data-i18n', 'share');
  Ads.initDone.then(() => { $('adPrivacy').hidden = !Ads.privacyOptionsRequired; updateBanner(); }); $('adPrivacy').addEventListener('click', () => Ads.showPrivacyOptions());
}

// 重い台を回す手ごたえ（ゴロゴロという音と、約 15° ごとの振動）
const vibe = ms => { const H = plugin('Haptics'); if (H) { H.impact({ style: ms > 40 ? 'HEAVY' : ms > 10 ? 'MEDIUM' : 'LIGHT' }).catch(() => {}); return; } if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* ignore */ } };
let feel = 0, feelT = 0;
function spinFeel(w, dt) {
  if (snd.ac) snd.setRumble(w); const sp = Math.abs(w); if (sp < 0.8) { feel = 0; return; }
  feel += sp * dt; const t = performance.now(); if (feel > 0.26 && t - feelT > 60) { feel = 0; feelT = t; vibe(7); }
}

// ---------------- メインループ ----------------
let W = 800, H = 600;
const fitStage = () => { W = stage.clientWidth || 800; H = stage.clientHeight || 600; S.resize(W, H); };
new ResizeObserver(fitStage).observe(stage); fitStage();

function music() {
  const q = G.sched; if (!q) return; let guard = 0;
  while (q.time < clock + 0.15 && guard++ < 64) {
    snd.step(q.round, q.idx, audioAt(q.time)); q.idx++;
    if (q.idx >= (q.round.P + 3) * 4) { const nx = ensureNext(q.round); if (!nx) { G.sched = null; return; } q.round = nx; q.idx = -4; snd.newMotif(nx.n, nx.boss); q.time = nx.t0 - nx.bl; }
    else q.time = q.round.t0 + q.idx * q.round.bl / 4;
  }
}
let prev = performance.now(), titleT = 99, first = true, prevA = 0, acc = 0;
function frame(t) {
  requestAnimationFrame(frame);
  const real = (t - prev) / 1000; if (G.mode !== 'play' && LOW && real < 0.03) return; // タイトルと結果画面では 30fps にして電池を節約
  prev = t; const dt = Math.min(0.25, Math.max(0, real));
  if (running()) clock += dt; else if (G.mode === 'play') { S.render(false); return; }
  shift(dt); if (G.mode === 'play') { music(); play(dt); } else idle(dt);
  S.updateCamera(target(), 1 - Math.exp(-dt * 4));
  const a = S.spin.rotation.y, w = dt > 0 ? wrap(a - prevA) / dt : 0; prevA = a;
  spinFeel(G.mode === 'play' && G.round && !G.round.judged && clock > G.round.t0 - G.round.bl * 0.9 ? w : 0, dt);
  S.render(G.mode === 'play');
}
// タイトルでは、文字とボタンの上（横長なら横）に城が見えるようにずらす
function target() { const f = S.frameTarget(W, H); if (G.mode === 'title') { f.dist *= W > H ? 1.05 : 1.15; f.y -= W > H ? 0 : 0.68; } return f; }
let side = 0; // 横長のタイトルでは、城を文字と反対側へ寄せる
function shift(dt) {
  const to = G.mode === 'title' && W > H ? (document.documentElement.dir === 'rtl' ? 0.17 : -0.17) : 0; if (first) side = to;
  side += (to - side) * (1 - Math.exp(-dt * 5)); if (Math.abs(side) < 0.001 && !to) { if (S.camera.view) S.camera.clearViewOffset(); } else S.camera.setViewOffset(W, H, side * W, 0, W, H);
}
function idle(dt) {
  if (titleT > 12) { const s = first ? 'spring' : pick(['spring', 'spring', 'summer', 'autumn', 'winter']); S.setTime(first ? 'day' : pick(['day', 'dawn', 'dusk', 'night'])); S.setWeather(first ? 'clear' : pick(s === 'winter' ? ['snow', 'clear'] : ['clear', 'clear', 'cloudy', 'fog'])); S.setKeep(buildKeep(first ? 'himeji' : pick(IDS), s)); S.spin.rotation.y = -0.6; titleT = 0; if (first) { S.snapCamera(target()); first = false; } }
  titleT += dt; S.carrier.position.x = 0; S.spin.rotation.y += dt * 0.25;
}
function play(dt) {
  const r = G.round; if (!r) return; const b = (clock - r.t0) / r.bl, out = r.P + 2.25;
  S.carrier.position.x = b < 0 ? 4.5 * (1 - ease(b + 1)) : b < out ? 0 : -4.5 * ease((b - out) / 0.75);
  if (b < 0 || b > out) S.roll(-7 * dt);
  if (!r.judged && b > -1) {
    if (G.keyDir) { G.theta += G.keyDir * (G.keySlow ? 0.35 : 1.6) * dt; G.vel = 0; }
    else if (!G.dragging) { const f = r.free ? 0.12 : 4.5; G.theta += G.vel * (1 - Math.exp(-f * dt)) / f; G.vel *= Math.exp(-f * dt); if (Math.abs(G.vel) < 0.01) G.vel = 0; }
  }
  if (r.judged && r.grade >= 3) G.theta = r.from + (r.to - r.from) * ease(((clock - r.judgeT) / r.bl - 0.5) / 1.1);
  S.spin.rotation.y = G.theta + r.offset;
  if (!r.judged && b >= 0) {
    $('gaugeFill').style.transform = `scaleX(${Math.max(0, 1 - b / r.P)})`; const lit = Math.min(r.P, Math.floor(b));
    if (lit !== r.lit) { r.lit = lit; $('beats').querySelectorAll('i').forEach((el, i) => el.classList.toggle('on', i < lit)); if (r.boss && lit === 1) chip(''); }
    if (b >= r.P) judge();
  }
  if (r.godT0) { const g = clock - r.godT0; r.keep.setGlow(g > 2.6 ? 0 : 0.8 * Math.min(1, g * 4) * (1 - g / 2.6)); if (g > 2.6) r.godT0 = 0; }
  if (r.grade === 5 && !r.redoAsked && b >= r.P + 2.1 && canRedo()) { r.redoAsked = true; askRedo(r); return; }
  if (r.fallT0) r.keep.updateFall(clock - r.fallT0);
  if (b >= r.P + 1.6 && !r.last) { const nx = ensureNext(r); if (nx && !nx.keep) prepare(nx); }
  if (b >= r.P + 2.6) { chip(''); clue(); }
  if (b >= r.P + 3) { if (r.last) { endGame(); return; } const nx = ensureNext(r); prepare(nx); beginRound(nx); }
}

// ---------------- 起動 ----------------
if (store.get('muted') === '1') { snd.muted = true; $('sndBtn').setAttribute('aria-pressed', 'false'); }
await setLang(lang, false); refresh();
requestAnimationFrame(frame);
await new Promise(r => setTimeout(r, 60)); S.warm(); // 素材と空をすべて用意し、プレイ中に止まらないようにする
await loaded; $('loadBar').hidden = true; $('menu').hidden = false;
// web-only:start
if (/[?&]debug\b/.test(location.search)) window.__t = { G, S, snd, judge, endGame, askRedo, get clock() { return clock; } }; // 確認用
// web-only:end

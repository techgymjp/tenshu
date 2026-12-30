// ストアの掲載文を作る：言語ごとの紹介文（store-copy.mjs）＋ゲーム内の文言（遊び方・城の一覧）
//   node scripts/store-text.mjs
import fs from 'fs';
const root = new URL('..', import.meta.url).pathname;
const data = async f => import('data:text/javascript;base64,' + Buffer.from(fs.readFileSync(root + f)).toString('base64'));
const I = fs.readFileSync(root + 'i18n.js', 'utf8');
const KEYS = new Function('return ' + /const KEYS = (\([\s\S]*?\)\.split\(' '\));/.exec(I)[1])();
const LATIN = /const LATIN = '([^']+)'/.exec(I)[1].split('/');
export const CODE = { ja: 'ja-JP', en: 'en-US', es: 'es-ES', pt: 'pt-BR', de: 'de-DE', fr: 'fr-FR', it: 'it-IT', ko: 'ko-KR', 'zh-TW': 'zh-TW', id: 'id', ru: 'ru-RU', vi: 'vi', tr: 'tr-TR', th: 'th', ar: 'ar', hi: 'hi-IN', bn: 'bn-BD', ur: 'ur', sw: 'sw', ta: 'ta-IN' };
export async function game(l) {
  const L = (await data(`lang/${l}.js`)).default.trim().split('\n').map(s => s.trim()), n = KEYS.length, D = {};
  KEYS.forEach((k, i) => { D[k] = L[i]; });
  const nm = L[n] === '-' ? LATIN : L[n].split('/'); D.names = nm.map(x => D.castle.replace('{n}', x)); D.clues = L.slice(n + 1); return D;
}
const li = a => a.map(x => '- ' + x).join('\n');
const MAX = 4000;
// 周辺キーワードの段落をすべて入れ、残りの字数に入るだけ城の見分け方を書く（入らない城は名前だけ並べる）。最後の余りは fill の文で埋める
export function full(D, c, a = {}) {
  const h = (t, b) => `■ ${t}\n${b}`, N = D.names.length, T = a.t || [], extra = []; for (let i = 0; i < T.length; i += 2) extra.push(h(T[i], T[i + 1]));
  const make = (k, fill) => [c.intro, h(D.how, D.goal + '\n' + li([D.c1, D.c2, D.c3])), h(D.frontT, D.front), c.season, ...extra,
    h(`${D.listT} (${N})`, li([...D.names.slice(0, k).map((x, i) => `${x}: ${D.clues[i]}`), ...(k < N ? [D.names.slice(k).join(' / ')] : [])]) + '\n' + D.note),
    h(D.judgeT, li([`${D.god}: ${D.godS}`, `PERFECT: ${D.perfS}`, `GOOD: ${D.goodS}`, `NOT BAD: ${D.nbS}`, `BAD: ${D.badS}`]) + '\n' + D.life),
    h(D.boss, D.bossX), h(D.relax, D.relaxX), h(D.ranks.split('/').at(-1), D.ranks.split('/').join(' → ')), c.more, ...(fill.length ? [fill.join('\n')] : []), c.end].filter(Boolean).join('\n\n');
  let k = N; while (k > 0 && make(k, []).length > MAX) k--;
  const f = []; for (const x of a.fill || []) if (make(k, [...f, x]).length <= MAX) f.push(x);
  return Object.assign(new String(make(k, f)), { k, f: f.length });
}
const copy = fs.existsSync(root + 'scripts/store-copy.mjs') ? (await import('./store-copy.mjs')).default : {};
const aso = (await import('./store-aso.mjs')).default;
const out = {}, bad = []; const len = s => [...s].length;
for (const l of Object.keys(CODE)) {
  const c = copy[l] || {}, r = full(await game(l), c, aso[l]), f = String(r);
  const o = out[CODE[l]] = { title: c.title, short: c.short, full: f }, n = [len(o.title), len(o.short), f.length]; console.log(CODE[l], ...n, `見分け方 ${r.k} 城、足した文 ${r.f}`);
  if (n[0] > 30 || n[1] > 80 || n[2] < 3900 || n[2] > MAX) bad.push(CODE[l] + ' ' + n);
}
{ fs.writeFileSync(root + 'docs/store/listings/listings.json', JSON.stringify(out, null, 1) + '\n'); if (bad.length) { console.log('長さが範囲外:', bad.join(' / ')); process.exitCode = 1; } }

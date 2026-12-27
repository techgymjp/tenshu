// 20 言語。文言は lang/<言語>.js にあり、使う言語だけを読み込む
import { IDS } from './castles.js';
import { APP_KEYS, APP_TEXT } from './lang/app-text.js';
export const LANGS = { ja: '日本語', en: 'English', es: 'Español', pt: 'Português', de: 'Deutsch', fr: 'Français', it: 'Italiano', ko: '한국어', 'zh-TW': '繁體中文', id: 'Bahasa Indonesia', ru: 'Русский', vi: 'Tiếng Việt', tr: 'Türkçe', th: 'ไทย', ar: 'العربية', hi: 'हिन्दी', bn: 'বাংলা', ur: 'اردو', sw: 'Kiswahili', ta: 'தமிழ்' };
const RTL = ['ar', 'ur'];
const KEYS = ('title catch start relax relaxNote how score combo lives loading paused resume toTitle again best maxCombo share more copy copied level boss god godS perfS goodS nbS badS ranks end log shareText ' +
  'goalT goal ctrlT c1 c2 c3 pc frontT front judgeT bossX relaxX life listT note castle').split(' ');
const LATIN = 'Himeji/Matsumoto/Osaka/Aizu-Wakamatsu/Inuyama/Hirosaki/Hikone/Matsue/Bitchu-Matsuyama/Marugame/Uwajima/Maruoka/Nagoya/Kumamoto/Okayama/Fukuyama/Kochi/Matsuyama/Kokura/Shuri/Shimabara/Edo/Azuchi';

function norm(l) {
  const k = String(l || '').toLowerCase().replace('_', '-');
  if (k.startsWith('zh')) return 'zh-TW';
  const two = k.slice(0, 2); return two in LANGS ? two : null;
}
function detect() {
  try {
    const q = norm(new URLSearchParams(location.search).get('lang')); if (q) return q;
    const s = localStorage.getItem('tenshu-lang'); if (s in LANGS) return s;
  } catch (e) { /* 保存領域が使えない */ }
  for (const l of navigator.languages || [navigator.language]) { const k = norm(l); if (k) return k; }
  return 'en';
}
export let lang = detect();
let D = {};
// 1 行に 1 つ。順番は KEYS、そのあとに城の名前（/ 区切り、- なら英字名）、城ごとの手がかり
export function parse(text) {
  const L = text.trim().split('\n').map(s => s.trim()), o = {}, n = KEYS.length;
  KEYS.forEach((k, i) => { o[k] = L[i]; });
  o.ranks = o.ranks.split('/').map(s => s.trim());
  const names = (L[n] === '-' ? LATIN : L[n]).split('/').map(s => s.trim());
  o.names = {}; o.clues = {}; IDS.forEach((id, i) => { o.names[id] = o.castle.replace('{n}', names[i]); o.clues[id] = L[n + 1 + i]; });
  o.lines = L.length; o.count = names.length;
  return o;
}
export async function setLang(l, save = true) {
  if (!(l in LANGS)) l = 'en';
  try { D = parse((await import(`./lang/${l}.js`)).default); } catch (e) { if (l === 'en') throw e; return setLang('en', false); }
  APP_KEYS.forEach((k, j) => { D[k] = APP_TEXT[l][j]; });
  lang = l; document.documentElement.lang = l; document.documentElement.dir = RTL.includes(l) ? 'rtl' : 'ltr';
  if (save) try { localStorage.setItem('tenshu-lang', l); } catch (e) { /* ignore */ }
}
export const tr = (k, v) => { const s = D[k]; return v && typeof s === 'string' ? s.replace(/\{(\w+)\}/g, (_, q) => (q in v ? v[q] : '')) : s; };
export const nameOf = id => D.names[id];
export const clueOf = id => D.clues[id];
const loc = () => (['ar', 'ur'].includes(lang) ? lang + '-u-nu-latn' : lang);
export const fmtDeg = d => new Intl.NumberFormat(loc(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(d) + '°';
export const fmtInt = n => new Intl.NumberFormat(loc()).format(n);
export function applyI18n() {
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = tr(el.dataset.i18n) || ''; });
  const s = document.getElementById('lang'); if (!s.options.length) for (const [k, v] of Object.entries(LANGS)) s.add(new Option(v, k)); s.value = lang;
}

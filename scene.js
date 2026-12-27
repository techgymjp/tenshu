// 城の素材（手続き生成テクスチャ）と、本丸の広場・空・光・カメラ（three.js）
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/addons/environments/RoomEnvironment.js';
import { Builder, buildCastle, tree, rand, pick, TAU } from './builder.js';
import { buildLantern } from './lantern.js';
import { CASTLES } from './castles.js';

// スマホ・タブレットでは軽い描画にする（瓦の立体、背景のぼかしを省き、解像度と影を下げる）
const force = /[?&]q=(low|high)\b/.exec(location.search)?.[1];
export const LOW = force ? force === 'low' : matchMedia('(pointer:coarse)').matches || Math.min(screen.width, screen.height) < 700;

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const grey = l => `hsl(0,0%,${Math.max(0, Math.min(100, l))}%)`;
const SZ = LOW ? 256 : 512;

function ctex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d', { willReadFrequently: !!o.read }), w, h);
  const t = new THREE.CanvasTexture(c);
  if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = LOW ? 2 : 8;
  return t;
}
// 明るさを高さとみなして法線マップを作る
function nmap(t, k) {
  const src = t.image, w = src.width, h = src.height, d = src.getContext('2d').getImageData(0, 0, w, h).data, H = (x, y) => d[(((y + h) % h) * w + (x + w) % w) * 4] / 255;
  const r = ctex(w, h, g => {
    const o = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const nx = -(H(x + 1, y) - H(x - 1, y)) * k, ny = (H(x, y + 1) - H(x, y - 1)) * k, l = 127.5 / Math.hypot(nx, ny, 1), j = (y * w + x) * 4;
      o.data[j] = nx * l + 127.5; o.data[j + 1] = ny * l + 127.5; o.data[j + 2] = l + 127.5; o.data[j + 3] = 255;
    }
    g.putImageData(o, 0, 0);
  }, { srgb: false });
  return r;
}
const noise = (g, w, h, n, a, s = [1, 4], cols = ['#000', '#fff']) => { for (let i = 0; i < n; i++) { g.globalAlpha = rand(0, a); g.fillStyle = pick(cols); g.fillRect(rand(0, w), rand(0, h), rand(...s), rand(...s)); } g.globalAlpha = 1; };

const DRAW = {
  tile: (g, w, h) => { // 本瓦葺き：平瓦の段と丸瓦の列（横 4 列・縦 8 段）
    for (let x = 0; x < w; x++) { const p = (x / w * 4) % 1, r = Math.abs(p - 0.5) * 2; g.fillStyle = grey(r < 0.46 ? 62 + 34 * Math.sqrt(1 - (r / 0.46) ** 2) : 46 + 14 * (r - 0.46)); g.fillRect(x, 0, 1, h); }
    for (let i = 0; i < 8; i++) { const y = i * h / 8; g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(0, y, w, h / 90); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(0, y + h / 80, w, h / 90); for (let j = 0; j < 4; j++) { g.fillStyle = `rgba(${pick(['0,0,0', '255,255,255'])},${rand(0, 0.12)})`; g.fillRect(j * w / 4, y, w / 4, h / 8); } }
    noise(g, w, h, 900, 0.12);
  },
  board: (g, w, h) => { g.fillStyle = '#7a5a3c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) { g.fillStyle = `hsl(28,${rand(25, 38)}%,${rand(28, 44)}%)`; g.fillRect(0, i * h / 12, w, h / 12 - 2); } noise(g, w, h, 700, 0.2, [1, 10]); },
  snowroof: (g, w, h) => { DRAW.tile(g, w, h); g.globalAlpha = 0.5; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; for (let i = 0; i < 4; i++) { const gr = g.createLinearGradient(i * w / 4, 0, (i + 1) * w / 4, 0); gr.addColorStop(0, 'rgba(90,110,140,.35)'); gr.addColorStop(0.5, 'rgba(255,255,255,.2)'); gr.addColorStop(1, 'rgba(90,110,140,.35)'); g.fillStyle = gr; g.fillRect(i * w / 4, 0, w / 4, h); } },
  stone: (g, w, h) => { // 石垣：大小の石を噛み合わせ、すき間に小石
    g.fillStyle = '#26241f'; g.fillRect(0, 0, w, h);
    const rows = 7, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const xs = [0]; while (xs[xs.length - 1] < w - w * 0.13) xs.push(xs[xs.length - 1] + rand(0.1, 0.24) * w); xs[xs.length - 1] = w; const j = xs.map(() => rand(-0.02, 0.02) * w); j[j.length - 1] = j[0];
      for (let i = 0; i < xs.length - 1; i++) for (const ox of [0, i === 0 ? w : -w]) {
        const a = xs[i] + ox, b = xs[i + 1] + ox, y = r * rh, l = rand(42, 66), hue = rand(28, 50), k = 0.012 * w;
        const P = [[a + k + j[i], y + k * rand(0.6, 1.6)], [(a + b) / 2, y + k * rand(0.2, 1)], [b - k + j[i + 1], y + k * rand(0.6, 1.6)], [b - k * rand(0.6, 1.4) - j[i + 1] * 0.5, y + rh * 0.55], [b - k - j[i + 1], y + rh - k * rand(0.6, 1.8)], [(a + b) / 2, y + rh - k * rand(0.2, 1)], [a + k - j[i], y + rh - k * rand(0.6, 1.8)], [a + k * rand(0.6, 1.4) + j[i] * 0.5, y + rh * 0.5]];
        g.beginPath(); P.forEach((p, q) => (q ? g.lineTo(...p) : g.moveTo(...p))); g.closePath();
        const gr = g.createLinearGradient(0, y, 0, y + rh); gr.addColorStop(0, `hsl(${hue},9%,${l + 10}%)`); gr.addColorStop(0.7, `hsl(${hue},9%,${l}%)`); gr.addColorStop(1, `hsl(${hue},10%,${l - 17}%)`);
        g.fillStyle = gr; g.fill(); g.lineJoin = 'round'; g.lineWidth = w / 170; g.strokeStyle = `hsl(${hue},8%,${l - 12}%)`; g.stroke();
      }
    }
    noise(g, w, h, 2600, 0.22, [1, 5], ['#000', '#fff', '#5d6b43', '#8a8a78']);
  },
  granite: (g, w, h) => { g.fillStyle = '#aaa69c'; g.fillRect(0, 0, w, h); noise(g, w, h, 3000, 0.25, [1, 4]); },
  plaster: (g, w, h) => { g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, w, h); noise(g, w, h, 160, 0.03, [10, 70], ['#9a8f78', '#fff']); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(110,100,82,${rand(0.01, 0.05)})`; g.fillRect(rand(0, w), rand(0, h), rand(1, 5), rand(30, 160)); } },
  plank: (g, w, h) => { // 下見板：横板の重なりと縦の押縁
    for (let i = 0; i < 10; i++) { const y = i * h / 10, l = rand(17, 24), gr = g.createLinearGradient(0, y, 0, y + h / 10); gr.addColorStop(0, grey(l * 0.4)); gr.addColorStop(0.16, grey(l)); gr.addColorStop(1, grey(l + 7)); g.fillStyle = gr; g.fillRect(0, y, w, h / 10); }
    for (let i = 0; i < 5; i++) { g.fillStyle = grey(9); g.fillRect(i * w / 5 + w * 0.028, 0, w * 0.012, h); g.fillStyle = grey(31); g.fillRect(i * w / 5, 0, w * 0.028, h); }
    noise(g, w, h, 900, 0.14, [1, 14]);
  },
  iron: (g, w, h) => { g.fillStyle = '#0c0d0f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) { const l = rand(15, 22); g.fillStyle = `hsl(215,8%,${l}%)`; g.fillRect(i * w / 12 + 1, j * h / 2 + 1, w / 12 - 2, h / 2 - 2); g.fillStyle = grey(l + 18); for (const y of [0.06, 0.5, 0.94]) g.fillRect(i * w / 12 + w / 24 - 1, (j + y) * h / 2, 3, 3); } },
  copper: (g, w, h) => { g.fillStyle = '#23302e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { g.fillStyle = `hsl(168,${rand(14, 24)}%,${rand(17, 25)}%)`; g.fillRect(i * w / 6 + 2, j * h / 6 + 2, w / 6 - 4, h / 6 - 4); } noise(g, w, h, 800, 0.15); },
  wood: (g, w, h) => { g.fillStyle = '#6d4c31'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = `hsl(26,${rand(28, 40)}%,${rand(24, 36)}%)`; g.fillRect(i * w / 8, 0, w / 8 - 2, h); } for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(20,10,4,${rand(0.04, 0.22)})`; g.fillRect(rand(0, w), rand(0, h), rand(1, 2), rand(20, 160)); } },
  shoji: (g, w, h) => { g.fillStyle = '#efe6cf'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a3322'; for (let i = 0; i <= 3; i++) g.fillRect(i * (w - 8) / 3, 0, 8, h); for (let i = 0; i <= 5; i++) g.fillRect(0, i * (h - 6) / 5, w, 6); },
  rafters: (g, w, h) => { g.fillStyle = '#d9d4c6'; g.fillRect(0, 0, w, h); g.fillStyle = '#8f8a7d'; g.fillRect(0, 0, w * 0.45, h); },
  raftersW: (g, w, h) => { g.fillStyle = '#5b3f29'; g.fillRect(0, 0, w, h); g.fillStyle = '#2c1c11'; g.fillRect(0, 0, w * 0.45, h); },
  leaf: (g, w, h) => { for (let i = 0; i < 90; i++) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * w * 0.43; g.fillStyle = grey(rand(62, 100)); g.beginPath(); g.ellipse(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, w * rand(0.03, 0.065), w * rand(0.018, 0.035), rand(0, TAU), 0, TAU); g.fill(); } },
  gravel: (g, w, h) => { g.fillStyle = '#b3a88f'; g.fillRect(0, 0, w, h); noise(g, w, h, 9000, 0.35, [1, 4], ['#6d6450', '#e6dcc4', '#8f8770', '#fff8e6']); },
  grass: (g, w, h) => { g.fillStyle = '#66743f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { g.strokeStyle = `hsla(${rand(68, 100)},${rand(20, 36)}%,${rand(20, 44)}%,.6)`; const x = rand(0, w), y = rand(0, h); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rand(-3, 3), y - rand(3, 9)); g.stroke(); } }
};
const TX = {}, NM = {};
const tex = (n, o) => TX[n] || (TX[n] = ctex(SZ, SZ, DRAW[n], { read: true, ...o }));
const nrm = (n, k) => NM[n] || (NM[n] = nmap(tex(n), k));

// 素材は城のあいだで使い回す（毎回シェーダーを作り直して止まらないように）
const MATS = {};
let roofC = '#777';
const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85, metalness: 0, envMapIntensity: 0.28, ...o });
// 汚れ・色むら・苔。城の座標から計算するので、同じ模様がくり返さない
const NOISE = `varying vec3 vP;
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1)),f.x),f.y),f.z); }`;
const WEAR = {
  plaster: 'diffuseColor.rgb *= vec3(1.) - vec3(.13,.16,.21)*smoothstep(.42,.9,n3(vP*vec3(5.,.45,5.))) - vec3(.08,.10,.14)*smoothstep(.35,.85,n3(vP*.8));',
  stone: 'diffuseColor.rgb *= .70+.52*n3(vP*.9); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.66,.82,.46), smoothstep(.5,.8,n3(vP*2.6))*smoothstep(2.4,.0,vP.y)*.8);',
  lantern: 'diffuseColor.rgb *= .76+.42*n3(vP*7.); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.60,.80,.40), smoothstep(.52,.82,n3(vP*5.+3.))*.75);',
  roof: 'diffuseColor.rgb *= (.84+.28*h3(floor(vP*vec3(2.9,3.,2.9)+.013)))*(.84+.32*n3(vP*.7));',
  wood: 'diffuseColor.rgb *= .74+.5*n3(vP*vec3(3.,.5,3.));'
};
const worn = (kind, m) => {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE).replace('#include <color_fragment>', '#include <color_fragment>\n' + WEAR[kind]);
  };
  m.customProgramCacheKey = () => 'worn-' + kind; return m;
};
const NS = k => new THREE.Vector2(k, k);
const MK = {
  roof: () => worn('roof', std({ map: tex('tile'), normalMap: nrm('tile', 2.4), normalScale: NS(LOW ? 1 : 0.5), roughness: 0.6 })),
  roofBare: () => std({ map: tex('board') }), roofSnow: () => worn('plaster', std({ map: tex('snowroof'), roughness: 0.95 })),
  rib: () => worn('roof', std({ roughness: 0.55 })), ridge: () => worn('roof', std({ roughness: 0.6 })),
  eave: () => std({ color: '#c9c6bd' }), soffit: () => std({ map: tex('rafters') }), soffitW: () => std({ map: tex('raftersW') }),
  stone: () => worn('stone', std({ map: tex('stone'), normalMap: nrm('stone', 3), roughness: 0.95 })), stoneL: () => worn('stone', std({ map: tex('stone'), color: '#fff2dc', roughness: 0.95 })),
  lantern: () => worn('lantern', std({ map: tex('granite'), ...(LOW ? {} : { normalMap: nrm('granite', 1.6) }), color: '#cfcabd', roughness: 0.95 })),
  stoneB: () => worn('stone', std({ map: tex('granite'), color: '#d8d3c6', roughness: 0.95 })), stoneC: () => worn('stone', std({ map: tex('stone'), color: '#e4dfd3', roughness: 0.95 })),
  plaster: () => worn('plaster', std({ map: tex('plaster') })), gface: () => worn('plaster', std({ map: tex('plaster') })), plank: () => worn('wood', std({ map: tex('plank'), normalMap: nrm('plank', 2), roughness: 0.6 })),
  iron: () => std({ map: tex('iron'), roughness: 0.45, metalness: 0.5 }), copper: () => std({ map: tex('copper'), roughness: 0.5, metalness: 0.2 }),
  woodwall: () => worn('wood', std({ map: tex('wood') })), wood: () => worn('wood', std({ map: tex('wood'), color: '#b9a795' })), barW: () => std({ color: '#efece2' }), barD: () => std({ color: '#33271d' }), board: () => std({ color: '#ece8dc' }),
  lacq: () => std({ color: '#141010', roughness: 0.28 }), red: () => worn('wood', std({ color: '#b3301e', roughness: 0.5 })), redwall: () => worn('wood', std({ color: '#a83423', roughness: 0.62 })), goldwall: () => std({ color: '#e0ad3e', roughness: 0.32, metalness: 0.75, envMapIntensity: 1 }),
  gold: () => std({ color: '#f0bd48', roughness: 0.28, metalness: 0.85, envMapIntensity: 1.2 }), dragon: () => std({ color: '#5f9a78', roughness: 0.5 }),
  hole: () => std({ color: '#0d0b09', emissive: '#ffb14a', emissiveIntensity: 0 }), shoji: () => std({ map: tex('shoji'), emissive: '#ffcf86', emissiveMap: tex('shoji'), emissiveIntensity: 0.06 }),
  bark: () => std({ color: '#4d3a2c' }), leaf: () => {
    const m = std({ map: tex('leaf', { clamp: true }), alphaTest: 0.45, envMapIntensity: 0.7 }); // 葉は裏面でも表と同じ明るさに
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;'); };
    return m;
  }
};
// 光が当たると明るく見えるぶん、瓦の色は濃く鮮やかにしておく
const deep = v => { const c = new THREE.Color(v), h = c.getHSL({}, THREE.SRGBColorSpace); return c.setHSL(h.h, Math.min(0.75, h.s * 1.5), h.l * 0.72, THREE.SRGBColorSpace); };
const mat = k => MATS[k] || (MATS[k] = MK[k]());

const SEASONS = { spring: ['sakura'], summer: ['green', 'pine', 'pine'], autumn: ['momiji', 'momiji', 'pine'], winter: ['snow', 'snow'] };
// 季節ごとの色：山と空にかける色、奥の木、地面、舞うもの
const SEA = {
  spring: { hill: ['#fff', '#f3dfe6', '#d8f0b8'], sky: '#fff8fb', tree: '#ffb9cd', gravel: '#ffffff', fx: ['#ffb3c7', '#ffc6d4', '#ffdde6', '#fff0f4'] },
  summer: { hill: ['#e8f4ff', '#c4e6b4', '#a8d67c'], sky: '#e6f1ff', tree: '#5c8c38', gravel: '#ffffff', fx: ['#7fb04a', '#a5cc66', '#5d8f3a'] },
  autumn: { hill: ['#ffeedd', '#ffb676', '#ff9a4c'], sky: '#fff3df', tree: '#d8612a', gravel: '#fff0dc', fx: ['#d8391f', '#ee7a22', '#f4ae35', '#b82a1c'] },
  winter: { hill: ['#ffffff', '#ffffff', '#ffffff'], sky: '#e3e9ef', tree: '#dfe7ee', gravel: '#f4f8ff', fx: ['#ffffff'], snow: 1 }
};
const WEATHER = { // 日ざし・まわりの明るさ・空にかける色・山のかすみ・霧の濃さ・雨・ぬれ具合
  clear: { sun: 1, hemi: 1, sky: '#ffffff', haze: 0, mist: 0, rain: 0, wet: 0 },
  cloudy: { sun: 0.5, hemi: 1.3, sky: '#ccd2d8', haze: 0.25, mist: 0, rain: 0, wet: 0 },
  rain: { sun: 0.32, hemi: 1.3, sky: '#a3aeb8', haze: 0.45, mist: 0.25, rain: 1, wet: 1 },
  fog: { sun: 0.62, hemi: 1.15, sky: '#e2e6e8', haze: 0.72, mist: 0.85, rain: 0, wet: 0.3 },
  snow: { sun: 0.6, hemi: 1.25, sky: '#d6dee6', haze: 0.35, mist: 0.15, rain: 0, wet: 0 }
};
const GROUND = { spring: '#e2e0cc', summer: '#b3bf96', autumn: '#e0d0b0', winter: '#ffffff' };

// ================= 城 =================
export function buildKeep(id, season = pick(Object.keys(SEASONS))) {
  const S = CASTLES[id], T = new Builder(!LOW), snow = season === 'winter';
  // 形のデータは組み立て中に書き足すので、写しを使う
  buildCastle(T, JSON.parse(JSON.stringify(S)));
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y1 = 0;
  for (const B of Object.values(T.b)) for (let i = 0; i < B.p.length; i += 3) { x0 = Math.min(x0, B.p[i]); x1 = Math.max(x1, B.p[i]); y1 = Math.max(y1, B.p[i + 1]); z0 = Math.min(z0, B.p[i + 2]); z1 = Math.max(z1, B.p[i + 2]); }
  // 中心を台の中央へ寄せ、いちばん遠い点が台に収まる大きさに
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; let R = 0;
  for (const B of Object.values(T.b)) for (let i = 0; i < B.p.length; i += 3) R = Math.max(R, Math.hypot(B.p[i] - cx, B.p[i + 2] - cz));
  const k = Math.min(0.77 / R, 1.45 / y1);
  // 木：城の足元を避け、向きの手がかりにならないように散らす
  const foot = [[0, 0, S.tiers[0].w / 2 + S.base.b + 1, S.tiers[0].d / 2 + S.base.b + 1], ...(S.annex || []).map(a => [a.x, a.z, a.s.tiers[0].w / 2 + 1.2, a.s.tiers[0].d / 2 + 1.2])];
  if (S.stairs) foot.push([0, S.tiers[0].d / 2 + 3, S.stairs.w / 2 + 1.8, 5]);
  const free = (x, z) => foot.every(([a, b, w, d]) => Math.abs(x - a) > w || Math.abs(z - b) > d);
  let n = 0; const want = season === 'spring' ? (LOW ? 8 : 14) : LOW ? 5 : 9;
  for (let q = 0; q < 160 && n < want; q++) {
    const a = rand(0, TAU), r = rand(0.5, 0.74) / k, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.min(Math.abs(x), Math.abs(z)) * k < 0.27) continue; // どの面の中央もふさがない
    if (free(x + cx, z + cz)) { tree(T, x + cx, z + cz, pick(SEASONS[season]), rand(0.07, 0.115) / k); n++; }
  }
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  body.scale.setScalar(k); body.position.set(-cx * k, 0.035, -cz * k);
  const meshes = {};
  for (const key of Object.keys(T.b)) {
    const m = new THREE.Mesh(T.geometry(key), mat(key === 'roof' && snow ? 'roofSnow' : key));
    m.castShadow = !['hole', 'shoji', 'soffit', 'soffitW'].includes(key); m.receiveShadow = true; m.userData.key = key; body.add(m); meshes[key] = m;
  }
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.79, 0.8, 0.035, LOW ? 48 : 96), [discSide(), discTop(season), discSide()]);
  disc.position.y = 0.0175; disc.receiveShadow = true; root.add(disc);
  // 落ちる瓦の出どころ（屋根の頂点から選ぶ）
  const rp = T.b.roof.p, FN = LOW ? 110 : 280, fall = [];
  let tiles = null;
  const dm = new THREE.Matrix4(), dq = new THREE.Quaternion(), dv = V(0, 0, 0), ds = V(1, 1, 1), ax = V(0, 0, 0);
  return {
    id, season, content: root, bounds: { maxY: y1 * k + 0.06, minY: -0.02, R: Math.max(0.62, Math.min(0.74, R * k)) },
    activate() { // 台に載せたときに、瓦の色をこの城の色に
      const c = deep(S.roof); if (id === 'himeji') c.lerp(new THREE.Color('#d5dade'), 0.5); // 白鷺城：目地の漆喰で屋根まで白い
      mat('roof').color.copy(c).multiplyScalar(1.25); const sc = c.clone().lerp(new THREE.Color('#ffffff'), 0.3); mat('roofSnow').color.copy(sc); mat('rib').color.copy(snow ? c.clone().lerp(new THREE.Color('#ffffff'), 0.45) : c); mat('ridge').color.copy(snow ? new THREE.Color('#e9eef4') : c.clone().multiplyScalar(0.92)); this.setGlow(0);
    },
    startFall() { // 瓦が全部落ちて、下地の板がむき出しになる
      meshes.roof.material = mat('roofBare'); if (meshes.rib) meshes.rib.visible = false;
      tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.034, 0.008, 0.044), new THREE.MeshStandardMaterial({ color: snow ? '#e9eef4' : deep(S.roof), roughness: 0.6 }), FN);
      tiles.castShadow = !LOW; tiles.frustumCulled = false; root.add(tiles);
      for (let i = 0; i < FN; i++) {
        const j = Math.floor(Math.random() * rp.length / 3) * 3, p = V((rp[j] - cx) * k, rp[j + 1] * k + 0.05, (rp[j + 2] - cz) * k), o = V(p.x, 0, p.z); if (o.length() < 0.01) o.set(rand(-1, 1), 0, rand(-1, 1)); o.normalize();
        fall.push({ p, v: o.multiplyScalar(rand(0.12, 0.5)).setY(rand(0.1, 0.6)), a: V(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), s: rand(3, 12), t: rand(0, 0.5), y: rand(0.04, 0.05) });
      }
    },
    updateFall(t) {
      if (!tiles) return;
      for (let i = 0; i < FN; i++) {
        const f = fall[i], u = Math.max(0, t - f.t), tg = (f.v.y + Math.sqrt(f.v.y * f.v.y + 2 * 3.4 * Math.max(0, f.p.y - f.y))) / 3.4, w = Math.min(u, tg);
        dv.set(f.p.x + f.v.x * w, Math.max(f.y, f.p.y + f.v.y * w - 1.7 * w * w), f.p.z + f.v.z * w);
        dq.setFromAxisAngle(w < tg ? f.a : ax.set(0, 1, 0), f.s * w); dm.compose(dv, dq, ds); tiles.setMatrixAt(i, dm);
      }
      tiles.instanceMatrix.needsUpdate = true;
      const sh = t < 0.7 ? Math.sin(t * 70) * 0.008 * (1 - t / 0.7) : 0; body.position.x = -cx * k + sh; // 揺れる
    },
    setGlow(g) { for (const [key, m] of Object.entries(MATS)) if (key !== 'hole' && key !== 'shoji') { m.emissive.set('#ffb52e'); m.emissiveIntensity = g * 0.4; } },
    dispose() { for (const m of Object.values(meshes)) m.geometry.dispose(); disc.geometry.dispose(); if (tiles) { tiles.geometry.dispose(); tiles.material.dispose(); tiles.dispose(); } }
  };
}
let _side; const discSide = () => _side || (_side = new THREE.MeshStandardMaterial({ color: '#2a1a12', roughness: 0.35 }));
const _top = {};
const discTop = s => _top[s] || (_top[s] = new THREE.MeshStandardMaterial({ roughness: 1, color: GROUND[s], map: s === 'summer' ? tex('grass') : ctex(SZ * 2, SZ * 2, (g, w, h) => {
  if (s === 'winter') { g.fillStyle = '#eef2f6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 240; i++) { const x = rand(0, w), y = rand(0, h), r = rand(8, 60), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, pick(['rgba(255,255,255,.5)', 'rgba(150,175,205,.16)'])); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } return; }
  g.drawImage(tex('grass').image, 0, 0, w, h);
  for (let i = 0; i < 2600; i++) { // 散り積もった花びら・落ち葉（縁ほど多い）
    const q = rand(0, TAU), r = Math.pow(Math.random(), 0.45) * w / 2; g.globalAlpha = rand(0.55, 1); g.fillStyle = pick(SEA[s].fx); g.beginPath(); g.ellipse(w / 2 + Math.cos(q) * r, h / 2 + Math.sin(q) * r, w / rand(170, 300), w / rand(300, 480), rand(0, TAU), 0, TAU); g.fill();
  } g.globalAlpha = 1;
}) }));

// ================= 空と時刻 =================
const TIMES = {
  day: { sky: ['#3f7fc0', '#8fbfe2', '#e6f0f0'], cloud: '255,255,255', ca: 0.55, m: ['#9db6c6', '#6f8f98', '#4d6b58'], sun: '#fff1d8', si: 2.7, sp: [2.6, 3.4, 2.6], hs: '#cfe4ff', hg: '#8a7a5c', hi: 1.15, win: 0, fog: '#c9dbe2' },
  dawn: { sky: ['#5a78ad', '#e2b7b4', '#ffe3bd'], cloud: '255,226,214', ca: 0.6, m: ['#b9a5b4', '#87839c', '#56606a'], sun: '#ffd9b0', si: 2.5, sp: [3.2, 2.1, 2.4], hs: '#e8d4e4', hg: '#857058', hi: 1.05, win: 0.5, fog: '#ecc9b6' },
  dusk: { sky: ['#3a3f77', '#d9694a', '#ffc36a'], cloud: '255,150,96', ca: 0.65, m: ['#a8605e', '#6c4358', '#39293d'], sun: '#ffb06a', si: 2.9, sp: [-3.0, 1.9, 2.5], hs: '#d9a0a8', hg: '#6a4a3a', hi: 1.0, win: 1.1, fog: '#d98b62' },
  night: { sky: ['#070b20', '#152044', '#33406b'], cloud: '120,140,190', ca: 0.25, m: ['#2b3558', '#1b2340', '#0f1526'], sun: '#a9c2ff', si: 2.1, sp: [-2.2, 3.2, 2.6], hs: '#6d82c4', hg: '#a5683a', hi: 1.0, win: 2.2, fog: '#27325a' }
};
function skyTex(t) {
  return ctex(LOW ? 512 : 1024, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, t.sky[0]); gr.addColorStop(0.55, t.sky[1]); gr.addColorStop(0.86, t.sky[2]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (t === TIMES.night) { for (let i = 0; i < 260; i++) { g.globalAlpha = rand(0.2, 0.9); g.fillStyle = '#fff'; const s = rand(0.5, 1.6); g.fillRect(rand(0, w), rand(0, h * 0.7), s, s); } g.globalAlpha = 1; }
    for (let c = 0; c < 13; c++) { // 横に長い雲
      const cx = rand(0, w), cy = rand(h * 0.12, h * 0.68), L = rand(60, 190);
      for (let i = 0; i < 34; i++) { const x = cx + rand(-1, 1) * L, r = rand(8, 30) * (1.15 - Math.abs(x - cx) / L), y = cy + rand(-9, 5) - r * 0.25; if (r < 3) continue; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${t.cloud},${t.ca * 0.3})`); q.addColorStop(1, `rgba(${t.cloud},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    }
  }, { clamp: true });
}

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let pr = Math.min(LOW ? 1.5 : 2, window.devicePixelRatio || 1); renderer.setPixelRatio(pr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = LOW ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#8fb0c8'); scene.fog = new THREE.Fog('#c9dbe2', 6, 17);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(renderer), 0.04).texture; pm.dispose();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.7, 40);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 2); sun.castShadow = true; sun.shadow.mapSize.setScalar(LOW ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -1.5, right: 1.5, top: 1.7, bottom: -1.3, near: 0.5, far: 9 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.012; sun.shadow.radius = 3;
  sun.target.position.set(0, 0.5, 0); scene.add(sun, sun.target);

  // 空（2枚を重ねて時刻の変化をなめらかに）
  const skyG = new THREE.PlaneGeometry(44, 18), skies = [0, 1].map(i => { const m = new THREE.Mesh(skyG, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false })); m.position.set(0, 4.5, -18); m.renderOrder = -10 + i; scene.add(m); return m; });
  // 遠くの山なみ
  const hills = [0, 1, 2].map(i => {
    const t = ctex(1024, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#fff'); gr.addColorStop(1, i < 2 ? '#d8dcdc' : '#c8c8c8'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, h);
      const ph = [rand(0, 9), rand(0, 9), rand(0, 9)];
      for (let x = 0; x <= w; x += 2) { let y = 0.5 + 0.2 * Math.sin(x / 150 + ph[0]) + 0.1 * Math.sin(x / 61 + ph[1]) + 0.03 * Math.sin(x / 17 + ph[2]); if (i === 0) y = y * 0.34 + 0.66 * Math.exp(-Math.pow((x - w * 0.36) / 120, 2) * 1.0) * (1 - 0.0); if (i === 2) y = y * 0.7 + rand(0, 0.035); g.lineTo(x, h * (1 - Math.min(0.98, y))); }
      g.lineTo(w, h); g.fill();
    }, { clamp: true });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(40 - i * 4, [5.6, 3.6, 2.2][i]), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
    m.position.set(0, [2.1, 1.1, 0.55][i], -16 + i * 2); m.renderOrder = -7 + i; scene.add(m); return m;
  });
  const FL = -0.3; let bgTree, wallRoof;
  const gt = tex('gravel').clone(); gt.repeat.set(16, 10); gt.needsUpdate = true;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), new THREE.MeshStandardMaterial({ map: gt, roughness: 1, envMapIntensity: 0.4 })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, FL, -4); ground.receiveShadow = true; scene.add(ground);
  { // 広場の奥の土塀と松
    const T = new Builder(false), k = 0.16;
    buildCastle(T, { base: { h: 0.9, b: 0.2 }, topH: 0.5, shachi: false, roof: '#666', tiers: [{ w: 110, d: 1, h: 2.2, e: 0.5, win: 'sama56' }] });
    const T2 = new Builder(false); // 季節で色の変わる木
    for (let i = 0; i < 22; i++) { const p = i % 3 === 0; tree(p ? T : T2, -50 + i * 4.8 + rand(-1.5, 1.5), rand(-9, -3), p ? 'pine' : 'bg', rand(2.6, 4.2)); }
    const wall = new THREE.Group(); wall.scale.setScalar(k); wall.position.set(0, FL, -3.6);
    const own = { roof: std({ map: tex('tile'), color: '#8d9297', roughness: 0.7 }), ridge: std({ color: '#5f656a' }), rib: std({ color: '#5f656a' }) };
    for (const key of Object.keys(T.b)) { const m = new THREE.Mesh(T.geometry(key), own[key] || mat(key).clone()); m.receiveShadow = false; wall.add(m); }
    const lm = MK.leaf(); bgTree = lm.color; wallRoof = own.roof.color; for (const key of Object.keys(T2.b)) wall.add(new THREE.Mesh(T2.geometry(key), key === 'leaf' ? lm : mat(key)));
    scene.add(wall);
  }
  // 台を運ぶ木のレールとローラー
  const wt = tex('wood'); const railM = new THREE.MeshStandardMaterial({ map: wt, color: '#9c7a58', roughness: 0.6 });
  for (const z of [-0.72, 0.72]) { const r = new THREE.Mesh(new THREE.BoxGeometry(20, 0.13, 0.08), railM); r.position.set(0, -0.15, z); r.castShadow = r.receiveShadow = true; scene.add(r); const f = new THREE.Mesh(new THREE.BoxGeometry(20, 0.08, 0.05), railM); f.position.set(0, FL + 0.04, z); scene.add(f); }
  const RN = LOW ? 25 : 41, RS = LOW ? 0.5 : 0.34, rollers = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.055, 0.055, 1.38, LOW ? 8 : 16), new THREE.MeshStandardMaterial({ map: wt, color: '#d9bd97', roughness: 0.6 }), RN);
  rollers.receiveShadow = true; rollers.frustumCulled = false; scene.add(rollers);
  const rm = new THREE.Matrix4(), rq = new THREE.Quaternion(), re = new THREE.Euler(), one = V(1, 1, 1); let rA = 0;
  const roll = d => { rA += d; re.set(Math.PI / 2, 0, 0); for (let i = 0; i < RN; i++) { rq.setFromEuler(re); rq.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), rA)); rm.compose(V((i - (RN - 1) / 2) * RS, -0.15, 0), rq, one); rollers.setMatrixAt(i, rm); } rollers.instanceMatrix.needsUpdate = true; };
  roll(0);

  const carrier = new THREE.Group(), spin = new THREE.Group(); scene.add(carrier); carrier.add(spin);
  const topT = ctex(SZ, SZ, (g, w, h) => {
    const c = w / 2; g.fillStyle = '#8a5f3a'; g.fillRect(0, 0, w, h);
    for (let r = 4; r < c; r += rand(3, 9)) { g.strokeStyle = pick(['#7a5232', '#986c45', '#6e4828']); g.lineWidth = rand(1, 3); g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke(); }
    g.strokeStyle = 'rgba(30,18,8,.6)'; g.lineWidth = 2; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g.beginPath(); g.moveTo(c + Math.cos(a) * c * 0.93, c + Math.sin(a) * c * 0.93); g.lineTo(c + Math.cos(a) * c * 0.99, c + Math.sin(a) * c * 0.99); g.stroke(); }
  });
  const sideM = new THREE.MeshStandardMaterial({ color: '#4a2f1c', roughness: 0.4 });
  const table = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.06, LOW ? 48 : 96), [sideM, new THREE.MeshStandardMaterial({ map: topT, roughness: 0.5 }), sideM]); table.position.y = -0.03; table.castShadow = table.receiveShadow = true; spin.add(table);

  // 本当の正面を示す朱の矢印
  const marker = new THREE.Group(), mm = new THREE.MeshStandardMaterial({ color: '#e0302a', emissive: '#a01008', roughness: 0.4 });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.15, 20), mm); cone.rotation.x = Math.PI / 2; cone.position.z = 0.12; marker.add(cone);
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.14), mm); marker.add(stem);
  marker.position.set(0, 0.06, 0.78); marker.visible = false; spin.add(marker);

  // ---- PC だけ：背景のぼかし（城にピント）と周辺減光 ----
  let post = null;
  if (!LOW) {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); rt.depthTexture = new THREE.DepthTexture(4, 4);
    const m = new THREE.ShaderMaterial({
      uniforms: { tColor: { value: rt.texture }, tDepth: { value: rt.depthTexture }, uRes: { value: new THREE.Vector2(4, 4) }, uNear: { value: camera.near }, uFar: { value: camera.far }, uFocus: { value: 4 }, uA: { value: 10 }, uMax: { value: 8 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `#include <packing>
        uniform sampler2D tColor,tDepth; uniform vec2 uRes; uniform float uNear,uFar,uFocus,uA,uMax; varying vec2 vUv;
        float coc(vec2 u){ float z=-perspectiveDepthToViewZ(texture2D(tDepth,u).x,uNear,uFar); return min(uMax,uA*max(0.,abs(z-uFocus)-.95)/z); }
        void main(){ vec3 col=texture2D(tColor,vUv).rgb; float c0=coc(vUv);
          if(c0>.6){ vec3 acc=col; float ws=1.; for(int i=0;i<24;i++){ float f=float(i)+.5,r=sqrt(f/24.)*c0,a=f*2.39996; vec2 u=vUv+vec2(cos(a),sin(a))*r/uRes; float w=smoothstep(r-1.5,r+.5,coc(u)); acc+=texture2D(tColor,u).rgb*w; ws+=w; } col=acc/ws; }
          float z0=-perspectiveDepthToViewZ(texture2D(tDepth,vUv).x,uNear,uFar);
          if(abs(z0-uFocus)<1.4){ float occ=0.,j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); // 軒下やすき間の陰
            for(int i=0;i<10;i++){ float a=(float(i)+j)*.6283,r=(.25+.75*fract(float(i)*.618+j))*.075*uRes.y*1.866/z0; vec2 d=vec2(cos(a),sin(a))*r/uRes;
              float za=-perspectiveDepthToViewZ(texture2D(tDepth,vUv+d).x,uNear,uFar),zb=-perspectiveDepthToViewZ(texture2D(tDepth,vUv-d).x,uNear,uFar);
              float da=z0-za,db=z0-zb; if(da>.22||db>.22) continue; occ+=smoothstep(.002,.035,(max(da,-.05)+max(db,-.05))*.5); }
            col*=1.-.62*occ/10.; }
          vec2 q=vUv-.5; col*=1.-dot(q,q)*.7; gl_FragColor=vec4(col,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`, depthTest: false, depthWrite: false });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; const ps = new THREE.Scene(); ps.add(q);
    post = { rt, m, ps, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
  }

  // ---- 花吹雪（PERFECT）と金箔（天下一） ----
  const PN = LOW ? 170 : 520;
  const petalT = ctex(64, 64, g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(32, 62); g.bezierCurveTo(4, 48, 4, 14, 20, 4); g.lineTo(32, 12); g.lineTo(44, 4); g.bezierCurveTo(60, 14, 60, 48, 32, 62); g.fill(); }, { clamp: true });
  const petals = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: petalT, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6, emissive: '#fff', emissiveMap: petalT, emissiveIntensity: 0.2 }), PN);
  petals.frustumCulled = false; petals.visible = false; scene.add(petals);
  const PP = Array.from({ length: PN }, () => ({ p: V(0, 0, 0), v: V(0, 0, 0), a: V(0, 1, 0), t: 9, life: 0, s: 0, w: 0, h: 0 })), pc = new THREE.Color(), pM = new THREE.Matrix4(), pq = new THREE.Quaternion(), ps3 = V(1, 1, 1);
  function celebrate(god) {
    const Hh = cam.dist * Math.tan(camera.fov * Math.PI / 360), Wh = Hh * camera.aspect, top = current ? current.bounds.maxY : 1;
    petals.visible = true;
    PP.forEach((P, i) => {
      P.on = god || i < PN * 0.6;
      if (i % 2) { const a = rand(0, TAU), s = rand(1, 3) * (god ? 1.3 : 1); P.p.set(0, top, 0); P.v.set(Math.cos(a) * s, rand(1.6, 3.4), Math.sin(a) * s * 0.7 + 0.4); P.t = -rand(0, 0.25); }
      else { P.p.set(rand(-1.1, 1.1) * Wh, cam.y + Hh * rand(0.95, 1.8), rand(-0.9, cam.dist * 0.5)); P.v.set(0, -0.5, 0); P.t = -rand(0, 0.8); }
      P.life = rand(3, 4.4); P.a.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(); P.w = rand(3, 9); P.h = rand(0, TAU);
      const gold = god && Math.random() < 0.45; P.s = rand(0.045, 0.075) * (gold ? 0.7 : 1); petals.setColorAt(i, pc.set(pick(gold ? ['#ffd76a', '#f4c24a', '#fff0b0'] : season === 'summer' ? ['#ffe48a', '#a5cc66', '#fff6cf'] : SEA[season].fx)));
    });
    petals.instanceColor.needsUpdate = true;
  }
  function updatePetals(dt) {
    if (!petals.visible) return; let live = 0;
    PP.forEach((P, i) => {
      P.t += dt; let k = 0;
      if (P.on && P.t < P.life) { live++; if (P.t > 0) { P.v.y = Math.max(-0.55, P.v.y - 2.2 * dt); P.v.multiplyScalar(Math.exp(-2.2 * dt)); P.p.addScaledVector(P.v, dt); P.p.x += Math.sin(P.t * 2.2 + P.h) * 0.25 * dt; k = P.s * Math.min(1, P.t * 8, (P.life - P.t) * 2); } }
      pq.setFromAxisAngle(P.a, P.t * P.w + P.h); pM.compose(P.p, pq, ps3.setScalar(k)); petals.setMatrixAt(i, pM);
    });
    petals.instanceMatrix.needsUpdate = true; if (!live) petals.visible = false;
  }

  // ---- 季節の舞うもの（花びら・若葉と蛍・紅葉・雪） ----
  const flakes = (() => {
    const N = LOW ? 80 : 260, shape = f => ctex(64, 64, f, { clamp: true });
    const tx = {
      summer: shape(g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(32, 2); g.quadraticCurveTo(58, 32, 32, 62); g.quadraticCurveTo(6, 32, 32, 2); g.fill(); }), spring: petalT,
      autumn: shape(g => { g.fillStyle = '#fff'; g.translate(32, 38); for (let i = 0; i < 5; i++) { g.save(); g.rotate((i - 2) * 0.82); g.beginPath(); g.moveTo(-6, 0); g.lineTo(0, i === 2 ? -36 : -30 + Math.abs(i - 2) * 3); g.lineTo(6, 0); g.fill(); g.restore(); } g.fillRect(-1.5, 0, 3, 22); }),
      winter: shape(g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 28, 0, TAU); g.fill(); })
    };
    for (const t of Object.values(tx)) renderer.initTexture(t);
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: petalT, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.7, emissive: '#fff', emissiveMap: petalT, emissiveIntensity: 0.12 }), N); m.frustumCulled = false; scene.add(m);
    const F = Array.from({ length: N }, () => ({ p: V(rand(-2.4, 2.4), rand(-0.25, 2.6), rand(-1.6, 1.7)), a: V(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), h: rand(0, TAU), w: rand(1, 3.5), s: rand(0.7, 1.25) }));
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = V(1, 1, 1); let kind = 'spring', t = 0, fly = null;
    const paint = () => { const E = SEA[kind]; m.material.map = m.material.emissiveMap = tx[fly ? 'winter' : kind]; m.material.emissive.set(fly ? '#c8ff4a' : '#ffffff'); m.material.emissiveIntensity = fly ? 2.2 : kind === 'winter' ? 0.35 : 0.12; F.forEach((f, i) => m.setColorAt(i, pc.set(pick(E.fx)))); m.instanceColor.needsUpdate = true; };
    return {
      set(s) { kind = s; fly = kind === 'summer' && (time === 'night' || time === 'dusk'); paint(); },
      step(dt) {
        const want = kind === 'summer' && (time === 'night' || time === 'dusk'); if (want !== fly) { fly = want; paint(); }
        t += dt; const n = Math.round(N * (fly ? 0.45 : 1) * (fly ? 1 : ({ spring: 0.6, summer: 0.14, autumn: 0.42, winter: weather === 'snow' ? 1 : 0.12 })[kind] * (weather === 'rain' ? 0.4 : 1))), sp = fly ? 0 : { spring: 0.2, summer: 0.22, autumn: 0.27, winter: 0.3 }[kind], size = fly ? 0.022 : { spring: 0.036, summer: 0.034, autumn: 0.05, winter: 0.017 }[kind]; m.count = n;
        for (let i = 0; i < n; i++) {
          const f = F[i], p = f.p; p.y -= sp * f.s * dt; p.x += (Math.sin(t * 0.9 + f.h) * 0.16 + (fly ? 0 : 0.1)) * dt; p.z += Math.cos(t * 0.7 + f.h) * 0.1 * dt; if (fly) p.y += Math.cos(t * 0.8 + f.h * 3) * 0.09 * dt;
          if (p.y < -0.28) { p.y = rand(2.3, 2.8); p.x = rand(-2.4, 2.4); } if (p.x > 2.5) p.x = -2.4; if (p.x < -2.5) p.x = 2.4;
          if (kind === 'winter' || fly) q.identity(); else q.setFromAxisAngle(f.a, t * f.w + f.h);
          M.compose(p, q, sc.setScalar(size * f.s * (fly ? Math.max(0, 0.5 + 0.5 * Math.sin(t * 1.3 + f.h * 5)) : 1))); m.setMatrixAt(i, M);
        }
        m.instanceMatrix.needsUpdate = true;
      }
    };
  })();

  // ---- 雨・霧・月・灯籠 ----
  const soft = ctex(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(0.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }, { clamp: true });
  const glowM = (color, add = true) => new THREE.MeshBasicMaterial({ map: soft, color, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
  const rain = (() => {
    const N = LOW ? 110 : 420, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.0045, 0.2), new THREE.MeshBasicMaterial({ color: '#dfe9f2', transparent: true, opacity: 0.34, depthWrite: false, fog: false, toneMapped: false }), N); m.frustumCulled = false; m.visible = false; scene.add(m);
    const P = Array.from({ length: N }, () => V(rand(-2.8, 2.8), rand(-0.3, 3), rand(-2.4, 1.9))), M = new THREE.Matrix4().makeRotationZ(0.07); let amt = 0;
    return { step(dt, want) { amt += (want - amt) * Math.min(1, dt * 1.5); m.visible = amt > 0.03; if (!m.visible) return; m.count = Math.round(N * amt); for (let i = 0; i < m.count; i++) { const p = P[i]; p.y -= 6 * dt; p.x += 0.42 * dt; if (p.y < -0.3) { p.y += 3.3; p.x = rand(-2.8, 2.8); } M.setPosition(p); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; } };
  })();
  const mists = [[-2.4, 0.2, 9, 1.5], [-4.6, 0.7, 15, 2.6], [1.0, -0.22, 6, 0.5]].map(([z, y, w, h], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glowM('#ffffff', false)); m.position.set(0, y, z); m.renderOrder = 5 + i; m.userData.k = [0.75, 0.8, 0.35][i]; scene.add(m); return m; });
  const moon = new THREE.Group(); { const halo = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), glowM('#9db8ff')), disc = new THREE.Mesh(new THREE.CircleGeometry(0.36, 40), new THREE.MeshBasicMaterial({ color: '#fff6dc', transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false })); moon.add(halo, disc); moon.position.set(1.3, 2.62, -17.5); moon.renderOrder = -8; halo.renderOrder = disc.renderOrder = -8; scene.add(moon); }
  const lanterns = []; const lampM = new THREE.MeshBasicMaterial({ color: '#2a2018', toneMapped: false }), lampGlow = glowM('#ff9a3c'), poolGlow = glowM('#ff8a30');
  { // 石灯籠。同じ形をまとめて描くので、数が増えても軽い
    const { stone, lamp } = buildLantern(LOW), at = [[-1.06, -2.3, 0.29], [1.06, -2.3, 0.29], [-2.7, -2.6, 0.31], [2.7, -2.6, 0.31], [-4.1, -2.9, 0.31], [4.1, -2.9, 0.31]];
    const o = new THREE.Object3D(), many = (g, m, x = 0, y = 0, z = 0, rx = 0, order = 0) => {
      const q = new THREE.InstancedMesh(g, m, at.length); at.forEach(([X, Z, k], i) => { o.position.set(X + x * k, FL + y * k, Z + z * k); o.rotation.set(rx, 0, 0); o.scale.setScalar(k); o.updateMatrix(); q.setMatrixAt(i, o.matrix); });
      q.frustumCulled = false; q.renderOrder = order; scene.add(q); lanterns.push(q); return q;
    };
    many(stone, mat('lantern')).receiveShadow = true; many(lamp, lampM);
    many(new THREE.PlaneGeometry(3.6, 3.6), lampGlow, 0, 1.49, 0.7, 0, 4); many(new THREE.PlaneGeometry(5.5, 5.5), poolGlow, 0, 0.03, 0, -Math.PI / 2, 3);
    many(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshBasicMaterial({ map: soft, color: '#000', transparent: true, opacity: 0.5, depthWrite: false }), 0, 0.012, 0.05, -Math.PI / 2, 1); // 足もとの影
  }

  // ---- 時刻 ----
  const skyC = {}; const tint = { sun: new THREE.Color(), pos: V(0, 0, 0) }; let time = null, fade = 1, winI = 0, season = 'spring', turn = 1, weather = 'clear', lit = 0, mistK = 0, nightK = 0, clk = 0;
  function setTime(name, now) {
    if (name === time) return; const T = TIMES[name]; time = name;
    skies[0].material.map = skies[1].material.map; skies[0].material.needsUpdate = true;
    skies[1].material.map = skyC[name] || (skyC[name] = skyTex(T)); skies[1].material.needsUpdate = true; fade = now ? 1 : 0;
    if (now) stepTime(1);
  }
  const pd = new THREE.Color(), fogC = new THREE.Color();
  function setSeason(s) { if (s === season && turn >= 1) return; season = s; turn = 0; flakes.set(s); }
  function setWeather(w, now) { if (w === weather) return; weather = w; turn = now ? 1 : 0; if (now) stepTime(1); }
  function stepAir(dt) { // 霧はゆっくり流れ、灯りはゆらめく
    clk += dt; rain.step(dt, WEATHER[weather].rain); mists.forEach((m, i) => { m.material.opacity = mistK * m.userData.k; m.visible = m.material.opacity > 0.01; m.position.x = Math.sin(clk * 0.09 + i * 2) * 0.9; });
    const fl = 0.93 + 0.05 * Math.sin(clk * 2.1) + 0.02 * Math.sin(clk * 5.3); lampGlow.opacity = lit * 0.62 * fl; poolGlow.opacity = lit * 0.3 * fl; moon.children[0].material.opacity = nightK * 0.4; moon.children[1].material.opacity = nightK * 0.96; moon.visible = nightK > 0.02;
  }
  function stepTime(k) {
    const T = TIMES[time], E = SEA[season], A = WEATHER[weather], nt = time === 'night' ? 1 : 0;
    mistK += (Math.max(A.mist, nt * 0.22) - mistK) * k; nightK += (nt * (A.rain ? 0.12 : A.haze > 0.3 ? 0.45 : 1) - nightK) * k; lit += (({ night: 1, dusk: 0.7, dawn: 0.3, day: 0 })[time] - lit) * k; lampM.color.lerp(pc.set('#ffc676').lerp(pd.set('#3a3026'), 1 - Math.min(1, ({ night: 1, dusk: 1, dawn: 0.6, day: A.rain ? 0.6 : 0 })[time])), k);
    for (const m of mists) m.material.color.lerp(pc.set(T.fog).lerp(pd.set('#ffffff'), nt ? 0.12 : 0.45), k);
    ground.material.roughness += (1 - A.wet * 0.55 - ground.material.roughness) * k; const c = (x, v) => x.lerp(pc.set(v), k);
    fogC.set(T.fog); hills.forEach((h, i) => { pc.set(T.m[i]).multiply(pd.set(E.hill[i])); if (E.snow) pc.lerp(fogC, [0.5, 0.45, 0.3][i]); pc.lerp(fogC, A.haze * [1, 0.85, 0.6][i]); h.material.color.lerp(pc, k); });
    for (const s of skies) s.material.color.lerp(pc.set(E.sky).multiply(pd.set(A.sky)), k); c(bgTree, E.tree); ground.material.color.lerp(pc.set(E.gravel).multiplyScalar((1 - A.wet * 0.4) * (E.snow ? 1.75 : 1)), k); c(wallRoof, E.snow ? '#e8eef3' : '#6f767c'); c(sun.color, T.sun); c(hemi.color, T.hs); c(hemi.groundColor, T.hg); c(scene.fog.color, T.fog);
    sun.intensity += (T.si * (nt ? Math.max(0.7, A.sun) : A.sun) - sun.intensity) * k; hemi.intensity += (T.hi * (E.snow ? 0.8 : 0.72) * A.hemi - hemi.intensity) * k; sun.position.lerp(V(...T.sp), k); winI += (T.win - winI) * k;
    mat('hole').emissiveIntensity = winI * 0.55; mat('shoji').emissiveIntensity = 0.06 + winI * 0.35;
  }

  const cam = { y: 0.6, dist: 4 }, EL = 0.2; let current = null, last = performance.now(), slow = [], lighter = null, cw = 1, ch = 1;
  function fit(b, w, h) {
    const asp = w / h, tv = Math.tan(camera.fov * Math.PI / 360), TOP = h < 560 ? 0.17 : 0.13, BOT = 0.04, lo = b.minY - 0.16;
    const Hh = Math.max((b.maxY - lo + b.R * 0.2) / (2 * (1 - TOP - BOT)), b.R * (asp < 0.8 ? 0.98 : 1.1) / asp), fc = (TOP + 1 - BOT) / 2, yc = (b.maxY + lo) / 2;
    return { y: yc - Hh * (1 - 2 * fc), dist: Hh / tv + b.R * 0.4 };
  }
  const api = {
    renderer, scene, camera, carrier, spin, marker, roll, celebrate, setTime, setWeather,
    resize(w, h) { for (const q of lanterns) q.count = w < h * 0.75 ? 2 : 6; /* 縦画面で見えない外側の灯籠は描かない */
      cw = w; ch = h; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); camera.aspect = w / h; moon.position.x = w > h ? 3.4 : 1.3; camera.updateProjectionMatrix();
      if (post) { const v = renderer.getDrawingBufferSize(new THREE.Vector2()); post.rt.setSize(v.x, v.y); post.m.uniforms.uRes.value.copy(v); post.m.uniforms.uA.value = v.y * 0.014; post.m.uniforms.uMax.value = v.y * 0.006; }
    },
    setKeep(b) { if (current) { spin.remove(current.content); current.dispose(); } current = b; if (b) { b.activate(); spin.add(b.content); setSeason(b.season); } },
    get keep() { return current; },
    frameTarget: (w, h) => (current ? fit(current.bounds, w, h) : { y: 0.6, dist: 4 }),
    updateCamera(t, k) { cam.y += (t.y - cam.y) * k; cam.dist += (t.dist - cam.dist) * k; camera.position.set(0, cam.y + Math.sin(EL) * cam.dist, Math.cos(EL) * cam.dist); camera.lookAt(0, cam.y, 0); scene.fog.near = cam.dist + 1.6; scene.fog.far = cam.dist + 13; }, // もやは城より奥だけにかける
    snapCamera(t) { cam.y = t.y; cam.dist = t.dist; this.updateCamera(t, 1); },
    punch() { cam.dist *= 0.87; },
    warm() { for (const k of Object.keys(MK)) mat(k); for (const s of Object.keys(SEASONS)) discTop(s); for (const n of Object.keys(TIMES)) skyC[n] = skyC[n] || skyTex(TIMES[n]); for (const t of [...Object.values(TX), ...Object.values(NM), ...Object.values(skyC)]) renderer.initTexture(t); renderer.compile(scene, camera); },
    render(active = true) {
      const t = performance.now(), dt = (t - last) / 1000; last = t; updatePetals(Math.min(0.05, dt)); flakes.step(Math.min(0.05, dt)); stepAir(Math.min(0.05, dt));
      if (lighter) { const f = lighter; lighter = null; f(); } // 画質の切り替えは描く前に行う（描いた後だと画面が一瞬消える）
      if (turn < 1) { turn = Math.min(1, turn + dt * 0.9); stepTime(turn === 1 ? 1 : Math.min(1, dt * 5)); }
      if (fade < 1) { fade = Math.min(1, fade + dt * 1.2); stepTime(Math.min(1, dt * 5)); if (fade === 1) stepTime(1); } skies[1].material.opacity = skies[0].material.map ? fade : 1; skies[0].visible = fade < 1 && !!skies[0].material.map;
      if (post) { post.m.uniforms.uFocus.value = cam.dist; renderer.setRenderTarget(post.rt); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(post.ps, post.cam); }
      else renderer.render(scene, camera);
      // 重い端末では自動で軽くする（ぼかし → 解像度 → 影）
      if (active && dt < 0.5) slow.push(dt);
      if (slow.length >= 60) {
        const avg = slow.reduce((a, b) => a + b, 0) / slow.length; slow = [];
        if (avg > 0.026) { if (post) { post.rt.dispose(); post = null; } else if (pr > 1) lighter = () => { pr = Math.max(1, pr - 0.5); api.resize(cw, ch); }; else if (sun.castShadow && avg > 0.034) sun.castShadow = false; }
      }
    }
  };
  api.tick = dt => { flakes.step(dt); stepAir(dt); stepTime(1); }; // 確認用の撮影で使う
  setTime('day', true); flakes.set('spring');
  return api;
}

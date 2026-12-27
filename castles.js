// 城の一覧。形のデータ。名前と手がかりは lang/ にある。
// 座標：Y が上、+Z が「正面」。面は f=正面 b=背面 l=正面から見て左 r=右。
// 数字は初重の幅がおよそ 10 になる目安の単位（表示のときに台に合わせて自動で縮小する）。
// ゲーム用に簡略化した形で、寸法や窓の数は実物と同じではない。
//
// tier: w 幅 d 奥行 h 壁の高さ e 軒の出 wall 壁の種類（文字 or 面ごと）split 下見板の高さの割合
//       win 窓（lat 格子 / kato 花頭窓 / sama 狭間 / open 開け放ち + 数。文字 or 面ごと）
//       big 大入母屋の棟の向き bh その高さ  flush 上の階との間に屋根なし  rail 廻縁と高欄  oct 八角形
// gables: t 何重目の屋根 f 面 k chi 千鳥 / kara 唐 / hiyoku 比翼 w 幅 x 中心からのずれ

const small = (w, d, n, o = {}) => ({ base: { h: 2.2, b: 0.5 }, tiers: Array.from({ length: n }, (_, i) => ({ w: w * (1 - i * 0.17), d: d * (1 - i * 0.17), h: 1.25, win: 'lat2' })), topH: 1.0, ...o });
const hall = (w, d, h = 1.2, o = {}) => ({ base: { h: 2.2, b: 0.4 }, tiers: [{ w, d, h, win: 'lat3', e: 0.45 }], topH: 0.7, shachi: false, ...o });

export const CASTLES = {
  himeji: {
    lv: 1, roof: '#a9afb3',
    base: { h: 3, b: 1 }, topH: 1.7,
    tiers: [
      { w: 11, d: 8.4, h: 1.5, win: 'lat6' }, { w: 10.4, d: 7.8, h: 1.5, win: { f: 'lat6', b: 'lat5', l: 'lat3', r: 'lat3' }, big: 'x', bh: 2.5 },
      { w: 8, d: 6, h: 1.5, win: 'lat4' }, { w: 6.6, d: 5, h: 1.2, win: 'lat3' }, { w: 5, d: 3.8, h: 1.4, win: 'lat4' }],
    gables: [{ t: 1, f: 'f', k: 'kara', w: 4.6 }, { t: 2, f: 'fb', k: 'hiyoku', w: 2.7 }, { t: 3, f: 'fb', k: 'chi', w: 2.6 }, { t: 3, f: 'lr', k: 'kara', w: 2 }],
    bays: [{ t: 1, f: 'f', w: 3.6 }],
    annex: [
      { x: -8.6, z: 1.2, s: small(4.6, 4, 3) }, { x: -8.4, z: -8, s: small(4.6, 4.4, 3) }, { x: 2.6, z: -9, s: small(3.8, 3.8, 2) },
      { x: -8.6, z: -3.2, s: hall(2.6, 6) }, { x: -3, z: -8.8, s: hall(7.4, 2.6) }]
  },
  matsumoto: {
    lv: 1, roof: '#6f767c',
    base: { h: 1.7, b: 0.8 }, topH: 1.5,
    tiers: [
      { w: 9, d: 8.4, h: 1.7, wall: 'KW', split: 0.68, win: 'sama5' }, { w: 8.2, d: 7.6, h: 1.5, wall: 'KW', split: 0.68, win: 'lat4' },
      { w: 6.7, d: 6.1, h: 1.4, wall: 'KW', split: 0.68, win: 'lat3' }, { w: 5.4, d: 5, h: 1.3, wall: 'KW', split: 0.68, win: 'lat3' }, { w: 4.4, d: 4, h: 1.4, wall: 'KW', split: 0.68, win: 'lat3' }],
    gables: [{ t: 1, f: 'fb', k: 'chi', w: 3.2 }, { t: 2, f: 'fb', k: 'kara', w: 2.6 }, { t: 2, f: 'lr', k: 'chi', w: 2.6 }],
    annex: [
      { x: -8.3, z: -0.6, s: { base: { h: 1.7, b: 0.6 }, topH: 1.1, tiers: [{ w: 4.8, d: 4.6, h: 1.6, wall: 'KW', split: 0.68, win: 'lat2' }, { w: 4.2, d: 4, h: 1.4, wall: 'KW', split: 0.68, win: 'lat2' }, { w: 3.2, d: 3, h: 1.4, wall: 'KW', split: 0.68, win: 'kato2' }] } },
      { x: 6.1, z: -1.4, s: { base: { h: 1.7, b: 0.5 }, topH: 0.9, tiers: [{ w: 3.6, d: 4.4, h: 1.6, wall: 'KW', split: 0.68, win: 'kato2' }, { w: 3, d: 3.6, h: 1.3, wall: 'KW', split: 0.68, win: 'kato2' }] } },
      { x: 9.5, z: -1.2, s: { base: { h: 1.7, b: 0.5 }, topH: 1, shachi: false, tiers: [{ w: 3.4, d: 3.4, h: 1.8, wall: 'W', win: 'open1', rail: 'red' }] } }]
  },
  osaka: {
    lv: 1, roof: '#6fa392', gold: true,
    base: { h: 3.2, b: 1.2 }, topH: 1.7, goldShachi: true,
    tiers: [
      { w: 10.5, d: 9.4, h: 1.9, win: 'lat5' }, { w: 9, d: 8, h: 1.6, win: 'lat5' }, { w: 7.4, d: 6.4, h: 1.5, win: 'lat4' },
      { w: 6, d: 5.2, h: 1.2, win: 'lat3', flush: true }, { w: 5.2, d: 4.4, h: 1.6, wall: 'KG', win: 'open3', rail: 'black' }],
    gables: [{ t: 0, f: 'lrb', k: 'chi', w: 4 }, { t: 1, f: 'fb', k: 'chi', w: 5 }, { t: 1, f: 'lr', k: 'chi', w: 3.4 }, { t: 2, f: 'fblr', k: 'chi', w: 2.6 }, { t: 4, f: 'fb', k: 'kara', w: 2 }],
    stairs: { w: 3, run: 5.6 }, porch: { w: 3.6, d: 1.8, h: 1.7 }
  },
  aizu: {
    lv: 1, roof: '#94503d',
    base: { h: 3, b: 1.1 }, topH: 1.4,
    tiers: [
      { w: 9, d: 8.4, h: 1.7, win: 'lat4' }, { w: 7.8, d: 7.2, h: 1.5, win: 'lat4' }, { w: 6.5, d: 6, h: 1.4, win: 'lat3' },
      { w: 5.3, d: 4.8, h: 1.3, win: 'lat3' }, { w: 4.2, d: 3.8, h: 1.4, win: 'open3', rail: 'red' }],
    gables: [{ t: 0, f: 'fb', k: 'chi', w: 3 }, { t: 1, f: 'lr', k: 'chi', w: 3 }, { t: 2, f: 'fb', k: 'chi', w: 2.4 }],
    annex: [{ x: -8.8, z: 0.8, s: { base: { h: 1.7, b: 0.4 }, topH: 0.8, shachi: false, tiers: [{ w: 9, d: 2.8, h: 1.4, win: { f: 'lat6', b: 'sama8', l: 'lat1', r: '' }, e: 0.5 }] } }],
    stairs: { w: 1.8, run: 3.2, door: true }
  },
  inuyama: {
    lv: 1, roof: '#7a8085',
    base: { h: 2.4, b: 0.8 }, topH: 1.5,
    tiers: [
      { w: 8.8, d: 8, h: 1.7, win: { f: 'lat3', b: 'lat2', l: 'lat2', r: 'lat2' }, flush: true }, { w: 8.8, d: 8, h: 1.3, wall: 'KW', split: 0.5, win: 'lat3', big: 'x', bh: 2.7 },
      { w: 4.6, d: 4.2, h: 1.6, wall: 'WD', win: { f: 'kato2', b: 'kato2', l: 'open1', r: 'open1' }, rail: 'wood' }],
    gables: [{ t: 1, f: 'fb', k: 'kara', w: 2.8 }],
    annex: [{ x: 5, z: 4, s: { base: { h: 2.4, b: 0.5 }, topH: 0.8, shachi: false, tiers: [{ w: 2.8, d: 2.8, h: 1.5, win: 'lat1', e: 0.45 }] } },
      { x: -4.9, z: 0.6, s: { base: { h: 2.4, b: 0.4 }, topH: 0.5, shachi: false, tiers: [{ w: 1.4, d: 2.6, h: 1.4, win: 'lat1', e: 0.35 }] } }],
    gate: { w: 2, h: 1.7 }
  },
  hirosaki: {
    lv: 1, roof: '#7d9c8c',
    base: { h: 2.6, b: 0.8 }, topH: 1.4,
    tiers: [
      { w: 7.6, d: 6.8, h: 1.7, win: { f: 'sama4', l: 'sama3', b: 'lat4', r: 'lat3' } }, { w: 6.4, d: 5.7, h: 1.5, win: { f: 'sama4', l: 'sama3', b: 'lat4', r: 'lat3' } },
      { w: 5.1, d: 4.5, h: 1.5, win: { f: 'sama3', l: 'sama3', b: 'lat3', r: 'lat3' } }],
    gables: [{ t: 0, f: 'fl', k: 'chi', w: 2.8 }, { t: 1, f: 'fl', k: 'chi', w: 2.4 }],
    bays: [{ t: 0, f: 'fl', w: 2.2 }, { t: 1, f: 'fl', w: 1.8 }]
  },

  hikone: {
    lv: 2, roof: '#787e83', gold: true,
    base: { h: 2, b: 0.7 }, topH: 1.4,
    tiers: [
      { w: 9.8, d: 6.4, h: 1.7, win: { f: 'lat5', b: 'lat3', l: 'lat2', r: 'lat2' } }, { w: 7.8, d: 5, h: 1.5, win: { f: 'kato4', b: 'kato2', l: 'kato2', r: 'kato2' } }, { w: 5.6, d: 3.7, h: 1.4, win: { f: 'kato2', b: 'kato2', l: 'kato2', r: 'kato2' }, rail: 'black' }],
    gables: [{ t: 0, f: 'f', k: 'chi', w: 2.7, x: -2.7 }, { t: 0, f: 'f', k: 'chi', w: 2.7, x: 2.7 }, { t: 0, f: 'lrb', k: 'chi', w: 3 }, { t: 1, f: 'f', k: 'kara', w: 3 }, { t: 1, f: 'lr', k: 'kara', w: 2 }],
    annex: [{ x: 5.6, z: -4.6, s: { base: { h: 2, b: 0.4 }, topH: 0.8, shachi: false, tiers: [{ w: 3.4, d: 5, h: 1.4, win: 'lat2', e: 0.45 }] } }]
  },
  matsue: {
    lv: 2, roof: '#6d7378',
    base: { h: 2.4, b: 0.9 }, topH: 1.6,
    tiers: [
      { w: 10, d: 8.6, h: 1.6, wall: 'KW', split: 0.72, win: 'sama6' }, { w: 9.4, d: 8, h: 1.4, wall: 'KW', split: 0.72, win: 'lat4', big: 'x', bh: 2.9 },
      { w: 6.2, d: 5.4, h: 1.7, wall: 'KW', split: 0.72, win: { f: 'kato2', b: 'kato2', l: 'lat2', r: 'lat2' } }, { w: 5, d: 4.4, h: 1.4, wall: 'WD', win: 'open3', rail: 'wood' }],
    gables: [{ t: 1, f: 'fb', k: 'chi', w: 3.6 }],
    annex: [{ x: 0, z: 6.6, s: { base: { h: 1.6, b: 0.6 }, topH: 1.2, shachi: false, ridge: 'z', tiers: [{ w: 5, d: 4.4, h: 1.7, wall: 'KW', split: 0.72, win: { f: 'lat2', l: 'lat2', r: 'lat2', b: '' } }], gate: { w: 1.6, h: 1.4 } } }]
  },
  bitchu: {
    lv: 2, roof: '#7b8287',
    base: { h: 2, b: 0.6 }, topH: 1.6,
    tiers: [
      { w: 8.6, d: 6.6, h: 2, wall: 'KW', split: 0.45, win: { f: 'lat2', b: 'lat2', l: 'lat2', r: 'lat2' } }, { w: 5.4, d: 4.4, h: 1.7, wall: 'KW', split: 0.4, win: { f: 'lat3', b: 'lat2', l: 'lat2', r: 'lat2' } }],
    gables: [{ t: 0, f: 'f', k: 'kara', w: 4 }, { t: 0, f: 'lrb', k: 'chi', w: 3 }],
    bays: [{ t: 0, f: 'f', w: 3.4 }],
    annex: [{ x: -5.9, z: -0.6, s: { base: { h: 1.4, b: 0.4 }, topH: 0.8, shachi: false, tiers: [{ w: 3.4, d: 2.8, h: 1.4, wall: 'KW', split: 0.45, win: 'lat1', e: 0.45 }] } }]
  },
  marugame: {
    lv: 2, roof: '#858b90',
    base: { h: 5.6, b: 2.6 }, topH: 1.3,
    tiers: [
      { w: 6.6, d: 5.6, h: 1.6, wall: { f: 'WL', b: 'W', l: 'KW', r: 'W' }, split: 0.5, win: { f: 'sama4', b: 'lat2', l: 'lat2', r: 'lat2' } }, { w: 5.4, d: 4.5, h: 1.4, win: { f: 'lat3', b: 'lat2', l: 'lat1', r: 'lat1' } }, { w: 4.1, d: 3.4, h: 1.3, win: 'lat2' }],
    gables: [{ t: 1, f: 'fb', k: 'kara', w: 2.3 }, { t: 1, f: 'lr', k: 'chi', w: 2 }],
    bays: [{ t: 0, f: 'f', w: 2.2 }]
  },
  uwajima: {
    lv: 2, roof: '#8b9196',
    base: { h: 1.8, b: 0.6 }, topH: 1.4,
    tiers: [
      { w: 7.8, d: 7, h: 1.7, win: 'lat5' }, { w: 6.3, d: 5.6, h: 1.5, win: 'lat4' }, { w: 4.8, d: 4.2, h: 1.4, win: 'lat3' }],
    gables: [{ t: 0, f: 'f', k: 'hiyoku', w: 2.4 }, { t: 0, f: 'lrb', k: 'chi', w: 3 }, { t: 1, f: 'fb', k: 'chi', w: 2.6 }, { t: 2, f: 'fb', k: 'kara', w: 1.9 }],
    stairs: { w: 2.2, run: 2.6 }, porch: { w: 3, d: 1.9, h: 1.6 }
  },
  maruoka: {
    lv: 2, roof: '#a3a89f',
    base: { h: 2.8, b: 1 }, topH: 1.4,
    tiers: [
      { w: 8, d: 7, h: 1.7, wall: 'KW', split: 0.55, win: 'lat2', big: 'x', bh: 2.6 }, { w: 4.6, d: 4, h: 1.7, wall: 'WD', win: { f: 'lat2', b: 'lat2', l: 'open1', r: 'open1' }, rail: 'wood' }],
    gables: [{ t: 0, f: 'fb', k: 'chi', w: 2.4 }],
    stairs: { w: 1.7, run: 5.4, door: true }
  },

  nagoya: {
    lv: 3, roof: '#79a898', roof0: '#7f868b', gold: true, goldShachi: true,
    base: { h: 3, b: 1.2 }, topH: 1.8,
    tiers: [
      { w: 11, d: 9.8, h: 1.6, win: 'lat6' }, { w: 10.6, d: 9.4, h: 1.5, win: 'lat6' }, { w: 8.4, d: 7.4, h: 1.5, win: 'lat5' }, { w: 6.8, d: 5.8, h: 1.4, win: 'lat4' }, { w: 5.3, d: 4.4, h: 1.5, win: 'lat4' }],
    gables: [{ t: 1, f: 'fb', k: 'chi', w: 4.6 }, { t: 1, f: 'lr', k: 'hiyoku', w: 2.8 }, { t: 2, f: 'lr', k: 'chi', w: 3.4 }, { t: 2, f: 'fb', k: 'hiyoku', w: 2.4 }, { t: 3, f: 'fb', k: 'kara', w: 2.6 }],
    annex: [{ x: -1, z: 11.2, s: { base: { h: 2, b: 0.7 }, topH: 1.2, tiers: [{ w: 7, d: 4.8, h: 1.3, win: 'lat4' }, { w: 5, d: 3.4, h: 1.2, win: 'lat3' }] } },
      { x: 0, z: 7, s: { base: { h: 2.4, b: 0.3 }, topH: 0, flat: true, tiers: [{ w: 2.4, d: 4.6, h: 0.45, win: '' }] } }]
  },
  kumamoto: {
    lv: 3, roof: '#6e757a',
    base: { h: 2.8, b: 1.7, curve: 2.6 }, topH: 1.5,
    tiers: [
      { w: 9.4, d: 8.6, h: 1.8, wall: 'KW', split: 0.75, win: 'lat4' }, { w: 7.6, d: 6.8, h: 1.7, wall: 'KW', split: 0.75, win: 'lat4' }, { w: 5, d: 4.6, h: 1.6, wall: 'KW', split: 0.6, win: 'lat3', flush: true }, { w: 4.4, d: 4, h: 1.4, wall: 'W', win: 'open3', rail: 'black' }],
    gables: [{ t: 0, f: 'fblr', k: 'chi', w: 5 }, { t: 1, f: 'fblr', k: 'chi', w: 3.8 }, { t: 3, f: 'fb', k: 'kara', w: 1.9 }],
    annex: [{ x: 9.4, z: -0.8, s: { base: { h: 3.6, b: 1.6, curve: 2.6 }, topH: 1.2, tiers: [{ w: 6, d: 6, h: 1.6, wall: 'KW', split: 0.75, win: 'lat3' }, { w: 4.8, d: 4.6, h: 1.4, wall: 'KW', split: 0.75, win: 'lat3' }, { w: 3.4, d: 3.2, h: 1.3, wall: 'KW', split: 0.6, win: 'lat2' }], gables: [{ t: 0, f: 'f', k: 'chi', w: 3 }] } }],
    stairs: { w: 2, run: 3, door: true }
  },
  okayama: {
    lv: 3, roof: '#62696f', gold: true, goldShachi: true,
    base: { h: 2.4, b: 0.9 }, topH: 1.5,
    tiers: [
      { w: 9.6, d: 6.6, h: 1.6, wall: 'K', win: { f: 'lat5', b: 'lat3', l: 'lat2', r: 'lat2' }, flush: true }, { w: 9.6, d: 6.6, h: 1.3, wall: 'K', win: { f: 'lat5', b: 'lat3', l: 'lat2', r: 'lat2' }, big: 'x', bh: 2.2 },
      { w: 6.8, d: 5, h: 1.8, wall: 'K', win: { f: 'kato2', b: 'lat2', l: 'lat2', r: 'lat2' } }, { w: 5.2, d: 4, h: 1.3, wall: 'K', win: 'lat3', flush: true }, { w: 4.2, d: 3.6, h: 1.3, wall: 'K', win: 'lat3' }],
    gables: [{ t: 1, f: 'fb', k: 'chi', w: 3 }, { t: 2, f: 'f', k: 'kara', w: 2.4 }],
    annex: [{ x: -7.4, z: 0.6, s: { base: { h: 1.2, b: 0.4 }, topH: 0.9, shachi: false, tiers: [{ w: 5, d: 3.8, h: 1.7, win: 'lat2' }] } }]
  },
  fukuyama: {
    lv: 3, roof: '#7b8186',
    base: { h: 2.6, b: 0.9 }, topH: 1.4,
    tiers: [
      { w: 8.8, d: 8, h: 1.6, wall: { f: 'W', l: 'W', r: 'W', b: 'I' }, win: 'lat5' }, { w: 7.7, d: 6.9, h: 1.5, wall: { f: 'W', l: 'W', r: 'W', b: 'I' }, win: 'lat4' }, { w: 6.6, d: 5.8, h: 1.4, wall: { f: 'W', l: 'W', r: 'W', b: 'I' }, win: 'lat4' },
      { w: 5.4, d: 4.8, h: 1.3, wall: { f: 'W', l: 'W', r: 'W', b: 'I' }, win: 'lat3' }, { w: 4.3, d: 3.8, h: 1.4, win: 'open3', rail: 'wood' }],
    gables: [{ t: 0, f: 'fblr', k: 'chi', w: 3 }, { t: 1, f: 'fblr', k: 'hiyoku', w: 1.9 }, { t: 2, f: 'fblr', k: 'chi', w: 2.2 }, { t: 3, f: 'fb', k: 'kara', w: 2 }],
    annex: [{ x: 5.4, z: 2.6, s: { base: { h: 2.6, b: 0.5 }, topH: 1, tiers: [{ w: 3.4, d: 3.8, h: 1.5, win: 'lat2' }, { w: 2.7, d: 3, h: 1.2, win: 'lat2' }] } }]
  },
  kochi: {
    lv: 3, roof: '#71787d',
    base: { h: 1.4, b: 0.4 }, topH: 1.5,
    tiers: [
      { w: 8.8, d: 7.6, h: 1.6, win: { f: 'lat4', b: 'lat3', l: 'lat3', r: 'lat3' } }, { w: 8.2, d: 7, h: 1.4, win: 'lat4', big: 'x', bh: 2.6 }, { w: 5.2, d: 4.6, h: 1.6, win: 'lat3' }, { w: 4.2, d: 3.6, h: 1.4, win: 'open3', rail: 'black' }],
    gables: [{ t: 1, f: 'fb', k: 'chi', w: 3 }, { t: 2, f: 'fb', k: 'kara', w: 2 }, { t: 2, f: 'lr', k: 'chi', w: 2 }],
    annex: [{ x: 2.6, z: 6.2, s: { base: { h: 0.5, b: 0.1 }, topH: 1.3, shachi: false, tiers: [{ w: 7.4, d: 4, h: 1.4, win: { f: 'open4', l: 'lat2', r: 'open2', b: '' } }], porch: { w: 2.2, d: 1.2, h: 1.2 } } }]
  },
  iyo: {
    lv: 3, roof: '#747b80',
    base: { h: 2.6, b: 0.8 }, topH: 1.4,
    tiers: [
      { w: 8, d: 6.8, h: 1.7, wall: 'KW', split: 0.6, win: 'lat4' }, { w: 6.6, d: 5.6, h: 1.5, wall: 'KW', split: 0.6, win: 'lat4' }, { w: 5, d: 4.2, h: 1.4, win: 'lat3', rail: 'wood' }],
    gables: [{ t: 0, f: 'fb', k: 'hiyoku', w: 2.4 }, { t: 0, f: 'lr', k: 'chi', w: 2.8 }, { t: 1, f: 'lr', k: 'kara', w: 2.4 }, { t: 1, f: 'fb', k: 'chi', w: 2.4 }],
    annex: [
      { x: 1.8, z: 7.6, s: { base: { h: 2.4, b: 0.5 }, topH: 1, tiers: [{ w: 4.8, d: 4, h: 1.4, wall: 'KW', split: 0.6, win: 'lat2' }, { w: 3.8, d: 3.1, h: 1.2, wall: 'KW', split: 0.6, win: 'lat2' }] } },
      { x: -9.4, z: 7.4, s: { base: { h: 2.4, b: 0.5 }, topH: 1, tiers: [{ w: 4, d: 4, h: 1.4, win: 'lat2' }, { w: 3.1, d: 3.1, h: 1.2, win: 'lat2' }] } },
      { x: -9.4, z: -1.2, s: { base: { h: 2.4, b: 0.5 }, topH: 0.9, tiers: [{ w: 3.6, d: 3.6, h: 1.4, win: 'lat2' }, { w: 2.8, d: 2.8, h: 1, win: 'lat2' }] } },
      { x: -4, z: 7.6, s: hall(7, 2.4) }, { x: -9.4, z: 3, s: hall(2.4, 5.2) }, { x: -5.6, z: -1.2, s: hall(4.4, 2.4) }]
  },
  kokura: {
    lv: 3, roof: '#70777c',
    base: { h: 2.6, b: 1 }, topH: 1.5,
    tiers: [
      { w: 9.4, d: 8.6, h: 1.6, win: 'lat5' }, { w: 8.2, d: 7.4, h: 1.5, win: 'lat5' }, { w: 6.8, d: 6.2, h: 1.4, win: 'lat4' }, { w: 5.2, d: 4.6, h: 1.2, win: 'lat3', flush: true }, { w: 6.2, d: 5.6, h: 1.3, wall: 'K', win: 'lat5' }],
    gables: [{ t: 0, f: 'fb', k: 'chi', w: 4 }, { t: 0, f: 'lr', k: 'hiyoku', w: 2.4 }, { t: 1, f: 'fb', k: 'hiyoku', w: 2.4 }, { t: 1, f: 'lr', k: 'chi', w: 3 }, { t: 2, f: 'fblr', k: 'kara', w: 2.4 }],
    annex: [{ x: 7.2, z: 2.4, s: { base: { h: 2.6, b: 0.6 }, topH: 1, tiers: [{ w: 5, d: 4.4, h: 1.5, win: 'lat3' }] } }]
  },
  shuri: {
    lv: 2, roof: '#c0623f',
    base: { h: 1.2, b: 0.15, light: true }, topH: 1.7, dragon: true, red: true,
    tiers: [
      { w: 12, d: 7.4, h: 2, wall: 'R', win: { f: 'open6', b: 'lat4', l: 'lat2', r: 'lat2' }, e: 1.1 }, { w: 10.4, d: 6, h: 1.4, wall: 'R', win: { f: 'lat6', b: 'lat4', l: 'lat2', r: 'lat2' }, e: 1.1 }],
    gables: [{ t: 1, f: 'f', k: 'kara', w: 4.6, plain: true }],
    porch: { w: 4.6, d: 1.6, h: 2, red: true }, stairs: { w: 3, run: 2.6, flare: 1.4 }, dragons: true
  },

  shimabara: {
    lv: 9, roof: '#7c8388',
    base: { h: 2.8, b: 1.2 }, topH: 1.2,
    tiers: [
      { w: 8.6, d: 8.4, h: 1.7, win: 'lat4' }, { w: 7.5, d: 7.3, h: 1.6, win: 'lat4' }, { w: 6.4, d: 6.2, h: 1.5, win: 'lat3' }, { w: 5.3, d: 5.1, h: 1.4, win: 'lat3' }, { w: 4.2, d: 4, h: 1.4, win: 'open3', rail: 'wood' }],
    stairs: { w: 1.6, run: 3, door: true }
  },
  edo: {
    lv: 9, roof: '#5f7f78', gold: true, goldShachi: true,
    base: { h: 2.8, b: 1 }, topH: 1.9,
    tiers: [
      { w: 10.6, d: 9.8, h: 1.8, wall: 'KB', split: 0.6, win: 'lat6' }, { w: 9, d: 8.2, h: 1.7, wall: 'KB', split: 0.6, win: 'lat5' }, { w: 7.6, d: 6.8, h: 1.6, wall: 'KB', split: 0.6, win: 'lat4' }, { w: 6.2, d: 5.5, h: 1.5, wall: 'KB', split: 0.6, win: 'lat4' }, { w: 5, d: 4.3, h: 1.6, wall: 'KB', split: 0.6, win: 'lat3' }],
    gables: [{ t: 0, f: 'fblr', k: 'hiyoku', w: 2.6 }, { t: 1, f: 'fblr', k: 'chi', w: 3.4 }, { t: 2, f: 'fblr', k: 'chi', w: 2.6 }, { t: 3, f: 'fblr', k: 'kara', w: 2.4 }],
    stairs: { w: 2.4, run: 3.6, door: true }
  },
  azuchi: {
    lv: 9, roof: '#5a6f86', gold: true, goldShachi: true,
    base: { h: 2.4, b: 1 }, topH: 1.4,
    tiers: [
      { w: 10.4, d: 9.4, h: 1.7, wall: 'KW', split: 0.6, win: 'lat5' }, { w: 9, d: 8, h: 1.6, wall: 'KW', split: 0.6, win: 'lat5', big: 'x', bh: 3 },
      { w: 6, d: 6, h: 1.7, wall: 'R', win: 'kato1', oct: true, rail: 'red' }, { w: 4, d: 4, h: 1.6, wall: 'GD', win: 'kato2', rail: 'black' }],
    gables: [{ t: 0, f: 'fb', k: 'hiyoku', w: 2.4 }, { t: 1, f: 'fb', k: 'chi', w: 4.2 }],
    stairs: { w: 2, run: 3.4, door: true }
  }
};
export const IDS = Object.keys(CASTLES);
export const BOSSES = IDS.filter(k => CASTLES[k].lv === 9);

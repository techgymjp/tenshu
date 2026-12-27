// 城の形を組み立てる（瓦屋根・破風・壁・窓・石垣・木）。素材ごとに頂点を1つにまとめ、描画の回数を減らす。
import * as THREE from 'three';

export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const I4 = new THREE.Matrix4();

// ---------------- 頂点の入れ物 ----------------
export class Builder {
  constructor(detail) { this.detail = detail; this.b = {}; this.m = new THREE.Matrix4(); this.v = new THREE.Vector3(); this.n = new THREE.Vector3(); }
  bucket(k) { return this.b[k] || (this.b[k] = { p: [], n: [], u: [], c: [], i: [] }); }
  push(B, M, x, y, z, nx, ny, nz, u, v, c) {
    this.v.set(x, y, z).applyMatrix4(M); this.n.set(nx, ny, nz).transformDirection(M);
    B.p.push(this.v.x, this.v.y, this.v.z); B.n.push(this.n.x, this.n.y, this.n.z); B.u.push(u, v);
    if (typeof c === 'number') B.c.push(c, c, c); else B.c.push(c[0], c[1], c[2]);
  }
  mat(L) { return this.m2 = new THREE.Matrix4().multiplyMatrices(this.m, L || I4); }
  // fn(u,v) -> [x,y,z,U,V,明るさ]
  grid(k, nu, nv, fn, L) {
    const B = this.bucket(k), M = this.mat(L), o = B.p.length / 3, P = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(fn(i / nu, j / nv));
    const at = (i, j) => P[Math.min(nv, Math.max(0, j)) * (nu + 1) + Math.min(nu, Math.max(0, i))];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const a = at(i - 1, j), b = at(i + 1, j), c = at(i, j - 1), d = at(i, j + 1), q = at(i, j);
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
      this.push(B, M, q[0], q[1], q[2], nx / l, ny / l, nz / l, q[3], q[4], q[5] ?? 1);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = o + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; B.i.push(a, b, d, a, d, c);
    }
  }
  box(k, x, y, z, w, h, d, L, c = 1) { // 中心 x,z ／ 下端 y
    const B = this.bucket(k), M = this.mat(L), a = w / 2, e = d / 2;
    const F = [[0, 0, 1, 1, 0, 0, w, a, e], [0, 0, -1, -1, 0, 0, w, a, e], [1, 0, 0, 0, 0, -1, d, e, a], [-1, 0, 0, 0, 0, 1, d, e, a]];
    for (const [nx, ny, nz, tx, , tz, len, hl, off] of F) {
      const o = B.p.length / 3;
      for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) this.push(B, M, x + tx * hl * s + nx * off, y + h * t, z + tz * hl * s + nz * off, nx, ny, nz, s * len / 2, y + h * t, c);
      B.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    for (const t of [0, 1]) {
      const o = B.p.length / 3, s = t ? 1 : -1;
      for (const [p, q] of [[-1, s], [1, s], [1, -s], [-1, -s]]) this.push(B, M, x + a * p, y + h * t, z + e * q, 0, s, 0, x + a * p, z + e * q, t ? c : c * 0.7);
      B.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
  }
  quad(k, x, y, z, w, h, L, c = 1) {
    const B = this.bucket(k), M = this.mat(L), o = B.p.length / 3;
    for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) this.push(B, M, x + w / 2 * s, y + h * t, z, 0, 0, 1, (s + 1) / 2, t, c);
    B.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  // 平らな多角形（pts は [x,y]、z は一定）
  fan(k, pts, z, L, c = 1) {
    const B = this.bucket(k), M = this.mat(L), o = B.p.length / 3;
    for (const [x, y] of pts) this.push(B, M, x, y, z, 0, 0, 1, x, y, c);
    for (let i = 1; i < pts.length - 1; i++) B.i.push(o, o + i, o + i + 1);
  }
  tube(k, pts, r, seg = 6, L, c = 1) { // pts: [[x,y,z],...]、r は数字か関数
    const V = pts.map(p => new THREE.Vector3(...p)), n = V.length - 1;
    const fr = V.map((p, i) => { const t = V[Math.min(n, i + 1)].clone().sub(V[Math.max(0, i - 1)]).normalize(); const s = Math.abs(t.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0); const a = s.clone().cross(t).normalize(); return [a, t.clone().cross(a)]; });
    this.grid(k, seg, n, (u, v) => {
      const i = Math.round(v * n), a = -u * TAU, R = typeof r === 'function' ? r(v) : r, [X, Y] = fr[i], q = V[i];
      return [q.x + (X.x * Math.cos(a) + Y.x * Math.sin(a)) * R, q.y + (X.y * Math.cos(a) + Y.y * Math.sin(a)) * R, q.z + (X.z * Math.cos(a) + Y.z * Math.sin(a)) * R, u, v * n, c];
    }, L);
  }
  geometry(k) {
    const B = this.b[k], g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3));
    g.setIndex(B.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(B.i, 1) : new THREE.Uint16BufferAttribute(B.i, 1));
    return g;
  }
}

// ---------------- 平面形 ----------------
const FACES = ['f', 'r', 'b', 'l'];
const rect = (w, d) => [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]];
const octa = w => { const a = w / 2, b = a * 0.4142; return [[-b, a], [b, a], [a, b], [a, -b], [b, -a], [-b, -a], [-a, -b], [-a, b]]; };
const polyOf = (t, o = 0) => (t.oct ? octa(t.w + o * 2) : rect(t.w + o * 2, t.d + o * 2));
const edges = p => p.map((A, i) => [A, p[(i + 1) % p.length]]);
const faceName = (i, n) => FACES[Math.floor(i * 4 / n)];
// 辺の座標系：X=正面から見て右、Z=外向き、原点=辺の中央
function edgeFrame(A, B, y = 0) {
  const l = Math.hypot(B[0] - A[0], B[1] - A[1]), tx = (B[0] - A[0]) / l, tz = (B[1] - A[1]) / l;
  const M = new THREE.Matrix4().makeBasis(new THREE.Vector3(tx, 0, tz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-tz, 0, tx));
  return M.setPosition((A[0] + B[0]) / 2, y, (A[1] + B[1]) / 2);
}
const faceFrame = (f, w, d, y = 0) => { const [A, B] = edges(rect(w, d))[FACES.indexOf(f)]; return edgeFrame(A, B, y); };
const at = (M, x, y, z) => M.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z));
const per = (o, f) => (o && typeof o === 'object' ? o[f] || '' : o || '');

// ---------------- 屋根 ----------------
const RIB = 0.34; // 丸瓦の間隔
const slope = v => 0.72 * v + 0.28 * v * v; // 軒先はゆるく、上ほど急な反り
// 瓦の丸い列。pt(t) は坂に沿った点（t: 0=軒先 1=上）
function rib(T, pt, side, up, n, L) {
  const r = 0.085, seg = 4;
  T.grid('rib', seg, n, (u, v) => {
    const p = pt(v), a = Math.PI * u, c = -Math.cos(a) * r, s = Math.sin(a) * r * 1.15;
    return [p[0] + side[0] * c + up[0] * s, p[1] + up[1] * s, p[2] + side[2] * c + up[2] * s, u, v, 0.72 + 0.28 * Math.sin(a)];
  }, L);
  const e = pt(0); // 軒丸瓦
  T.fan('rib', Array.from({ length: 7 }, (_, i) => { const a = i / 7 * TAU; return [Math.cos(a) * 0.105, Math.sin(a) * 0.105]; }), 0,
    (L || I4).clone().multiply(new THREE.Matrix4().makeBasis(new THREE.Vector3(...side), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-side[2], 0, side[0])).setPosition(e[0], e[1] + 0.02, e[2])).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.02)), 0.9);
}
// 四方へ流れる屋根（outer の軒から inner まで）。wall は軒裏が届く壁の平面形
function skirt(T, outer, inner, wall, yE, yI, lift, wood) {
  const E = edges(outer), N = edges(inner), Wl = edges(wall), TH = 0.17;
  E.forEach(([A, B], i) => {
    const [C, D] = N[i], M = edgeFrame(A, B), inv = M.clone().invert();
    const loc = p => { const v = new THREE.Vector3(p[0], 0, p[1]).applyMatrix4(inv); return [v.x, v.z]; };
    const a = loc(A), b = loc(B), c = loc(C), d = loc(D), run = -c[1], rise = yI - yE, len = Math.hypot(run, rise);
    const pt = (x, v) => { const lo = lerp(a[0], c[0], v), hi = lerp(b[0], d[0], v), u = hi > lo ? (x - lo) / (hi - lo) : 0.5; return [x, yE + rise * slope(v) + lift * Math.pow(Math.abs(2 * Math.min(1, Math.max(0, u)) - 1), 4) * (1 - v) * (1 - v), -run * v]; };
    const ao = v => 1 - 0.38 * Math.pow(v, 4);
    T.grid('roof', T.detail ? 16 : 10, T.detail ? 6 : 4, (u, v) => { const x = lerp(lerp(a[0], c[0], v), lerp(b[0], d[0], v), u), p = pt(x, v); return [...p, x / RIB / 4, v * len / 1.6, ao(v)]; }, M);
    // 軒先の厚みと軒裏
    T.grid('eave', T.detail ? 16 : 10, 1, (u, v) => { const x = lerp(a[0], b[0], u), p = pt(x, 0); return [x, p[1] - TH * (1 - v), 0.005, x, v, 0.95]; }, M);
    const w0 = loc(Wl[i][0]), w1 = loc(Wl[i][1]);
    T.grid(wood ? 'soffitW' : 'soffit', T.detail ? 16 : 10, 1, (u, v) => { const x0 = lerp(a[0], b[0], u), x1 = lerp(w0[0], w1[0], u), p = pt(x0, 0); return [lerp(x0, x1, 1 - v), lerp(p[1] - TH, yE - TH + 0.16, 1 - v), lerp(0, w0[1], 1 - v), lerp(x0, x1, 1 - v) * 2.2, v, lerp(0.95, 0.5, 1 - v)]; }, M);
    if (T.detail && len > 0.2) {
      const L = b[0] - a[0], n = Math.floor(L / RIB), up = [0, run / len, rise / len];
      for (let j = 0; j <= n; j++) {
        const x = (j - n / 2) * RIB; let vm = 1; // 隅棟にぶつかる所まで
        if (x < c[0]) vm = Math.min(vm, (x - a[0]) / (c[0] - a[0])); if (x > d[0]) vm = Math.min(vm, (b[0] - x) / (b[0] - d[0]));
        if (vm > 0.06) rib(T, t => pt(x, t * vm), [1, 0, 0], up, vm > 0.6 ? 4 : 2, M);
      }
    }
    // 隅棟
    const hip = []; for (let k = 0; k <= 6; k++) { const v = k / 6 * 1, p = pt(lerp(a[0], c[0], v), v); hip.push([p[0], p[1] + 0.1, p[2]]); }
    if (Math.hypot(c[0] - a[0], run) > 0.15) { T.tube('ridge', hip, v => (v < 0.05 ? 0.15 : 0.12), T.detail ? 6 : 4, M); if (T.detail) T.box('ridge', hip[0][0], hip[0][1] - 0.08, hip[0][2], 0.2, 0.32, 0.1, M); }
  });
}
// 破風の断面。t: -1..1
const PROF = {
  chi: t => { const a = 1 - Math.abs(t); return 0.74 * a + 0.26 * a * a; },
  kara: t => { const a = Math.min(1, Math.abs(t)); return Math.pow(0.5 + 0.5 * Math.cos(Math.PI * a), 0.85) + 0.1 * Math.pow(a, 6); }
};
// 破風のついた屋根。原点は正面の下端中央、+Z が外。len だけ奥へ延びる。both で奥の面にも破風
function gable(T, kind, w, h, len, L, o = {}) {
  const f = PROF[kind], n = T.detail ? (kind === 'kara' ? 24 : 16) : (kind === 'kara' ? 14 : 10), a = w / 2, ov = o.ov ?? 0.3, TH = 0.16;
  const y = t => h * f(t), arc = Math.hypot(a, h) / 1.6;
  const z0 = ov, z1 = o.both ? -len - ov : -len;
  T.grid('roof', n, 1, (u, v) => { const t = u * 2 - 1; return [t * a, y(t), lerp(z0, z1, v), lerp(z0, z1, v) / RIB / 4, Math.abs(t) * arc, 1]; }, L);
  T.grid('soffitW', n, 1, (u, v) => { const t = u * 2 - 1; return [t * a * 0.99, y(t) - TH, lerp(z0, z1, v), t, v, 0.5]; }, L);
  if (T.detail) {
    const m = Math.floor((z0 - z1) / RIB);
    for (let j = 0; j <= m; j++) for (const s of [-1, 1]) {
      if (kind === 'kara') { if (s > 0) continue; T.tube('rib', Array.from({ length: 13 }, (_, i) => { const t = i / 6 - 1; return [t * a, y(t) + 0.03, z0 - 0.12 - j * RIB]; }), 0.07, 5, L, 0.9); }
      else { const ll = Math.hypot(a, h); rib(T, v => [s * a * (1 - v), y(1 - v), z0 - 0.12 - j * RIB], [0, 0, -s], [s * h / ll, a / ll, 0], 3, L); }
    }
  }
  for (const e of o.both ? [0, 1] : [0]) {
    const E = e ? L.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 0, -len)) : L;
    const bw = Math.min(0.34, 0.09 * w + 0.08);
    T.grid(o.board || 'board', n, 1, (u, v) => { const t = u * 2 - 1; return [t * a, y(t) - 0.03 - bw * (1 - v), ov + 0.02, t, v, 1]; }, E);          // 破風板
    T.grid('eave', n, 1, (u, v) => { const t = u * 2 - 1; return [t * a, y(t) - 0.04 + 0.08 * v, ov + 0.04, t, v, 0.8]; }, E);
    const pts = [[-a * 0.97, -0.3], [a * 0.97, -0.3]]; for (let i = n; i >= 0; i--) { const t = (i / n * 2 - 1); pts.push([t * a * 0.97, y(t) - 0.12]); }
    T.grid(o.face || 'gface', n, 1, (u, v) => { const t = (u * 2 - 1) * 0.97; return [t * a, lerp(-0.3, y(t) - 0.12, v), 0, t * a, lerp(-0.3, y(t), v), lerp(1, 0.6, v)]; }, E);                        // 妻壁
    if (o.gold || w > 2.2) { // 懸魚・金具
      const g = o.gold ? 'gold' : 'board', s = Math.min(0.5, w * 0.1);
      T.fan(g, [[0, -s * 1.5], [s * 0.7, -s * 0.7], [s * 0.9, -s * 0.1], [s * 0.3, s * 0.3], [-s * 0.3, s * 0.3], [-s * 0.9, -s * 0.1], [-s * 0.7, -s * 0.7]].map(([x, q]) => [x, q + h - bw - 0.1]), ov + 0.05, E);
      if (o.gold) for (const s2 of [-1, 1]) T.fan('gold', [[-0.22, -0.12], [0.22, -0.12], [0.22, 0.12], [-0.22, 0.12]].map(([x, q]) => [x + s2 * a * 0.86, q + y(0.86) - bw * 0.5]), ov + 0.05, E);
    }
    if (kind === 'chi' && w > 2.6 && !o.gold && T.detail) for (let x = -a * 0.5; x <= a * 0.5; x += 0.16) T.box('barD', x, 0.05, 0.02, 0.05, Math.max(0.05, y(x / a) - 0.55), 0.05, E); // 木連格子
    T.box('ridge', 0, h - 0.05, ov + 0.02, 0.34, 0.42, 0.12, E); // 鬼瓦
  }
  // 大棟
  T.box('ridge', 0, h - 0.06, (z0 + z1) / 2, 0.24, 0.26, z0 - z1, L); T.box('ridge', 0, h + 0.18, (z0 + z1) / 2, 0.34, 0.07, z0 - z1, L);
}
function shachi(T, L, k) { // しゃちほこ：頭を下に、尾を跳ね上げる（原点=棟の上、内側が -Z）
  const s = 0.62, P = [[0, 0.02, 0.1], [0, 0.18, 0.2], [0, 0.42, 0.16], [0, 0.62, 0.0], [0, 0.8, -0.1], [0, 0.96, -0.1]].map(p => p.map(v => v * s * 1.25));
  T.tube(k, P, v => s * (0.36 * (1 - v * v) + 0.06) * (v < 0.08 ? 0.75 : 1), 8, L);
  const q = P[5];
  for (const a of [-0.5, 0, 0.5]) T.tube(k, [q, [q[0], q[1] + 0.12 * s, q[2] + a * 0.3 * s], [q[0], q[1] + 0.3 * s, q[2] + a * s * 0.7]], v => 0.11 * s * (1.25 - v), 4, L);
  for (const a of [-1, 1]) T.fan(k, [[0, 0], [a * 0.34 * s, 0.12 * s], [a * 0.3 * s, 0.34 * s]], 0.14 * s, at(L, 0, 0.18 * s, 0));
}

// ---------------- 窓 ----------------
function kato(w, h) { const p = [], a = w / 2; p.push([-a * 1.12, 0], [a * 1.12, 0], [a, h * 0.35], [a * 0.95, h * 0.62]); for (const [x, y] of [[0.78, 0.8], [0.42, 0.89], [0.16, 0.95], [0, 1.02], [-0.16, 0.95], [-0.42, 0.89], [-0.78, 0.8]]) p.push([a * x, h * y]); p.push([-a * 0.95, h * 0.62], [-a, h * 0.35]); return p; }
function windows(T, L, spec, w, h, wall, y0 = 0) {
  const m = /^([a-z]+)(\d+)$/.exec(spec); if (!m) return;
  const k = m[1], n = +m[2], step = w * 0.88 / n, dark = wall[0] === 'K' || wall === 'WD' || wall === 'R' || wall === 'GD' || wall === 'WL';
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * step;
    if (k === 'lat') {
      const ww = Math.min(1.1, step * 0.62), hh = h * 0.42, y = y0 + h * 0.36, nb = Math.max(3, Math.round(ww / 0.2)), bm = wall === 'R' ? 'red' : dark ? 'barD' : 'barW';
      T.quad('hole', x, y, 0.015, ww, hh, L);
      for (let b = 0; b < nb; b++) T.box(bm, x + ((b + 0.5) / nb - 0.5) * ww, y, 0.04, ww / nb * 0.45, hh, 0.08, L);
      T.box(bm, x, y - 0.06, 0.05, ww + 0.14, 0.07, 0.13, L); T.box(bm, x, y + hh, 0.05, ww + 0.14, 0.07, 0.13, L);
    } else if (k === 'kato') {
      const ww = Math.min(1.05, step * 0.6), hh = h * 0.6, y = y0 + h * 0.22;
      T.fan(wall === 'KW' || wall === 'K' ? 'gold' : 'lacq', kato(ww * 1.25, hh * 1.12).map(p => [p[0] + x, p[1] + y - hh * 0.05]), 0.02, L);
      T.fan('hole', kato(ww, hh).map(p => [p[0] + x, p[1] + y]), 0.035, L);
      for (const b of [-0.25, 0, 0.25]) T.box('lacq', x + b * ww, y, 0.045, 0.05, hh * 0.85, 0.03, L);
    } else if (k === 'sama') {
      const sq = i % 2, y = y0 + h * 0.36, ww = sq ? 0.24 : 0.15, hh = sq ? 0.24 : 0.44;
      T.quad(dark ? 'barD' : 'barW', x, y - 0.05, 0.012, ww + 0.1, hh + 0.1, L, 0.8); T.quad('hole', x, y, 0.02, ww, hh, L);
    } else if (k === 'open') {
      const ww = step * 0.86, hh = h * 0.66, y = y0 + h * 0.08;
      T.quad('hole', x, y, 0.015, ww, hh, L); T.quad('shoji', x - ww * 0.27, y, 0.03, ww * 0.42, hh, L); T.quad('shoji', x + ww * 0.27, y, 0.03, ww * 0.42, hh, L);
      for (const s of [-0.5, 0.5]) T.box(wall === 'R' ? 'red' : wall === 'KG' ? 'lacq' : 'wood', x + s * step, y0, 0.03, 0.12, h, 0.12, L);
    }
  }
}

// ---------------- 建物1棟 ----------------
function keep(T, S, top) {
  const tiers = S.tiers, t0 = tiers[0], base = S.base, wood = !!S.red;
  // 石垣
  const bp = polyOf(t0, 0.22), bh = base.h, cv = base.curve || 1.7, stone = base.light ? 'stoneL' : 'stone';
  edges(bp).forEach(([A, B]) => {
    const M = edgeFrame(A, B), hl = Math.hypot(B[0] - A[0], B[1] - A[1]) / 2, U = Math.random();
    T.grid(stone, 6, T.detail ? 10 : 6, (u, v) => { const o = base.b * Math.pow(1 - v, cv), x = (u * 2 - 1) * (hl + o); return [x, v * bh, o, x / 4 + U, v * bh / 4, 0.72 + 0.28 * Math.min(1, v * 3)]; }, M);
  });
  T.box(stone, 0, bh - 0.02, 0, t0.w + 0.44, 0.04, (t0.oct ? t0.w : t0.d) + 0.44);
  let y = bh; // いまの重の床
  tiers.forEach((t, i) => {
    const P = polyOf(t), nx = tiers[i + 1], last = !nx, E = edges(P), e = t.e ?? 0.8, Y = y + t.h, yb = i && !tiers[i - 1].flush ? y - 1.6 : y; // 屋根なしで続く階は、壁どうしが同じ面で重ならないように
    // 壁
    E.forEach(([A, B], j) => {
      const f = faceName(j, E.length), wall = per(t.wall || 'W', f), M = edgeFrame(A, B), w = Math.hypot(B[0] - A[0], B[1] - A[1]);
      const low = { W: 'plaster', K: 'plank', KW: 'plank', KG: 'lacq', KB: 'copper', R: 'redwall', I: 'iron', WD: 'woodwall', WL: 'woodwall', GD: 'goldwall' }[wall], high = { KW: 'plaster', KB: 'plaster', WL: 'plaster' }[wall] || low;
      const ys = y + t.h * (t.split ?? 0.6), strip = (k, a, b) => T.grid(k, 1, 6, (u, v) => { const q = lerp(a, b, v), x = (u - 0.5) * w; return [x, q, 0, x / 2.4, q / 2.4, (1 - 0.55 * Math.pow(Math.max(0, (q - (Y - 0.9)) / 0.9), 0.8)) * (i ? 0.82 + 0.18 * Math.min(1, Math.max(0, (q - y) / 0.5)) : 1)]; }, M);
      if (high !== low) { strip(low, yb, ys); strip(high, ys, Y + 0.02); T.box('barD', 0, ys - 0.04, 0.03, w + 0.06, 0.09, 0.08, M); } else strip(low, yb, Y + 0.02);
      const bay = (S.bays || []).some(q => q.t === i && q.f.includes(f));
      if (!bay) windows(T, M, per(t.win, f), w, t.h, wall, y);
      if (wall === 'KG') for (const s of [-1, 1]) { // 金の虎のかわりの金の飾り
        T.fan('gold', [[-0.55, 0], [-0.4, 0.22], [0, 0.18], [0.3, 0.36], [0.6, 0.24], [0.5, 0.02]].map(p => [p[0] * s * 0.75 + s * w * 0.31, p[1] + y + 0.12]), 0.05, M);
      }
      if (wall === 'R' || wall === 'WD') for (let q = 0; q <= 4; q++) T.box(wall === 'R' ? 'red' : 'wood', (q / 4 - 0.5) * w, y, 0.03, 0.14, t.h, 0.12, M);
    });
    if (t.rail) { // 廻縁と高欄
      const rp = polyOf(t, 0.5), m = { red: 'red', black: 'lacq', wood: 'wood' }[t.rail];
      edges(rp).forEach(([A, B]) => {
        const M = edgeFrame(A, B), w = Math.hypot(B[0] - A[0], B[1] - A[1]);
        T.box(m, 0, y - 0.1, -0.3, w - 0.02, 0.15, 0.62, M);
        for (const q of [0.2, 0.36, 0.5]) T.box(m, 0, y + q, 0, w + 0.12, 0.05, 0.06, M);
        const n = Math.max(2, Math.round(w / 0.9)); for (let q = 0; q <= n; q++) T.box(m, (q / n - 0.5) * w, y, 0, 0.08, 0.56, 0.08, M);
      });
    }
    if (S.flat) { T.box('ridge', 0, Y, 0, t.w + 0.1, 0.1, t.d + 0.1); return; }
    if (t.flush) { // 屋根なしで次の階へ
      const W = Math.max(t.w, nx.w), D = Math.max(t.d, nx.d); T.box(nx.w > t.w ? 'soffitW' : t.wall === 'K' ? 'plank' : 'plaster', 0, Y - 0.08, 0, W + 0.12, 0.1, D + 0.12, null, 0.8);
      t.yE = Y; y = Y; return;
    }
    // 屋根
    const yE = Y - e * 0.3, eP = polyOf(t, e), lift = Math.min(0.55, 0.058 * t.w), g = { gold: S.gold };
    let yN;
    if (last || t.big) {
      const ax = (last ? S.ridge : t.big) || (t.w >= t.d ? 'x' : 'z'), rh = last ? S.topH : t.bh * 0.78;
      const iw = ax === 'x' ? t.w * (last ? 0.8 : 0.93) : t.w * 0.86, id = ax === 'x' ? t.d * 0.86 : t.d * (last ? 0.8 : 0.93);
      const yI = Y + 0.28, inner = t.oct ? octa(t.w * 0.8) : rect(iw, id);
      skirt(T, eP, inner, P, yE, yI, lift, wood);
      const span = ax === 'x' ? id : iw, len = ax === 'x' ? iw : id, turn = ax === 'x' ? new THREE.Matrix4().makeRotationY(Math.PI / 2) : new THREE.Matrix4();
      const G = turn.clone().multiply(new THREE.Matrix4().makeTranslation(0, yI - 0.1, len / 2 - 0.25));
      gable(T, 'chi', span + 0.15, rh, len - 0.5, G, { both: true, ov: 0.35, gold: S.gold, face: S.red ? 'redwall' : 'gface', board: S.red ? 'red' : 'board' });
      if (last && S.shachi !== false && top !== 'mini') for (const s of [0, 1]) {
        const M = turn.clone().multiply(new THREE.Matrix4().makeTranslation(0, yI - 0.1 + rh + 0.2, (s ? -1 : 1) * (len / 2 - 0.05))).multiply(new THREE.Matrix4().makeRotationY(s ? Math.PI : 0));
        shachi(T, M, S.goldShachi ? 'gold' : S.dragon ? 'dragon' : 'ridge');
      }
      if (last) return finish(T, S, tiers);
      const cross = ax === 'x' ? nx.d / id : nx.w / iw;
      yN = yI + Math.max(rh * PROF.chi(Math.min(1, cross)), rh - 0.8 * nx.h);
    } else {
      const run = Math.max((t.w - nx.w) / 2, ((t.oct ? t.w : t.d) - nx.d) / 2), yI = Y + 0.12 + run * 0.62;
      const inner = t.oct ? octa(nx.w) : polyOf({ ...nx, oct: false });
      skirt(T, eP, t.oct ? octa(nx.w * 0.98) : inner, P, yE, yI, lift, wood); yN = yI;
    }
    t.yE = yE; y = yN;
  });
}
// 破風・張り出し・玄関・石段
function finish(T, S, tiers) {
  const t0 = tiers[0], bh = S.base.h; let y = bh; const ys = [];
  { // 各重の床の高さをもう一度求める（keep と同じ計算）
    tiers.forEach((t, i) => { ys[i] = y; const nx = tiers[i + 1], Y = y + t.h; if (!nx) return; if (t.flush) { y = Y; return; }
      if (t.big) { const rh = t.bh * 0.78, ax = t.big, id = ax === 'x' ? t.d * 0.86 : t.d * 0.93, iw = ax === 'x' ? t.w * 0.93 : t.w * 0.86; y = Y + 0.28 + Math.max(rh * PROF.chi(Math.min(1, ax === 'x' ? nx.d / id : nx.w / iw)), rh - 0.8 * nx.h); }
      else y = Y + 0.12 + Math.max((t.w - nx.w) / 2, ((t.oct ? t.w : t.d) - nx.d) / 2) * 0.62; });
  }
  for (const g of S.gables || []) for (const f of g.f) {
    const t = tiers[g.t], nx = tiers[g.t + 1], e = t.e ?? 0.8, Y = ys[g.t] + t.h, F = faceFrame(f, t.w, t.d);
    const half = 'fb'.includes(f) ? t.d / 2 : t.w / 2, back = nx ? ('fb'.includes(f) ? nx.d / 2 : nx.w / 2) : half * 0.45;
    const o = { gold: S.gold && g.k !== 'hiyoku', face: g.plain ? 'redwall' : 'gface', board: g.plain ? 'red' : g.k === 'kara' && S.gold ? 'lacq' : 'board' };
    if (g.k === 'kara') { const z = e * 0.82; gable(T, 'kara', g.w, g.w * 0.25, half + z - back + 0.2, at(F, g.x || 0, Y - e * 0.16, z), { ...o, ov: 0.24 }); }
    else {
      const z = e * 0.36, h = Math.min(g.w * 0.46, nx ? 9 : S.topH), yb = Y - 0.02;
      for (const x of g.k === 'hiyoku' ? [-g.w * 0.53, g.w * 0.53] : [g.x || 0]) gable(T, 'chi', g.w, h, half + z - back + 0.3, at(F, x, yb, z), o);
    }
  }
  for (const b of S.bays || []) for (const f of b.f) {
    const t = tiers[b.t], F = faceFrame(f, t.w, t.d), y0 = ys[b.t], D = 0.42, k = per(t.wall || 'W', f) === 'WL' ? 'woodwall' : 'plaster';
    T.box(k, 0, y0 + t.h * 0.12, D / 2, b.w, t.h * 0.86, D, F);
    if (f === 'f' && !/sama/.test(per(t.win, 'f'))) windows(T, at(F, 0, 0, D), 'lat1', b.w * 1.2, t.h * 1.05, k === 'plaster' ? 'W' : 'WL', y0 + 0.02);
    else windows(T, at(F, 0, 0, D), 'sama3', b.w, t.h, 'W', y0);
    if (f === 'f' && b.w > 2) for (const s of [-1, 1]) windows(T, at(F, s * b.w * 0.33, 0, D), 'lat1', b.w * 0.42, t.h * 1.05, k === 'plaster' ? 'W' : 'WL', y0 + 0.02);
  }
  const F = faceFrame('f', t0.w, t0.d);
  const door = (M, w, h, y0) => { T.box('wood', 0, y0, 0.05, w + 0.3, h + 0.16, 0.14, M); T.quad('hole', 0, y0, 0.13, w, h, M); for (const s of [-1, 1]) { T.box('woodwall', s * w * 0.4, y0, 0.2, w * 0.2, h, 0.05, M); T.box('barD', s * w * 0.4, y0 + h * 0.5, 0.23, w * 0.2, 0.06, 0.03, M); } };
  let zf = 0.22;
  if (S.porch) {
    const p = S.porch, m = p.red ? 'red' : 'wood'; zf = p.d + 0.5;
    T.box(S.base.light ? 'stoneB' : 'stoneC', 0, 0, zf / 2, p.w + 0.7, bh, zf, F);
    for (const s of [-1, 1]) for (const z of [0.2, p.d]) T.box(m, s * p.w * 0.42, bh, z, 0.24, p.h, 0.24, F);
    T.box(m, 0, bh + p.h - 0.22, p.d, p.w * 0.95, 0.24, 0.2, F); door(F, p.w * 0.42, p.h * 0.72, bh);
    gable(T, 'kara', p.w + 0.9, p.w * 0.24 + 0.15, p.d + 0.3, at(F, 0, bh + p.h, p.d + 0.15), { gold: S.gold, ov: 0.35, face: p.red ? 'redwall' : 'gface', board: p.red ? 'red' : 'lacq' });
  }
  if (S.stairs) {
    const s = S.stairs, n = T.detail ? 14 : 9; if (!S.porch) { zf = 0.9; T.box('stoneC', 0, 0, zf / 2, s.w + 0.8, bh, zf, F); }
    for (let i = 0; i < n; i++) { const h = bh * (1 - (i + 1) / (n + 1)); T.box('stoneB', 0, 0, zf + (i + 0.5) * s.run / n, s.w + (s.flare || 0) * i / n, h, s.run / n, F, i % 2 ? 0.94 : 1); }
    if (!s.flare) for (const q of [-1, 1]) for (let i = 0; i < 5; i++) T.box('stoneC', q * (s.w / 2 + 0.2), 0, zf + (i + 0.5) * s.run / 5, 0.4, bh * (1 - (i + 0.4) / 5) + 0.1, s.run / 5, F);
    if (s.door) { door(F, s.w * 0.75, t0.h * 0.72, bh); gable(T, 'chi', s.w * 1.25, 0.55, 0.8, at(F, 0, bh + t0.h * 0.84, 0.7), { ov: 0.2 }); }
    if (S.dragons) for (const q of [-1, 1]) { // 大龍柱
      const X = q * (s.w / 2 + 1.1), Z = zf + s.run + 0.2; T.box('stoneB', X, 0, Z, 0.7, 0.3, 0.7, F);
      T.tube('stoneB', Array.from({ length: 22 }, (_, i) => { const v = i / 21; return [X + Math.cos(v * 15) * 0.13, 0.3 + v * 2.3, Z + Math.sin(v * 15) * 0.13]; }), v => 0.2 * (1 - v * 0.2), 7, F);
      T.box('stoneB', X, 2.5, Z + 0.12, 0.42, 0.34, 0.6, F); for (const h of [-1, 1]) T.tube('stoneB', [[X + h * 0.12, 2.8, Z], [X + h * 0.2, 3.05, Z - 0.15]], v => 0.06 * (1.1 - v), 4, F);
    }
  }
  if (S.gate) { const g = S.gate, z = 0.22 + S.base.b * 0.75; T.box('stoneC', 0, 0, z - 0.4, g.w + 1, g.h + 0.4, 0.9, F); T.box('wood', 0, g.h, z + 0.06, g.w + 0.7, 0.24, 0.16, F); door(at(F, 0, 0, z + 0.02), g.w * 0.85, g.h, 0); }
}

export function buildCastle(T, S) {
  T.m.identity(); keep(T, S);
  for (const a of S.annex || []) { T.m.makeTranslation(a.x, 0, a.z); keep(T, { roof: S.roof, gold: S.gold, goldShachi: S.goldShachi, ...a.s }); }
  T.m.identity();
}

// ---------------- 木 ----------------
export function tree(T, x, z, kind, s, y0 = 0) {
  const L = new THREE.Matrix4().makeTranslation(x, y0, z).multiply(new THREE.Matrix4().makeRotationY(rand(0, TAU))).multiply(new THREE.Matrix4().makeScale(s, s, s));
  const cols = { pine: [[0.13, 0.24, 0.12], [0.2, 0.33, 0.16]], sakura: [[0.95, 0.66, 0.74], [1, 0.86, 0.9]], green: [[0.2, 0.36, 0.12], [0.4, 0.56, 0.2]], momiji: [[0.7, 0.13, 0.05], [0.95, 0.42, 0.1]], snow: [[0.55, 0.62, 0.64], [0.95, 0.97, 1]], bg: [[0.42, 0.42, 0.42], [1, 1, 1]] }[kind];
  const pine = kind === 'pine' || kind === 'snow', bend = rand(-0.25, 0.25);
  T.tube('bark', [[0, 0, 0], [bend, 0.5, 0.05], [-bend * 0.4, 1, 0], [bend * 0.3, 1.5, 0]], v => 0.1 * (1.15 - v), 5, L);
  const pads = pine ? [[bend * 0.3, 1.65, 0, 0.6, 0.24], [0.5, 1.2, 0.1, 0.5, 0.18], [-0.52, 1.0, -0.1, 0.55, 0.18], [0.1, 0.95, 0.5, 0.45, 0.16], [0, 1.25, -0.5, 0.45, 0.16]] : [[0, 1.6, 0, 0.75, 0.55], [0.45, 1.25, 0.2, 0.55, 0.4], [-0.45, 1.3, -0.15, 0.6, 0.42]];
  const n = T.detail ? 26 : 13, B = T.bucket('leaf'), M = T.mat(L), P = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3();
  for (const [px, py, pz, r, h] of pads) for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), c = rand(-0.5, 1), q = Math.sqrt(1 - c * c), nx = Math.cos(a) * q, ny = c, nz = Math.sin(a) * q, w = r * rand(0.35, 0.55) * (T.detail ? 1 : 1.35);
    P.set(px + nx * r * 0.8, py + ny * h * 0.8, pz + nz * r * 0.8); X.set(rand(-1, 1), rand(-0.3, 0.3), rand(-1, 1)).normalize(); Y.set(rand(-0.4, 0.4), 1, rand(-0.4, 0.4)).cross(X).normalize().cross(X).normalize();
    if (pine) Y.lerp(new THREE.Vector3(nx, 0.2, nz), 0.6).normalize();
    const k = (ny + 0.5) / 1.5 * rand(0.7, 1.1), col = cols[0].map((v, j) => lerp(v, cols[1][j], Math.min(1, k)) * lerp(0.7, 1, Math.max(0, ny))), o = B.p.length / 3;
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) T.push(B, M, P.x + (X.x * u + Y.x * v) * w, P.y + (X.y * u + Y.y * v) * w, P.z + (X.z * u + Y.z * v) * w, nx, ny + 0.4, nz, (u + 1) / 2, (v + 1) / 2, col);
    B.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
}

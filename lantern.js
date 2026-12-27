// 春日灯籠。下から 基礎・反花・竿（節つき）・中台（請花）・火袋・笠（蕨手つき）・宝珠
import { Builder, TAU } from './builder.js';

const HEX = TAU / 6;
// 六角の一辺の上の点。r は角までの距離、s は辺の上の位置 0〜1
const side = (k, s, r, y) => { const a = (k - 0.5) * HEX, b = a + HEX; return [(Math.sin(a) * (1 - s) + Math.sin(b) * s) * r, y, (Math.cos(a) * (1 - s) + Math.cos(b) * s) * r]; };
const mix = (a, b, t) => a + (b - a) * t;
const tone = (l, moss = 0) => [l * (1 - 0.34 * moss), l * (1 - 0.12 * moss), l * (1 - 0.5 * moss)];

export function buildLantern(low) {
  const T = new Builder(!low), S = 'lantern', L = 'lamp';
  // 六角の段：pr = [半径, 高さ, 明るさ]。下の内側から外を回って上の内側へ並べる
  const hex = (pr, moss = 0) => { for (let k = 0; k < 6; k++) for (let i = 0; i < pr.length - 1; i++) { const p = pr[i], q = pr[i + 1]; T.grid(S, 1, 1, (u, v) => { const r = mix(p[0], q[0], v), P = side(k, u, r, mix(p[1], q[1], v)); return [...P, (u - 0.5) * r, P[1] + r, tone(mix(p[2], q[2], v), moss)]; }); } };
  // 丸い部分：花びらの数 n、ふくらみ d
  const round = (pr, n = 0, d = 0, seg = low ? 18 : 48, moss = 0) => {
    const m = pr.length - 1; T.grid(S, seg, m, (u, v) => { const p = pr[Math.round(v * m)], a = u * TAU, w = n ? Math.abs(Math.sin(a * n / 2)) : 1, r = p[0] * (1 - d * (1 - Math.sqrt(w)) * (p[3] ?? 1)); return [Math.sin(a) * r, p[1], Math.cos(a) * r, a * 0.3, p[1], tone(p[2] * (n ? 0.62 + 0.38 * Math.sqrt(w) : 1), moss)]; });
  };

  // 基礎：地面の石、六角の台、下向きの蓮（反花）
  hex([[0.5, -0.03, 0.5], [0.5, 0.05, 0.75], [0.47, 0.075, 0.9], [0.4, 0.078, 0.62]], 0.7);
  hex([[0.41, 0.075, 0.55], [0.41, 0.17, 0.92], [0.385, 0.195, 1], [0.3, 0.197, 0.7]], 0.5);
  round([[0.355, 0.195, 0.6], [0.352, 0.225, 0.95], [0.31, 0.268, 1.05], [0.24, 0.298, 0.95, 0.6], [0.185, 0.312, 0.7, 0], [0.15, 0.314, 0.5, 0]], 12, 0.2, low ? 24 : 72, 0.35);
  // 竿：上中下の節
  const R = 0.128, ring = y => [[R, y - 0.04, 0.62], [R + 0.03, y - 0.034, 0.9], [R + 0.043, y, 1.08], [R + 0.03, y + 0.034, 1], [R, y + 0.04, 0.66]];
  round([[R + 0.02, 0.31, 0.55], ...ring(0.36), [R, 0.45, 0.95], [R, 0.6, 1], ...ring(0.67), [R, 0.76, 1], [R, 0.9, 0.95], ...ring(0.98), [R + 0.01, 1.03, 0.6]], 0, 0, low ? 12 : 28);
  // 中台：上向きの蓮（請花）と、彫りくぼめた六角の台
  round([[0.14, 1.02, 0.5, 0], [0.2, 1.035, 0.6, 0.5], [0.285, 1.075, 0.85], [0.335, 1.13, 1.05], [0.342, 1.165, 0.95], [0.28, 1.166, 0.5, 0]], 12, 0.18, low ? 24 : 72);
  hex([[0.3, 1.164, 0.45], [0.4, 1.166, 0.6], [0.4, 1.195, 1], [0.378, 1.2, 0.6], [0.378, 1.25, 0.72], [0.4, 1.255, 0.9], [0.4, 1.285, 1.08], [0.37, 1.3, 1], [0.2, 1.3, 0.6]]);
  for (let k = 0; k < 6; k++) for (const s of low ? [0.5] : [0.27, 0.73]) { // 中台の彫り（格狭間）
    const a = k * HEX, w = low ? 0.26 : 0.13, m = new T.m.constructor().makeRotationY(a), x = (s - 0.5) * 0.378; T.box(S, x, 1.21, 0.378 * 0.866 + 0.002, w, 0.03, 0.012, m, 1.05);
  }
  // 火袋：柱と上下の框。正面と背面は格子の窓、横は丸窓と三日月窓の石の板
  const y0 = 1.3, y1 = 1.68, F = 0.285, ap = F * 0.866;
  hex([[0.1, y0, 0.5], [F, y0 + 0.001, 0.6], [F, y0 + 0.05, 0.95], [F - 0.05, y0 + 0.052, 0.7]]); hex([[F - 0.05, y1 - 0.05, 0.4], [F, y1 - 0.05, 0.7], [F, y1, 0.75], [0.1, y1, 0.4]]);
  for (let k = 0; k < 6; k++) {
    const m = new T.m.constructor().makeRotationY(k * HEX), c = side(k, 0, F - 0.02, 0);
    T.tube(S, [[c[0], y0 + 0.04, c[2]], [c[0], y1 - 0.04, c[2]]], 0.03, 6, null, 0.95);
    const h0 = y0 + 0.05, h = y1 - y0 - 0.1, z = ap - 0.035;
    if (k % 3 === 0) {
      T.box(L, 0, h0, z - 0.03, 0.235, h, 0.008, m);
      for (const x of [-0.065, 0, 0.065]) T.box(S, x, h0, z, 0.015, h, 0.02, m, 0.8); for (const t of [0.28, 0.68]) T.box(S, 0, h0 + h * t, z, 0.235, 0.014, 0.02, m, 0.8);
    } else {
      T.box(S, 0, h0, z - 0.012, 0.245, h, 0.02, m, 0.86);
      const moon = k % 2, n = low ? 14 : 28, cy = h0 + h * 0.5, r = 0.078; T.m.copy(m); // 表の面の灯り
      const pts = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU; pts.push([Math.cos(a) * r, cy + Math.sin(a) * r]); }
      T.fan(L, pts, z + 0.0005);
      if (moon) { const q = pts.map(([x, y]) => [0.032 + x * 0.8, cy + 0.022 + (y - cy) * 0.8]); T.fan(S, q, z + 0.002, null, 0.86); }
      T.m.identity(); const o = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU; o.push([Math.cos(a) * (r + 0.008), cy + Math.sin(a) * (r + 0.008), z]); } T.tube(S, o, 0.011, 5, m, 1.05); // 窓の縁
    }
  }
  // 笠：反りのある六角の屋根。角の稜線、軒の厚み、くるりと巻いた蕨手
  const RK = 0.6, y = 1.69, prof = v => { const r = mix(RK, 0.1, v); return [r, y + 0.085 + 0.245 * Math.pow(v, 1.55) + 0.05 * v]; };
  const lift = (s, r) => Math.pow(Math.abs(s - 0.5) * 2, 3) * 0.055 * Math.pow(r / RK, 3);
  const nu = low ? 6 : 12, nv = low ? 5 : 10;
  for (let k = 0; k < 6; k++) {
    T.grid(S, nu, nv, (u, v) => { const [r, h] = prof(v), P = side(k, u, r, h + lift(u, r)); return [...P, (u - 0.5) * r * 1.6, v * 0.6, tone(0.92 + 0.14 * v + 0.12 * Math.pow(Math.abs(u - 0.5) * 2, 8), 0.45 * (1 - v))]; });
    T.grid(S, nu, 1, (u, v) => [...side(k, u, RK - 0.014 * (1 - v), y + 0.03 + 0.055 * v + lift(u, RK)), u * 0.6, v * 0.06, tone(mix(0.6, 1.02, v), 0.25)]); // 軒の小口
    T.grid(S, nu, 1, (u, v) => { const r = mix(0.24, RK - 0.014, v); return [...side(k, u, r, mix(y - 0.012, y + 0.03 + lift(u, RK), v)), u * 0.6, r, mix(0.32, 0.55, v)]; }); // 軒裏
    const a = (k - 0.5) * HEX, at = (r, h) => [Math.sin(a) * r, h, Math.cos(a) * r], e = [];
    for (let i = 0; i <= 5; i++) { const [r, h] = prof(0.86 - i / 5 * 0.86); e.push(at(r, h + lift(0, r) + 0.004)); } T.tube(S, e, v => mix(0.014, 0.024, v), 5, null, 1.06); // 稜線
    const n = low ? 9 : 18, w = []; for (let i = 0; i <= n; i++) { const t = i / n, q = -0.35 + t * 5.1, R2 = mix(0.082, 0.026, t); w.push(at(RK - 0.03 + Math.sin(q) * R2 + 0.028, y + 0.215 - Math.cos(q) * R2)); }
    w.unshift(at(RK - 0.1, y + 0.128)); T.tube(S, w, v => mix(0.034, 0.02, v), low ? 5 : 8, null, 1.05); // 蕨手
  }
  // 宝珠：蓮の受け座と、先のとがった玉
  round([[0.1, 2.05, 0.55, 0], [0.12, 2.062, 0.9, 0], [0.095, 2.085, 0.7, 0], [0.13, 2.11, 0.9], [0.15, 2.15, 1.08], [0.11, 2.156, 0.6, 0]], 8, 0.16, low ? 16 : 48);
  round([[0.07, 2.15, 0.5], [0.108, 2.175, 0.8], [0.13, 2.22, 1], [0.126, 2.265, 1.05], [0.098, 2.31, 1.08], [0.056, 2.345, 1.08], [0.024, 2.375, 1.1], [0.002, 2.415, 1.1]], 0, 0, low ? 12 : 28);
  return { stone: T.geometry(S), lamp: T.geometry(L) };
}

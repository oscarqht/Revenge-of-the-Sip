import * as THREE from 'three';
import { vec } from './parts.js';
import { clamp, lerp } from './random.js';

const { sub, cross, dot, len, unit } = vec;
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const avg = (a, b) => unit([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);

/** Section across the ship's axis at z. `rake` leans it: metres of z per metre of height. */
export const at = (z, poly, o = {}) => ({ p: z, o: [0, o.y || 0, z], ax: [1, 0, 0], ay: [0, 1, o.rake || 0], poly, ...o });

/** Eight-sided hull outline: half width, height above and below the axis, and how far each corner is cut. */
export function oct(w, top, bottom, { side = 0.45, keel = side, deck = 0.6, floor = deck } = {}) {
  return [[w, -bottom * keel], [w, top * side], [w * deck, top], [-w * deck, top], [-w, top * side], [-w, -bottom * keel], [-w * floor, -bottom], [w * floor, -bottom]];
}
/** Superellipse outline; e = 1 is an ellipse, smaller is boxier. */
export function round(w, top, bottom = top, n = 28, e = 1) {
  return Array.from({ length: n }, (_, k) => {
    const a = ((k + 0.5) / n) * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    return [Math.sign(c) * Math.abs(c) ** e * w, Math.sign(s) * Math.abs(s) ** e * (s > 0 ? top : bottom)];
  });
}

/**
 * A skin stretched over a row of outlines. Between corners lies a numbered strip (strip j runs from
 * outline point j to j + 1); plates, windows and lettering are laid on those strips through `at()`.
 */
export class Loft {
  constructor(sections, { chamfer = 0, smooth = false, cuts = [], caps = [true, true], seed = 1, paint = null, inside = false } = {}) {
    let secs = sections.map((s) => ({ ...s }));
    for (const c of cuts) {
      const i = secs.findIndex((s, k) => k && s.p > c) - 1;
      if (i < 0 || Math.abs(secs[i].p - c) < 1e-4) continue;
      const a = secs[i], b = secs[i + 1], f = (c - a.p) / (b.p - a.p);
      secs.splice(i + 1, 0, { ...a, p: c, o: mix3(a.o, b.o, f), ax: mix3(a.ax, b.ax, f), ay: mix3(a.ay, b.ay, f), poly: a.poly.map((q, k) => [lerp(q[0], b.poly[k][0], f), lerp(q[1], b.poly[k][1], f)]), hard: false });
    }
    this.secs = secs; this.S = secs.length; this.K = secs[0].poly.length;
    this.smooth = smooth; this.caps = caps; this.inside = inside; this.seed = seed; this.paint = paint;
    const K = this.K, place = (s, q) => [0, 1, 2].map((e) => s.o[e] + s.ax[e] * q[0] + s.ay[e] * q[1]);
    const mid = Math.floor((this.S - 1) / 2), sweep = sub(secs[mid + 1].o, secs[mid].o);
    let turn = 0; const big = secs.reduce((a, b) => (Math.abs(b.poly[0][0]) + Math.abs(b.poly[0][1]) > Math.abs(a.poly[0][0]) + Math.abs(a.poly[0][1]) ? b : a)).poly;
    big.forEach((q, k) => { const n = big[(k + 1) % K]; turn += q[0] * n[1] - n[0] * q[1]; });
    this.sign = Math.sign(dot(cross(secs[mid].ax, secs[mid].ay), sweep) * turn) * (inside ? -1 : 1) || 1;
    this.L = []; this.R = [];
    for (const s of secs) {
      const P = s.poly.map((q) => place(s, q)), L = [], R = [];
      for (let j = 0; j < K; j++) {
        const a = P[j], b = P[(j + 1) % K], d = sub(b, a), l = len(d), c = smooth ? 0 : Math.min(s.chamfer ?? chamfer, l * 0.3) / (l || 1);
        L.push(mix3(a, b, c)); R.push(mix3(a, b, 1 - c));
      }
      this.L.push(L); this.R.push(R);
    }
    // One normal per strip and interval, borrowed from a neighbour where the skin closes to a point.
    this.N = Array.from({ length: this.S - 1 }, (_, i) => Array.from({ length: K }, (__, j) => {
      const e1 = sub(mix3(this.R[i][j], this.R[i + 1][j], 0.5), mix3(this.L[i][j], this.L[i + 1][j], 0.5));
      const e2 = sub(mix3(this.L[i + 1][j], this.R[i + 1][j], 0.5), mix3(this.L[i][j], this.R[i][j], 0.5));
      const n = cross(e1, e2);
      return len(n) > 1e-9 ? unit(n).map((v) => v * this.sign) : null;
    }));
    for (let j = 0; j < K; j++) for (let i = 0; i < this.S - 1; i++) if (!this.N[i][j]) this.N[i][j] = (this.N[i + 1] || [])[j] || (this.N[i - 1] || [])[j] || [0, 1, 0];
  }

  /** Point, normal and local width on strip j at s (0..1 across) and p (section coordinate along). */
  at(j, s, p) {
    let i = 0; while (i < this.S - 2 && p > this.secs[i + 1].p) i++;
    const a = this.secs[i].p, f = clamp((p - a) / (this.secs[i + 1].p - a || 1), -0.2, 1.2);
    const A = mix3(this.L[i][j], this.R[i][j], s), B = mix3(this.L[i + 1][j], this.R[i + 1][j], s), across = sub(mix3(this.R[i][j], this.R[i + 1][j], f), mix3(this.L[i][j], this.L[i + 1][j], f));
    return { pos: mix3(A, B, f), n: this.N[i][j], along: unit(sub(B, A)), across: unit(across), width: len(across), i };
  }

  /** Frame on the skin: x across, y outward, z along. */
  frame(j, s, p, lift = 0) {
    const q = this.at(j, s, p), y = q.n, x = unit(cross(y, q.along)), z = cross(x, y);
    return new THREE.Matrix4().set(x[0], y[0], z[0], q.pos[0] + y[0] * lift, x[1], y[1], z[1], q.pos[1] + y[1] * lift, x[2], y[2], z[2], q.pos[2] + y[2] * lift, 0, 0, 0, 1);
  }

  /** Corners of a raised slab on strip j, ready for hexa(). */
  slab(j, s0, s1, p0, p1, h, { sink = h * 0.5, draft = 0.6, lift = 0 } = {}) {
    const m = this.at(j, (s0 + s1) / 2, (p0 + p1) / 2), x = cross(m.n, m.along), flip = dot(x, m.across) < 0;
    const L = len(sub(this.at(j, 0.5, p1).pos, this.at(j, 0.5, p0).pos)) || 1, ds = Math.min((h * draft) / (m.width || 1), (s1 - s0) * 0.3), dp = Math.min((h * draft) / L, 0.3) * (p1 - p0);
    return Array.from({ length: 8 }, (_, k) => {
      const hi = k & 2, left = !!(k & 1) === flip, s = left ? s0 + (hi ? ds : 0) : s1 - (hi ? ds : 0), p = k & 4 ? p1 - (hi ? dp : 0) : p0 + (hi ? dp : 0);
      const q = this.at(j, s, p), y = hi ? lift + h : lift - sink;
      return [0, 1, 2].map((e) => q.pos[e] + m.n[e] * y);
    });
  }

  /** The skin itself as one part. */
  part() {
    const { S, K, L, R, N, secs, sign } = this, P = [], Nn = [], T = [], I = [], W = [], C = [];
    const v = (q, n, u, t, w, c) => { P.push(q[0], q[1], q[2]); Nn.push(n[0], n[1], n[2]); T.push(u, t); W.push(w); C.push(c); return P.length / 3 - 1; };
    const quad = (a, b, c, d) => { if (sign > 0) I.push(a, b, d, b, c, d); else I.push(a, d, b, b, d, c); };
    const nAt = (i, j, side) => {
      // side -1: normal ending interval i-1, +1: starting interval i
      const a = N[Math.max(0, i - 1)][j], b = N[Math.min(S - 2, i)][j];
      if (i === 0) return b; if (i === S - 1) return a;
      if (secs[i].hard || dot(a, b) < 0.72) return side < 0 ? a : b;
      return avg(a, b);
    };
    const girth = Array.from({ length: S }, (_, i) => { let run = 0; const g = [0]; for (let j = 0; j < K; j++) { run += len(sub(R[i][j], L[i][j])); g.push(run); } return g; });
    const total = girth[Math.floor(S / 2)][K];
    for (let j = 0; j < K; j++) {
      const j0 = (j + K - 1) % K, j1 = (j + 1) % K;
      const shift = ((Math.imul(this.seed + j * 7, 2654435761) >>> 0) / 4294967296) * 97;
      let run = shift * 1.7;
      for (let i = 0; i < S - 1; i++) {
        const next = len(sub(mix3(L[i + 1][j], R[i + 1][j], 0.5), mix3(L[i][j], R[i][j], 0.5))), c = this.paint ? this.paint(j, (secs[i].p + secs[i + 1].p) / 2, i) : null;
        const pair = [[i, 1, run], [i + 1, -1, run + next]].map(([k, side, t]) => {
          let nl = nAt(k, j, side), nr = nl, w = len(sub(R[k][j], L[k][j])), u0, u1;
          if (this.smooth) {
            const a = nAt(k, j0, side), b = nAt(k, j1, side);
            if (dot(a, nl) > 0.6) nl = avg(a, nl); if (dot(b, nr) > 0.6) nr = avg(b, nr);
            u0 = (girth[k][j] / (girth[k][K] || 1) - 0.5) * total; u1 = (girth[k][j + 1] / (girth[k][K] || 1) - 0.5) * total;
          } else { u0 = shift - w / 2; u1 = shift + w / 2; }
          return [v(L[k][j], nl, u0, t, secs[i].wear || 0, c), v(R[k][j], nr, u1, t, secs[i].wear || 0, c), k, side, t];
        });
        quad(pair[0][0], pair[0][1], pair[1][1], pair[1][0]);
        if (!this.smooth) {
          const e = pair.map(([, , k, side, t]) => [v(R[k][j], nAt(k, j, side), shift, t, 1, c), v(L[k][j1], nAt(k, j1, side), shift + 0.05, t, 1, c)]);
          if (len(sub(L[i][j1], R[i][j])) + len(sub(L[i + 1][j1], R[i + 1][j])) > 1e-6) quad(e[0][0], e[0][1], e[1][1], e[1][0]);
        }
        run += next;
      }
    }
    for (const end of [0, 1]) {
      if (!this.caps[end]) continue;
      const i = end ? S - 1 : 0, s = secs[i], ring = [];
      for (let j = 0; j < K; j++) { ring.push(L[i][j]); if (!this.smooth) ring.push(R[i][j]); }
      const ax = unit(s.ax), n0 = unit(cross(s.ax, s.ay)), ay = cross(n0, ax), flat = ring.map((q) => { const d = sub(q, s.o); return new THREE.Vector2(dot(d, ax), dot(d, ay)); });
      const spanX = Math.max(...flat.map((q) => q.x)) - Math.min(...flat.map((q) => q.x));
      if (spanX < 1e-4) continue;
      const out = sub(s.o, secs[end ? S - 2 : 1].o), face = dot(out, n0) * (sign < 0 && this.inside ? -1 : 1) >= 0 ? n0 : n0.map((q) => -q), c = this.paint ? this.paint(-1, s.p, i) : null;
      const base = ring.map((q, k) => v(q, face, flat[k].x, flat[k].y, 0, c));
      for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(flat, [])) {
        const ccw = dot(cross(sub(ring[b], ring[a]), sub(ring[d], ring[a])), face) > 0;
        I.push(base[a], base[ccw ? b : d], base[ccw ? d : b]);
      }
    }
    return { p: P, n: Nn, t: T, i: I, w: W, c: this.paint ? C : null, fixed: true };
  }
}

import * as THREE from 'three';

/**
 * Solid primitives in metres. Every part is { p, n, t, i, w } : positions, normals, surface
 * coordinates in metres, triangle indices and edge wear. Bevels reuse the normals of the faces
 * they join, so a chamfered edge catches light like a rounded one for almost no extra geometry.
 */
const FACES = [[1, 3, 7, 5], [0, 4, 6, 2], [2, 6, 7, 3], [0, 1, 5, 4], [4, 5, 7, 6], [0, 2, 3, 1]];
// For each face: does the surface u axis run along the first or the second face edge?
const U_FIRST = [true, false, false, true, true, false];

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const vec = { sub, cross, dot, len, unit };

function hexaPoints(c, b) {
  const pts = [], nrm = [], uv = [];
  FACES.forEach((q, f) => {
    const P = q.map((k) => c[k]), n = unit(cross(sub(P[2], P[0]), sub(P[3], P[1])));
    const l1 = len(sub(P[1], P[0])), l2 = len(sub(P[3], P[0]));
    for (let k = 0; k < 4; k++) {
      const next = sub(P[(k + 1) % 4], P[k]), prev = sub(P[(k + 3) % 4], P[k]), ln = len(next) || 1, lp = len(prev) || 1;
      const bn = Math.min(b, ln * 0.45) / ln, bp = Math.min(b, lp * 0.45) / lp;
      pts.push([0, 1, 2].map((a) => P[k][a] + next[a] * bn + prev[a] * bp));
      nrm.push(n);
      const e1 = (k === 1 || k === 2 ? 0.5 : -0.5) * l1, e2 = (k > 1 ? 0.5 : -0.5) * l2;
      uv.push(U_FIRST[f] ? [e1 + f * 1.7, e2] : [e2 + f * 1.7, e1]);
    }
  });
  return { pts, nrm, uv };
}

// Edge strips and corner triangles of the chamfered hexahedron, oriented once on a unit cube.
const BEVEL = (() => {
  const cube = Array.from({ length: 8 }, (_, k) => [k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1]);
  const { pts } = hexaPoints(cube, 0.2), id = (f, c) => f * 4 + FACES[f].indexOf(c), tris = [];
  const push = (a, b, c) => {
    const n = cross(sub(pts[b], pts[a]), sub(pts[c], pts[a])), mid = [0, 1, 2].map((k) => pts[a][k] + pts[b][k] + pts[c][k]);
    tris.push(...(dot(n, mid) > 0 ? [a, b, c] : [a, c, b]));
  };
  for (let f = 0; f < 6; f++) for (let g = f + 1; g < 6; g++) {
    const shared = FACES[f].filter((c) => FACES[g].includes(c));
    if (shared.length !== 2) continue;
    const [c, d] = shared;
    push(id(f, c), id(f, d), id(g, d)); push(id(f, c), id(g, d), id(g, c));
  }
  for (let c = 0; c < 8; c++) { const f = [0, 1, 2, 3, 4, 5].filter((k) => FACES[k].includes(c)); push(id(f[0], c), id(f[1], c), id(f[2], c)); }
  return tris;
})();
const QUADS = Array.from({ length: 6 }, (_, f) => [f * 4, f * 4 + 1, f * 4 + 2, f * 4, f * 4 + 2, f * 4 + 3]).flat();

/** Chamfered block from eight corners. Corner bits: 1 = +x, 2 = +y, 4 = +z. */
export function hexa(c, bevel = 0, wear = false) {
  const { pts, nrm, uv } = hexaPoints(c, bevel), part = { p: pts.flat(), n: nrm.flat(), t: uv.flat(), i: QUADS.slice(), w: null };
  if (bevel > 0) {
    if (wear) {
      part.p = part.p.concat(part.p); part.n = part.n.concat(part.n); part.t = part.t.concat(part.t);
      part.w = new Array(48).fill(0).fill(1, 24);
      for (const k of BEVEL) part.i.push(k + 24);
    } else part.i.push(...BEVEL);
  }
  return part;
}

/** Block centred on the origin. tx/tz scale the top face, sx/sz shift it, fx/fy scale the forward (-z) end. */
export function box(w, h, l, bevel = 0, { tx = 1, tz = 1, sx = 0, sz = 0, fx = 1, fy = 1, oy = 0, wear = false } = {}) {
  const c = [];
  for (let k = 0; k < 8; k++) {
    let x = (k & 1 ? w : -w) / 2, y = (k & 2 ? h : -h) / 2, z = (k & 4 ? l : -l) / 2;
    if (k & 2) { x = x * tx + sx; z = z * tz + sz; }
    if (!(k & 4)) { x *= fx; y = y * fy + oy; }
    c.push([x, y, z]);
  }
  return hexa(c, bevel, wear);
}

const area2 = (o) => o.reduce((s, p, j) => { const q = o[(j + 1) % o.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);

/** Extruded outline in the xy plane, thickness along z. `swap` runs the panel grain along x instead of y. */
export function prism(outline, depth, bevel = 0, { swap = false, wear = false, scaleBack = 1 } = {}) {
  let o = area2(outline) < 0 ? outline.slice().reverse() : outline;
  const K = o.length, P = [], N = [], T = [], I = [], W = [];
  const dir = o.map((p, j) => { const q = o[(j + 1) % K], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; });
  const inset = o.map((p, j) => {
    const a = dir[(j + K - 1) % K], b = dir[j], nx = -(a[1] + b[1]), ny = a[0] + b[0], l = Math.hypot(nx, ny) || 1;
    const c = Math.max(0.35, (nx * -b[1] + ny * b[0]) / l), d = bevel / c;
    return [p[0] + (nx / l) * d, p[1] + (ny / l) * d];
  });
  const v = (x, y, z, n, u, t, w = 0) => { P.push(x, y, z); N.push(...n); T.push(u, t); W.push(w); return P.length / 3 - 1; };
  const flat = THREE.ShapeUtils.triangulateShape(inset.map((q) => new THREE.Vector2(q[0], q[1])), []);
  const caps = [1, -1].map((s) => {
    const k = s < 0 ? scaleBack : 1, base = P.length / 3;
    inset.forEach((q) => v(q[0] * k, q[1] * k, (s * depth) / 2, [0, 0, s], swap ? q[1] : q[0], swap ? q[0] : q[1]));
    for (const f of flat) {
      const [a, b, c] = f, ccw = (inset[b][0] - inset[a][0]) * (inset[c][1] - inset[a][1]) - (inset[b][1] - inset[a][1]) * (inset[c][0] - inset[a][0]) > 0;
      I.push(base + a, base + (ccw === s > 0 ? b : c), base + (ccw === s > 0 ? c : b));
    }
    return base;
  });
  let run = 0;
  for (let j = 0; j < K; j++) {
    const a = o[j], q = o[(j + 1) % K], d = dir[j], face = [d[1], -d[0], 0], l = Math.hypot(q[0] - a[0], q[1] - a[1]);
    const soften = (k) => { const e = dir[k], g = [e[1], -e[0], 0]; return dot(face, g) > 0.86 ? unit([face[0] + g[0], face[1] + g[1], 0]) : face; };
    const n0 = soften((j + K - 1) % K), n1 = soften((j + 1) % K), z = depth / 2 - bevel, k = scaleBack;
    const s = [v(a[0] * k, a[1] * k, -z, n0, -z, run), v(q[0] * k, q[1] * k, -z, n1, -z, run + l), v(q[0], q[1], z, n1, z, run + l), v(a[0], a[1], z, n0, z, run)];
    I.push(s[0], s[1], s[2], s[0], s[2], s[3]);
    if (bevel > 0) {
      const m = (j + 1) % K, w = wear ? 1 : 0;
      const e = [v(a[0], a[1], z, n0, z, run, w), v(q[0], q[1], z, n1, z, run + l, w), v(inset[m][0], inset[m][1], depth / 2, [0, 0, 1], z, run + l, w), v(inset[j][0], inset[j][1], depth / 2, [0, 0, 1], z, run, w)];
      I.push(e[0], e[1], e[2], e[0], e[2], e[3]);
      const g = [v(a[0] * k, a[1] * k, -z, n0, -z, run, w), v(q[0] * k, q[1] * k, -z, n1, -z, run + l, w), v(inset[m][0] * k, inset[m][1] * k, -depth / 2, [0, 0, -1], -z, run + l, w), v(inset[j][0] * k, inset[j][1] * k, -depth / 2, [0, 0, -1], -z, run, w)];
      I.push(g[0], g[2], g[1], g[0], g[3], g[2]);
    }
    run += l;
  }
  return { p: P, n: N, t: T, i: I, w: wear ? W : null };
}

/** Surface of revolution around z from a [radius, z] profile. Running the profile toward -z gives an inner wall. */
export function lathe(profile, seg = 24, { from = 0, arc = Math.PI * 2, crease = 0.8 } = {}) {
  const P = [], N = [], T = [], I = [], S = profile.length;
  const seg2 = profile.slice(1).map((q, k) => { const a = profile[k], l = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1; return [(q[1] - a[1]) / l, -(q[0] - a[0]) / l, l]; });
  let v = 0;
  for (let k = 0; k < S - 1; k++) {
    const own = seg2[k], blend = (o) => { if (!o || own[0] * o[0] + own[1] * o[1] < crease) return own; const x = own[0] + o[0], z = own[1] + o[1], l = Math.hypot(x, z); return [x / l, z / l]; };
    const ends = [[profile[k], blend(seg2[k - 1]), v], [profile[k + 1], blend(seg2[k + 1]), v + own[2]]], base = P.length / 3, girth = Math.max(profile[k][0], profile[k + 1][0]);
    for (const [q, n, t] of ends) for (let j = 0; j <= seg; j++) {
      const a = from + (arc * j) / seg, c = Math.cos(a), s = Math.sin(a);
      P.push(c * q[0], s * q[0], q[1]); N.push(c * n[0], s * n[0], n[1]); T.push((arc * j * girth) / seg, t);
    }
    for (let j = 0; j < seg; j++) { const a = base + j, d = a + seg + 1; I.push(a, a + 1, d, a + 1, d + 1, d); }
    v += own[2];
  }
  return { p: P, n: N, t: T, i: I, w: null };
}

/** Closed cylinder along z with softened rims. */
export function cylinder(r, l, seg = 16, bevel = r * 0.12, r2 = r) {
  const b = Math.min(bevel, l * 0.4);
  return lathe([[0.0001, -l / 2], [r - b, -l / 2], [r, -l / 2 + b], [r2, l / 2 - b], [Math.max(0.0001, r2 - b), l / 2], [0.0001, l / 2]], seg);
}

/** Round bar through a list of points. */
export function tube(pts, r, seg = 8) {
  const P = [], N = [], T = [], I = [];
  let side = null, v = 0;
  pts.forEach((q, k) => {
    const d = unit(sub(pts[Math.min(k + 1, pts.length - 1)], pts[Math.max(k - 1, 0)]));
    const ref = side || (Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]), a = unit(cross(ref, d)), b = cross(d, a);
    side = b; if (k) v += len(sub(q, pts[k - 1]));
    for (let j = 0; j <= seg; j++) {
      const t = (j / seg) * Math.PI * 2, n = [0, 1, 2].map((e) => a[e] * Math.cos(t) + b[e] * Math.sin(t));
      P.push(q[0] + n[0] * r, q[1] + n[1] * r, q[2] + n[2] * r); N.push(...n); T.push(t * r, v);
    }
  });
  for (let k = 0; k < pts.length - 1; k++) for (let j = 0; j < seg; j++) { const a = k * (seg + 1) + j, d = a + seg + 1; I.push(a, a + 1, d, a + 1, d + 1, d); }
  return { p: P, n: N, t: T, i: I, w: null };
}

const G = {
  0: [[1, 0, 3, 0, 4, 1, 4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0]], 1: [[1, 5, 2, 6, 2, 0], [1, 0, 3, 0]], 2: [[0, 5, 1, 6, 3, 6, 4, 5, 4, 4, 0, 0, 4, 0]],
  3: [[0, 6, 4, 6, 2, 3.6, 3, 3.6, 4, 2.6, 4, 1, 3, 0, 1, 0, 0, 1]], 4: [[3, 0, 3, 6, 0, 2, 4, 2]], 5: [[4, 6, 0, 6, 0, 3.4, 3, 3.4, 4, 2.4, 4, 1, 3, 0, 0, 0]],
  6: [[4, 6, 1, 6, 0, 5, 0, 1, 1, 0, 3, 0, 4, 1, 4, 2.4, 3, 3.4, 0, 3.4]], 7: [[0, 6, 4, 6, 4, 5, 1.6, 0]],
  8: [[1, 0, 3, 0, 4, 1, 4, 2.4, 3, 3.3, 1, 3.3, 0, 2.4, 0, 1, 1, 0], [1, 3.3, 0, 4.2, 0, 5, 1, 6, 3, 6, 4, 5, 4, 4.2, 3, 3.3]], 9: [[0, 0, 3, 0, 4, 1, 4, 5, 3, 6, 1, 6, 0, 5, 0, 3.6, 1, 2.6, 4, 2.6]],
  A: [[0, 0, 0, 5, 1, 6, 3, 6, 4, 5, 4, 0], [0, 2.4, 4, 2.4]], C: [[4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0, 3, 0, 4, 1]], E: [[4, 6, 0, 6, 0, 0, 4, 0], [0, 3, 3, 3]], F: [[4, 6, 0, 6, 0, 0], [0, 3, 3, 3]],
  I: [[2, 0, 2, 6]], K: [[0, 0, 0, 6], [4, 6, 0, 2.6], [1.4, 3.6, 4, 0]], L: [[0, 6, 0, 0, 4, 0]], M: [[0, 0, 0, 6, 2, 3.4, 4, 6, 4, 0]], N: [[0, 0, 0, 6, 4, 0, 4, 6]], O: [[1, 0, 3, 0, 4, 1, 4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0]],
  R: [[0, 0, 0, 6, 3, 6, 4, 5, 4, 4, 3, 3, 0, 3], [2, 3, 4, 0]], S: [[4, 5, 3, 6, 1, 6, 0, 5, 0, 4, 1, 3.2, 3, 2.8, 4, 2, 4, 1, 3, 0, 1, 0, 0, 1]], T: [[0, 6, 4, 6], [2, 6, 2, 0]], U: [[0, 6, 0, 1, 1, 0, 3, 0, 4, 1, 4, 6]], V: [[0, 6, 2, 0, 4, 6]], X: [[0, 0, 4, 6], [0, 6, 4, 0]], '-': [[0.6, 3, 3.4, 3]],
};

/** Flat hull lettering in the xz plane facing +y, reading along -x to +x, cap height along -z. */
export function glyphs(text, height, weight = 0.15) {
  const P = [], N = [], T = [], I = [], k = height / 6, w = (weight * height) / 2;
  const adv = 5.6 * k, half = (text.length * adv - 1.6 * k) / 2;
  [...text].forEach((ch, c) => (G[ch] || []).forEach((line) => {
    for (let q = 0; q < line.length - 2; q += 2) {
      let ax = line[q] * k, ay = line[q + 1] * k, bx = line[q + 2] * k, by = line[q + 3] * k;
      const l = Math.hypot(bx - ax, by - ay) || 1, dx = (bx - ax) / l, dy = (by - ay) / l;
      ax -= dx * w * 0.62; ay -= dy * w * 0.62; bx += dx * w * 0.62; by += dy * w * 0.62;
      const base = P.length / 3, x0 = c * adv - half;
      for (const [x, y] of [[ax + dy * w, ay - dx * w], [bx + dy * w, by - dx * w], [bx - dy * w, by + dx * w], [ax - dy * w, ay + dx * w]]) {
        P.push(x0 + x, 0, height / 2 - y); N.push(0, 1, 0); T.push(x0 + x, height / 2 - y);
      }
      I.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }));
  return { p: P, n: N, t: T, i: I, w: null };
}

/** Flat quad in the xz plane facing +y. */
export function card(w, l) {
  return { p: [-w / 2, 0, l / 2, w / 2, 0, l / 2, w / 2, 0, -l / 2, -w / 2, 0, -l / 2], n: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], t: [-w / 2, l / 2, w / 2, l / 2, w / 2, -l / 2, -w / 2, -l / 2], i: [0, 1, 2, 0, 2, 3], w: null };
}

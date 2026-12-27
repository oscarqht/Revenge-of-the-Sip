import * as THREE from 'three';
import { rng } from '../core/random.js';

/**
 * The plan of the city planet: ring cities, the smaller rings grown onto their rims, and the roads of light
 * between them. It is plain numbers on a unit sphere, so it can be checked without a graphics card.
 *   ring  { c: centre, R: angular radius, a: bearing zero, w: road half width, ... } largest first
 *   road  { a, b: ends, n: normal of its great circle, len, w: half width, twin: gap between carriageways }
 */
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const angle = (a, b) => Math.atan2(Math.hypot(...cross(a, b)), dot(a, b));
/** The point `d` radians from a on the way to b. */
const toward = (a, b, d) => { const t = unit(cross(cross(a, b), a)); return unit(a.map((v, k) => v * Math.cos(d) + t[k] * Math.sin(d))); };
const place = (lon, lat) => { const u = (lon * Math.PI) / 180, v = (lat * Math.PI) / 180; return [Math.cos(v) * Math.cos(u), Math.sin(v), Math.cos(v) * Math.sin(u)]; };

/** Ring roads as shares of the radius, and how busy each belt is from the core outward. */
const PLANS = {
  target: { radii: [0.10, 0.32, 0.55, 0.80], roads: [0.9, 0.7, 1, 0.6], busy: [1.6, 0.3, 0.9, 0.2, 0.7], core: 0 },
  eye: { radii: [0.07, 0.45, 0.54, 0.93], roads: [0.7, 1, 0.8, 0.9], busy: [1.8, 0.12, 1.2, 0.1, 0.9], core: 0 },
  crater: { radii: [0.05, 0.62, 0.72, 0.94], roads: [0, 1, 0.5, 0.8], busy: [0.02, 0.02, 1.3, 0.35, 1.1], core: 1 },
  dense: { radii: [0.16, 0.40, 0.66, 0.84], roads: [1, 0.8, 0.9, 0.8], busy: [1.4, 1.0, 0.6, 1.1, 0.8], core: 0 },
  rim: { radii: [0.09, 0.28, 0.86, 0.94], roads: [0.8, 0.5, 0.9, 1], busy: [1.5, 0.5, 0.06, 0.9, 1.2], core: 0 },
};
/** How many rings of each size to scatter: count, smallest, largest, road half width, clearance. */
const TIERS = [[3, 0.19, 0.25, 0.0027, 1.14], [12, 0.105, 0.155, 0.0023, 1.12], [22, 0.05, 0.085, 0.0018, 1.14], [52, 0.024, 0.042, 0.0013, 1.2], [46, 0.011, 0.019, 0.0009, 1.35]];

/** Places the showroom's cameras count on finding: longitude, latitude, radius, plan and any fixed traits. */
export const LANDMARKS = [
  [-11.8, -6.8, 0.235, 'dense', { lamp: 1.15, cool: 0, sprawl: 1.2 }], [-38, 21.3, 0.15, 'rim', { lamp: 1, cool: 1, sprawl: 1.1 }], [-8.6, 35.6, 0.125, 'target', { lamp: 1 }], [6.1, 15.2, 0.115, 'crater', { lamp: 1, sprawl: 1.2 }],
  [-40.1, -4.2, 0.115, 'eye', { lamp: 1, cool: 1 }], [-35.4, 47.1, 0.075, 'dense'], [-10.6, 18.6, 0.06, 'target', { lamp: 1 }], [11.2, -12, 0.09, 'target'], [-21.3, 13.2, 0.05, 'rim'], [-63.1, 10.5, 0.08, 'target'], [30.3, 25.4, 0.16, 'target'], [15.9, 44, 0.07, 'eye'], [-22.9, 27.5, 0.04, 'dense'], [-28.8, -23.6, 0.07, 'crater'],
  // Under the fleet's stretch of orbit.
  [-125.6, -24.5, 0.052, 'dense', { lamp: 1.15, cool: 0, sprawl: 1 }], [-133.9, -22.4, 0.042, 'target', { lamp: 1.1, cool: 1 }], [-123.9, -31.2, 0.044, 'rim', { lamp: 1 }], [-127.9, -18.1, 0.026, 'eye', { lamp: 1 }], [-119.3, -24.1, 0.019, 'dense', { lamp: 1 }], [-132.9, -29.3, 0.036, 'target', { lamp: 1 }],
  [-130.2, -10.5, 0.055, 'crater', { lamp: 1 }], [-121.7, -6.1, 0.04, 'target'], [-112.8, -5.7, 0.058, 'dense', { lamp: 1 }], [-109, -15.8, 0.045, 'rim'], [-112.8, -26.5, 0.05, 'eye', { lamp: 1 }], [-120.5, -16.5, 0.03, 'target'],
];

export function layoutCities({ seed = 77, landmarks = LANDMARKS } = {}) {
  const r = rng(seed), rings = [];
  const grow = (c, R, tier, o = {}) => {
    const name = o.plan || r.pick(tier > 2 ? ['target', 'eye', 'dense', 'rim'] : Object.keys(PLANS)), plan = PLANS[name], faint = !o.plan && r.chance(0.2), side = unit(cross(c, unit([r.spread(), r.spread(), r.spread() + 0.01])));
    const ring = {
      c, R, tier, a: side, plan: name, w: TIERS[tier][3], radii: plan.radii.map((v) => v + r.range(-0.025, 0.025) * (v > 0.2 ? 1 : 0.4)), roads: plan.roads.map((v) => v * r.range(0.6, 1.15)), busy: plan.busy.map((v) => v * r.range(0.6, 1.4)), core: plan.core,
      tiles: [5.5, 4, 2.6, 1.8, 1.2][tier], spokes: tier > 3 ? 0 : r.pick([[8, 12, 16], [6, 8, 12], [4, 6, 8], [0, 3, 4]][tier]), lamp: (faint ? 0.2 : r.range(0.7, 1.2)) * (o.lamp || 1), cool: tier < 3 && r.chance(0.34) ? 1 : 0, sprawl: r.range(0.35, 1.2) * (faint ? 0.3 : 1), ...o.set,
    };
    rings.push(ring); return ring;
  };
  const clear = (c, R, gap) => rings.every((q) => angle(c, q.c) > (R + q.R) * gap + 0.004);
  for (const [lon, lat, R, plan, set] of landmarks) grow(place(lon, lat), R, R > 0.17 ? 0 : R > 0.095 ? 1 : R > 0.045 ? 2 : R > 0.02 ? 3 : 4, { plan, set });
  TIERS.forEach(([count, lo, hi, , gap], tier) => {
    for (let k = 0, tries = 0; k < count && tries < 4000; tries++) { const z = r() * 2 - 1, t = r() * Math.PI * 2, q = Math.sqrt(1 - z * z), c = [Math.cos(t) * q, z, Math.sin(t) * q], R = r.range(lo, hi); if (clear(c, R, gap)) { grow(c, R, tier); k++; } }
  });
  // Younger rings grown onto the ring roads of the great ones, off centre.
  for (const m of rings.filter((q) => q.tier < 2)) {
    const b = cross(m.c, m.a), n = m.tier ? r.int(0, 2) : r.int(2, 3), t0 = r() * 6.28;
    for (let k = 0; k < n; k++) { const t = t0 + (k * 6.28) / n + r.range(-0.5, 0.5), d = m.R * r.pick([m.radii[2], m.radii[3], 1]), out = m.a.map((v, e) => v * Math.cos(t) + b[e] * Math.sin(t)); const R = m.R * r.range(0.16, 0.34); grow(toward(m.c, out, d), R, R > 0.045 ? 2 : R > 0.02 ? 3 : 4, { lamp: 1.1 }).child = true; }
  }
  rings.sort((a, b) => b.R - a.R);

  // Roads follow a Gabriel graph: neighbours are joined unless a third city lies between them.
  const roads = [], joined = new Set(), join = (p, q, w, o = {}) => {
    const key = [rings.indexOf(p), rings.indexOf(q)].sort((x, y) => x - y).join(); if (joined.has(key)) return; joined.add(key);
    const enter = (c) => (r.chance(0.5) && (c.inward = (c.inward || 0) + 1) < 4 ? c.R * c.radii[0] : c.R), d = angle(p.c, q.c), from = o.from ?? enter(p), to = o.to ?? enter(q); if (d - from - to < 0.012) return;
    const a = toward(p.c, q.c, from), b = toward(q.c, p.c, to); roads.push({ a, b, n: unit(cross(a, b)), len: angle(a, b), w, twin: o.twin || 0, lamp: r.range(0.6, 1.1) * (o.lamp || 1), seed: roads.length });
  };
  const hubs = rings.filter((q) => q.tier < 3 && !q.child), minor = rings.filter((q) => q.tier === 3 && !q.child), tiny = rings.filter((q) => q.tier === 4 && !q.child);
  for (let i = 0; i < hubs.length; i++) for (let j = i + 1; j < hubs.length; j++) {
    const p = hubs[i], q = hubs[j], d = angle(p.c, q.c); if (d > 0.95) continue;
    const mid = toward(p.c, q.c, d / 2); if (hubs.some((k) => k !== p && k !== q && angle(k.c, mid) < d / 2)) continue;
    const big = Math.max(p.tier, q.tier) < 2; join(p, q, big ? 0.0022 : 0.0016, { twin: big && r.chance(0.5) ? 0.0052 : 0 });
  }
  const nearest = (p, list, n) => list.filter((q) => q !== p).map((q) => [angle(p.c, q.c) - q.R, q]).sort((a, b) => a[0] - b[0]).slice(0, n).map((e) => e[1]);
  for (const p of minor) for (const q of nearest(p, [...hubs, ...minor], r.chance(0.35) ? 2 : 1)) join(p, q, 0.0011, { from: p.R, to: q.R, lamp: 0.8 });
  for (const p of tiny) if (r.chance(0.5)) join(p, nearest(p, [...hubs, ...minor], 1)[0], 0.0008, { from: p.R, lamp: 0.6 });
  // A few old straight lines that ignore the cities altogether.
  for (let k = 0; k < 9; k++) { const z = r() * 2 - 1, t = r() * 6.28, q = Math.sqrt(1 - z * z), a = [Math.cos(t) * q, z, Math.sin(t) * q], d = unit(cross(a, unit([r.spread(), r.spread(), r.spread()]))), b = toward(a, d, r.range(0.6, 1.2)); roads.push({ a, b, n: unit(cross(a, b)), len: angle(a, b), w: 0.0007, twin: 0, lamp: 0.5, seed: 500 + k }); }
  return { rings, roads };
}

const FACE = [(u, v) => [1, -v, -u], (u, v) => [-1, -v, u], (u, v) => [u, 1, v], (u, v) => [u, -1, -v], (u, v) => [u, -v, 1], (u, v) => [-u, -v, -1]];
/** Does a ring, with its suburbs, come within `slack` radians of p? */
export const ringNear = (q, p, slack) => dot(p, q.c) > Math.cos(q.R * 1.45 + slack);
/** Does a road, with its glow, come within `slack` radians of p? */
export const roadNear = (o, p, slack) => {
  const reach = o.twin + o.w * 5 + slack; if (Math.abs(dot(p, o.n)) > Math.sin(reach)) return false;
  const d = cross(o.n, o.a), u = Math.atan2(dot(p, d), dot(p, o.a)); return (u >= 0 && u <= o.len) || angle(p, o.a) < reach || angle(p, o.b) < reach;
};

/**
 * For every patch of ground, which few items can touch it: up to four per texel, as index + 1. The shader
 * reads this and then draws only those, exactly, at any zoom.
 */
export function indexCube(items, near, size = 256) {
  const faces = [], pad = 3 / size, B = 16; let overflow = 0;
  for (let f = 0; f < 6; f++) {
    const data = new Uint8Array(size * size * 4), dir = (x, y) => unit(FACE[f](((x + 0.5) / size) * 2 - 1, ((y + 0.5) / size) * 2 - 1));
    for (let by = 0; by < size; by += B) for (let bx = 0; bx < size; bx += B) {
      const mid = dir(bx + B / 2 - 0.5, by + B / 2 - 0.5), local = []; items.forEach((it, k) => { if (near(it, mid, (B * 1.5) / size + pad)) local.push(k); });
      if (local.length) for (let y = by; y < by + B; y++) for (let x = bx; x < bx + B; x++) { const p = dir(x, y), o = (y * size + x) * 4; let n = 0; for (const k of local) if (near(items[k], p, pad)) { if (n < 4) data[o + n] = k + 1; n++; } if (n > 4) overflow++; }
    }
    faces.push(data);
  }
  return { faces, size, overflow };
}

const cube = ({ faces, size }) => {
  const t = new THREE.CubeTexture(faces.map((d) => new THREE.DataTexture(d, size, size))); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType;
  t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
};
const table = (rows, width) => { const t = new THREE.DataTexture(new Float32Array(rows.flat()), width, rows.length, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };

/** Textures the planet shader reads: item tables and the two index maps. */
export function createCityMaps(layout = layoutCities()) {
  const { rings, roads } = layout;
  return {
    ringMap: cube(indexCube(rings, ringNear)), roadMap: cube(indexCube(roads, roadNear)),
    rings: table(rings.map((q) => [...q.c, q.R, ...q.a, q.w, q.lamp, q.cool, q.tiles, q.busy[4], ...q.radii, ...q.roads, ...q.busy.slice(0, 4), q.spokes, q.core, q.sprawl, 0]), 7),
    roads: table(roads.map((o) => [...o.n, o.w, ...o.a, o.len, o.lamp, o.twin, o.seed, 0]), 3),
  };
}

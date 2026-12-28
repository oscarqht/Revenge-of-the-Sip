import { pose } from './builder.js';
import { Loft } from './loft.js';
import { box, lathe, tube } from './parts.js';
import { glow } from './fittings.js';

/**
 * Wing or fin between a root and a tip. Each end is { o: leading-edge point, chord, t: thickness }.
 * Strips: 0 trailing edge, 1-3 upper skin (aft, flat, fore), 4 leading edge, 5-7 lower skin (fore, flat, aft).
 * `from`/`to` keep only part of the chord, which leaves room for separate control surfaces.
 */
export function wing(ends, { from = 0, to = 1, up = [0, 1, 0], along = [0, 0, 1], fore = 0.3, aft = 0.62, edge = 0.14, tail = 0.12, ...o } = {}) {
  let p = 0;
  const secs = ends.map((e, k) => {
    if (k) p += Math.hypot(...e.o.map((v, q) => v - ends[k - 1].o[q]));
    const thick = (c) => (e.t / 2) * (c < fore ? edge + (1 - edge) * (c / fore) ** 0.6 : c < aft ? 1 : 1 - (1 - tail) * ((c - aft) / (1 - aft)));
    const f = Math.min(Math.max(fore, from + 0.1 * (to - from)), from + 0.45 * (to - from)), a = Math.max(Math.min(aft, to - 0.12 * (to - from)), f + 0.1 * (to - from));
    const C = e.chord, pts = [[to, -1], [to, 1], [a, 1], [f, 1], [from, 1], [from, -1], [f, -1], [a, -1]];
    return { p, o: e.o, ax: e.along || along, ay: e.up || up, poly: pts.map(([c, s]) => [c * C, s * thick(c)]) };
  });
  return new Loft(secs, { chamfer: 0.012, ...o });
}

/** Glazed canopy arch: sections of { z, w, h } over a sill at height y. Returns a loft with a flat base. */
export function canopy(secs, y, n = 22) {
  return new Loft(secs.map(({ z, w, h }) => ({
    p: z, o: [0, y, z], ax: [1, 0, 0], ay: [0, 1, 0],
    poly: Array.from({ length: n }, (_, k) => { const a = (k / (n - 1)) * Math.PI; return [Math.cos(a) * w, Math.sin(a) ** 0.86 * h]; }),
  })), { smooth: true });
}
export function hoop(b, w, h, y, z, r, o) {
  b.add(tube(Array.from({ length: 19 }, (_, k) => { const a = (k / 18) * Math.PI; return [Math.cos(a) * w, y + Math.sin(a) ** 0.86 * h, z]; }), r, 8), o);
}

/** Pilot's office: ejection seat, consoles, stick and lit displays. Origin at the seat pan. */
export function cockpit(b, { trim, screen = [0.25, 0.75, 1], panel = 0.42, w = 0.46 } = {}) {
  const dark = [0.045, 0.047, 0.052], soft = [0.10, 0.095, 0.085];
  b.add(box(w, 0.13, 0.5, 0.03), { tint: soft, at: [0, 0, 0] }); b.add(box(w * 1.06, 0.2, 0.6, 0.03), { tint: dark, at: [0, -0.15, 0.02] });
  b.add(box(w, 0.8, 0.13, 0.035, { tx: 0.82 }), { tint: soft, at: [0, 0.42, 0.3], rot: [0.24, 0, 0] });
  b.add(box(w * 0.6, 0.2, 0.12, 0.035), { tint: dark, at: [0, 0.9, 0.41], rot: [0.24, 0, 0] });
  b.mirror(() => {
    b.add(box(0.045, 0.72, 0.02, 0), { tint: trim, at: [0.11, 0.44, 0.225], rot: [0.24, 0, 0] });
    b.add(box(0.05, 0.86, 0.09, 0.01), { mat: 'mech', tint: [0.4, 0.4, 0.4], metal: 1, at: [w * 0.55, 0.42, 0.36], rot: [0.24, 0, 0] });
    b.add(box(0.17, 0.12, 0.95, 0.02), { tint: dark, at: [0.45, 0.1, -0.28] });
    for (let k = 0; k < 5; k++) glow(b, box(0.03, 0.012, 0.03), k % 2 ? screen : [1, 0.55, 0.15], 0.8, { at: [0.42 + (k % 2) * 0.06, 0.167, -0.62 + k * 0.13] });
  });
  // The same angled instrument binnacle is visible through the glass and from the seat.
  b.add(box(0.88, panel, 0.21, 0.04), { tint: dark, at: [0, panel / 2, -1.045] });
  b.with(pose(0, panel, -1.04, -0.3), () => {
    b.add(box(0.96, 0.28, 0.2, 0.035, { tx: 0.92 }), { tint: dark });
    b.add(box(0.84, 0.016, 0.08, 0.005), { tint: trim, at: [0, 0.117, 0.085] });
    const tick = (x, y, width, height, colour = screen) => glow(b, box(width, height, 0.002), colour, 1.45, { at: [x, y, 0.112] });
    for (const x of [-0.28, 0, 0.28]) {
      b.add(box(0.247, 0.166, 0.014, 0.005), { mat: 'mech', tint: soft, at: [x, 0, 0.1] });
      glow(b, box(0.226, 0.145, 0.002), screen, 0.09, { at: [x, 0, 0.108] });
    }
    const amber = [1, 0.45, 0.12];
    for (let k = 0; k < 7; k++) {
      const h = 0.035 + 0.008 * ((k * 5 + 2) % 7);
      tick(-0.36 + k * 0.027, h / 2 - 0.043, 0.014, h, k === 6 ? amber : screen);
      tick(0.212, 0.049 - k * 0.016, 0.016, 0.006, k < 2 ? amber : screen);
      tick(0.286, 0.049 - k * 0.016, 0.042 + 0.015 * (k % 4), 0.004);
    }
    for (const e of [-1, 1]) { tick(e * 0.057, 0, 0.066, 0.004); tick(e * 0.024, -0.009, 0.004, 0.021); }
    for (let k = -2; k <= 2; k++) tick(0, 0.024 * k, k ? 0.024 : 0.01, 0.004, k ? screen : amber);
  });
  b.add(tube([[0.0, -0.05, -0.42], [0.0, 0.14, -0.44], [0.0, 0.24, -0.41]], 0.018, 8), { tint: dark });
  b.add(box(0.045, 0.1, 0.05, 0.012), { tint: dark, at: [0, 0.27, -0.41] });
}

/** Long gun barrel along z from the breech at z = 0 forward to z = -l. */
export function barrel(b, l, r, { tint = [0.24, 0.24, 0.25], sleeve = 0.45 } = {}) {
  b.add(lathe([[0.0001, -l], [r * 0.55, -l], [r * 0.6, -l + r], [r * 1.5, -l + r], [r * 1.6, -l + r * 1.6], [r * 1.6, -l + r * 5], [r, -l + r * 6], [r * 1.05, -l * sleeve], [r * 1.75, -l * sleeve + r], [r * 1.85, 0]], 16), { mat: 'mech', tint, metal: 1, soot: 0.12 });
  for (let k = 0; k < 6; k++) b.add(lathe([[r * 1.8, 0], [r * 2.15, r * 0.3], [r * 2.15, r * 0.8], [r * 1.8, r * 1.1]], 16), { mat: 'mech', tint, metal: 1, at: [0, 0, -l * sleeve * (0.16 + k * 0.13)] });
}

/**
 * Curved blade in the vertical plane. Each stop is { y, z, c: chord, t: thickness }; the keen edge lies on
 * the side the path curls toward. Strips: 0 keen edge, 1-3 starboard face, 4 spine, 5-7 port face.
 */
export function blade(stops, { keen = 1, x = 0, bias = 0.18, ...o } = {}) {
  let p = 0;
  return new Loft(stops.map((s, k) => {
    const a = stops[Math.max(0, k - 1)], b = stops[Math.min(stops.length - 1, k + 1)], l = Math.hypot(b.y - a.y, b.z - a.z), ty = (b.y - a.y) / l, tz = (b.z - a.z) / l;
    if (k) p += Math.hypot(s.y - a.y, s.z - a.z);
    const h = s.c / 2, t = s.t / 2;
    return { p, o: [x, s.y, s.z], ax: [0, -tz * keen, ty * keen], ay: [1, 0, 0], poly: [[h, -t * 0.05], [h, t * 0.05], [h * (1 - bias * 2.4), t * 0.62], [-h * 0.35, t], [-h, t * 0.5], [-h, -t * 0.5], [-h * 0.35, -t], [h * (1 - bias * 2.4), -t * 0.62]] };
  }), { chamfer: 0.01, ...o });
}

/** Lit band of windows between two points; `up` gives height, `out` the side it faces. */
export function windowBand(b, a, c, up, out, n, { tint, power = 2.2, fill = 0.78, lit = 1, h = 1 } = {}) {
  const d = [0, 1, 2].map((k) => (c[k] - a[k]) / n);
  for (let k = 0; k < n; k++) {
    if (!b.r.chance(lit)) continue;
    const s = [0, 1, 2].map((e) => a[e] + d[e] * (k + (1 - fill) / 2)), e = [0, 1, 2].map((q) => s[q] + d[q] * fill), P = [s, e, e.map((v, q) => v + up[q] * h), s.map((v, q) => v + up[q] * h)];
    const n1 = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]], same = n1[0] * out[0] + n1[1] * out[1] + n1[2] * out[2] > 0;
    glow(b, { p: P.flat(), n: [...out, ...out, ...out, ...out], t: [0, 0, 0, 0, 0, 0, 0, 0], i: same ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2], w: null }, tint, power * b.r.range(0.7, 1.15));
  }
}

/** A wheelhouse: a tapered block with lit panes laid on its sloped front and sides. `from` and `tall` place them above its foot. */
export function wheelhouse(b, { at, w, h, l, bevel, tx = 1, tz = 1, sz = 0, tint, from, tall, front, side, lamp, power = 3, lit = 0.85 }) {
  b.add(box(w, h, l, bevel, { tx, tz, sz, wear: true }), { tint, at });
  const [x, y, z] = at, half = (t) => (w / 2) * (1 - (1 - tx) * t), end = (e, t) => z + sz * t + e * (l / 2) * (1 - (1 - tz) * t), a = from / h, c = (from + tall) / h, foot = y - h / 2 + from;
  const lean = (end(-1, c) - end(-1, a)) / tall, fall = (half(a) - half(c)) / tall, f = Math.hypot(1, lean), g = Math.hypot(1, fall), off = tall * 0.08, X = half(c) - w * 0.04;
  windowBand(b, [x - X, foot + (off * lean) / f, end(-1, a) - off / f], [x + X, foot + (off * lean) / f, end(-1, a) - off / f], [0, 1, lean], [0, lean / f, -1 / f], front, { tint: lamp, power, h: tall });
  for (const s of [-1, 1]) { const u = x + s * (half(a) + off / g), v = foot + (off * fall) / g; windowBand(b, [u, v, end(-1, c) + l * 0.04], [u, v, end(1, c) - l * 0.08], [-s * fall, 1, 0], [s / g, fall / g, 0], side, { tint: lamp, power: power * 0.87, h: tall, lit }); }
}

/** Sloped deckhouse block with lit walls. */
export function tier(b, { x = 0, y, z, w, h, l, tx = 0.86, tz = 0.9, sz = 0, tint, windows = 0.9, bevel = h * 0.05, soot = 0 }) {
  b.add(box(w, h, l, bevel, { tx, tz, sz, wear: true }), { tint, windows, soot, at: [x, y + h / 2, z] });
}

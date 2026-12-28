import { box, card, cylinder, glyphs, hexa, lathe, prism, tube } from './parts.js';
import { pose } from './builder.js';
import { GREYS, shade } from './palette.js';

const UP = -Math.PI / 2; // turns a part built along z so it stands on y

/** Self-lit surface. `power` is radiance relative to sunlit white paint; `strobe` above 0 makes it flash. */
export const glow = (b, part, tint, power, o = {}) => b.add(part, { mat: 'light', tint, gloss: (Math.log2(Math.max(power, 0.0625)) + 4) / 10, soot: o.strobe || 0, ...o });

/** Armour laid on a loft strip in staggered plates, with real gaps and sloped edges. */
export function plates(b, loft, j, { p, s = [0.03, 0.97], rows = 1, len = [1, 2], gap = 0.03, h = [0.02, 0.05], draft = 0.7, skip = 0.08, tints = null, tint = null, jitter = 0.1, bevel = 0, ...o }) {
  const r = b.r, cuts = Array.isArray(rows) ? rows : Array.from({ length: rows + 1 }, (_, k) => k / rows), stops = loft.secs.map((q) => q.p);
  for (let k = 0; k < cuts.length - 1; k++) {
    let from = p[0];
    while (from < p[1] - 1e-4) {
      let to = from + r.range(...len);
      if (p[1] - to < len[0] * 0.5) to = p[1];
      const stop = stops.find((q) => q > from + len[0] * 0.35 && q < to); if (stop !== undefined) to = stop;
      const m = loft.at(j, 0.5, (from + to) / 2), g = gap / 2 / (m.width || 1), a = s[0] + (s[1] - s[0]) * cuts[k] + g, z = s[0] + (s[1] - s[0]) * cuts[k + 1] - g;
      const miss = r.chance(skip), height = r.range(...h), base = tint || (tints ? r.pick(tints) : b.tint), t = shade(base, 1 + r.spread() * jitter);
      if (!miss && z - a > g && m.width > gap * 3) b.add(hexa(loft.slab(j, a, z, from + gap / 2, to - gap / 2, height, { draft }), bevel || Math.min(height * 0.35, gap), o.worn), { tint: t, ...o });
      from = to;
    }
  }
}

/** Machinery packed into a w × l patch: blocks, fins, tanks, pipe runs and domes laid out on a split grid. */
export function greebles(b, w, l, { h = 0.3, cell = 0.5, empty = 0.12, tints = GREYS, mat = 'mech', metal = 0.7, soot = 0.12, lift = 0 } = {}) {
  const r = b.r, put = (part, x, y, z, o = {}) => b.add(part, { mat, at: [x, y + lift, z], tint: r.pick(tints), metal, soot, ...o });
  const leaf = (x0, z0, x1, z1) => {
    const g = cell * 0.05, W = x1 - x0 - g * 2, L = z1 - z0 - g * 2, x = (x0 + x1) / 2, z = (z0 + z1) / 2, H = h * (0.22 + 0.78 * r() ** 1.7), bev = Math.min(W, L, H) * 0.12, k = r();
    if (k < empty) return;
    if (k < 0.45) {
      put(box(W, H, L, bev, { tx: r.range(0.72, 1), tz: r.range(0.8, 1) }), x, H / 2, z);
      if (r.chance(0.55)) put(box(W * r.range(0.3, 0.6), H * 0.35, L * r.range(0.3, 0.7), bev * 0.7), x + W * r.range(-0.15, 0.15), H * 1.1, z + L * r.range(-0.12, 0.12));
    } else if (k < 0.58) {
      for (let q = 0, y = 0, n = r.int(2, 3); q < n; q++) { const e = 1 - q * 0.24, y2 = H / n; put(box(W * e, y2, L * e, bev), x, y + y2 / 2, z); y += y2; }
    } else if (k < 0.74) {
      put(box(W, H * 0.3, L, bev * 0.5), x, H * 0.15, z);
      const n = Math.min(7, Math.max(3, Math.round(L / (cell * 0.2)))), t = shade(r.pick(tints), 1.1);
      for (let q = 0; q < n; q++) put(box(W * 0.86, H * 0.6, (L / n) * 0.42, 0), x, H * 0.58, z - L / 2 + ((q + 0.5) * L) / n, { tint: t });
    } else if (k < 0.86) {
      const long = L >= W, R = Math.min(long ? W : L, H * 1.5) * 0.46, D = (long ? L : W) * 0.94;
      put(cylinder(R, D, 12, R * 0.35), x, R * 0.95, z, { rot: [0, long ? 0 : Math.PI / 2, 0] });
      for (const e of [-0.28, 0.28]) put(cylinder(R * 1.09, D * 0.07, 12, R * 0.04), x + (long ? 0 : e * D), R * 0.95, z + (long ? e * D : 0), { rot: [0, long ? 0 : Math.PI / 2, 0] });
    } else if (k < 0.95) {
      const n = r.int(2, 4), q = Math.min(W / (n * 2.6), H * 0.3), top = H * r.range(0.45, 0.8);
      for (let c = 0; c < n; c++) { const px = x - W / 2 + ((c + 0.5) * W) / n; put(tube([[px, 0, z - L / 2 + q], [px, top * 0.8, z - L / 2 + q * 1.4], [px, top, z - L / 2 + q * 3], [px, top, z + L / 2 - q * 3], [px, top * 0.8, z + L / 2 - q * 1.4], [px, 0, z + L / 2 - q]], q, 6), 0, 0, 0); }
    } else {
      const R = Math.min(W, L) * 0.42;
      put(lathe([[R, 0], [R, H * 0.4], [R * 0.8, H * 0.72], [R * 0.4, H * 0.92], [0.0001, H * 0.97]], 14), x, 0, z, { rot: [UP, 0, 0] });
    }
  };
  const split = (x0, z0, x1, z1) => {
    const W = x1 - x0, L = z1 - z0, big = W > cell * 1.8 || L > cell * 2.4;
    if (!big || (W < cell * 3 && L < cell * 3.6 && r.chance(0.28))) return leaf(x0, z0, x1, z1);
    const f = r.range(0.32, 0.68);
    if (W * 1.35 > L) { split(x0, z0, x0 + W * f, z1); split(x0 + W * f, z0, x1, z1); } else { split(x0, z0, x1, z0 + L * f); split(x0, z0 + L * f, x1, z1); }
  };
  split(-w / 2, -l / 2, w / 2, l / 2);
}

/** Greebles on part of a loft strip. */
export function greebleStrip(b, loft, j, { p, s = [0.1, 0.9], lift = 0, follow = false, ...o }) {
  if (follow) {
    // Break the run at every hull section, so it hugs a hull that tapers or bends.
    const g = (p[1] - p[0]) * 0.006, ends = [p[0], ...loft.secs.map((q) => q.p).filter((q) => q > p[0] + g * 4 && q < p[1] - g * 4), p[1]];
    for (let k = 1; k < ends.length; k++) greebleStrip(b, loft, j, { p: [ends[k - 1] + g, ends[k] - g], s, lift, ...o }); return;
  }
  const m = loft.at(j, (s[0] + s[1]) / 2, (p[0] + p[1]) / 2), a = loft.at(j, 0.5, p[0]).pos, z = loft.at(j, 0.5, p[1]).pos;
  b.with(loft.frame(j, (s[0] + s[1]) / 2, (p[0] + p[1]) / 2, lift), () => greebles(b, m.width * (s[1] - s[0]), Math.hypot(z[0] - a[0], z[1] - a[1], z[2] - a[2]), o));
}

/** Painted lettering on a loft strip. `turn` rotates the reading direction in the plane of the skin. */
export function letter(b, loft, j, s, p, text, height, { tint, turn = 0, lift = 0.01, weight = 0.17, flip = false }) {
  const g = glyphs(text, height, weight); g.t = g.t.map(() => 0);
  b.with(loft.frame(j, s, p, lift), () => b.add(g, { tint, rot: [0, turn, 0], s: [b.mirrored !== flip ? -1 : 1, 1, 1], gloss: 0.42 }));
}

/** Soft strip light used to hold formation in the dark. */
export function strip(b, loft, j, s, p, length, width, tint = [0.5, 1, 0.55]) {
  b.with(loft.frame(j, s, p, 0), () => { b.add(box(width * 1.7, width * 0.24, length * 1.05, width * 0.06), { tint: [0.05, 0.052, 0.058] }); glow(b, box(width, width * 0.3, length, width * 0.08), tint, 1.5, { at: [0, width * 0.04, 0] }); });
}

/** Row of warning chevrons on a loft strip, pointing forward. */
export function chevrons(b, loft, j, s, p, n, size, tint, lift = 0.005) {
  for (let k = 0; k < n; k++) b.with(loft.frame(j, s, p + k * size * 0.95, lift), () => b.mirror(() => b.add(prism([[0, 0], [size * 0.55, size * 0.5], [size * 0.55, size * 0.95], [0, size * 0.45]], 0.002, 0), { tint, rot: [Math.PI / 2, 0, 0], gloss: 0.42 })));
}

/** Engine bell opening toward +z, with petals, lining, injector glow and a plume record. */
export function nozzle(b, r, { depth = 1.15, petals = 16, tint = [0.33, 0.32, 0.31], lining = [0.16, 0.115, 0.09], color = [0.34, 0.62, 1], power = 10, plume = 7, throat = 0.45, plain = false } = {}) {
  const D = depth * r, seg = petals > 20 ? 48 : 32;
  b.add(lathe([[r * 0.7, -r * 0.62], [r * 1.12, -r * 0.55], [r * 1.2, -r * 0.42], [r * 1.2, -r * 0.05], [r * 1.12, r * 0.08], [r * 1.04, r * 0.1]], seg), { mat: 'mech', tint, metal: 0.85, soot: 0.15 });
  if (plain) b.add(lathe([[r * 1.06, 0], [r * 1.02, D * 0.8], [r * 0.99, D], [r * 0.93, D], [r * 0.9, D * 0.9]], seg), { mat: 'mech', tint, metal: 0.9, soot: 0.5 });
  else for (let k = 0; k < petals; k++) {
    const w = ((Math.PI * 2 * r * 1.08) / petals) * 0.93;
    b.with(pose(0, 0, 0, 0, 0, (k / petals) * Math.PI * 2), () => {
      b.add(box(w, r * 0.075, D, r * 0.014), { mat: 'mech', tint: shade(tint, b.r.range(0.95, 1.3)), metal: 0.95, soot: 0.22, at: [0, r * 1.02, D * 0.52], rot: [0.075, 0, 0] });
      b.add(box(w * 0.24, r * 0.05, D * 0.62, r * 0.01), { mat: 'mech', tint: shade(tint, 0.7), metal: 0.9, soot: 0.3, at: [0, r * 1.085, D * 0.42], rot: [0.075, 0, 0] });
    });
  }
  // Recess the injector from the lip so a flush engine mount cannot cover it.
  const z = D * (1 - throat);
  b.add(lathe([[r * 0.95, D * 0.98], [r * 0.9, D * (1 - throat * 0.3)], [r * 0.84, D * (1 - throat * 0.6)], [r * 0.7, z]], seg), { mat: 'mech', tint: lining, metal: 0.8, soot: 0.55 });
  const hot = [0.55 + color[0] * 0.45, 0.55 + color[1] * 0.45, 0.55 + color[2] * 0.45];
  glow(b, lathe([[r * 0.7, z], [r * 0.5, z]], seg), color, power * 0.12);
  glow(b, lathe([[r * 0.5, z], [r * 0.24, z + r * 0.02]], seg), color, power * 0.45);
  glow(b, lathe([[r * 0.24, z + r * 0.02], [0.0001, z + r * 0.05]], seg), hot, power * 1.6);
  b.add(lathe([[r * 0.53, z + r * 0.02], [r * 0.55, z + r * 0.07], [r * 0.49, z + r * 0.07], [r * 0.47, z + r * 0.02]], seg), { mat: 'mech', tint: lining, metal: 1 });
  for (let k = 0; k < 8; k++) b.with(pose(0, 0, 0, 0, 0, (k / 8) * Math.PI * 2), () => b.add(box(r * 0.035, r * 0.5, r * 0.09, 0), { mat: 'mech', tint: lining, metal: 1, at: [0, r * 0.47, z + r * 0.06] }));
  const e = b.m.elements, s = Math.hypot(e[8], e[9], e[10]);
  b.engines.push({ at: [e[12] + e[8] * D * 0.35, e[13] + e[9] * D * 0.35, e[14] + e[10] * D * 0.35], dir: [e[8] / s, e[9] / s, e[10] / s], r: r * 0.84 * s, len: plume * r * s, color });
}

/** Twin-gun turret standing on y, barrels toward -z. s is the housing width. */
export function turret(b, s, { tint, dark = [0.13, 0.135, 0.145], accent = null, barrels = 2, yaw = 0, pitch = 0.1, long = 1.5 } = {}) {
  b.add(lathe([[s * 0.72, -s * 0.05], [s * 0.72, s * 0.1], [s * 0.66, s * 0.15], [s * 0.0001, s * 0.15]], 24), { mat: 'mech', tint: dark, metal: 0.8, rot: [UP, 0, 0] });
  b.with(pose(0, 0, 0, 0, yaw, 0), () => {
    b.add(box(s * 0.98, s * 0.46, s * 1.18, s * 0.035, { tx: 0.74, tz: 0.72, sz: s * 0.1, wear: true }), { tint, at: [0, s * 0.38, s * 0.08] });
    b.add(box(s * 0.44, s * 0.12, s * 0.5, s * 0.02), { tint: dark, mat: 'mech', metal: 0.7, at: [0, s * 0.66, s * 0.22] });
    b.mirror(() => b.add(box(s * 0.1, s * 0.34, s * 0.9, s * 0.02, { tz: 0.8 }), { tint: accent || tint, at: [s * 0.51, s * 0.34, s * 0.1], rot: [0, 0, 0.18] }));
    for (let k = 0; k < barrels; k++) {
      const x = (k - (barrels - 1) / 2) * s * (0.8 / barrels), R = s * 0.055;
      b.with(pose(x, s * 0.38, -s * 0.36, pitch, 0, 0), () => {
        b.add(lathe([[0.0001, -s * long], [R * 0.6, -s * long], [R * 1.35, -s * long + R], [R * 1.35, -s * long + R * 5], [R, -s * long + R * 6], [R, -s * long * 0.5], [R * 1.5, -s * long * 0.48], [R * 1.7, -s * long * 0.2], [R * 1.7, s * 0.1]], 12), { mat: 'mech', tint: [0.25, 0.25, 0.26], metal: 1, soot: 0.2 });
        b.add(box(R * 5, R * 5.5, s * 0.28, R * 0.6), { mat: 'mech', tint: dark, metal: 0.8 });
      });
    }
  });
}

/** Navigation light or strobe on a small housing. */
export function beacon(b, x, y, z, tint, size = 0.08, { power = 14, strobe = 0, rot = [0, 0, 0] } = {}) {
  b.with(pose(x, y, z, ...rot), () => {
    b.add(cylinder(size * 1.3, size * 0.7, 10, size * 0.15), { mat: 'mech', tint: [0.1, 0.1, 0.11], metal: 0.6, rot: [UP, 0, 0] });
    glow(b, lathe([[size, size * 0.3], [size * 0.85, size * 0.8], [size * 0.45, size * 1.15], [0.0001, size * 1.25]], 12), tint, power, { rot: [UP, 0, 0], strobe });
  });
}

/** Whip or lattice mast standing on y. */
export function mast(b, h, { r = h * 0.012, arms = 3, tint = [0.3, 0.3, 0.31], tip = null, spread = 0.18 } = {}) {
  b.add(lathe([[r * 2.4, 0], [r * 1.6, h * 0.08], [r * 1.1, h * 0.5], [r * 0.5, h], [0.0001, h]], 8), { mat: 'mech', tint, metal: 0.8, rot: [UP, 0, 0] });
  for (let k = 0; k < arms; k++) {
    const y = h * (0.42 + (k / arms) * 0.5), w = h * spread * (1 - k / (arms + 1));
    b.add(box(w * 2, r * 1.2, r * 1.6, 0), { mat: 'mech', tint, metal: 0.8, at: [0, y, 0], rot: [0, k * 0.9, 0] });
  }
  if (tip) glow(b, cylinder(r * 1.6, r * 3, 8), tip, 16, { at: [0, h, 0], rot: [UP, 0, 0], strobe: 0.35 });
}

/** Framed louvre panel in the xz plane. */
export function vent(b, w, l, { n = 6, h = 0.03, tint, dark = [0.03, 0.03, 0.034], heat = null } = {}) {
  const f = Math.min(w, l) * 0.1;
  if (heat) glow(b, card(w - f, l - f), heat, 0.7, { at: [0, h * 0.1, 0] }); else b.add(card(w - f, l - f), { mat: 'mech', tint: dark, metal: 0.4, at: [0, h * 0.1, 0] });
  for (const e of [-1, 1]) {
    b.add(box(f, h, l, h * 0.25), { tint, at: [(e * (w - f)) / 2, h / 2, 0] });
    b.add(box(w - f * 2, h, f, h * 0.25), { tint, at: [0, h / 2, (e * (l - f)) / 2] });
  }
  for (let k = 0; k < n; k++) b.add(box(w - f * 2, h * 0.28, ((l - f * 2) / n) * 0.72, 0), { mat: 'mech', tint: shade(tint, 0.55), metal: 0.5, at: [0, h * 0.55, -l / 2 + f + ((k + 0.5) * (l - f * 2)) / n], rot: [0.55, 0, 0] });
}

/** Access hatch with cut corners, hinges and a grab bar. */
export function hatch(b, w, l, { h = 0.018, tint, bar = [0.55, 0.55, 0.54] } = {}) {
  const c = Math.min(w, l) * 0.18, x = w / 2, z = l / 2;
  b.add(prism([[-x + c, -z], [x - c, -z], [x, -z + c], [x, z - c], [x - c, z], [-x + c, z], [-x, z - c], [-x, -z + c]], h, h * 0.4), { tint, rot: [UP, 0, 0], at: [0, h / 2, 0] });
  for (const e of [-0.28, 0.28]) b.add(box(w * 0.1, h * 1.6, l * 0.14, h * 0.3), { mat: 'mech', tint: bar, metal: 1, at: [-x, h * 0.8, e * l] });
  b.add(tube([[x * 0.5, h, -l * 0.12], [x * 0.5, h * 3, -l * 0.1], [x * 0.5, h * 3, l * 0.1], [x * 0.5, h, l * 0.12]], h * 0.35, 6), { mat: 'mech', tint: bar, metal: 1 });
}

/** Four-way manoeuvring thruster block. */
export function thruster(b, s, { tint, dark = [0.05, 0.05, 0.055] } = {}) {
  b.add(box(s, s * 0.5, s, s * 0.08, { tx: 0.72, tz: 0.72 }), { tint, at: [0, s * 0.25, 0] });
  for (let k = 0; k < 4; k++) b.with(pose(0, s * 0.3, 0, 0, (k * Math.PI) / 2, 0), () => b.add(lathe([[s * 0.11, s * 0.3], [s * 0.17, s * 0.56], [s * 0.14, s * 0.56], [s * 0.05, s * 0.36], [0.0001, s * 0.36]], 10), { mat: 'mech', tint: dark, metal: 0.8, soot: 0.6 }));
}

/** Slim missile, nose toward -z. */
export function missile(b, l, r, { tint, band, nose = [0.04, 0.042, 0.05] } = {}) {
  b.add(lathe([[0.0001, -l / 2], [r * 0.45, -l / 2 + r * 0.8], [r * 0.85, -l / 2 + r * 2.2], [r, -l / 2 + r * 3.6]], 14), { tint: nose, gloss: 0.7 });
  b.add(lathe([[r, -l / 2 + r * 3.6], [r, l / 2 - r * 0.6], [r * 0.8, l / 2], [r * 0.5, l / 2], [0.0001, l / 2 - r]], 14), { tint });
  b.add(lathe([[r * 1.03, -l * 0.18], [r * 1.03, -l * 0.12]], 14), { tint: band });
  for (let k = 0; k < 4; k++) b.with(pose(0, 0, 0, 0, 0, Math.PI / 4 + (k * Math.PI) / 2), () => b.add(prism([[0, r * 0.8], [l * 0.13, r * 0.8], [l * 0.13, r * 2.4], [l * 0.06, r * 2.4]], r * 0.14, 0), { tint, rot: [0, -Math.PI / 2, 0], at: [0, 0, l / 2 - l * 0.15] }));
}

/** Person-sized figure in a pressure suit, used only to show scale. */
export function figure(b, { suit = [0.62, 0.60, 0.55], trim = [0.80, 0.285, 0.018] } = {}) {
  const cap = (r, h) => lathe([[0.0001, -h / 2 - r], [r * 0.7, -h / 2 - r * 0.7], [r, -h / 2], [r, h / 2], [r * 0.7, h / 2 + r * 0.7], [0.0001, h / 2 + r]], 16, { crease: -1 });
  b.mirror(() => {
    b.add(cap(0.085, 0.34), { tint: suit, at: [0.11, 0.66, 0], rot: [UP, 0, 0.02] }); b.add(cap(0.075, 0.34), { tint: suit, at: [0.12, 0.27, 0.01], rot: [UP, 0, 0] });
    b.add(box(0.13, 0.12, 0.29, 0.03), { tint: [0.06, 0.06, 0.065], at: [0.12, 0.06, -0.04] });
    b.add(cap(0.06, 0.24), { tint: suit, at: [0.275, 1.23, 0], rot: [UP, 0.16, 0] }); b.add(cap(0.052, 0.22), { tint: suit, at: [0.315, 0.97, -0.04], rot: [UP - 0.25, 0, 0] });
    b.add(cap(0.05, 0.05), { tint: [0.06, 0.06, 0.065], at: [0.32, 0.80, -0.08], rot: [UP, 0, 0] });
  });
  b.add(box(0.40, 0.56, 0.24, 0.07, { tx: 1.08 }), { tint: suit, at: [0, 1.12, 0] }); b.add(box(0.36, 0.05, 0.25, 0.015), { tint: trim, at: [0, 1.22, 0] });
  b.add(box(0.34, 0.50, 0.17, 0.04), { tint: [0.22, 0.225, 0.235], at: [0, 1.17, 0.19] }); b.add(cap(0.135, 0.05), { tint: suit, at: [0, 1.60, 0], rot: [UP, 0, 0] });
  b.add(cap(0.115, 0.04), { mat: 'glass', tint: [0.5, 0.33, 0.12], at: [0, 1.605, -0.045], rot: [UP, 0, 0] });
}

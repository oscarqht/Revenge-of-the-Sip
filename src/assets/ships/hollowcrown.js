import { EMBERS, FOE, shade } from '../core/palette.js';
import { Loft, at, oct } from '../core/loft.js';
import { box, card, cylinder, hexa, lathe } from '../core/parts.js';
import { pose } from '../core/builder.js';
import { beacon, glow, greebles, greebleStrip, mast, nozzle, plates, turret } from '../core/fittings.js';
import { tier, windowBand } from '../core/shapes.js';

const { oxide, gun, ember, exhaust, lamp, bronze } = FOE;
// Sunlight reaches the flagship across a longer, hazier distance than any other hull, so its armour is painted a step lighter.
const iron = shade(FOE.iron, 1.35), plate = shade(FOE.plate, 1.35), soot = shade(FOE.soot, 1.3);
const DARK = [0.065, 0.06, 0.062], LINING = [0.13, 0.075, 0.05], BELL = [0.2, 0.19, 0.185];

/** Enemy flagship: a cleft lance driven through a broken ring, with a city of spires hanging beneath. */
export function hollowCrown(b) {
  b.tint = iron;
  const f = (w, t, k) => oct(w, t, k, { side: 0.28, keel: 0.32, deck: 0.38, floor: 0.4 });
  const hull = new Loft([at(-610, f(50, 58, 46)), at(-560, f(62, 74, 58)), at(-300, f(76, 92, 72)), at(40, f(88, 104, 84)), at(340, f(90, 106, 86)), at(560, f(80, 92, 76)), at(660, f(64, 74, 62))], {
    chamfer: 2.4, seed: 7, cuts: [-440, -160, 190, 460], paint: (j) => (j === 0 || j === 4 ? { tint: soot, windows: 1 } : j === 1 || j === 3 ? { tint: iron, windows: 0.8 } : j === 2 ? { tint: gun } : { tint: soot, windows: 0.7 }),
  });
  b.add(hull.part());
  for (const j of [0, 4]) {
    plates(b, hull, j, { p: [-600, 640], rows: [0, 0.3], s: [0.02, 0.98], len: [34, 90], gap: 4, h: [6, 12], draft: 1.1, tints: [plate, iron, shade(plate, 0.82)], skip: 0.05, bevel: 1.4, windows: 0.4 });
    plates(b, hull, j, { p: [-600, 640], rows: [0.66, 1], s: [0.02, 0.98], len: [38, 96], gap: 4, h: [6, 13], draft: 1.1, tints: [plate, plate, iron], skip: 0.05, bevel: 1.4, windows: 0.4 });
    for (let k = 0; k < 6; k++) greebleStrip(b, hull, j, { p: [-590 + k * 205, -392 + k * 205], s: [0.33, 0.63], h: 7, cell: 13, tints: EMBERS, soot: 0.1 });
  }
  for (const j of [1, 3]) plates(b, hull, j, { p: [-596, 636], rows: 3, s: [0.03, 0.97], len: [26, 78], gap: 3.6, h: [3, 9], draft: 1, tints: [oxide, plate, iron, iron, shade(iron, 1.4)], skip: 0.14, bevel: 1.1, windows: 0.35 });
  for (const j of [5, 7]) plates(b, hull, j, { p: [-596, 636], rows: 2, s: [0.04, 0.96], len: [30, 80], gap: 4, h: [3, 8], draft: 1, tints: [iron, plate], skip: 0.12, bevel: 1.1, windows: 0.4 });
  for (let k = 0; k < 6; k++) greebleStrip(b, hull, 2, { p: [-590 + k * 205, -392 + k * 205], s: [0.06, 0.94], h: 14, cell: 17, tints: EMBERS, soot: 0.15 });
  plates(b, hull, 6, { p: [-590, 630], rows: 2, s: [0.05, 0.95], len: [34, 80], gap: 4, h: [3, 9], draft: 1, tints: [iron, soot], skip: 0.1, bevel: 1.1 });

  // Cleft prow: long upper jaw, short lower jaw, siege gun between.
  const jaw = (secs, seed) => new Loft(secs, { chamfer: 1.8, seed, paint: (j) => (j === 0 || j === 4 ? { tint: iron, windows: 0.7 } : j === 2 || j === 6 ? { tint: gun } : { tint: oxide, windows: 0.3 }) });
  const j1 = { side: 0.4, keel: 0.5, deck: 0.4, floor: 0.7 }, upper = jaw([at(-984, oct(3, 5, 5, j1), { y: 16 }), at(-930, oct(18, 20, 15, j1), { y: 20 }), at(-780, oct(38, 36, 24, j1), { y: 32 }), at(-590, oct(54, 48, 30, j1), { y: 40 })], 11), j2 = { side: 0.5, keel: 0.4, deck: 0.7, floor: 0.4 }, lower = jaw([at(-862, oct(3, 4, 5, j2), { y: -16 }), at(-810, oct(17, 13, 18, j2), { y: -22 }), at(-700, oct(32, 20, 30, j2), { y: -32 }), at(-590, oct(46, 24, 36, j2), { y: -38 })], 13);
  for (const [J, from, up] of [[upper, -935, 1], [lower, -815, 0]]) {
    b.add(J.part()); for (const j of [0, 4]) plates(b, J, j, { p: [from, -596], rows: 2, s: [0.03, 0.97], len: [22, 60], gap: 3, h: [2.5, 7], draft: 1, tints: [plate, iron, shade(plate, 0.8)], skip: 0.07, bevel: 1, windows: 0.4 });
    for (const j of up ? [1, 3] : [5, 7]) plates(b, J, j, { p: [from, -596], rows: 2, s: [0.04, 0.96], len: [22, 56], gap: 3, h: [2, 6], draft: 1, tints: [oxide, shade(oxide, 0.8), iron], skip: 0.1, bevel: 1 });
    greebleStrip(b, J, up ? 2 : 6, { p: [from + 40, -600], s: [0.1, 0.9], h: 8, cell: 11, tints: EMBERS }); plates(b, J, up ? 6 : 2, { p: [from, -596], rows: 1, s: [0.1, 0.9], len: [20, 44], gap: 5, h: [2, 5], draft: 1, tints: [bronze], metal: 0.8, skip: 0.2, bevel: 1 });
  }
  b.with(pose(0, 0, -600), () => {
    b.add(cylinder(17, 210, 32, 3), { mat: 'mech', tint: gun, metal: 0.9, at: [0, 0, -40] }); for (let k = 0; k < 7; k++) { b.add(lathe([[17, 0], [23, 2], [23, 8], [17, 10]], 32), { mat: 'mech', tint: k % 2 ? bronze : gun, metal: 0.95, at: [0, 0, -140 + k * 24] }); glow(b, lathe([[17.6, 0], [17.6, 7]], 32), ember, 5, { at: [0, 0, -129 + k * 24] }); }
    glow(b, lathe([[0.001, 0], [6, 0.2]], 32), [1, 0.62, 0.32], 26, { at: [0, 0, -146] }); glow(b, lathe([[6, 0.2], [13, 1]], 32), ember, 10, { at: [0, 0, -146] }); b.socket('siegeGun', 0, 0, -150);
  });

  // The broken ring.
  const Z = 190, R = 334, half = 26 * (Math.PI / 180), N = 36, ring = new Loft(Array.from({ length: N + 1 }, (_, k) => {
    const u = k / N, a = Math.PI / 2 + half + u * (Math.PI * 2 - half * 2), end = Math.min(u, 1 - u), taper = Math.min(1, end / 0.105), s = 0.05 + 0.95 * taper ** 0.8, r = R + (1 - taper) ** 2 * 96, c = Math.cos(a), q = Math.sin(a);
    return { p: u * R * (Math.PI * 2 - half * 2), o: [c * r, q * r, Z - (1 - taper) ** 2 * 26], ax: [c, q, 0], ay: [0, 0, 1], poly: oct(35 * s, 70 * s, 70 * s, { side: 0.56, keel: 0.56, deck: 0.5 }) };
  }), { chamfer: 1.8, seed: 23, paint: (j) => (j === 0 ? { tint: iron, windows: 0.3 } : j === 4 ? { tint: soot, windows: 1 } : j === 2 || j === 6 ? { tint: iron, windows: 1 } : { tint: j === 1 || j === 7 ? oxide : bronze, metal: j === 1 || j === 7 ? 0 : 0.7 }) });
  b.add(ring.part()); const P = ring.secs[N].p, a0 = P * 0.07, a1 = P * 0.93;
  plates(b, ring, 0, { p: [P * 0.03, P * 0.97], rows: 4, s: [0.02, 0.98], len: [28, 58], gap: 4, h: [3, 9], draft: 1, tints: [plate, iron, shade(plate, 0.8), oxide], skip: 0.07, bevel: 1.1 });
  for (const j of [2, 6]) plates(b, ring, j, { p: [a0, a1], rows: [0, 0.34], s: [0.04, 0.96], len: [26, 54], gap: 3.4, h: [2, 5], draft: 1, tints: [plate, iron], skip: 0.1, bevel: 0.9, windows: 0.5 });
  for (const j of [1, 7]) plates(b, ring, j, { p: [a0, a1], rows: 1, s: [0.05, 0.95], len: [26, 52], gap: 4, h: [2, 6], draft: 1, tints: [oxide, plate], skip: 0.12, bevel: 0.9 });
  for (let k = 0; k < 30; k++) { const p0 = a0 + ((a1 - a0) * k) / 30, p1 = a0 + ((a1 - a0) * (k + 0.94)) / 30; greebleStrip(b, ring, 4, { p: [p0, p1], s: [0.3, 0.7], h: 7, cell: 12, tints: EMBERS, soot: 0.05 }); }
  for (let k = 0; k < 60; k++) for (const s of [0.18, 0.82]) { const p = a0 + ((a1 - a0) * (k + 0.5)) / 60; glow(b, hexa(ring.slab(4, s - 0.02, s + 0.02, p - 7, p + 7, 1, { sink: 1 }), 0), lamp, 3.4); }
  for (let k = 0; k < 16; k++) b.with(ring.frame(0, 0.5, P * (0.06 + 0.88 * (k + 0.5) / 16), 6), () => turret(b, 15, { tint: plate, accent: oxide, dark: DARK, yaw: Math.PI / 2 * (k < 8 ? 1 : -1), pitch: 0.08 }));
  for (const u of [0.0, 1.0]) { const s = ring.secs[u ? N : 0]; b.with(pose(...s.o), () => { glow(b, cylinder(1.6, 5, 10), [1, 0.16, 0.05], 30, { strobe: 0.2 }); }); }

  // Struts from hull to ring.
  for (const deg of [22, 158, -24, 204, -90]) {
    const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), strut = new Loft([62, 150, 232, 306].map((r, k) => ({ p: r, o: [c * r, s * r, Z], ax: [-s, c, 0], ay: [0, 0, 1], poly: oct([24, 14, 14, 25][k], [58, 40, 38, 54][k], [58, 40, 38, 54][k], { side: 0.6, keel: 0.6, deck: 0.45 }) })), { chamfer: 1.2, seed: 31 + deg, paint: (j) => (j === 0 || j === 4 ? { tint: iron, windows: 1 } : j === 2 || j === 6 ? { tint: gun } : { tint: j % 4 === 1 ? bronze : oxide, metal: j % 4 === 1 ? 0.7 : 0 }) });
    b.add(strut.part()); for (const j of [0, 4]) plates(b, strut, j, { p: [88, 300], rows: 2, s: [0.05, 0.95], len: [18, 40], gap: 3, h: [1.6, 4], draft: 1, tints: [plate, iron], skip: 0.16, bevel: 0.8, windows: 0.5 }); greebleStrip(b, strut, 6, { p: [96, 292], s: [0.15, 0.85], h: 5, cell: 9, tints: EMBERS });
  }

  // Hanging city: spires under the keel, longest amidships.
  const spire = (x, z, h, w) => {
    const r = b.r, y0 = -70, steps = [[0, 1, 1], [0.34, 0.86, 0.7], [0.62, 0.6, 0.62], [0.82, 0.36, 0.7], [1, 0.05, 1]];
    b.add(new Loft(steps.flatMap(([t, s], k) => { const mk = (q, e) => ({ p: t * h + e, o: [x, y0 - t * h - e, z], ax: [1, 0, 0], ay: [0, 0, 1], poly: oct(w * q, w * 1.25 * q, w * 1.25 * q, { side: 0.5, deck: 0.5 }), hard: true }); return k && k < 4 ? [mk(steps[k - 1][1] * 0.93, 0), mk(s, w * 0.12)] : [mk(s, 0)]; }), { chamfer: 0.7, seed: Math.round(z + x * 7 + 900), paint: (j, p) => (j % 2 ? { tint: p < h * 0.34 ? oxide : iron, windows: 0.5 } : { tint: p < h * 0.62 ? soot : iron, windows: 1 }) }).part());
    b.with(pose(x, y0 - h, z, Math.PI), () => mast(b, h * 0.2, { r: w * 0.035, arms: 3, tip: [1, 0.14, 0.05], spread: 0.12 }));
    for (const t of [0.34, 0.62]) b.add(box(w * 2.1 * (t < 0.5 ? 1 : 0.76), w * 0.22, w * 2.5 * (t < 0.5 ? 1 : 0.76), w * 0.04), { tint: bronze, metal: 0.8, at: [x, y0 - h * t, z] });
    for (let k = 0; k < 6; k++) b.add(box(w * r.range(0.3, 0.7), h * r.range(0.1, 0.24), w * r.range(0.3, 0.8), 0.6), { tint: r.pick([iron, plate, soot]), windows: 1, at: [x + w * r.pick([-1, 1]) * r.range(0.6, 0.95), y0 - h * r.range(0.08, 0.32), z + w * r.range(-0.9, 0.9)] });
  };
  for (const [z, h, w] of [[-330, 96, 15], [-262, 150, 18], [-186, 214, 22], [-104, 292, 26], [-20, 236, 23], [56, 150, 19], [334, 186, 22], [410, 262, 24], [486, 170, 20], [552, 104, 15]]) spire(0, z, h, w);
  b.mirror(() => { for (const [x, z, h, w] of [[26, -224, 104, 11], [30, -146, 158, 13], [32, -62, 170, 14], [28, 14, 108, 12], [30, 372, 128, 13], [30, 448, 142, 13], [26, 520, 84, 10]]) spire(x, z, h, w); });

  // Citadel rising through the gap in the ring.
  tier(b, { x: 0, y: 98, z: 196, w: 84, h: 52, l: 250, tx: 0.8, tz: 0.86, tint: soot, windows: 1 }); tier(b, { x: 0, y: 148, z: 190, w: 58, h: 60, l: 168, tx: 0.76, tz: 0.8, tint: iron, windows: 1 }); tier(b, { x: 0, y: 206, z: 186, w: 38, h: 74, l: 104, tx: 0.7, tz: 0.72, tint: soot, windows: 1 }); tier(b, { x: 0, y: 278, z: 182, w: 25, h: 66, l: 60, tx: 0.72, tz: 0.7, tint: iron, windows: 1 });
  b.add(box(40, 13, 62, 2, { tx: 0.9, tz: 0.86, wear: true }), { tint: plate, at: [0, 349, 180] }); windowBand(b, [-17.6, 345.5, 148.6], [17.6, 345.5, 148.6], [0, 1, 0.1], [0, 0.1, -1], 18, { tint: [1, 0.6, 0.27], power: 4.4, h: 5 }); for (const s of [-1, 1]) windowBand(b, [s * 20.1, 345.5, 151], [s * 20.1, 345.5, 209], [0, 1, 0], [s, 0.08, 0], 26, { tint: [1, 0.6, 0.27], power: 3.6, h: 5 });
  b.with(pose(0, 355, 184), () => { greebles(b, 30, 44, { h: 9, cell: 8, tints: EMBERS }); mast(b, 118, { r: 1.2, arms: 6, tip: [1, 0.14, 0.05], spread: 0.1 }); });
  for (const y of [150, 208, 280]) b.add(box(y < 160 ? 72 : y < 220 ? 48 : 31, 3.4, y < 160 ? 224 : y < 220 ? 140 : 78, 0.8), { tint: bronze, metal: 0.8, at: [0, y, y < 160 ? 194 : 188] });
  b.mirror(() => {
    for (const [x, z, h, w] of [[27, 96, 74, 15], [30, 280, 92, 17], [24, 330, 52, 13]]) { tier(b, { x, y: 98, z, w, h, l: w * 1.7, tx: 0.62, tz: 0.62, tint: iron, windows: 1 }); b.with(pose(x, 98 + h, z), () => mast(b, 34, { r: 0.5, arms: 2, tip: [1, 0.14, 0.05] })); }
    for (let k = 0; k < 9; k++) b.with(hull.frame(1, 0.36, -530 + k * 128, 7), () => turret(b, 20, { tint: plate, accent: oxide, dark: DARK, pitch: 0.06, yaw: -0.45 + k * 0.08 }));
    for (let k = 0; k < 18; k++) b.with(hull.frame(1, 0.78, -560 + k * 66, 5), () => turret(b, 8.5, { tint: iron, dark: DARK, yaw: 0.3 }));
    for (let k = 0; k < 14; k++) b.with(hull.frame(7, 0.5, -540 + k * 84, 5), () => turret(b, 9, { tint: iron, dark: DARK, yaw: 0.3 }));
    // Main hangars.
    for (const [z, l] of [[-392, 150], [-96, 118], [452, 104]]) b.with(hull.frame(0, 0.48, z, 5), () => {
      b.add(box(30, 8, l, 1.4), { tint: soot }); b.add(box(20, 8.6, l - 10, 0.4), { mat: 'mech', tint: [0.05, 0.045, 0.045], metal: 0.5 }); for (const e of [-1, 1]) { b.add(box(4, 13, l + 4, 1, { wear: true }), { tint: bronze, metal: 0.75, at: [e * 14.4, 1.4, 0] }); b.add(box(31, 13, 5, 1), { tint: bronze, metal: 0.75, at: [0, 1.4, (e * l) / 2] }); }
      const n = Math.round(l / 9); for (let k = 0; k < n; k++) { glow(b, card(6, 4.4), lamp, 2.6, { at: [-5, 4.5, -l / 2 + 9 + (k * (l - 18)) / (n - 1)] }); glow(b, card(4, 1.4), [1, 0.62, 0.32], 6, { at: [6.6, 4.5, -l / 2 + 9 + (k * (l - 18)) / (n - 1)] }); }
    });
    for (const [x, y, r] of [[52, 40, 21], [58, -14, 21], [38, -56, 17]]) b.with(pose(x, y, 652), () => nozzle(b, r, { petals: 22, color: exhaust, power: 9, plume: 6.5, lining: LINING, tint: BELL }));
    beacon(b, 92, 0, 300, [1, 0.14, 0.05], 3, { power: 18, rot: [0, 0, -Math.PI / 2], strobe: 0.3 });
  });
  b.with(pose(0, 12, 654), () => nozzle(b, 38, { petals: 36, color: exhaust, power: 11, plume: 6.5, lining: LINING, tint: BELL })); b.socket('engine', 0, 12, 700);
  b.add(box(128, 116, 18, 3, { tx: 0.8 }), { mat: 'mech', tint: gun, metal: 0.8, at: [0, 4, 652] });
}

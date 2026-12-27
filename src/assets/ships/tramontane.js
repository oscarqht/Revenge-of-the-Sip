import { ALLY, GREYS, shade } from '../core/palette.js';
import { Loft, at, oct, round } from '../core/loft.js';
import { box, cylinder, lathe, prism, tube } from '../core/parts.js';
import { pose } from '../core/builder.js';
import { beacon, glow, greebles, greebleStrip, letter, mast, nozzle, plates, strip, turret, vent } from '../core/fittings.js';
import { tier, wheelhouse, wing } from '../core/shapes.js';

const { bone, chalk, saffron, slate, dusk, steel, gun, lamp, red } = ALLY;

/** Hull outline: 0 side, 1 shoulder, 2 deck, 3 shoulder, 4 side, 5 belt, 6 bilge, 7 keel, 8 bilge, 9 belt. */
const form = (w, t, k) => [[w, -0.24 * k], [w, 0.5 * t], [w * 0.7, t], [-w * 0.7, t], [-w, 0.5 * t], [-w, -0.24 * k], [-w * 0.97, -0.36 * k], [-w * 0.4, -k], [w * 0.4, -k], [w * 0.97, -0.36 * k]];

/** Allied flak corvette: a slim hull between two great wheels of guns, so no direction is left uncovered. */
export function tramontane(b) {
  b.tint = bone;
  const hull = new Loft([
    at(-42, form(0.35, 1.5, 1.7), { y: 0.5, rake: -0.55 }), at(-38, form(1.4, 2.4, 3.0), { y: 0.3, rake: -0.4 }), at(-28, form(3.0, 3.2, 4.2), { rake: -0.15 }), at(-14, form(3.9, 3.7, 4.8)),
    at(8, form(4.1, 3.8, 4.9)), at(24, form(4.0, 3.7, 4.5)), at(33, form(3.5, 3.2, 3.7)), at(37, form(3.0, 2.7, 3.1)),
  ], {
    chamfer: 0.12, seed: 9, cuts: [-34, -31.5, -21, 16, 29.5],
    paint: (j, z) => {
      if (j === 5 || j === 9) return { tint: saffron }; if (j >= 6 && j <= 8) return { tint: slate, windows: 0.2 };
      if (z > -34 && z < -31.5) return { tint: saffron }; if (j === 2) return { tint: dusk };
      return { tint: j === 1 || j === 3 ? chalk : bone, windows: z > -30 && z < 30 ? 1 : 0, soot: z > 33 ? 0.3 : 0 };
    },
  });
  b.add(hull.part());
  for (const j of [1, 3]) plates(b, hull, j, { p: [-28, 32], rows: 1, s: [0.08, 0.92], len: [2.2, 5], gap: 0.16, h: [0.1, 0.24], tints: [bone, chalk, chalk], skip: 0.18, worn: true });
  for (const j of [0, 4]) {
    for (const [p0, p1] of [[-29, -20], [-9.5, -4], [9, 16], [22, 32]]) plates(b, hull, j, { p: [p0, p1], rows: [0, 0.36, 1], s: [0.04, 0.96], len: [2, 4.4], gap: 0.16, h: [0.12, 0.3], tints: [bone, shade(bone, 0.9)], skip: 0.1, worn: true });
    letter(b, hull, j, 0.5, -15, 'K-84', 2.1, { tint: slate, turn: j === 0 ? Math.PI / 2 : -Math.PI / 2, lift: 0.03 }); letter(b, hull, j, 0.76, 19, 'TRAMONTANE', 0.72, { tint: slate, turn: j === 0 ? Math.PI / 2 : -Math.PI / 2, lift: 0.03 });
  }
  for (const j of [6, 8]) plates(b, hull, j, { p: [-27, 33], rows: 2, s: [0.05, 0.95], len: [2.6, 6], gap: 0.18, h: [0.08, 0.22], tints: [slate, dusk], skip: 0.16, worn: true });
  greebleStrip(b, hull, 7, { p: [-22, 32], s: [0.15, 0.85], h: 0.6, cell: 0.95, soot: 0.2, follow: true });
  plates(b, hull, 2, { p: [-36, 36], rows: 2, s: [0.05, 0.95], len: [1.8, 4], gap: 0.12, h: [0.04, 0.1], tints: [dusk, shade(dusk, 1.3), slate], skip: 0.1 });

  // Foredeck gun, missile cells and the anchor-shaped sensor on the stem.
  b.with(pose(0, 3.35, -27), () => { b.add(cylinder(2.0, 0.8, 26, 0.12), { tint: chalk, rot: [Math.PI / 2, 0, 0], at: [0, 0.2, 0] }); b.with(pose(0, 0.62, 0), () => turret(b, 2.9, { tint: bone, accent: saffron, pitch: 0.1 })); });
  for (let i = 0; i < 2; i++) for (let k = 0; k < 4; k++) b.with(pose(-0.95 + i * 1.9, 3.82, -20.6 + k * 1.75), () => { b.add(box(1.55, 0.6, 1.45, 0.06), { tint: chalk, at: [0, -0.18, 0] }); b.add(box(1.05, 0.28, 0.95, 0.05), { tint: shade(saffron, 0.75), at: [0, 0.04, 0] }); });
  b.add(new Loft([at(-46.5, round(0.05, 0.05, 0.05, 12), { y: 2.2 }), at(-39.5, round(0.2, 0.2, 0.2, 12), { y: 2.2 })], { smooth: true }).part(), { mat: 'mech', tint: steel, metal: 1 });
  b.add(tube([[0, 1.5, -43.3], [0, 2.9, -41.9]], 0.055, 8), { mat: 'mech', tint: steel, metal: 1 });
  for (const y of [1.55, 2.2, 2.85]) b.add(box(2.6 - Math.abs(y - 2.2) * 1.4, 0.07, 0.16, 0), { mat: 'mech', tint: steel, metal: 1, at: [0, y, -42.6 + (y - 2.2)] });

  // Bridge island ahead of the wheels, funnel deck behind it.
  tier(b, { x: 0, y: 3.6, z: -7.2, w: 6.0, h: 2.2, l: 11.6, tint: bone }); tier(b, { x: 0, y: 5.75, z: -8.0, w: 4.8, h: 1.9, l: 8.2, tint: chalk });
  b.with(pose(0, 7.6, -9.6), () => {
    wheelhouse(b, { at: [0, 0.8, 0], w: 7.4, h: 1.6, l: 3.9, bevel: 0.14, tx: 0.94, tz: 0.8, sz: 0.28, tint: bone, from: 0.66, tall: 0.56, front: 13, side: 6, lamp }); b.add(box(7.7, 0.2, 4.2, 0.05), { tint: saffron, at: [0, 0.12, 0] });
    b.add(box(4.4, 0.7, 2.6, 0.1, { tx: 0.8, tz: 0.75 }), { tint: chalk, at: [0, 1.95, 0.4] }); b.with(pose(0, 2.3, 0.4), () => greebles(b, 3.2, 1.8, { h: 0.4, cell: 0.5 }));
  });
  b.with(pose(0, 9.4, -5.6), () => {
    b.add(box(2.1, 4.9, 2.9, 0.14, { tx: 0.5, tz: 0.46, sz: 0.3, wear: true }), { tint: bone, at: [0, 0.45, 0], windows: 0.5 }); b.with(pose(0, 2.9, 0.3), () => mast(b, 7.4, { r: 0.075, arms: 4, tip: [1, 0.12, 0.06], spread: 0.22 }));
    for (const s of [-1, 1]) { b.add(box(0.14, 1.9, 2.9, 0.05), { tint: slate, at: [s * 1.35, 1.9, 0.2], rot: [0, 0, s * -0.2] }); for (const y of [1.4, 2.4]) for (const z of [-0.3, 0.6]) b.add(box(1.05, 0.13, 0.16, 0.02), { mat: 'mech', tint: GREYS[1], metal: 0.8, at: [s * 0.87, y, z] }); }
  });
  tier(b, { x: 0, y: 3.6, z: 21, w: 5.4, h: 2.0, l: 14, tint: bone, soot: 0.05 }); tier(b, { x: 0, y: 5.5, z: 23, w: 3.8, h: 1.7, l: 8, tint: chalk, soot: 0.15 });
  for (const [x, z] of [[-1.1, 20.6], [1.1, 20.6], [-1.1, 24.8], [1.1, 24.8]]) b.with(pose(x, 7.2, z), () => vent(b, 1.7, 2.6, { tint: chalk, n: 7, h: 0.2, heat: [1, 0.42, 0.14] }));
  b.with(pose(0, 5.55, 15.6), () => turret(b, 1.9, { tint: bone, accent: saffron, yaw: Math.PI, pitch: 0.14 }));
  b.add(tube([[0, 6.8, 26.3], [0, 8.5, 26.9], [0, 8.5, 28.4]], 0.16, 10), { mat: 'mech', tint: GREYS[0], metal: 1 });

  // The wheels. Each rim is a ring of armour carrying twenty radial flak mounts.
  b.mirror((_, side) => {
    const X = 10.4, Z = 2, R = 11.6, NS = 60, rim = new Loft(Array.from({ length: NS + 1 }, (_v, k) => { const a = (k / NS) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return { p: (k / NS) * Math.PI * 2 * R, o: [X, s * R, Z + c * R], ax: [1, 0, 0], ay: [0, s, c], poly: oct(2.35, 1.35, 1.75, { side: 0.55, keel: 0.55, deck: 0.72, floor: 0.62 }) }; }), {
      chamfer: 0.09, seed: 23, caps: [false, false], paint: (j, p) => { const q = (p / (Math.PI * 2 * R)) * 4, band = Math.abs(q - Math.round(q)) < 0.055; return j === 2 ? { tint: dusk } : j === 6 ? { tint: slate, windows: 0.3 } : band ? { tint: saffron } : { tint: j === 0 || j === 4 ? bone : chalk, windows: j === 0 || j === 4 ? 0.5 : 0 }; },
    });
    b.add(rim.part()); const C = Math.PI * 2 * R;
    for (const j of [0, 4]) plates(b, rim, j, { p: [0.6, C - 0.6], rows: 1, s: [0.08, 0.92], len: [2.2, 4.4], gap: 0.16, h: [0.08, 0.2], tints: [bone, chalk, shade(bone, 0.9)], skip: 0.18, worn: true }); plates(b, rim, 6, { p: [0.6, C - 0.6], rows: 2, len: [1.8, 3.6], gap: 0.16, h: [0.06, 0.18], tints: [slate, dusk], skip: 0.2, worn: true });
    for (let k = 0; k < 20; k++) b.with(rim.frame(2, 0.5, ((k + 0.5) / 20) * C, 0), () => {
      b.add(box(2.7, 0.34, 2.5, 0.08), { tint: chalk, at: [0, 0.14, 0] }); b.add(box(2.2, 1.05, 1.9, 0.12, { tx: 0.8, tz: 0.72, wear: true }), { tint: k % 5 === 2 ? saffron : bone, at: [0, 0.72, 0] }); b.add(box(0.9, 0.5, 1.3, 0.06), { mat: 'mech', tint: gun, metal: 0.8, at: [0, 1.35, 0] });
      for (const x of [-0.62, 0.62]) for (const z of [-0.34, 0.34]) b.add(lathe([[0.0001, -3.7], [0.07, -3.7], [0.15, -3.55], [0.15, -3.0], [0.095, -2.9], [0.10, -1.7], [0.16, -1.6], [0.18, 0]], 8), { mat: 'mech', tint: [0.24, 0.24, 0.25], metal: 1, soot: 0.15, at: [x, 0.95, z], rot: [Math.PI / 2, 0, 0] });
      for (const e of [-1, 1]) b.add(cylinder(0.34, 0.7, 12, 0.05), { mat: 'mech', tint: GREYS[0], metal: 0.8, at: [e * 1.28, 0.56, 0], rot: [0, 0, 0] });
      glow(b, box(0.5, 0.06, 0.12, 0), [1, 0.62, 0.3], 3.5, { at: [0, 1.0, -0.82] });
    });
    // Hub, axle and eight spokes left open to the sky.
    b.add(lathe([[0.0001, -2.6], [1.5, -2.6], [2.3, -2.1], [2.7, -1.2], [2.7, 1.2], [2.3, 2.1], [1.5, 2.6], [0.0001, 2.6]], 32, { crease: 0.7 }), { tint: bone, at: [X, 0, Z], rot: [0, Math.PI / 2, 0] });
    for (const x of [-1.3, 1.3]) b.add(lathe([[2.72, -0.22], [2.95, -0.12], [2.95, 0.12], [2.72, 0.22]], 32), { mat: 'mech', tint: steel, metal: 1, at: [X + x, 0, Z], rot: [0, Math.PI / 2, 0] });
    b.add(lathe([[1.0, 2.62], [1.05, 2.9], [0.7, 3.1], [0.0001, 3.1]], 28), { tint: saffron, at: [X, 0, Z], rot: [0, Math.PI / 2, 0] }); b.add(cylinder(1.9, 5.4, 28, 0.2), { mat: 'mech', tint: gun, metal: 0.85, at: [X - 5.0, 0, Z], rot: [0, Math.PI / 2, 0] });
    for (const x of [-6.6, -5.6, -4.6]) b.add(lathe([[1.92, -0.2], [2.25, -0.1], [2.25, 0.1], [1.92, 0.2]], 28), { mat: 'mech', tint: steel, metal: 1, at: [X + x + 0.4, 0, Z], rot: [0, Math.PI / 2, 0] });
    for (let k = 0; k < 8; k++) b.with(pose(X, 0, Z, (k * Math.PI) / 4 + Math.PI / 8, 0, 0), () => {
      b.add(new Loft([2.3, 4.2, 8.4, 10.1].map((y, q) => ({ p: y, o: [0, y, 0], ax: [1, 0, 0], ay: [0, 0, 1], poly: oct([1.35, 0.95, 0.85, 1.4][q], [0.95, 0.62, 0.55, 1.0][q], [0.95, 0.62, 0.55, 1.0][q], { side: 0.5, deck: 0.6 }) })), { chamfer: 0.05, seed: 31 + k, paint: (j) => ({ tint: j % 4 === 2 ? dusk : k % 2 ? chalk : bone }) }).part(), { wear: 1 });
      b.with(pose(0.82, 6.4, 0, 0, 0, -Math.PI / 2), () => b.with(pose(0, 0, 0, 0, Math.PI / 2, 0), () => greebles(b, 0.8, 3.4, { h: 0.24, cell: 0.55 }))); b.add(tube([[-0.2, 3.2, 0.85], [-0.2, 6.4, 0.72], [-0.2, 9.6, 1.0]], 0.09, 6), { mat: 'mech', tint: GREYS[1], metal: 1 });
    });
    for (let k = 0; k < 4; k++) b.with(pose(X, 0, Z, (k * Math.PI) / 2, 0, 0), () => beacon(b, 2.5, R + 0.2, 0, side > 0 ? [0.08, 1, 0.35] : [1, 0.07, 0.04], 0.2, { power: 16, rot: [0, 0, -Math.PI / 2] }));
    // Braces from the hull to the axle housing.
    for (const [z0, z1, y] of [[-6, 0.4, 1.6], [10, 3.6, 1.6], [-6, 0.4, -2.2], [10, 3.6, -2.2]]) b.add(tube([[3.7, y, z0], [5.6, y * 0.7, (z0 + z1) / 2], [7.4, y * 0.45, z1]], 0.3, 10), { mat: 'mech', tint: GREYS[0], metal: 1 });

    b.add(wing([{ o: [3.3, 1.2, 25], chord: 8.6, t: 0.9 }, { o: [9.6, 2.6, 31.2], chord: 4.0, t: 0.34 }], { up: [-0.22, 0.975, 0], seed: 41, chamfer: 0.04, cuts: [4.2, 5.6], paint: (j, p) => (j === 4 ? { tint: steel, metal: 1 } : p > 4.2 && p < 5.6 ? { tint: saffron } : j > 4 ? { tint: slate } : null) }).part(), { wear: 1 });
    b.add(wing([{ o: [2.6, -2.4, 26], chord: 7.4, t: 0.8 }, { o: [6.6, -6.4, 31.6], chord: 3.2, t: 0.3 }], { up: [0.7, 0.7, 0], seed: 43, chamfer: 0.04, paint: (j) => (j === 4 ? { tint: steel, metal: 1 } : { tint: slate }) }).part(), { wear: 1 });
    for (const z of [-23, 13.5]) b.with(hull.frame(8, 0.3, z, 0), () => b.with(pose(0, 0.12, 0), () => turret(b, 1.1, { tint: chalk, pitch: 0.15 })));
    strip(b, hull, 0, 0.9, -24, 5, 0.12); beacon(b, 3.56, 1.2, -20, side > 0 ? [0.08, 1, 0.35] : [1, 0.07, 0.04], 0.18, { power: 16, rot: [0, 0, -Math.PI / 2] });
    b.with(pose(2.05, 0.9, 36.4), () => nozzle(b, 1.12, { petals: 18, power: 9, plume: 7 }));
  });
  b.with(pose(0, -1.3, 36.6), () => nozzle(b, 1.75, { petals: 24, power: 10, plume: 7 })); b.socket('engine', 0, -1.3, 38.4);
  b.add(prism([[-4.2, 0], [4.6, 0], [2.6, -3.4], [-0.6, -3.8]], 0.5, 0.08), { tint: slate, rot: [0, -Math.PI / 2, 0], at: [0, -4.4, 12] }); beacon(b, 0, 7.26, 22.7, red, 0.2, { power: 18, strobe: 0.3 });
}

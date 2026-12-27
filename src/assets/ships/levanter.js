import { ALLY, GREYS, shade } from '../core/palette.js';
import { Loft, at, oct, round } from '../core/loft.js';
import { box, card, cylinder, lathe, prism, tube } from '../core/parts.js';
import { pose } from '../core/builder.js';
import { beacon, glow, greebles, greebleStrip, letter, mast, nozzle, plates, turret, vent } from '../core/fittings.js';
import { tier, windowBand, wing } from '../core/shapes.js';

const { bone, chalk, saffron, slate, dusk, steel, gun, lamp, red } = ALLY;

/** Hull outline with a painted belt: 0 side, 1 shoulder, 2 deck, 3 shoulder, 4 side, 5 belt, 6 bilge, 7 keel, 8 bilge, 9 belt. */
const form = (w, t, k) => [[w, -0.26 * k], [w, 0.52 * t], [w * 0.76, t], [-w * 0.76, t], [-w, 0.52 * t], [-w, -0.26 * k], [-w * 0.975, -0.35 * k], [-w * 0.42, -k], [w * 0.42, -k], [w * 0.975, -0.35 * k]];

/** A fighter small enough to park on a pylon; it shares the Sirocco's outline. */
function parked(b) {
  b.add(new Loft([at(-8, oct(0.1, 0.1, 0.1)), at(-5, oct(0.7, 0.5, 0.5)), at(-1, oct(1.05, 0.95, 0.7)), at(4, oct(1, 0.8, 0.7)), at(6.6, oct(0.4, 0.25, 0.25))], { chamfer: 0.04, seed: 3 }).part(), { tint: bone });
  b.add(box(1.1, 0.6, 2.8, 0.2, { tx: 0.6, tz: 0.7 }), { mat: 'glass', tint: [0.5, 0.33, 0.14], at: [0, 0.75, -3] });
  b.mirror(() => {
    b.add(cylinder(0.88, 7.6, 14, 0.12), { tint: bone, at: [1.95, 0, 2.2] }); b.add(cylinder(0.7, 0.8, 14, 0.05), { mat: 'mech', tint: gun, metal: 1, at: [1.95, 0, 6.3] });
    b.add(prism([[2.4, 0.7], [6.8, -2.2], [6.8, -0.4], [2.4, 4.9]], 0.24, 0.05), { tint: bone, rot: [Math.PI / 2, 0, 0], at: [0, -0.1, 0] }); b.add(cylinder(0.2, 5.6, 10), { tint: saffron, at: [6.85, -0.1, -1.6] });
    b.add(prism([[3.2, 0.6], [6.2, 0.6], [6.9, 2.9], [5.4, 2.9]], 0.14, 0.03), { tint: saffron, rot: [0, -Math.PI / 2, -0.45], at: [1.8, 0.1, 0] });
  });
}

/** Allied frigate: a long raked keel with two outriggers, an offset command island and open docking pylons. */
export function levanter(b) {
  b.tint = bone;
  const hull = new Loft([
    at(-88, form(0.7, 3.4, 2.6), { y: 2.6, rake: -0.95 }), at(-80, form(3.2, 5.4, 6.2), { y: 1.2, rake: -0.7 }), at(-63, form(7.0, 7.2, 10), { y: 0.4, rake: -0.35 }), at(-38, form(10, 8, 12.2), { rake: -0.1 }),
    at(0, form(11.2, 8.6, 12.6)), at(42, form(11.2, 8.6, 12)), at(66, form(10, 7.8, 10)), at(75, form(8.2, 6.4, 8)),
  ], {
    chamfer: 0.28, seed: 9, cuts: [-76, -70, -52, -24, 20, 58],
    paint: (j, z) => {
      if (j === 5 || j === 9) return { tint: saffron }; if (j >= 6 && j <= 8) return { tint: slate, windows: 0.25 };
      if (z > -76 && z < -70) return { tint: saffron }; if (j === 2) return { tint: dusk };
      return { tint: j === 1 || j === 3 ? chalk : bone, windows: z > -62 && z < 66 ? 1 : 0, soot: z > 66 ? 0.35 : 0 };
    },
  });
  b.add(hull.part());
  for (const j of [1, 3]) {
    plates(b, hull, j, { p: [-60, 64], rows: 1, s: [0.08, 0.92], len: [5, 12], gap: 0.4, h: [0.25, 0.6], tints: [bone, chalk, chalk], skip: 0.24, worn: true });
    greebleStrip(b, hull, j, { p: [-22, 18], s: [0.2, 0.8], h: 0.9, cell: 1.6 });
  }
  for (const j of [0, 4]) {
    for (const [p0, p1] of [[-58, -40], [-12, 6], [44, 60]]) plates(b, hull, j, { p: [p0, p1], rows: [0, 0.34, 1], s: [0.04, 0.96], len: [4, 9], gap: 0.35, h: [0.3, 0.7], tints: [bone, shade(bone, 0.9)], skip: 0.1, worn: true });
    letter(b, hull, j, 0.5, -30, 'F-214', 4.6, { tint: slate, turn: j === 0 ? Math.PI / 2 : -Math.PI / 2, lift: 0.06 });
    letter(b, hull, j, 0.78, 32, 'LEVANTER', 1.7, { tint: slate, turn: j === 0 ? Math.PI / 2 : -Math.PI / 2, lift: 0.06 });
  }
  for (const j of [6, 8]) plates(b, hull, j, { p: [-58, 64], rows: 2, s: [0.05, 0.95], len: [6, 14], gap: 0.4, h: [0.2, 0.5], tints: [slate, dusk], skip: 0.2, worn: true });
  plates(b, hull, 7, { p: [-56, 62], rows: 1, s: [0.1, 0.9], len: [7, 15], gap: 0.5, h: [0.3, 0.7], tints: [slate, dusk], skip: 0.2 });
  greebleStrip(b, hull, 7, { p: [-30, 30], s: [0.25, 0.75], h: 1.3, cell: 1.9, soot: 0.2 });
  b.with(pose(0, -9.6, -58), () => { b.add(lathe([[0.0001, -6.4], [1.4, -6], [2.6, -4.6], [3.2, -2], [3.2, 2], [2.4, 5], [0.0001, 6.6]], 28, { crease: 0.6 }), { tint: chalk }); b.add(lathe([[3.26, -1.2], [3.26, -0.4]], 28), { tint: saffron }); });

  // Foredeck: superfiring turrets, missile cells, rails.
  plates(b, hull, 2, { p: [-66, -2], rows: 3, s: [0.05, 0.95], len: [3.5, 8], gap: 0.25, h: [0.08, 0.2], tints: [dusk, shade(dusk, 1.3), slate], skip: 0.12 });
  b.with(pose(0, 7.85, -54), () => turret(b, 5, { tint: bone, accent: saffron, pitch: 0.06 }));
  b.with(pose(0, 8.1, -39), () => { b.add(cylinder(4, 3.6, 28, 0.3), { tint: chalk, rot: [Math.PI / 2, 0, 0], at: [0, 1.4, 0] }); b.with(pose(0, 3.2, 0), () => turret(b, 5, { tint: bone, accent: saffron, pitch: 0.12, yaw: 0.05 })); });
  for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) b.with(pose(-4.35 + i * 2.9, 8.5, -26 + k * 2.75), () => { b.add(box(2.4, 0.36, 2.3, 0.1), { tint: chalk }); b.add(box(1.7, 0.42, 1.6, 0.08), { tint: shade(saffron, 0.75), at: [0, 0.06, 0] }); });

  // Command island, set to starboard like a carrier's.
  const X = 2.4;
  tier(b, { x: 0, y: 8.4, z: 20, w: 15.6, h: 4, l: 50, tint: bone }); tier(b, { x: X * 0.6, y: 12.3, z: 16, w: 11, h: 3.6, l: 34, tint: chalk }); tier(b, { x: X, y: 15.8, z: 11, w: 8.6, h: 3.4, l: 20, tint: bone });
  b.with(pose(X, 19.1, 5.5), () => {
    b.add(box(13.4, 3.2, 7, 0.3, { tx: 0.95, tz: 0.8, sz: 0.5, wear: true }), { tint: bone, at: [0, 1.6, 0] }); b.add(box(13.9, 0.4, 7.6, 0.12), { tint: saffron, at: [0, 0.25, 0] });
    const y = 1.35, h = 1.05; windowBand(b, [-6.4, y, -3.53], [6.4, y, -3.53], [0, 1, 0.13], [0, 0.12, -1], 17, { tint: lamp, power: 3, h });
    for (const s of [-1, 1]) windowBand(b, [s * 6.72, y, -3.1], [s * 6.72, y, 2.6], [0, 1, 0], [s, 0.05, 0], 7, { tint: lamp, power: 2.6, h, lit: 0.85 });
    b.add(box(8, 1.4, 4.6, 0.2, { tx: 0.8, tz: 0.75 }), { tint: chalk, at: [0, 3.9, 0.7] });
    b.with(pose(0, 4.6, 1), () => greebles(b, 6, 3.4, { h: 0.8, cell: 1 }));
  });
  b.with(pose(X, 23.4, 9.5), () => { b.add(box(3.2, 6, 4.6, 0.3, { tx: 0.6, tz: 0.55, sz: 0.6, wear: true }), { tint: bone, at: [0, 3, 0], windows: 0.6 }); b.with(pose(0, 6, 0.6), () => mast(b, 13, { r: 0.13, arms: 4, tip: [1, 0.12, 0.06], spread: 0.22 })); for (const s of [-1, 1]) b.add(box(0.24, 3.4, 5.4, 0.08), { tint: slate, at: [s * 2.5, 3.8, 0.3], rot: [0, 0, s * -0.2] }); });
  b.with(pose(X, 19.2, 18.5), () => { b.add(cylinder(1.5, 1.8, 20, 0.2), { tint: chalk, rot: [Math.PI / 2, 0, 0], at: [0, 0.9, 0] }); b.add(lathe([[0.0001, -0.3], [1.7, 0.1], [2.9, 0.95], [3.05, 0.95], [1.8, -0.1], [0.0001, -0.6]], 28, { crease: 0.6 }), { tint: chalk, at: [0, 3.2, 0], rot: [-0.55, 0.7, 0] }); b.add(cylinder(0.12, 2.1, 8), { mat: 'mech', tint: gun, metal: 1, at: [0.62, 4.1, -0.95], rot: [-0.55 , 0.7, 0] }); });
  b.with(pose(0, 12.4, 38), () => greebles(b, 12, 11, { h: 1.6, cell: 2 })); b.with(pose(-4.4, 12.4, 14), () => greebles(b, 3.4, 24, { h: 1.2, cell: 1.4 }));
  for (const [x, z] of [[-4, 27], [0.8, 27], [-4, 33], [0.8, 33]]) b.with(pose(x, 15.9 - (x < 0 ? 3.5 : 0), z), () => vent(b, 3.4, 4.2, { tint: chalk, n: 7, h: 0.35, heat: [1, 0.42, 0.14] }));
  plates(b, hull, 2, { p: [47, 73], rows: 2, s: [0.05, 0.95], len: [4, 8], gap: 0.25, h: [0.1, 0.25], tints: [dusk, slate], skip: 0.1 });
  b.with(pose(0, 8.4, 56), () => turret(b, 4.4, { tint: bone, accent: saffron, yaw: Math.PI, pitch: 0.08 }));

  b.mirror((_, side) => {
    // Outrigger hull.
    const O = 31, out = new Loft([at(-8, form(0.4, 1.4, 1.3), { o: [O, -1, -8] }), at(-1, form(2.2, 3, 3.4), { o: [O, -1.2, -1] }), at(18, form(4.4, 4.6, 5.8), { o: [O, -1.4, 18] }), at(62, form(4.7, 4.8, 6), { o: [O, -1.4, 62] }), at(80, form(3.7, 3.8, 4.6), { o: [O, -1.4, 80] })], {
      chamfer: 0.16, seed: 15, cuts: [5, 9, 30, 50, 70], paint: (j, z) => (z > 5 && z < 9 ? { tint: saffron } : j === 5 || j === 9 ? { tint: saffron } : j >= 6 && j <= 8 ? { tint: slate } : j === 2 ? { tint: dusk } : { tint: j === 1 || j === 3 ? chalk : bone, windows: z > 12 && z < 70 ? 1 : 0, soot: z > 70 ? 0.3 : 0 }),
    });
    b.add(out.part());
    for (const j of [0, 4]) { plates(b, out, j, { p: [30, 48], rows: 1, len: [4, 8], gap: 0.3, h: [0.25, 0.5], tints: [bone, chalk], skip: 0.1, worn: true }); letter(b, out, j, 0.5, 21, '214', 2.4, { tint: slate, turn: j === 0 ? Math.PI / 2 : -Math.PI / 2, lift: 0.05 }); }
    for (const j of [6, 8]) plates(b, out, j, { p: [10, 76], rows: 1, len: [5, 11], gap: 0.3, h: [0.15, 0.4], tints: [slate, dusk], skip: 0.15 });
    greebleStrip(b, out, 2, { p: [33, 60], s: [0.12, 0.88], h: 0.9, cell: 1.5 }); greebleStrip(b, out, 7, { p: [20, 66], s: [0.1, 0.9], h: 0.9, cell: 1.7, soot: 0.2 });
    b.with(pose(O, 3.4, 16), () => turret(b, 2.6, { tint: bone, accent: saffron, pitch: 0.2, yaw: 0.35 })); b.with(pose(O, 3.5, 68), () => turret(b, 2.6, { tint: bone, accent: saffron, pitch: 0.2, yaw: 2.6 }));
    b.with(pose(O, -1.2, 80), () => nozzle(b, 3, { petals: 20, power: 8, plume: 6 })); b.with(pose(O, 3.4, 25), () => mast(b, 7, { r: 0.07, arms: 2, tip: side > 0 ? [0.08, 1, 0.35] : [1, 0.07, 0.04] }));
    beacon(b, O + 4.3, 0, 12, side > 0 ? [0.08, 1, 0.35] : [1, 0.07, 0.04], 0.32, { power: 16, rot: [0, 0, -Math.PI / 2] });

    // Docking pylons, forward pair carrying a fighter each.
    for (const [z, c, t, k] of [[6, 19, 2.6, 0], [44, 21, 2.8, 1]]) {
      const arm = wing([{ o: [9.6, 0.6, z], chord: c, t }, { o: [28, -0.6, z + 7], chord: c * 0.76, t: t * 0.7 }], { chamfer: 0.12, seed: 21 + k, cuts: [3, 15], paint: (j, p) => (j === 4 ? { tint: steel, metal: 0.8 } : j === 0 ? { tint: saffron } : j > 4 ? { tint: slate } : p < 3 || p > 15 ? { tint: chalk } : { tint: dusk }) });
      b.add(arm.part()); for (const j of [1, 2]) plates(b, arm, j, { p: [2.5, 17.6], rows: 2, len: [3, 6], gap: 0.25, h: [0.06, 0.2], tints: [dusk, chalk, slate], skip: 0.1 });
      plates(b, arm, 6, { p: [2.5, 17.6], rows: 2, len: [3, 6], gap: 0.25, h: [0.1, 0.35], tints: [slate, dusk], skip: 0.14 });
      if (!k) { b.with(pose(19.4, 2.0 + 0.95, 16.5, 0, 0, -0.064), () => parked(b)); for (const e of [-3.2, 3.2]) b.add(box(0.5, 2.2, 0.8, 0.1), { mat: 'mech', tint: gun, metal: 0.8, at: [19.4 + e * 0.6, 1.7, 17.5 + e] }); } else b.with(pose(19, 1.5, 56), () => greebles(b, 9, 9, { h: 1.1, cell: 1.6 }));
      for (let q = 0; q < 5; q++) glow(b, card(0.5, 0.5), lamp, 5, { at: [12 + q * 3.4, 1.46 - q * 0.17, z + 2.2 + q * 1.3] });
    }
    for (const z of [-60, -14, 26]) b.with(hull.frame(8, 0.25, z, 0), () => b.with(pose(0, 0.3, 0, 0, 0, 0), () => turret(b, 1.9, { tint: chalk, pitch: 0.15 })));
    beacon(b, 11.3, 3, -36, side > 0 ? [0.08, 1, 0.35] : [1, 0.07, 0.04], 0.35, { power: 16, rot: [0, 0, -Math.PI / 2] });
    b.with(pose(6.1, 1.4, 73.5), () => nozzle(b, 2.7, { petals: 20, power: 9, plume: 6.5 }));
  });
  b.with(pose(0, -3.2, 74), () => nozzle(b, 4.1, { petals: 26, power: 10, plume: 6.5 })); b.socket('engine', 0, -3.2, 78);
  b.add(tube([[0, 9, 66], [0, 12, 68], [0, 12, 72]], 0.3, 10), { mat: 'mech', tint: GREYS[0], metal: 1 }); beacon(b, 0, 9.2, 64, red, 0.35, { power: 18, strobe: 0.3 });
  b.add(new Loft([at(-91.5, round(0.1, 0.1, 0.1, 12), { y: 5.2 }), at(-83, round(0.35, 0.35, 0.35, 12), { y: 5.2 })], { smooth: true }).part(), { mat: 'mech', tint: steel, metal: 1 });
}

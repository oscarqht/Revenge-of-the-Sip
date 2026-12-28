import { broadside, parkedStrike } from '../core/broadside.js';
import { ALLY, GREYS, shade } from '../core/palette.js';
import { Loft, at, round } from '../core/loft.js';
import { box, card, cylinder, lathe, tube } from '../core/parts.js';
import { pose } from '../core/builder.js';
import { beacon, glow, greebles, greebleStrip, letter, mast, nozzle, plates, turret, vent } from '../core/fittings.js';
import { tier, windowBand } from '../core/shapes.js';

const { bone, chalk, saffron, slate, dusk, steel, gun, lamp, red } = ALLY;

/** Hull outline with a painted belt: 0 side, 1 shoulder, 2 deck, 3 shoulder, 4 side, 5 belt, 6 bilge, 7 keel, 8 bilge, 9 belt. */
const form = (w, t, k) => [[w, -0.26 * k], [w, 0.52 * t], [w * 0.76, t], [-w * 0.76, t], [-w, 0.52 * t], [-w, -0.26 * k], [-w * 0.975, -0.35 * k], [-w * 0.42, -k], [w * 0.42, -k], [w * 0.975, -0.35 * k]];

/** Allied frigate with two docking cradles recessed behind swept shoulders. */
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

  // A keel-mounted search array looks down past the docking decks.
  b.with(pose(0, -10, 14, Math.PI), () => {
    tier(b, { y: 0, z: 0, w: 17, h: 8, l: 62, tx: 0.76, tz: 0.62, tint: slate });
    tier(b, { y: 7, z: -2, w: 11, h: 13, l: 28, tx: 0.66, tz: 0.54, sz: -5, tint: bone });
    tier(b, { y: 19, z: -7, w: 8, h: 2, l: 16, tint: red });
    b.with(pose(0, 22, -7), () => {
      b.add(lathe([[0.01, -13], [3, -9], [4, -3], [4, 8], [2, 12], [0.01, 13]], 24), { tint: chalk });
      for (const z of [-6, -3, 0, 3, 6]) b.add(cylinder(4.16, 0.7, 24), { mat: 'mech', tint: gun, at: [0, 0, z] });
      beacon(b, 0, 4, 0, red, 0.36);
    });
  });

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
    const delta = broadside(b, [
      [-77, 2, 3.8, 3.7], [-52, 5, 14, 5.1], [-20, 7.5, 26, 6.8], [6, 8, 35, 7.5],
      [24, 8, 40, 7.8], [53, 8, 58, 8.8], [64, 7, 51, 8.3], [72, 6, 38, 7.6],
    ], 2);
    for (const z of [-33, -15, 36, 52]) b.with(delta.frame(4, 0.52, z, 0.14), () => turret(b, 3.5, { tint: chalk, accent: red, yaw: -0.45, pitch: 0.12 }));
    b.with(delta.frame(7, 0.47, 46, 0.22), () => vent(b, 8, 15, { tint: slate, n: 9, h: 0.62 }));
    b.with(pose(21.4, 7.9, 10), () => {
      b.add(box(19, 2.7, 28, 0.45, { tx: 0.96 }), { tint: slate, windows: 0.8, at: [0, -1.32, 0] });
      for (const e of [-1, 1]) {
        b.add(box(1.42, 1.45, 22, 0.18), { tint: red, at: [e * 8.4, 0.58, 0] });
        for (let k = 0; k < 9; k++) glow(b, card(0.55, 1.32), lamp, 3.2, { at: [e * 8.4, 1.34, -9.6 + 2.4 * k] });
      }
      parkedStrike(b);
    });
    for (const x of [15.6, 26.5]) b.with(pose(x, -0.4, 73.5), () => nozzle(b, x < 20 ? 4.82 : 3.65, { petals: 22, power: 10, plume: 6.5 }));
    b.socket(side > 0 ? 'engineR' : 'engineL', 15.6, -0.4, 79);
    beacon(b, 57.8, 2.9, 53, side > 0 ? [0.08, 1, 0.35] : red, 0.48);
    b.with(pose(6.1, 1.4, 73.5), () => nozzle(b, 2.7, { petals: 20, power: 9, plume: 6.5 }));
  });
  b.with(pose(0, -3.2, 74), () => nozzle(b, 4.1, { petals: 26, power: 10, plume: 6.5 })); b.socket('engine', 0, -3.2, 78);
  b.add(tube([[0, 9, 66], [0, 12, 68], [0, 12, 72]], 0.3, 10), { mat: 'mech', tint: GREYS[0], metal: 1 }); beacon(b, 0, 9.2, 64, red, 0.35, { power: 18, strobe: 0.3 });
  b.add(new Loft([at(-91.5, round(0.1, 0.1, 0.1, 12), { y: 5.2 }), at(-83, round(0.35, 0.35, 0.35, 12), { y: 5.2 })], { smooth: true }).part(), { mat: 'mech', tint: steel, metal: 1 });
}

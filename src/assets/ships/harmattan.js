import { broadside, parkedStrike } from '../core/broadside.js';
import { ALLY, GREYS, shade } from '../core/palette.js';
import { Loft, at, oct } from '../core/loft.js';
import { box, card, cylinder, glyphs, lathe } from '../core/parts.js';
import { pose } from '../core/builder.js';
import { beacon, glow, greebles, greebleStrip, mast, nozzle, plates, turret, vent } from '../core/fittings.js';
import { tier, wheelhouse } from '../core/shapes.js';

const { bone, chalk, saffron, slate, dusk, gun, lamp, red } = ALLY;
const PIT = [0.045, 0.047, 0.052];

/** Fleet carrier. An armoured roof joins the two swept hulls above a two-way launch tunnel. */
export function harmattan(b) {
  b.tint = bone;
  b.mirror((_, side) => {
    const flank = broadside(b, [
      [-534, 78, 85, 38], [-392, 78, 128, 56], [-90, 78, 217, 60], [112, 78, 284, 61],
      [168, 78, 276, 61], [378, 78, 371, 60], [438, 78, 356, 58], [520, 78, 288, 54],
    ], 13);
    for (const z of [-338, -242, -144, -34, 70, 208, 302, 402]) {
      b.with(flank.frame(4, 0.52, z, 1.1), () => turret(b, z < -90 ? 11 : 16, { tint: bone, accent: red, yaw: -0.58, pitch: 0.11 }));
      b.with(flank.frame(10, 0.52, z, 1), () => turret(b, 10, { tint: chalk, pitch: 0.12 }));
    }
    greebleStrip(b, flank, 7, { p: [85, 425], s: [0.07, 0.38], follow: true, h: 7.5, cell: 11 });
    for (const z of [235, 298, 361]) b.with(flank.frame(7, 0.54, z, 2), () => vent(b, 24, 51, { tint: dusk, h: 3.2, n: 8, heat: [1, 0.35, 0.05] }));
    beacon(b, 370, 20, 378, side > 0 ? [0.08, 1, 0.35] : red, 3);
    // Separate armoured engine rooms across the broad stern, clear of the launch lanes.
    for (const [x, y, r] of [[129, 8, 28], [203, 4, 22], [255, 0, 14], [175, -32, 12]]) {
      b.add(cylinder(r * 1.31, 38, 32, 3), { mat: 'mech', tint: gun, metal: 0.76, at: [x, y, 505] });
      b.with(pose(x, y, 528), () => nozzle(b, r, { petals: 24, power: 9, plume: 5.8 }));
    }
    b.socket(side > 0 ? 'engineR' : 'engineL', 129, 8, 560);
  });

  // A pointed bow runs over the tunnel mouth, with two parallel catapults inset behind it.
  const deck = new Loft([[-606, 5, 3], [-538, 84, 8], [-385, 112, 12], [381, 112, 12], [494, 92, 12]].map(([z, w, k]) =>
    at(z, oct(w, 7, k, { side: 0.28, deck: 0.96, floor: 0.93 }), { y: 65, hard: true })),
  { chamfer: 0.84, seed: 15, paint: (j) => ({ tint: j === 2 ? red : j === 6 ? dusk : bone, windows: j === 0 || j === 4 ? 1 : 0 }) });
  b.add(deck.part());
  plates(b, deck, 2, { p: [-528, 462], rows: 8, len: [32, 81], gap: 1.35, h: [0.28, 0.78], tints: [red, shade(red, 0.82)], skip: 0.06 });
  const top = 73;
  b.mirror((_, side) => {
    const x = 62;
    b.add(box(68, 1.4, 795, 0.35), { tint: slate, at: [x, top, -27] });
    for (const e of [-1, 1]) {
      b.add(card(1.6, 768), { tint: bone, at: [x + e * 24, top + 0.8, -27] });
      for (let k = 0; k < 63; k++) glow(b, box(1.6, 0.8, 2.4), k < 5 ? red : [0.45, 0.72, 1], 6, { at: [x + e * 28, top + 1, -400 + k * 12] });
    }
    for (let k = 0; k < 20; k++) b.add(card(1.6, 19), { tint: saffron, at: [x, top + 0.82, -400 + k * 39] });
    for (let k = 0; k < 12; k++) b.with(pose(x + 11, top + 0.72, -335 + k * 31, 0, -0.3), () => parkedStrike(b));
    for (const z of [83, 160]) {
      b.add(box(37, 2.1, 36, 0.45), { tint: dusk, at: [x, top + 0.4, z] });
      for (const edge of [-1, 1]) b.add(card(1.8, 36), { tint: saffron, at: [x + edge * 17, top + 1.5, z] });
    }
    // Inner hangar wall, lit from bow to stern.
    for (let k = 0; k < 9; k++) { const z = -330 + k * 84; b.add(box(5, 86, 60, 0.8), { mat: 'mech', tint: PIT, metal: 0.4, at: [76, 4, z] }); for (const y of [-22, 6, 34]) { b.add(box(9, 2.4, 62, 0.5), { tint: chalk, at: [76, y - 12, z] }); for (let q = 0; q < 6; q++) glow(b, box(0.8, 2.2, 6.4, 0), q % 3 ? lamp : [0.7, 0.86, 1], 3.4, { at: [73.1, y + 6, z - 25 + q * 10] }); } b.add(box(12, 104, 9, 1.2, { wear: true }), { tint: k % 3 === 1 ? saffron : bone, at: [76, 4, z + 42] }); }
  });

  // Tunnel frames and the keel gallery that ties the hulls together.
  for (let k = 0; k < 9; k++) { const z = -288 + k * 84; b.add(box(172, 9, 11, 1.4, { wear: true }), { tint: bone, at: [0, 50, z] }); b.add(box(168, 11, 13, 1.6, { wear: true }), { tint: slate, windows: 0.8, at: [0, -46, z] }); for (let q = 0; q < 8; q++) glow(b, box(8, 1.2, 2.4, 0), lamp, 5, { at: [-63 + q * 18, 45, z] }); }
  b.add(box(30, 14, 700, 2, { wear: true }), { tint: dusk, windows: 1, at: [0, -52, 40] }); b.with(pose(0, -59, 40, Math.PI), () => greebles(b, 26, 660, { h: 8, cell: 13, soot: 0.1 }));
  b.with(pose(0, 55.5, 30, Math.PI), () => { for (let k = 0; k < 4; k++) b.with(pose(0, 0, -270 + k * 180), () => greebles(b, 120, 60, { h: 7, cell: 14 })); });

  // Command island on the centreline, aft, stepped like a harbour wall.
  tier(b, { x: 0, y: 72, z: 268, w: 74, h: 26, l: 190, tint: bone, tz: 0.92 }); tier(b, { x: 0, y: 97, z: 256, w: 56, h: 24, l: 140, tint: chalk }); tier(b, { x: 0, y: 120, z: 240, w: 42, h: 22, l: 92, tint: bone });
  b.with(pose(0, 141, 214), () => {
    wheelhouse(b, { at: [0, 8.5, 0], w: 84, h: 17, l: 36, bevel: 1.6, tx: 0.95, tz: 0.8, sz: 2.4, tint: bone, from: 7, tall: 5, front: 30, side: 11, lamp }); b.add(box(87, 2.2, 39, 0.6), { tint: saffron, at: [0, 1.4, 0] });
    b.add(box(52, 8, 24, 1.2, { tx: 0.8, tz: 0.75 }), { tint: chalk, at: [0, 20.5, 4] }); b.with(pose(0, 24.4, 4), () => greebles(b, 38, 16, { h: 5, cell: 5 }));
  });
  b.with(pose(0, 164, 240), () => {
    b.add(box(20, 38, 30, 1.8, { tx: 0.55, tz: 0.55, sz: 3, wear: true }), { tint: bone, at: [0, 18, 0], windows: 0.8 }); b.with(pose(0, 37, 3), () => mast(b, 74, { r: 0.8, arms: 5, tip: [1, 0.12, 0.06], spread: 0.2 })); for (const s of [-1, 1]) { b.add(box(1.6, 21, 32, 0.5), { tint: slate, at: [s * 15.5, 22, 1.5], rot: [0, 0, s * -0.2] }); for (const y of [16, 28]) for (const z of [-5, 8]) b.add(box(11, 1.5, 1.8, 0.3), { mat: 'mech', tint: GREYS[1], metal: 0.8, at: [s * 10.5, y, z] }); }
  });
  b.mirror(() => {
    b.with(pose(18, 142, 268), () => { b.add(cylinder(6, 8, 24, 0.8), { tint: chalk, rot: [Math.PI / 2, 0, 0], at: [0, 3, 0] }); b.add(lathe([[0.0001, -1.6], [8, 0.4], [14, 4.6], [14.8, 4.6], [8.6, -0.6], [0.0001, -3]], 32, { crease: 0.6 }), { tint: chalk, at: [0, 13.5, 0], rot: [-0.55, 0.6, 0] }); });
    for (const z of [300, 328]) b.with(pose(17, 97, z), () => vent(b, 20, 22, { tint: chalk, n: 8, h: 1.6, heat: [1, 0.42, 0.14] }));
    for (const z of [196, 330]) b.with(pose(44, 73, z), () => turret(b, 11, { tint: bone, accent: saffron, pitch: 0.14, yaw: z > 300 ? 2.6 : -0.5 }));
  });
  const g = glyphs('9', 48, 0.17); g.t = g.t.map(() => 0); b.add(g, { tint: bone, at: [0, top + 0.1, -262], gloss: 0.4 }); beacon(b, 0, 98, 352, red, 2, { power: 18, strobe: 0.3 });
  b.add(box(200, 40, 12, 2), { mat: 'mech', tint: GREYS[2], metal: 0.7, at: [0, -26, 420] }); for (const x of [-46, 0, 46]) b.with(pose(x, -26, 426), () => nozzle(b, 13, { petals: 20, power: 8, plume: 6 }));
}

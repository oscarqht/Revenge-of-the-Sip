import { EMBERS, FOE, shade } from '../core/palette.js';
import { Loft, at, oct } from '../core/loft.js';
import { box, hexa, lathe, tube } from '../core/parts.js';
import { pose } from '../core/builder.js';
import { beacon, glow, greebles, greebleStrip, nozzle, plates } from '../core/fittings.js';
import { barrel, blade } from '../core/shapes.js';

const { iron, plate, oxide, soot, steel, gun, ember, exhaust } = FOE;
const THIRD = (Math.PI * 2) / 3;

/** Enemy swarm drone: four spikes around one burning eye. Whichever way it tumbles, a point faces you. */
export function caltrop(b) {
  b.tint = iron;
  const six = (w) => oct(w, w, w, { side: 0.42, keel: 0.42, deck: 0.42, floor: 0.42 });
  const core = new Loft([at(-1.25, six(0.34)), at(-0.95, six(0.62)), at(-0.35, six(0.88)), at(0.4, six(0.9)), at(1.0, six(0.68)), at(1.35, six(0.46))], { chamfer: 0.03, seed: 3, cuts: [-0.7, 0.75], paint: (j, z) => (z < -0.95 ? { tint: soot } : j % 2 ? { tint: z > 0.75 ? gun : oxide } : { tint: iron }) });
  b.add(core.part(), { wear: 1 });
  for (let j = 0; j < 8; j++) plates(b, core, j, { p: [-0.92, 0.98], rows: 1, s: [0.08, 0.92], len: [0.34, 0.62], gap: 0.03, h: [0.02, 0.05], draft: 0.9, tints: j % 2 ? [oxide, shade(oxide, 0.8)] : [plate, iron], skip: 0.08, worn: true });

  // Forward spike: a lance split around its gun, with a ring of light at the root.
  b.add(lathe([[0.36, -1.22], [0.44, -1.32], [0.44, -1.44], [0.34, -1.5]], 32), { mat: 'mech', tint: steel, metal: 1 }); glow(b, lathe([[0.335, -1.24], [0.30, -1.46], [0.17, -1.52]], 32), ember, 9);
  b.add(lathe([[0.2, -1.3], [0.2, -1.66], [0.0001, -1.66]], 24), { mat: 'mech', tint: soot, metal: 0.5 });
  for (const s of [-1, 1]) {
    const jaw = blade([{ y: s * 0.34, z: -0.95, c: 0.52, t: 0.3 }, { y: s * 0.32, z: -1.9, c: 0.42, t: 0.24 }, { y: s * 0.25, z: -2.9, c: 0.3, t: 0.17 }, { y: s * 0.15, z: -3.8, c: 0.16, t: 0.09 }, { y: s * 0.09, z: -4.35, c: 0.03, t: 0.02 }], { keen: s, seed: 11 + s, paint: (j) => (j === 0 ? { tint: steel, metal: 1, gloss: 0.7 } : j === 1 || j === 7 ? { tint: shade(steel, 0.55), metal: 0.9 } : { tint: j === 4 ? soot : iron }) });
    b.add(jaw.part(), { wear: 1 }); for (const j of [2, 6]) plates(b, jaw, j, { p: [0.2, 2.6], rows: 1, s: [0.12, 0.9], len: [0.4, 0.7], gap: 0.035, h: [0.01, 0.026], draft: 1, tints: [plate, iron, oxide], skip: 0.06, worn: true });
  }
  b.with(pose(0, 0, -1.55), () => barrel(b, 2.5, 0.05, { tint: [0.17, 0.165, 0.165] })); b.socket('gun', 0, 0, -4.1);
  for (let k = 0; k < 6; k++) b.with(pose(0, 0, 0, 0, 0, (k * Math.PI) / 3 + Math.PI / 6), () => b.add(box(0.07, 0.2, 0.5, 0.015), { mat: 'mech', tint: gun, metal: 0.9, at: [0, 0.5, -1.18], rot: [0.32, 0, 0] }));

  // Three legs swept back at the angles of a true caltrop, each with a hot channel behind its edge.
  for (let q = 0; q < 3; q++) b.with(pose(0, 0, 0, 0, 0, q * THIRD), () => {
    const leg = blade([{ y: 0.55, z: 0.12, c: 1.42, t: 0.46 }, { y: 1.3, z: 0.42, c: 1.12, t: 0.38 }, { y: 2.2, z: 0.82, c: 0.82, t: 0.27 }, { y: 3.05, z: 1.24, c: 0.52, t: 0.17 }, { y: 3.75, z: 1.62, c: 0.24, t: 0.08 }, { y: 4.15, z: 1.86, c: 0.02, t: 0.015 }], { keen: -1, seed: 21 + q, paint: (j) => (j === 0 ? { tint: steel, metal: 1, gloss: 0.7 } : j === 1 || j === 7 ? { tint: shade(steel, 0.5), metal: 0.9 } : { tint: j === 4 ? oxide : iron }) });
    b.add(leg.part(), { wear: 1 }); const L = leg.secs[leg.S - 1].p;
    for (const j of [2, 3, 5, 6]) plates(b, leg, j, { p: [0.4, L * 0.78], rows: 1, s: j === 2 || j === 6 ? [0.2, 0.96] : [0.06, 0.92], len: [0.4, 0.75], gap: 0.04, h: [0.012, 0.035], draft: 1, tints: [plate, iron, oxide], skip: 0.05, worn: true });
    for (const j of [2, 6]) { const e = j === 2 ? 0.1 : 0.9; for (let k = 0; k < 14; k++) { const p0 = 0.45 + (L * 0.72 * k) / 14; glow(b, hexa(leg.slab(j, e - 0.022, e + 0.022, p0, p0 + (L * 0.72 * 0.84) / 14, 0.008, { sink: 0.012 }), 0), ember, 5.5 * (1 - (k / 14) * 0.55)); } }
    b.with(leg.frame(3, 0.5, 0.75, 0.02), () => greebles(b, 0.26, 0.5, { h: 0.09, cell: 0.13, tints: EMBERS })); b.with(leg.frame(5, 0.5, 0.75, 0.02), () => greebles(b, 0.26, 0.5, { h: 0.09, cell: 0.13, tints: EMBERS }));
    b.add(tube([[0.2, 0.62, -0.42], [0.24, 1.0, -0.2], [0.17, 1.5, 0.12]], 0.035, 8), { mat: 'mech', tint: gun, metal: 1 }); beacon(b, 0, 2.55, 1.37, ember, 0.03, { power: 16, rot: [Math.PI / 2, 0, 0], strobe: 0.2 + q * 0.2 });
    // Thruster between this leg and the next.
    b.with(pose(0, 0, 0, 0, 0, THIRD / 2), () => {
      b.with(pose(0, 0.56, 0.86, -0.06, 0, 0), () => { b.add(new Loft([at(-0.75, six(0.1)), at(-0.4, six(0.24)), at(0.1, six(0.27))], { chamfer: 0.015, seed: 31 + q, paint: (j) => ({ tint: j % 2 ? oxide : iron }) }).part(), { wear: 1 }); nozzle(b, 0.19, { petals: 10, color: exhaust, power: 10, plume: 7, lining: [0.13, 0.075, 0.05], tint: [0.2, 0.19, 0.185] }); });
      b.with(pose(0, 0.86, -0.25, 0, 0, 0), () => greebles(b, 0.34, 0.8, { h: 0.1, cell: 0.16, tints: EMBERS, soot: 0.2 }));
      glow(b, box(0.05, 0.03, 0.42, 0), ember, 7, { at: [0, 0.665, -0.82], rot: [0.42, 0, 0] });
    });
  });
  b.with(pose(0, 0, 1.3), () => nozzle(b, 0.34, { petals: 14, color: exhaust, power: 11, plume: 7, lining: [0.13, 0.075, 0.05], tint: [0.2, 0.19, 0.185] })); b.socket('engine', 0, 0, 1.7);
  greebleStrip(b, core, 6, { p: [-0.3, 0.7], s: [0.2, 0.8], h: 0.08, cell: 0.15, tints: EMBERS });
}

import { pose } from './builder.js';
import { glow, greebleStrip, plates } from './fittings.js';
import { Loft, at } from './loft.js';
import { ALLY, shade } from './palette.js';
import { box, cylinder, prism } from './parts.js';

const { bone, chalk, slate, dusk, gun, red, steel } = ALLY;

/**
 * One side of an allied wedge, from an inner bulkhead out to a recessed belt.
 * Each station gives z, inner x, outer x and the height of the main deck.
 * The painted stripe and the ventral armour follow even the cutbacks at the stern.
 */
export function broadside(b, stations, unit) {
  const hull = new Loft(stations.map(([z, inner, outer, h]) => {
    const x = (t) => inner + t * (outer - inner);
    return at(z, [
      [x(0.975), -h * 0.21], [x(0.975), h * 0.21], [outer, h * 0.24], [outer, h * 0.35],
      [x(0.79), h * 0.67], [x(0.61), h * 0.80], [x(0.44), h * 0.92], [x(0.31), h],
      [inner, h], [inner, -h * 1.16], [x(0.38), -h * 1.06], [x(0.8), -h * 0.59],
      [outer, -h * 0.34], [outer, -h * 0.24],
    ], { hard: true });
  }), { chamfer: unit * 0.065, seed: 42,
    paint: (j) => {
      if (j === 0 || j === 8 || j < 0) return { tint: slate, windows: 1 };
      if (j === 5 || j === 12) return { tint: red };
      if (j === 1 || j === 13) return { tint: gun, metal: 0.7 };
      return { tint: j === 4 || j >= 9 ? chalk : bone, windows: j === 3 || j === 11 ? 0.35 : 0 };
    } });
  b.add(hull.part());
  const p = [stations[1][0], stations.at(-2)[0]];
  for (const j of [3, 4, 5, 6, 7, 10, 11]) {
    const paint = j === 5 ? [red] : j > 8 ? [chalk, shade(chalk, 0.88), dusk] : [bone, shade(bone, 0.93), chalk];
    plates(b, hull, j, { p, rows: j === 7 || j === 10 ? 3 : 1, s: [0.018, 0.982], len: [2.5 * unit, 5 * unit], gap: 0.13 * unit, h: [0.07 * unit, 0.18 * unit], tints: paint, jitter: 0.09, skip: 0.12, worn: true });
  }
  greebleStrip(b, hull, 0, { p, h: 0.29 * unit, cell: 1.14 * unit, follow: true });
  for (let z = p[0] + unit; z < p[1]; z += 2.4 * unit) {
    b.with(hull.frame(0, 0.67, z, unit * 0.24), () => {
      b.add(box(unit * 0.37, unit * 0.25, unit * 1.52, 0.04 * unit), { tint: slate });
      for (let i = -1; i <= 1; i++) glow(b, box(unit * 0.09, unit * 0.072, unit * 0.32), [0.46, 0.83, 1], 3.6, { at: [0, unit * 0.126, i * unit * 0.43] });
    });
  }
  return hull;
}

/** A parked Sirocco at deck scale, with the four wings folded in and no active exhaust. */
export function parkedStrike(b) {
  b.add(box(1.98, 1.6, 14.9, 0.16, { fx: 0.18, fy: 0.22 }), { tint: bone, at: [0, 1.82, -1.14] });
  b.add(box(1.1, 0.75, 2.85, 0.18, { tx: 0.66, tz: 0.65 }), { tint: slate, at: [0, 2.54, -2.8] });
  b.mirror(() => {
    b.add(box(0.5, 1.55, 1.12), { mat: 'mech', tint: gun, at: [1.94, 0.75, 2.3] });
    for (const side of [-1, 1]) b.with(pose(0.8, 1.87 + side * 0.57, 0, 0, 0, 0.09 * side), () => {
      b.add(cylinder(0.69, 7.55, 8, 0.07), { tint: steel, at: [1.26, 0, 2.81] });
      b.add(prism([[0, 0], [7.04, 1.57], [7.04, 3.45], [0, 5]], 0.22), { tint: bone, rot: [Math.PI / 2, 0, 0] });
      b.add(box(1.1, 0.24, 2.44), { tint: red, at: [4.55, 0, 2.45] });
      b.add(box(0.27, 0.27, 9.1), { tint: gun, at: [7.02, 0, -0.48] });
    });
  });
}

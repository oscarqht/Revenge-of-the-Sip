import { pose } from './builder.js';
import { glow, greebles } from './fittings.js';
import { Loft, at, round } from './loft.js';
import { FOE, EMBERS, shade } from './palette.js';
import { box, cylinder, hexa, lathe, tube } from './parts.js';
import { barrel } from './shapes.js';

const { iron, gun, steel, soot } = FOE;
const SIDE = Math.PI / 2;

/** Paired infrared slits wrap from the nose up and over a smooth sensor hood. */
export function sensorHood(b, paint) {
  const stations = [[-1.09, 0.14, 0.21], [-1.04, 0.32, 0.31], [-0.95, 0.49, 0.44],
    [-0.81, 0.64, 0.55], [-0.59, 0.75, 0.72], [-0.36, 0.8, 0.88], [-0.1, 0.81, 1],
    [0.12, 0.79, 1.05], [0.31, 0.76, 1.04], [0.52, 0.71, 0.93], [0.71, 0.64, 0.74],
    [0.86, 0.51, 0.5], [0.96, 0.33, 0.29]];
  const hood = new Loft(stations.map(([z, w, h]) => at(z, round(w, h, w * 0.4, 36))), {
    smooth: true, paint: (j, z) => ({ tint: z > 0.72 || j < 9 || j > 26 ? iron : paint }),
  });
  b.add(hood.part(), { metal: 0.49, gloss: 0.76 });
  b.mirror(() => {
    for (let i = 1; i < 9; i++) {
      const p = stations[i][0] - 0.004, q = stations[i + 1][0] + 0.004;
      const lens = (w, h) => hexa(hood.slab(15, 0.5 - w, 0.5 + w, p, q, h, { draft: 0 }));
      const w = i === 1 || i === 8 ? 0.31 : 0.51;
      b.add(lens(w + 0.15, 0.008), { tint: gun, metal: 0.72 });
      glow(b, lens(w, 0.014), [1, 0.001, 0.012], 3.5);
      glow(b, lens(w * 0.4, 0.017), [1, 0.016, 0.024], 8);
    }
    b.add(cylinder(0.185, 0.13, 24, 0.02), { tint: gun, mat: 'mech', metal: 0.88, at: [0.74, 0.24, -0.16], rot: [0, SIDE, 0] });
    b.add(cylinder(0.139, 0.04, 20, 0.01), { tint: steel, metal: 0.96, at: [0.815, 0.24, -0.16], rot: [0, SIDE, 0] });
    b.add(tube([[0.51, 0.18, 0.41], [0.57, 0.29, 0.68], [0.36, 0.18, 1]], 0.04, 8), { mat: 'mech', tint: steel, metal: 0.92 });
  });
}

/** A crescent in side elevation with a rolled outer edge and a flat mechanical inner face.
 * The wingtip hinges carry one of these above the crossbar and one below. */
export function claw(b, tint, long = false) {
  const stations = long
    ? [[-3.62, 0.25, 0.08, 0.046], [-3.37, 0.27, 0.28, 0.114], [-2.68, 0.42, 0.64, 0.19],
      [-1.73, 0.51, 0.99, 0.27], [-0.56, 0.48, 1.38, 0.34], [0.36, 0.46, 1.41, 0.34],
      [0.95, 0.5, 1.2, 0.31], [1.54, 0.52, 0.74, 0.25], [2.34, 0.45, 0.08, 0.08]]
    : [[-2.67, 0.49, 0.068, 0.04], [-2.54, 0.5, 0.26, 0.129], [-2.22, 0.52, 0.54, 0.198],
      [-1.74, 0.54, 0.79, 0.247], [-1.13, 0.55, 0.99, 0.288], [-0.5, 0.53, 1.12, 0.322],
      [0.22, 0.5, 1.17, 0.347], [0.89, 0.48, 1.09, 0.32], [1.43, 0.51, 0.9, 0.287],
      [1.93, 0.53, 0.59, 0.203], [2.31, 0.55, 0.25, 0.114], [2.51, 0.57, 0.05, 0.046]];
  const section = [[1, 0.06], [1, 0.23], [0.87, 0.52], [0.59, 0.82], [0.27, 0.97], [0, 1],
    [-0.27, 0.97], [-0.59, 0.82], [-0.87, 0.52], [-1, 0.23], [-1, 0.06], [-0.85, 0], [0.85, 0]];
  const shell = new Loft(stations.map(([z, y, h, w]) => at(z, section.map(([u, v]) => [u * w, h * v]), { y })), {
    smooth: true, paint: (j, z) => ({ tint: j > 9 ? iron : j === 0 || j === 9 ? shade(tint, 0.62) : z > 1.8 ? shade(tint, 0.8) : tint }),
  });
  b.add(shell.part(), { metal: 0.55, gloss: 0.75 });
  for (const j of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) {
    for (const z of [-1.15, 0.84]) b.add(hexa(shell.slab(j, 0, 1, z, z + 0.023, 0.005)), { tint: iron, metal: 0.86 });
    if (long) for (const z of [-2.34, -2.14]) b.add(hexa(shell.slab(j, 0, 1, z, z + 0.09, 0.009)), { tint: FOE.brass });
  }
  // Hydraulic joint, exposed barrel and coolant tubes on the inside of each blade.
  b.add(cylinder(0.21, 0.54, 24), { tint: gun, mat: 'mech', metal: 0.86, at: [0, 0.44, 0], rot: [0, SIDE, 0] });
  b.add(box(0.32, 0.24, 2.95, 0.043, { fx: 0.65 }), { tint: iron, mat: 'mech', at: [0, 0.498, -0.19] });
  b.with(pose(0, 0.4, -0.03, Math.PI), () => greebles(b, 0.29, 2.4, { h: 0.11, cell: 0.143, tints: EMBERS }));
  b.with(pose(0, 0.392, -1.02), () => barrel(b, long ? 1.81 : 1.48, 0.065, { tint: steel }));
  b.mirror(() => {
    b.add(tube([[0.17, 0.51, 1.68], [0.23, 0.47, 0.55], [0.22, 0.41, -0.58], [0.12, 0.45, -1.3],
      [0.115, 0.56, -1.64]], 0.038, 9), { mat: 'mech', tint: steel, metal: 0.95 });
  });
}

export function hinge(b) {
  b.add(box(0.23, 0.83, 0.35, 0.055), { mat: 'mech', tint: iron, metal: 0.89 });
  b.with(pose(0, 0, 0, 0, SIDE), () => {
    b.add(cylinder(0.32, 0.73, 28, 0.044), { tint: gun, mat: 'mech', metal: 0.86 });
    b.add(lathe([[0.29, 0.31], [0.28, 0.38], [0.24, 0.42], [0.19, 0.42], [0.18, 0.35]], 32), { tint: steel, metal: 0.95 });
    b.add(cylinder(0.111, 0.12, 12), { tint: soot, at: [0, 0, 0.392] });
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      b.add(cylinder(0.02, 0.025, 8), { mat: 'mech', tint: iron, at: [0.217 * Math.cos(a), 0.217 * Math.sin(a), 0.422] });
    }
  });
}

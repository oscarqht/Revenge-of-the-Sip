import { pose } from '../core/builder.js';
import { claw, hinge, sensorHood } from '../core/droid.js';
import { nozzle, plates } from '../core/fittings.js';
import { FOE } from '../core/palette.js';
import { box, cylinder } from '../core/parts.js';
import { wing } from '../core/shapes.js';

const { steel, iron, exhaust } = FOE;
const shell = [0.265, 0.187, 0.144], cover = [0.489, 0.366, 0.267];

/** A thin flying crossbar with two independently hinged pairs of curved gun shields. */
export function caltrop(b) {
  sensorHood(b, cover);
  b.add(cylinder(0.405, 1.55, 24, 0.061, 0.349), { tint: iron, at: [0, -0.015, 0.412] });
  b.with(pose(0, -0.015, 1.19), () => nozzle(b, 0.27, { petals: 12, color: exhaust, tint: steel, plume: 5.8 }));
  b.socket('engine', 0, -0.015, 1.5);
  b.mirror((_, sign) => {
    const spar = wing([{ o: [0, 0.03, -1.12], chord: 1.93, t: 0.34 }, { o: [1.49, 0, -0.86], chord: 1.57, t: 0.311 },
      { o: [3.22, 0, -0.51], chord: 0.99, t: 0.203 }, { o: [4.21, 0, -0.32], chord: 0.69, t: 0.244 }],
    { fore: 0.21, aft: 0.78, edge: 0.42, tail: 0.31, chamfer: 0.027 });
    b.add(spar.part(), { tint: shell, metal: 0.56, gloss: 0.76 });
    for (const j of [2, 6]) plates(b, spar, j, { p: [0.8, 3.85], len: [0.58, 1.14], h: [0.009, 0.019], tint: shell, gap: 0.012, metal: 0.45 });
    for (const x of [0.99, 1.19]) b.add(box(0.067, 0.026, 0.27, 0.009), { tint: iron, at: [x, 0.186, -0.43] });
    b.with(pose(4.18, 0, 0), () => {
      hinge(b);
      for (const y of [1, -1]) b.with(pose(0, 0, 0, 0, 0, 0, [1, y, 1]), () => {
        claw(b, shell);
        b.socket('gun' + (sign > 0 ? 'R' : 'L') + (y > 0 ? 'Top' : 'Bottom'), 0, 0.392, -2.5);
      });
    });
  });
}

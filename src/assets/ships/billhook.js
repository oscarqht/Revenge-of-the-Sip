import { pose } from '../core/builder.js';
import { claw, hinge, sensorHood } from '../core/droid.js';
import { nozzle, plates, vent } from '../core/fittings.js';
import { Loft, at, round } from '../core/loft.js';
import { FOE } from '../core/palette.js';
import { box, cylinder, tube } from '../core/parts.js';
import { wing } from '../core/shapes.js';

const { steel, gun, iron, oxide, plate, ash, exhaust } = FOE;

/** Heavy hunter. Its upper hooks reach forward and the lower claws fold back under the drives. */
export function billhook(b) {
  const hull = new Loft([[-3.16, 0.47, 0.27], [-2.81, 1.09, 0.52], [-1.72, 1.38, 0.71],
    [0.75, 1.12, 0.89], [2.6, 0.91, 0.67], [3.33, 0.51, 0.4]].map(([z, w, h]) =>
    at(z, round(w, h, h, 28, 0.7))), { smooth: true });
  b.add(hull.part(), { tint: plate, metal: 0.48 });
  b.with(pose(0, 0.36, -1.52, 0, 0, 0, 1.59), () => sensorHood(b, ash));
  b.with(pose(0, 0.795, 1.19, 0.08), () => vent(b, 1.14, 1.89, { tint: iron, n: 10, h: 0.105 }));
  b.mirror((_, sign) => {
    const spar = wing([{ o: [0.74, 0, -2.39], chord: 4.36, t: 1.05 }, { o: [2.58, 0.12, -1.74], chord: 3.22, t: 0.81 },
      { o: [3.58, 0.07, -1.1], chord: 2.07, t: 0.56 }, { o: [5.1, 0, -1.87], chord: 1.68, t: 0.52 }],
    { edge: 0.29, tail: 0.23, chamfer: 0.055 });
    b.add(spar.part(), { tint: oxide, metal: 0.35 });
    for (const j of [2, 3, 6]) plates(b, spar, j, { p: [0.25, 4.2], tint: plate, len: [0.36, 0.77], gap: 0.012, h: [0.018, 0.056], rows: 2 });
    b.add(cylinder(0.69, 4.78, 28, 0.28, 0.85), { tint: iron, at: [2.24, -0.17, 0.96] });
    for (let i = 0; i < 5; i++) b.add(cylinder(0.839, 0.13, 24, 0.019), { mat: 'mech', tint: i === 3 ? steel : gun, metal: 0.88, at: [2.24, -0.17, 1.7 + i * 0.29] });
    b.with(pose(2.24, -0.17, 3.29), () => nozzle(b, 0.641, { petals: 18, tint: steel, color: exhaust, plume: 6 }));
    b.socket(sign > 0 ? 'engineR' : 'engineL', 2.24, -0.17, 4.027);
    b.add(tube([[4.78, 0, -1.27], [5.17, 0, -1.01], [5.26, 0, 0.78], [5.01, 0, 1.2]], 0.21, 12), { mat: 'mech', tint: gun, metal: 0.84 });
    b.add(box(0.6, 0.71, 2.72, 0.09, { fx: 0.71 }), { tint: iron, at: [5.02, 0, -0.35] });
    for (const up of [true, false]) {
      b.with(pose(5.08, 0, up ? -0.98 : 0.47, up ? 0 : Math.PI, 0, up ? -0.42 : 0.25, up ? 1.53 : 1.17), () => {
        hinge(b);
        claw(b, up ? oxide : plate, up);
        if (up) b.socket(sign > 0 ? 'gunR' : 'gunL', 0, 0.392, -2.83);
      });
    }
  });
}

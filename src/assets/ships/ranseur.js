import { pose } from '../core/builder.js';
import { beacon, glow, greebles, plates, vent } from '../core/fittings.js';
import { Loft, at, oct } from '../core/loft.js';
import { EMBERS, FOE, shade } from '../core/palette.js';
import { box, cylinder, hexa, lathe, prism } from '../core/parts.js';

const { brass, gun, soot, lamp, exhaust } = FOE;
const bronze = [0.329, 0.184, 0.11];
const UP = -Math.PI / 2, umber = shade(bronze, 0.49), sand = [0.39, 0.243, 0.159];

/** A heavy, rolled leading edge, a nearly flat deck and a soft taper to each wingtip. */
function wing(b, aft) {
  const stations = aft
    ? [[4, 62, 32, 10], [43, 62, 31, 9], [88, 62, 25, 7], [157, 55, 22, 4.8],
      [180, 53, 19, 4], [192, 52, 14, 3], [199, 48, 7, 2.1], [201, 46, 2, 1.3]]
    : [[4, -61, 34, 10.8], [44, -61, 32, 9], [97, -65, 28, 7], [157, -72, 24, 5.1],
      [171, -73, 22, 4.5], [183, -71, 17, 3.8], [192, -67, 10, 3], [195, -62, 4, 1.9]];
  const edge = [[-1, -0.32], [-1, 0.41], [-0.97, 0.79], [-0.88, 1], [0.86, 1], [0.97, 0.68],
    [1, 0.2], [1, -0.35], [0.91, -0.85], [0.62, -1], [-0.72, -1], [-0.96, -0.67]];
  const foil = new Loft(stations.map(([x, z, w, h]) => ({
    p: x, o: [x, 9, z], ax: [0, 0, 1], ay: [0, 1, 0], poly: edge.map(([a, d]) => [a * w, d * h]),
  })), { smooth: true, paint: (j, p) => ({ tint: p > 175 ? umber : j === 0 || j === 6 ? sand : bronze }) });
  b.add(foil.part(), { metal: 0.43, gloss: 0.65 });
  for (const j of [3, 9]) plates(b, foil, j, {
    p: [9, 171], rows: [0, 0.12, 0.44, 0.79, 1], h: [0.13, 0.29], len: [7, 22], gap: 0.18,
    skip: 0.05, tint: bronze, jitter: 0.16, metal: 0.37,
  });
  // Break the long foil into detachable sections.
  for (const x of [47, 92, 148]) {
    b.add(hexa(foil.slab(3, 0.011, 0.989, x, x + 1.8, 0.55), 0.08), { tint: umber, metal: 0.62 });
    b.add(hexa(foil.slab(3, 0.015, 0.985, x + 2, x + 3.3, 0.61), 0.1), { tint: sand, metal: 0.55 });
  }
  if (aft) {
    b.add(prism([[6, 32], [34, 33], [63, 80], [7, 87]], 4.7, 0.62), { tint: sand, rot: [-UP, 0, 0], at: [0, 18, 0] });
    b.with(pose(30, 20.3, 65, 0, 0.25), () => vent(b, 12, 22, { n: 10, h: 0.76, tint: umber }));
  } else {
    b.add(hexa(foil.slab(3, 0.12, 0.94, 46, 81, 2.2), 0.48), { tint: sand });
    b.with(foil.frame(3, 0.55, 30, -0.3), () => battery(b));
    beacon(b, 194, 10, -62, lamp, 0.66, { strobe: 0.29 });
  }
}

/** A carousel of capped missile tubes at each forward wing root. */
function battery(b) {
  b.add(lathe([[12.5, -1], [12.5, 1.1], [10.3, 2.4], [10.3, 4.4], [9.5, 5.1], [0.01, 5.1]], 40), { tint: umber, rot: [UP, 0, 0] });
  b.add(cylinder(9.6, 2.1, 36), { tint: bronze, at: [0, 5.9, 0], rot: [UP, 0, 0] });
  for (let k = 0; k < 9; k++) b.with(pose(0, 7, 0, 0, k * Math.PI * 2 / 9), () => {
    b.add(cylinder(1.85, 0.51, 16), { tint: gun, at: [7, 0, 0], rot: [UP, 0, 0] });
    b.add(cylinder(1.46, 0.42, 16), { tint: sand, at: [7, 0.29, 0], rot: [UP, 0, 0] });
    glow(b, box(0.9, 0.22, 0.26), lamp, 2.8, { at: [4.59, 0, 0] });
  });
  b.add(cylinder(3.5, 1.4, 20, 0.4, 2.8), { tint: brass, metal: 0.76, at: [0, 7.6, 0], rot: [UP, 0, 0] });
}

function thrusters(b) {
  b.add(box(18, 14, 42, 2, { tx: 1.14, fx: 0.68 }), { tint: umber, at: [18, -2, 78] });
  for (let j = 0; j < 2; j++) {
    const x = 13 + j * 11.4, z = 114 - j * 4;
    b.add(box(11, 12, 28, 1, { fx: 0.86, fy: 0.81 }), { tint: bronze, at: [x, -3, z - 14] });
    b.add(box(9.7, 9.7, 1.4, 0.4), { tint: soot, at: [x, -3, z] });
    glow(b, box(8.4, 8, 0.4), exhaust, 4.6, { at: [x, -3, z + 0.8] });
    for (const y of [-3.4, -1.9, 1.9, 3.4]) b.add(box(9.6, 0.55, 1), { mat: 'mech', tint: gun, at: [x, y - 3, z + 1.2] });
    const name = 'engine' + (b.mirrored ? 'L' : 'R') + j;
    b.socket(name, x, -3, z + 1.2);
    b.engines.push({ at: b.sockets[name].toArray(), dir: [0, 0, 1], r: 3.7, len: 16, color: exhaust });
  }
}

/** A missile transport with separate forward and aft wings above a deep cargo keel. */
export function ranseur(b) {
  const backbone = [[-100, 9, 15], [-94, 14, 19], [-78, 15, 21], [-34, 12, 18], [27, 12, 16], [78, 16, 13], [94, 11, 8]];
  b.add(new Loft(backbone.map(([z, w, h]) => at(z, oct(w, h, 10), { y: 5 })), { chamfer: 1.2 }).part(), { tint: sand, metal: 0.39 });
  b.add(box(13, 3.8, 2.2, 0.5), { tint: gun, at: [0, 9, -100] });
  for (let i = -3; i <= 3; i++) glow(b, box(1.1, 0.73, 0.65), lamp, 2.7, { at: [1.6 * i, 9, -101] });
  b.add(box(9, 2, 54, 0.6, { fx: 0.53 }), { tint: bronze, at: [0, 25, -71], rot: [0.04, 0, 0] });
  b.with(pose(0, 21.3, 8, 0.031), () => vent(b, 10, 27, { n: 12, h: 1, tint: bronze }));
  const hold = [[-80, 8], [-67, -9], [-61, -39], [-76, -45], [-78, -51], [-54, -57],
    [53, -57], [65, -45], [54, -42], [51, -23], [74, -8], [86, 7]];
  b.add(prism(hold, 21, 2.2), { tint: umber, windows: 0.35, rot: [0, UP, 0] });
  b.add(box(20, 10, 114, 2, { tx: 1.18 }), { tint: bronze, at: [0, -53, -2] });
  b.mirror(() => {
    wing(b, false);
    wing(b, true);
    thrusters(b);
    b.add(prism([[-62, -12], [-56, -44], [45, -44], [49, -21], [61, -12]], 2.4, 0.64), { tint: bronze, at: [11, 0, 0], rot: [0, UP, 0] });
    for (let i = 0; i < 4; i++) b.add(box(3.1, 2.2, 124 - i * 4, 0.5), { tint: i === 1 ? sand : umber, at: [12, 5 - 4.2 * i, 0] });
    b.add(box(2.3, 11, 83, 0.5), { tint: gun, at: [12.1, -32, -4] });
    b.with(pose(13, -32, -4, 0, 0, UP), () => greebles(b, 10, 80, { cell: 3.3, h: 1.9, tints: EMBERS }));
    for (let j = 0; j < 6; j++) {
      b.add(box(4, 24, 1.5, 0.18), { tint: sand, at: [12.5, -30, -45 + j * 16.4], rot: [0.18, 0, 0] });
      glow(b, box(0.34, 0.75, 5), lamp, 2.8, { at: [12.4, -17, -46 + j * 16.4] });
    }
  });
}

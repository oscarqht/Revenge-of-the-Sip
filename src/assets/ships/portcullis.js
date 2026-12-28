import { pose } from '../core/builder.js';
import { glow, greebles, mast, nozzle, plates, turret, vent } from '../core/fittings.js';
import { Loft, at, oct, round } from '../core/loft.js';
import { FOE, shade } from '../core/palette.js';
import { box, cylinder, hexa, prism } from '../core/parts.js';
import { tier, wheelhouse, windowBand } from '../core/shapes.js';

const { silver, ash, plate, iron, gun, steel, oxide, soot, lamp, exhaust } = FOE;
const upper = shade(plate, 0.87), lower = [0.104, 0.132, 0.188];
const ochre = [0.75, 0.521, 0.046], UP = -Math.PI / 2;
// Longitudinal stations: z, beam to the waterline, height above the belt, depth below it.
const sections = [[-490, 3, 14, 4], [-481, 10, 32, 11], [-460, 25, 54, 22], [-421, 46, 75, 31],
  [-357, 71, 96, 48], [-292, 87, 109, 56], [-218, 102, 116, 61], [-130, 115, 121, 69],
  [-31, 115, 122, 78], [13, 105, 119, 72], [80, 105, 119, 74], [128, 119, 135, 80],
  [213, 124, 133, 83], [310, 116, 128, 81], [376, 108, 108, 67], [421, 88, 95, 57], [436, 81, 87, 52]];

function hull(b) {
  const roof = new Loft(sections.map(([z, w, h]) => {
    const peak = z < -356 ? 0.024 : 0.31, chine = z < -355 ? 0.84 : 0.98;
    const profile = [[1, 0], [chine, 0.32], [0.82, 0.63], [0.56, 0.86], [peak, 1],
      [-peak, 1], [-0.56, 0.86], [-0.82, 0.63], [-chine, 0.32], [-1, 0], [-0.86, -0.04], [0.86, -0.04]];
    return at(z, profile.map(([a, d]) => [a * w, d * h]), { y: -17 });
  }), {
    smooth: true,
    paint: (j, z) => ({ tint: z < -374 && j > 1 && j < 8 ? ash : z > -50 && z < 110 ? iron : (j === 4 ? plate : upper) }),
  });
  b.add(roof.part(), { metal: 0.3, windows: 0.24 });
  const keel = new Loft(sections.map(([z, w, , h]) => at(z, round(w * 0.993, 7, h, 28, 0.72), { y: -49 })), {
    smooth: true, paint: (j, z) => ({ tint: z > -40 && z < 102 ? iron : j < 3 || j > 24 ? plate : upper }),
  });
  b.add(keel.part(), { metal: 0.29, windows: 0.34 });
  // A dark recessed belt follows the entire bow. Window strips turn at the same
  // stations as the hull, so they continue around the sharp tip without floating.
  b.add(new Loft(sections.map(([z, w]) => at(z, oct(w * 0.908, 21, 19, { side: 0.81 }), { y: -33 }))).part(),
    { tint: soot, windows: 0.84, metal: 0.38 });
  b.mirror(() => {
    for (const [i, [z, w]] of sections.slice(1).entries()) {
      const [z0, w0] = sections[i];
      if (z < -460) continue;
      for (let j = 0; j < 4; j++) {
        const y = -43 + 5.8 * j;
        windowBand(b, [w0 * 0.908 + 0.6, y, z0], [w * 0.908 + 0.6, y, z], [0, 1, 0], [1, 0, 0],
          Math.ceil((z - z0) / 5.3), { tint: lamp, h: 1.9, fill: 0.53, lit: 0.52, power: 3.4 });
      }
      const a = Math.atan2(w - w0, z - z0), length = Math.hypot(w - w0, z - z0);
      for (let j = 0; j < 2; j++) {
        const t = j / 2;
        b.add(box(4, 27, 1.7, 0.25), { tint: gun, at: [0.91 * (w0 + t * (w - w0)), -33, z0 + t * (z - z0)], rot: [0, a, 0] });
      }
      b.add(box(4, 3, length + 1, 0.48), { tint: steel, at: [(w0 + w) / 2 - 1, -18, (z + z0) / 2], rot: [0, a, 0] });
    }
  });
  for (const j of [2, 3, 5, 6]) {
    plates(b, roof, j, { p: [-455, -345], tint: steel, len: [15, 30], h: [0.23, 0.63], gap: 0.23, jitter: 0.13, rows: 2 });
    plates(b, roof, j, { p: [-335, -72], tint: plate, len: [15, 33], h: [0.5, 1.4], gap: 0.4, jitter: 0.18, rows: 2 });
  }
  b.add(box(6, 60, 9, 1, { tx: 0.75 }), { tint: iron, at: [0, -38, -489] });
  b.add(cylinder(2.3, 73, 14), { tint: steel, rot: [UP, 0, 0], at: [0, -56, -491] });
  for (const z of [-346, -292, -224, 230, 285]) {
    b.with(pose(0, z < 0 ? -96 : -124, z, Math.PI), () => turret(b, 22, { tint: plate, accent: ash, pitch: 0.3 }));
  }
}

function citadel(b) {
  for (const [z, y, w, l, slope] of [[-342, 74, 32, 130, -0.24], [-223, 92, 53, 124, -0.1], [-101, 99, 69, 135, -0.03], [9, 105, 79, 105, -0.04]]) {
    b.with(pose(0, y, z, slope), () => {
      b.add(box(w + 8, 18, l, 3, { tx: 0.83, fx: 0.82 }), { tint: iron, windows: 0.89 });
      b.with(pose(0, 8, 0), () => greebles(b, w * 0.86, l * 0.95, { h: 8, cell: 7 }));
      b.add(box(w * 0.33, 8, l * 0.92, 1.2, { tx: 0.69 }), { tint: ash, at: [0, 13, 0] });
    });
  }
  tier(b, { y: 94, z: 197, w: 124, h: 44, l: 361, tint: iron, tx: 0.68, tz: 0.84 });
  tier(b, { y: 136, z: 193, w: 93, h: 15, l: 265, tint: ash });
  b.with(pose(0, 150, 194), () => greebles(b, 73, 223, { cell: 8, h: 10 }));
  b.with(pose(0, 155, 184), () => vent(b, 35, 64, { n: 14, h: 3, tint: plate }));
  const fin = [[232, 141], [260, 171], [283, 268], [315, 274], [321, 159], [345, 121], [285, 106]];
  b.add(prism(fin, 28, 3.4), { tint: ash, windows: 0.83, rot: [0, UP, 0] });
  b.mirror(() => {
    b.add(prism([[261, 165], [288, 252], [306, 254], [310, 162]], 2.8, 0.6), { tint: oxide, at: [14, 0, 0], rot: [0, UP, 0] });
    b.add(box(4, 112, 8, 0.5), { tint: steel, at: [15, 213, 313], rot: [0.04, 0, 0] });
    for (const [x, y, z, h] of [[11, 92, -268, 42], [18, 97, -196, 28], [22, 101, -107, 51],
      [22, 145, 98, 64], [13, 149, 138, 46], [32, 144, 226, 38], [11, 275, 296, 30]]) {
      b.with(pose(x, y, z), () => mast(b, h, { r: h * 0.019, tint: steel, tip: lamp, arms: 2, spread: 0.12 }));
    }
    for (const [z, y, x] of [[-232, 94, 24], [-156, 97, 33], [-82, 96, 38], [106, 106, 59], [199, 107, 60], [278, 108, 59]]) {
      b.add(cylinder(13, 15, 22, 1, 11), { tint: plate, at: [x, y, z], rot: [UP, 0, 0] });
      b.with(pose(x, y + 6, z), () => turret(b, 15, { tint: ash, dark: gun, yaw: -1.04, accent: steel }));
    }
  });
  for (const [y, z, w, h, l] of [[146, 82, 78, 21, 55], [271, 293, 36, 11, 44]]) {
    wheelhouse(b, { at: [0, y, z], w, h, l, tx: 1.09, tz: 1.11, bevel: 1.3, tint: plate, from: h * 0.4, tall: 2.6, front: 15, side: 12, lamp });
    tier(b, { y: y + h * 0.45, z, w: w * 1.15, h: 5, l: l * 1.17, tint: silver });
  }
}

export function portcullis(b) {
  hull(b);
  citadel(b);
  b.mirror(() => {
    for (const aft of [false, true]) for (const high of [false, true]) shoulder(b, aft, high);
    docks(b);
    for (const [x, y, z, r] of [[42, 25, 450, 31], [43, -56, 448, 24], [92, -18, 432, 17]]) {
      b.add(cylinder(r * 1.56, 98, 32, 6, r * 1.29), { tint: plate, windows: 0.76, at: [x, y, z - 46] });
      for (let i = 0; i < 3; i++) b.add(cylinder(r * 1.42, 4, 32, 0.8), { tint: i === 1 ? steel : gun, at: [x, y, z - 15 + i * 7] });
      b.with(pose(x, y, z), () => nozzle(b, r, { petals: 22, tint: steel, color: exhaust, plume: 5.4 }));
      b.socket('engine' + (b.mirrored ? 'L' : 'R') + x, x, y, z + 1.15 * r);
    }
  });
}

/** Cylindrical armour courses over the two flanks, with inset blue and yellow bands. */
function shoulder(b, aft, high) {
  const stations = aft
    ? [[94, 94, 12], [107, 94, 24], [129, 99, 34], [208, 102, 35], [301, 99, 31], [371, 89, 28], [395, 85, 17]]
    : [[-326, 72, 8], [-314, 78, 19], [-290, 83, 26], [-232, 92, 32], [-152, 99, 34], [-65, 98, 35], [-47, 98, 31], [-34, 96, 22]];
  const raised = high ? (aft ? 59 : 52) : 0;
  const rows = stations.map(([z, x, w]) => {
    const y = (aft ? 14 : 10) + raised;
    const station = z + (high && !aft ? 25 : 0);
    const recess = (high ? 43 : 9) + (z < -212 ? (-212 - z) * 0.069 : 0);
    return at(station, round(w * (high ? 1.71 : 1.29), w, w * 1.06, 24, 0.82), { o: [x - recess, y, station] });
  });
  const shell = new Loft(rows, { smooth: true, paint: (j, z) => ({
    tint: !aft && z < -262 ? oxide : j < 2 || j > 18 ? iron : high ? upper : lower,
  }) });
  b.add(shell.part(), { metal: 0.29, gloss: 0.49 });
  const end = rows.at(-1).p;
  for (let j = 2; j < 13; j++) {
    plates(b, shell, j, { tint: high ? upper : lower, p: [aft ? 124 : -218, end - 15], gap: 0.4, h: [0.46, 1.1], len: [20, 43], jitter: 0.14, metal: 0.42 });
    if (!aft && !high) for (const [i, z] of [-303, -293, -284].entries()) {
      const p = z;
      b.add(hexa(shell.slab(j, 0, 1, p, p + (i ? 3.5 : 6), 1.2), 0.08), { tint: ochre });
    }
    for (const z of (aft ? [162, 249, 345] : [-186, -110, -75])) {
      b.add(hexa(shell.slab(j, 0, 1, z, z + 3.5, 1.5), 0.1), { tint: iron, metal: 0.73 });
    }
  }
}

/** Recessed lateral drone docks in the break amidships. */
function docks(b) {
  b.add(box(26, 79, 134, 3.1, { tx: 0.83, tz: 0.89 }), { tint: gun, windows: 0.81, at: [100, 31, 34] });
  b.add(box(3, 41, 98, 0.8), { tint: soot, at: [113, 31, 34] });
  for (const d of [-1, 1]) {
    b.add(box(30, 11, 128, 2), { tint: ash, at: [113, 31 + 26 * d, 34] });
    glow(b, box(1.7, 1.4, 92), [0.5, 0.73, 1], 4.3, { at: [122, 31 + 20 * d, 34] });
    b.with(pose(112, 31 + 34 * d, 34, 0, 0, UP), () => greebles(b, 9, 108, { cell: 5, h: 9 }));
  }
  for (const z of [-14, 10, 34, 58, 82]) {
    b.add(box(10, 42, 2.6, 0.55), { tint: plate, at: [119, 31, z] });
    for (const y of [19, 25, 31, 37, 43]) glow(b, box(1, 1.7, 0.8), lamp, 3, { at: [124, y, z] });
  }
  for (let i = 0; i < 4; i++) for (const y of [19, 31, 43]) {
    b.add(box(10, 2, 17, 0.3), { tint: iron, at: [118, y, -2 + 24 * i] });
    const x = 119, z = -2 + 24 * i;
    b.add(box(2.2, 0.65, 10, 0.14), { tint: steel, at: [x, y + 3.3, z] });
    b.add(cylinder(1, 2.6, 12), { tint: ash, at: [x, y + 3.84, z], rot: [0, UP, 0] });
    for (const side of [-1, 1]) b.add(box(6, 4.7, 0.97, 0.33, { tz: 0.76 }), { tint: plate, at: [x, y + 3.3, z + side * 5] });
    glow(b, box(0.29, 0.42, 1.33), FOE.ember, 4, { at: [x + 1.37, y + 3.9, z] });
  }
}

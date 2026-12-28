import { pose } from '../core/builder.js';
import { beacon, glow, greebles, greebleStrip, mast, nozzle, plates, turret, vent } from '../core/fittings.js';
import { at, Loft, oct } from '../core/loft.js';
import { FOE } from '../core/palette.js';
import { box, cylinder, hexa, lathe, prism, tube } from '../core/parts.js';

const { ash, gun, iron, oxide, plate, silver, soot, steel, exhaust } = FOE;
const blue = [0.043, 0.118, 0.239], lamp = [0.83, 0.92, 1];
const UP = -Math.PI / 2;
const armour = [0.367, 0.37, 0.386];

// Rolled armour spans the bow athwartships. Each blue band follows the full
// curve from the crown of the foredeck down to the underside of the ship.
function bow(b) {
  b.with(pose(0, 0, -223, 0, -UP), () => {
    b.add(cylinder(24, 91, 48, 3), { tint: iron });
    b.add(cylinder(31.6, 19, 48, 1), { tint: plate });
  });
  b.mirror(() => {
    b.with(pose(0, 0, -223, 0, -UP), () => {
      for (const [x, end, r, r2, tint] of [[1, 3, 32, 32, iron], [5, 8, 32, 32, steel], [10, 18, 31.6, 31.2, ash],
        [18.5, 30, 31, 30, armour], [30.4, 40.4, 30, 28.3, blue], [40.8, 46.5, 28.2, 26, armour]]) {
        b.add(cylinder(r, end - x, 48, 0.42, r2), { tint, at: [0, 0, (x + end) / 2], metal: 0.3 });
      }
      b.add(lathe([[25.4, 46], [25.2, 47.5], [12, 54], [0.01, 54]], 48), { tint: plate, metal: 0.55 });
      const seam = [[30.9, 21], [31, 21.5], [30.1, 30], [28.4, 40.6], [26.1, 46], [25.4, 46.4]];
      for (let k = 0; k < 12; k++) b.add(lathe(seam, 1, { from: k * Math.PI / 6, arc: 0.015 }), { tint: gun });
    });
    // Side fairings carry the deck past the rounded end of the bow.
    b.add(prism([[-241, 4], [-228, 16], [-204, 15], [-179, 6], [-191, -10], [-229, -12]], 7.8, 1.2),
      { tint: plate, metal: 0.45, at: [48, 0, 0], rot: [0, UP, 0] });
    b.with(pose(0, 20.7, -245, -0.76), () => {
      b.add(prism([[10, -7], [32, 6], [11, 7]], 3.2, 0.5), { rot: [-UP, 0, 0], tint: soot });
      for (let i = 0; i < 4; i++) b.add(box(2, 1.4, 9 - i * 1.7, 0.3), { tint: gun, at: [14 + i * 3, 1.7, 0.5 + i] });
    });
  });
  b.add(box(17, 5, 27, 1.5, { fx: 0.78 }), { tint: ash, at: [0, 29.6, -232], rot: [-0.42, 0, 0] });
  b.add(box(13, 2, 7, 0.45), { tint: oxide, at: [0, 27.3, -243.4], rot: [-0.56, 0, 0] });
}

function fuselage(b) {
  // A narrow flat spine, long pitched shoulders and a recessed equipment
  // belt. The break in the shoulder just ahead of midships pinches the waist.
  const sections = [
    [-233, 55, 27, 22], [-210, 59, 32, 25], [-161, 64, 35, 29], [-104, 65, 36, 31],
    [-53, 63, 36, 31], [6, 44, 28, 22], [75, 44, 24, 21], [101, 51, 24, 26],
    [152, 52, 33, 32], [192, 41, 29, 28], [207, 28, 22, 20],
  ];
  const hull = new Loft(sections.map(([z, w, top, bottom]) =>
    at(z, oct(w, top, bottom, { deck: 10 / w, floor: 0.35, side: 7 / top, keel: 7 / bottom }))),
  { chamfer: 0.6, paint: (j) => j === 0 || j === 4 ? { tint: gun, windows: 0.75 } : { tint: iron } });
  b.add(hull.part());
  b.mirror(() => {
    greebleStrip(b, hull, 0, { p: [-210, 131], follow: true, cell: 3.1, h: 2.5 });
    plates(b, hull, 1, { p: [-233, 152], s: [0.105, 1], len: [17, 35], rows: [0, 0.59, 1],
      h: [1.5, 2.1], tint: armour, gap: 0.48, skip: 0, jitter: 0.15, metal: 0.32, worn: true });
    plates(b, hull, 5, { p: [-233, 192], s: [0, 0.98], len: [15, 31], rows: 2,
      h: [1.3, 2.1], tint: plate, gap: 0.48, skip: 0.04 });
    for (let i = 1; i < sections.length; i++) {
      const start = sections[i - 1][0] + 0.24, end = sections[i][0] - 0.24;
      b.add(hexa(hull.slab(1, -0.04, 0.11, start, end, 2.3), 0.32), { tint: blue });
      b.add(hexa(hull.slab(5, 0.9, 1.05, start, end, 2), 0.23), { tint: steel });
    }
    for (const z of [-178, -130, -85, 35]) {
      b.with(hull.frame(1, 0.36, z, 1.6), () => vent(b, 7.2, 12, { n: 6, h: 1.5, tint: steel }));
    }
    b.with(hull.frame(1, 0.76, -143, 1.9), () => vent(b, 20, 25, { n: 12, h: 1.4, tint: plate }));
    shoulderJoint(b, hull);
    b.add(cylinder(6.4, 10, 24, 1), { tint: ash, at: [46, 0, 55], rot: [0, -UP, 0] });
    b.add(cylinder(4.8, 3, 24, 0.5), { tint: gun, at: [50, 0, 55], rot: [0, -UP, 0] });
    for (const z of [-174, -112, -68, 24, 99]) b.with(hull.frame(0, 0.53, z, 0.4), () => {
      b.add(box(5, 3, 9, 0.45), { tint: iron });
      for (const dz of [-1.5, 1.5]) glow(b, box(1.1, 1.3, 1.2), lamp, 6, { at: [0, 1.5, dz] });
    });
  });
  plates(b, hull, 6, { p: [-233, 192], rows: 3, h: [0.7, 1.5], tint: steel, len: [13, 26], gap: 0.5 });
  for (const z of [-128, -81, 40, 119]) b.with(hull.frame(6, 0.5, z, 1), () => vent(b, 14, 23, { tint: iron, n: 11, h: 1.4 }));
  spine(b, hull);
}

// Follow the changing slope of the shoulder with a diagonal service grille.
function shoulderJoint(b, hull) {
  const band = (a, d, front, back, h, tint) => {
    const corners = Array.from({ length: 8 }, (_, k) => {
      const s = k & 1 ? a : d, z = -51 + s * 45 + (k & 4 ? back : front);
      const { pos, n } = hull.at(1, s, z);
      return pos.map((x, i) => x + n[i] * (k & 2 ? h : 0));
    });
    b.add(hexa(corners, 0.17), { tint, metal: 0.32 });
  };
  band(0.02, 0.98, 0, 10, 2.7, gun);
  for (let i = 0; i < 19; i++) band(0.025 + i * 0.05, 0.066 + i * 0.05, 0.4, 9.6, 3.2, steel);
  band(0.025, 0.975, -0.9, 0.45, 3.5, plate);
  band(0.025, 0.975, 9.55, 10.9, 3.5, plate);
  b.with(hull.frame(1, 0.68, 9, 2), () => {
    b.add(prism([[-10, -4], [9, 8], [-10, 8]], 1.4, 0.24), { tint: blue, rot: [-UP, 0, 0] });
  });
}

function spine(b, hull) {
  for (const p of [[-217, -107], [-48, 65]]) {
    const bends = hull.secs.map(({ p }) => p).filter((z) => z > p[0] && z < p[1]);
    greebleStrip(b, hull, 2, { p, s: [0.19, 0.81], follow: true, cell: 2.5, h: 2.7 });
    b.mirror(() => {
      plates(b, hull, 2, { p, s: [0, 0.19], len: [8, 22], gap: 0.3, h: [1, 1.7], tint: steel });
      const pipe = [p[0], ...bends, p[1]].map((z) => hull.at(2, 0.28, z).pos);
      b.add(tube(pipe, 1.5), { tint: ash, metal: 0.7 });
    });
  }
  b.add(box(29, 8, 59, 2.2, { tx: 0.87, tz: 0.95 }), { at: [0, 33, -77], tint: gun });
  b.mirror(() => {
    for (let j = 0; j < 6; j++) {
      const z = -91 + j * 5;
      b.add(tube([[1, 36, z], [5, 40, z], [9, 41, z], [13, 39, z], [16, 32, z]], 1.25, 10), { tint: steel, metal: 0.58 });
    }
    for (const z of [-98, -59]) b.with(pose(8.6, 36, z, UP), () => {
      b.add(cylinder(5.1, 6, 20, 0.62, 4.3), { at: [0, 0, 2.5], tint: iron });
      b.add(lathe([[4.2, 5], [4.3, 6.4], [3.7, 7], [2.5, 7], [2.3, 5.3]], 20), { tint: silver, metal: 0.68 });
    });
  });
}

// Across each wing the leading edge sweeps back, but the trailing edge
// stays almost straight. Keep a thick, dark gallery between the two skins.
function wing(b) {
  const sections = [[32, 123, 203, 21, 0], [58, 127, 210, 23, 0], [94, 146, 212, 18, 4],
    [143, 180, 212, 12, 9], [178, 201, 210, 9, 12]];
  const foil = new Loft(sections.map(([x, front, back, h, y]) => ({
    p: x, o: [x, y, 0], ax: [0, 0, 1], ay: [0, 1, 0],
    poly: [[front, -h * 0.42], [front, h * 0.46], [front + 2, h - 3], [front + 4, h],
      [back - 3, h], [back, h - 4], [back, -h + 4], [back - 3, -h], [front + 3, -h]],
  })), { chamfer: 0.5, paint: (j) => {
    if (j === 0 || j === 5) return { tint: gun, windows: 0.75 };
    return { tint: j === 3 || j === 6 ? plate : iron };
  } });
  b.add(foil.part());
  greebleStrip(b, foil, 0, { p: [58, 175], h: 1.6, cell: 3.7, follow: true });
  greebleStrip(b, foil, 5, { p: [50, 176], h: 1.9, cell: 4.4, follow: true });
  for (const j of [3, 7]) {
    plates(b, foil, j, { p: [41, 170], rows: [0, 0.18, 0.64, 1], len: [14, 29],
      gap: 0.55, h: [0.7, 1.1], tint: j === 3 ? armour : plate, skip: 0.04, metal: 0.27, worn: true });
    for (const [x, end, a, d] of [[60, 90, 0.6, 0.85], [92, 97, 0.65, 0.85], [129, 142, 0.02, 0.75], [146, 169, 0.02, 0.25]]) {
      b.add(hexa(foil.slab(j, a, d, x, end, 1.42, { draft: 0.12 })), { tint: blue });
    }
  }
  b.add(hexa(foil.slab(3, 0.04, 0.31, 76, 113, 1.68), 0.33), { tint: steel });
  for (const x of [94, 134]) b.with(foil.frame(0, 0.54, x), () => {
    b.add(box(5, 3.5, 12, 0.9), { tint: gun });
    for (const z of [-2, 2]) glow(b, box(1.6, 1.8, 1.5), lamp, 10, { at: [0, 2, z] });
  });
  b.with(foil.frame(3, 0.4, 97, 0.7), () => vent(b, 8, 20, { tint: plate, h: 0.95, n: 10 }));
  // The circular gun platform overhangs the leading edge of the wing root.
  b.with(pose(66, 22, 139), () => {
    b.add(cylinder(14, 25, 36, 2, 16), { rot: [UP, 0, 0], at: [0, -10, 0], tint: gun });
    b.add(lathe([[16, 1], [16.2, 5], [15, 6], [13, 6], [12, 2]], 36), { rot: [UP, 0, 0], tint: steel });
    b.with(pose(0, 2, 0, 0, -0.21), () => {
      const size = 12, pitch = 0.24, long = 1.28, side = b.mirrored ? 'L' : 'R';
      turret(b, size, { tint: ash, dark: gun, pitch, long });
      b.with(pose(0, 0.38 * size, -0.36 * size, pitch), () => {
        b.socket('gun' + side, size * 0.2, 0, -size * long);
        b.socket('gunInner' + side, -size * 0.2, 0, -size * long);
      });
    });
  });
  b.with(foil.frame(3, 0.5, 175), () => beacon(b, 0, 0, 0, lamp, 0.68, { strobe: 0.3 }));
}

function bridge(b) {
  // An angular arch over the engine. Its front face opens onto two
  // triangular ramps either side of the central spine.
  const arch = new Loft([[64, 36, 23], [80, 50, 29], [132, 56, 35],
    [139, 55, 53], [166, 54, 54], [187, 39, 37], [197, 29, 28]].map(([z, w, h]) =>
    at(z, oct(w, h, 12, { deck: 9 / w, side: 9 / h }), { hard: true })),
  { chamfer: 0.58, paint: (j, z) => ({ tint: z < 80 ? blue : z > 132 && z < 139 ? gun : plate }) });
  b.add(arch.part());
  b.mirror(() => {
    b.add(hexa(arch.slab(1, 0.03, 0.99, 80, 131, 1.6), 0.3), { tint: plate });
    b.add(hexa(arch.slab(1, 0.12, 0.86, 83, 128, 2.35), 0.32), { tint: ash, metal: 0.4 });
    b.add(hexa(arch.slab(1, 0.17, 0.8, 84, 99, 3), 0.28), { tint: steel, metal: 0.55 });
    for (const [z, end, tint] of [[139, 145, silver], [145.5, 151, blue], [151.5, 165, silver]]) {
      b.add(hexa(arch.slab(1, 0.02, 1, z, end, 2.3), 0.28), { tint });
    }
    b.add(hexa(arch.slab(1, 0, 0.13, 80, 132, 3.4), 0.45), { tint: blue });
    b.add(hexa(arch.slab(1, 0.87, 1, 80, 132, 4.2), 0.45), { tint: ash });
  });
  const fin = [[54, 22], [74, 31], [136, 56], [141, 79], [181, 79], [186, 52], [198, 26], [139, 19]];
  b.add(prism(fin, 16, 1.8), { tint: plate, rot: [0, UP, 0], windows: 0.85 });
  b.add(box(17, 6, 46, 1.3, { tx: 0.84 }), { tint: ash, at: [0, 79, 160] });
  b.add(box(16.3, 4, 43, 0.4), { tint: gun, windows: 1, at: [0, 75, 160] });
  b.add(box(8, 2, 67, 0.45), { tint: iron, at: [0, 45.1, 105], rot: [-0.383, 0, 0] });
  for (const x of [-2, 2]) b.add(box(1.45, 2.4, 67, 0.32), { tint: steel, at: [x, 45.4, 105], rot: [-0.383, 0, 0] });
  b.with(pose(0, 81.9, 159), () => greebles(b, 11, 35, { cell: 2.6, h: 2.3 }));
  b.mirror(() => {
    b.add(prism([[137, 54], [142, 75], [176, 75], [188, 43], [173, 51]], 4, 0.7),
      { tint: plate, rot: [0, UP, 0], at: [8, 0, 0] });
    b.with(pose(10, 66, 168, 0, 0, UP), () => greebles(b, 13, 19, { cell: 2.8, h: 1.85 }));
    b.add(prism([[170, 45], [176, 76], [179, 76], [190, 36]], 7.3, 0.76), { tint: steel, rot: [0, UP, 0], at: [10, 0, 0] });
    b.with(pose(9, 70, 149, 0, -UP), () => {
      b.add(cylinder(6.5, 5, 28, 0.65), { tint: gun });
      b.add(lathe([[5.7, 2.4], [5.3, 4.4], [4.5, 4.7], [3.9, 4.5], [3.5, 2.3]], 28), { tint: steel, metal: 0.7 });
      glow(b, cylinder(3.4, 1.5, 24), [0.14, 0.38, 0.82], 1.9, { at: [0, 0, 2.2] });
    });
    b.with(pose(5, 81, 176), () => mast(b, 14, { r: 0.31, arms: 1, tip: lamp }));
  });
  for (let k = 0; k < 5; k++) glow(b, box(1.4, 0.74, 1.4), lamp, 4, { at: [k * 2.6 - 5.2, 75, 138.5] });
}

function drive(b) {
  b.add(cylinder(35, 58, 48, 4, 29), { tint: iron, at: [0, 0, 197] });
  for (const [z, r, length, tint] of [[189, 36, 9, steel], [196, 35, 3, plate], [205, 34, 13, silver],
    [215, 33, 4, blue], [221, 32, 5, ash]]) {
    b.add(cylinder(r, length, 48, 0.8), { tint, at: [0, 0, z], metal: 0.45 });
  }
  for (let i = 0; i < 16; i++) b.with(pose(0, 0, 0, 0, 0, i * Math.PI / 8), () => {
    b.add(box(2, 2.5, 29, 0.32), { tint: plate, at: [0, 33.8, 206], rot: [0.12, 0, 0] });
  });
  b.with(pose(0, 0, 225), () => {
    const radius = 25, depth = 1.15;
    nozzle(b, radius, { depth, tint: steel, color: exhaust, petals: 24, plume: 4.6 });
    b.socket('engine', 0, 0, radius * depth);
  });
}

export function bardiche(b) {
  bow(b);
  fuselage(b);
  b.mirror(() => wing(b));
  bridge(b);
  drive(b);
}

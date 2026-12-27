import { EMBERS, FOE, shade } from '../core/palette.js';
import { Loft, at, oct } from '../core/loft.js';
import { box, card, hexa, lathe } from '../core/parts.js';
import { pose } from '../core/builder.js';
import { beacon, glow, greebles, greebleStrip, mast, nozzle, plates, turret } from '../core/fittings.js';
import { tier, windowBand, wing } from '../core/shapes.js';

const { iron, plate, oxide, soot, steel, gun, ember, exhaust, lamp, bronze } = FOE;

/** Enemy escort cruiser: a spinal rail gun over a vast bearded axe-blade keel, with ranks of radiator fins. */
export function bardiche(b) {
  b.tint = iron;
  const f = (w, t, k) => oct(w, t, k, { side: 0.3, keel: 0.34, deck: 0.42, floor: 0.5 });
  const spine = new Loft([at(-222, f(9, 17, 13)), at(-196, f(14, 23, 19)), at(-120, f(21, 28, 24)), at(-10, f(27, 34, 28)), at(110, f(30, 38, 31)), at(196, f(28, 34, 29)), at(228, f(22, 27, 24))], {
    chamfer: 0.8, seed: 7, cuts: [-150, -60, 40, 150], paint: (j, z) => (j === 0 || j === 4 ? { tint: soot, windows: 0.8 } : j === 1 || j === 3 ? { tint: iron, windows: z > -60 ? 0.55 : 0 } : j === 2 ? { tint: gun } : { tint: soot }),
  });
  b.add(spine.part());
  greebleStrip(b, spine, 2, { p: [-190, 220], s: [0.1, 0.9], h: 5, cell: 7.5, tints: EMBERS, soot: 0.2 });
  for (const j of [0, 4]) {
    plates(b, spine, j, { p: [-192, 214], rows: [0, 0.3], s: [0.02, 0.98], len: [16, 38], gap: 1.6, h: [2.2, 4.2], draft: 1.1, tints: [plate, iron, shade(plate, 0.85)], skip: 0.05, bevel: 0.5, worn: true });
    plates(b, spine, j, { p: [-192, 214], rows: [0.62, 1], s: [0.02, 0.98], len: [18, 42], gap: 1.6, h: [2.4, 4.8], draft: 1.1, tints: [plate, plate, oxide], skip: 0.05, bevel: 0.5, worn: true });
    greebleStrip(b, spine, j, { p: [-180, 205], s: [0.32, 0.6], h: 2.6, cell: 5, tints: EMBERS, soot: 0.1 });
  }
  for (const j of [1, 3]) plates(b, spine, j, { p: [-190, 210], rows: 2, s: [0.04, 0.96], len: [12, 30], gap: 1.4, h: [1.2, 3], draft: 1, tints: [oxide, plate, iron, iron], skip: 0.16, bevel: 0.4, worn: true });
  for (const j of [5, 7]) plates(b, spine, j, { p: [-188, 212], rows: 1, s: [0.06, 0.94], len: [16, 34], gap: 1.6, h: [1.4, 3], draft: 1, tints: [iron, plate], skip: 0.1, bevel: 0.4, worn: true });

  // Spinal gun: two jaws around a row of glowing coils.
  const jaw = (y, s) => new Loft([at(-312, oct(4.4, 3.2, 3.2, { side: 0.5, deck: 0.6 }), { y: y + s * 1.6 }), at(-296, oct(7, 5.2, 5.2, { side: 0.5, deck: 0.6 }), { y: y + s * 0.6 }), at(-214, oct(9.4, 7.2, 7.2, { side: 0.5, deck: 0.6 }), { y }), at(-176, oct(11, 8, 8, { side: 0.5, deck: 0.6 }), { y: y * 0.95 })], { chamfer: 0.5, seed: 31 + s, cuts: [-280, -274], paint: (j, z) => (z > -280 && z < -274 ? { tint: bronze, metal: 0.8 } : { tint: j % 2 ? oxide : iron }) });
  for (const [y, s] of [[13.5, 1], [-9.5, -1]]) {
    const J = jaw(y, s); b.add(J.part(), { wear: 1 }); for (const j of [0, 4]) plates(b, J, j, { p: [-294, -182], rows: 1, len: [9, 20], gap: 1, h: [0.7, 1.6], draft: 1, tints: [plate, iron], skip: 0.05, worn: true });
    plates(b, J, s > 0 ? 2 : 6, { p: [-292, -182], rows: 1, len: [10, 22], gap: 1, h: [0.8, 2], draft: 1, tints: [oxide, plate], skip: 0.1, worn: true });
  }
  for (let k = 0; k < 11; k++) {
    const z = -300 + k * 10.5, w = 5.6 + k * 0.32;
    b.add(box(w * 1.5, 9.4, 2.4, 0.4), { mat: 'mech', tint: gun, metal: 0.9, at: [0, 2, z] }); b.mirror(() => glow(b, box(0.6, 6.4, 1.1, 0), ember, 5 + k * 0.3, { at: [w * 0.77, 2, z + 5.2] })); b.add(box(w * 1.36, 7.6, 7.4, 0.3), { mat: 'mech', tint: [0.05, 0.045, 0.045], metal: 0.6, at: [0, 2, z + 5.2] });
  }
  glow(b, box(4.4, 5.2, 0.6, 0), [1, 0.42, 0.14], 14, { at: [0, 2, -304.5] }); b.socket('spinalGun', 0, 2, -312);

  // The blade.
  const keel = wing([{ o: [0, -20, -96], chord: 246, t: 38 }, { o: [0, -58, -124], chord: 232, t: 27 }, { o: [0, -102, -150], chord: 196, t: 18 }, { o: [0, -138, -146], chord: 138, t: 11 }, { o: [0, -160, -112], chord: 62, t: 5 }, { o: [0, -168, -76], chord: 8, t: 1 }], {
    up: [1, 0, 0], chamfer: 0.5, seed: 41, edge: 0.05, fore: 0.16, aft: 0.7, cuts: [12, 26], paint: (j, p) => (j === 4 ? { tint: steel, metal: 1, gloss: 0.7 } : j === 3 || j === 5 ? { tint: shade(steel, 0.5), metal: 0.9 } : p > 12 && p < 26 ? { tint: soot, windows: 1 } : { tint: iron, windows: 0.25 }),
  });
  b.add(keel.part(), { wear: 1 });
  for (const j of [2, 6]) {
    plates(b, keel, j, { p: [27, 128], rows: 6, s: [0.02, 0.98], len: [11, 24], gap: 1.6, h: [1.1, 3.2], draft: 1.1, tints: [plate, iron, shade(plate, 0.8), oxide], skip: 0.07, bevel: 0.4, worn: true });
    plates(b, keel, j, { p: [2, 11], rows: 9, len: [7, 9], gap: 1.6, h: [1.4, 2.6], draft: 1, tints: [oxide, plate], skip: 0.1, bevel: 0.4, worn: true });
  }
  for (const j of [1, 7]) plates(b, keel, j, { p: [14, 116], rows: 3, s: [0.03, 0.97], len: [10, 22], gap: 1.5, h: [0.8, 2], draft: 1, tints: [iron, plate], skip: 0.14, bevel: 0.3, worn: true });
  for (const j of [3, 5]) for (let k = 0; k < 40; k++) { const p0 = 10 + k * 3.3, e = j === 3 ? 0.10 : 0.90; glow(b, hexa(keel.slab(j, e - 0.03, e + 0.03, p0, p0 + 2.6, 0.5, { sink: 0.5 }), 0), ember, 4.6 * (1 - Math.abs(k - 20) / 46)); }

  // Radiator fins, tallest aft, glowing between the ranks.
  b.mirror(() => {
    for (let k = 0; k < 7; k++) {
      const z = -92 + k * 41, h = 30 + k * 8.5, lean = [Math.sin(0.2), Math.cos(0.2)];
      const fin = wing([{ o: [9.5, 30 + k * 0.8, z], chord: 37, t: 3.4 }, { o: [9.5 + lean[0] * h * 0.62, 30 + lean[1] * h * 0.62, z + 13 + k], chord: 27, t: 2.4 }, { o: [9.5 + lean[0] * h, 30 + lean[1] * h, z + 27 + k * 2], chord: 11, t: 1.1 }], { up: [lean[1], -lean[0], 0], chamfer: 0.14, seed: 51 + k, paint: (j) => (j === 4 ? { tint: steel, metal: 1 } : j >= 5 ? { tint: soot } : { tint: k % 3 === 1 ? oxide : iron }) });
      b.add(fin.part(), { wear: 1 }); const len = fin.secs[2].p; plates(b, fin, 2, { p: [4, len * 0.86], rows: 2, len: [7, 13], gap: 0.8, h: [0.35, 0.8], draft: 1, tints: [iron, plate, oxide], skip: 0.1, worn: true });
      for (let q = 0; q < 9; q++) { const e = 0.08 + q * 0.105; glow(b, hexa(fin.slab(6, e - 0.02, e + 0.02, 5, len * (0.9 - Math.abs(q - 4) * 0.02), 0.25, { sink: 0.2, draft: 0 }), 0), ember, 2.6 + k * 0.25); }
    }
    // Flank batteries.
    for (let k = 0; k < 6; k++) b.with(spine.frame(1, 0.42, -150 + k * 56, 2.2), () => turret(b, 8.5, { tint: plate, accent: oxide, dark: [0.07, 0.065, 0.066], pitch: 0.06, yaw: -0.5 + k * 0.12 }));
    for (let k = 0; k < 9; k++) b.with(spine.frame(7, 0.4, -170 + k * 44, 2), () => turret(b, 4.2, { tint: iron, dark: [0.07, 0.065, 0.066], yaw: 0.4 }));
    // Launch bay: a lit slot framed in bronze.
    b.with(spine.frame(0, 0.46, 78, 1.6), () => {
      b.add(box(13, 4, 62, 0.6), { tint: soot }); b.add(box(8.6, 4.3, 57, 0.2), { mat: 'mech', tint: [0.05, 0.045, 0.045], metal: 0.5 }); for (const e of [-1, 1]) { b.add(box(1.6, 5.6, 64, 0.4, { wear: true }), { tint: bronze, metal: 0.75, at: [e * 6.2, 0.6, 0] }); b.add(box(13, 5.6, 2.2, 0.4), { tint: bronze, metal: 0.75, at: [0, 0.6, e * 31] }); }
      for (let k = 0; k < 13; k++) glow(b, card(6.6, 2.2), lamp, 2.4, { at: [0, 2.2, -26 + k * 4.35] });
    });
    beacon(b, 22, 0, -196, [1, 0.12, 0.04], 1.1, { power: 18, rot: [0, 0, -Math.PI / 2], strobe: 0.3 });
    b.with(pose(18.5, 1, 224), () => nozzle(b, 8.2, { petals: 20, color: exhaust, power: 9, plume: 7, lining: [0.13, 0.075, 0.05], tint: [0.2, 0.19, 0.185] }));
  });
  // Conning tower tucked between the fins.
  tier(b, { x: 0, y: 34, z: 176, w: 17, h: 16, l: 50, tint: iron, windows: 0.7 }); tier(b, { x: 0, y: 49, z: 172, w: 12, h: 13, l: 34, tint: plate, windows: 0.8 }); tier(b, { x: 0, y: 61, z: 164, w: 15, h: 6.5, l: 18, tint: iron, windows: 0 });
  windowBand(b, [-6.6, 63.4, 154.7], [6.6, 63.4, 154.7], [0, 1, 0.12], [0, 0.1, -1], 11, { tint: [1, 0.55, 0.22], power: 4, h: 1.9 }); for (const s of [-1, 1]) windowBand(b, [s * 7.35, 63.4, 156.5], [s * 7.35, 63.4, 170], [0, 1, 0], [s, 0.08, 0], 9, { tint: [1, 0.55, 0.22], power: 3.4, h: 1.9 });
  b.with(pose(0, 67.4, 168), () => { greebles(b, 10, 12, { h: 3, cell: 3, tints: EMBERS }); mast(b, 38, { r: 0.4, arms: 5, tip: [1, 0.12, 0.05], spread: 0.16 }); });
  for (const y of [17, -13]) b.with(pose(0, y, 226), () => nozzle(b, 12.6, { petals: 26, color: exhaust, power: 11, plume: 7, lining: [0.13, 0.075, 0.05], tint: [0.2, 0.19, 0.185] }));
  b.add(box(30, 58, 8, 1.2, { tx: 0.8 }), { mat: 'mech', tint: gun, metal: 0.8, at: [0, 1, 225] }); b.socket('engine', 0, 2, 236);
  b.add(lathe([[3, 0], [3.4, 1], [3.4, 4], [3, 5]], 20), { mat: 'mech', tint: bronze, metal: 1, at: [0, -170, -72] });
}

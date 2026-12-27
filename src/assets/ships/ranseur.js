import { EMBERS, FOE, shade } from '../core/palette.js';
import { Loft, at, oct } from '../core/loft.js';
import { box, card, cylinder, hexa } from '../core/parts.js';
import { pose } from '../core/builder.js';
import { beacon, glow, greebles, greebleStrip, mast, nozzle, plates, turret } from '../core/fittings.js';
import { blade, tier, wheelhouse } from '../core/shapes.js';

const { iron, plate, oxide, soot, steel, gun, ember, exhaust, bronze } = FOE;
const DARK = [0.07, 0.065, 0.066], LINING = [0.13, 0.075, 0.05], BELL = [0.2, 0.19, 0.185];

/** Enemy missile frigate: an upright trident. Launch cells cover both faces of the two curved tines. */
export function ranseur(b) {
  b.tint = iron;
  const f = (w, t, k) => oct(w, t, k, { side: 0.32, keel: 0.34, deck: 0.42, floor: 0.44 });
  const spine = new Loft([at(-84, f(4.2, 6.5, 6)), at(-66, f(6.2, 9, 8.4)), at(-30, f(9, 11.6, 10.8)), at(20, f(11.2, 13.4, 12.6)), at(62, f(11.4, 13.6, 12.8)), at(94, f(9.2, 11, 10.4))], {
    chamfer: 0.34, seed: 7, cuts: [-50, -10, 42, 78], paint: (j, z) => (j === 0 || j === 4 ? { tint: soot, windows: 0.8 } : j === 1 || j === 3 ? { tint: iron, windows: z > -10 ? 0.5 : 0 } : j === 2 ? { tint: gun } : { tint: soot }),
  });
  b.add(spine.part());
  greebleStrip(b, spine, 2, { p: [-78, 90], s: [0.1, 0.9], h: 2, cell: 3.1, tints: EMBERS, soot: 0.2, follow: true });
  for (const j of [0, 4]) {
    plates(b, spine, j, { p: [-80, 90], rows: [0, 0.32], s: [0.02, 0.98], len: [7, 16], gap: 0.7, h: [0.9, 1.7], draft: 1.1, tints: [plate, iron, shade(plate, 0.85)], skip: 0.05, bevel: 0.2, worn: true }); plates(b, spine, j, { p: [-80, 90], rows: [0.64, 1], s: [0.02, 0.98], len: [8, 18], gap: 0.7, h: [1, 2], draft: 1.1, tints: [plate, plate, oxide], skip: 0.05, bevel: 0.2, worn: true });
    greebleStrip(b, spine, j, { p: [-74, 86], s: [0.34, 0.62], h: 1.1, cell: 2.1, tints: EMBERS, soot: 0.1, follow: true });
  }
  for (const j of [1, 3, 5, 7]) plates(b, spine, j, { p: [-78, 88], rows: j < 4 ? 2 : 1, s: [0.04, 0.96], len: [5, 13], gap: 0.6, h: [0.5, 1.3], draft: 1, tints: [oxide, plate, iron, iron], skip: 0.14, bevel: 0.16, worn: true });

  // Middle point: a long steel lance with a heat channel down each cheek.
  const lance = blade([{ y: 0.4, z: -66, c: 17, t: 8 }, { y: 0.4, z: -96, c: 14.5, t: 6 }, { y: 0.4, z: -124, c: 10, t: 4 }, { y: 0.4, z: -146, c: 5.2, t: 2.2 }, { y: 0.4, z: -163, c: 0.3, t: 0.2 }], { keen: 1, seed: 11, bias: 0.12, paint: (j) => (j === 0 || j === 4 ? { tint: steel, metal: 1, gloss: 0.7 } : j === 1 || j === 7 ? { tint: shade(steel, 0.5), metal: 0.9 } : { tint: iron }) });
  b.add(lance.part(), { wear: 1 });
  for (const j of [2, 3, 5, 6]) plates(b, lance, j, { p: [4, 76], rows: 1, s: [0.1, 0.9], len: [6, 12], gap: 0.6, h: [0.3, 0.8], draft: 1, tints: [plate, iron, oxide], skip: 0.06, bevel: 0.12, worn: true });
  for (const j of [2, 6]) for (let k = 0; k < 22; k++) { const e = j === 2 ? 0.05 : 0.95, p0 = 6 + k * 3.5; glow(b, hexa(lance.slab(j, e - 0.035, e + 0.035, p0, p0 + 2.9, 0.16, { sink: 0.2 }), 0), ember, 5.4 * (1 - k / 44)); }
  b.socket('lance', 0, 0.4, -163);

  // Curved tines, the upper one longer, rooted in armoured collars.
  const tines = [
    [1, blade([{ y: 4, z: 34, c: 62, t: 15 }, { y: 27, z: 33, c: 54, t: 12.5 }, { y: 50, z: 22, c: 45, t: 10.5 }, { y: 68, z: -2, c: 36, t: 8.6 }, { y: 77, z: -34, c: 28, t: 6.8 }, { y: 79, z: -68, c: 20, t: 5 }, { y: 76, z: -98, c: 11, t: 2.8 }, { y: 72, z: -122, c: 0.4, t: 0.2 }], { keen: -1, seed: 21, paint: null })],
    [-1, blade([{ y: -4, z: 40, c: 58, t: 14 }, { y: -25, z: 39, c: 50, t: 11.8 }, { y: -45, z: 29, c: 42, t: 10 }, { y: -61, z: 8, c: 33, t: 8 }, { y: -69, z: -20, c: 25, t: 6.2 }, { y: -70, z: -50, c: 17, t: 4.4 }, { y: -67, z: -75, c: 9, t: 2.4 }, { y: -63.5, z: -96, c: 0.4, t: 0.2 }], { keen: 1, seed: 23, paint: null })],
  ];
  for (const [up, skin] of tines) {
    skin.paint = (j) => (j === 0 ? { tint: steel, metal: 1, gloss: 0.7 } : j === 1 || j === 7 ? { tint: shade(steel, 0.5), metal: 0.9 } : j === 4 ? { tint: oxide } : { tint: iron, windows: 0.25 }); b.add(skin.part(), { wear: 1 }); const L = skin.secs[skin.S - 1].p;
    for (const j of [2, 6]) {
      const inner = j === 2, e = inner ? 0.07 : 0.93;
      // Two files of missile cells, each a hatch over a dark tube with a burning rim.
      for (let k = 0; k < 13; k++) for (const s of [0.36, 0.72]) { const p = 28 + k * (L * 0.62 - 28) / 12, w = skin.at(j, 0.5, p).width * 0.26; if (w < 2.4) continue; const c = Math.min(6.2, w); b.with(skin.frame(j, inner ? s : 1 - s, p, 0), () => { b.add(box(c * 1.18, 1.1, c * 1.18, 0.16, { wear: true }), { tint: (k + (s > 0.5)) % 5 === 2 ? bronze : plate, metal: (k + (s > 0.5)) % 5 === 2 ? 0.7 : 0, at: [0, 0.35, 0] }); b.add(box(c * 0.86, 1.2, c * 0.86, 0.08), { mat: 'mech', tint: DARK, metal: 0.5, at: [0, 0.4, 0] }); b.add(box(c * 0.62, 1.35, c * 0.62, 0.2), { tint: oxide, at: [0, 0.5, 0] }); for (const q of [-1, 1]) glow(b, card(c * 0.7, c * 0.055), ember, 5, { at: [0, 1.02, q * c * 0.375] }); }); }
      plates(b, skin, j, { p: [6, 24], rows: 4, s: [0.04, 0.96], len: [5, 9], gap: 0.7, h: [0.5, 1.4], draft: 1.1, tints: [plate, iron, shade(plate, 0.8), oxide], skip: 0.06, bevel: 0.16, worn: true }); plates(b, skin, j, { p: [L * 0.65, L * 0.9], rows: 1, s: [0.1, 0.9], len: [5, 10], gap: 0.6, h: [0.3, 0.8], draft: 1, tints: [plate, iron], skip: 0.06, bevel: 0.12, worn: true });
      for (let k = 0; k < 40; k++) { const p0 = 20 + ((L * 0.86 - 20) * k) / 40; glow(b, hexa(skin.slab(j, e - 0.014, e + 0.014, p0, p0 + (L * 0.86 - 20) / 47, 0.2, { sink: 0.2 }), 0), ember, 4.8 * (1 - k / 70)); }
    }
    for (const j of [3, 5]) plates(b, skin, j, { p: [8, L * 0.86], rows: 1, s: [0.06, 0.92], len: [6, 13], gap: 0.6, h: [0.4, 1.1], draft: 1, tints: [oxide, plate, iron], skip: 0.1, bevel: 0.14, worn: true });
    b.with(pose(0, up * 13, up > 0 ? 34 : 40), () => { b.add(box(21, 8, 66, 1.2, { tx: up > 0 ? 0.8 : 1 / 0.8, tz: up > 0 ? 0.92 : 1 / 0.92, wear: true }), { tint: iron, windows: 0.6 }); b.add(box(22.5, 1.6, 67.5, 0.4), { tint: bronze, metal: 0.75, at: [0, up * -3.45, 0] }); });
    b.with(pose(0, up > 0 ? 72 : -63.5, up > 0 ? -122 : -96), () => b.socket(up > 0 ? 'tineTop' : 'tineLow', 0, 0, 0));
  }

  b.mirror(() => {
    for (const [z, s] of [[-52, 3.4], [-26, 4], [4, 4], [66, 4], [84, 3.4]]) b.with(spine.frame(1, 0.42, z, 0.9), () => turret(b, s, { tint: plate, accent: oxide, dark: DARK, pitch: 0.06, yaw: z > 50 ? -2.4 : -0.45 })); for (const z of [-40, -8, 74]) b.with(spine.frame(7, 0.42, z, 0.8), () => turret(b, 2.6, { tint: iron, dark: DARK, yaw: 0.4 }));
    beacon(b, 11.6, 0, 12, [1, 0.12, 0.04], 0.5, { power: 18, rot: [0, 0, -Math.PI / 2], strobe: 0.3 }); b.with(pose(6.4, 0, 93), () => nozzle(b, 2.7, { petals: 16, color: exhaust, power: 9, plume: 7, lining: LINING, tint: BELL }));
  });
  // Bridge at the stern, and engines stacked down the keel line.
  tier(b, { x: 0, y: 12.6, z: 80, w: 9.5, h: 6.4, l: 20, tint: iron, windows: 0.7 }); tier(b, { x: 0, y: 18.7, z: 78.5, w: 7, h: 5, l: 13, tint: plate, windows: 0.8 }); 
  wheelhouse(b, { at: [0, 25, 76.5], w: 9.4, h: 2.8, l: 8.4, bevel: 0.3, tx: 0.92, tz: 0.84, tint: iron, from: 0.8, tall: 0.9, front: 9, side: 7, lamp: [1, 0.55, 0.22], power: 4 });
  b.with(pose(0, 26.4, 77), () => { greebles(b, 5.6, 5.6, { h: 1.3, cell: 1.4, tints: EMBERS }); mast(b, 17, { r: 0.18, arms: 5, tip: [1, 0.12, 0.05], spread: 0.18 }); });
  b.add(box(13, 21, 3.4, 0.5, { tx: 0.8 }), { mat: 'mech', tint: gun, metal: 0.8, at: [0, 0.4, 93] }); for (const y of [6.1, -5.6]) b.with(pose(0, y, 93.6), () => nozzle(b, 4.5, { petals: 22, color: exhaust, power: 11, plume: 7, lining: LINING, tint: BELL }));
  b.socket('engine', 0, 0, 98); b.add(cylinder(1.4, 12, 18, 0.2), { mat: 'mech', tint: bronze, metal: 1, at: [0, -14.8, 72] });
}

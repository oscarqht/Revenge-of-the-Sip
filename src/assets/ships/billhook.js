import { EMBERS, FOE, shade } from '../core/palette.js';
import { Loft, at, oct } from '../core/loft.js';
import { box, hexa, tube } from '../core/parts.js';
import { pose } from '../core/builder.js';
import { beacon, glow, greebles, greebleStrip, nozzle, plates, vent } from '../core/fittings.js';
import { barrel, blade, wing } from '../core/shapes.js';

const { iron, plate, oxide, soot, steel, gun, ember, exhaust, ash } = FOE;

/** Enemy fighter: a crewless reactor pod between a raked dorsal fin and a long hooked keel blade. */
export function billhook(b) {
  b.tint = iron;
  const tall = (w, t, k) => oct(w, t, k, { side: 0.36, keel: 0.36, deck: 0.34, floor: 0.34 });
  const core = new Loft([at(-3.1, tall(0.09, 0.28, 0.34)), at(-2.75, tall(0.24, 0.5, 0.56)), at(-1.7, tall(0.6, 0.86, 0.94)), at(-0.3, tall(0.92, 1.1, 1.22)), at(1.3, tall(0.98, 1.12, 1.24)), at(2.9, tall(0.8, 0.98, 1.06)), at(3.7, tall(0.56, 0.8, 0.86))], {
    chamfer: 0.04, seed: 3, cuts: [-2.1, 2.2], paint: (j, z) => (j === 0 || j === 4 ? { tint: z < -2.1 ? soot : iron } : j === 1 || j === 3 ? { tint: z > 2.2 ? gun : oxide } : { tint: soot }),
  });
  b.add(core.part(), { wear: 1 });
  greebleStrip(b, core, 2, { p: [-1.6, 3.5], s: [0.12, 0.88], h: 0.14, cell: 0.26, tints: EMBERS, soot: 0.3 });

  b.mirror((_, side) => {
    plates(b, core, 0, { p: [-1.62, 2.8], rows: [0, 0.46, 1], s: [0.02, 0.98], len: [0.7, 1.5], gap: 0.05, h: [0.04, 0.1], draft: 0.9, tints: [plate, iron, shade(plate, 0.8)], skip: 0.06, worn: true });
    for (const j of [1, 7]) plates(b, core, j, { p: [-1.6, 2.9], rows: 1, s: [0.08, 0.92], len: [0.6, 1.2], gap: 0.05, h: [0.03, 0.07], draft: 0.9, tints: [oxide, shade(oxide, 0.8)], skip: 0.12, worn: true });
    // Sensor slits, stepped back along the cheek.
    for (let k = 0; k < 4; k++) b.with(core.frame(0, 0.3 + k * 0.17, -2.32 + k * 0.05, 0.004), () => { b.add(box(0.1, 0.03, 0.52 - k * 0.07, 0.01), { tint: soot }); glow(b, box(0.035, 0.03, 0.44 - k * 0.07, 0), ember, 7, { at: [0, 0.008, 0] }); });
    b.with(core.frame(0, 0.5, 3.15, 0), () => vent(b, 0.6, 0.5, { tint: plate, n: 5, h: 0.05, heat: ember }));

    // Gun pod on a short swept pylon.
    b.add(wing([{ o: [0.82, -0.12, -0.35], chord: 1.7, t: 0.34 }, { o: [2.0, -0.42, 0.05], chord: 1.25, t: 0.22 }], { seed: 11, chamfer: 0.02, paint: (j) => (j === 4 ? { tint: steel, metal: 1 } : { tint: j < 4 ? oxide : iron }) }).part(), { wear: 1 });
    b.with(pose(2.18, -0.46, 0.35), () => {
      const pod = new Loft([at(-1.75, tall(0.12, 0.14, 0.16)), at(-1.3, tall(0.27, 0.32, 0.36)), at(0.9, tall(0.34, 0.4, 0.46)), at(1.9, tall(0.2, 0.24, 0.28))], { chamfer: 0.025, seed: 13, paint: (j) => ({ tint: j === 1 || j === 3 ? oxide : iron }) });
      b.add(pod.part(), { wear: 1 }); for (const j of [0, 4]) plates(b, pod, j, { p: [-1.2, 0.85], rows: 1, len: [0.5, 0.9], gap: 0.04, h: [0.02, 0.05], tints: [plate, iron], worn: true });
      b.with(pose(0.12, 0.05, -1.4), () => barrel(b, 2.0, 0.05, { tint: [0.17, 0.165, 0.165] })); b.with(pose(-0.1, -0.12, -1.4), () => barrel(b, 1.6, 0.05, { tint: [0.17, 0.165, 0.165] }));
      b.socket(side > 0 ? 'gunR' : 'gunL', 0.12, 0.05, -3.45); b.with(pose(0, -0.02, 1.85), () => nozzle(b, 0.17, { petals: 10, color: exhaust, power: 9, plume: 7, lining: [0.12, 0.07, 0.05], tint: [0.19, 0.18, 0.18] }));
      b.with(pose(0, 0.4, 0.2), () => greebles(b, 0.22, 1.2, { h: 0.1, cell: 0.16, tints: EMBERS }));
      beacon(b, 0.33, 0, 0.1, ember, 0.035, { power: 16, rot: [0, 0, -Math.PI / 2], strobe: 0.4 });
    });
  });

  // Keel blade: the hook that names the class.
  const hook = blade([{ y: -0.55, z: 1.35, c: 3.3, t: 0.62 }, { y: -1.9, z: 1.38, c: 2.75, t: 0.5 }, { y: -3.25, z: 0.72, c: 2.3, t: 0.42 }, { y: -4.35, z: -0.65, c: 1.95, t: 0.35 }, { y: -4.95, z: -2.5, c: 1.6, t: 0.28 }, { y: -4.98, z: -4.35, c: 1.12, t: 0.2 }, { y: -4.62, z: -5.9, c: 0.52, t: 0.11 }, { y: -4.3, z: -6.75, c: 0.05, t: 0.03 }], { keen: 1, seed: 17, paint: (j) => (j === 0 ? { tint: steel, metal: 1, gloss: 0.7 } : j === 1 || j === 7 ? { tint: shade(steel, 0.55), metal: 0.9 } : j === 4 ? { tint: oxide } : { tint: iron }) });
  b.add(hook.part(), { wear: 1 });
  const crest = blade([{ y: 0.55, z: 1.1, c: 2.7, t: 0.46 }, { y: 1.75, z: 1.75, c: 2.15, t: 0.36 }, { y: 3.05, z: 2.75, c: 1.62, t: 0.26 }, { y: 4.25, z: 4.05, c: 1.02, t: 0.16 }, { y: 5.15, z: 5.5, c: 0.06, t: 0.03 }], { keen: -1, seed: 19, paint: (j) => (j === 0 ? { tint: steel, metal: 1, gloss: 0.7 } : j === 1 || j === 7 ? { tint: shade(steel, 0.5), metal: 0.9 } : { tint: j === 4 ? iron : oxide }) });
  b.add(crest.part(), { wear: 1 });
  const L = hook.secs[hook.S - 1].p, C = crest.secs[crest.S - 1].p;
  for (const j of [2, 3, 5, 6]) {
    plates(b, hook, j, { p: [0.95, L * 0.8], rows: 1, s: j === 2 || j === 6 ? [0.18, 0.97] : [0.05, 0.94], len: [0.7, 1.3], gap: 0.07, h: [0.022, 0.055], draft: 1, tints: [plate, iron, oxide], skip: 0.05, worn: true });
    plates(b, crest, j, { p: [0.95, C * 0.78], rows: 1, s: j === 2 || j === 6 ? [0.2, 0.96] : [0.06, 0.92], len: [0.6, 1.1], gap: 0.06, h: [0.018, 0.04], draft: 1, tints: [oxide, plate, iron], skip: 0.05, worn: true });
  }
  // Heat channels burning behind the cutting edges.
  for (const [skin, len] of [[hook, L * 0.84], [crest, C * 0.78]]) for (const j of [2, 6]) {
    const edge = j === 2 ? 0.09 : 0.91, n = 26;
    for (let k = 0; k < n; k++) { const p0 = 1.0 + ((len - 1.0) * k) / n, p1 = 1.0 + ((len - 1.0) * (k + 0.86)) / n; glow(b, hexa(skin.slab(j, edge - 0.02, edge + 0.02, p0, p1, 0.012, { sink: 0.02 }), 0), ember, 5.5 * (1 - (k / n) * 0.55)); }
  }
  b.with(pose(0, -4.32, -6.7), () => b.socket('hook', 0, 0, 0));
  b.add(tube([[0, 1.0, 2.6], [0, 1.45, 2.95], [0, 1.6, 3.5], [0, 1.2, 3.9]], 0.07, 10), { mat: 'mech', tint: gun, metal: 1 });

  // Two engines stacked on the keel line.
  for (const y of [0.44, -0.52]) b.with(pose(0, y, 3.55), () => nozzle(b, 0.43, { petals: 14, color: exhaust, power: 11, plume: 7.5, lining: [0.13, 0.075, 0.05], tint: [0.2, 0.19, 0.185] }));
  b.socket('engine', 0, 0, 4.1); b.add(box(0.16, 0.2, 0.9, 0.03), { mat: 'mech', tint: gun, metal: 0.9, at: [0, -0.04, 3.7] });
  beacon(b, 0, 1.24, -0.9, ember, 0.05, { power: 20, strobe: 0.15 });
  b.with(pose(0, 0, 0), () => { for (const e of [-1, 1]) b.add(box(0.05, 0.9, 0.05, 0.01), { mat: 'mech', tint: ash, metal: 0.8, at: [e * 0.1, -0.02, -3.0] }); });
}

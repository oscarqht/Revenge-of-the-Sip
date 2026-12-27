import { ALLY, shade } from '../core/palette.js';
import { Loft, at, oct, round } from '../core/loft.js';
import { box, cylinder, lathe, tube } from '../core/parts.js';
import { pose } from '../core/builder.js';
import { beacon, chevrons, glow, greebles, hatch, letter, nozzle, plates, strip, thruster, vent } from '../core/fittings.js';
import { barrel, canopy, cockpit, hoop, wing } from '../core/shapes.js';

const { bone, chalk, lagoon, slate, dusk, steel, gun, ink } = ALLY;

/** Allied interceptor: a needle nose through an annular intake, carried on a closed diamond of joined wings. */
export function mistral(b) {
  b.tint = bone;
  const tub = (w, bottom) => [[w, -bottom * 0.45], [w, 0.3], [w - 0.13, -0.24], [-(w - 0.13), -0.24], [-w, 0.3], [-w, -bottom * 0.45], [-w * 0.6, -bottom], [w * 0.6, -bottom]];
  const body = new Loft([
    at(-6.25, oct(0.05, 0.035, 0.045), { y: -0.16 }), at(-5.7, oct(0.14, 0.09, 0.12), { y: -0.14 }), at(-4.6, oct(0.31, 0.19, 0.26), { y: -0.08 }), at(-3.55, oct(0.49, 0.3, 0.42)),
    at(-3.49, tub(0.5, 0.42), { hard: true }), at(-1.05, tub(0.66, 0.56)), at(-1.0, oct(0.66, 0.76, 0.56, { side: 0.34, deck: 0.4 }), { hard: true }), at(0.6, oct(0.7, 0.78, 0.62, { side: 0.36, deck: 0.42 })), at(3.6, oct(0.6, 0.6, 0.56)), at(4.8, oct(0.5, 0.46, 0.46)),
  ], {
    chamfer: 0.028, seed: 5, cuts: [-5.0, -4.35, -4.12],
    paint: (j, z) => (z < -5.0 ? { tint: slate, gloss: 0.64 } : z > -3.5 && z < -1.02 && j >= 1 && j <= 3 ? { tint: [0.05, 0.052, 0.058] } : z > -4.35 && z < -4.12 ? { tint: lagoon } : j === 2 && z < -3.5 ? { tint: slate, gloss: 0.34 } : j >= 5 ? { tint: chalk } : null),
  });
  b.add(body.part(), { wear: 0.9 });
  for (const j of [5, 7]) plates(b, body, j, { p: [-4.0, -0.6], rows: 1, len: [0.6, 1.1], h: [0.01, 0.02], tints: [chalk, dusk], worn: true });
  b.add(lathe([[0.0001, -1.05], [0.011, -1], [0.016, -0.1], [0.04, 0]], 8), { mat: 'mech', tint: steel, metal: 1, at: [0, -0.16, -6.22] });

  const glass = canopy([{ z: -3.55, w: 0.26, h: 0.04 }, { z: -3.2, w: 0.4, h: 0.24 }, { z: -2.6, w: 0.48, h: 0.42 }, { z: -1.9, w: 0.53, h: 0.52 }, { z: -1.35, w: 0.52, h: 0.51 }, { z: -1.0, w: 0.46, h: 0.47 }], 0.29);
  b.add(glass.part(), { mat: 'glass', tint: [0.16, 0.34, 0.36] });
  hoop(b, 0.49, 0.455, 0.29, -2.35, 0.022, { tint: slate }); hoop(b, 0.5, 0.49, 0.29, -1.15, 0.036, { tint: bone });
  b.mirror(() => b.add(box(0.09, 0.06, 2.5, 0.015), { tint: slate, at: [0.55, 0.3, -2.27], rot: [0, -0.06, 0] }));
  b.with(pose(0, -0.12, -1.72, 0, 0, 0, 0.86), () => cockpit(b, { trim: lagoon, screen: [0.35, 1, 0.85] })); b.socket('pilot', 0, -0.05, -1.72);

  // Annular intake and engine barrel: one skin, duct to lip to outer cowl.
  const r = (z, w, o = {}) => at(z, round(w, w * 1.0, w * 0.96, 40), { ...o, o: [0, 0.02, z] });
  const cowl = new Loft([r(1.5, 0.9), r(-0.2, 1.0, { rake: -0.18 }), r(-0.4, 1.055, { rake: -0.18 }), r(-0.26, 1.12, { rake: -0.18 }), r(0.5, 1.2), r(2.6, 1.23), r(4.2, 1.1), r(4.75, 0.98)], {
    smooth: true, caps: [false, false], seed: 13, cuts: [0.75, 1.1, 3.35, 3.7],
    paint: (j, z, i) => (i < 1 ? { tint: [0.045, 0.047, 0.052], soot: 0.3 } : i === 1 ? { tint: steel, metal: 1 } : z > 0.75 && z < 1.1 ? { tint: lagoon } : z > 4.2 ? { tint: steel, metal: 0.85, soot: 0.12 } : j > 21 || j < 1 ? { tint: chalk } : { tint: bone, soot: z > 3.6 ? 0.08 : 0 }),
  });
  b.add(cowl.part());
  for (const [z0, z1, w] of [[1.25, 2.2, 1.255], [2.26, 3.25, 1.255]]) b.add(new Loft([r(z0, w - 0.03), r(z0 + 0.03, w), r(z1 - 0.03, w), r(z1, w - 0.03)], { smooth: true, caps: [false, false], seed: 17 + z1 }).part(), { tint: z0 > 2 ? bone : shade(bone, 0.93) });
  for (let k = 0; k < 8; k++) b.with(pose(0, 0.02, 0.25, 0, 0, ((k + 0.5) / 8) * Math.PI * 2), () => b.add(box(0.045, 0.5, 0.75, 0.015), { tint: dusk, at: [0, 0.85, 0] }));
  b.add(lathe([[0.55, 0.9], [0.92, 0.9]], 32), { mat: 'mech', tint: [0.12, 0.12, 0.13], metal: 0.9 }); glow(b, lathe([[0.64, 0.885], [0.68, 0.885]], 32), [0.35, 0.8, 1], 1.6);
  b.with(pose(0, 0.02, 4.75), () => nozzle(b, 0.86, { petals: 22, power: 10, plume: 6.6 })); b.socket('engine', 0, 0.02, 5.7);
  for (let k = 0; k < 3; k++) b.with(pose(0, 0.02, 2.75, 0, 0, -0.6 + k * 0.6), () => b.with(pose(0, 1.245, 0), () => (k === 1 ? hatch(b, 0.42, 0.6, { tint: shade(bone, 0.9) }) : vent(b, 0.36, 0.55, { tint: bone, n: 6, h: 0.025 }))));
  b.with(pose(0, 0.8, 0.2, 0.0), () => greebles(b, 0.42, 1.1, { h: 0.12, cell: 0.2 }));
  b.with(pose(0, -1.2, 2.0, Math.PI), () => greebles(b, 0.55, 2.6, { h: 0.12, cell: 0.24, soot: 0.25 }));

  // Fin carrying the rear wing.
  const fin = wing([{ o: [0, 1.12, 2.55], chord: 2.3, t: 0.17 }, { o: [0, 2.18, 3.9], chord: 1.55, t: 0.12 }], { up: [1, 0, 0], seed: 19, cuts: [0.95, 1.35], paint: (j, p) => (j === 4 ? { tint: steel, metal: 1 } : p > 0.95 && p < 1.35 ? { tint: lagoon } : null) });
  b.add(fin.part());
  letter(b, fin, 2, 0.5, 0.52, '31', 0.42, { tint: slate, turn: Math.PI, lift: 0.006 }); letter(b, fin, 6, 0.5, 0.52, '31', 0.42, { tint: slate, turn: 0, lift: 0.006 });
  beacon(b, 0, 2.24, 5.2, [1, 0.95, 0.9], 0.04, { strobe: 0.25, power: 30 });

  b.mirror((_, side) => {
    const low = [{ o: [1.0, -0.34, 0.35], chord: 2.15, t: 0.24 }, { o: [2.8, 0.06, 1.55], chord: 1.42, t: 0.16 }, { o: [4.62, 0.46, 2.7], chord: 0.86, t: 0.1 }];
    const front = wing(low, { seed: 23, cuts: [1.35, 1.75, 3.5], paint: (j, p) => (j === 4 ? { tint: steel, metal: 1 } : p > 1.35 && p < 1.75 ? { tint: lagoon } : p > 3.5 ? { tint: slate } : j > 4 ? { tint: chalk } : null) });
    b.add(front.part(), { wear: 1 });
    plates(b, front, 2, { p: [0.4, 1.3], rows: 2, len: [0.35, 0.6], gap: 0.025, h: [0.01, 0.02], tints: [bone, shade(bone, 0.9)], worn: true }); plates(b, front, 2, { p: [1.85, 3.45], rows: 1, len: [0.45, 0.8], gap: 0.025, h: [0.01, 0.018], tint: bone, worn: true });
    plates(b, front, 6, { p: [0.4, 3.4], rows: 1, len: [0.5, 0.9], gap: 0.03, h: [0.01, 0.02], tints: [chalk, dusk], worn: true });
    const high = [{ o: [0.05, 2.12, 4.08], chord: 1.32, t: 0.13 }, { o: [2.4, 1.36, 3.5], chord: 1.02, t: 0.11 }, { o: [4.62, 0.62, 2.95], chord: 0.74, t: 0.08 }];
    const back = wing(high, { seed: 29, cuts: [0.5, 2.6, 3.0], paint: (j, p) => (j === 4 ? { tint: steel, metal: 1 } : p < 0.5 || (p > 2.6 && p < 3.0) ? { tint: bone } : { tint: lagoon }) });
    b.add(back.part(), { wear: 1 }); plates(b, back, 2, { p: [0.6, 2.5], rows: 1, len: [0.5, 0.9], gap: 0.025, h: [0.008, 0.016], tint: lagoon, worn: true });
    b.with(pose(4.72, 0.55, 3.1), () => {
      b.add(new Loft([at(-1.25, round(0.09, 0.1, 0.1, 18)), at(-1.0, round(0.16, 0.18, 0.18, 18, 0.85)), at(0.75, round(0.19, 0.22, 0.22, 18, 0.8)), at(1.45, round(0.06, 0.07, 0.07, 18))], { smooth: true, seed: 37, cuts: [-0.55, -0.3], paint: (j, z) => (z > -0.55 && z < -0.3 ? { tint: lagoon } : z < -1 ? { tint: gun, metal: 1 } : null) }).part());
      b.with(pose(0, 0, -1.15), () => barrel(b, 1.75, 0.042)); b.socket(side > 0 ? 'gunR' : 'gunL', 0, 0, -2.95);
      beacon(b, 0.18, 0, 0.3, side > 0 ? [0.08, 1, 0.35] : [1, 0.07, 0.04], 0.04, { power: 18, rot: [0, 0, -Math.PI / 2] });
      b.with(pose(0, 0.18, 0.75), () => thruster(b, 0.15, { tint: chalk }));
    });
    // Chin guns faired into the nose.
    b.add(new Loft([at(-3.6, oct(0.05, 0.06, 0.06), { o: [0.33, -0.36, -3.6] }), at(-3.0, oct(0.12, 0.12, 0.13), { o: [0.38, -0.36, -3.0] }), at(-0.9, oct(0.13, 0.13, 0.14), { o: [0.52, -0.42, -0.9] })], { chamfer: 0.015, seed: 41 }).part(), { tint: dusk });
    b.with(pose(0.34, -0.36, -3.45), () => barrel(b, 1.5, 0.036));
    letter(b, body, 0, 0.6, -3.9, '31', 0.2, { tint: slate, turn: Math.PI / 2 });
    strip(b, body, 0, 0.74, -2.1, 0.7, 0.04, [0.45, 1, 0.85]); strip(b, front, 2, 0.5, 2.6, 0.6, 0.035, [0.45, 1, 0.85]); chevrons(b, body, 0, 0.34, -1.55, 3, 0.12, ALLY.red); letter(b, body, 0, 0.42, -2.9, 'MISTRAL', 0.08, { tint: slate, turn: Math.PI / 2 });
    b.with(body.frame(0, 0.5, -2.2, 0), () => { for (let k = 0; k < 2; k++) b.add(tube([[-0.07, 0, k * 0.22], [-0.07, 0.04, k * 0.22], [0.07, 0.04, k * 0.22], [0.07, 0, k * 0.22]], 0.009, 6), { mat: 'mech', tint: steel, metal: 1 }); });
  });
  b.add(cylinder(0.16, 0.12, 18), { tint: ink, at: [0, -0.4, -4.4], rot: [Math.PI / 2, 0, 0] }); b.add(lathe([[0.13, 0], [0.12, 0.06], [0.07, 0.11], [0.0001, 0.125]], 18), { mat: 'glass', tint: [0.1, 0.3, 0.3], at: [0, -0.45, -4.4], rot: [Math.PI / 2, 0, 0] });
}

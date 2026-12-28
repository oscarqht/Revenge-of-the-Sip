import { ALLY } from '../core/palette.js';
import { Loft, at, oct } from '../core/loft.js';
import { box, cylinder, lathe, prism, tube } from '../core/parts.js';
import { pose } from '../core/builder.js';
import { beacon, chevrons, glow, greebles, greebleStrip, letter, nozzle, plates, strip, thruster, vent } from '../core/fittings.js';
import { barrel, canopy, cockpit, hoop, wing } from '../core/shapes.js';

const { bone, chalk, red, slate, dusk, steel, gun, ink } = ALLY;

/** Player strike fighter: four split wings pivot around an armoured spine. */
export function sirocco(b) {
  b.tint = bone;
  const tub = (w, bottom) => [[w, -bottom * 0.45], [w, 0.38], [w - 0.17, -0.16], [-(w - 0.17), -0.16], [-w, 0.38], [-w, -bottom * 0.45], [-w * 0.6, -bottom], [w * 0.6, -bottom]];
  const body = new Loft([
    at(-8.3, oct(0.07, 0.05, 0.06), { y: -0.2 }), at(-7.95, oct(0.2, 0.13, 0.17), { y: -0.17 }), at(-7.1, oct(0.4, 0.26, 0.33), { y: -0.1 }), at(-5.9, oct(0.62, 0.39, 0.5), { y: -0.03 }),
    at(-4.72, oct(0.8, 0.46, 0.62)), at(-4.66, tub(0.81, 0.62), { hard: true }), at(-1.78, tub(1.0, 0.74)), at(-1.72, oct(1.0, 1.0, 0.74, { side: 0.38, deck: 0.42 }), { hard: true }),
    at(0.6, oct(1.12, 1.04, 0.82, { side: 0.36, deck: 0.38 })), at(3.6, oct(1.05, 0.86, 0.76, { side: 0.4, deck: 0.4 })), at(6.1, oct(0.7, 0.44, 0.42)), at(6.75, oct(0.4, 0.2, 0.22)),
  ], {
    chamfer: 0.035, seed: 3, cuts: [-6.85, -6.3, -5.2, 1.9, 2.5],
    paint: (j, z) => {
      if (z < -7.1) return { tint: slate, gloss: 0.62 };
      if (z > -4.68 && z < -1.74 && j >= 1 && j <= 3) return { tint: [0.05, 0.052, 0.058] };
      if (z > -6.85 && z < -6.3) return { tint: red };
      if (j === 2 && z < -4.7) return { tint: slate, gloss: 0.34 };
      if (j === 5 || j === 6 || j === 7) return { tint: chalk };
      if (z > 1.9 && z < 2.5) return { tint: red };
      return z > 5 ? { tint: chalk, soot: 0.25 } : null;
    },
  });
  b.add(body.part(), { wear: 0.9 });
  for (const j of [0, 4]) plates(b, body, j, { p: [-5.7, -4.9], h: [0.012, 0.02], len: [0.5, 0.9], tint: bone, skip: 0, wear: 0.8, worn: true });
  for (const j of [5, 7]) plates(b, body, j, { p: [-5.6, 5.4], rows: 2, h: [0.012, 0.028], len: [0.7, 1.6], tints: [chalk, chalk, dusk], worn: true });
  plates(b, body, 6, { p: [-5.4, 5.2], rows: 2, s: [0.08, 0.92], h: [0.015, 0.035], len: [0.9, 1.9], tints: [chalk, dusk], skip: 0.16, worn: true });

  // Sensor turret, probe and thrusters on the nose.
  b.add(lathe([[0.0001, -0.95], [0.014, -0.9], [0.02, -0.1], [0.05, 0]], 8), { mat: 'mech', tint: steel, metal: 1, at: [0, -0.2, -8.25] });
  b.with(pose(0, -0.62, -5.95), () => { b.add(cylinder(0.2, 0.2, 18), { tint: slate, rot: [Math.PI / 2, 0, 0] }); b.add(lathe([[0.17, 0], [0.165, 0.07], [0.1, 0.15], [0.0001, 0.17]], 18), { mat: 'glass', tint: [0.1, 0.25, 0.3], rot: [Math.PI / 2, 0, 0], at: [0, -0.08, 0] }); });
  b.mirror(() => {
    b.with(pose(0.5, 0.16, -6.0, 0, 0, -0.95), () => thruster(b, 0.17, { tint: chalk }));
    b.with(body.frame(0, 0.52, -4.4, 0.0), () => { for (let k = 0; k < 3; k++) b.add(tube([[-0.09, 0, k * 0.24], [-0.09, 0.05, k * 0.24], [0.09, 0.05, k * 0.24], [0.09, 0, k * 0.24]], 0.011, 6), { mat: 'mech', tint: steel, metal: 1 }); });
  });

  // Canopy and cockpit.
  const glass = canopy([{ z: -4.7, w: 0.42, h: 0.05 }, { z: -4.35, w: 0.6, h: 0.3 }, { z: -3.75, w: 0.68, h: 0.53 }, { z: -3.0, w: 0.71, h: 0.66 }, { z: -2.3, w: 0.69, h: 0.66 }, { z: -1.72, w: 0.62, h: 0.6 }], 0.37);
  b.add(glass.part(), { mat: 'glass', tint: [0.21, 0.4, 0.5] });
  hoop(b, 0.7, 0.605, 0.37, -3.4, 0.03, { tint: slate }); hoop(b, 0.655, 0.635, 0.37, -1.95, 0.045, { tint: bone });
  b.mirror(() => b.add(box(0.12, 0.075, 2.98, 0.02), { tint: slate, at: [0.755, 0.385, -3.2], rot: [0, -0.055, 0] }));
  b.with(pose(0, 0.02, -2.62), () => cockpit(b, { trim: red }));
  b.socket('pilot', 0, 0.09, -2.62);

  // Dorsal spine with an open service trench.
  b.mirror(() => {
    b.add(box(0.15, 0.2, 5.6, 0.03, { tz: 0.94, wear: true }), { tint: bone, at: [0.33, 1.03, 1.15], rot: [0.035, 0, 0] });
    b.add(box(0.1, 0.1, 1.2, 0.02), { tint: red, at: [0.33, 1.16, -0.6], rot: [0.035, 0, 0] });
  });
  b.with(pose(0, 0.99, 1.35, 0.035), () => greebles(b, 0.5, 5.0, { h: 0.17, cell: 0.24, soot: 0.2 }));
  b.with(pose(0, 1.02, -1.2), () => { b.add(box(0.5, 0.26, 0.9, 0.05, { tz: 0.7, sz: 0.12, fy: 0.96 }), { tint: bone, at: [0, 0.1, 0] }); b.add(box(0.4, 0.15, 0.05, 0.01), { mat: 'mech', tint: ink, at: [0, 0.1, -0.46] }); });
  b.with(pose(0, 1.13, 3.9), () => { b.add(prism([[-0.5, 0], [0.45, 0], [0.55, 0.42], [0.2, 0.46]], 0.035, 0.008), { tint: slate, rot: [0, -Math.PI / 2, 0] }); });
  beacon(b, 0, 1.18, 2.9, [1, 0.95, 0.9], 0.045, { strobe: 0.2, power: 30 });

  b.mirror((_, side) => {
    const hand = side > 0 ? 'R' : 'L';
    b.add(box(1.35, 1.22, 4.9, 0.16, { fx: 0.54, fy: 0.5 }), { tint: dusk, at: [1.34, 0, 2.17] });
    b.add(cylinder(0.52, 4.92, 24), { mat: 'mech', tint: gun, metal: 0.8, at: [1.68, 0, 2.18] });
    for (const sign of [-1, 1]) {
      // The pivot, cowl, blade, cannon and its sockets all share the same roll.
      const suffix = sign > 0 ? hand : 'Lower' + hand;
      b.with(pose(0.86, sign * 0.32, 0, 0, 0, sign * 0.39), () => {
        const span = wing([
          { o: [0, 0, -0.16], chord: 5.28, t: 0.64 },
          { o: [2.8, 0, 0.3], chord: 3.84, t: 0.37 },
          { o: [7.08, 0, 1.58], chord: 1.83, t: 0.15 },
        ], { seed: 41, cuts: [2.4, 4.16, 5.44, 5.73, 6.04, 6.96],
          paint: (j, p) => j === 4 ? { tint: steel, metal: 1 } : p > 6.96 || j === 0 ? { tint: slate } : (p > 4.16 && p < 5.44) || (p > 5.73 && p < 6.04) ? { tint: red } : j > 4 ? { tint: chalk } : null });
        b.add(span.part());
        for (const j of [2, 6]) {
          plates(b, span, j, { p: [2.45, 4.1], rows: 2, len: [0.54, 1], gap: 0.03, h: [0.015, 0.03], tints: [bone, chalk], worn: true });
          strip(b, span, j, 0.48, 6.53, 0.58, 0.05, [0.36, 0.8, 1]);
        }
        b.with(span.frame(1, 0.42, 3.35, 0.02), () => vent(b, 0.58, 1.2, { tint: dusk, n: 10 }));
        b.with(pose(1.25, sign * 0.18, 0), () => {
          b.add(lathe([[0.32, -0.7], [0.54, -1.21], [0.63, -1.21], [0.77, -0.74], [0.79, 2.48], [0.7, 2.6], [0.6, 5.85]], 32), { tint: bone });
          b.add(lathe([[0.001, -0.72], [0.34, -0.72], [0.52, -1.22], [0.54, -1.22]], 32), { mat: 'mech', tint: slate, metal: 0.7 });
          b.add(cylinder(0.16, 0.45, 20, 0.03, 0.23), { tint: steel, metal: 1, at: [0, 0, -0.91] });
          for (let k = 0; k < 10; k++) b.with(pose(0, 0, -0.9, 0, 0, k * Math.PI / 5), () => b.add(box(0.042, 0.29, 0.17), { mat: 'mech', tint: gun, at: [0, 0.31, 0], rot: [0, 0.53, 0] }));
          b.add(lathe([[0.77, -0.77], [0.797, -0.66], [0.799, -0.07], [0.78, 0.0]], 32), { tint: red });
          b.add(lathe([[0.77, 2.4], [0.8, 2.48], [0.75, 2.56], [0.65, 5.7], [0.58, 6.13]], 32), { mat: 'mech', tint: gun, metal: 0.85 });
          for (let i = 0; i < 7; i++) b.add(cylinder(0.765 - i * 0.011, i === 4 ? 0.47 : 0.105, 28, 0.025), { tint: i === 4 ? red : steel, metal: i === 4 ? 0 : 1, at: [0, 0, 2.7 + i * 0.48] });
          b.with(pose(0, 0, 6.04), () => nozzle(b, 0.55, { petals: 16, power: 9, plume: 7, color: [0.18, 0.6, 1] }));
          b.socket('engine' + suffix, 0, 0, 6.68);
        });
        b.with(pose(7.05, 0, 2.38), () => {
          b.add(cylinder(0.19, 3.35, 18, 0.07, 0.25), { tint: chalk });
          b.add(cylinder(0.244, 0.72, 18, 0.04), { tint: red, at: [0, 0, 0.63] });
          b.with(pose(0, 0, -1.48), () => barrel(b, 5.95, 0.074));
          b.socket('gun' + suffix, 0, 0, -7.43);
          beacon(b, 0.23, 0, 0.62, side > 0 ? [0.08, 1, 0.35] : [1, 0.07, 0.04], 0.055, { rot: [0, 0, -Math.PI / 2] });
        });
      });
    }
    letter(b, body, 0, 0.55, -3.55, 'SIROCCO', 0.118, { tint: slate, turn: Math.PI / 2 });
    chevrons(b, body, 0, 0.38, -2.62, 3, 0.16, red);
  });
  b.with(pose(0, -0.02, 6.7), () => { b.add(cylinder(0.2, 0.3, 16), { mat: 'mech', tint: gun, metal: 1 }); glow(b, lathe([[0.13, 0.16], [0.0001, 0.17]], 16), ALLY.exhaust, 6); });
  greebleStrip(b, body, 2, { p: [3.9, 5.9], s: [0.1, 0.9], h: 0.12, cell: 0.24, soot: 0.3 });
}

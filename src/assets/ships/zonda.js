import { ALLY, shade } from '../core/palette.js';
import { Loft, at, oct, round } from '../core/loft.js';
import { box, cylinder, lathe, tube } from '../core/parts.js';
import { pose } from '../core/builder.js';
import { beacon, chevrons, glow, greebles, greebleStrip, hatch, letter, missile, nozzle, plates, strip, thruster, turret, vent } from '../core/fittings.js';
import { canopy, cockpit, hoop, wing } from '../core/shapes.js';

const { bone, chalk, saffron, slate, dusk, steel, gun, ink, lagoon } = ALLY;
const DARK = [0.05, 0.052, 0.058], AMBER_GLASS = [0.62, 0.40, 0.16];

/** Allied heavy bomber: a forward crew pod and two independent open-truss drives. */
export function zonda(b) {
  b.tint = bone;
  const tub = (w, bottom) => [[w, -bottom * 0.45], [w, 0.92], [w - 0.5, 0.18], [0.5 - w, 0.18], [-w, 0.92], [-w, -bottom * 0.45], [-w * 0.6, -bottom], [w * 0.6, -bottom]];
  const pod = new Loft([
    at(-9.0, oct(1.2, 1.02, 1.12)), at(-8.02, oct(1.42, 0.94, 1.24)), at(-7.96, tub(1.42, 1.24), { hard: true }), at(-4.16, tub(1.6, 1.36)), at(-4.1, oct(1.6, 1.62, 1.36, { side: 0.55, deck: 0.5 }), { hard: true }),
    at(-1.2, oct(1.66, 1.5, 1.4, { side: 0.55, deck: 0.55 })), at(2.6, oct(1.52, 1.3, 1.3, { side: 0.5, deck: 0.55 })), at(5.0, oct(1.05, 0.92, 0.95)), at(5.7, oct(0.72, 0.6, 0.66)),
  ], {
    chamfer: 0.045, seed: 5, cuts: [-8.55, -3.4, -2.8, 1.4, 3.8],
    paint: (j, z) => {
      if (z > -7.98 && z < -4.12 && j >= 1 && j <= 3) return { tint: DARK };
      if (z < -8.55) return { tint: saffron }; if (z > -3.4 && z < -2.8) return { tint: saffron };
      if (j >= 5) return { tint: chalk, soot: z > 3.8 ? 0.15 : 0 }; if (j === 2 && z < -7.9) return { tint: slate, gloss: 0.34 };
      return null;
    },
  });
  b.add(pod.part(), { wear: 0.9 });
  for (const j of [0, 4]) {
    plates(b, pod, j, { p: [-7.9, -3.5], rows: [0, 0.5, 1], s: [0.02, 0.86], h: [0.015, 0.03], len: [0.8, 1.5], tints: [bone, bone, shade(bone, 0.9)], skip: 0.06, worn: true });
    plates(b, pod, j, { p: [-2.7, 4.8], rows: 2, h: [0.015, 0.035], len: [0.9, 1.8], tints: [bone, chalk], skip: 0.1, worn: true });
    letter(b, pod, j, 0.42, -6.9, 'ZONDA', 0.2, { tint: slate, turn: j === 0 ? Math.PI / 2 : -Math.PI / 2, lift: 0.034 });
  }
  for (const j of [1, 3]) plates(b, pod, j, { p: [-2.7, 4.8], rows: 1, h: [0.012, 0.028], len: [0.8, 1.5], tints: [bone, shade(bone, 0.92)], skip: 0.12, worn: true });
  for (const j of [5, 6, 7]) plates(b, pod, j, { p: [-8.4, 4.8], rows: j === 6 ? 2 : 1, h: [0.015, 0.035], len: [0.9, 1.9], tints: [chalk, chalk, dusk], skip: 0.12, worn: true });
  greebleStrip(b, pod, 2, { p: [2.2, 4.9], s: [0.12, 0.88], h: 0.16, cell: 0.3, soot: 0.2 });

  // Glazed bomb-aimer's nose: ribbed glass over a dark compartment with lit instruments.
  const N = [[-11.55, 0.04, 0.04], [-11.38, 0.36, 0.33], [-10.95, 0.70, 0.63], [-10.3, 0.97, 0.87], [-9.6, 1.13, 1.0], [-8.98, 1.21, 1.06]], Y = -0.05;
  b.add(new Loft(N.map(([z, w, h]) => at(z, round(w, h, h * 1.05, 28), { y: Y })), { smooth: true, caps: [true, false], seed: 7 }).part(), { mat: 'glass', tint: AMBER_GLASS });
  for (const [z, w, h] of N.slice(1)) b.add(tube(round(w * 1.012, h * 1.012, h * 1.063, 28).concat([round(w * 1.012, h * 1.012, h * 1.063, 28)[0]]).map(([x, y]) => [x, y + Y, z]), z > -9.1 ? 0.07 : 0.028, 8), { tint: z > -9.1 ? bone : slate });
  for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); b.add(tube(N.slice(1).map(([z, w, h]) => [c * w * 1.012, s * (s > 0 ? h : h * 1.05) * 1.012 + Y, z]), 0.022, 6), { tint: slate }); }
  b.add(cylinder(1.08, 0.08, 28, 0.02), { tint: DARK, at: [0, Y, -9.02] });
  b.add(box(0.9, 0.16, 1.5, 0.05), { tint: [0.10, 0.095, 0.085], at: [0, -0.52, -9.8] }); b.add(box(0.34, 0.34, 0.42, 0.04), { tint: DARK, at: [0, -0.32, -10.5] });
  for (const [x, y, w] of [[-0.42, 0.12, 0.3], [0, 0.2, 0.36], [0.42, 0.12, 0.3]]) glow(b, box(w, 0.2, 0.012), [0.25, 0.75, 1], 0.9, { at: [x, y, -9.08] });
  b.add(lathe([[0.0001, -1.1], [0.02, -1.0], [0.03, -0.1], [0.07, 0]], 8), { mat: 'mech', tint: steel, metal: 1, at: [0, -0.86, -9.9] });

  // Tandem flight deck.
  b.add(canopy([{ z: -7.98, w: 0.72, h: 0.05 }, { z: -7.5, w: 0.9, h: 0.42 }, { z: -6.7, w: 0.95, h: 0.68 }, { z: -5.4, w: 0.95, h: 0.76 }, { z: -4.5, w: 0.92, h: 0.76 }, { z: -4.1, w: 0.88, h: 0.72 }], 0.9).part(), { mat: 'glass', tint: AMBER_GLASS });
  for (const [z, w, h, r] of [[-7.1, 0.94, 0.56, 0.03], [-5.95, 0.965, 0.735, 0.04], [-4.95, 0.955, 0.775, 0.03], [-4.18, 0.90, 0.745, 0.055]]) hoop(b, w, h, 0.9, z, r, { tint: z > -4.3 ? bone : slate });
  b.mirror(() => b.add(box(0.13, 0.08, 3.86, 0.02), { tint: slate, at: [1.02, 0.92, -6.05], rot: [0, -0.03, 0] }));
  b.with(pose(0, 0.34, -6.6), () => cockpit(b, { trim: saffron, panel: 0.62, screen: [1, 0.69, 0.23] })); b.with(pose(0, 0.46, -4.85), () => cockpit(b, { trim: lagoon }));
  for (const [y, z] of [[0.2, -7.66], [0.32, -5.91]]) b.add(box(0.5, 0.46, 0.2, 0.03), { tint: DARK, at: [0, y, z] });
  b.socket('pilot', 0, 0.41, -6.6);

  // Defensive guns: dorsal, ventral and a stinger facing aft.
  b.with(pose(0, 1.5, -0.4), () => { b.add(cylinder(1.0, 0.3, 28, 0.06), { tint: chalk, rot: [Math.PI / 2, 0, 0], at: [0, 0.05, 0] }); b.with(pose(0, 0.26, 0), () => turret(b, 1.25, { tint: bone, accent: saffron, pitch: 0.22, yaw: 0.18, long: 1.7 })); });
  b.with(pose(0, -1.38, -5.6, 0, 0, Math.PI), () => { b.add(cylinder(0.72, 0.2, 24, 0.05), { tint: dusk, rot: [Math.PI / 2, 0, 0] }); b.with(pose(0, 0.12, 0), () => turret(b, 0.9, { tint: chalk, accent: saffron, pitch: 0.16 })); });
  b.with(pose(0, 0.02, 5.62, 0, Math.PI, 0), () => { b.add(cylinder(0.62, 0.3, 20, 0.05), { mat: 'mech', tint: gun, metal: 0.9 }); b.with(pose(0, -0.42, -0.25), () => turret(b, 0.85, { tint: bone, accent: saffron, pitch: 0.05, long: 2 })); });

  b.mirror((_, side) => {
    b.with(pose(1.36, 0.5, -8.45, 0, 0, -1.2), () => thruster(b, 0.22, { tint: chalk }));
    strip(b, pod, 0, 0.7, -5.4, 1.1, 0.055); chevrons(b, pod, 0, 0.3, -4.0, 3, 0.18, ALLY.red);

    // Two exposed drive shafts. The armoured heads carry the wing and the aft hoops brace the nozzles.
    const X = 5.65, B = 0.14;
    b.with(pose(X, B, 0), () => {
      const cowl = new Loft([[-5.15, 0.07], [-5.04, 0.52], [-4.72, 1.01], [-4.2, 1.29], [-3.7, 1.38], [-0.3, 1.43], [2.7, 1.32], [3.24, 1.09]].map(([z, w]) => at(z, round(w, w, w, 36))), {
        smooth: true, seed: 11, cuts: [-3.33, -2.47, 1.2, 1.46], paint: (j, z) => z < -4.75 ? { tint: slate } : z < -4.2 || (z > -3.33 && z < -2.47) || (z > 1.2 && z < 1.46) ? { tint: saffron } : z > 2.7 ? { tint: gun, metal: 0.8 } : null,
      });
      b.add(cowl.part());
      for (const z of [-3.67, -2.3, 2.45]) b.add(cylinder(z < 0 ? 1.42 : 1.37, 0.13, 32, 0.04), { tint: steel, metal: 0.95, at: [0, 0, z] });
      b.with(pose(0, 1.39, -1.24), () => vent(b, 0.78, 1.34, { tint: bone, n: 8 }));
      b.with(pose(0, 1.37, 0.52), () => hatch(b, 0.72, 1.06, { tint: chalk }));
      b.add(cylinder(0.58, 9.5, 24, 0.12, 0.48), { mat: 'mech', metal: 0.75, tint: gun, at: [0, 0, 7.82] });
      for (let k = 0; k < 12; k++) b.add(cylinder(0.71, k % 3 ? 0.16 : 0.36, 24, 0.04), { mat: 'mech', tint: k % 3 ? dusk : steel, metal: 1, at: [0, 0, 3.42 + k * 0.71] });
      for (let k = 0; k < 4; k++) b.with(pose(0, 0, 0, 0, 0, Math.PI * (k + 0.5) / 2), () => {
        b.add(box(0.22, 0.19, 9.25, 0.04), { tint: chalk, at: [0, 1.03, 7.64] });
        b.add(tube([[0, 0.78, 3], [0, 0.88, 3.65], [0, 0.88, 11.6], [0, 0.7, 12.3]], 0.08), { mat: 'mech', metal: 0.87, tint: steel });
        for (const z of [3.48, 6.2, 9.14, 11.6]) b.add(box(0.32, 0.7, 0.3, 0.05), { tint: z === 6.2 ? saffron : dusk, at: [0, 0.84, z] });
      });
      b.add(lathe([[0.48, 11.61], [1.22, 11.98], [1.29, 12.16], [1.29, 12.56], [1.03, 12.78]], 36), { tint: saffron });
      b.add(cylinder(1.32, 0.14, 36), { tint: steel, metal: 1, at: [0, 0, 12.04] });
      b.with(pose(0, 0, 12.76), () => nozzle(b, 0.93, { petals: 20, power: 9, plume: 6.4 }));
      b.socket(side > 0 ? 'engineR' : 'engineL', 0, 0, 13.83);
      beacon(b, 1.38, 0, -0.75, side > 0 ? [0.08, 1, 0.35] : [1, 0.07, 0.04], 0.08, { rot: [0, 0, -Math.PI / 2] });
    });

    // Centre section carrying the torpedo racks.
    const inner = wing([{ o: [1.35, 0.12, -3.7], chord: 8.0, t: 1.16 }, { o: [4.92, 0.12, -2.18], chord: 5.11, t: 0.96 }], { seed: 31, chamfer: 0.03, cuts: [0.4, 2.6], paint: (j) => (j === 4 ? { tint: steel, metal: 1 } : j > 4 ? { tint: chalk } : null) });
    b.add(inner.part(), { wear: 1 }); plates(b, inner, 2, { p: [0.35, 2.7], rows: 3, len: [0.7, 1.2], gap: 0.04, h: [0.015, 0.035], tints: [bone, bone, shade(bone, 0.9)], skip: 0.1, worn: true });
    for (const j of [1, 3]) plates(b, inner, j, { p: [0.35, 2.7], rows: 2, len: [0.7, 1.3], gap: 0.04, h: [0.012, 0.028], tints: [bone, chalk], skip: 0.12, worn: true });
    b.with(inner.frame(2, 0.5, 1.6, 0.03), () => { b.add(box(1.0, 0.05, 1.5, 0.02), { tint: slate }); b.with(pose(0, 0.02, 0), () => greebles(b, 0.8, 1.3, { h: 0.12, cell: 0.26 })); });
    for (const [x, y, z] of [[2.32, -1.02, 0.1], [3.62, -0.98, 0.4]]) {
      b.add(box(0.18, 0.5, 4.2, 0.04, { tz: 1.12 }), { tint: dusk, at: [x, y + 0.42, z] });
      b.with(pose(x, y - 0.36, z), () => { missile(b, 7.4, 0.42, { tint: chalk, band: saffron, nose: [0.42, 0.05, 0.03] }); b.add(lathe([[0.62, 2.85], [0.66, 2.9], [0.66, 3.55], [0.62, 3.6]], 22), { mat: 'mech', tint: gun, metal: 0.9 }); glow(b, lathe([[0.2, 3.62], [0.0001, 3.62]], 14), [0.4, 0.7, 1], 1.2); });
      for (const e of [-1.5, 1.5]) b.add(box(0.5, 0.1, 0.22, 0.02), { mat: 'mech', tint: gun, metal: 0.9, at: [x, y + 0.08, z + e] });
    }

    b.with(pose(1.03, -0.22, -9.27), () => {
      b.add(cylinder(0.2, 1.55, 20), { tint: chalk });
      b.add(cylinder(0.23, 0.28, 20), { tint: ALLY.red, at: [0, 0, -0.48] });
      b.add(cylinder(0.093, 1.86, 18), { tint: gun, mat: 'mech', metal: 1, at: [0, 0, -1.62] });
      b.socket(side > 0 ? 'gunR' : 'gunL', 0, 0, -2.55);
    });
  });
  b.with(pose(0, 1.42, 1.6), () => { b.add(box(0.7, 0.24, 1.5, 0.05, { tz: 0.7, sz: 0.2 }), { tint: bone, at: [0, 0.06, 0] }); b.add(box(0.5, 0.13, 0.05, 0.01), { mat: 'mech', tint: ink, at: [0, 0.08, -0.72] }); });
}

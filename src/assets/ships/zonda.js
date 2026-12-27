import { ALLY, shade } from '../core/palette.js';
import { Loft, at, oct, round } from '../core/loft.js';
import { box, cylinder, lathe, tube } from '../core/parts.js';
import { pose } from '../core/builder.js';
import { beacon, chevrons, glow, greebles, greebleStrip, hatch, letter, missile, nozzle, plates, strip, thruster, turret, vent } from '../core/fittings.js';
import { canopy, cockpit, hoop, wing } from '../core/shapes.js';

const { bone, chalk, saffron, slate, dusk, steel, gun, ink, lagoon } = ALLY;
const DARK = [0.05, 0.052, 0.058], AMBER_GLASS = [0.62, 0.40, 0.16];

/** Allied heavy bomber: a crew pod slung between two long engine booms, torpedoes hanging in the gaps. */
export function zonda(b) {
  b.tint = bone;
  const tub = (w, bottom) => [[w, -bottom * 0.45], [w, 0.92], [w - 0.5, 0.18], [0.5 - w, 0.18], [-w, 0.92], [-w, -bottom * 0.45], [-w * 0.6, -bottom], [w * 0.6, -bottom]];
  const pod = new Loft([
    at(-9.0, oct(1.2, 1.02, 1.12)), at(-8.02, oct(1.42, 1.14, 1.24)), at(-7.96, tub(1.42, 1.24), { hard: true }), at(-4.16, tub(1.6, 1.36)), at(-4.1, oct(1.6, 1.62, 1.36, { side: 0.55, deck: 0.5 }), { hard: true }),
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
  b.with(pose(0, 0.34, -6.6), () => cockpit(b, { trim: saffron })); b.with(pose(0, 0.46, -4.85), () => cockpit(b, { trim: lagoon }));
  for (const [y, z] of [[0.2, -7.66], [0.32, -5.91]]) b.add(box(0.5, 0.46, 0.2, 0.03), { tint: DARK, at: [0, y, z] });
  b.socket('pilot', 0, 0.41, -6.6);

  // Defensive guns: dorsal, ventral and a stinger facing aft.
  b.with(pose(0, 1.5, -0.4), () => { b.add(cylinder(1.0, 0.3, 28, 0.06), { tint: chalk, rot: [Math.PI / 2, 0, 0], at: [0, 0.05, 0] }); b.with(pose(0, 0.26, 0), () => turret(b, 1.25, { tint: bone, accent: saffron, pitch: 0.22, yaw: 0.18, long: 1.7 })); });
  b.with(pose(0, -1.38, -5.6, 0, 0, Math.PI), () => { b.add(cylinder(0.72, 0.2, 24, 0.05), { tint: dusk, rot: [Math.PI / 2, 0, 0] }); b.with(pose(0, 0.12, 0), () => turret(b, 0.9, { tint: chalk, accent: saffron, pitch: 0.16 })); });
  b.with(pose(0, 0.02, 5.62, 0, Math.PI, 0), () => { b.add(cylinder(0.62, 0.3, 20, 0.05), { mat: 'mech', tint: gun, metal: 0.9 }); b.with(pose(0, -0.42, -0.25), () => turret(b, 0.85, { tint: bone, accent: saffron, pitch: 0.05, long: 2 })); });

  b.mirror((_, side) => {
    b.with(pose(1.36, 0.5, -8.45, 0, 0, -1.2), () => thruster(b, 0.22, { tint: chalk }));
    strip(b, pod, 0, 0.7, -5.4, 1.1, 0.055); chevrons(b, pod, 0, 0.3, -4.0, 3, 0.18, ALLY.red);

    // Engine boom: one long skin from the intake duct to the nozzle.
    const X = 5.2, B = 0.1, r = (z, w, o = {}) => at(z, round(w, w * 1.02, w * 1.02, 32, 0.64), { ...o, o: [X, B, z] });
    const boom = new Loft([r(-4.7, 0.62), r(-6.7, 0.86, { rake: -0.32 }), r(-6.86, 0.92, { rake: -0.32 }), r(-6.76, 1.0, { rake: -0.32 }), r(-6.1, 1.07, { rake: -0.2 }), r(-3.6, 1.15), r(3.6, 1.13), r(8.6, 1.02), r(12.2, 0.9), r(12.9, 0.82)], {
      smooth: true, caps: [false, false], seed: 11, cuts: [-5.2, -4.5, 5.2, 5.8, 10.6],
      paint: (j, z, i) => (i < 2 ? { tint: DARK, soot: 0.3 } : i === 2 ? { tint: steel, metal: 1 } : (z > -5.2 && z < -4.5) || (z > 5.2 && z < 5.8) ? { tint: saffron } : z > 12 ? { tint: steel, metal: 0.85, soot: 0.15 } : j > 16 ? { tint: chalk, soot: z > 9 ? 0.15 : 0 } : { tint: bone, soot: z > 10.6 ? 0.1 : 0 }),
    });
    b.add(boom.part());
    for (const [z0, z1, w] of [[-4.2, -1.4, 1.19], [-1.3, 1.9, 1.2], [6.1, 8.3, 1.09]]) b.add(new Loft([r(z0, w - 0.035), r(z0 + 0.035, w), r(z1 - 0.035, w - (z0 > 5 ? 0.02 : 0)), r(z1, w - 0.05)], { smooth: true, caps: [false, false], seed: 21 + z1 }).part(), { tint: shade(bone, z0 > 0 ? 0.95 : 1) });
    b.add(lathe([[0.0001, 0.1], [0.66, 0.1]], 28), { mat: 'mech', tint: [0.12, 0.12, 0.13], metal: 0.8, at: [X, B, -4.95] });
    for (let k = 0; k < 18; k++) b.with(pose(X, B, -5.02, 0, 0, (k / 18) * Math.PI * 2), () => b.add(box(0.055, 0.54, 0.014, 0), { mat: 'mech', tint: [0.34, 0.34, 0.35], metal: 1, at: [0, 0.35, 0], rot: [0, 0.6, 0] }));
    b.add(cylinder(0.17, 0.36, 16), { mat: 'mech', tint: slate, at: [X, B, -5.1] }); glow(b, lathe([[0.2, 0.09], [0.25, 0.09]], 28), [0.4, 0.7, 1], 1.5, { at: [X, B, -4.98] });
    b.with(pose(X, B, 12.9), () => nozzle(b, 0.74, { petals: 20, power: 9, plume: 8 })); b.socket(side > 0 ? 'engineR' : 'engineL', X, B, 13.8);
    b.with(pose(X, B + 1.16, 3.2, 0.012), () => { b.add(box(0.5, 0.12, 3.4, 0.03), { tint: chalk, at: [0, 0.03, 0] }); b.with(pose(0, 0.09, 0), () => greebles(b, 0.4, 3.0, { h: 0.14, cell: 0.26, soot: 0.15 })); });
    b.with(pose(X, B + 1.12, -5.6, 0.05), () => vent(b, 0.62, 0.8, { tint: bone, n: 7 })); b.with(pose(X, B - 1.17, -2.4, Math.PI), () => hatch(b, 0.7, 1.4, { tint: chalk }));
    b.with(pose(X + 1.05, B + 0.1, 7.2, 0.01, 0, -Math.PI / 2), () => greebles(b, 0.5, 2.0, { h: 0.08, cell: 0.24 }));

    // Centre section carrying the torpedo racks.
    const inner = wing([{ o: [1.35, 0.12, -3.7], chord: 8.0, t: 1.16 }, { o: [4.35, 0.12, -3.3], chord: 7.0, t: 0.96 }], { seed: 31, chamfer: 0.03, cuts: [0.4, 2.6], paint: (j) => (j === 4 ? { tint: steel, metal: 1 } : j > 4 ? { tint: chalk } : null) });
    b.add(inner.part(), { wear: 1 }); plates(b, inner, 2, { p: [0.35, 2.7], rows: 3, len: [0.7, 1.2], gap: 0.04, h: [0.015, 0.035], tints: [bone, bone, shade(bone, 0.9)], skip: 0.1, worn: true });
    for (const j of [1, 3]) plates(b, inner, j, { p: [0.35, 2.7], rows: 2, len: [0.7, 1.3], gap: 0.04, h: [0.012, 0.028], tints: [bone, chalk], skip: 0.12, worn: true });
    b.with(inner.frame(2, 0.5, 1.6, 0.03), () => { b.add(box(1.0, 0.05, 1.5, 0.02), { tint: slate }); b.with(pose(0, 0.02, 0), () => greebles(b, 0.8, 1.3, { h: 0.12, cell: 0.26 })); });
    for (const [x, y, z] of [[2.32, -1.02, 0.1], [3.62, -0.98, 0.4]]) {
      b.add(box(0.18, 0.5, 4.2, 0.04, { tz: 1.12 }), { tint: dusk, at: [x, y + 0.42, z] });
      b.with(pose(x, y - 0.36, z), () => { missile(b, 7.4, 0.42, { tint: chalk, band: saffron, nose: [0.42, 0.05, 0.03] }); b.add(lathe([[0.62, 2.85], [0.66, 2.9], [0.66, 3.55], [0.62, 3.6]], 22), { mat: 'mech', tint: gun, metal: 0.9 }); glow(b, lathe([[0.2, 3.62], [0.0001, 3.62]], 14), [0.4, 0.7, 1], 1.2); });
      for (const e of [-1.5, 1.5]) b.add(box(0.5, 0.1, 0.22, 0.02), { mat: 'mech', tint: gun, metal: 0.9, at: [x, y + 0.08, z + e] });
    }

    // Outer wing with three flaps and a finned tip tank.
    const ends = [{ o: [6.15, 0.08, -2.7], chord: 5.9, t: 0.66 }, { o: [10.7, -0.12, -1.25], chord: 4.15, t: 0.44 }, { o: [15.5, -0.46, 0.55], chord: 2.35, t: 0.22 }], span = 9.9;
    const outer = wing(ends, { to: 0.78, seed: 41, chamfer: 0.02, cuts: [0.6, 3.1, 5.9, 6.7, 8.9], paint: (j, p) => (j === 4 ? { tint: steel, metal: 1 } : p > 5.9 && p < 6.7 ? { tint: saffron } : p > 8.9 ? { tint: slate } : j > 4 ? { tint: chalk } : null) });
    b.add(outer.part(), { wear: 1 });
    plates(b, outer, 2, { p: [0.4, 5.8], rows: 2, len: [0.8, 1.5], gap: 0.04, h: [0.013, 0.03], tints: [bone, bone, shade(bone, 0.9)], skip: 0.1, worn: true }); plates(b, outer, 2, { p: [6.75, 8.85], rows: 1, len: [0.7, 1.1], gap: 0.04, h: [0.012, 0.025], tint: bone, skip: 0, worn: true });
    plates(b, outer, 6, { p: [0.4, 8.8], rows: 2, len: [0.8, 1.6], gap: 0.045, h: [0.013, 0.03], tints: [chalk, dusk], skip: 0.18, worn: true });
    const chordAt = (p) => { const f = Math.min(0.9999, p / span) * 2, i = Math.floor(f), A = ends[i], C = ends[i + 1], t = f - i; return { o: A.o.map((v, q) => v + (C.o[q] - v) * t), c: A.chord + (C.chord - A.chord) * t, h: A.t + (C.t - A.t) * t }; };
    for (const [p0, p1, droop] of [[0.3, 3.1, 0.05], [3.2, 6.1, 0.03], [6.2, 8.9, 0.045]]) b.add(new Loft([p0, p1].map((p) => { const { o, c, h } = chordAt(p); return { p, o: [o[0], o[1] - droop, o[2] + c * 0.795], ax: [0, -droop * 2.4, 1], ay: [0, 1, droop * 2.4], poly: [[c * 0.205, -h * 0.05], [c * 0.205, h * 0.05], [c * 0.03, h * 0.25], [0, h * 0.17], [0, -h * 0.17], [c * 0.03, -h * 0.25]] }; }), { chamfer: 0.01, seed: 47 + p0 * 10 }).part(), { tint: p0 > 6 ? saffron : chalk });
    letter(b, outer, 2, 0.45, 4.1, 'B-31', 1.0, { tint: slate, turn: Math.PI, lift: 0.036 });
    b.with(pose(15.75, -0.5, 1.5), () => {
      b.add(new Loft([at(-2.5, round(0.05, 0.05, 0.05, 20)), at(-1.9, round(0.24, 0.24, 0.24, 20)), at(-0.6, round(0.36, 0.36, 0.36, 20)), at(1.0, round(0.34, 0.34, 0.34, 20)), at(2.3, round(0.12, 0.12, 0.12, 20))], { smooth: true, seed: 53, cuts: [-1.2, -0.8], paint: (j, z) => (z > -1.2 && z < -0.8 ? { tint: saffron } : z < -1.8 ? { tint: slate } : null) }).part());
      for (const s of [-1, 1]) b.add(wing([{ o: [0, s * 0.25, 0.9], chord: 1.3, t: 0.07 }, { o: [0.1, s * 1.05, 1.7], chord: 0.6, t: 0.03 }], { up: [1, 0, 0], seed: 57 }).part(), { tint: chalk });
      beacon(b, 0.34, 0, -0.2, side > 0 ? [0.08, 1, 0.35] : [1, 0.07, 0.04], 0.06, { power: 18, rot: [0, 0, -Math.PI / 2] });
    });
    for (const x of [8.2, 10.4]) { b.add(box(0.1, 0.34, 1.9, 0.02, { tz: 1.15 }), { tint: dusk, at: [x, -0.42, 0.7] }); b.with(pose(x, -0.72, 0.5), () => missile(b, 2.9, 0.14, { tint: chalk, band: saffron })); }

    // Boom fin, rising to carry the shared tailplane.
    const fin = wing([{ o: [X, 0.95, 7.7], chord: 4.9, t: 0.3 }, { o: [X, 3.5, 9.9], chord: 3.0, t: 0.2 }, { o: [X, 4.5, 10.8], chord: 2.1, t: 0.12 }], { up: [1, 0, 0], seed: 61, cuts: [2.2, 2.9], paint: (j, p) => (j === 4 ? { tint: steel, metal: 1 } : p > 2.2 && p < 2.9 ? { tint: saffron } : null) });
    b.add(fin.part(), { wear: 1 }); for (const j of [2, 6]) plates(b, fin, j, { p: [0.2, 2.1], rows: 1, len: [0.8, 1.2], gap: 0.04, h: [0.01, 0.022], tints: [bone, shade(bone, 0.93)], skip: 0, worn: true });
    letter(b, fin, 2, 0.45, 1.25, '31', 0.9, { tint: slate, turn: Math.PI, lift: 0.03 }); letter(b, fin, 6, 0.55, 1.25, '31', 0.9, { tint: slate, turn: 0, lift: 0.03 });
    b.add(wing([{ o: [X, -0.95, 8.6], chord: 2.6, t: 0.18 }, { o: [X + 0.15, -1.95, 10.0], chord: 1.2, t: 0.07 }], { up: [1, 0, 0], seed: 67 }).part(), { tint: chalk });
    beacon(b, X, 4.52, 12.4, [1, 0.95, 0.9], 0.05, { strobe: 0.2, power: 26 });
  });

  // Tailplane bridging both booms.
  const tail = wing([{ o: [-5.2, 3.35, 10.5], chord: 2.5, t: 0.24 }, { o: [0, 3.35, 10.2], chord: 2.8, t: 0.28 }, { o: [5.2, 3.35, 10.5], chord: 2.5, t: 0.24 }], { to: 0.7, seed: 71, chamfer: 0.015, cuts: [4.4, 6.0], paint: (j, p) => (j === 4 ? { tint: steel, metal: 1 } : p > 4.4 && p < 6.0 ? { tint: saffron } : j > 4 ? { tint: chalk } : null) });
  b.add(tail.part(), { wear: 1 }); plates(b, tail, 2, { p: [0.4, 10], rows: 1, len: [0.9, 1.4], gap: 0.04, h: [0.01, 0.022], tints: [bone, shade(bone, 0.93)], skip: 0.05, worn: true });
  b.mirror(() => b.add(box(4.9, 0.12, 0.72, 0.03, { tz: 0.6 }), { tint: chalk, at: [2.6, 3.34, 12.5], rot: [0.04, 0.035, 0] }));
  b.with(pose(0, 1.42, 1.6), () => { b.add(box(0.7, 0.24, 1.5, 0.05, { tz: 0.7, sz: 0.2 }), { tint: bone, at: [0, 0.06, 0] }); b.add(box(0.5, 0.13, 0.05, 0.01), { mat: 'mech', tint: ink, at: [0, 0.08, -0.72] }); });
}

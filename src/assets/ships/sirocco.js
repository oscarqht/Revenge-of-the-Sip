import { ALLY, shade } from '../core/palette.js';
import { Loft, at, oct, round } from '../core/loft.js';
import { box, cylinder, lathe, prism, tube } from '../core/parts.js';
import { pose } from '../core/builder.js';
import { beacon, chevrons, glow, greebles, greebleStrip, hatch, letter, missile, nozzle, plates, strip, thruster, vent } from '../core/fittings.js';
import { barrel, canopy, cockpit, hoop, wing } from '../core/shapes.js';

const { bone, chalk, saffron, slate, dusk, steel, gun, ink } = ALLY;

/** Player strike fighter: wings raked forward to long tip guns, twin engines, canted tails. */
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
      if (z > -6.85 && z < -6.3) return { tint: saffron };
      if (j === 2 && z < -4.7) return { tint: slate, gloss: 0.34 };
      if (j === 5 || j === 6 || j === 7) return { tint: chalk };
      if (z > 1.9 && z < 2.5) return { tint: saffron };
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
  b.add(glass.part(), { mat: 'glass', tint: [0.62, 0.40, 0.16] });
  hoop(b, 0.7, 0.605, 0.37, -3.4, 0.03, { tint: slate }); hoop(b, 0.655, 0.635, 0.37, -1.95, 0.045, { tint: bone });
  b.mirror(() => b.add(box(0.12, 0.075, 2.98, 0.02), { tint: slate, at: [0.755, 0.385, -3.2], rot: [0, -0.055, 0] }));
  b.with(pose(0, 0.02, -2.62), () => cockpit(b, { trim: saffron }));
  b.socket('pilot', 0, 0.09, -2.62);

  // Dorsal spine with an open service trench.
  b.mirror(() => {
    b.add(box(0.15, 0.2, 5.6, 0.03, { tz: 0.94, wear: true }), { tint: bone, at: [0.33, 1.03, 1.15], rot: [0.035, 0, 0] });
    b.add(box(0.1, 0.1, 1.2, 0.02), { tint: saffron, at: [0.33, 1.16, -0.6], rot: [0.035, 0, 0] });
  });
  b.with(pose(0, 0.99, 1.35, 0.035), () => greebles(b, 0.5, 5.0, { h: 0.17, cell: 0.24, soot: 0.2 }));
  b.with(pose(0, 1.02, -1.2), () => { b.add(box(0.5, 0.26, 0.9, 0.05, { tz: 0.7, sz: 0.12, fy: 0.96 }), { tint: bone, at: [0, 0.1, 0] }); b.add(box(0.4, 0.15, 0.05, 0.01), { mat: 'mech', tint: ink, at: [0, 0.1, -0.46] }); });
  b.with(pose(0, 1.13, 3.9), () => { b.add(prism([[-0.5, 0], [0.45, 0], [0.55, 0.42], [0.2, 0.46]], 0.035, 0.008), { tint: slate, rot: [0, -Math.PI / 2, 0] }); });
  beacon(b, 0, 1.18, 2.9, [1, 0.95, 0.9], 0.045, { strobe: 0.2, power: 30 });

  b.mirror((_, side) => {
    // Engine nacelle: one skin from the duct, round the intake lip and back to the nozzle.
    const X = 1.95, Y = -0.04, r = (z, w, h = w, o = {}) => at(z, round(w, h, h, 32, 0.62), { ...o, o: [X, Y, z] });
    const pod = new Loft([r(0.3, 0.52), r(-1.75, 0.7, 0.72, { rake: -0.34 }), r(-1.9, 0.75, 0.77, { rake: -0.34 }), r(-1.8, 0.82, 0.84, { rake: -0.34 }), r(-1.2, 0.88, 0.9, { rake: -0.2 }), r(0.4, 0.92, 0.93), r(3.6, 0.92, 0.92), r(5.4, 0.86, 0.86), r(6.05, 0.78, 0.78)], {
      smooth: true, caps: [false, false], seed: 11, cuts: [-0.5, 4.3, 4.75],
      paint: (j, z, i) => (i < 2 ? { tint: [0.05, 0.052, 0.058], soot: 0.3 } : i === 2 ? { tint: steel, metal: 1 } : z > 4.3 && z < 4.75 ? { tint: saffron } : z > 5.4 ? { tint: steel, metal: 0.85, soot: 0.12 } : j > 16 && j < 32 ? { tint: chalk, soot: z > 3 ? 0.15 : 0 } : { tint: bone, soot: z > 4.7 ? 0.08 : 0 }),
    });
    b.add(pod.part());
    for (const [z0, z1, w] of [[0.15, 1.7, 0.955], [1.78, 3.5, 0.962]]) b.add(new Loft([r(z0, w - 0.03), r(z0 + 0.03, w), r(z1 - 0.03, w), r(z1, w - 0.03)], { smooth: true, caps: [false, false], seed: 21 + z1 }).part(), { tint: z0 > 1 ? bone : shade(bone, 0.94) });
    b.add(lathe([[0.0001, 0.1], [0.56, 0.1]], 28), { mat: 'mech', tint: [0.12, 0.12, 0.13], metal: 0.8, at: [X, Y, 0] });
    for (let k = 0; k < 16; k++) b.with(pose(X, Y, 0.02, 0, 0, (k / 16) * Math.PI * 2), () => b.add(box(0.05, 0.46, 0.012, 0), { mat: 'mech', tint: [0.34, 0.34, 0.35], metal: 1, at: [0, 0.3, 0], rot: [0, 0.6, 0] }));
    b.add(cylinder(0.14, 0.3, 16), { mat: 'mech', tint: slate, at: [X, Y, -0.05] });
    glow(b, lathe([[0.17, 0.09], [0.21, 0.09]], 28), [0.4, 0.7, 1], 1.5, { at: [X, Y, 0] });
    b.with(pose(X, Y, 6.05), () => nozzle(b, 0.68, { petals: 18, power: 9, plume: 7.5 }));
    b.socket(side > 0 ? 'engineR' : 'engineL', X, Y, 6.8);
    b.with(pose(X, Y + 0.95, -0.35, 0.02), () => vent(b, 0.6, 0.7, { tint: bone, n: 7 }));
    b.with(pose(X, Y + 0.965, 2.55), () => { hatch(b, 0.55, 0.8, { tint: shade(bone, 0.93) }); });
    b.with(pose(X, Y - 0.95, 1.2, Math.PI), () => { b.add(box(0.7, 0.03, 1.9, 0.01), { tint: chalk }); b.add(box(0.03, 0.045, 1.8, 0), { tint: ink }); });
    b.with(pose(X + 0.93, Y + 0.06, 0.95, 0, 0, -Math.PI / 2), () => greebles(b, 0.34, 1.3, { h: 0.07, cell: 0.2 }));

    // Fairing that carries the fuselage into the nacelle.
    b.add(new Loft([at(-1.2, oct(0.5, 0.3, 0.3), { o: [1.0, 0.02, -1.2] }), at(0.2, oct(0.62, 0.52, 0.5), { o: [1.15, 0.06, 0.2] }), at(4.6, oct(0.6, 0.44, 0.42), { o: [1.1, 0.02, 4.6] }), at(5.9, oct(0.4, 0.2, 0.2), { o: [1.0, 0, 5.9] })], { chamfer: 0.03, seed: 31 }).part(), { tint: shade(bone, 0.92) });

    // Forward-raked main wing with separate flaps.
    const ends = [{ o: [2.45, -0.02, 0.55], chord: 4.35, t: 0.4 }, { o: [4.6, -0.2, -0.88], chord: 3.08, t: 0.27 }, { o: [6.72, -0.4, -2.3], chord: 1.85, t: 0.16 }], span = 5.17;
    const main = wing(ends, { to: 0.77, seed: 41, cuts: [0.5, 1.5, 3.0, 3.55, 4.72], paint: (j, p) => (j === 4 ? { tint: steel, metal: 1 } : p > 3.0 && p < 3.55 ? { tint: saffron } : p > 4.72 ? { tint: slate } : j > 4 ? { tint: chalk } : null) });
    b.add(main.part(), { wear: 1 });
    plates(b, main, 2, { p: [0.62, 2.92], rows: 2, len: [0.6, 1.1], gap: 0.035, h: [0.012, 0.028], tints: [bone, bone, shade(bone, 0.9)], skip: 0.1, worn: true });
    plates(b, main, 2, { p: [3.62, 4.66], rows: 1, len: [0.45, 0.6], gap: 0.035, h: [0.012, 0.022], tint: bone, skip: 0, worn: true });
    plates(b, main, 6, { p: [0.5, 4.6], rows: 2, len: [0.6, 1.2], gap: 0.04, h: [0.012, 0.03], tints: [chalk, dusk], skip: 0.2, worn: true });
    const chordAt = (p) => { const f = Math.min(1, p / span) * 2, i = Math.min(1, Math.floor(f)), A = ends[i], B = ends[i + 1], t = f - i; return { o: A.o.map((v, q) => v + (B.o[q] - v) * t), c: A.chord + (B.chord - A.chord) * t, h: A.t + (B.t - A.t) * t }; };
    for (const [p0, p1, droop] of [[0.5, 1.75, 0.03], [1.8, 3.2, 0.045], [3.25, 4.6, 0.02]]) {
      const flap = new Loft([p0, p1].map((p) => { const { o, c, h } = chordAt(p); return { p, o: [o[0], o[1] - droop, o[2] + c * 0.785], ax: [0, -droop * 3, 1], ay: [0, 1, droop * 3], poly: [[c * 0.215, -h * 0.05], [c * 0.215, h * 0.05], [c * 0.03, h * 0.26], [0, h * 0.18], [0, -h * 0.18], [c * 0.03, -h * 0.26]] }; }), { chamfer: 0.008, seed: 47 + p0 * 10 });
      b.add(flap.part(), { tint: p0 > 3 ? saffron : chalk });
    }
    for (const p of [1.77, 3.22]) b.with(main.frame(2, 0.05, p, 0), () => b.add(box(0.07, 0.07, 0.5, 0.02), { tint: chalk }));

    // Under-wing rails and missiles.
    for (const [x, y, z, l] of [[3.55, -0.36, 0.9, 2.7], [4.75, -0.48, 0.05, 2.3]]) {
      b.add(box(0.09, 0.3, l * 0.52, 0.02, { tz: 1.15 }), { tint: dusk, at: [x, y, z + 0.1] });
      b.with(pose(x, y - 0.29, z), () => missile(b, l, 0.125, { tint: chalk, band: saffron }));
    }

    // Tip gun: the ship's longest line, pointing forward.
    b.with(pose(6.86, -0.41, -1.5), () => {
      b.add(new Loft([at(-1.7, round(0.12, 0.13, 0.13, 20)), at(-1.45, round(0.21, 0.24, 0.24, 20, 0.8)), at(0.9, round(0.25, 0.29, 0.29, 20, 0.7)), at(1.9, round(0.18, 0.2, 0.2, 20, 0.8)), at(2.2, round(0.08, 0.09, 0.09, 20))], { smooth: true, seed: 51, cuts: [-0.9, -0.55], paint: (j, z) => (z > -0.9 && z < -0.55 ? { tint: saffron } : z < -1.4 ? { tint: gun, metal: 1 } : null) }).part());
      b.with(pose(0, 0, -1.6), () => barrel(b, 2.9, 0.062));
      b.socket(side > 0 ? 'gunR' : 'gunL', 0, 0, -4.5);
      b.with(pose(0, 0.27, 0.35), () => greebles(b, 0.2, 0.9, { h: 0.07, cell: 0.15 }));
      beacon(b, 0.24, 0, 0.6, side > 0 ? [0.08, 1, 0.35] : [1, 0.07, 0.04], 0.05, { power: 18, rot: [0, 0, -Math.PI / 2] });
    });

    // Canted tail and ventral strake.
    const d = [Math.sin(0.5), Math.cos(0.5)], ay = [d[1], -d[0], 0];
    const fin = wing([{ o: [2.05, 0.7, 3.15], chord: 3.0, t: 0.2 }, { o: [2.05 + d[0] * 2.45, 0.7 + d[1] * 2.45, 5.25], chord: 1.5, t: 0.08 }], { up: ay, seed: 61, cuts: [1.9, 2.75], paint: (j, p) => (j === 4 ? { tint: steel, metal: 1 } : p > 1.9 && p < 2.75 ? { tint: saffron } : null) });
    b.add(fin.part());
    letter(b, fin, 2, 0.42, 1.28, '07', 0.62, { tint: slate, turn: Math.PI, lift: 0.006 });
    letter(b, fin, 6, 0.58, 1.28, '07', 0.62, { tint: slate, turn: 0, lift: 0.006 });
    b.add(wing([{ o: [2.2, -0.8, 3.7], chord: 1.7, t: 0.12 }, { o: [2.62, -1.5, 4.7], chord: 0.8, t: 0.05 }], { up: [0.86, 0.51, 0], seed: 67 }).part(), { tint: chalk });

    // Foreplane.
    b.add(wing([{ o: [0.66, 0.04, -5.5], chord: 1.25, t: 0.11 }, { o: [2.0, 0.2, -4.75], chord: 0.55, t: 0.045 }], { seed: 71, cuts: [1.1], paint: (j, p) => (j === 4 ? { tint: steel, metal: 1 } : p > 1.1 ? { tint: saffron } : null) }).part());
    b.add(cylinder(0.11, 0.3, 14), { mat: 'mech', tint: gun, metal: 1, at: [0.72, 0.06, -4.95], rot: [0, Math.PI / 2, 0] });
    letter(b, body, 0, 0.62, -5.35, '07', 0.26, { tint: slate, turn: Math.PI / 2 });
    strip(b, body, 0, 0.74, -3.05, 0.85, 0.05); strip(b, fin, 2, 0.8, 0.75, 0.7, 0.045); strip(b, fin, 6, 0.2, 0.75, 0.7, 0.045);
    chevrons(b, body, 0, 0.32, -2.6, 3, 0.15, ALLY.red); letter(b, body, 0, 0.42, -3.75, 'SIROCCO', 0.095, { tint: slate, turn: Math.PI / 2 });
    b.with(pose(1.95, 0.93, -1.0, 0.07), () => { for (const q of [0, 1, 2]) b.add(box(0.05, 0.004, 0.3, 0), { tint: ALLY.red, at: [(q - 1) * 0.2, 0.006, 0], rot: [0, 0.5, 0] }); });
    b.with(body.frame(0, 0.5, 0.2, 0), () => greebles(b, 0.25, 1.4, { h: 0.05, cell: 0.2 }));
  });
  b.with(pose(0, -0.02, 6.7), () => { b.add(cylinder(0.2, 0.3, 16), { mat: 'mech', tint: gun, metal: 1 }); glow(b, lathe([[0.13, 0.16], [0.0001, 0.17]], 16), ALLY.exhaust, 6); });
  greebleStrip(b, body, 2, { p: [3.9, 5.9], s: [0.1, 0.9], h: 0.12, cell: 0.24, soot: 0.3 });
}

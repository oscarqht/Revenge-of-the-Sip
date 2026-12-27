import { ALLY, GREYS, shade } from '../core/palette.js';
import { Loft, at, oct } from '../core/loft.js';
import { box, card, cylinder, glyphs, hexa, lathe, prism } from '../core/parts.js';
import { pose } from '../core/builder.js';
import { beacon, glow, greebles, greebleStrip, letter, mast, nozzle, plates, turret, vent } from '../core/fittings.js';
import { tier, wheelhouse } from '../core/shapes.js';

const { bone, chalk, saffron, slate, dusk, gun, lamp, red } = ALLY;
const PIT = [0.045, 0.047, 0.052];

/** Hull outline: 0 side, 1 shoulder, 2 deck, 3 shoulder, 4 side, 5 belt, 6 bilge, 7 keel, 8 bilge, 9 belt. */
const form = (w, t, k) => [[w, -0.22 * k], [w, 0.62 * t], [w * 0.8, t], [-w * 0.8, t], [-w, 0.62 * t], [-w, -0.22 * k], [-w * 0.97, -0.33 * k], [-w * 0.42, -k], [w * 0.42, -k], [w * 0.97, -0.33 * k]];

/** A fighter at deck scale: the Sirocco's outline in a few blocks. */
function parked(b, tone) {
  b.add(box(2, 1.5, 13.5, 0.3, { fx: 0.3, fy: 0.4, tx: 0.7 }), { tint: tone, at: [0, 1.5, -0.6] }); b.add(box(0.4, 1.7, 0.6, 0), { mat: 'mech', tint: gun, metal: 0.8, at: [0, 0.4, -4.4] });
  b.mirror(() => { b.add(box(1.7, 1.6, 8, 0.3, { tx: 0.8 }), { tint: tone, at: [1.95, 1.4, 2.2] }); b.add(box(0.5, 1.5, 0.9, 0), { mat: 'mech', tint: gun, metal: 0.8, at: [1.95, 0.3, 3.4] }); b.add(hexa([[2.4, 1.1, 0.6], [6.9, 1.0, -2.2], [2.4, 1.5, 0.6], [6.9, 1.2, -2.2], [2.4, 1.1, 5], [6.9, 1.0, -0.4], [2.4, 1.5, 5], [6.9, 1.2, -0.4]], 0), { tint: tone }); b.add(box(0.5, 0.5, 5.4, 0), { tint: saffron, at: [6.9, 1.1, -2.6] }); });
}

/** Allied fleet carrier: two hulls under one flight deck, with a hangar tunnel open from bow to stern between them. */
export function harmattan(b) {
  b.tint = bone;
  const H = 142;
  b.mirror((_, side) => {
    // One hull of the pair.
    const hull = new Loft([
      at(-560, form(5, 16, 20), { o: [H, 6, -560], rake: -0.9 }), at(-520, form(21, 30, 42), { o: [H, 3, -520], rake: -0.6 }), at(-430, form(40, 44, 66), { o: [H, 0, -430], rake: -0.25 }), at(-300, form(52, 52, 78), { o: [H, 0, -300] }),
      at(60, form(58, 54, 84), { o: [H, 0, 60] }), at(360, form(56, 54, 78), { o: [H, 0, 360] }), at(480, form(48, 48, 64), { o: [H, 0, 480] }), at(528, form(41, 40, 52), { o: [H, 0, 528] }),
    ], {
      chamfer: 1.4, seed: 9, cuts: [-490, -460, -370, -140, 210, 430],
      paint: (j, z) => {
        if (j === 5 || j === 9) return { tint: saffron }; if (j >= 6 && j <= 8) return { tint: slate, windows: 0.45 }; if (z > -490 && z < -460) return { tint: saffron };
        return j === 2 ? { tint: dusk } : { tint: j === 1 || j === 3 ? chalk : bone, windows: z > -430 && z < 470 ? 1 : 0.3, soot: z > 480 ? 0.35 : 0 };
      },
    });
    b.add(hull.part());
    for (const j of [0, 4]) {
      for (const [p0, p1] of [[-428, -330], [-120, 40], [220, 300], [400, 500]]) plates(b, hull, j, { p: [p0, p1], rows: [0, 0.3, 1], s: [0.03, 0.97], len: [22, 52], gap: 2, h: [1.4, 3.6], tints: [bone, shade(bone, 0.9), chalk], skip: 0.1, bevel: 0.6, windows: 0.5 });
      plates(b, hull, j, { p: [-326, -124], rows: 1, s: [0.78, 0.98], len: [22, 50], gap: 2, h: [1.4, 3.2], tints: [bone, chalk], skip: 0.1, bevel: 0.6 }); greebleStrip(b, hull, j, { p: [50, 210], s: [0.62, 0.92], h: 4, cell: 8, soot: 0.08, follow: true });
    }
    for (const j of [1, 3]) plates(b, hull, j, { p: [-426, 500], rows: 1, s: [0.08, 0.92], len: [26, 60], gap: 2, h: [1.2, 3], tints: [bone, chalk, chalk], skip: 0.2, bevel: 0.5 });
    for (const j of [6, 8]) plates(b, hull, j, { p: [-420, 505], rows: 2, s: [0.05, 0.95], len: [30, 74], gap: 2.4, h: [1, 3], tints: [slate, dusk], skip: 0.18, bevel: 0.5, windows: 0.3 });
    greebleStrip(b, hull, 7, { p: [-425, 510], s: [0.12, 0.88], h: 7, cell: 12, soot: 0.12, follow: true });
    letter(b, hull, 0, 0.5, -222, 'CV-9', 34, { tint: slate, turn: Math.PI / 2, lift: 0.3 }); letter(b, hull, 0, 0.86, 332, 'HARMATTAN', 9.6, { tint: slate, turn: Math.PI / 2, lift: 0.3 });

    // Foredeck of the bow: guns stepping down toward the stem.
    plates(b, hull, 2, { p: [-515, -405], rows: 3, s: [0.05, 0.95], len: [16, 34], gap: 1.6, h: [0.6, 1.6], tints: [dusk, slate, shade(dusk, 1.3)], skip: 0.1 });
    for (const [z, y, s] of [[-505, 34, 15], [-466, 42, 19], [-424, 47, 19]]) b.with(pose(H, y, z), () => { b.add(cylinder(s * 0.8, 6, 28, 0.6), { tint: chalk, rot: [Math.PI / 2, 0, 0] }); b.with(pose(0, 3, 0), () => turret(b, s, { tint: bone, accent: saffron, pitch: 0.08 })); });
    b.add(new Loft([at(-604, oct(0.8, 0.8, 0.8)), at(-540, oct(2.4, 2.4, 2.4))].map((s) => ({ ...s, o: [H, 20, s.p] })), { chamfer: 0.2 }).part(), { mat: 'mech', tint: ALLY.steel, metal: 1 });

    // Launch tubes along the flank: lit hexagonal mouths angled forward.
    for (let k = 0; k < 12; k++) b.with(hull.frame(0, 0.36, -104 + k * 27, 0), () => b.with(pose(0, 2.4, 0, 0.0, 0, 0), () => {
      const hex = (r) => Array.from({ length: 6 }, (_v, q) => [Math.cos((q * Math.PI) / 3) * r, Math.sin((q * Math.PI) / 3) * r]);
      b.add(prism(hex(10.5), 7, 1, { wear: true }), { tint: k % 4 === 1 ? saffron : chalk, rot: [Math.PI / 2, 0, 0] }); b.add(prism(hex(7.6), 7.6, 0.3), { mat: 'mech', tint: PIT, metal: 0.4, rot: [Math.PI / 2, 0, 0] });
      glow(b, card(9.2, 1.5), lamp, 4.5, { at: [0, 4.0, 3.4] }); glow(b, card(9.2, 1.5), lamp, 4.5, { at: [0, 4.0, -3.4] });
    }));
    for (let k = 0; k < 8; k++) b.with(hull.frame(1, 0.5, -380 + k * 118, 2), () => turret(b, 7.5, { tint: bone, accent: saffron, pitch: 0.12, yaw: 0.35 }));
    for (let k = 0; k < 9; k++) b.with(hull.frame(8, 0.4, -390 + k * 104, 1), () => turret(b, 6, { tint: chalk, pitch: 0.15 }));
    beacon(b, H + 52.4, 10, -290, side > 0 ? [0.08, 1, 0.35] : [1, 0.07, 0.04], 2.4, { power: 16, rot: [0, 0, -Math.PI / 2] }); beacon(b, H, 37.8, -487, [1, 0.95, 0.9], 1.6, { strobe: 0.2, power: 24 });

    // Main engines, three to a hull.
    b.add(box(84, 84, 14, 2, { tx: 0.9 }), { mat: 'mech', tint: gun, metal: 0.8, at: [H, -4, 525] });
    b.with(pose(H, 12, 528), () => nozzle(b, 25, { petals: 28, power: 10, plume: 6.5 })); for (const x of [-22, 22]) b.with(pose(H + x, -31, 526), () => nozzle(b, 14.5, { petals: 22, power: 9, plume: 6.5 }));
    b.socket(side > 0 ? 'engineR' : 'engineL', H, 12, 556);
  });

  // Flight deck: a notched bow, plated in dark grip panels.
  const deck = new Loft([at(-392, oct(176, 7, 9, { side: 0.3, deck: 0.985, floor: 0.96 }), { y: 65 }), at(-372, oct(204, 7, 11, { side: 0.3, deck: 0.985, floor: 0.96 }), { y: 65 }), at(400, oct(208, 7, 11, { side: 0.3, deck: 0.985, floor: 0.96 }), { y: 65 }), at(446, oct(186, 7, 9, { side: 0.3, deck: 0.985, floor: 0.96 }), { y: 65 })], {
    chamfer: 0.8, seed: 15, cuts: [-340, -200, 0, 200, 330], paint: (j) => (j === 2 ? { tint: slate, gloss: 0.4 } : j === 6 ? { tint: dusk, windows: 0.3 } : { tint: j === 0 || j === 4 ? saffron : chalk }),
  });
  b.add(deck.part(), { wear: 1 });
  plates(b, deck, 2, { p: [-370, 440], rows: 11, s: [0.01, 0.99], len: [34, 78], gap: 1.6, h: [0.25, 0.7], tints: [slate, shade(slate, 1.35), shade(dusk, 0.8)], skip: 0.06, jitter: 0.16 });
  for (const j of [0, 4]) for (let k = 0; k < 11; k++) b.with(deck.frame(j, 0.5, -350 + k * 74, 0), () => { b.add(box(8, 3, 34, 0.5), { tint: chalk }); b.with(pose(0, 1.6, 0), () => greebles(b, 6, 28, { h: 4, cell: 6 })); });
  const top = 72.8; // walking surface
  b.mirror((_, side) => {
    // Two lit runways, one over each hull.
    const X = 118; for (const e of [-24, 24]) b.add(card(2.2, 760), { tint: bone, at: [X + e, top, 22] }); for (let k = 0; k < 19; k++) b.add(card(1.6, 20), { tint: saffron, at: [X, top, -340 + k * 40] });
    for (let k = 0; k < 64; k++) for (const e of [-27, 27]) glow(b, box(1.5, 0.7, 1.5, 0), k < 6 ? [1, 0.25, 0.1] : lamp, 7, { at: [X + e, top + 0.2, -350 + k * 12] });
    for (let k = 0; k < 9; k++) b.with(pose(X, top + 0.02, 330 - k * 10), () => b.mirror(() => b.add(prism([[0, 0], [11, 9], [11, 13], [0, 4]], 0.01, 0), { tint: k % 2 ? saffron : bone, rot: [-Math.PI / 2, 0, 0] })));
    // Elevators and jet screens.
    for (const z of [-150, 60, 250]) { b.add(box(34, 1, 30, 0.3), { tint: shade(dusk, 1.1), at: [172, top, z] }); for (const [w, l, x, y] of [[36, 1.4, 0, -15.6], [36, 1.4, 0, 15.6], [1.4, 30, -17.6, 0], [1.4, 30, 17.6, 0]]) b.add(card(w, l), { tint: saffron, at: [172 + x, top + 0.62, z + y] }); }
    for (const z of [-290, -232]) b.add(box(44, 1.1, 12, 0.3), { tint: chalk, at: [X, top + 4, z], rot: [-0.85, 0, 0] });
    // Fighters lined up between launches.
    for (let k = 0; k < 14; k++) b.with(pose(66 + (k % 2) * 21, top + 0.1, -330 + Math.floor(k / 2) * 24, 0, side > 0 ? 0.35 : 0.35, 0), () => parked(b, k % 5 === 3 ? chalk : bone)); for (let k = 0; k < 6; k++) b.with(pose(172, top + 0.1, -320 + k * 22, 0, -0.5, 0), () => parked(b, bone));
    // Inner hangar wall, lit from bow to stern.
    for (let k = 0; k < 9; k++) { const z = -330 + k * 84; b.add(box(5, 86, 60, 0.8), { mat: 'mech', tint: PIT, metal: 0.4, at: [86, 4, z] }); for (const y of [-22, 6, 34]) { b.add(box(9, 2.4, 62, 0.5), { tint: chalk, at: [84, y - 12, z] }); for (let q = 0; q < 6; q++) glow(b, box(0.8, 2.2, 6.4, 0), q % 3 ? lamp : [0.7, 0.86, 1], 3.4, { at: [83.1, y + 6, z - 25 + q * 10] }); } b.add(box(12, 104, 9, 1.2, { wear: true }), { tint: k % 3 === 1 ? saffron : bone, at: [85, 4, z + 42] }); }
  });

  // Tunnel frames and the keel gallery that ties the hulls together.
  for (let k = 0; k < 9; k++) { const z = -288 + k * 84; b.add(box(172, 9, 11, 1.4, { wear: true }), { tint: bone, at: [0, 50, z] }); b.add(box(168, 11, 13, 1.6, { wear: true }), { tint: slate, windows: 0.8, at: [0, -46, z] }); for (let q = 0; q < 8; q++) glow(b, box(8, 1.2, 2.4, 0), lamp, 5, { at: [-63 + q * 18, 45, z] }); }
  b.add(box(30, 14, 700, 2, { wear: true }), { tint: dusk, windows: 1, at: [0, -52, 40] }); b.with(pose(0, -59, 40, Math.PI), () => greebles(b, 26, 660, { h: 8, cell: 13, soot: 0.1 }));
  b.with(pose(0, 55.5, 30, Math.PI), () => { for (let k = 0; k < 4; k++) b.with(pose(0, 0, -270 + k * 180), () => greebles(b, 120, 60, { h: 7, cell: 14 })); });

  // Command island on the centreline, aft, stepped like a harbour wall.
  tier(b, { x: 0, y: 72, z: 268, w: 74, h: 26, l: 190, tint: bone, tz: 0.92 }); tier(b, { x: 0, y: 97, z: 256, w: 56, h: 24, l: 140, tint: chalk }); tier(b, { x: 0, y: 120, z: 240, w: 42, h: 22, l: 92, tint: bone });
  b.with(pose(0, 141, 214), () => {
    wheelhouse(b, { at: [0, 8.5, 0], w: 84, h: 17, l: 36, bevel: 1.6, tx: 0.95, tz: 0.8, sz: 2.4, tint: bone, from: 7, tall: 5, front: 30, side: 11, lamp }); b.add(box(87, 2.2, 39, 0.6), { tint: saffron, at: [0, 1.4, 0] });
    b.add(box(52, 8, 24, 1.2, { tx: 0.8, tz: 0.75 }), { tint: chalk, at: [0, 20.5, 4] }); b.with(pose(0, 24.4, 4), () => greebles(b, 38, 16, { h: 5, cell: 5 }));
  });
  b.with(pose(0, 164, 240), () => {
    b.add(box(20, 38, 30, 1.8, { tx: 0.55, tz: 0.55, sz: 3, wear: true }), { tint: bone, at: [0, 18, 0], windows: 0.8 }); b.with(pose(0, 37, 3), () => mast(b, 74, { r: 0.8, arms: 5, tip: [1, 0.12, 0.06], spread: 0.2 })); for (const s of [-1, 1]) { b.add(box(1.6, 21, 32, 0.5), { tint: slate, at: [s * 15.5, 22, 1.5], rot: [0, 0, s * -0.2] }); for (const y of [16, 28]) for (const z of [-5, 8]) b.add(box(11, 1.5, 1.8, 0.3), { mat: 'mech', tint: GREYS[1], metal: 0.8, at: [s * 10.5, y, z] }); }
  });
  b.mirror(() => {
    b.with(pose(18, 142, 268), () => { b.add(cylinder(6, 8, 24, 0.8), { tint: chalk, rot: [Math.PI / 2, 0, 0], at: [0, 3, 0] }); b.add(lathe([[0.0001, -1.6], [8, 0.4], [14, 4.6], [14.8, 4.6], [8.6, -0.6], [0.0001, -3]], 32, { crease: 0.6 }), { tint: chalk, at: [0, 13.5, 0], rot: [-0.55, 0.6, 0] }); });
    for (const z of [300, 328]) b.with(pose(17, 97, z), () => vent(b, 20, 22, { tint: chalk, n: 8, h: 1.6, heat: [1, 0.42, 0.14] })); b.with(pose(0, 98, 0), () => {});
    for (const z of [196, 330]) b.with(pose(44, 73, z), () => turret(b, 11, { tint: bone, accent: saffron, pitch: 0.14, yaw: z > 300 ? 2.6 : -0.5 }));
  });
  const g = glyphs('9', 92, 0.17); g.t = g.t.map(() => 0); b.add(g, { tint: bone, at: [0, top + 0.1, -262], gloss: 0.4 }); beacon(b, 0, 98, 352, red, 2, { power: 18, strobe: 0.3 });
  b.add(box(200, 40, 12, 2), { mat: 'mech', tint: GREYS[2], metal: 0.7, at: [0, -26, 420] }); for (const x of [-46, 0, 46]) b.with(pose(x, -26, 426), () => nozzle(b, 13, { petals: 20, power: 8, plume: 6 }));
}

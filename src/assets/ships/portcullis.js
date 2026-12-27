import { EMBERS, FOE, shade } from '../core/palette.js';
import { Loft, at, oct } from '../core/loft.js';
import { box, card, cylinder, hexa } from '../core/parts.js';
import { pose } from '../core/builder.js';
import { beacon, glow, greebles, greebleStrip, mast, nozzle, plates, turret } from '../core/fittings.js';
import { tier, wheelhouse, windowBand } from '../core/shapes.js';

const { oxide, gun, ember, exhaust, lamp, bronze } = FOE;
const iron = shade(FOE.iron, 1.2), plate = shade(FOE.plate, 1.2), soot = shade(FOE.soot, 1.2);
const DARK = [0.065, 0.06, 0.062], LINING = [0.13, 0.075, 0.05], BELL = [0.2, 0.19, 0.185];

/** One racked drone, true to size: a spiked mote with a lit eye. */
function drone(b) {
  const s = 0.85; b.add(box(s * 2, s * 2, s * 2.2, 0.3), { tint: iron });
  const spike = (x, y, z, r) => { const l = Math.hypot(x, y, z), d = [x / l, y / l, z / l], u = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], a = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], c = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]]; b.add(hexa(Array.from({ length: 8 }, (_, k) => { const e = k & 4 ? 0.06 : r, p = k & 1 ? 1 : -1, q = k & 2 ? 1 : -1; return [0, 1, 2].map((v) => (k & 4 ? [x, y, z][v] : d[v] * 0.5) + a[v] * p * e + c[v] * q * e); }), 0), { tint: oxide }); };
  spike(0, 0, -4.3, 0.42); spike(0, 4.1, 1.7, 0.5); spike(3.55, -2.05, 1.7, 0.5); spike(-3.55, -2.05, 1.7, 0.5); glow(b, card(0.9, 0.9), ember, 9, { at: [0, 0, -0.98], rot: [-Math.PI / 2, 0, 0] });
}

/** Enemy drone carrier: a castle gate on its side of the sky. Barred racks hang from the spine, full of waiting drones. */
export function portcullis(b) {
  b.tint = iron;
  const Y = 118, f = (w, t, k) => oct(w, t, k, { side: 0.3, keel: 0.34, deck: 0.42, floor: 0.5 });
  const spine = new Loft([at(-392, f(38, 40, 34), { y: Y }), at(-356, f(50, 52, 42), { y: Y }), at(-160, f(58, 58, 46), { y: Y }), at(80, f(61, 61, 48), { y: Y }), at(280, f(57, 57, 46), { y: Y }), at(356, f(46, 46, 38), { y: Y })], {
    chamfer: 1.5, seed: 7, cuts: [-270, -40, 180], paint: (j) => (j === 0 || j === 4 ? { tint: soot, windows: 1 } : j === 1 || j === 3 ? { tint: iron, windows: 0.6 } : j === 2 ? { tint: gun } : { tint: soot, windows: 0.6 }),
  });
  b.add(spine.part());
  for (let k = 0; k < 4; k++) greebleStrip(b, spine, 2, { p: [-376 + k * 182, -200 + k * 182], s: [0.08, 0.92], h: 9, cell: 16, tints: EMBERS, soot: 0.15, follow: true });
  for (const j of [0, 4]) {
    plates(b, spine, j, { p: [-386, 350], rows: [0, 0.32], s: [0.02, 0.98], len: [28, 66], gap: 2.8, h: [4, 8], draft: 1.1, tints: [plate, iron, shade(plate, 0.82)], skip: 0.05, bevel: 0.9, windows: 0.4 }); plates(b, spine, j, { p: [-386, 350], rows: [0.66, 1], s: [0.02, 0.98], len: [30, 70], gap: 2.8, h: [4, 9], draft: 1.1, tints: [plate, plate, oxide], skip: 0.05, bevel: 0.9, windows: 0.4 });
    for (let k = 0; k < 3; k++) greebleStrip(b, spine, j, { p: [-376 + k * 240, -146 + k * 240], s: [0.35, 0.63], h: 4.6, cell: 11, tints: EMBERS, soot: 0.1, follow: true });
  }
  for (const j of [1, 3]) plates(b, spine, j, { p: [-384, 348], rows: 3, s: [0.03, 0.97], len: [22, 58], gap: 2.6, h: [2, 6], draft: 1, tints: [oxide, plate, iron, iron], skip: 0.14, bevel: 0.7, windows: 0.3 });
  for (const j of [5, 7]) plates(b, spine, j, { p: [-384, 348], rows: 2, s: [0.04, 0.96], len: [24, 60], gap: 2.8, h: [2, 6], draft: 1, tints: [iron, plate], skip: 0.12, bevel: 0.7, windows: 0.3 });

  // The gate: nine barred frames, each bar ending in an armoured spike, tied by three rails.
  const Z0 = -318, STEP = 76, N = 9, TOP = 92, RAIL = [14, -70, -154], X = 40;
  b.mirror(() => {
    for (let k = 0; k < N; k++) {
      const z = Z0 + k * STEP, low = -196 - (k % 2) * 18 - (k === 4 ? 22 : 0), H = TOP - low, stops = [[0, 1.5], [0.1, 1.05], [0.72, 0.95], [0.8, 1.35], [0.86, 1.1], [1, 0.03]];
      const bar = new Loft(stops.map(([t, s]) => ({ p: t * H, o: [X, TOP - t * H, z], ax: [1, 0, 0], ay: [0, 0, 1], poly: oct(8.5 * s, 11.5 * s, 11.5 * s, { side: 0.5, keel: 0.5, deck: 0.5 }) })), { chamfer: 0.5, seed: 21 + k, paint: (j, p) => (p > H * 0.8 ? { tint: shade(FOE.steel, 0.8), metal: 0.9 } : { tint: j % 2 ? (k % 3 === 1 ? oxide : bronze) : iron, metal: j % 2 && k % 3 !== 1 ? 0.6 : 0, windows: j % 2 ? 0 : 0.7 }) });
      b.add(bar.part()); for (const j of [0, 4]) plates(b, bar, j, { p: [H * 0.12, H * 0.71], rows: 1, s: [0.08, 0.92], len: [14, 30], gap: 1.8, h: [0.8, 2.2], draft: 1, tints: [plate, iron, shade(plate, 0.8)], skip: 0.12, bevel: 0.4, windows: 0.4 }); for (const j of [2, 6]) greebleStrip(b, bar, j, { p: [H * 0.12, H * 0.7], s: [0.14, 0.86], h: 2.6, cell: 8.5, tints: EMBERS });
      for (let q = 0; q < 14; q++) glow(b, box(0.8, 9, 1.1, 0), ember, 4.6 * (1 - q / 24), { at: [X + 8.9, TOP - H * 0.16 - q * 15.5, z] }); b.socket(`spike${k}`, X, low, z);
    }
    for (const [i, y] of RAIL.entries()) {
      const rail = new Loft([at(Z0 - 26, oct(6, 6, 6), { o: [X, y, Z0 - 26] }), at(Z0 - 14, oct(8, 9, 9), { o: [X, y, Z0 - 14] }), at(Z0 + (N - 1) * STEP + 14, oct(8, 9, 9), { o: [X, y, Z0 + (N - 1) * STEP + 14] }), at(Z0 + (N - 1) * STEP + 26, oct(6, 6, 6), { o: [X, y, Z0 + (N - 1) * STEP + 26] })], { chamfer: 0.5, seed: 41 + i, paint: (j) => ({ tint: j % 2 ? oxide : iron, windows: j % 2 ? 0 : 0.8 }) });
      b.add(rail.part()); for (const j of [0, 4]) plates(b, rail, j, { p: [Z0 - 10, Z0 + (N - 1) * STEP + 10], rows: 1, s: [0.1, 0.9], len: [16, 34], gap: 1.8, h: [0.7, 1.8], draft: 1, tints: [plate, iron], skip: 0.2, bevel: 0.35 });
      for (let k = 0; k < N; k++) b.add(box(24, 25, 29, 2.6, { wear: true }), { tint: bronze, metal: 0.7, at: [X, y, Z0 + k * STEP] }); // knuckles where bar and rail cross
      for (let k = 0; k < 30; k++) glow(b, box(0.7, 1.4, 7, 0), lamp, 3.2, { at: [X + 8.4, y + 3, Z0 + 8 + k * 20] });
    }
    // Racks: two files of drones in every opening.
    for (let c = 0; c < N - 1; c++) for (const [i, top] of [[0, TOP - 10], [1, RAIL[0]], [2, RAIL[1]]]) {
      const z = Z0 + (c + 0.5) * STEP, bottom = RAIL[i]; if ((c * 3 + i) % 7 === 5) continue; // some have already launched
      for (const e of [0.3, 0.68]) { const y = top + (bottom - top) * e; b.add(box(9, 3, STEP - 20, 0.6), { mat: 'mech', tint: gun, metal: 0.8, at: [X, y + 7, z] }); for (let q = 0; q < 5; q++) { const dz = z - 21 + q * 10.5; b.add(box(1.1, 5, 1.1, 0), { mat: 'mech', tint: gun, metal: 0.8, at: [X, y + 3.4, dz] }); if (!b.r.chance(0.12)) b.with(pose(X, y - 0.6, dz, 0, Math.PI / 2, 0), () => drone(b)); } glow(b, box(7, 0.5, STEP - 26, 0), [1, 0.36, 0.12], 1.6, { at: [X, y + 5.3, z] }); }
    }
    for (let k = 0; k < 6; k++) b.with(spine.frame(1, 0.4, -330 + k * 122, 4), () => turret(b, 14, { tint: plate, accent: oxide, dark: DARK, pitch: 0.06, yaw: -0.45 + k * 0.1 })); for (let k = 0; k < 9; k++) b.with(spine.frame(7, 0.4, -350 + k * 82, 3), () => turret(b, 6.5, { tint: iron, dark: DARK, yaw: 0.4 }));
    // Gatehouse towers over the bow.
    tier(b, { x: 25, y: 168, z: -312, w: 34, h: 56, l: 62, tx: 0.86, tz: 0.86, tint: soot, windows: 1 }); tier(b, { x: 25, y: 222, z: -312, w: 27, h: 40, l: 48, tx: 0.88, tz: 0.88, tint: iron, windows: 1 }); b.add(box(33, 8, 54, 1.4, { wear: true }), { tint: bronze, metal: 0.75, at: [25, 264, -312] });
    for (const dz of [-20, 0, 20]) for (const dx of [-11, 11]) b.add(box(7, 10, 9, 1, { wear: true }), { tint: plate, at: [25 + dx, 272, -312 + dz] }); b.with(pose(25, 268, -312), () => mast(b, 52, { r: 0.6, arms: 3, tip: [1, 0.14, 0.05], spread: 0.12 }));
    windowBand(b, [13.4, 240, -334.95], [36.6, 240, -334.95], [0, 1, 0.072], [0, 0.072, -1], 9, { tint: [1, 0.55, 0.22], power: 3.8, h: 5 });
    b.with(spine.frame(0, 0.49, -384, 0), () => beacon(b, 0, 0.6, 0, [1, 0.12, 0.04], 2, { power: 18, strobe: 0.3 })); for (const [x, y, r] of [[25, 30, 15.5], [25, -14, 15.5]]) b.with(pose(x, Y + y, 350), () => nozzle(b, r, { petals: 22, color: exhaust, power: 10, plume: 6.5, lining: LINING, tint: BELL }));
    for (const y of RAIL) b.with(pose(X, y, Z0 + (N - 1) * STEP + 24), () => nozzle(b, 6.4, { petals: 16, color: exhaust, power: 9, plume: 7, lining: LINING, tint: BELL }));
  });
  // Ties across the gate, and the open launch lane down its middle.
  for (let k = 0; k < N; k++) for (const y of RAIL) { b.add(box(66, 8, 9, 1, { wear: true }), { tint: iron, windows: 0.5, at: [0, y, Z0 + k * STEP] }); glow(b, box(40, 0.7, 1.6, 0), lamp, 2.8, { at: [0, y - 4.4, Z0 + k * STEP] }); }
  b.add(box(40, 7, 640, 1.2), { mat: 'mech', tint: gun, metal: 0.7, at: [0, 70, -14] }); for (let k = 0; k < 44; k++) glow(b, box(24, 0.6, 2.6, 0), k % 2 ? ember : lamp, 3.2, { at: [0, 66.2, -326 + k * 14.5] });

  // Command keep at the stern.
  tier(b, { x: 0, y: 172, z: 236, w: 66, h: 40, l: 150, tx: 0.84, tz: 0.88, tint: soot, windows: 1 }); tier(b, { x: 0, y: 210, z: 232, w: 46, h: 42, l: 98, tx: 0.8, tz: 0.82, tint: iron, windows: 1 }); tier(b, { x: 0, y: 250, z: 228, w: 30, h: 36, l: 58, tx: 0.78, tz: 0.78, tint: soot, windows: 1 });
  wheelhouse(b, { at: [0, 290, 226], w: 42, h: 11, l: 48, bevel: 1.6, tx: 0.92, tz: 0.86, tint: plate, from: 2.5, tall: 4, front: 16, side: 18, lamp: [1, 0.58, 0.25], power: 4.2 });
  b.with(pose(0, 295.5, 228), () => { greebles(b, 30, 34, { h: 6, cell: 6, tints: EMBERS }); mast(b, 70, { r: 0.8, arms: 6, tip: [1, 0.14, 0.05], spread: 0.12 }); });
  for (const y of [212, 252]) b.add(box(y < 230 ? 60 : 41, 2.6, y < 230 ? 132 : 82, 0.6), { tint: bronze, metal: 0.8, at: [0, y, y < 230 ? 234 : 230] });
  b.add(box(84, 74, 14, 2.4, { tx: 0.8 }), { mat: 'mech', tint: gun, metal: 0.8, at: [0, Y + 4, 351] }); b.with(pose(0, Y + 8, 352), () => nozzle(b, 24, { petals: 28, color: exhaust, power: 11, plume: 6.5, lining: LINING, tint: BELL })); b.socket('engine', 0, Y + 8, 380);
  b.add(cylinder(9, 40, 24, 1), { mat: 'mech', tint: bronze, metal: 0.95, at: [0, Y, -402] }); glow(b, card(11, 11), ember, 8, { at: [0, Y, -422.5], rot: [-Math.PI / 2, 0, 0] });
}

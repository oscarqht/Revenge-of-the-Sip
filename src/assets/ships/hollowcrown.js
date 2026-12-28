import { pose } from '../core/builder.js';
import { beacon, glow, greebles, mast, nozzle, turret } from '../core/fittings.js';
import { FOE } from '../core/palette.js';
import { box, card, cylinder, lathe, prism, tube } from '../core/parts.js';
import { dockingRing } from '../core/ring.js';

const { silver, ash, steel, iron, plate, gun, lamp, exhaust } = FOE;
const UP = -Math.PI / 2, TAU = Math.PI * 2;
const parallel = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];

/** Smooth command globe with inset observation decks between the spherical courses. */
function globe(b) {
  const base = Array.from({ length: 65 }, (_, k) => parallel((k - 32) * Math.PI / 64, 185));
  b.add(lathe(base, 112), { tint: iron, windows: 1, rot: [UP, 0, 0] });
  const bands = [[-1.53, -1.02], [-1.009, -0.72], [-0.674, -0.383], [-0.34, -0.034],
    [0.029, 0.272], [0.32, 0.754], [0.766, 1.19], [1.201, 1.53]];
  for (const [i, [lo, hi]] of bands.entries()) {
    const profile = [parallel(lo, 184), parallel(lo, 188)];
    for (let j = 1; j < 10; j++) profile.push(parallel(lo + (hi - lo) * j / 10, 189));
    profile.push(parallel(hi, 188), parallel(hi, 184));
    b.add(lathe(profile, 112), { tint: i === 2 ? ash : silver, metal: 0.22, rot: [UP, 0, 0] });
  }
  for (const a of [-0.697, -0.36, 0, 0.296]) {
    const count = a === 0 ? 128 : 96;
    for (let j = 0; j < count; j++) {
      if (b.r() < 0.28) continue;
      const angle = j * TAU / count, [r, y] = parallel(a, 186);
      b.with(pose(r * Math.sin(angle), y, r * Math.cos(angle), 0, angle), () =>
        glow(b, card(b.r.range(1.8, 5.1), 1.6), lamp, b.r.range(1.5, 4), { rot: [-UP - a, 0, 0] }));
    }
  }
  b.add(cylinder(22, 12, 32), { tint: iron, at: [0, -184, 0], rot: [UP, 0, 0] });
  // The tower, its crossarms and an offset parabolic dish stand above the upper cap.
  const bridge = [[53, 175], [48, 190], [35, 197], [35, 205], [29, 205], [29, 212],
    [42, 215], [43, 221], [29, 225], [13, 239], [0.01, 239]];
  b.add(lathe(bridge, 48), { tint: steel, windows: 0.9, rot: [UP, 0, 0] });
  b.add(lathe([[36, 205], [36, 212]], 48), { tint: gun, windows: 1, rot: [UP, 0, 0] });
  b.with(pose(0, 230, 0), () => mast(b, 91, { r: 3.5, spread: 0.42, tip: lamp }));
  b.mirror(() => {
    b.add(box(51, 5, 8, 0.7), { tint: plate, at: [38, 219, 0] });
    b.with(pose(60, 130, 0), () => mast(b, 141, { r: 2.2, arms: 0, tint: ash }));
    b.add(box(8, 111, 17, 1.2, { tz: 0.65 }), { tint: steel, at: [17, 163, -121] });
  });
  b.with(pose(-60, 160, -103, 0.32, 0.6), () => {
    b.add(cylinder(9, 90, 18), { tint: iron, at: [0, 0, 42] });
    b.add(lathe([[0.01, 0], [12, -2], [24, -9], [31, -17], [32, -13], [25, -5], [11, 3], [0.01, 5]], 44), { tint: ash });
    b.add(cylinder(1.7, 34, 10), { tint: gun, at: [0, 0, -16] });
    b.add(cylinder(4.3, 6, 12), { tint: steel, at: [0, 0, -33] });
  });
}

/** The core is carried on a single aft docking neck. Keep both passageways open. */
function spine(b) {
  b.add(box(126, 75, 345, 12, { fx: 0.71 }), { tint: iron, windows: 1, at: [0, 0, 331] });
  b.add(box(86, 88, 321, 9, { fx: 0.68 }), { tint: ash, at: [0, 0, 336] });
  for (let i = 0; i < 8; i++) b.add(box(76 + 4 * i, 95, 9, 2), { tint: plate, at: [0, 0, 205 + i * 37] });
  b.add(box(456, 56, 263, 12, { tx: 0.78, tz: 0.79, fx: 0.81 }), { tint: ash, windows: 0.9, at: [0, 96, 638] });
  b.add(box(344, 22, 163, 5), { tint: iron, windows: 1, at: [0, 125, 640] });
  b.with(pose(0, 136, 640), () => greebles(b, 344, 156, { cell: 16, h: 13 }));
  b.mirror(() => {
    for (let i = 0; i < 4; i++) {
      const x = 45 + 39 * i, z = 610 + (i % 2) * 58, h = [151, 117, 166, 138][i];
      b.add(cylinder(16, h, 16, 2, 7), { tint: i % 2 ? ash : steel, at: [x, 128 + h / 2, z], rot: [UP, 0, 0] });
      for (const y of [150, 162, 132 + h * 0.73]) b.add(cylinder(y < 180 ? 17 : 10, 5, 16, 0.8), { tint: gun, at: [x, y, z], rot: [UP, 0, 0] });
      b.with(pose(x, 121 + h, z), () => mast(b, i % 2 ? 46 : 31, { r: 1.2, arms: 0, tip: i === 2 ? lamp : null }));
    }
    for (const [x, z] of [[42, 867], [126, 858], [207, 840]]) {
      b.add(cylinder(46, 98, 32, 6, 40), { tint: plate, at: [x, 0, z - 43] });
      b.with(pose(x, 0, z), () => nozzle(b, 30, { color: exhaust, tint: steel, plume: 4.2 }));
      b.socket('engine' + (b.mirrored ? 'L' : 'R') + x, x, 0, z + 34.5);
    }
  });
}

/** Low triangular buttresses stand at intervals around the rim. */
function buttress(b) {
  b.add(box(54, 15, 95, 3, { tx: 0.67, fx: 0.72 }), { tint: plate, at: [0, 0, 0] });
  const rib = [[-44, 0], [5, 65], [16, 67], [43, -5], [28, -5], [7, 44], [-28, 0]];
  b.mirror(() => b.add(prism(rib, 8, 1.4), { tint: silver, at: [10, 0, 0], rot: [0, UP, 0] }));
  b.add(box(22, 12, 15, 2), { tint: steel, at: [0, 61, 10] });
  b.with(pose(0, 7, -13), () => turret(b, 16, { tint: ash, dark: gun, pitch: 0.23 }));
}

export function hollowCrown(b) {
  dockingRing(b, { gap: 213, inner: 470, paint: silver, trim: ash });
  globe(b);
  spine(b);
  b.mirror(() => {
    // The raised inner rim curls outwards on either side of the launch slot.
    const rail = [[238, 2, -460], [238, 87, -460], [246, 102, -459], [260, 108, -455],
      [292, 108, -442], [337, 108, -420], [388, 108, -389], [434, 108, -350], [476, 108, -305], [510, 91, -258], [534, 52, -214]];
    b.add(tube(rail, 34, 20), { tint: ash, metal: 0.22 });
    b.add(tube(rail.map(([x, y, z]) => [x + 14, y - 25, z - 16]), 29, 16), { tint: plate });
    for (const a of [0.52, 1.02, 1.57, 2.15, 2.61]) {
      b.with(pose(801 * Math.sin(a), 59, 801 * Math.cos(a), 0, a), () => buttress(b));
      if (a < 2.6) b.with(pose(797 * Math.sin(a), -61, 797 * Math.cos(a), Math.PI, -a), () => buttress(b));
    }
    beacon(b, 852, 43, 0, FOE.ember, 2.2, { strobe: 0.3 });
  });
}

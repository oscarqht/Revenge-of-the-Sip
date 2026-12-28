import { pose } from '../core/builder.js';
import { glow, greebles, mast, nozzle, turret } from '../core/fittings.js';
import { at, Loft, round } from '../core/loft.js';
import { FOE } from '../core/palette.js';
import { box, cylinder, lathe, prism } from '../core/parts.js';
import { dockingRing } from '../core/ring.js';

const { ash, iron, gun, plate, steel, silver, oxide, lamp, exhaust } = FOE;
const UP = -Math.PI / 2;

function gunboat(b) {
  // Low, rounded battery, tucked deep into a smaller and more open ring.
  const sections = [[-42, 11, 13, 17], [-35, 19, 24, 23], [-12, 32, 36, 39], [18, 43, 41, 48],
    [68, 48, 44, 55], [115, 45, 39, 47], [176, 39, 32, 29], [221, 54, 22, 19]];
  const hull = (scale, y) => new Loft(sections.map(([z, w, t, d]) =>
    at(z, round(w * scale, t * scale, d * scale, 36, 0.78), { y })), { smooth: true }).part();
  b.add(hull(1, 0), { tint: iron, windows: 0.95 });
  b.add(hull(0.996, 6), { tint: silver, metal: 0.24 });
  b.add(hull(0.99, -7), { tint: plate, metal: 0.36 });
  b.add(cylinder(13, 110, 24, 1.5), { tint: gun, at: [0, 0, -84] });
  for (let k = 0; k < 9; k++) {
    b.add(cylinder(16, 5, 24, 0.74), { tint: k % 3 ? plate : steel, metal: 0.7, at: [0, 0, -50 - k * 9] });
  }
  b.add(cylinder(16, 12, 24, 1), { tint: oxide, at: [0, 0, -132] });
  b.add(lathe([[5, -149], [9, -149], [11, -145], [11, -137], [12, -134]], 28), { tint: ash, metal: 0.55 });
  b.add(lathe([[6, -138], [5, -149]], 24), { mat: 'mech', tint: gun });
  glow(b, cylinder(5.5, 1, 24), [0.52, 0.76, 1], 3.2, { at: [0, 0, -140] });
  b.socket('spinalGun', 0, 0, -149);
  const sail = [[-5, 32], [17, 51], [49, 85], [74, 92], [93, 91], [119, 36], [165, 22], [49, 17]];
  b.add(prism(sail, 31, 3.4), { tint: ash, windows: 0.8, rot: [0, UP, 0] });
  b.add(box(44, 9, 37, 2.4, { tx: 0.75, tz: 0.78 }), { tint: iron, windows: 1, at: [0, 90, 73] });
  b.add(box(41, 5, 34, 1.6, { tx: 0.75, tz: 0.78 }), { tint: silver, at: [0, 96, 73] });
  b.with(pose(0, 98, 73), () => greebles(b, 27, 21, { cell: 2.8, h: 3 }));
  b.with(pose(0, 97, 75), () => mast(b, 36, { r: 0.62, tip: lamp }));
  b.mirror(() => {
    for (let k = 0; k < 10; k++) glow(b, box(0.4, 0.67, 1.5), lamp, 2.2, { at: [21.4, 88, 60 + 2.8 * k] });
    b.add(prism([[9, 44], [54, 75], [90, 78], [108, 41]], 2, 0.4), { tint: oxide, at: [16, 0, 0], rot: [0, UP, 0] });
    b.with(pose(11, 97, 64), () => mast(b, 20, { arms: 1, tip: lamp }));
    for (const z of [-9, 26, 61, 96, 131]) {
      b.add(box(9, 8, 22, 1), { tint: steel, at: [z < 0 ? 30 : 43, 4, z] });
      b.with(pose(z < 0 ? 30 : 43, 7, z), () => turret(b, 6, { tint: plate, yaw: -0.68 }));
    }
  });
}

export function bardiche(b) {
  b.with(pose(0, 0, 0, 0, 0, 0, [0.32, 0.224, 0.255]), () => dockingRing(b, { gap: 386, inner: 534, paint: ash, trim: oxide }));
  gunboat(b);
  // A deep counterweight under the battery distinguishes the escort in profile.
  const keel = [[0, -27], [41, -50], [93, -102], [116, -98], [155, -19], [100, -13]];
  b.add(prism(keel, 25, 3), { tint: plate, rot: [0, UP, 0], windows: 0.75 });
  b.add(box(19, 7, 37, 2, { fx: 0.6 }), { tint: iron, at: [0, -99, 105] });
  b.with(pose(0, -100, 105, Math.PI), () => mast(b, 40, { arms: 2, r: 0.67, tip: lamp }));
  b.mirror(() => {
    b.add(prism([[59, -51], [95, -87], [112, -87], [138, -36]], 2.6, 0.7), { tint: oxide, at: [12, 0, 0], rot: [0, UP, 0] });
    // Two backswept struts anchor the battery at the shoulders.
    const strut = [[27, 60], [39, 53], [179, 39], [171, 86], [103, 89], [39, 122]];
    b.add(prism(strut, 26, 3.5), { tint: plate, windows: 0.9, rot: [-UP, 0, 0] });
    b.add(prism([[33, 67], [178, 50], [174, 68], [36, 91]], 4, 1), { tint: steel, at: [0, 13, 0], rot: [-UP, 0, 0] });
    for (const a of [0.8, 1.21, 1.62, 2.03, 2.44]) {
      b.with(pose(226 * Math.sin(a), 18, 180 * Math.cos(a), 0, a), () => {
        b.add(cylinder(19, 9, 20, 1.8, 14), { tint: oxide, rot: [UP, 0, 0] });
        b.with(pose(0, 4, 0), () => turret(b, 17, { tint: ash, yaw: Math.PI, accent: steel, pitch: 0.13 }));
      });
    }
    b.add(cylinder(32, 129, 28, 6, 21), { tint: iron, at: [64, -9, 234] });
    b.add(cylinder(32, 86, 28, 3, 24), { tint: ash, at: [64, -9, 226] });
    for (const z of [265, 270, 275, 280]) b.add(cylinder(25, 2, 28, 0.4), { tint: steel, metal: 0.74, at: [64, -9, z] });
    b.with(pose(64, -9, 296), () => nozzle(b, 16, { color: exhaust, tint: plate, plume: 5.5 }));
    b.socket(b.mirrored ? 'engineL' : 'engineR', 64, -9, 314.4);
  });
}

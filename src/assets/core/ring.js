import { pose } from './builder.js';
import { glow, greebles } from './fittings.js';
import { FOE, shade } from './palette.js';
import { box, card, lathe, prism } from './parts.js';

const { gun, soot, iron, steel, lamp } = FOE;
const UP = -Math.PI / 2;
const end = (r, gap) => -Math.sqrt(r * r - gap * gap);

/** Sweep a half ring from the stern to a *plane* through the hangar. Each radius lands
 * at the same x, so the two flight decks face each other across a parallel-sided slot. */
function sweep(profile, gap, start = 0, stop = 1) {
  const n = Math.ceil(112 * (stop - start));
  const part = lathe(profile, n, { from: UP + Math.PI * start, arc: Math.PI * (stop - start) });
  for (let j = 0; j < part.p.length / 3; j++) {
    const i = 3 * j, r = Math.hypot(part.p[i], part.p[i + 1]);
    const u = start + (stop - start) * (j % (n + 1)) / n;
    const a = -Math.asin(gap / r) * u, c = Math.cos(a), s = Math.sin(a);
    for (const v of [part.p, part.n]) {
      const x = v[i], y = v[i + 1];
      v[i] = c * x - s * y; v[i + 1] = s * x + c * y;
    }
  }
  return part;
}

/** Lit galleries on the inside and outside of the docking ring. */
function gallery(b, r, gap, inner) {
  const count = inner ? 42 : 68, arc = Math.PI - Math.asin(gap / r), step = arc / count;
  const w = step * r, offset = inner ? -1 : 1;
  for (let k = 0; k < count; k++) {
    const a = (k + 0.5) * step;
    if (!inner && a < 0.36) continue; // Drives interrupt the outer belt at the stern.
    b.with(pose(r * Math.sin(a), 0, r * Math.cos(a), 0, a + (inner ? Math.PI : 0)), () => {
      b.add(box(w * 0.92, 45, 9, 1), { mat: 'mech', tint: iron, metal: 0.6 });
      if (k % 4 === 2) {
        b.add(box(w * 1.42, 54, 18, 2), { tint: FOE.plate, at: [0, 0, 5] });
        for (const y of [-12, 0, 12]) b.add(box(w * 1.17, 5, 3), { tint: gun, at: [0, y, 14] });
      } else {
        for (const y of [-16, 0, 16]) {
          b.add(box(w * 0.97, 4, 8), { tint: k % 3 === 1 ? FOE.plate : gun, at: [0, y - 5, 5] });
          for (let i = -3; i <= 3; i++) if (b.r() < 0.53) {
            glow(b, card(b.r.range(1.3, 3.3), 1.45), b.r() < 0.18 ? [0.63, 0.78, 1] : lamp, b.r.range(1, 4),
              { at: [w * i / 7.6, y, 5.1], rot: [-UP, 0, 0] });
          }
        }
      }
    });
  }
  for (const y of [-1, 1]) {
    const profile = [[r - offset * 4, y * 27], [r + offset * 11, y * 27], [r + offset * 12, y * 32], [r - offset * 4, y * 32]];
    if (y < 0) profile.reverse();
    b.add(sweep(profile, gap), { tint: steel, metal: 0.65, rot: [UP, 0, 0] });
  }
}

function hangar(b, gap, inner, profile, paint) {
  const front = end(839, gap), back = end(inner, gap), length = back - front, z = (front + back) / 2;
  const face = profile.map(([r, y]) => [end(r, gap), y]);
  b.add(prism(face, 10, 2), { tint: iron, windows: 1, rot: [0, UP, 0], at: [gap + 4, 0, 0] });
  b.add(box(12, 92, length, 4), { tint: gun, at: [gap - 3, 0, z] });
  b.add(box(5, 69, length * 0.92, 1), { tint: FOE.ink, at: [gap - 9, 0, z] });
  for (const sign of [-1, 1]) {
    b.add(box(48, 21, length * 0.98, 4), { tint: paint, at: [gap, sign * 48, z] });
    b.add(box(71, 5, length * 0.94, 1), { tint: steel, metal: 0.7, at: [gap - 5, sign * 34, z] });
    for (let i = 1; i <= 24; i++) {
      glow(b, box(length / 39, 1.9, 1.8), lamp, 4, { at: [gap - 40, sign * 34, front + length * i / 25], rot: [0, UP, 0] });
    }
    b.with(pose(gap - 7, sign * 24, z, 0, 0, -UP), () => greebles(b, 13, length * 0.86, { cell: 6, h: 14 }));
  }
  for (const f of [-0.44, -0.24, 0.19, 0.44]) {
    b.add(box(30, 82, 13, 2), { mat: 'mech', tint: iron, at: [gap - 14, 0, z + length * f] });
    b.add(box(6, 61, 6, 1), { tint: FOE.ash, at: [gap - 29, 0, z + length * f] });
  }
  // A row of deep launch tubes, each with its own illuminated threshold and ceiling.
  for (let i = -2; i <= 2; i++) {
    const bay = z + length * (0.08 * i - 0.025), width = length * 0.077;
    b.add(box(9, 32, width, 1), { mat: 'mech', tint: iron, at: [gap - 13, 0, bay] });
    b.add(box(1, 24, width * 0.9), { tint: soot, at: [gap - 18, 0, bay] });
    for (const sign of [-1, 1]) {
      glow(b, box(2, 1.4, width * 0.86), [0.37, 0.68, 1], 4.2, { at: [gap - 19, sign * 11, bay] });
      for (let j = 0; j < 4; j++) glow(b, box(1.4, 0.9, 1.4), lamp, 3,
        { at: [gap - 19, -7 + 4 * j, bay + sign * width * 0.37] });
    }
    b.add(box(25, 2, width * 0.73, 0.3), { tint: steel, at: [gap - 29, -13, bay] });
  }
}

/** Sector plating, exposed machinery and double-height hangars. Both sides built at a
 * design radius of 860, in the caller's frame. The hold inside the ring remains empty. */
export function dockingRing(b, { gap, inner, paint, trim }) {
  const profile = [[inner, -68], [inner + 22, -82], [619, -84], [738, -78], [832, -61], [857, -49],
    [860, -33], [838, -29], [838, 29], [860, 33], [857, 48], [814, 61], [743, 73],
    [635, 86], [inner + 24, 85], [inner, 76], [inner - 8, 63], [inner - 8, 32],
    [inner + 8, 27], [inner + 8, -27], [inner - 8, -32], [inner - 8, -56], [inner, -68]];
  b.mirror(() => {
    b.add(sweep(profile, gap), { rot: [UP, 0, 0], tint: shade(paint, 0.83), windows: 0.32 });
    for (const [i, j] of [[5, 7], [9, 13], [13, 16], [0, 5]]) {
      const top = i >= 9, n = i === 13 ? 14 : 20;
      const row = profile.slice(i, j + 1).map(([r, h]) => [r + (r > 830 ? 1 : 0), h + (top ? 1.3 : -1.3)]);
      for (let k = 0; k < n; k++) b.add(sweep(row, gap, (k + 0.018) / n, (k + 0.98) / n), {
        rot: [UP, 0, 0], tint: shade(i === 5 ? trim : paint, b.r.range(0.91, 1.06)), metal: 0.23, gloss: 0.58,
      });
    }
    for (const [r, y] of [[811, 63], [748, 74.5], [642, 87.1], [738, -79.7]]) {
      const band = [[r + 1, y], [r - 1, y + 0.4]];
      b.add(sweep(y > 0 ? band : band.reverse(), gap), { tint: FOE.plate, rot: [UP, 0, 0] });
    }
    gallery(b, 839, gap, false);
    gallery(b, inner + 7, gap, true);
    hangar(b, gap, inner, profile, paint);
  });
}

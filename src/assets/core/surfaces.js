import * as THREE from 'three';
import { rng, clamp } from './random.js';
import { noise2 } from './noise.js';

/**
 * Tileable plating painted in code. Two RGBA tiles come out of each style:
 *   detail: R paint tone, G roughness, B bare metal, A crevice shading
 *   relief: RG surface normal, B window light, A stencil paint
 * The tile's vertical axis runs along the ship, so streaks trail aft.
 */
export const STYLES = {
  fighter: { metres: 4, min: [92, 130], max: [430, 700], groove: 3.2, depth: 2.4, tone: 0.055, odd: 0.1, fasteners: 27, hatch: 0.34, louvre: 0.08, stencil: 0.34, chips: 0.6, windows: 0 },
  capital: { metres: 64, min: [70, 110], max: [420, 640], groove: 2.6, depth: 2.2, tone: 0.075, odd: 0.13, fasteners: 0, hatch: 0.3, louvre: 0.1, stencil: 0.05, chips: 0.35, windows: 0.5, pane: [30, 50], pitch: 104, deck: 115 },
  titan: { metres: 200, min: [54, 84], max: [360, 560], groove: 2.4, depth: 2.2, tone: 0.09, odd: 0.16, fasteners: 0, hatch: 0.4, louvre: 0.13, stencil: 0, chips: 0.25, windows: 0.55, pane: [13, 24], pitch: 44, deck: 46 },
  mech: { metres: 3, min: [40, 56], max: [220, 300], groove: 3.4, depth: 4.5, tone: 0.16, odd: 0.25, fasteners: 24, hatch: 0.25, louvre: 0.26, stencil: 0.04, chips: 0.5, windows: 0, machinery: true },
};

export function paintSurface(name, { size = 2048, seed = 7 } = {}) {
  const S = STYLES[name], N = size, M = N - 1, k = N / 2048, r = rng(seed + name.length * 101), px = N * N;
  const H = new Float32Array(px), T = new Float32Array(px).fill(1), R = new Float32Array(px).fill(0.5), B = new Float32Array(px), O = new Float32Array(px).fill(1), E = new Float32Array(px), K = new Float32Array(px);
  const soft = noise2(512, 6, seed + 1, 4), fine = noise2(512, 40, seed + 2, 3), at = (x, y) => (y & M) * N + (x & M), nz = (f, x, y) => f[((y & 511) << 9) + (x & 511)];

  /** Visit a rounded rectangle; fn gets the pixel and its distance inside the edge. */
  const rect = (x0, y0, x1, y1, rad, fn) => {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hw = (x1 - x0) / 2 - rad, hh = (y1 - y0) / 2 - rad;
    for (let y = Math.floor(y0); y < y1; y++) for (let x = Math.floor(x0); x < x1; x++) {
      const dx = Math.abs(x + 0.5 - cx) - hw, dy = Math.abs(y + 0.5 - cy) - hh;
      fn(at(x, y), rad - (dx > 0 && dy > 0 ? Math.hypot(dx, dy) : Math.max(dx, dy)), x, y);
    }
  };
  const seam = (x0, y0, x1, y1, { g = S.groove * k, depth = S.depth, rad = 5 * k, tone = 1, rough = 0, lift = 0, metal = 0, chips = S.chips } = {}) => rect(x0, y0, x1, y1, rad, (i, d, x, y) => {
    const t = clamp(d / g), e = t * t * (3 - 2 * t);
    H[i] += lift * e - depth * (1 - e); O[i] *= 0.3 + 0.7 * e; T[i] *= tone * e + 0.6 * (1 - e); R[i] += rough * e + 0.12 * (1 - e); B[i] = Math.max(B[i], metal);
    if (chips && d > g * 0.5 && d < g + 9 * k && nz(fine, x, y) * 0.62 + nz(soft, x, y) * 0.5 + (1 - (d - g * 0.5) / (9 * k)) * 0.16 > 1.02 - chips * 0.24) { B[i] = Math.max(B[i], 0.9); H[i] -= 0.35; }
  });
  const stud = (cx, cy, rad) => { for (let y = Math.floor(cy - rad - 1); y <= cy + rad + 1; y++) for (let x = Math.floor(cx - rad - 1); x <= cx + rad + 1; x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / rad; if (d > 1.25) continue; const i = at(x, y); if (d > 0.72) { H[i] -= 0.8; O[i] *= 0.72; } else { T[i] *= 0.9; B[i] = Math.max(B[i], 0.35); } } };
  const louvre = (x0, y0, x1, y1) => {
    const p = r.range(11, 17) * k;
    rect(x0, y0, x1, y1, 3 * k, (i, d, x, y) => { const f = ((y - y0) % p) / p, slot = f < 0.42 ? 1 : 0; H[i] += d < 2 * k ? -1.2 : slot ? -4 : (f - 0.42) * 2.6; O[i] *= slot ? 0.22 : 0.9; T[i] *= slot ? 0.35 : 0.92; });
  };
  const stencil = (x0, y0, w, lines) => {
    const strength = r.range(0.45, 0.85);
    for (let q = 0; q < lines; q++) for (let x = 0, y = y0 + q * 10 * k; x < w * r.range(0.6, 1);) { const n = r.range(4, 15) * k; for (let v = 0; v < 5 * k; v++) for (let u = 0; u < n; u++) if (((u / (1.7 * k)) | 0) % 2 === 0 || v < k || v > 4 * k) K[at(x0 + x + u, y + v)] = strength; x += n + 5 * k; }
  };
  const glazing = (x0, y0, x1, y1) => {
    const [pw, pl] = S.pane, w = pw * k, l = pl * k, pitch = S.pitch * k, deck = S.deck * k, rows = Math.max(1, Math.floor((x1 - x0 - 24 * k) / deck)), pad = (x1 - x0 - rows * deck) / 2;
    for (let q = 0; q < rows; q++) {
      if (r.chance(0.22)) continue;
      const cx = x0 + pad + (q + 0.5) * deck; let on = r.chance(0.6);
      for (let y = y0 + 20 * k; y + l < y1 - 16 * k; y += pitch) {
        if (r.chance(0.24)) on = !on;
        if (r.chance(0.12)) continue;
        const lit = on ? r.range(0.35, 1) : r.chance(0.08) ? 0.2 : 0;
        rect(cx - w / 2 - 3 * k, y - 3 * k, cx + w / 2 + 3 * k, y + l + 3 * k, 4 * k, (i, d) => { if (d > 3 * k) { H[i] -= 1.6; T[i] = 0.16; R[i] = 0.1; B[i] = 0; E[i] = lit; } else { T[i] *= 0.78; H[i] += 0.5; } });
      }
    }
  };
  const leaf = (x0, y0, x1, y1) => {
    const w = x1 - x0, h = y1 - y0, odd = r.chance(S.odd), tone = 1 + r.spread() * S.tone * (odd ? 3.4 : 1), lift = S.machinery ? r.range(-5, 6) : r.spread() * 0.5;
    seam(x0, y0, x1, y1, { tone, lift, rough: r.spread() * 0.16, metal: S.machinery ? 1 : odd && r.chance(0.25) ? 0.75 : 0 });
    if (S.windows && w > S.deck * 0.9 * k && h > S.pitch * 1.6 * k && r.chance(S.windows)) return glazing(x0, y0, x1, y1);
    if (S.fasteners && r.chance(0.66)) {
      const s = S.fasteners * k, f = 11 * k, nx = Math.max(1, Math.round((w - f * 2) / s)), ny = Math.max(1, Math.round((h - f * 2) / s));
      for (let q = 0; q <= nx; q++) for (const y of [y0 + f, y1 - f]) stud(x0 + f + ((w - f * 2) * q) / nx, y, 2.7 * k);
      for (let q = 1; q < ny; q++) for (const x of [x0 + f, x1 - f]) stud(x, y0 + f + ((h - f * 2) * q) / ny, 2.7 * k);
    }
    if (w < 70 * k || h < 80 * k) return;
    const c = r(), ix = w * r.range(0.18, 0.28), iy = h * r.range(0.16, 0.3);
    if (c < S.louvre) louvre(x0 + ix, y0 + iy, x1 - ix, y1 - iy);
    else if (c < S.louvre + S.hatch) {
      const a = r.range(0.35, 0.75) * w, b = r.range(0.3, 0.6) * h, u = x0 + r.range(0.15, 0.85) * (w - a), v = y0 + r.range(0.15, 0.85) * (h - b);
      seam(u, v, u + a, v + b, { g: 2.2 * k, depth: 1.7, rad: 9 * k, tone: 1 + r.spread() * 0.06, lift: r.pick([0, 0, 0.8, -0.9]) });
      if (S.fasteners) for (const [q, e] of [[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]]) stud(u + a * q, v + b * e, 3.4 * k);
    }
    if (r.chance(S.stencil)) stencil(x0 + r.range(0.12, 0.4) * w, y0 + r.range(0.15, 0.7) * h, Math.min(w * 0.45, 120 * k), r.int(1, 3));
  };
  const split = (x0, y0, x1, y1) => {
    const w = x1 - x0, h = y1 - y0, [mw, mh] = S.min.map((v) => v * k), [xw, xh] = S.max.map((v) => v * k), canX = w > mw * 2, canY = h > mh * 2;
    if ((!canX && !canY) || (w < xw && h < xh && r.chance(0.3))) return leaf(x0, y0, x1, y1);
    const q = 8 * k, f = r.range(0.3, 0.7), cutX = canX && (!canY || w / mw > (h / mh) * r.range(0.7, 1.4));
    if (cutX) { const c = x0 + Math.round((w * f) / q) * q; split(x0, y0, c, y1); split(c, y0, x1, y1); } else { const c = y0 + Math.round((h * f) / q) * q; split(x0, y0, x1, c); split(x0, c, x1, y1); }
  };
  split(0, 0, N, N);

  // Grime gathers in the seams and is drawn aft from them.
  for (let x = 0; x < N; x++) for (let y = 0, carry = 0; y < N * 2; y++) {
    const i = at(x, y); carry = Math.max(carry * 0.9945, (1 - O[i]) * (0.3 + nz(fine, x, 7)));
    if (y >= N) { const g = carry * nz(soft, x, y) * 0.5; T[i] *= 1 - g * 0.55; R[i] += g * 0.25; }
  }
  const detail = new Uint8Array(px * 4), relief = new Uint8Array(px * 4), byte = (v) => (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255 + 0.5) | 0);
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const nx = (H[at(x - 1, y)] - H[at(x + 1, y)]) * 0.5, ny = (H[at(x, y - 1)] - H[at(x, y + 1)]) * 0.5, l = 1 / Math.sqrt(nx * nx + ny * ny + 1), o = i * 4;
    detail[o] = byte(T[i] * (0.94 + 0.12 * nz(soft, x, y)) * 0.5); detail[o + 1] = byte(R[i] + (nz(fine, x, y) - 0.5) * 0.14); detail[o + 2] = byte(B[i]); detail[o + 3] = byte(O[i]);
    relief[o] = byte(nx * l * 0.5 + 0.5); relief[o + 1] = byte(ny * l * 0.5 + 0.5); relief[o + 2] = byte(E[i]); relief[o + 3] = byte(K[i]);
  }
  return { detail, relief, size: N, metres: S.metres };
}

const upload = (data, size) => {
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.anisotropy = 12; t.needsUpdate = true;
  return t;
};

export function createSurface(name, options) {
  const s = paintSurface(name, options);
  return { detail: upload(s.detail, s.size), relief: upload(s.relief, s.size), metres: s.metres };
}

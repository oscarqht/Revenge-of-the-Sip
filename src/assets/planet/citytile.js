import * as THREE from 'three';
import { rng, clamp } from '../core/random.js';
import { noise2 } from '../core/noise.js';

/**
 * One tileable square of city seen from above, painted in code. The planet repeats it at several
 * scales, turned and shifted per district. Two RGBA tiles:
 *   plan:   R roof tone, G height, B roof colour index, A street light
 *   relief: RG surface normal, B window light, A canyon shading
 */
export function paintCity({ size = 2048, seed = 19 } = {}) {
  const N = size, M = N - 1, k = N / 2048, r = rng(seed), px = N * N, at = (x, y) => (y & M) * N + (x & M);
  const T = new Float32Array(px).fill(0.5), Z = new Float32Array(px), U = new Float32Array(px), W = new Float32Array(px), L = new Float32Array(px);
  const centre = noise2(256, 3, seed + 1, 3), rough = noise2(512, 48, seed + 2, 2), core = (x, y) => centre[(((y / N) * 256) & 255) * 256 + (((x / N) * 256) & 255)];
  const ROAD = [15, 10, 7, 5, 3.6, 3, 2.6].map((v) => v * k), LAMP = [1, 0.85, 0.62, 0.42, 0.3, 0.24, 0.2];

  const street = (x0, y0, x1, y1, level) => {
    const w = ROAD[level], along = x1 - x0 > y1 - y0, lamp = LAMP[level], step = (level < 2 ? 14 : 10) * k;
    const [a0, a1, c] = along ? [x0, x1, y0] : [y0, y1, x0];
    for (let q = -Math.ceil(w); q <= Math.ceil(w); q++) for (let a = Math.floor(a0); a < a1; a++) {
      const d = Math.abs(q) / (w * 0.5), i = along ? at(a, c + q) : at(c + q, a);
      if (d < 1) { Z[i] = 0; T[i] = 0.26; U[i] = 0; L[i] = 0; }
      W[i] = Math.max(W[i], lamp * Math.exp(-d * d * 1.6) * (0.62 + 0.38 * Math.cos((a / step) * Math.PI * 2)));
    }
  };
  const block = (x0, y0, x1, y1, h, tone, hue, lit, round = 0) => {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.min(x1 - x0, y1 - y0) / 2;
    for (let y = Math.floor(y0); y < y1; y++) for (let x = Math.floor(x0); x < x1; x++) {
      if (round && Math.hypot(x + 0.5 - cx, y + 0.5 - cy) > R) continue;
      const i = at(x, y); Z[i] = h; T[i] = tone * (0.92 + 0.16 * rough[((y & 511) << 9) + (x & 511)]); U[i] = hue;
      const s = Math.imul(x * 73856093 ^ y * 19349663, 2654435761) >>> 0; L[i] = (s & 1023) / 1023 < lit ? 0.35 + 0.65 * ((s >>> 12) & 255) / 255 : 0;
    }
  };
  const lot = (x0, y0, x1, y1, park) => {
    const g = 1.6 * k, w = x1 - x0 - g * 2, h = y1 - y0 - g * 2, d = core((x0 + x1) / 2, (y0 + y1) / 2); if (w < 2 || h < 2) return;
    if (park) { block(x0, y0, x1, y1, 0.01, 0.42, 0.97, 0); return; }
    const tall = clamp(0.05 + (r() ** 2.6) * (0.25 + d * 1.0) + (r.chance(0.035) ? 0.45 : 0), 0.02, 1), tone = r.range(0.62, 1.28), hue = r() * 0.86, lit = 0.05 + tall * 0.34 + d * 0.12, c = r();
    const a = x0 + g, b = y0 + g;
    block(a, b, a + w, b + h, tall * (c < 0.55 ? 1 : 0.45), tone, hue, lit);
    if (c >= 0.55 && c < 0.75) block(a + w * 0.18, b + h * 0.18, a + w * 0.82, b + h * 0.82, tall, tone * 1.12, hue, lit * 1.5);
    else if (c >= 0.75 && c < 0.86) block(a + w * 0.1, b + h * 0.1, a + w * 0.9, b + h * 0.9, tall * 1.1, tone * 0.9, hue, lit * 1.6, 1);
    else if (c >= 0.86) block(a, b, a + w * r.range(0.3, 0.6), b + h, tall, tone * 1.1, hue, lit * 1.4);
  };
  const split = (x0, y0, x1, y1, level, park) => {
    const w = x1 - x0, h = y1 - y0, small = (24 + 26 * r()) * k;
    if ((w < small && h < small) || level > 11) return lot(x0, y0, x1, y1, park);
    const f = r.range(0.34, 0.66), road = Math.min(6, Math.floor(level / 1.7)), green = park || (level > 5 && r.chance(0.012));
    if (w > h * r.range(0.85, 1.2)) { const c = Math.round(x0 + w * f), e = ROAD[road] / 2; split(x0, y0, c - e, y1, level + 1, green); split(c + e, y0, x1, y1, level + 1, green); street(c, y0, c, y1, road); } else { const c = Math.round(y0 + h * f), e = ROAD[road] / 2; split(x0, y0, x1, c - e, level + 1, green); split(x0, c + e, x1, y1, level + 1, green); street(x0, c, x1, c, road); }
  };
  const e = ROAD[0] / 2; split(e, e, N - e, N - e, 0, false); street(0, 0, N, 0, 0); street(0, 0, 0, N, 0);

  // Avenues that cut across the grid; whole-number slopes keep the tile seamless.
  for (const [a, b, c, w] of [[1, 1, 0.31, 9], [1, -2, 0.67, 7], [3, 1, 0.12, 5]]) {
    const l = Math.hypot(a, b), half = (w * k) / 2;
    for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
      let d = (a * x + b * y - c * N) % N; if (d < 0) d += N; d = Math.min(d, N - d) / l;
      if (d < half * 3) { if (d < half) { Z[i] = 0; T[i] = 0.25; L[i] = 0; } W[i] = Math.max(W[i], 0.92 * Math.exp(-((d / half) ** 2)) * (0.6 + 0.4 * Math.cos(((b * x - a * y) / l / (13 * k)) * Math.PI * 2))); }
    }
  }
  // Ports and plazas: bright discs ringed by a loop road.
  for (let q = 0; q < 9; q++) {
    const cx = r() * N, cy = r() * N, R = r.range(16, 46) * k;
    for (let y = Math.floor(cy - R * 1.5); y < cy + R * 1.5; y++) for (let x = Math.floor(cx - R * 1.5); x < cx + R * 1.5; x++) {
      const d = Math.hypot(x - cx, y - cy) / R; if (d > 1.35) continue; const i = at(x, y);
      Z[i] = d < 0.3 ? 0.5 : d < 1 ? 0.03 : 0; T[i] = d < 1 ? 1.05 : 0.3; U[i] = 0.5; L[i] = d < 0.3 ? 0.9 : d < 0.95 && ((x + y) % Math.round(9 * k) === 0) ? 0.8 : 0; W[i] = Math.exp(-(((d - 1.15) / 0.1) ** 2));
    }
  }

  // Canyon shading: how far a point sits below its surroundings.
  const blur = (src, rad) => {
    const tmp = new Float32Array(px), out = new Float32Array(px), n = rad * 2 + 1;
    for (let y = 0; y < N; y++) { let s = 0; for (let q = -rad; q <= rad; q++) s += src[at(q, y)]; for (let x = 0; x < N; x++) { tmp[y * N + x] = s / n; s += src[at(x + rad + 1, y)] - src[at(x - rad, y)]; } }
    for (let x = 0; x < N; x++) { let s = 0; for (let q = -rad; q <= rad; q++) s += tmp[at(x, q)]; for (let y = 0; y < N; y++) { out[y * N + x] = s / n; s += tmp[at(x, y + rad + 1)] - tmp[at(x, y - rad)]; } }
    return out;
  };
  const near = blur(Z, Math.round(5 * k)), wide = blur(Z, Math.round(18 * k)), halo = blur(W, Math.max(1, Math.round(3 * k)));
  const plan = new Uint8Array(px * 4), relief = new Uint8Array(px * 4), byte = (v) => (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255 + 0.5) | 0);
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const nx = (Z[at(x - 1, y)] - Z[at(x + 1, y)]) * 7, ny = (Z[at(x, y - 1)] - Z[at(x, y + 1)]) * 7, l = 1 / Math.sqrt(nx * nx + ny * ny + 1), o = i * 4;
    plan[o] = byte(T[i] * 0.5); plan[o + 1] = byte(Z[i]); plan[o + 2] = byte(U[i]); plan[o + 3] = byte(W[i] * 0.8 + halo[i] * 0.35);
    relief[o] = byte(nx * l * 0.5 + 0.5); relief[o + 1] = byte(ny * l * 0.5 + 0.5); relief[o + 2] = byte(L[i]); relief[o + 3] = byte(1 - clamp((near[i] - Z[i]) * 1.7 + (wide[i] - Z[i]) * 1.1, 0, 0.88));
  }
  return { plan, relief, size: N };
}

export function createCityTile(options) {
  const { plan, relief, size } = paintCity(options);
  return [plan, relief].map((data) => {
    const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
    return t;
  });
}

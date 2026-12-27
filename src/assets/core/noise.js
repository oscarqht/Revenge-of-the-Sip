import * as THREE from 'three';
import { rng } from './random.js';

const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);

/** Tileable gradient noise, period `f` along each axis of the unit cube. */
function gradient3(f, r) {
  const g = new Float32Array(f * f * f * 3);
  for (let i = 0; i < f * f * f; i++) {
    const z = r() * 2 - 1, a = r() * Math.PI * 2, q = Math.sqrt(1 - z * z);
    g[i * 3] = Math.cos(a) * q; g[i * 3 + 1] = Math.sin(a) * q; g[i * 3 + 2] = z;
  }
  return (x, y, z) => {
    x *= f; y *= f; z *= f;
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = x - X, v = y - Y, w = z - Z, U = fade(u), V = fade(v), W = fade(w);
    let sum = 0;
    for (let c = 0; c < 8; c++) {
      const a = c & 1, b = (c >> 1) & 1, d = c >> 2;
      const k = (((Z + d) % f) * f + ((Y + b) % f)) * f + ((X + a) % f);
      sum += (a ? U : 1 - U) * (b ? V : 1 - V) * (d ? W : 1 - W) * (g[k * 3] * (u - a) + g[k * 3 + 1] * (v - b) + g[k * 3 + 2] * (w - d));
    }
    return sum;
  };
}

/** Tileable inverted cell noise: 1 at a feature point, falling to 0 between them. */
function cells3(f, r) {
  const p = new Float32Array(f * f * f * 3).map(() => r());
  return (x, y, z) => {
    x *= f; y *= f; z *= f;
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
    let best = 9;
    for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) {
      const k = ((((Z + c + f) % f) * f + ((Y + b + f) % f)) * f + ((X + a + f) % f)) * 3;
      const dx = X + a + p[k] - x, dy = Y + b + p[k + 1] - y, dz = Z + c + p[k + 2] - z;
      best = Math.min(best, dx * dx + dy * dy + dz * dz);
    }
    return 1 - Math.min(1, Math.sqrt(best));
  };
}

/**
 * One shared noise volume. R broad billows, G cell noise, B fine grain, A wisps.
 * Hull grime and planet clouds both read it, so nothing needs a UV seam.
 */
export function createNoiseVolume(n = 64) {
  const r = rng(4711), a3 = gradient3(3, r), a6 = gradient3(6, r), a12 = gradient3(12, r), a24 = gradient3(24, r);
  const c5 = cells3(5, r), c10 = cells3(10, r), data = new Uint8Array(n * n * n * 4), byte = (v) => Math.max(0, Math.min(255, v * 255));
  for (let z = 0, i = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) {
    const u = x / n, v = y / n, w = z / n, p3 = a3(u, v, w), p6 = a6(u, v, w), p12 = a12(u, v, w), p24 = a24(u, v, w);
    data[i] = byte(0.5 + (p3 + p6 * 0.5 + p12 * 0.25) * 0.72);
    data[i + 1] = byte(c5(u, v, w) * 0.65 + c10(u, v, w) * 0.35);
    data[i + 2] = byte(0.5 + (p12 + p24 * 0.7) * 0.75);
    data[i + 3] = byte(1 - Math.abs(p6 + p12 * 0.5) * 2.4);
  }
  const t = new THREE.Data3DTexture(data, n, n, n);
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

/** Tileable 2D noise in 0..1, used while painting texture tiles. */
export function noise2(size, freq, seed, octaves = 4) {
  const r = rng(seed), out = new Float32Array(size * size);
  let amp = 1, total = 0;
  for (let o = 0; o < octaves; o++, amp *= 0.5) {
    const f = freq << o, g = new Float32Array(f * f * 2);
    for (let i = 0; i < f * f; i++) { const a = r() * Math.PI * 2; g[i * 2] = Math.cos(a); g[i * 2 + 1] = Math.sin(a); }
    total += amp;
    for (let y = 0, i = 0; y < size; y++) {
      const Y = (y / size) * f, y0 = Math.floor(Y), v = Y - y0, V = fade(v), y1 = (y0 + 1) % f;
      for (let x = 0; x < size; x++, i++) {
        const X = (x / size) * f, x0 = Math.floor(X), u = X - x0, U = fade(u), x1 = (x0 + 1) % f;
        const a = (y0 * f + x0) * 2, b = (y0 * f + x1) * 2, c = (y1 * f + x0) * 2, d = (y1 * f + x1) * 2;
        const top = (g[a] * u + g[a + 1] * v) * (1 - U) + (g[b] * (u - 1) + g[b + 1] * v) * U;
        const low = (g[c] * u + g[c + 1] * (v - 1)) * (1 - U) + (g[d] * (u - 1) + g[d + 1] * (v - 1)) * U;
        out[i] += (top * (1 - V) + low * V) * amp;
      }
    }
  }
  for (let i = 0; i < out.length; i++) out[i] = Math.max(0, Math.min(1, 0.5 + (out[i] / total) * 1.25));
  return out;
}

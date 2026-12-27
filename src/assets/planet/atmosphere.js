import * as THREE from 'three';

/** Air model in planet radii: a thin blue Rayleigh layer over a low, warm industrial haze. */
export const AIR = { top: 1.036, rayleigh: 0.0046, mie: 0.0017, betaR: [5.2, 18.5, 40], betaM: 24, betaO: [1.3, 2.2, 0.2] };
const ozone = (h) => Math.max(0, 1 - Math.abs(h - 0.015) / 0.008);

/** How much sunlight survives to height h when the sun stands at cosine mu. Read by both air and ground shading. */
export function createTransmittance(w = 256, h = 48) {
  const data = new Uint16Array(w * h * 4), half = THREE.DataUtils.toHalfFloat, STEPS = 48;
  for (let j = 0; j < h; j++) {
    const alt = (j / (h - 1)) ** 2 * (AIR.top - 1), r = 1 + alt;
    for (let i = 0; i < w; i++) {
      const u = (i / (w - 1)) * 2 - 1, mu = Math.sign(u) * u * u, b = r * mu, end = -b + Math.sqrt(Math.max(0, b * b - r * r + AIR.top * AIR.top));
      const graze = mu < 0 ? r * Math.sqrt(1 - mu * mu) - 1 : 1, open = Math.min(1, Math.max(0, (graze + 0.0022) / 0.003)), seen = open * open * (3 - 2 * open);
      let R = 0, M = 0, O = 0;
      for (let k = 0; k < STEPS; k++) { const t = ((k + 0.5) / STEPS) * end, q = Math.max(0, Math.sqrt(r * r + t * t + 2 * r * t * mu) - 1), d = end / STEPS; R += Math.exp(-q / AIR.rayleigh) * d; M += Math.exp(-q / AIR.mie) * d; O += ozone(q) * d; }
      const o = (j * w + i) * 4;
      for (let c = 0; c < 3; c++) data[o + c] = half(seen * Math.exp(-(AIR.betaR[c] * R + AIR.betaM * [1, 1.06, 1.18][c] * M + AIR.betaO[c] * O)));
      data[o + 3] = half(1);
    }
  }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

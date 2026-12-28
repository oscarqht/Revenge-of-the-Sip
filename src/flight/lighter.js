import * as THREE from 'three';
import { MeshoptSimplifier as Simplifier } from 'three/addons/libs/meshopt_simplifier.module.js';

/** The simplifier is a small WebAssembly module; wait for this before calling anything below. */
export const simplifierReady = Simplifier.ready;
const NAMES = ['position', 'normal', 'uv', 'aTint', 'aMask'];

/** Copy out only the vertices an index still uses. */
function keep(geometry, index) {
  const seat = new Map(), ix = new Uint32Array(index.length); index.forEach((v, k) => { if (!seat.has(v)) seat.set(v, seat.size); ix[k] = seat.get(v); });
  const out = new THREE.BufferGeometry(); for (const name of NAMES) { const a = geometry.attributes[name], n = a.itemSize, array = new a.array.constructor(seat.size * n); for (const [from, to] of seat) for (let k = 0; k < n; k++) array[to * n + k] = a.array[from * n + k]; out.setAttribute(name, new THREE.BufferAttribute(array, n, a.normalized)); }
  out.setIndex(new THREE.BufferAttribute(ix, 1)); out.boundingBox = geometry.boundingBox; out.boundingSphere = geometry.boundingSphere; return out;
}

/** A lighter copy that strays no more than `error` metres from the original; fittings smaller than that are dropped. */
export function lighten(geometry, error) {
  const p = geometry.attributes.position.array, [index] = Simplifier.simplify(geometry.index.array, p, 3, 0, error / Simplifier.getScale(p, 3), ['Prune']); return keep(geometry, index);
}

/** Lock a triangle at each extreme so even a thin fin or a mast survives the last reduction. */
function outlineLocks(g) {
  const p = g.attributes.position, ix = g.index.array, lock = new Uint8Array(p.count);
  for (let axis = 0; axis < 3; axis++) {
    let low = 0, high = 0;
    for (let k = 1; k < ix.length; k++) {
      const v = p.array[ix[k] * 3 + axis];
      if (v < p.array[ix[low] * 3 + axis]) low = k;
      if (v > p.array[ix[high] * 3 + axis]) high = k;
    }
    for (const k of [low, high]) for (let j = 0; j < 3; j++) lock[ix[k - k % 3 + j]] = 1;
  }
  return lock;
}

/** Hull and machinery as one rough shape of about `triangles` faces, for ships a few pixels long. Plain paint, no plating detail. */
export function roughen(geometries, triangles) {
  const total = geometries.reduce((n, g) => n + g.index.count / 3, 0), parts = geometries.map((g) => keep(g, Simplifier.simplifySloppy(g.index.array, g.attributes.position.array, 3, outlineLocks(g), Math.min(g.index.count, Math.max(24, Math.round((triangles * g.index.count) / 3 / total)) * 3), 1)[0])), out = new THREE.BufferGeometry();
  for (const name of NAMES) { const first = parts[0].attributes[name], n = parts.reduce((s, g) => s + g.attributes[name].array.length, 0), array = new first.array.constructor(n); let at = 0; for (const g of parts) { if (name !== 'uv') array.set(g.attributes[name].array, at); at += g.attributes[name].array.length; } out.setAttribute(name, new THREE.BufferAttribute(array, first.itemSize, first.normalized)); }
  const index = new Uint32Array(parts.reduce((s, g) => s + g.index.count, 0)); let at = 0, base = 0; for (const g of parts) { for (const v of g.index.array) index[at++] = v + base; base += g.attributes.position.count; } out.setIndex(new THREE.BufferAttribute(index, 1)); return out;
}

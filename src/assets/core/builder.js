import * as THREE from 'three';
import { rng } from './random.js';

class Grow {
  constructor(Type, size = 4096) { this.a = new Type(size); this.n = 0; }
  push(...v) { this.room(v.length); for (const x of v) this.a[this.n++] = x; }
  room(k) { if (this.n + k > this.a.length) { const b = new this.a.constructor(Math.max(this.a.length * 2, this.n + k)); b.set(this.a); this.a = b; } }
  done() { return this.a.slice(0, this.n); }
}

const FLIP = new THREE.Matrix4().makeScale(-1, 1, 1), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export const pose = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), Array.isArray(s) ? _s.set(...s) : _s.set(s, s, s));

/**
 * Collects parts into one mesh per surface type, so a ship of ten thousand pieces draws in a handful
 * of calls. Tints are linear colours; `metal` marks bare metal; masks drive wear, soot, windows and gloss.
 */
export class Builder {
  constructor(seed = 1) {
    this.r = rng(seed); this.sinks = new Map(); this.stack = [new THREE.Matrix4()];
    this.engines = []; this.sockets = {}; this.parts = 0;
    this.tint = [0.5, 0.5, 0.5];
  }

  get m() { return this.stack[this.stack.length - 1]; }

  /** Run fn inside a local frame. */
  with(matrix, fn) { this.stack.push(this.m.clone().multiply(matrix)); fn(this); this.stack.pop(); return this; }

  /** Build once as given and once mirrored across x, with the same random choices on both sides. */
  mirror(fn) {
    const seed = this.r.save(); fn(this, 1);
    this.r.load(seed); this.with(FLIP, () => fn(this, -1));
    return this;
  }

  add(part, o = {}) {
    const name = o.mat || 'hull';
    if (!this.sinks.has(name)) this.sinks.set(name, { p: new Grow(Float32Array), n: new Grow(Float32Array), t: new Grow(Float32Array), c: new Grow(Uint8Array), k: new Grow(Uint8Array), i: new Grow(Uint32Array) });
    const g = this.sinks.get(name), e = (o.m ? this.m.clone().multiply(o.m) : o.at || o.rot || o.s ? this.m.clone().multiply(pose(...(o.at || [0, 0, 0]), ...(o.rot || [0, 0, 0]), o.s || 1)) : this.m).elements;
    const det = e[0] * (e[5] * e[10] - e[6] * e[9]) - e[4] * (e[1] * e[10] - e[2] * e[9]) + e[8] * (e[1] * e[6] - e[2] * e[5]);
    const V = part.p.length / 3, base = g.p.n / 3, ou = part.fixed ? 0 : this.r() * 61, ov = part.fixed ? 0 : this.r() * 61;
    const byte = (x) => Math.max(0, Math.min(255, Math.round(x * 255)));
    const paint = (t, metal) => [byte(Math.sqrt(t[0])), byte(Math.sqrt(t[1])), byte(Math.sqrt(t[2])), byte(metal || 0)];
    const main = paint(o.tint || this.tint, o.metal), wear = o.wear ?? 1, soot = byte(o.soot || 0), win = byte(o.windows || 0), gloss = byte(o.gloss ?? 0.5);
    g.p.room(V * 3); g.n.room(V * 3); g.t.room(V * 2); g.c.room(V * 4); g.k.room(V * 4); g.i.room(part.i.length);
    for (let v = 0; v < V; v++) {
      const x = part.p[v * 3], y = part.p[v * 3 + 1], z = part.p[v * 3 + 2], a = part.n[v * 3], b = part.n[v * 3 + 1], c = part.n[v * 3 + 2];
      const nx = e[0] * a + e[4] * b + e[8] * c, ny = e[1] * a + e[5] * b + e[9] * c, nz = e[2] * a + e[6] * b + e[10] * c, l = Math.hypot(nx, ny, nz) || 1;
      g.p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
      g.n.push(nx / l, ny / l, nz / l); g.t.push(part.t[v * 2] + ou, part.t[v * 2 + 1] + ov);
      const own = part.c && part.c[v], col = own ? paint(own.tint || o.tint || this.tint, own.metal ?? o.metal) : main;
      g.c.push(col[0], col[1], col[2], col[3]);
      g.k.push(part.w ? byte(part.w[v] * wear) : 0, own?.soot !== undefined ? byte(own.soot) : soot, own?.windows !== undefined ? byte(own.windows) : win, own?.gloss !== undefined ? byte(own.gloss) : gloss);
    }
    for (let k = 0; k < part.i.length; k += 3) g.i.push(base + part.i[k], base + part.i[k + (det < 0 ? 2 : 1)], base + part.i[k + (det < 0 ? 1 : 2)]);
    this.parts++;
    return this;
  }

  /** True when the current frame is a mirror image, so lettering can be turned to stay readable. */
  get mirrored() { return this.m.determinant() < 0; }

  /** Name a point on the ship for later use: muzzles, seats, camera close-ups. */
  socket(name, x, y, z) { this.sockets[name] = new THREE.Vector3(x, y, z).applyMatrix4(this.m); return this; }

  /** @returns {Map<string, THREE.BufferGeometry>} */
  geometries() {
    const out = new Map();
    for (const [name, g] of this.sinks) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(g.p.done(), 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(g.n.done(), 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(g.t.done(), 2));
      geo.setAttribute('aTint', new THREE.BufferAttribute(g.c.done(), 4, true));
      geo.setAttribute('aMask', new THREE.BufferAttribute(g.k.done(), 4, true));
      geo.setIndex(new THREE.BufferAttribute(g.i.done(), 1));
      geo.computeBoundingBox(); geo.computeBoundingSphere();
      out.set(name, geo);
    }
    return out;
  }
}

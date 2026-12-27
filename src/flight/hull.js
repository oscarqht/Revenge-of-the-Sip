import * as THREE from 'three';

const NEAR = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

/**
 * A large ship's collision shape: a coarse grid of solid blocks laid over its plating, in ship space.
 * Open spaces the eye can see through, such as the carrier's hangar tunnel, stay open to fly through.
 */
export class BlockHull {
  /** @param {THREE.BufferGeometry[]} geometries solid parts  @param {THREE.Box3} box  @param {number} across blocks along the longest side */
  constructor(geometries, box, across = 144) {
    const size = box.getSize(new THREE.Vector3()), cell = this.cell = Math.max(size.x, size.y, size.z) / across;
    this.box = box; this.min = box.min.clone().addScalar(-1.5 * cell); // a clear border of one block all round
    [this.nx, this.ny, this.nz] = size.toArray().map((v) => Math.ceil(v / cell) + 3); this.solid = new Uint8Array(this.nx * this.ny * this.nz);
    for (const g of geometries) this.cover(g); this.fill();
  }
  index(x, y, z) { return (z * this.ny + y) * this.nx + x; }
  full(x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < this.nx && y < this.ny && z < this.nz && this.solid[this.index(x, y, z)] === 1; }
  /** Whether a point in ship space lies in a solid block. */
  holds(p) { const c = this.cell, m = this.min; return this.full(Math.floor((p.x - m.x) / c), Math.floor((p.y - m.y) / c), Math.floor((p.z - m.z) / c)); }

  /** Mark every block a triangle passes through, by stepping over it at less than half a block. */
  cover(g) {
    const p = g.attributes.position.array, ix = g.index.array, { cell, min } = this, step = cell * 0.45;
    for (let k = 0; k < ix.length; k += 3) {
      const a = ix[k] * 3, b = ix[k + 1] * 3, c = ix[k + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      const n = Math.max(1, Math.ceil(Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), Math.hypot(ux - vx, uy - vy, uz - vz)) / step));
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
        const s = i / n, t = j / n; this.solid[this.index(Math.floor((p[a] + ux * s + vx * t - min.x) / cell), Math.floor((p[a + 1] + uy * s + vy * t - min.y) / cell), Math.floor((p[a + 2] + uz * s + vz * t - min.z) / cell))] = 1;
      }
    }
  }
  /** Close the inside: whatever cannot be reached from open space is solid too. */
  fill() {
    const { nx, ny, nz, solid } = this, open = [0]; solid[0] = 2;
    while (open.length) {
      const i = open.pop(), x = i % nx, y = Math.floor(i / nx) % ny, z = Math.floor(i / (nx * ny));
      for (const [a, b, c] of NEAR) { const X = x + a, Y = y + b, Z = z + c; if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz) continue; const j = this.index(X, Y, Z); if (!solid[j]) { solid[j] = 2; open.push(j); } }
    }
    for (let i = 0; i < solid.length; i++) solid[i] = solid[i] === 2 ? 0 : 1;
  }

  /** Test a ball in ship space. Returns how far it reaches into the hull, and sets `away` to the direction out. */
  touch(p, r, away) {
    const { cell, min } = this, lo = (v, m) => Math.floor((v - r - m) / cell), hi = (v, m) => Math.floor((v + r - m) / cell); let depth = 0; away.set(0, 0, 0);
    for (let z = lo(p.z, min.z); z <= hi(p.z, min.z); z++) for (let y = lo(p.y, min.y); y <= hi(p.y, min.y); y++) for (let x = lo(p.x, min.x); x <= hi(p.x, min.x); x++) {
      if (!this.full(x, y, z)) continue;
      const bx = min.x + x * cell, by = min.y + y * cell, bz = min.z + z * cell, dx = p.x - Math.min(bx + cell, Math.max(bx, p.x)), dy = p.y - Math.min(by + cell, Math.max(by, p.y)), dz = p.z - Math.min(bz + cell, Math.max(bz, p.z)), d = Math.hypot(dx, dy, dz);
      if (d >= r) continue; const deep = r - d; depth = Math.max(depth, deep); if (d > 1e-6) { away.x += (dx / d) * deep; away.y += (dy / d) * deep; away.z += (dz / d) * deep; }
    }
    if (depth && away.lengthSq() < 1e-6) this.exit(p, away); // the middle is already inside: head for the nearest open block
    if (depth) away.normalize(); return depth;
  }
  exit(p, away) {
    const { cell, min } = this, at = [Math.floor((p.x - min.x) / cell), Math.floor((p.y - min.y) / cell), Math.floor((p.z - min.z) / cell)];
    for (let k = 1; k < 60; k++) for (const [a, b, c] of NEAR) if (!this.full(at[0] + a * k, at[1] + b * k, at[2] + c * k)) { away.set(a, b, c); return; }
    away.set(0, 1, 0);
  }
}

/** A small ship's collision shape: one box, drawn in a little from the tips of its wings and spikes. */
export class BoxHull {
  constructor(box, keep = 0.8) { this.centre = box.getCenter(new THREE.Vector3()); this.half = box.getSize(new THREE.Vector3()).multiplyScalar(keep / 2); }
  touch(p, r, away) {
    const c = this.centre, h = this.half, x = p.x - c.x, y = p.y - c.y, z = p.z - c.z, q = away.set(x - Math.min(h.x, Math.max(-h.x, x)), y - Math.min(h.y, Math.max(-h.y, y)), z - Math.min(h.z, Math.max(-h.z, z))), d = q.length();
    if (d >= r) { q.set(0, 0, 0); return 0; } if (d > 1e-6) { q.divideScalar(d); return r - d; }
    const gx = h.x - Math.abs(x), gy = h.y - Math.abs(y), gz = h.z - Math.abs(z), g = Math.min(gx, gy, gz); q.set(g === gx ? Math.sign(x) || 1 : 0, g === gy && g !== gx ? Math.sign(y) || 1 : 0, g === gz && g !== gx && g !== gy ? Math.sign(z) || 1 : 0); return r + g;
  }
}

/** Balls that stand in for the player's ship when it meets a hull: along the keel line, and one out on each wing. */
export function feelers(ship) {
  const { size, centre } = ship, r = Math.max(1.6, size.y * 0.42), at = (x, z) => new THREE.Vector3(centre.x + x, centre.y * 0.4, centre.z + z);
  return { r, points: [at(0, 0), at(0, -size.z / 2 + r), at(0, size.z / 2 - r), at(-size.x / 2 + r * 0.8, size.z * 0.08), at(size.x / 2 - r * 0.8, size.z * 0.08)] };
}

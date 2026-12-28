import * as THREE from 'three';

const NEAR = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

/**
 * A ship's collision shape: a coarse grid of solid blocks laid over its plating, in ship space.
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
    const { cell, min } = this, lo = (v, m) => Math.max(0, Math.floor((v - r - m) / cell)), hi = (v, m, n) => Math.min(n - 1, Math.floor((v + r - m) / cell)); let depth = 0; away.set(0, 0, 0);
    if (this.holds(p)) return r + this.exit(p, away);
    const x1 = hi(p.x, min.x, this.nx), y1 = hi(p.y, min.y, this.ny), z1 = hi(p.z, min.z, this.nz);
    for (let z = lo(p.z, min.z); z <= z1; z++) for (let y = lo(p.y, min.y); y <= y1; y++) for (let x = lo(p.x, min.x); x <= x1; x++) {
      if (!this.full(x, y, z)) continue;
      const bx = min.x + x * cell, by = min.y + y * cell, bz = min.z + z * cell, dx = p.x - Math.min(bx + cell, Math.max(bx, p.x)), dy = p.y - Math.min(by + cell, Math.max(by, p.y)), dz = p.z - Math.min(bz + cell, Math.max(bz, p.z)), d = Math.hypot(dx, dy, dz);
      if (d >= r) continue; const deep = r - d; depth = Math.max(depth, deep); if (d > 1e-6) { away.x += (dx / d) * deep; away.y += (dy / d) * deep; away.z += (dz / d) * deep; }
    }
    if (depth && away.lengthSq() < 1e-6) this.exit(p, away);
    if (depth) away.normalize(); return depth;
  }
  /** Find the closest open face. A point already inside must clear the block as well as its radius. */
  exit(p, away) {
    const { cell, min } = this;
    const x = (p.x - min.x) / cell, y = (p.y - min.y) / cell, z = (p.z - min.z) / cell;
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
    let best = Infinity;
    for (const [a, b, c] of NEAR) {
      let n = 1;
      while (this.full(i + a * n, j + b * n, k + c * n)) n++;
      const distance = n - 0.5 - ((x - i - 0.5) * a + (y - j - 0.5) * b + (z - k - 0.5) * c);
      if (distance < best) { best = distance; away.set(a, b, c); }
    }
    return best * cell;
  }
}

/** Sample the keel and the actual outboard hardpoints. The gap between the bomber drives stays open. */
export function feelers(ship) {
  // Resolve the core first if several probes are fully embedded in the same step.
  const { sockets, box, id } = ship, points = [new THREE.Vector3()], r = id === 'zonda' ? 1.8 : 1.45;
  const row = (x, y, start, end) => {
    const steps = Math.max(1, Math.ceil((end - start) / (1.9 * r)));
    for (let i = 0; i <= steps; i++) points.push(new THREE.Vector3(x, y, THREE.MathUtils.lerp(start, end, i / steps)));
  };
  row(0, 0, box.min.z + r, id === 'zonda' ? 6.3 : box.max.z - r);
  if (id === 'zonda') {
    for (const { x, y, z } of [sockets.engineL, sockets.engineR]) {
      row(x, y, -4.3, z - r);
      points.push(new THREE.Vector3(x * 0.52, -0.6, 0));
    }
  } else {
    for (const [name, tip] of Object.entries(sockets)) {
      if (!name.startsWith('gun')) continue;
      const x = tip.x, y = tip.y;
      row(x * 0.92, y * 0.91, tip.z + r * 0.8, 3.2);
      points.push(new THREE.Vector3(x * 0.56, y * 0.56, 2));
    }
  }
  return { r, points };
}

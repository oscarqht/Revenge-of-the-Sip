import * as THREE from 'three';
import { Craft } from './craft.js';
import { BlockHull, feelers } from './hull.js';
import { CRUISERS, SERIOUS, Traffic } from './traffic.js';

const L = new THREE.Vector3(), N = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), D = new THREE.Vector3();
export const PILOTED = ['sirocco', 'mistral', 'zonda'];

/** One shared collision grid per class, with fewer cells for the small craft. */
export function shapeOf(ship) {
  const solid = ship.group.children.filter((m) => /-(hull|mech|light)$/.test(m.name)).map((m) => m.geometry), large = CRUISERS.some((c) => c.id === ship.id);
  const hull = new BlockHull(solid, ship.box, large ? 144 : 24);
  const probes = PILOTED.includes(ship.id) ? (ship.hull ? sampleHull(hull) : feelers(ship)) : null;
  return { radius: ship.radius, hull, feelers: probes };
}

/** Cover the food-shaped ships, including the spoon and the tongs, directly from occupied cells. */
function sampleHull(hull) {
  const r = 2 * hull.cell, points = [new THREE.Vector3()], p = new THREE.Vector3();
  for (let z = 0; z < hull.nz; z++) for (let y = 0; y < hull.ny; y++) for (let x = 0; x < hull.nx; x++) {
    if (!hull.full(x, y, z)) continue;
    p.set(x + 0.5, y + 0.5, z + 0.5).multiplyScalar(hull.cell).add(hull.min);
    if (points.every((q) => q.distanceToSquared(p) > r * r)) points.push(p.clone());
  }
  return { r, points };
}

/** The game without its picture: the player's ship, everyone else, and what happens when they meet. */
export class Flight {
  /** @param {Map<string, ReturnType<typeof shapeOf>>} shapes @param layout traffic of the version being played */
  constructor(shapes, layout = SERIOUS) {
    this.shapes = shapes; this.traffic = new Traffic(shapes, layout);
    // The flight starts beside a busy lane, going its way, with the large ships spread across the view ahead.
    const lane = this.traffic.lanes[9];
    lane.path.at(lane.path.length * 0.76, P, D);
    this.start = { pos: P.clone().addScaledVector(L.set(-D.z, 0, D.x).normalize(), 80), heading: Math.atan2(D.x, -D.z) };
    this.start.pos.y -= layout.drop;
    this.choose('sirocco');
  }

  choose(kind) { this.player = new Craft(kind); this.player.radius = this.shapes.get(kind).radius; this.feel = this.shapes.get(kind).feelers; this.reset(); }
  /** Everything back to the opening moment. */
  restart() { this.traffic.restart(); this.reset(); }
  /** Only the player goes back to the start, or to the nearest spot beside it that stays clear for the next nine seconds. */
  reset() {
    const { pos, heading } = this.start, t = this.traffic, fwd = new THREE.Vector3(Math.sin(heading), 0, -Math.cos(heading)), right = new THREE.Vector3(-fwd.z, 0, fwd.x), speed = this.player.how.top * 0.6;
    for (let k = 0; k < 24; k++) { P.copy(pos).addScaledVector(right, (k % 4) * 45).y += Math.floor(k / 4) * 45; if (t.isClear(P.clone(), fwd, speed, t.time, 9, this.player.radius + 12)) break; }
    this.player.place(P, heading);
  }

  /** Move everything on by dt seconds. Returns the contacts made, each with its closing speed. */
  step(dt, stick) {
    const p = this.player, t = this.traffic, hits = []; t.update(dt, p);
    const near = t.craft.filter((c) => !c.away && c.pos.distanceToSquared(p.pos) < 260 * 260), big = t.large.filter((c) => c.pos.distanceTo(p.pos) < c.radius * 1.3 + 80), n = Math.max(1, Math.ceil(dt * 120), Math.ceil((Math.max(p.speed, p.vel.length()) * dt) / this.feel.r));
    for (let k = 1; k <= n; k++) {
      p.step(dt / n, stick);
      const ago = dt * (1 - k / n);
      for (const c of big) this.meet(c, ago, hits);
      for (const c of near) this.meet(c, ago, hits);
    }
    return hits;
  }
  /** Test one ship, taken back to where it was `ago` seconds before the end of the step. */
  meet(c, ago, hits) {
    const p = this.player, reach = c.radius * (c.large ? 1.3 : 1) + p.radius; D.copy(c.pos).addScaledVector(c.vel, -ago); if (D.distanceToSquared(p.pos) > reach * reach) return;
    Q.copy(c.quat).invert(); let depth = 0;
    for (const f of this.feel.points) { L.copy(f).applyQuaternion(p.quat).add(p.pos).sub(D).applyQuaternion(Q); const deep = c.hull.touch(L, this.feel.r, N); if (deep > depth) { depth = deep; P.copy(N); } }
    if (!depth) return; P.applyQuaternion(c.quat); const closing = p.bump(P, depth, c.vel); if (!closing) return; hits.push({ closing, with: c.id, large: !!c.large });
    if (!c.large) c.jolt.addScaledVector(P, -Math.min(5, 1.5 + closing * 0.03)); // the other ship gives way a little too
  }
}

import * as THREE from 'three';
import { rng } from '../assets/core/random.js';
import { LANES } from './lanes.js';

const TAU = Math.PI * 2, E = new THREE.Euler(0, 0, 0, 'YXZ'), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), Q = new THREE.Quaternion();
export const SMALL = ['sirocco', 'mistral', 'zonda', 'caltrop', 'billhook'];

/**
 * The large ships. Each cruises a wide level circle of its own around the middle of the flying area:
 * ring radius and height in metres, speed in metres a second (negative runs the other way), and where on the ring it starts.
 * Angles are in radians.
 * Escorts and collision blocks share that frame.
 */
export const CRUISERS = [
  { id: 'hollow-crown', ring: 4490, y: 546, speed: 15, from: 0.257, bank: -0.71 },
  { id: 'harmattan', ring: 2100, y: -560, speed: -16, from: 0.121 },
  { id: 'portcullis', ring: 3840, y: -579, speed: 13.5, from: 0.08, bank: -0.24 },
  { id: 'bardiche', ring: 1440, y: 492, speed: -19, from: 0.155, bank: 0.54 },
  { id: 'ranseur', ring: 2700, y: 40, speed: -20, from: 0.166, bank: 0.47 }, { id: 'ranseur', ring: 2700, y: 40, speed: -20, from: 0.784, bank: 0.47 },
  { id: 'levanter', ring: 1250, y: -210, speed: 22, from: 0.232 }, { id: 'levanter', ring: 1250, y: -210, speed: 22, from: 0.76 },
  { id: 'tramontane', ring: 1900, y: 190, speed: 24, from: 0.323 }, { id: 'tramontane', ring: 1900, y: 190, speed: 24, from: 0.063 }, { id: 'tramontane', ring: 1900, y: 190, speed: 24, from: 0.755 },
];
/** The breakfast fleet: the donut queen turns inward and tilts towards the lanes. */
export const CARTOON_CRUISERS = [
  { id: 'hollow-crown', ring: 4490, y: 820, speed: 15, from: 0.257, yaw: -1.88, pitch: -0.46, bank: 0.13 },
  { id: 'harmattan', ring: 2100, y: -560, speed: -16, from: 0.121 },
  { id: 'portcullis', ring: 3840, y: -635, speed: 13.5, from: 0.08, bank: -0.24 },
  { id: 'bardiche', ring: 1440, y: 492, speed: -19, from: 0.155, bank: 0.54 },
  { id: 'ranseur', ring: 2700, y: 40, speed: -20, from: 0.166, bank: 0.47 }, { id: 'ranseur', ring: 2700, y: 40, speed: -20, from: 0.784, bank: 0.47 },
  { id: 'levanter', ring: 1250, y: -210, speed: 22, from: 0.232 }, { id: 'levanter', ring: 1250, y: -210, speed: 22, from: 0.76 },
  { id: 'tramontane', ring: 1900, y: 190, speed: 24, from: 0.323 }, { id: 'tramontane', ring: 1900, y: 190, speed: 24, from: 0.063 }, { id: 'tramontane', ring: 1900, y: 190, speed: 24, from: 0.755 },
];

const oval = (x, y, z, lift, waves = 2, mid = [0, 0, 0]) => Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * TAU; return [mid[0] + x * Math.cos(a), mid[1] + y + lift * Math.sin(a * waves), mid[2] + z * Math.sin(a)]; });
const tunnel = (s) => [[s * 34, 20, 640], [s * 34, 18, 430], [s * 32, 16, 0], [s * 34, 18, -400], [s * 60, 30, -640], [s * 230, 60, -820], [s * 420, 70, -640], [s * 440, 60, 0], [s * 420, 60, 560], [s * 260, 50, 830], [s * 80, 28, 800]];
// Pass over the waffle runway, high enough to clear the bridge on the return leg.
const deckPass = (s) => [[s * 34, 126, 640], [s * 34, 319, 430], [s * 32, 334, 120], [s * 34, 188, -340], [s * 60, 160, -640], [s * 230, 60, -820], [s * 420, 70, -640], [s * 440, 60, 0], [s * 420, 60, 560], [s * 260, 50, 830], [s * 80, 28, 800]];
/** Small craft that stay with a large ship: loops flown around it, in its own frame, or fixed stations alongside. */
export const ESCORTS = [
  { host: 1, loop: tunnel(1), speed: 62, groups: [['sirocco', 3, 'thread'], ['mistral', 2, 'thread'], ['sirocco', 2, 'thread'], ['mistral', 2, 'thread']] },
  { host: 1, loop: tunnel(-1), speed: 62, groups: [['mistral', 2, 'thread'], ['sirocco', 3, 'thread'], ['mistral', 3, 'thread'], ['sirocco', 1, 'thread']] },
  { host: 2, loop: oval(238, 70, 648, 110), speed: 48, groups: [['caltrop', 5, 'loose'], ['caltrop', 2, 'loose'], ['caltrop', 6, 'loose'], ['caltrop', 2, 'loose']] },
  { host: 0, loop: oval(950, 75, 1050, 130), speed: 96, groups: [['billhook', 5, 'vee'], ['billhook', 2, 'loose'], ['caltrop', 6, 'loose'], ['billhook', 3, 'loose']] },
  { host: 3, loop: oval(358, 31, 389, 22, 1), speed: 55, groups: [['billhook', 3, 'vee'], ['billhook', 1, 'loose'], ['billhook', 2, 'loose']] },
  { host: 4, stations: [['caltrop', -60, 51, -40], ['caltrop', -74, -34, 0], ['caltrop', 60, 55, 30], ['caltrop', 72, -34, -10]] },
  { host: 5, stations: [['billhook', -62, 61, -60], ['billhook', 62, 61, -60]] },
  { host: 6, stations: [['sirocco', -78, 14, 30], ['sirocco', 78, 14, 30]] }, { host: 7, stations: [['zonda', -88, 4, 60], ['mistral', 74, 18, -20]] },
  { host: 8, stations: [['mistral', -46, 10, 24], ['mistral', 46, 10, 24]] }, { host: 10, stations: [['zonda', 58, 0, 40]] },
];
export const CARTOON_ESCORTS = [
  { host: 1, loop: deckPass(1), speed: 68, groups: [['sirocco', 3, 'thread'], ['mistral', 2, 'thread'], ['sirocco', 2, 'thread'], ['mistral', 2, 'thread']] },
  { host: 1, loop: deckPass(-1), speed: 68, groups: [['mistral', 2, 'thread'], ['sirocco', 3, 'thread'], ['mistral', 3, 'thread'], ['sirocco', 1, 'thread']] },
  { host: 2, loop: oval(238, 70, 648, 110), speed: 48, groups: [['caltrop', 5, 'loose'], ['caltrop', 2, 'loose'], ['caltrop', 6, 'loose'], ['caltrop', 2, 'loose']] },
  { host: 0, loop: oval(950, 75, 1050, 130), speed: 96, groups: [['billhook', 5, 'vee'], ['billhook', 2, 'loose'], ['caltrop', 6, 'loose'], ['billhook', 3, 'loose']] },
  { host: 3, loop: oval(358, 31, 389, 22, 1), speed: 55, groups: [['billhook', 3, 'vee'], ['billhook', 1, 'loose'], ['billhook', 2, 'loose']] },
  { host: 4, stations: [['caltrop', -60, 51, -40], ['caltrop', -74, -34, 0], ['caltrop', 60, 55, 30], ['caltrop', 72, -34, -10]] },
  { host: 5, stations: [['billhook', -62, 61, -60], ['billhook', 62, 61, -60]] },
  { host: 6, stations: [['sirocco', -78, 14, 30], ['sirocco', 78, 14, 30]] }, { host: 7, stations: [['zonda', -88, 4, 60], ['mistral', 74, 18, -20]] },
  { host: 8, stations: [['mistral', -46, 10, 24], ['mistral', 46, 10, 24]] }, { host: 10, stations: [['zonda', 58, 0, 40]] },
];

/**
 * Where each version of the game puts its traffic. `drop` is how far below the lane the player starts:
 * a climbing milk bomber needs the room to turn without clipping the croissant patrol crossing its nose.
 */
export const SERIOUS = { cruisers: CRUISERS, escorts: ESCORTS, drop: 0 };
export const CARTOON = { cruisers: CARTOON_CRUISERS, escorts: CARTOON_ESCORTS, drop: 45 };

/** A closed smooth path, stored as points an even distance apart. */
export class Loop {
  constructor(points, gap = 10) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), true, 'centripetal'); curve.arcLengthDivisions = 1200; this.length = curve.getLength(); const n = (this.n = Math.ceil(this.length / gap)); this.gap = this.length / n; this.p = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) curve.getPointAt(k / n, A).toArray(this.p, k * 3);
  }
  /** Point at s metres along, the way it runs there, and how sharply it bends to starboard (1 / metres). */
  at(s, pos, dir) {
    const { p, n, gap } = this, u = (((s % this.length) + this.length) % this.length) / gap, i = Math.floor(u) % n, f = u - Math.floor(u), k = (d) => ((i + d + n) % n) * 3, a = k(-1), b = k(0), c = k(1), d = k(2);
    // Catmull-Rom again between the stored points, so both place and direction are smooth.
    const w = [(-f + 2 * f * f - f * f * f) / 2, (2 - 5 * f * f + 3 * f * f * f) / 2, (f + 4 * f * f - 3 * f * f * f) / 2, (f * f * f - f * f) / 2], v = [(-1 + 4 * f - 3 * f * f) / 2, (-10 * f + 9 * f * f) / 2, (1 + 8 * f - 9 * f * f) / 2, (3 * f * f - 2 * f) / 2];
    pos.set(p[a] * w[0] + p[b] * w[1] + p[c] * w[2] + p[d] * w[3], p[a + 1] * w[0] + p[b + 1] * w[1] + p[c + 1] * w[2] + p[d + 1] * w[3], p[a + 2] * w[0] + p[b + 2] * w[1] + p[c + 2] * w[2] + p[d + 2] * w[3]);
    dir.set(p[a] * v[0] + p[b] * v[1] + p[c] * v[2] + p[d] * v[3], p[a + 1] * v[0] + p[b + 1] * v[1] + p[c + 1] * v[2] + p[d + 1] * v[3], p[a + 2] * v[0] + p[b + 2] * v[1] + p[c + 2] * v[2] + p[d + 2] * v[3]).normalize();
    return turned(p[b] - p[a], p[b + 2] - p[a + 2], p[d] - p[c], p[d + 2] - p[c + 2]) / (2 * gap);
  }
}
/** Angle between two level directions, positive to starboard. */
const turned = (x0, z0, x1, z1) => Math.atan2(x0 * z1 - z0 * x1, x0 * x1 + z0 * z1);

/** A wavy ring for the open lanes: middle, two radii, compass turn, rise and fall. */
export const wave = ({ mid, a, b, yaw, h, p, h2, q }) => Array.from({ length: 16 }, (_, k) => { const u = (k / 16) * TAU, x = a * Math.cos(u), z = b * Math.sin(u); return [mid[0] + x * Math.cos(yaw) - z * Math.sin(yaw), mid[1] + h * Math.cos(u + p) + h2 * Math.cos(2 * u + q), mid[2] + x * Math.sin(yaw) + z * Math.cos(yaw)]; });

/** Room each kind needs beside it in a group: about the width of its hull. */
const ROOM = { sirocco: 16, mistral: 13, zonda: 35, caltrop: 9, billhook: 13 };
/** How far a small craft wanders off its place in the group, in metres to the side, up and along, and how quickly each comes and goes. */
const DRIFT = { side: 7, up: 5, along: 7, w: [0.31, 0.27, 0.23] };
/**
 * Places in a group of n, as metres to starboard, up and astern, for ships that need w metres of room. `wide` is how far the group may spread to either side.
 * Nothing here is an even row: the open sky has loose bunches and ragged vees, and only the run past the carrier, one ship wide, is strung out.
 */
const PATTERN = {
  loose: (n, w, r, wide) => { const out = [], gap = w * 1.3 + 20; for (let k = 0; out.length < n; k++) { const a = r() * TAU, d = Math.sqrt(r()) * wide, p = [Math.cos(a) * d, Math.sin(a) * d * 0.75, r() * (gap * (0.8 + 0.35 * n) + k)]; if (out.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > gap)) out.push(p); } return out; },
  vee: (n, w, r) => Array.from({ length: n }, (_, k) => { const m = Math.ceil(k / 2), s = k % 2 ? 1 : -1; return [s * m * w * 1.35 + (r() - 0.5) * w * 0.25, m * -1.4 + (r() - 0.5) * w * 0.4, m * w * 1.6 + r() * w * 0.5]; }),
  thread: (n, w, r) => { let back = 0; return Array.from({ length: n }, () => { const p = [(r() - 0.5) * 10, (r() - 0.5) * 6, back]; back += 55 + r() * 110; return p; }); },
};
/** Share of the full drift each kind of group takes. */
const EASE = { loose: 1, vee: 0.25, thread: 0 };

/** Everyone else in the sky. Lanes, escorts and large ships follow the clock alone, so any moment can be worked out exactly. */
export class Traffic {
  /** @param {Map<string, { radius: number, hull: { touch: Function } }>} shapes collision shape of every kind of ship */
  constructor(shapes, layout = SERIOUS, seed = 4021) {
    this.shapes = shapes; this.r = rng(seed); this.time = 0; this.craft = []; this.large = layout.cruisers.map((c) => ({ ...c, large: true, radius: shapes.get(c.id).radius, hull: shapes.get(c.id).hull, pos: new THREE.Vector3(), quat: new THREE.Quaternion(), vel: new THREE.Vector3() }));
    this.lanes = LANES.map((l) => ({ ...l, path: new Loop(wave(l)) }));
    for (const l of this.lanes) this.fillLane({ path: l.path, speed: l.speed, groups: l.groups, wide: 40 });
    for (const e of layout.escorts) { if (e.loop) this.fillLane({ path: new Loop(e.loop, 8), speed: e.speed, groups: e.groups, wide: 28, host: this.large[e.host] }); else for (const [id, x, y, z] of e.stations) this.add(id, { host: this.large[e.host], station: new THREE.Vector3(x, y, z) }); }
    this.passes = Array.from({ length: 3 }, (_, k) => ({ wait: 2 + k * 2.6, craft: [] }));
    for (const g of this.passes) for (let k = 0; k < 3; k++) g.craft.push(this.add('mistral', { pass: g, seat: k, away: true }));
    this.set(0);
  }
  add(id, o) { const s = this.shapes.get(id), c = { id, radius: s.radius, hull: s.hull, pos: new THREE.Vector3(), quat: new THREE.Quaternion(), vel: new THREE.Vector3(), jolt: new THREE.Vector3(), sway: this.r() * TAU, away: false, ...o }; this.craft.push(c); return c; }
  /** Share a path out between groups: each gets a stretch, and starts somewhere inside it. */
  fillLane({ path, speed, groups, wide, host = null }) {
    const seats = groups.map(([id, n, pattern]) => PATTERN[pattern](n, ROOM[id], this.r, wide).map((q) => [id, ...q, EASE[pattern]])), long = seats.map((g) => Math.max(...g.map((q) => q[3])) + 60), spare = path.length - long.reduce((a, b) => a + b, 0); let s = 0;
    seats.forEach((g, i) => { const slack = spare / groups.length, lead = s + long[i] + slack * (0.2 + 0.6 * this.r()); for (const [id, right, up, back, ease] of g) this.add(id, { path, speed, start: lead - back, right, up, ease, host }); s += long[i] + slack; });
  }

  poseLarge(c, t, pos, quat, vel) {
    const a = c.from * TAU + (c.speed / c.ring) * t, s = Math.sign(c.speed), dx = -Math.sin(a) * s, dz = Math.cos(a) * s;
    pos.set(Math.cos(a) * c.ring, c.y, Math.sin(a) * c.ring);
    quat.setFromEuler(E.set(c.pitch || 0, Math.atan2(-dx, -dz) + (c.yaw || 0), c.bank || 0));
    vel.set(dx, 0, dz).multiplyScalar(Math.abs(c.speed));
  }
  /** Where a small craft is at time t. */
  pose(c, t, pos, quat, vel) {
    const bob = Math.sin(t * 0.7 + c.sway) * 0.9;
    if (c.pass) { const p = c.pass; pos.copy(c.origin).addScaledVector(p.dir, p.speed * (t - p.born)); vel.copy(p.dir).multiplyScalar(p.speed); quat.copy(p.quat); return; }
    if (c.station) { this.poseLarge(c.host, t, A, quat, vel); pos.copy(c.station); pos.y += bob; pos.applyQuaternion(quat).add(A); return; }
    // Each pilot wanders a little about the place kept in the group, and points and leans into it.
    const [wx, wy, wz] = DRIFT.w, k = c.ease, right = c.right + k * DRIFT.side * Math.sin(wx * t + c.sway), up = c.up + k * DRIFT.up * Math.sin(wy * t + c.sway * 2.3), v = c.speed;
    const bend = c.path.at(c.start + v * t + k * DRIFT.along * Math.sin(wz * t + c.sway * 1.7), pos, vel) - ((right - c.right) * wx * wx) / (v * v), heading = Math.atan2(vel.x, -vel.z) + (k * DRIFT.side * wx * Math.cos(wx * t + c.sway)) / v, level = Math.hypot(vel.x, vel.z);
    pos.x += (-vel.z / level) * right; pos.z += (vel.x / level) * right; pos.y += up + bob; quat.setFromEuler(E.set(Math.asin(vel.y), -heading, -Math.max(-1, Math.min(1, Math.atan((bend * v * v) / 16))) - Math.sin(t * 0.9 + c.sway) * 0.05)); vel.multiplyScalar(v);
    if (c.host) { this.poseLarge(c.host, t, B, Q, C); pos.applyQuaternion(Q).add(B); quat.premultiply(Q); vel.applyQuaternion(Q).add(C); }
  }

  /** Put the scheduled ships where they belong at time t. */
  set(t) { this.time = t; for (const c of this.large) this.poseLarge(c, t, c.pos, c.quat, c.vel); for (const c of this.craft) if (!c.away) this.pose(c, t, c.pos, c.quat, c.vel); }
  /** Start again from the opening moment. */
  restart(wait = 2) { this.passes.forEach((p, k) => { p.wait = wait + k * 2.6; for (const c of p.craft) c.away = true; }); for (const c of this.craft) c.jolt.set(0, 0, 0); this.set(0); }

  update(dt, player) {
    this.time += dt; if (player) this.passes.forEach((p) => this.runPass(p, dt, player)); this.set(this.time);
    for (const c of this.craft) if (c.jolt.lengthSq() > 1e-4) { c.jolt.multiplyScalar(Math.exp(-1.1 * dt)); c.pos.add(c.jolt); }
  }

  /** Two or three craft at a time are sent across the player's bows, or up from behind, to go by close at hand. */
  runPass(p, dt, player) {
    if (p.wait > 0) { p.wait -= dt; if (p.wait > 0) return; if (!this.sendPass(p, player)) { p.wait = 0.4; } return; }
    if (this.time - p.born > p.meet && A.copy(p.craft[0].pos).sub(player.pos).length() > 1800) { for (const c of p.craft) c.away = true; p.wait = 0.5 + this.r() * 3; }
  }
  sendPass(p, player) {
    const r = this.r, meet = 4.4, now = this.time, target = player.pos.clone(), forward = A.copy(player.fwd), v = player.vel.length();
    for (let t = 0; t < meet; t += 0.2) { forward.set(Math.sin(player.heading + player.turning * t) * Math.cos(player.pitch), Math.sin(player.pitch), -Math.cos(player.heading + player.turning * t) * Math.cos(player.pitch)); target.addScaledVector(forward, v * 0.2); } // where the player will be if the present turn goes on
    const chase = r() < 0.25 && v > 40, turn = (chase ? 0.1 + r() * 0.2 : 0.22 + r() * 0.75) * (r() < 0.5 ? -1 : 1), heading = Math.atan2(forward.x, -forward.z) + (chase ? 0 : Math.PI) + turn, climb = (r() - 0.5) * 0.24 + Math.asin(THREE.MathUtils.clamp(forward.y, -0.8, 0.8)) * (chase ? 1 : -1);
    const speed = chase ? v + 110 + r() * 60 : 130 + r() * 90, id = SMALL[Math.floor(r() * SMALL.length)], count = 1 + Math.floor(r() * 3), dir = new THREE.Vector3(Math.sin(heading) * Math.cos(climb), Math.sin(climb), -Math.cos(heading) * Math.cos(climb));
    // The nearest point of the pass lies off to one side, square to both paths, with the wingmen on the far side of the leader.
    const over = new THREE.Vector3().crossVectors(dir, forward).normalize(), side = new THREE.Vector3().crossVectors(over, dir).normalize(), a = r() < 0.6 ? (r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 0.9 : r() * TAU, off = over.multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a)).normalize(), miss = 20 + r() * 26 + player.radius * 0.6 + this.shapes.get(id).radius * 0.6;
    const quat = new THREE.Quaternion().setFromEuler(E.set(climb, -heading, (r() - 0.5) * 0.7)), origins = Array.from({ length: 3 }, (_, k) => target.clone().addScaledVector(off, miss + k * ROOM[id] * 1.4).addScaledVector(dir, -speed * meet - k * ROOM[id] * 1.5));
    for (let k = 0; k < count; k++) if (!this.isClear(origins[k], dir, speed, now, 14, this.shapes.get(id).radius, true)) return false;
    Object.assign(p, { born: now, meet, dir, speed, quat }); p.craft.forEach((c, k) => { c.away = k >= count; c.origin = origins[k]; if (c.id !== id) { const s = this.shapes.get(id); c.id = id; c.radius = s.radius; c.hull = s.hull; } }); return true;
  }
  /** Whether a straight run stays clear of every ship that keeps to the clock. */
  isClear(from, dir, speed, now, seconds, radius, wholePass = false) {
    const at = new THREE.Vector3(), pos = new THREE.Vector3(), quat = new THREE.Quaternion(), vel = new THREE.Vector3(), local = new THREE.Vector3(), away = new THREE.Vector3(), others = this.others ||= []; others.length = 0;
    for (const c of this.craft) if (!c.away && !c.pass) others.push(c);
    if (Math.abs(from.y) > 2200 || Math.abs(from.y + dir.y * speed * seconds) > 2200) return false;
    // A passing wing can stay near the player beyond the initial prediction. Its straight
    // course is safe once its projection on dir is beyond the entire orbit of each hull.
    // Player resets only need clearance for the requested flight time.
    const padding = 22, along = from.dot(dir);
    for (const c of this.large) {
      const reach = c.radius * 1.2 + radius + padding, edge = Math.hypot(c.ring, c.y) + reach;
      const end = wholePass ? (edge - along) / speed : seconds;
      // Bound the travel between samples, including the motion of a turning ship's extremities.
      const step = Math.min(0.25, 2 * padding / (speed + Math.abs(c.speed) * (1 + reach / c.ring)));
      for (let t = 0; t <= end; t += step) {
        at.copy(from).addScaledVector(dir, speed * t);
        if (Math.abs(at.y - c.y) > reach || Math.abs(Math.hypot(at.x, at.z) - c.ring) > reach) continue;
        this.poseLarge(c, now + t, pos, quat, vel);
        if (local.copy(at).sub(pos).lengthSq() > reach * reach) continue;
        if (c.hull.touch(local.applyQuaternion(quat.invert()), radius + padding, away) > 0) return false;
      }
    }
    for (const c of others) {
      // Coarse steps first, then the closest approach within each step.
      let gx = 0, gy = 0, gz = 0; for (let t = 0; t <= seconds; t += 1) { this.pose(c, now + t, pos, quat, vel); const x = pos.x - from.x - dir.x * speed * t, y = pos.y - from.y - dir.y * speed * t, z = pos.z - from.z - dir.z * speed * t; if (t) { const ux = x - gx, uy = y - gy, uz = z - gz, k = Math.max(0, Math.min(1, -(gx * ux + gy * uy + gz * uz) / (ux * ux + uy * uy + uz * uz + 1e-9))); if (Math.hypot(gx + ux * k, gy + uy * k, gz + uz * k) < radius + c.radius + 8) return false; } gx = x; gy = y; gz = z; }
    }
    return true;
  }

  /** Every ship now flying, small and large. */
  flying() { return this.large.length + this.craft.reduce((n, c) => n + (c.away ? 0 : 1), 0); }
}

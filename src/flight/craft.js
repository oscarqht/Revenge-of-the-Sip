import * as THREE from 'three';

const { clamp, lerp, smoothstep } = THREE.MathUtils, ease = (rate, dt) => 1 - Math.exp(-rate * dt), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Build up steering smoothly, drop the old rate as soon as an axis is released or reversed.
function steer(rate, target, response, dt) {
  return lerp(rate * target > 0 ? rate : 0, target, ease(response, dt));
}

/**
 * How each ship answers the controls. Speeds are metres a second, angles are radians.
 *   top, surge     speed at full power, and what boost adds
 *   pull, brakes   how briskly speed follows the power setting, and how hard the brakes bite
 *   turn, roll     fastest turn, and how quickly a bank comes on
 *   climb, nose    steepest climb or dive, and maximum pitch rate
 *   grip           how soon the ship travels where the nose points; a low figure slides wide
 *   weight         share of speed kept after touching another ship
 */
export const HANDLING = {
  sirocco: { top: 230, surge: 130, pull: 0.85, brakes: 1.9, turn: 0.82, roll: 3.4, climb: 1.2, nose: 1.15, grip: 4.2, weight: 0.45, boost: 5, refill: 9 },
  mistral: { top: 295, surge: 175, pull: 1.2, brakes: 2.3, turn: 1.12, roll: 5, climb: 1.3, nose: 1.6, grip: 6.5, weight: 0.35, boost: 4, refill: 8 },
  zonda: { top: 175, surge: 85, pull: 0.5, brakes: 1.2, turn: 0.5, roll: 1.9, climb: 1.0, nose: 0.68, grip: 2.4, weight: 0.65, boost: 7, refill: 12 },
};
/** The flying area, in metres from its middle. Past `soft` the ship is eased round; it never gets beyond `hard`. */
export const AREA = { soft: 5200, hard: 7000, softY: 1700, hardY: 2900 };
const BANK = 1.12, E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), READY = 0.12;

/**
 * Releasing the stick holds the nose on course while the wings roll level.
 * Heading 0 faces -Z and grows to starboard. Nothing here needs a screen.
 */
export class Craft {
  constructor(kind) {
    this.kind = kind; this.how = HANDLING[kind]; this.pos = new THREE.Vector3(); this.quat = new THREE.Quaternion(); this.fwd = new THREE.Vector3(0, 0, -1); this.along = new THREE.Vector3(0, 0, -1); this.vel = new THREE.Vector3(); this.knocked = new THREE.Vector3(); this.place(this.pos, 0);
  }
  place(pos, heading, power = 0.6) {
    this.pos.copy(pos); this.heading = heading; this.pitch = this.bank = this.turning = this.nodding = this.rolling = 0; this.power = power; this.speed = this.how.top * power; this.charge = 1; this.boosting = false; this.spent = false; this.braking = false; this.edge = this.pull = 0; this.returning = false; this.swerve = 0; this.knocked.set(0, 0, 0); this.point(); this.along.copy(this.fwd); this.vel.copy(this.fwd).multiplyScalar(this.speed);
  }
  point() { this.quat.setFromEuler(E.set(this.pitch, -this.heading, -this.bank)); this.fwd.set(0, 0, -1).applyEuler(E); }

  /** Steer the mouse mark, boundary assist and collision recovery by the angle left to go. */
  toward(heading, pitch) {
    return { x: clamp(wrap(heading - this.heading) * 2.6 / this.how.turn, -1, 1), y: clamp((pitch - this.pitch) * 2.6 / this.how.nose, -1, 1) };
  }

  /** @param {{ x: number, y: number, power: number, boost: boolean, brake: boolean }} stick x to starboard, y up; both and power run from -1 to 1 */
  step(dt, stick) {
    const h = this.how; let { x, y } = stick; const home = this.homeward(dt);
    if (home) { x = lerp(x, home.x, home.k); y = lerp(y, home.y, home.k); }
    if (this.swerve > 0) { this.swerve -= dt; const to = this.toward(this.clear.heading, this.clear.pitch); x = lerp(x, to.x, 0.85); y = lerp(y, to.y, 0.85); }

    this.power = clamp(this.power + stick.power * dt * 0.55, 0, 1); this.braking = !!stick.brake;
    if (!stick.boost) this.spent = this.charge < READY; // once it runs dry, boost waits for the key to be let go
    this.boosting = !!stick.boost && !stick.brake && !this.spent && this.charge > 0 && this.edge < 0.5; this.charge = clamp(this.charge + (this.boosting ? -dt / h.boost : dt / h.refill), 0, 1); if (this.charge === 0) this.spent = true;
    const want = this.braking ? 0 : h.top * this.power + (this.boosting ? h.surge : 0); this.speed += (want - this.speed) * ease(this.braking ? h.brakes : this.boosting ? h.pull * 1.8 : h.pull, dt); if (this.braking && this.speed < 0.5) this.speed = 0;

    // Let the wings roll independently so their bank cannot steer after release.
    this.rolling += (clamp((x * BANK - this.bank) * h.roll, -h.roll, h.roll) - this.rolling) * ease(9, dt); this.bank += this.rolling * dt;
    const turn = h.turn * (1 - 0.25 * clamp(this.speed / (h.top + h.surge), 0, 1));
    this.turning = steer(this.turning, x * turn, h.roll * 1.2, dt);
    this.nodding = steer(this.nodding, y * h.nose, 7, dt);
    if (this.turning) this.heading = wrap(this.heading + this.turning * dt);
    if (this.nodding) this.pitch = clamp(this.pitch + this.nodding * dt, -h.climb, h.climb);
    this.point();

    if (x || y) this.along.lerp(this.fwd, ease(h.grip, dt)).normalize();
    else this.along.copy(this.fwd);
    this.knocked.multiplyScalar(Math.exp(-1.7 * dt)); this.vel.copy(this.along).multiplyScalar(this.speed).add(this.knocked); this.pos.addScaledVector(this.vel, dt);
    const flat = Math.hypot(this.pos.x, this.pos.z); if (flat > AREA.hard) { this.pos.x *= AREA.hard / flat; this.pos.z *= AREA.hard / flat; } this.pos.y = clamp(this.pos.y, -AREA.hardY, AREA.hardY);
  }

  /** Past the soft edge, a growing pull on the stick back toward the middle. Well past it, the ship brings itself all the way back in. */
  homeward(dt) {
    const p = this.pos, flat = Math.hypot(p.x, p.z), out = Math.max((flat - AREA.soft) / (AREA.hard - AREA.soft), (Math.abs(p.y) - AREA.softY) / (AREA.hardY - AREA.softY)); this.edge = clamp(out, 0, 1);
    this.returning = out > (this.returning ? -0.04 : 0.2); this.pull += ((this.returning ? 1 : smoothstep(out, 0, 0.45)) - this.pull) * ease(1.6, dt); if (this.pull < 0.01) return null; const past = Math.abs(p.y) > AREA.softY * 0.95, to = this.toward(flat > AREA.soft * 0.6 ? Math.atan2(-p.x, p.z) : this.heading, past ? -Math.sign(p.y) * 0.6 : clamp(-p.y / 4000, -0.3, 0.3)); return { ...to, k: this.pull };
  }

  /**
   * Meet another ship. `away` points out of it, `its` is how it is moving. The ship is pushed clear, thrown back a little,
   * slowed, and turned to slide past. Returns the closing speed, or 0 if the two were already parting.
   */
  bump(away, depth, its = null) {
    this.pos.addScaledVector(away, depth + 0.02); V.copy(this.vel); if (its) V.sub(its); const closing = -V.dot(away); if (closing <= 0.5) return 0;
    this.speed *= this.how.weight; this.knocked.addScaledVector(away, 14 + closing * (0.62 - this.how.weight * 0.35)); this.knocked.clampLength(0, 170); this.boosting = false;
    const into = Math.min(0, this.along.dot(away)); this.along.addScaledVector(away, -1.2 * into); if (this.along.lengthSq() < 0.04) this.along.set(-away.z, 0.25, away.x); this.along.normalize();
    const f = V.copy(this.fwd), nose = f.dot(away); if (nose < 0.15) { f.addScaledVector(away, 0.3 - nose); if (f.lengthSq() < 0.12) f.set(-away.z, 0.2, away.x).addScaledVector(away, 0.3); f.normalize(); this.clear = { heading: Math.atan2(f.x, -f.z), pitch: Math.asin(clamp(f.y, -0.9, 0.9)) }; this.swerve = 0.7; }
    return closing;
  }
}

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Orbit camera with smooth moves between framed views. Any drag or scroll takes over from a move. */
export class Rig {
  constructor(camera, dom) {
    this.camera = camera; this.dom = dom; this.move = null; this.clock = 0; this.touched = -9;
    const c = this.controls = new OrbitControls(camera, dom);
    c.enableDamping = true; c.dampingFactor = 0.07; c.rotateSpeed = 0.55; c.zoomSpeed = 1.2; c.enablePan = false; c.autoRotateSpeed = 0.45;
    const take = () => { this.move = null; this.touched = this.clock; };
    dom.addEventListener('pointerdown', take); dom.addEventListener('wheel', take, { passive: true });
  }

  /** Limits: distances in the current unit, plus optional azimuth and polar spans in radians. */
  limit({ min, max, azimuth = null, polar = [0.03, Math.PI - 0.03], free = false }) {
    const c = this.controls; c.minDistance = min; c.maxDistance = max; [c.minAzimuthAngle, c.maxAzimuthAngle] = azimuth || [-Infinity, Infinity]; [c.minPolarAngle, c.maxPolarAngle] = polar; c.zoomToCursor = free; c.enablePan = free;
  }

  /** Go to a view: orbit point, direction from it to the camera, and distance. */
  go({ target, dir, dist }, seconds = 1.4) {
    const d = dir.clone().normalize(), to = { t: target.clone(), az: Math.atan2(d.x, d.z), el: Math.asin(THREE.MathUtils.clamp(d.y, -1, 1)), r: dist };
    if (!seconds) { this.move = null; this.place(to.t, to.az, to.el, to.r); this.controls.update(); return; }
    const o = this.camera.position.clone().sub(this.controls.target), r = o.length() || 1;
    this.move = { from: { t: this.controls.target.clone(), az: Math.atan2(o.x, o.z), el: Math.asin(THREE.MathUtils.clamp(o.y / r, -1, 1)), r }, to, k: 0, seconds };
  }
  place(t, az, el, r) { this.controls.target.copy(t); this.camera.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(r).add(t); this.camera.lookAt(t); }

  nudge(az, el, zoom = 1) {
    this.move = null; this.touched = this.clock; const c = this.controls, o = this.camera.position.clone().sub(c.target), s = new THREE.Spherical().setFromVector3(o);
    s.theta = THREE.MathUtils.clamp(s.theta + az, c.minAzimuthAngle, c.maxAzimuthAngle); s.phi = THREE.MathUtils.clamp(s.phi + el, c.minPolarAngle, c.maxPolarAngle); s.radius = THREE.MathUtils.clamp(s.radius * zoom, c.minDistance, c.maxDistance);
    this.camera.position.setFromSpherical(s).add(c.target); this.camera.lookAt(c.target); c.update();
  }

  /** Move in or out by a ratio, carrying any move in progress along. */
  rescale(k) {
    if (this.move) { this.move.from.r *= k; this.move.to.r *= k; return; }
    const c = this.controls, o = this.camera.position.clone().sub(c.target); this.camera.position.copy(c.target).add(o.setLength(THREE.MathUtils.clamp(o.length() * k, c.minDistance, c.maxDistance))); c.update();
  }

  get distance() { return this.camera.position.distanceTo(this.controls.target); }

  update(dt, spin) {
    this.clock += dt;
    if (this.move) {
      const m = this.move, k = ease(Math.min(1, (m.k += dt / m.seconds))), a = m.from, b = m.to;
      this.place(a.t.clone().lerp(b.t, k), a.az + wrap(b.az - a.az) * k, a.el + (b.el - a.el) * k, Math.exp(Math.log(a.r) + (Math.log(b.r) - Math.log(a.r)) * k)); if (m.k >= 1) { this.move = null; this.controls.update(); } return;
    }
    this.controls.autoRotate = spin && this.clock - this.touched > 1.6; this.controls.update(dt);
  }
}

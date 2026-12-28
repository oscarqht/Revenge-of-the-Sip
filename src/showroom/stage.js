import * as THREE from 'three';
import { AssetKit, assembleShip, byId, createStars, FLEET, LAYER, Planet } from '../assets/index.js';
import { figure } from '../assets/core/fittings.js';
import { arrangeFormation, arrangeLineup } from './fleet.js';
import { Pipeline } from './pipeline.js';
import { Rig } from './rig.js';

const SUN_POWER = 10, V = (x, y, z) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180;
/** Direction to look from: azimuth 0 is dead ahead of the bow, positive to starboard. */
export const bearing = (az, el) => V(Math.sin(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), -Math.cos(az * RAD) * Math.cos(el * RAD));

/**
 * The ships' stretch of orbit sits on the line between day and night. The planet's sun stands on the
 * horizon to port; hulls take the same light from higher up, as a film crew would cheat it, so their
 * upper surfaces still read. The formation is lit from the camera's right.
 */
const ORBIT = { eye: V(0, 1.052, 0), sun: V(-0.99, 0.045, 0.12).normalize(), key: V(-0.80, 0.56, 0.06).normalize(), pole: new THREE.Quaternion(-0.215, 0.586, -0.7673, -0.147).normalize() };
const GLOBE = { sun: V(-0.60, 0.50, 0.62).normalize(), pole: new THREE.Quaternion(0.2, 0.31, 0.12, 0.92).normalize() };
export { ORBIT };
/** What each ship is measured against when scale is switched on. */
export const SCALE_AGAINST = { sirocco: 'figure', mistral: 'figure', zonda: 'sirocco', tramontane: 'sirocco', levanter: 'sirocco', harmattan: 'levanter', caltrop: 'figure', billhook: 'figure', ranseur: 'levanter', bardiche: 'levanter', portcullis: 'bardiche', 'hollow-crown': 'bardiche' };

export const SHIP_VIEWS = [{ id: 'quarter', label: 'Three-quarter', az: -42, el: 13 }, { id: 'side', label: 'Side', az: -90, el: 2 }, { id: 'top', label: 'Top', az: -90, el: 84 }, { id: 'front', label: 'Front', az: -8, el: 5 }, { id: 'rear', label: 'Rear', az: -146, el: 14 }];
/** Where the camera stands around the planet: degrees from the sun, latitude, distance in radii, and how far to look up from the ground toward the horizon. */
export const GLOBE_VIEWS = [{ id: 'dusk', label: 'Terminator', turn: 124, el: 4, dist: 4.1 }, { id: 'day', label: 'Day side', turn: 14, el: 6, dist: 4.1 }, { id: 'night', label: 'Night side', turn: 150, el: 2, dist: 4.1 }, { id: 'low-day', label: 'Low orbit, day', turn: 46, el: -16, dist: 1.5, tilt: 29 }, { id: 'low-night', label: 'Low orbit, night', turn: 116, el: -34, dist: 1.5, tilt: 29 }];

/** The ship's outermost vertices in many directions: enough to frame it exactly without visiting every point. */
export function outline(ship, count = 180) {
  const dirs = Array.from({ length: count }, (_, k) => { const y = 1 - (2 * (k + 0.5)) / count, a = k * 2.399963, r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y, Math.sin(a) * r]; }), best = dirs.map(() => [-Infinity, 0, 0, 0]);
  for (const m of ship.group.children) { if (m.name.endsWith('exhaust')) continue; const p = m.geometry.attributes.position.array; for (let i = 0; i < p.length; i += 3) for (let k = 0; k < count; k++) { const d = dirs[k], v = p[i] * d[0] + p[i + 1] * d[1] + p[i + 2] * d[2]; if (v > best[k][0]) best[k] = [v, p[i], p[i + 1], p[i + 2]]; } }
  return [...new Map(best.map((b) => [b.slice(1).join(), V(b[1], b[2], b[3])])).values()];
}

/** Minimum distance for the hull to fit a frustum with these horizontal and vertical slopes. */
export function fitDistance(points, centre, dir, wide, tall) {
  const d = dir.clone().normalize(), r = V(0, 1, 0).cross(d).normalize(), u = d.clone().cross(r), q = V();
  let distance = 0;
  for (const p of points) {
    q.copy(p).sub(centre);
    distance = Math.max(distance, q.dot(d) + Math.max(Math.abs(q.dot(r)) / wide, Math.abs(q.dot(u)) / tall));
  }
  return distance;
}

/** Owns the renderer, light, planet and ships. Page layout only tells it which part of the screen is free. */
export class Stage {
  constructor(canvas) {
    this.canvas = canvas; this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false });
    this.pipeline = new Pipeline(this.renderer); this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 1000); this.rig = new Rig(this.camera, canvas);
    this.ships = new Map(); this.extras = new Map(); this.time = 0; this.fade = 0; this.fadeTo = 1; this.pending = null; this.mode = null; this.spin = true; this.calm = false;
    this.free = { left: 0, right: 0, top: 0, bottom: 0 }; this.shift = V(0, 0, 0); this.angle = 0;
  }

  /** Build every asset in steps, so the page can report progress between them. */
  async load(report = () => {}) {
    const steps = [['Preparing materials', () => { this.kit = new AssetKit(); }], ['Building the city planet', () => this.buildWorld()], ...FLEET.map((spec) => [`Building ${spec.name}`, () => this.addShip(spec)]), ['Lighting the scene', () => { this.extras.set('figure', this.assemble({ id: 'figure', seed: 1, build: figure, look: byId('sirocco').look })); this.enterOrbit(ORBIT.key); this.lightFromSky(); }]];
    for (let k = 0; k < steps.length; k++) { report(steps[k][0], k / steps.length); await new Promise((r) => setTimeout(r, 12)); steps[k][1](); }
    report('Ready', 1);
  }
  buildWorld() {
    this.planet = new Planet(this.renderer, { volume: this.kit.volume, sunPower: SUN_POWER }); this.stars = createStars(this.planet); this.planet.mesh.layers.set(LAYER.sky); this.stars.layers.set(LAYER.sky);
    this.sun = new THREE.DirectionalLight(new THREE.Color(1, 0.955, 0.88), SUN_POWER); this.rim = new THREE.DirectionalLight(new THREE.Color(0.52, 0.72, 1), SUN_POWER * 0.15);
    this.scene.add(this.planet.mesh, this.stars, this.sun, this.sun.target, this.rim, this.rim.target);
  }
  assemble(spec) {
    const ship = assembleShip(spec, this.kit); ship.group.visible = false; this.scene.add(ship.group); ship.points = outline(ship);
    return ship;
  }
  addShip(spec) { this.ships.set(spec.id, this.assemble(spec)); }
  all() { return [...this.ships.values(), ...this.extras.values()]; }

  /** Point the sun and the hull key light. `eye` is the viewer's place in planet radii. */
  setOrbit(eye, sun, key = sun) {
    this.planet.observer.copy(eye); this.planet.sun.copy(sun).normalize(); this.key = key.clone().normalize();
    this.sun.position.copy(this.key).multiplyScalar(1e5); this.rim.position.set(-this.key.x * 0.7, 0.42, 0.85).multiplyScalar(1e5); this.seeSun();
  }
  seeSun() { const eye = this.planet.observer, s = this.planet.sun, b = eye.dot(s), low = b < 0 ? Math.sqrt(Math.max(0, eye.lengthSq() - b * b)) : 9; this.sunSeen = THREE.MathUtils.smoothstep(low, 1.002, 1.014); }
  enterOrbit(key) { this.planet.pole.copy(ORBIT.pole); this.angle = 0; this.planet.turn(0); this.setOrbit(ORBIT.eye, ORBIT.sun, key); }

  /** Reflections come from the real surroundings, plus soft cards standing in for the sun's glare and a cool edge light. */
  lightFromSky() {
    const sky = new THREE.Scene(), u = this.planet.uniforms, back = new THREE.Mesh(this.planet.mesh.geometry, this.planet.mesh.material); back.frustumCulled = false; sky.add(back); u.uSunDisc.value = 0;
    const card = (dir, size, c) => { const m = new THREE.Mesh(new THREE.CircleGeometry(size, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), side: THREE.DoubleSide })); m.position.copy(dir).normalize().multiplyScalar(10); m.lookAt(0, 0, 0); m.renderOrder = 5; sky.add(m); };
    card(this.key, 4.6, [2.4, 2.15, 1.8]); card(V(-this.key.x, 0.4, -this.key.z), 4.4, [0.44, 0.6, 0.9]); card(V(0.2, 1, 0.3), 5.5, [0.17, 0.19, 0.235]); card(V(0.1, -1, 0), 6, [0.13, 0.105, 0.08]);
    const pm = new THREE.PMREMGenerator(this.renderer); this.sky?.dispose(); this.sky = pm.fromScene(sky, 0, 0.1, 100, { size: 256 }); this.scene.environment = this.sky.texture; pm.dispose(); u.uSunDisc.value = 1;
  }

  resize(w, h, scale) {
    this.size = { w, h, scale }; const W = Math.round(w * scale), H = Math.round(h * scale); this.renderer.setPixelRatio(1); this.renderer.setSize(W, H, false); this.pipeline.setSize(W, H);
    this.camera.aspect = w / h; if (this.stars) this.stars.material.uniforms.uPx.value = Math.max(1, scale); this.centreView(1);
  }
  /** Slide the picture so the subject sits in the middle of whatever the panels leave open. */
  centreView(k) {
    const { w, h } = this.size, f = this.free; this.shift.lerp(V((f.right - f.left) / 2, (f.bottom - f.top) / 2, 0), k); this.camera.setViewOffset(w, h, this.shift.x, this.shift.y, w, h); this.camera.updateProjectionMatrix();
  }

  /** Distance at which every point fits the open part of the screen when seen from `dir`. */
  fit(points, centre, dir, fill = 0.94) {
    const { w, h } = this.size, f = this.free, tv = Math.tan((this.camera.fov / 2) * RAD), wide = tv * (w / h) * fill * Math.max(0.35, (w - f.left - f.right) / w), tall = tv * fill * Math.max(0.4, (h - f.top - f.bottom) / h);
    return fitDistance(points, centre, dir, wide, tall);
  }
  show(ids) { for (const s of this.all()) s.group.visible = false; ids.forEach((id) => { const s = this.ships.get(id) || this.extras.get(id); s.group.visible = true; }); }
  rest(ship) { ship.group.position.set(0, 0, 0); ship.group.rotation.set(0, 0, 0); }

  showShip(id, view, seconds) {
    const ship = this.ships.get(id), fresh = this.mode !== 'ship' || this.focus !== ship; this.mode = 'ship'; this.focus = ship;
    if (fresh) { this.camera.fov = 32; this.rest(ship); this.show([id]); this.enterOrbit(ORBIT.key); this.all().forEach((s) => { s.shadowSize = s === ship ? 4096 : 1024; }); this.measured = null; }
    this.rig.limit({ min: ship.radius * 0.22, max: ship.radius * 7 }); this.aim(view, fresh ? 0 : seconds);
  }
  aim(view, seconds = 1.4) {
    this.view = view; const t = this.calm ? 0 : seconds;
    if (view.at) { this.rig.go({ target: V(...view.at), dir: V(...view.from), dist: this.span(view.span) }, t); return; }
    const dir = view.id === 'quarter' ? bearing(...this.focus.spec.quarter) : bearing(view.az, view.el), { points, centre } = this.subject(), dist = this.fit(points, centre, dir); this.allow(dist); this.rig.go({ target: centre, dir, dist }, t);
  }
  /** What a ship view frames: the ship, plus whatever stands beside it for scale. */
  subject() {
    const ship = this.focus, m = this.measured; if (!m) return { points: ship.points, centre: ship.centre.clone() };
    const points = ship.points.concat(m.points.map((p) => p.clone().add(m.group.position))); return { points, centre: new THREE.Box3().setFromPoints(points).getCenter(V()) };
  }
  /** Distance at which this many metres fill the open width. */
  span(metres) { const { w, h } = this.size, f = this.free, width = Math.min(w - f.left - f.right, (h - f.top - f.bottom) * 1.6); return (metres / 2) * (h / width) / Math.tan((this.camera.fov / 2) * RAD); }
  /** A narrow window needs a longer view, so the outer limit gives way to it. */
  allow(dist) { const c = this.rig.controls; c.maxDistance = Math.max(c.maxDistance, dist * 1.15); }

  /** Distance at which the subject fits the open area from where the camera is now, or null where distance is not what frames it. */
  reach() {
    const dir = this.camera.position.clone().sub(this.rig.controls.target);
    if (this.mode === 'globe') return dir.length() < 2 ? null : this.globeReach();
    if (this.mode === 'fleet') return this.layout === 'lineup' ? this.lineupDistance(this.home, dir) : null;
    if (this.view.at) return this.span(this.view.span);
    const { points, centre } = this.subject(); return this.fit(points, centre, dir);
  }
  /** Change the window size, then move in or out so the subject still fills the same share of the open area. */
  refit(change) { const before = this.mode && this.reach(); change(); const now = before && this.reach(); if (now) { this.allow(now); this.rig.rescale(now / before); } }

  /** Bring a known object alongside, at true size. Returns its id, or null when switched off. */
  measure(on) {
    const ship = this.focus, id = SCALE_AGAINST[ship.id], other = this.ships.get(id) || this.extras.get(id); if (this.measured) { this.measured.group.visible = false; this.measured = null; }
    if (on) { this.rest(other); const out = ship.size.x / 2 + other.size.x / 2 + Math.max(1.1, other.size.z * 0.16); other.group.position.set(ship.centre.x - out - other.centre.x, ship.id === 'hollow-crown' ? -60 : id === 'figure' ? ship.centre.y - other.centre.y : 0, ship.box.min.z * 0.42 - other.centre.z); other.group.visible = true; this.measured = other; }
    if (!this.view?.at) this.aim(this.view); return on ? id : null;
  }

  showGlobe(view, seconds) {
    const fresh = this.mode !== 'globe'; this.mode = 'globe'; this.focus = null; this.measured = null;
    if (fresh) { this.show([]); this.camera.fov = 32; this.planet.pole.copy(GLOBE.pole); this.angle = 0; this.planet.turn(0); this.setOrbit(V(0, 0, 4), GLOBE.sun); }
    this.view = view; const s = GLOBE.sun, az = Math.atan2(s.x, s.z) + view.turn * RAD, el = view.el * RAD, dir = V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const time = fresh || this.calm ? 0 : seconds; this.rig.limit(view.tilt ? { min: 0.12, max: 1.9 } : { min: 1.16, max: 7 });
    if (view.tilt) { const from = dir.clone().multiplyScalar(view.dist), look = dir.clone().negate(); look.applyAxisAngle(look.clone().cross(V(0, 1, 0)).normalize(), view.tilt * RAD); const reach = this.toGround(from, look); this.rig.go({ target: from.addScaledVector(look, reach), dir: look.negate(), dist: reach }, time); return; }
    const dist = Math.max(view.dist, this.globeReach()); this.allow(dist); this.rig.go({ target: V(0, 0, 0), dir, dist }, time);
  }
  /** How far a look from orbit travels before it meets the ground. */
  toGround(from, look) { const b = from.dot(look); return -b - Math.sqrt(Math.max(0, b * b - from.lengthSq() + 1)); }
  /** Distance at which the whole planet fits the open area. */
  globeReach() { const { w, h } = this.size, f = this.free, open = Math.min(w - f.left - f.right, h - f.top - f.bottom) / h; return 1.045 / Math.sin(Math.atan(Math.tan(16 * RAD) * open * 0.97)); }

  showFleet(layout, seconds = 1.4) {
    const fresh = this.mode !== 'fleet' || this.layout !== layout; this.mode = 'fleet'; this.focus = null; this.measured = null; this.layout = layout;
    if (!fresh) { if (layout === 'lineup') this.rig.limit(this.spread(this.home)); this.rig.go(this.home, this.calm ? 0 : seconds); return; }
    this.show(FLEET.map((s) => s.id)); this.all().forEach((s) => { s.shadowSize = s.size.z > 100 ? 2048 : 1024; });
    const a = layout === 'lineup' ? arrangeLineup(this.ships, FLEET.map((s) => s.id)) : arrangeFormation(this.ships); this.enterOrbit(layout === 'lineup' ? ORBIT.key : V(-0.72, 0.52, 0.34)); this.camera.fov = a.fov || this.wideEnough(a.frame); this.rig.limit({ min: 0, max: Infinity });
    if (layout === 'lineup') { a.points = [...this.ships.values()].flatMap((s) => s.points.map((p) => p.clone().applyMatrix4(s.group.matrixWorld))); this.spread(a); }
    this.ships.forEach((s) => { s.anchor = s.group.position.clone(); s.lean = s.group.rotation.clone(); }); this.home = a; this.rig.go(a, 0); this.rig.limit(a);
  }

  /** Leave at least 24 pixels above the top tier for its labels on a short screen. */
  lineupDistance(a, dir) {
    const height = this.size.h - this.free.top - this.free.bottom;
    return this.fit(a.points, a.target, dir, Math.min(0.9, 1 - 48 / Math.max(120, height)));
  }
  spread(a) { a.dist = this.lineupDistance(a, a.dir); a.max = Math.max(a.max, a.dist * 1.15); return a; }
  /** Field of view that keeps the staged formation inside the open part of the screen. */
  wideEnough({ across, up }) { const { w, h } = this.size, f = this.free; return (2 / RAD) * Math.atan(1.12 * Math.max(up / Math.max(0.4, (h - f.top - f.bottom) / h), across / (Math.max(0.35, (w - f.left - f.right) / w) * (w / h)))); }

  /** Open space between the camera and the closest hull. The near plane sits as far out as this allows, which keeps plates on distant ships from flickering. */
  clearance() { const v = V(); return Math.min(...[...this.ships.values()].map((s) => v.copy(s.centre).applyMatrix4(s.group.matrixWorld).distanceTo(this.camera.position) - s.radius)); }

  /** Cut to black, change the scene, and come back up. */
  cut(change) { if (this.calm || this.mode === null) { change(); this.fade = this.mode === null ? 0 : 1; this.fadeTo = 1; return; } this.pending = change; this.fadeTo = 0; }

  update(dt) {
    this.time += dt; this.fade += Math.sign(this.fadeTo - this.fade) * Math.min(Math.abs(this.fadeTo - this.fade), dt / (this.fadeTo ? 0.55 : 0.22));
    if (this.pending && this.fade <= 0.001) { const f = this.pending; this.pending = null; f(); this.fadeTo = 1; }
    this.centreView(1 - Math.exp(-dt * 7));
    // Keep the same zoom relative to the outline as the ship turns broadside.
    const before = this.spin && this.mode === 'ship' && !this.view.at && !this.rig.move && this.reach();
    this.rig.update(dt, this.spin && this.mode !== 'fleet');
    if (before && this.rig.controls.autoRotate) {
      const now = this.reach(); this.allow(now); this.rig.rescale(now / before);
    }
    this.angle += dt * (this.mode === 'globe' ? 0.0035 : 0.0007); this.planet.turn(this.angle);
    const cam = this.camera, p = cam.position;
    if (this.mode === 'globe') { if (p.length() < 1.03) p.setLength(1.03); this.planet.observer.copy(p); this.seeSun(); cam.near = 0.01; cam.far = 20; }
    else if (this.mode === 'ship') { const D = p.distanceTo(this.focus.centre), R = this.focus.radius; cam.near = Math.max(D - R * 1.2, R * 0.004); cam.far = D + R * 1.4 + (this.measured ? this.measured.radius * 2 + this.focus.size.x : 0); }
    else if (this.mode === 'fleet') {
      const line = this.layout === 'lineup'; if (!line) cam.fov += (this.wideEnough(this.home.frame) - cam.fov) * (1 - Math.exp(-dt * 7)); cam.near = Math.max(line ? Math.max(0.6, this.rig.distance * 0.02) : 4, this.clearance() * 0.7); cam.far = line ? this.rig.distance + 4200 : 7000;
      if (!line && !this.calm) ['sirocco', 'mistral', 'zonda', 'caltrop', 'billhook'].forEach((id, k) => { const s = this.ships.get(id), t = this.time * (0.42 + k * 0.07) + k * 2.1; s.group.position.set(s.anchor.x + Math.sin(t) * 0.35, s.anchor.y + Math.sin(t * 1.3 + 1) * 0.45, s.anchor.z + Math.cos(t * 0.8) * 0.4); s.group.rotation.set(s.lean.x + Math.sin(t * 0.9) * 0.012, s.lean.y, s.lean.z + Math.sin(t * 1.1) * 0.035, 'YXZ'); });
    }
    cam.updateProjectionMatrix();
  }

  render() {
    const local = V(), q = new THREE.Quaternion(); let solid = false; this.scene.updateMatrixWorld();
    for (const s of this.all()) if (s.group.visible) { solid = true; s.shadow.render(this.renderer, local.copy(this.key).applyQuaternion(s.group.getWorldQuaternion(q).invert()), s.shadowSize || 1024); }
    this.camera.updateMatrixWorld(); this.pipeline.render(this.scene, this.camera, { sun: this.planet.sun, sunSeen: this.sunSeen, solid, fade: this.fade * this.fade * (3 - 2 * this.fade), time: this.time });
  }

  /** Where a ship sits on screen, in page pixels, for labels. */
  locate(ship) {
    const { w, h } = this.size, v = V(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, ahead = false;
    for (const q of ship.points) { v.copy(q).applyMatrix4(ship.group.matrixWorld).applyMatrix4(this.camera.matrixWorldInverse); if (v.z > -this.camera.near) continue; ahead = true; v.applyMatrix4(this.camera.projectionMatrix); x0 = Math.min(x0, (v.x * 0.5 + 0.5) * w); x1 = Math.max(x1, (v.x * 0.5 + 0.5) * w); y0 = Math.min(y0, (0.5 - v.y * 0.5) * h); y1 = Math.max(y1, (0.5 - v.y * 0.5) * h); }
    return { x0, x1, y0, y1, ahead };
  }
}

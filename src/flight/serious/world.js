import * as THREE from 'three';
import { AssetKit, assembleShip, createStars, FLEET, LAYER, Planet } from '../../assets/index.js';
import { fitDistance, ORBIT, outline } from '../../showroom/stage.js';
import { Flight, PILOTED, shapeOf } from '../flight.js';
import { lighten, simplifierReady } from '../lighter.js';
import { SERIOUS } from '../traffic.js';
import { Picture, SEAT } from './picture.js';
import { Swarm } from './swarm.js';
import { twin } from './twin.js';

const { clamp, smoothstep, damp } = THREE.MathUtils, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180, E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), A = V(), B = V();
/** Metres in one planet radius. It only sets how far the ground slides past beneath the player. */
const GROUND = 2.4e6;
/** Chase offsets and pilot eye heights in metres. Berth angles are measured from the bow. */
export const VIEWS = {
  sirocco: { back: 25, up: 5.6, eye: [0, 0.67, 0.04], berth: [29, 10] },
  mistral: { back: 19, up: 4.6, eye: [0, 0.59, 0.02], berth: [45, 19] },
  zonda: { back: 34, up: 7.4, eye: [0, 0.85, 0.04], berth: [50, 25] },
};

/** Everything that is drawn: light, planet, player, traffic and the camera that follows. */
export class World {
  /** @param {{ lite?: boolean }} o `lite` halves textures and shadows and thins distant ships, for the memory and graphics chip of a phone or tablet */
  constructor(canvas, { lite = false } = {}) {
    this.lite = lite;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false }); this.picture = new Picture(this.renderer); this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(60, 1, 1, 16000);
    this.ships = new Map(); this.time = 0; this.angle = 0; this.view = 'berth'; this.calm = false; this.fade = 0; this.fadeTo = 1; this.pending = null; this.shake = 0; this.rush = 0; this.lag = new THREE.Quaternion(); this.look = { pick: 'sirocco', turn: 0 }; this.reach = 1;
  }

  async load(report = () => {}) {
    const shapes = new Map(), steps = [['Preparing materials', async () => { this.kit = new AssetKit({ textureSize: this.lite ? 1024 : 2048 }); await simplifierReady; }], ['Building the city planet', () => this.buildSky()], ...FLEET.map((spec) => [`Building ${spec.name}`, () => { const s = assembleShip(spec, this.kit); this.ships.set(spec.id, s); shapes.set(spec.id, shapeOf(s)); }]), ['Filling the lanes', () => this.buildTraffic(shapes)], ['Lighting the scene', () => { this.lightFromSky(); this.warmUp(); }]];
    for (let k = 0; k < steps.length; k++) { report(steps[k][0], k / steps.length); await new Promise((r) => setTimeout(r, 12)); await steps[k][1](); } report('Ready', 1);
  }

  /** The showroom's stretch of orbit, on the line between day and night, with the same sun, key light and planet. */
  buildSky() {
    this.planet = new Planet(this.renderer, { volume: this.kit.volume }); const power = this.planet.uniforms.uSunPower.value; this.stars = createStars(this.planet); this.planet.mesh.layers.set(LAYER.sky); this.stars.layers.set(LAYER.sky); this.planet.pole.copy(ORBIT.pole); this.planet.turn(0); this.planet.observer.copy(ORBIT.eye); this.planet.sun.copy(ORBIT.sun);
    this.key = ORBIT.key.clone(); this.sun = new THREE.DirectionalLight(new THREE.Color(1, 0.955, 0.88), power); this.rim = new THREE.DirectionalLight(new THREE.Color(0.52, 0.72, 1), power * 0.15); this.sun.position.copy(this.key).multiplyScalar(1e5); this.rim.position.set(-this.key.x * 0.7, 0.42, 0.85).multiplyScalar(1e5);
    for (const l of [this.sun, this.rim]) l.layers.enableAll(); this.dust = createDust(); this.scene.add(this.planet.mesh, this.stars, this.sun, this.sun.target, this.rim, this.rim.target, this.dust);
  }
  lightFromSky() {
    const sky = new THREE.Scene(), u = this.planet.uniforms, back = new THREE.Mesh(this.planet.mesh.geometry, this.planet.mesh.material), k = this.key; back.frustumCulled = false; sky.add(back); u.uSunDisc.value = 0;
    const card = (dir, size, c) => { const m = new THREE.Mesh(new THREE.CircleGeometry(size, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), side: THREE.DoubleSide })); m.position.copy(dir).normalize().multiplyScalar(10); m.lookAt(0, 0, 0); m.renderOrder = 5; sky.add(m); };
    card(k, 4.6, [2.4, 2.15, 1.8]); card(V(-k.x, 0.4, -k.z), 4.4, [0.44, 0.6, 0.9]); card(V(0.2, 1, 0.3), 5.5, [0.17, 0.19, 0.235]); card(V(0.1, -1, 0), 6, [0.13, 0.105, 0.08]);
    const pm = new THREE.PMREMGenerator(this.renderer); this.sky = pm.fromScene(sky, 0, 0.1, 100, { size: 256 }); this.scene.environment = this.sky.texture; pm.dispose(); u.uSunDisc.value = 1;
  }
  buildTraffic(shapes) {
    this.flight = new Flight(shapes, SERIOUS); this.swarm = new Swarm(this.ships, this.scene, this.renderer, this.lite); this.fleet = new Map(PILOTED.map((id) => [id, this.ships.get(id)])); for (const s of this.fleet.values()) { s.points = outline(s, 72); this.scene.add(s.group); }
    // Large ships of one class share their plates. Each has a lighter copy of its geometry for when the difference is under a pixel.
    const used = new Set(), light = new Map(); this.large = this.flight.traffic.large.map((c) => {
      const first = this.ships.get(c.id), ship = used.has(c.id) ? twin(first) : first; used.add(c.id); if (!light.has(c.id)) light.set(c.id, new Map(first.group.children.filter((m) => /-(hull|mech|light)$/.test(m.name)).map((m) => [m.name, lighten(m.geometry, first.radius * 0.0045)])));
      this.scene.add(ship.group); ship.throttle.value = 0.7; return { craft: c, ship, parts: ship.group.children.filter((m) => light.get(c.id).has(m.name)).map((m) => ({ mesh: m, whole: m.geometry, light: light.get(c.id).get(m.name) })), stray: first.radius * 0.0045, sun: V(9, 9, 9) };
    });
  }
  /** Draw one hidden frame with every kind of model on screen, so nothing has to be compiled in flight. */
  warmUp() { this.resize(320, 200, 1); this.fade = 0; this.place('berth'); this.update(1 / 60); this.render(); this.place('cockpit'); this.update(1 / 60); this.render(); this.place('berth'); }

  resize(w, h, scale) { this.size = { w, h, scale }; const W = Math.round(w * scale), H = Math.round(h * scale); this.renderer.setPixelRatio(1); this.renderer.setSize(W, H, false); this.picture.setSize(W, H); this.camera.aspect = w / h; this.stars.material.uniforms.uPx.value = Math.max(1, scale); this.dust.material.uniforms.uPx.value = H / 900; }
  /** Shares of the picture that panels cover at its edges while choosing. The ship is framed in what is left. */
  setOpen({ left = 0, top = 0, bottom = 0 }) { this.open = { left, top, bottom }; }
  /** A tall screen is too narrow for the usual lens, so it gets a wider one that still holds the ship and its wings. */
  lens(fov) { const a = this.camera.aspect; return a >= 0.75 ? fov : (2 / RAD) * Math.atan((Math.tan((fov / 2) * RAD) * 0.75) / a); }

  get own() { return this.fleet.get(this.flight.player.kind); }
  /** Cut to black, change the scene, come back up. */
  cut(change) { if (this.calm) { change(); return; } this.pending = change; this.fadeTo = 0; }

  /** Take up a view: 'berth' to choose a ship, 'chase' or 'cockpit' to fly it. */
  place(view) {
    this.view = view; this.shake = 0; const seat = view === 'cockpit';
    for (const [id, s] of this.fleet) { s.group.visible = id === (view === 'berth' ? this.look.pick : this.flight.player.kind); for (const m of s.group.children) { const clear = /-(glass|exhaust)$/.test(m.name); m.layers.set(seat && id === this.flight.player.kind ? (clear ? SEAT.clear : SEAT.solid) : clear ? LAYER.clear : LAYER.solid); } }
    const p = this.flight.player; this.lag.copy(this.level(p)); this.rush = 0; this.reach = 1; if (view === 'berth') this.look.turn = 0;
  }
  /** Camera attitude for the chase view: it leans into a turn by a third of the ship's bank. */
  level(p) { return Q.setFromEuler(E.set(p.pitch * 0.94, -p.heading, -p.bank * 0.34)); }

  /** A knock shakes the view, harder for a harder one; not at all with reduced motion. */
  jolt(closing) { if (!this.calm) this.shake = Math.min(1, this.shake + 0.25 + closing / 260); }

  update(dt) {
    this.time += dt; this.fade += Math.sign(this.fadeTo - this.fade) * Math.min(Math.abs(this.fadeTo - this.fade), dt / (this.fadeTo ? 0.5 : 0.18)); if (this.pending && this.fade <= 0.001) { const f = this.pending; this.pending = null; f(); this.fadeTo = 1; }
    this.angle += dt * 0.0007; this.planet.turn(this.angle); const p = this.flight.player, cam = this.camera; this.shake *= Math.exp(-3.6 * dt); if (this.shake < 0.004) this.shake = 0;
    if (this.view === 'berth') this.showBerths(dt); else this.follow(dt, p);
    for (const l of this.large) { l.ship.group.position.copy(l.craft.pos); l.ship.group.quaternion.copy(l.craft.quat); }
    this.planet.observer.copy(cam.position).divideScalar(GROUND).add(ORBIT.eye); this.setDepth(p); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.chooseDetail(); this.swarm.update(this.flight.traffic.craft, cam, this.size.h * this.size.scale);
    const d = this.dust.material.uniforms, still = this.view === 'berth'; d.uEye.value.copy(cam.position); d.uTrail.value.copy(still ? A.set(0, 0, 0) : p.vel).multiplyScalar(this.calm ? 0 : 0.022 + this.rush * 0.02); d.uGain.value = still ? 0.35 : 0.35 + 0.65 * smoothstep(p.speed, 20, 200);
  }
  /** Isolate the selected craft and frame its actual silhouette between the controls. */
  showBerths(dt) {
    const l = this.look, { pos, heading } = this.flight.start, ship = this.fleet.get(l.pick);
    for (const s of this.fleet.values()) s.group.visible = s === ship;
    if (!this.calm) l.turn += dt * 0.18;
    ship.group.position.copy(pos);
    ship.group.quaternion.setFromAxisAngle(A.set(0, 1, 0), -heading);
    ship.throttle.value = 0.22;

    const cam = this.camera, { w, h } = this.size, { left = 0, top = 0, bottom = 0 } = this.open || {};
    const [az, el] = VIEWS[l.pick].berth, yaw = az * RAD + Math.sin(l.turn) * 0.15;
    const from = A.set(Math.sin(yaw) * Math.cos(el * RAD), Math.sin(el * RAD), -Math.cos(yaw) * Math.cos(el * RAD));
    cam.fov = 36;
    const tan = Math.tan(cam.fov * RAD / 2);
    const back = fitDistance(ship.points, ship.centre, from, tan * cam.aspect * Math.max(0.1, 1 - left) * 0.88, tan * Math.max(0.1, 1 - top - bottom) * 0.76);
    const target = B.copy(ship.centre).applyQuaternion(ship.group.quaternion).add(pos);
    cam.position.copy(target).addScaledVector(from.applyQuaternion(ship.group.quaternion), back);
    cam.up.set(0, 1, 0); cam.lookAt(target);
    cam.setViewOffset(w, h, -left * w / 2, (bottom - top) * h / 2, w, h);
  }
  follow(dt, p) {
    const own = this.own, cam = this.camera, v = VIEWS[p.kind], seat = this.view === 'cockpit'; cam.clearViewOffset(); own.group.position.copy(p.pos); own.group.quaternion.copy(p.quat); const h = p.how, push = p.speed / (h.top + h.surge);
    own.throttle.value = damp(own.throttle.value, 0.25 + p.power * 0.6 + (p.boosting ? 0.75 : 0) - (p.braking ? 0.3 : 0), 5, dt); this.rush = damp(this.rush, p.boosting ? 1 : 0, 2.6, dt); const rush = this.calm ? 0 : this.rush;
    if (seat) { cam.fov = this.lens(66 + rush * 7); cam.quaternion.copy(p.quat); cam.position.set(...v.eye).add(own.sockets.pilot).applyQuaternion(p.quat).add(p.pos); }
    else {
      this.lag.slerp(this.level(p), 1 - Math.exp(-dt * 5.2)); cam.fov = this.lens(58 + push * (this.calm ? 0 : 5) + rush * 7); cam.quaternion.copy(this.lag); const back = v.back * (1 + (this.calm ? 0 : push * 0.1 + rush * 0.1));
      const wings = own.size.x / 2 / (0.7 * Math.tan((cam.fov / 2) * RAD) * cam.aspect) + own.size.z * 0.4; A.set(0, v.up, back).multiplyScalar(Math.max(1, wings / v.back)).applyQuaternion(this.lag); // further back where the screen is too narrow for the wings
      this.reach = Math.min(this.reach + dt * 0.8, this.clearView(p.pos, A)); cam.position.copy(p.pos).addScaledVector(A, this.reach);
    }
    if (this.shake) { const s = this.shake * this.shake, t = this.time * 38; B.set(Math.sin(t) + Math.sin(t * 1.7 + 1), Math.sin(t * 1.3 + 2) + Math.sin(t * 2.1), 0).multiplyScalar(s * (seat ? 0.02 : 0.55)).applyQuaternion(cam.quaternion); if (!seat) cam.position.add(B); cam.quaternion.multiply(Q.setFromEuler(E.set(Math.sin(t * 1.1) * s * 0.02, Math.sin(t * 0.9 + 3) * s * 0.02, Math.sin(t * 1.4 + 1) * s * 0.03))); }
  }
  /** How much of the way back the chase camera can go before a large hull gets between it and the ship. */
  clearView(from, way) { for (const c of this.flight.traffic.large) { if (c.pos.distanceTo(from) > c.radius * 1.3 + 90) continue; Q.copy(c.quat).invert(); for (let k = 2; k <= 10; k++) if (c.hull.touch(B.copy(from).addScaledVector(way, k / 10).sub(c.pos).applyQuaternion(Q), 2.2, V()) > 0) return Math.max(0.3, (k - 1) / 10); } return 1; }

  /** The near plane sits as far out as the closest hull allows, which keeps distant plates from flickering. */
  setDepth(p) {
    const eye = this.camera.position; let near = 6; const seen = (pos, r) => { near = Math.min(near, (eye.distanceTo(pos) - r) * 0.7); };
    if (this.view === 'berth') seen(this.flight.start.pos, this.fleet.get(this.look.pick).radius); else if (this.view === 'chase') seen(p.pos, this.own.radius); for (const c of this.flight.traffic.craft) if (!c.away) seen(c.pos, c.radius);
    for (const c of this.flight.traffic.large) { if (eye.distanceTo(c.pos) > c.radius * 1.4) continue; B.copy(eye).sub(c.pos).applyQuaternion(Q.copy(c.quat).invert()); let gap = 1; while (gap < 9 && !c.hull.touch(B, gap + 1.5, A)) gap += 1.5; near = Math.min(near, gap * 0.6); } this.camera.near = clamp(near, 0.5, 6); this.camera.far = 16000;
  }
  chooseDetail() { const px = (this.size.h * this.size.scale) / (2 * Math.tan((this.camera.fov / 2) * RAD)); this.detail = 0; for (const l of this.large) { const d = Math.max(1, l.craft.pos.distanceTo(this.camera.position) - l.craft.radius * 0.6), whole = (l.stray / d) * px > (this.lite ? 1.6 : 0.9); if (whole) this.detail++; for (const q of l.parts) q.mesh.geometry = whole ? q.whole : q.light; } }

  render() {
    const size = this.lite ? 1024 : 2048, sunIn = (q) => A.copy(this.key).applyQuaternion(Q.copy(q).invert()); this.scene.updateMatrixWorld();
    for (const s of this.fleet.values()) if (s.group.visible) s.shadow.render(this.renderer, sunIn(s.group.quaternion), size); for (const h of this.swarm.full()) h.shadow.render(this.renderer, sunIn(h.group.quaternion), size / 2);
    // Large ships turn slowly, so theirs are redrawn only after a visible change, one ship a frame.
    let turn = 1; for (const l of this.large) { const s = sunIn(l.craft.quat), fresh = l.sun.x > 2; if (!fresh && (!turn || l.sun.distanceToSquared(s) < 1.6e-5)) continue; if (!fresh) turn--; l.sun.copy(s); l.ship.shadow.render(this.renderer, s, size); }
    this.sunSeen = this.seeSun(); this.picture.render(this.scene, this.camera, { sun: this.planet.sun, sunSeen: this.sunSeen, solid: true, fade: this.fade * this.fade * (3 - 2 * this.fade), time: this.time, seat: this.view === 'cockpit' });
  }
  seeSun() { const eye = this.planet.observer, b = eye.dot(this.planet.sun); return b < 0 ? smoothstep(Math.sqrt(Math.max(0, eye.lengthSq() - b * b)), 1.002, 1.014) : 1; }

  /** Where a direction from the player falls on screen, in page pixels, or null behind the camera. */
  mark(dir) { A.copy(this.flight.player.pos).addScaledVector(dir, 900); A.applyMatrix4(this.camera.matrixWorldInverse); if (A.z > -1) return null; A.applyMatrix4(this.camera.projectionMatrix); return { x: (A.x * 0.5 + 0.5) * this.size.w, y: (0.5 - A.y * 0.5) * this.size.h }; }
}

/** Fine dust that hangs still in space, so speed can be felt between ships. Each grain is a short line drawn along the ship's path. */
function createDust(count = 520, span = 260) {
  const pos = new Float32Array(count * 6), end = new Float32Array(count * 2); for (let k = 0; k < count; k++) { const p = [Math.random(), Math.random(), Math.random()]; pos.set(p, k * 6); pos.set(p, k * 6 + 3); end[k * 2 + 1] = 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uEye: { value: V() }, uTrail: { value: V() }, uGain: { value: 1 }, uPx: { value: 1 } },
    vertexShader: /* glsl */`attribute float aEnd; uniform vec3 uEye,uTrail; varying float vA;
      void main(){ vec3 c=uEye/${span.toFixed(1)}, q=(fract(position-c+.5)-.5)*${span.toFixed(1)}; float d=length(q); vA=smoothstep(${(span / 2).toFixed(1)},${(span / 4).toFixed(1)},d)*smoothstep(5.,16.,d)*(1.-aEnd*.85);
        gl_Position=projectionMatrix*viewMatrix*vec4(uEye+q+uTrail*aEnd+vec3(0.,aEnd*.05,0.),1.); }`,
    fragmentShader: 'uniform float uGain; varying float vA; void main(){ gl_FragColor=vec4(vec3(.80,.90,1.)*vA*uGain*.42,1.); }',
  });
  const dust = new THREE.LineSegments(g, m); dust.frustumCulled = false; dust.renderOrder = 8; dust.layers.set(LAYER.clear); dust.name = 'dust'; return dust;
}

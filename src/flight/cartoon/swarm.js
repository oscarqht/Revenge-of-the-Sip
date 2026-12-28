import * as THREE from 'three';
import { createPlumes, frame } from '../../assets/core/materials.js';
import { LAYER } from '../../assets/core/ship.js';
import { lighten, roughen } from '../lighter.js';
import { twin } from './twin.js';
import { SMALL } from '../traffic.js';

const M = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1), S = new THREE.Sphere(), P = new THREE.Vector3(), Z = new THREE.Vector3();
/** Up to `full` metres off a small ship is drawn whole, but never more than `heroes` of a class; up to `middle` it is a lighter copy, and beyond that a rough one of about `faces` triangles. */
const REACH = { full: 150, middle: 620, heroes: 3, faces: 900 }, REACH_LITE = { full: 90, middle: 380, heroes: 1, faces: 420 }, ROOM = 320;

/** Engine lights far off: never thinner than a pixel or two, so distant traffic still shows. */
const GLOW = {
  vertexShader: /* glsl */`attribute vec3 aColor; attribute vec2 aSize; uniform float uPx; varying vec3 vC;
    void main(){ vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; float s=aSize.x*uPx/max(1.,-p.z), k=max(s,2.6); gl_PointSize=k; vC=aColor*aSize.y*min(1.,.30+s/k*.70); }`,
  fragmentShader: 'varying vec3 vC; void main(){ vec2 d=gl_PointCoord*2.-1.; float f=dot(d,d); if(f>1.) discard; gl_FragColor=vec4(vC*(exp(-f*5.)*3.2+exp(-f*26.)*7.),1.); }',
};

/** Draws the small traffic. Ships close by are full models; the rest are lighter copies drawn a whole class at a time. */
export class Swarm {
  constructor(ships, scene, lite = false) {
    this.scene = scene; this.reach = lite ? REACH_LITE : REACH; this.frustum = new THREE.Frustum(); this.view = new THREE.Matrix4(); this.kinds = new Map(); this.drawn = { full: 0, middle: 0, far: 0 };
    for (const id of SMALL) {
      const ship = ships.get(id), { geometry, material } = ship.hull;
      const many = (g, mat, layer = LAYER.solid) => {
        const m = new THREE.InstancedMesh(g, mat, ROOM);
        m.frustumCulled = false; m.count = 0; m.layers.set(layer);
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m;
      };
      const plume = thinPlumes(ship.engines), jets = many(plume.geometry, plume.material, LAYER.clear); jets.renderOrder = 6;
      const middle = many(lighten(geometry, ship.radius * 0.011), material);
      const far = many(roughen([geometry], this.reach.faces), material, lite ? LAYER.clear : LAYER.solid);
      const heroes = Array.from({ length: this.reach.heroes }, () => { const h = twin(ship); h.group.visible = false; h.throttle.value = 0.8; scene.add(h.group); return h; });
      this.kinds.set(id, { ship, heroes, middle, far, jets, near: [] });
    }
    const g = new THREE.BufferGeometry(), n = 800 * Math.max(...SMALL.map((id) => ships.get(id).engines.length)); for (const [name, k] of [['position', 3], ['aColor', 3], ['aSize', 2]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(n * k), k).setUsage(THREE.DynamicDrawUsage));
    this.glow = new THREE.Points(g, new THREE.ShaderMaterial({ ...GLOW, uniforms: { uPx: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.glow.frustumCulled = false; this.glow.layers.set(LAYER.clear); this.glow.renderOrder = 7; scene.add(this.glow);
  }

  /** @param {object[]} craft small ships of the traffic  @param {number} pixels height of the picture in pixels */
  update(craft, camera, pixels) {
    camera.updateMatrixWorld(); this.frustum.setFromProjectionMatrix(this.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); this.glow.material.uniforms.uPx.value = pixels / (2 * Math.tan((camera.fov * Math.PI) / 360));
    for (const k of this.kinds.values()) { k.near.length = 0; k.nm = k.nf = k.nj = 0; for (const h of k.heroes) h.next = null; } let lights = 0; const eye = camera.position, { position, aColor, aSize } = this.glow.geometry.attributes; this.drawn.full = this.drawn.middle = this.drawn.far = 0;
    for (const c of craft) {
      if (c.away) continue; S.center.copy(c.pos); S.radius = c.radius * 2.2; if (!this.frustum.intersectsSphere(S)) continue;
      const k = this.kinds.get(c.id), d = c.pos.distanceTo(eye); c.far = d; if (d < this.reach.full + c.radius * 2) { k.near.push(c); continue; } this.place(k, c, d);
      if (d > 220) {
        const away = Z.copy(c.pos).sub(eye).dot(c.vel) / (d * (c.vel.length() + 1e-6));
        const gain = (0.45 + 0.55 * Math.max(0, away)) * Math.min(1, (d - 220) / 260);
        // Keep the light on each actual nozzle, including the two separated bomber drives.
        for (const engine of k.ship.engines) {
          if (lights === position.count) break;
          P.fromArray(engine.at).applyQuaternion(c.quat).add(c.pos).toArray(position.array, lights * 3);
          aColor.array.set(engine.color, lights * 3); aSize.array[lights * 2] = engine.r * 5.5;
          aSize.array[lights * 2 + 1] = gain; lights++;
        }
      }
    }
    for (const k of this.kinds.values()) {
      // The nearest few get a full model, and keep the same one from frame to frame.
      k.near.sort((a, b) => a.far - b.far); const chosen = k.near.slice(0, this.reach.heroes); for (const c of k.near.slice(this.reach.heroes)) this.place(k, c, 0);
      for (const c of chosen) { const h = k.heroes.find((q) => q.owner === c && !q.next); if (h) h.next = c; } for (const c of chosen) if (!k.heroes.some((h) => h.next === c)) k.heroes.find((h) => !h.next).next = c;
      for (const h of k.heroes) { h.owner = h.next; h.group.visible = !!h.owner; if (h.owner) { h.group.position.copy(h.owner.pos); h.group.quaternion.copy(h.owner.quat); this.drawn.full++; } }
      k.middle.count = k.nm; k.far.count = k.nf; k.jets.count = k.nj;
      k.middle.instanceMatrix.needsUpdate = k.far.instanceMatrix.needsUpdate = k.jets.instanceMatrix.needsUpdate = true;
      this.drawn.middle += k.nm; this.drawn.far += k.nf;
    }
    for (const a of [position, aColor, aSize]) a.needsUpdate = true; this.glow.geometry.setDrawRange(0, lights);
  }
  place(k, c, d) {
    M.compose(c.pos, c.quat, ONE);
    if (d < this.reach.middle && k.nm < ROOM) k.middle.setMatrixAt(k.nm++, M);
    else if (k.nf < ROOM) k.far.setMatrixAt(k.nf++, M);
    if (d < 1100 && k.nj < ROOM) k.jets.setMatrixAt(k.nj++, M);
  }
}

/** The usual exhaust, cut from fewer pieces and drawn for many ships at once. */
function thinPlumes(engines) {
  const full = createPlumes(engines), g = full.geometry, SEG = 28, RINGS = 14, index = [], across = 4, along = 2, sleeve = (SEG + 1) * (RINGS + 1), sleeves = g.attributes.position.count / sleeve;
  for (let s = 0; s < sleeves; s++) for (let k = 0; k < RINGS; k += along) for (let j = 0; j < SEG; j += across) { const a = s * sleeve + k * (SEG + 1) + j, b = a + across, c = a + along * (SEG + 1), d = c + across; index.push(a, b, c, b, d, c); } g.setIndex(index);
  const m = full.material; m.uniforms = { uTime: frame.uTime, uThrottle: { value: 0.8 } }; m.vertexShader = m.vertexShader.replace('modelViewMatrix*vec4(position,1.)', 'modelViewMatrix*instanceMatrix*vec4(position,1.)').replace('normalMatrix*normal', 'normalMatrix*(mat3(instanceMatrix)*normal)'); return { geometry: g, material: m };
}

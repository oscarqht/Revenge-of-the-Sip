import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createPlumes, frame } from '../../assets/core/materials.js';
import { LAYER } from '../../assets/core/ship.js';

// Longest span in metres. The model sheets use display units, +Z forward.
// Seat bases are just ahead of the goggles or the milk tin's wheelhouse.
const SPAN = {
  sirocco: 16.1, mistral: 13, zonda: 25.7, tramontane: 74, levanter: 135, harmattan: 940,
  caltrop: 7.6, billhook: 12.7, ranseur: 256, bardiche: 400, portcullis: 650, 'hollow-crown': 1490,
};
const SEAT = { sirocco: [0, 0.84, 1.05], mistral: [0, 0.84, 1.05], zonda: [0, 1.43, 0.4] };
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

// The same paint works on the selected ship, a nearby escort and an instanced formation.
// The fourth byte separates painted faces from satin and gloss surfaces.
const paint = new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: frame,
  vertexShader: /* glsl */`
    attribute vec4 aPaint;
    varying vec4 vPaint;
    varying vec3 vN;
    void main() {
      mat4 mv = modelViewMatrix;
      #ifdef USE_INSTANCING
        mv *= instanceMatrix;
      #endif
      vPaint = aPaint;
      vN = mat3(mv) * normal;
      gl_Position = projectionMatrix * mv * vec4(position, 1.);
    }`,
  fragmentShader: /* glsl */`
    uniform sampler2D uAO;
    uniform vec2 uInvRes;
    uniform float uAOAmount;
    varying vec4 vPaint;
    varying vec3 vN;
    void main() {
      vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.);
      float light = dot(n, normalize(vec3(-.48,.87,.53)));
      float spec = dot(n, normalize(vec3(-.36,.66,.93)));
      float ao = texture2D(uAO, gl_FragCoord.xy * uInvRes).r;
      vec3 c = vPaint.rgb;
      vec3 shade = c * vec3(.76,.63,.77) + vec3(.043,.008,.045);
      vec3 mid = c * vec3(.96,.88,.90) + vec3(.02,.007,.018);
      vec3 rgb = mix(mix(shade, mid, smoothstep(-.11,-.07,light)), c, smoothstep(.46,.50,light));
      rgb *= mix(1., ao, uAOAmount * .26);
      rgb = mix(rgb, vec3(1.,.87,.82), .34 * smoothstep(.74,.85,1.-abs(n.z)));
      rgb = mix(rgb, vec3(1.,.97,.86), smoothstep(.966,.982,spec) * vPaint.a * .72);
      gl_FragColor = vec4(vPaint.a == 0. ? c : rgb, 0.);
    }`,
});

/** Bake the GLB node transforms and paints once. One indexed draw replaces hundreds of small parts. */
function mergeHull(root) {
  const meshes = [];
  let vertices = 0, indices = 0;
  root.traverse((m) => {
    if (!m.isMesh) return;
    meshes.push(m); vertices += m.geometry.attributes.position.count; indices += m.geometry.index.count;
  });
  const p = new Float32Array(vertices * 3), n = new Float32Array(vertices * 3), colors = new Uint8Array(vertices * 4);
  const ix = new Uint32Array(indices), v = new THREE.Vector3(), normal = new THREE.Matrix3();
  let base = 0, at = 0;
  for (const m of meshes) {
    const { position, normal: ns } = m.geometry.attributes, mat = m.material;
    const color = mat.color.clone().convertLinearToSRGB().toArray().map((x) => Math.round(x * 255));
    color.push(mat.userData.paint ? 0 : mat.metalness > 0.1 ? 215 : 110);
    normal.getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(m.matrixWorld).toArray(p, (base + i) * 3);
      v.fromBufferAttribute(ns, i).applyNormalMatrix(normal).toArray(n, (base + i) * 3);
      colors.set(color, (base + i) * 4);
    }
    for (const i of m.geometry.index.array) ix[at++] = base + i;
    base += position.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  g.setAttribute('aPaint', new THREE.BufferAttribute(colors, 4, true));
  g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}

/** Mount each jet on the actual glowing core, including the canted toast engines. */
function nozzles(root) {
  const engines = [];
  root.traverse((t) => {
    if (!t.name.startsWith('Turbine')) return;
    const dir = t.getWorldDirection(new THREE.Vector3()).negate();
    t.traverse((m) => {
      if (!m.isMesh || !['ice', 'hot'].includes(m.material.name)) return;
      const b = new THREE.Box3().setFromObject(m, true), r = b.getSize(new THREE.Vector3()).y / 2;
      const at = b.getCenter(new THREE.Vector3()).addScaledVector(dir, r * 0.08);
      engines.push({ at: at.toArray(), dir: dir.toArray(), r, len: r * 6, color: m.material.name === 'ice' ? [0.1, 0.85, 1] : [1, 0.1, 0.38] });
    });
  });
  return engines;
}

export async function assembleFlightShip(spec, data) {
  const { scene } = await loader.parseAsync(data, ''), { id } = spec, meta = scene.children[0].userData;
  if (meta.id !== id || !SPAN[id]) throw new Error(`Wrong flight model for ${spec.name}`);
  const bounds = new THREE.Box3().setFromObject(scene, true), centre = bounds.getCenter(new THREE.Vector3());
  const scale = SPAN[id] / Math.max(...bounds.getSize(new THREE.Vector3()).toArray());
  scene.rotation.y = Math.PI; scene.scale.setScalar(scale);
  scene.position.set(centre.x * scale, 0, centre.z * scale); scene.updateMatrixWorld(true);
  const geometry = mergeHull(scene), box = geometry.boundingBox, size = box.getSize(new THREE.Vector3());
  const group = new THREE.Group(), hull = new THREE.Mesh(geometry, paint), throttle = { value: 1 };
  const engines = nozzles(scene), jets = createPlumes(engines, throttle);
  group.name = id; hull.name = id + '-hull'; jets.name = id + '-exhaust';
  jets.layers.set(LAYER.clear); jets.renderOrder = 6; group.add(hull, jets);
  const sockets = {};
  if (SEAT[id]) sockets.pilot = new THREE.Vector3(...SEAT[id]).applyMatrix4(scene.matrixWorld);
  return {
    id, spec, label: meta.label, group, hull, box, size, centre: box.getCenter(centre), sockets, engines, throttle,
    radius: geometry.boundingSphere.radius + geometry.boundingSphere.center.length(),
  };
}

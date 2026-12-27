import * as THREE from 'three';
import { Builder } from './builder.js';
import { createSurface } from './surfaces.js';
import { createNoiseVolume } from './noise.js';
import { createPlumes, glassMaterial, lampMaterial, platingMaterial, shadowUniforms } from './materials.js';
import { SunShadow } from './sunshadow.js';

/** Textures shared by every ship. Build once per renderer; surfaces are painted on first use. */
export class AssetKit {
  constructor({ textureSize = 2048 } = {}) { this.volume = createNoiseVolume(); this.size = textureSize; this.surfaces = new Map(); }
  surface(name) {
    if (!this.surfaces.has(name)) this.surfaces.set(name, createSurface(name, { size: name === 'mech' ? this.size / 2 : this.size }));
    return this.surfaces.get(name);
  }
}

/** Opaque hull parts sit on layer 0, glass and exhaust on 1, sky and planet on 2, so depth-only passes can pick. */
export const LAYER = { solid: 0, clear: 1, sky: 2 };

/**
 * Assemble a ship from its spec. The result is a THREE.Group in metres, +y up, nose toward -z,
 * with named sockets (pilot, guns, engines, close-up points) for gameplay code.
 */
export function assembleShip(spec, kit) {
  const b = new Builder(spec.seed); spec.build(b);
  const geometries = b.geometries(), shadow = shadowUniforms(), lamps = { value: 1 }, throttle = { value: 1 }, look = spec.look, group = new THREE.Group(); group.name = spec.id;
  const plate = { volume: kit.volume, shadow, grain: look.grain, windowPower: look.windowPower, stencil: look.stencil, bare: look.bare, warm: look.warm, cool: look.cool, lamps };
  const make = {
    hull: () => platingMaterial({ ...plate, surface: kit.surface(look.surface), metres: look.metres, bump: look.bump ?? 0.9, grime: look.grime ?? 0.5 }),
    mech: () => platingMaterial({ ...plate, surface: kit.surface('mech'), metres: look.mech, bump: 0.95, grime: 0.6, windowPower: 0 }),
    light: () => lampMaterial(lamps), glass: () => glassMaterial({ shadow }),
  };
  const box = new THREE.Box3(), solid = [];
  for (const [name, geometry] of geometries) {
    const mesh = new THREE.Mesh(geometry, make[name]()); mesh.name = `${spec.id}-${name}`;
    if (name === 'glass') { mesh.layers.set(LAYER.clear); mesh.renderOrder = 4; } else { box.union(geometry.boundingBox); if (name !== 'light') solid.push(geometry); }
    group.add(mesh);
  }
  const plumes = createPlumes(b.engines, throttle); plumes.layers.set(LAYER.clear); plumes.renderOrder = 6; plumes.name = `${spec.id}-exhaust`; group.add(plumes);
  const size = box.getSize(new THREE.Vector3()), centre = box.getCenter(new THREE.Vector3());
  let triangles = 0; for (const g of geometries.values()) triangles += g.index.count / 3;
  return {
    id: spec.id, spec, group, box, size, centre, radius: size.length() / 2, sockets: b.sockets, engines: b.engines, lamps, throttle, triangles,
    shadow: new SunShadow(solid, box, shadow),
    dispose() { this.shadow.dispose(); group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); },
  };
}

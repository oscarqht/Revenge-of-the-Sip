import * as THREE from 'three';
import { frame, shadowUniforms } from '../../assets/core/materials.js';
import { SunShadow } from '../../assets/core/sunshadow.js';

/** Copy a ship material and give the copy its own uniforms. Shader code and textures stay shared. */
export function rewire(material, extra) {
  const m = material.clone(); m.onBeforeCompile = (shader, renderer) => { material.onBeforeCompile(shader, renderer); Object.assign(shader.uniforms, extra); }; m.customProgramCacheKey = material.customProgramCacheKey; return m;
}

/** Another ship of the same class: shared geometry, with its own place, shadow and engines. */
export function twin(ship) {
  const group = new THREE.Group(), shadow = shadowUniforms(), throttle = { value: 1 }, solid = []; group.name = ship.id;
  for (const mesh of ship.group.children) {
    const kind = mesh.name.split('-').pop(); let material = mesh.material;
    if (kind === 'exhaust') { material = material.clone(); material.uniforms = { uTime: frame.uTime, uThrottle: throttle }; } else if (kind !== 'light') { material = rewire(material, shadow); if (kind !== 'glass') solid.push(mesh.geometry); }
    const copy = new THREE.Mesh(mesh.geometry, material); copy.name = mesh.name; copy.layers.mask = mesh.layers.mask; copy.renderOrder = mesh.renderOrder; group.add(copy);
  }
  return { ...ship, group, throttle, shadow: new SunShadow(solid, ship.box, shadow) };
}

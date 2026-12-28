import { frame } from '../../assets/core/materials.js';

/** Geometry and paint are shared. Each ship has its own transform and throttle. */
export function twin(ship) {
  const group = ship.group.clone(), throttle = { value: 1 };
  const jets = group.getObjectByName(ship.id + '-exhaust');
  jets.material = jets.material.clone();
  jets.material.uniforms = { uTime: frame.uTime, uThrottle: throttle };
  return { ...ship, group, throttle, hull: group.getObjectByName(ship.id + '-hull') };
}

import * as THREE from 'three';

/**
 * Two ways to see the whole roster. Every position is in metres and no ship is ever rescaled.
 *   formation  a staged pass over the city: fighters close to the camera, capital ships far behind
 *   lineup     bows to port at one shared distance, shelved in rows from the largest down
 */
const FORMATION = {
  // Sideways and upward offsets are fractions of the forward distance, so they read as places in the picture.
  // Then forward metres from the camera, and heading, climb and bank in degrees; heading 0 flies straight away.
  // Allied ships hold the left and the foreground, the enemy the right.
  harmattan: [-0.205, 0.238, 3770, 60, 8, -8],
  levanter: [-0.265, 0.066, 854, 52, 6, -8],
  tramontane: [-0.081, -0.065, 535, 45, 9, 0],
  mistral: [-0.303, -0.143, 91, 36, -6, -26],
  sirocco: [-0.121, -0.294, 82, 26, 6, -10],
  zonda: [0.105, -0.297, 151, 43, 6, -19],
  'hollow-crown': [0.163, 0.211, 4760, -168, -24, 6],
  portcullis: [0.309, -0.086, 4560, -123, -8, -8],
  bardiche: [0.098, -0.043, 3120, -146, -19, -5],
  ranseur: [0.321, -0.311, 2170, -146, -18, 14],
  billhook: [-0.092, 0.097, 123, 214, -5, 9],
  caltrop: [0.136, -0.182, 88, 213, -9, 18],
};
const VIEW = { azimuth: (138 * Math.PI) / 180, pitch: (12.5 * Math.PI) / 180, pivot: 80 };

export function arrangeFormation(ships) {
  const rad = Math.PI / 180, level = new THREE.Vector3(Math.sin(VIEW.azimuth), 0, -Math.cos(VIEW.azimuth)), right = new THREE.Vector3(-level.z, 0, level.x), up = new THREE.Vector3(0, 1, 0);
  const ahead = level.clone().multiplyScalar(Math.cos(VIEW.pitch)).addScaledVector(up, -Math.sin(VIEW.pitch)), over = right.clone().cross(ahead);
  for (const [id, [x, y, z, heading, climb, bank]] of Object.entries(FORMATION)) {
    const g = ships.get(id).group, nose = level.clone().multiplyScalar(Math.cos(heading * rad)).addScaledVector(right, Math.sin(heading * rad));
    g.position.set(0, 0, 0).addScaledVector(right, x * z).addScaledVector(over, y * z).addScaledVector(ahead, z); g.rotation.set(climb * rad, Math.atan2(-nose.x, -nose.z), bank * rad, 'YXZ');
  }
  // How far the outermost hull points reach from the middle of the picture, as slopes from the camera.
  const frame = { across: 0, up: 0 }, p = new THREE.Vector3();
  for (const id of Object.keys(FORMATION)) { const s = ships.get(id); s.group.updateMatrixWorld(true); for (const q of s.points || []) { p.copy(q).applyMatrix4(s.group.matrixWorld); const depth = p.dot(ahead); frame.across = Math.max(frame.across, Math.abs(p.dot(right)) / depth); frame.up = Math.max(frame.up, Math.abs(p.dot(over)) / depth); } }
  const back = ahead.clone().negate(), az = Math.atan2(back.x, back.z), polar = Math.acos(back.y);
  return { target: ahead.multiplyScalar(VIEW.pivot), dir: back, dist: VIEW.pivot, min: 52, max: 150, azimuth: [az - 0.24, az + 0.24], polar: [polar - 0.14, polar + 0.12], frame };
}

/** Bank Hollow Crown and Bardiche to show the open ring and swept wings
 * without foreshortening either hull. The three ships beside the flagship set the spacing for the rows. */
export function arrangeLineup(ships, order) {
  const [crown, carrier, gate, cruiser, ...small] = order.map((id) => ships.get(id)).sort((a, b) => b.size.z - a.size.z);
  const gap = 180, width = crown.size.z + gap + carrier.size.z, height = carrier.size.y + gate.size.y + cruiser.size.y + 520;
  const place = (s, z, y, bank = 0) => {
    s.group.rotation.set(0, 0, bank);
    s.group.position.set(0, y, z).sub(s.centre.clone().applyQuaternion(s.group.quaternion));
    s.group.updateMatrixWorld(true);
  };
  place(crown, -(carrier.size.z + gap) / 2, 360, 0.69);
  const right = (crown.size.z + gap) / 2;
  place(carrier, right, 360 + (height - carrier.size.y) / 2);
  place(gate, right, 360 - (carrier.size.y - cruiser.size.y) / 2);
  place(cruiser, right, 360 - (height - cruiser.size.y) / 2, 0.53);
  small.forEach((s, i) => place(s, width * ((i % 4 + 0.5) / 4 - 0.5), -height / 2 - Math.floor(i / 4) * 360));
  // A long lens keeps the scale consistent right across the field.
  return { target: new THREE.Vector3(), dir: new THREE.Vector3(-1, 0.085, 0), min: 24, max: 26000, polar: [0.05, Math.PI - 0.05], free: true, fov: 11 };
}

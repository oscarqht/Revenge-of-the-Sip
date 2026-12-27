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
  sirocco: [-0.055, -0.205, 66, 38, 8, -24], mistral: [-0.275, -0.225, 96, 32, 6, -18], zonda: [0.175, -0.215, 168, 48, 4, -10], tramontane: [-0.235, -0.095, 420, 62, 0, 0], levanter: [-0.215, 0.03, 760, 64, 0, 0], harmattan: [-0.18, 0.15, 4700, 64, 0, 0],
  caltrop: [0.055, -0.075, 86, 200, -6, 24], billhook: [0.275, -0.115, 124, 210, -4, 10], ranseur: [0.225, 0.0, 1150, -108, 0, 0], bardiche: [0.02, 0.025, 2500, -104, 0, 0], portcullis: [0.255, 0.125, 3800, -112, 0, 0], 'hollow-crown': [0.065, 0.212, 4400, -126, 0, 0],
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

/** Shelves of ships from the largest down: big hulls share the upper rows where they fit, and everything under 300 m gathers on the last. */
export function arrangeLineup(ships, order) {
  const list = order.map((id) => ships.get(id)).sort((a, b) => b.size.z - a.size.z), wide = list[0].size.z * 1.14, rows = [];
  for (const s of list) {
    const gap = (r) => Math.max(58, Math.min(r.ships.at(-1).size.z, s.size.z) * 0.12 + 40); let row = rows.find((r) => r.end + gap(r) + s.size.z <= wide && (s.size.z > 300 || r === rows.at(-1)));
    if (!row) rows.push((row = { ships: [], end: 0 })); else row.end += gap(row); row.ships.push(s); s.shelf = row.end; row.end += s.size.z;
  }
  let y = 0; rows.forEach((row, k) => {
    const up = Math.max(...row.ships.map((s) => s.box.max.y)), down = Math.max(...row.ships.map((s) => -s.box.min.y)); if (k) y -= up + 90;
    for (const s of row.ships) { s.group.position.set(0, y, s.shelf - s.box.min.z - row.end / 2); s.group.rotation.set(0, 0, 0); } y -= down;
  });
  const middle = (rows[0].ships[0].box.max.y + y) / 2; for (const s of list) s.group.position.y -= middle;
  return { target: new THREE.Vector3(0, 0, 0), dir: new THREE.Vector3(-1, 0.1, -0.16), min: 24, max: 6500, polar: [0.05, Math.PI - 0.05], free: true, fov: 32 };
}

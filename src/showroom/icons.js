import * as THREE from 'three';

const FROM = { top: { dir: [0, 1, 0], up: [1, 0, 0], w: 'z', h: 'x' }, side: { dir: [-1, 0, 0], up: [0, 1, 0], w: 'z', h: 'y' }, front: { dir: [0, 0, -1], up: [0, 1, 0], w: 'x', h: 'y' } };
const SS = 3;

/** Draw a ship as a flat white silhouette, bow to the left, at an exact number of pixels per metre. */
export function silhouette(renderer, ship, view, pxPerMetre) {
  const v = FROM[view], W = Math.max(1, Math.ceil(ship.size[v.w] * pxPerMetre)) + 2, H = Math.max(1, Math.ceil(ship.size[v.h] * pxPerMetre)) + 2, half = 0.5 / pxPerMetre;
  const cam = new THREE.OrthographicCamera(-W * half, W * half, H * half, -H * half, 0.1, ship.radius * 6);
  cam.position.fromArray(v.dir).multiplyScalar(ship.radius * 3).add(ship.centre); cam.up.fromArray(v.up); cam.lookAt(ship.centre); cam.updateMatrixWorld();
  const scene = new THREE.Scene(), flat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); ship.group.children.forEach((m) => { if (!m.name.endsWith('exhaust')) scene.add(new THREE.Mesh(m.geometry, flat)); });
  const target = new THREE.WebGLRenderTarget(W * SS, H * SS), px = new Uint8Array(W * H * SS * SS * 4), old = renderer.getRenderTarget(), auto = renderer.autoClear;
  renderer.autoClear = true; renderer.setRenderTarget(target); renderer.render(scene, cam); renderer.readRenderTargetPixels(target, 0, 0, W * SS, H * SS, px); renderer.setRenderTarget(old); renderer.autoClear = auto; target.dispose(); flat.dispose();
  const out = document.createElement('canvas'); out.width = W; out.height = H; const g = out.getContext('2d'), img = g.createImageData(W, H);
  for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o += 4) {
    let s = 0; for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) s += px[((H * SS - 1 - y * SS - j) * W * SS + x * SS + i) * 4];
    img.data[o] = img.data[o + 1] = img.data[o + 2] = 255; img.data[o + 3] = s / (SS * SS);
  }
  g.putImageData(img, 0, 0); return out;
}

/** The planet's mark: a half-lit disc with ring cities joined by roads on the dark side. */
export function planetMark(size) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), r = size * 0.46, m = size / 2; g.fillStyle = '#fff';
  g.beginPath(); g.arc(m, m, r, Math.PI * 0.5, Math.PI * 1.5); g.ellipse(m, m, r * 0.32, r, 0, Math.PI * 1.5, Math.PI * 0.5, false); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = size * 0.022; const ring = (x, y, q) => { g.beginPath(); g.ellipse(m + x * r, m + y * r, q * r * 0.82, q * r, 0, 0, 7); g.stroke(); };
  for (const [x, y, q] of [[0.52, 0.18, 0.26], [0.52, 0.18, 0.14], [0.42, -0.5, 0.19], [0.42, -0.5, 0.08], [0.78, -0.26, 0.1]]) ring(x, y, q);
  g.beginPath(); g.moveTo(m + 0.52 * r, m - 0.08 * r); g.lineTo(m + 0.45 * r, m - 0.31 * r); g.moveTo(m + 0.66 * r, m); g.lineTo(m + 0.75 * r, m - 0.16 * r); g.stroke(); return c;
}

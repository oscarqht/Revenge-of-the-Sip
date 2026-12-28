import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import * as THREE from 'three';
import { AssetKit, assembleShip, FLEET } from '../src/assets/index.js';
import { Builder } from '../src/assets/core/builder.js';
import { paintSurface, STYLES } from '../src/assets/core/surfaces.js';
import { paintCity } from '../src/assets/planet/citytile.js';
import { indexCube, layoutCities, ringNear, roadNear } from '../src/assets/planet/rings.js';
import { arrangeFormation, arrangeLineup } from '../src/showroom/fleet.js';

const build = (spec) => { const b = new Builder(spec.seed); spec.build(b); return { b, geometries: b.geometries() }; };
const built = new Map(FLEET.map((s) => [s.id, build(s)]));
const kit = new AssetKit({ textureSize: 256 });
const ships = new Map(FLEET.map((s) => [s.id, assembleShip(s, kit)]));

test('the roster is twelve ships, six to a side', () => {
  assert.deepEqual(FLEET.map((s) => s.role), ['Player strike fighter', 'Allied interceptor', 'Allied heavy bomber', 'Allied flak corvette', 'Allied frigate', 'Allied fleet carrier', 'Enemy swarm drone', 'Enemy fighter', 'Enemy missile frigate', 'Enemy escort cruiser', 'Enemy drone carrier', 'Enemy flagship']);
  assert.equal(new Set(FLEET.map((s) => s.id)).size, 12); assert.deepEqual(FLEET.map((s) => s.fleet), [...Array(6).fill('allied'), ...Array(6).fill('hostile')]);
});

for (const spec of FLEET) {
  test(`${spec.name}: geometry is sound`, () => {
    const { geometries } = built.get(spec.id); let triangles = 0, inverted = 0;
    for (const g of geometries.values()) {
      const p = g.attributes.position.array, n = g.attributes.normal.array, t = g.attributes.uv.array, ix = g.index.array;
      assert.ok(p.every(Number.isFinite) && n.every(Number.isFinite) && t.every(Number.isFinite), 'finite vertices'); triangles += ix.length / 3;
      for (let k = 0; k < ix.length; k += 3) {
        const [a, b, c] = [ix[k] * 3, ix[k + 1] * 3, ix[k + 2] * 3], ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
        const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, area = Math.hypot(x, y, z); if (area < 1e-7) continue;
        if ((x * (n[a] + n[b] + n[c]) + y * (n[a + 1] + n[b + 1] + n[c + 1]) + z * (n[a + 2] + n[b + 2] + n[c + 2])) / area < -0.2) inverted++;
      }
    }
    assert.ok(triangles > 15000 && triangles < 300000, `${triangles} triangles`); assert.ok(inverted / triangles < 0.002, `${inverted} faces point the wrong way`);
  });
  test(`${spec.name}: same seed, same ship`, () => {
    const hash = (r) => { const h = createHash('sha256'); for (const [k, g] of r.geometries) h.update(k).update(Buffer.from(g.attributes.position.array.buffer)).update(Buffer.from(g.attributes.aTint.array.buffer)); return h.digest('hex'); };
    assert.equal(hash(built.get(spec.id)), hash(build(spec)));
  });
  test(`${spec.name}: ready for gameplay code`, () => {
    const s = ships.get(spec.id); assert.ok(s.engines.length > 0 && s.engines.every((e) => e.r > 0 && e.dir[2] > 0.9), 'engines push forward'); assert.ok(Object.keys(s.sockets).some((k) => k.startsWith('engine')));
    if (spec.id === 'sirocco' || spec.id === 'mistral') for (const k of ['pilot', 'gunL', 'gunR']) assert.ok(s.box.clone().expandByScalar(0.5).containsPoint(s.sockets[k]), `${k} socket on the ship`);
    if (spec.id === 'zonda') assert.ok(s.box.containsPoint(s.sockets.pilot), 'pilot socket on the ship');
    assert.ok(Math.abs(s.centre.x) < s.size.x * 0.03, 'centred on its keel line'); assert.equal(spec.views.length, 3);
    for (const v of spec.views) assert.ok(s.box.clone().expandByScalar(s.radius * 0.1).containsPoint(new THREE.Vector3(...v.at)), `${v.label} looks at the ship`);
  });
}

test('every injector is visible through its nozzle from astern', () => {
  for (const { id, group, engines } of ships.values()) {
    for (const { at, dir, r } of engines) {
      // Look just off the axis to clear the centre seam and stay inside the radial vanes.
      const axis = new THREE.Vector3(...dir);
      const origin = new THREE.Vector3(...at).addScaledVector(axis, 2 * r);
      origin.x += 0.1 * r;
      const direction = axis.clone().negate();
      const visible = (from) => new THREE.Raycaster(from, direction, 0, 3 * r).intersectObject(group)[0]?.object.name;
      assert.equal(visible(origin), id + '-light', `${id} injector blocked at ${at}`);
      // Checking the centre alone misses a shroud or keel crossing the edge of a bell.
      for (let i = 0; i < 8; i++) {
        const radial = new THREE.Vector3(0, 1, 0).cross(axis).normalize().applyAxisAngle(axis, (i + 0.25) * Math.PI / 4);
        const rim = new THREE.Vector3(...at).addScaledVector(axis, 2 * r).addScaledVector(radial, 0.4 * r);
        assert.equal(visible(rim), id + '-light', `${id} off-axis injector blocked at ${at}`);
      }
    }
  }
});

test('the crewed craft have distinct wing layouts with a socket at every nozzle', () => {
  for (const [id, count] of [['sirocco', 4], ['mistral', 1], ['zonda', 2]]) {
    const { engines, sockets } = ships.get(id);
    assert.equal(engines.length, count);
    const mounts = Object.entries(sockets).filter(([name]) => name.startsWith('engine'));
    assert.equal(mounts.length, count);
    for (const [, socket] of mounts) {
      const jets = engines.filter(({ at: [x, y, z], r }) => Math.hypot(socket.x - x, socket.y - y) < 0.01 && socket.z > z && socket.z - z < 1.2 * r);
      assert.equal(jets.length, 1, `${id} nozzle is attached to one drive`);
    }
  }
  const strike = ships.get('sirocco'), bomber = ships.get('zonda');
  for (const side of ['L', 'R']) {
    const top = strike.sockets['gun' + side], lower = strike.sockets['gunLower' + side];
    assert.ok(top.y > 2 && lower.y < -2 && Math.abs(top.x) > 7 && top.x === lower.x);
  }
  assert.ok(bomber.sockets.engineR.x - bomber.sockets.engineL.x > 10);
  assert.ok(bomber.sockets.engineL.z - bomber.sockets.pilot.z > 19);
});

test('allied warships flare out from the bow', () => {
  for (const id of ['tramontane', 'levanter', 'harmattan']) {
    const s = ships.get(id), p = built.get(id).geometries.get('hull').attributes.position;
    let bow = 0, stern = 0;
    for (let k = 0; k < p.count; k++) {
      const z = (p.getZ(k) - s.box.min.z) / s.size.z;
      if (z < 0.22) bow = Math.max(bow, Math.abs(p.getX(k)));
      if (z > 0.7) stern = Math.max(stern, Math.abs(p.getX(k)));
    }
    assert.ok(stern > bow * 2 && s.size.x > 0.6 * s.size.z, id);
  }
});

test('the mothership surrounds its command globe with an open docking ring', () => {
  const s = ships.get('hollow-crown'), { x, y, z } = s.size;
  assert.ok(x > 1500 && z > 1500 && Math.abs(x - z) < z * 0.1 && y < x * 0.35);
  const top = (x, z) => new THREE.Raycaster(new THREE.Vector3(x, 500, z), new THREE.Vector3(0, -1, 0))
    .intersectObject(s.group).find((hit) => hit.object.name.endsWith('-hull'))?.point.y;
  for (const side of [-1, 1]) {
    assert.ok(top(side * 94, 0) > 150, 'round core');
    assert.ok(top(side * 168, 0) < 105, 'core curves away');
    assert.equal(top(side * 340, 0), undefined, 'clear space around the core');
    assert.ok(top(side * 660, 0) > 55 && top(side * 362, -600) > 55, 'ring and hangar arm');
    assert.equal(top(side * 101, -588), undefined, 'open bow');
  }
});

test('Bardiche has a rounded bow, a narrow waist and two swept wings around one drive', () => {
  const escort = ships.get('bardiche'), { size, box, sockets, engines } = escort;
  const top = (x, z) => new THREE.Raycaster(new THREE.Vector3(x, box.max.y + 10, z), new THREE.Vector3(0, -1, 0))
    .intersectObject(escort.group).find((hit) => hit.object.name.endsWith('-hull'))?.point.y;
  assert.ok(size.x > 0.6 * size.z && size.x < 0.8 * size.z);
  for (const sign of [-1, 1]) {
    assert.ok(top(29 * sign, -229) > top(29 * sign, -250) + 10, 'bow rolls down at the front');
    assert.ok(top(55 * sign, -104) > 0 && top(55 * sign, 33) === undefined, 'shoulders narrow at midships');
    assert.ok(top(110 * sign, 161) > 0 && top(150 * sign, 161) === undefined, 'swept leading edge');
    assert.ok(top(150 * sign, 196) > 0, 'wingtip reaches the stern');
  }
  assert.ok(top(0, 161) > top(0, -104) + 30, 'high aft bridge');
  assert.equal(engines.length, 1);
  assert.equal(engines[0].at[0], 0);
  assert.ok(Math.abs(sockets.engine.z - box.max.z) < 1, 'nozzle at the stern');
});

test('the droid carrier, transport and winged fighters keep distinct proportions', () => {
  const carrier = ships.get('portcullis'), lander = ships.get('ranseur');
  assert.ok(carrier.size.z > 3 * carrier.size.x && carrier.box.max.y > 2 * -carrier.box.min.y);
  assert.ok(lander.size.x > 1.7 * lander.size.z && lander.engines.length === 4);
  for (const id of ['billhook', 'caltrop']) {
    const ship = ships.get(id), guns = Object.entries(ship.sockets).filter(([k]) => k.startsWith('gun'));
    assert.equal(guns.length, id === 'caltrop' ? 4 : 2);
    for (const [, p] of guns) assert.ok(Math.abs(p.x) > 0.35 * ship.size.x && p.z < 0, id);
  }
});

test('sizes step up from drone to flagship with no gap wider than three and a half times', () => {
  const len = (id) => ships.get(id).size.z; for (const id of ['sirocco', 'mistral', 'billhook']) assert.ok(len(id) > 9 && len(id) < 18, `${id} ${len(id)}`);
  const order = ['caltrop', 'billhook', 'mistral', 'sirocco', 'zonda', 'tramontane', 'levanter', 'ranseur', 'bardiche', 'portcullis', 'harmattan', 'hollow-crown'].map(len);
  for (let k = 1; k < order.length; k++) assert.ok(order[k] > order[k - 1] && order[k] < order[k - 1] * 3.5, `${order[k - 1]} to ${order[k]}`); assert.ok(order.at(-1) > 250 * order[0]);
});

test('no two silhouettes can be mistaken for each other', () => {
  const N = 48, mask = (id, u, v) => {
    const s = ships.get(id), m = new Uint8Array(N * N), span = Math.max(s.size.x, s.size.y, s.size.z), axis = ['x', 'y', 'z'];
    for (const g of built.get(id).geometries.values()) { const p = g.attributes.position.array, ix = g.index.array; for (let k = 0; k < ix.length; k += 3) for (const [a, b, c] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1 / 3, 1 / 3, 1 / 3], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5]]) { const at = (e) => p[ix[k] * 3 + e] * a + p[ix[k + 1] * 3 + e] * b + p[ix[k + 2] * 3 + e] * c; const x = Math.floor(((at(u) - s.centre[axis[u]]) / span + 0.5) * (N - 1)), y = Math.floor(((at(v) - s.centre[axis[v]]) / span + 0.5) * (N - 1)); m[y * N + x] = 1; } } return m;
  };
  const views = [[2, 0], [2, 1], [0, 1]], masks = new Map(FLEET.map((s) => [s.id, views.map(([u, v]) => mask(s.id, u, v))]));
  for (let a = 0; a < FLEET.length; a++) for (let b = a + 1; b < FLEET.length; b++) {
    const A = masks.get(FLEET[a].id), B = masks.get(FLEET[b].id), overlap = views.map((_, k) => { let i = 0, u = 0; for (let q = 0; q < N * N; q++) { i += A[k][q] & B[k][q]; u += A[k][q] | B[k][q]; } return i / u; });
    assert.ok(Math.min(...overlap) < 0.55, `${FLEET[a].name} and ${FLEET[b].name} overlap ${overlap.map((o) => o.toFixed(2))}`);
  }
});

/** Clear space between two turned ships, from their own boxes: the widest gap along any axis that could separate them. */
function clearance(a, b) {
  const box = (s) => ({ c: s.centre.clone().applyMatrix4(s.group.matrixWorld), half: s.size.clone().multiplyScalar(0.5).toArray(), axes: [0, 1, 2].map((k) => new THREE.Vector3().setFromMatrixColumn(s.group.matrixWorld, k)) }), A = box(a), B = box(b), apart = B.c.clone().sub(A.c);
  const reach = (o, x) => o.half.reduce((sum, h, k) => sum + h * Math.abs(o.axes[k].dot(x)), 0), crossed = A.axes.flatMap((p) => B.axes.map((q) => p.clone().cross(q))).filter((x) => x.lengthSq() > 1e-6).map((x) => x.normalize());
  return Math.max(...[...A.axes, ...B.axes, ...crossed].map((x) => Math.abs(apart.dot(x)) - reach(A, x) - reach(B, x)));
}

test('fleet layouts never rescale a ship or let two collide', () => {
  for (const [name, arrange] of [['formation', () => arrangeFormation(ships)], ['line-up', () => arrangeLineup(ships, FLEET.map((s) => s.id))]]) {
    arrange(); for (const s of ships.values()) { s.group.updateMatrixWorld(true); assert.deepEqual(s.group.scale.toArray(), [1, 1, 1]); }
    // Fighters drift by up to half a metre each while the formation is on screen.
    for (let a = 0; a < FLEET.length; a++) for (let b = a + 1; b < FLEET.length; b++) { const gap = clearance(ships.get(FLEET[a].id), ships.get(FLEET[b].id)); assert.ok(gap > 2, `${name}: ${FLEET[a].name} is ${gap.toFixed(1)} m from ${FLEET[b].name}`); }
  }
});

test('the twelve hulls project separately from both default fleet cameras', () => {
  for (const layout of [arrangeFormation, arrangeLineup]) {
    const view = layout(ships, FLEET.map((s) => s.id));
    const camera = new THREE.PerspectiveCamera(view.fov || 60, 1, 0.1, 40000);
    camera.position.copy(view.target).addScaledVector(view.dir.clone().normalize(), view.dist || 18000);
    camera.lookAt(view.target); camera.updateMatrixWorld();
    const boxes = new Map(), point = new THREE.Vector3();
    for (const [id, s] of ships) {
      const bounds = new THREE.Box2();
      s.group.updateMatrixWorld(true);
      for (const geometry of built.get(id).geometries.values()) {
        const p = geometry.attributes.position;
        for (let i = 0; i < p.count; i++) bounds.expandByPoint(point.fromBufferAttribute(p, i).applyMatrix4(s.group.matrixWorld).project(camera));
      }
      for (const [other, box] of boxes) assert.ok(!box.intersectsBox(bounds), `${layout.name} overlaps ${id} and ${other}`);
      boxes.set(id, bounds);
    }
  }
});

test('painted tiles repeat without a seam', () => {
  const seam = (d, N, c) => { let edge = 0, inner = 0; for (let y = 0; y < N; y++) { edge += Math.abs(d[y * N * 4 + c] - d[(y * N + N - 1) * 4 + c]); inner += Math.abs(d[(y * N + (N >> 1)) * 4 + c] - d[(y * N + (N >> 1) - 1) * 4 + c]); } return [edge / N, inner / N]; };
  for (const name of Object.keys(STYLES)) { const s = paintSurface(name, { size: 512 }), [edge] = seam(s.detail, 512, 0); assert.ok(edge < 26, `${name} edge step ${edge.toFixed(1)}`); }
  const city = paintCity({ size: 2048 }), [edge] = seam(city.plan, 2048, 3); assert.ok(edge < 26, `city edge step ${edge.toFixed(1)}`);
});

test('the city planet has one stable plan that its index maps can hold', () => {
  const plan = layoutCities(), { rings, roads } = plan; assert.deepEqual(layoutCities(), plan, 'same seed, same planet');
  assert.ok(rings.length > 120 && rings.length < 255 && roads.length > 120 && roads.length < 255, `${rings.length} rings, ${roads.length} roads`); assert.ok(rings.every((q, k) => !k || q.R <= rings[k - 1].R), 'largest first');
  for (const v of [...rings.flatMap((q) => [q.c, q.a]), ...roads.flatMap((o) => [o.a, o.b, o.n])]) assert.ok(Math.abs(Math.hypot(...v) - 1) < 1e-9);
  assert.equal(indexCube(rings, ringNear).overflow, 0, 'at most four rings meet anywhere'); assert.equal(indexCube(roads, roadNear).overflow, 0, 'at most four roads meet anywhere');
  const sides = [0, 1, 2].flatMap((e) => [-1, 1].map((s) => rings.filter((q) => q.tier < 3 && q.c[e] * s > 0.4).length)); assert.ok(Math.min(...sides) >= 5, `great rings on every side: ${sides}`);
});

test('shadow framing holds the whole ship', () => {
  for (const s of ships.values()) { assert.ok(s.box instanceof THREE.Box3 && s.radius > 0); assert.ok(Math.abs(s.radius * 2 - s.size.length()) < 1e-6); }
});

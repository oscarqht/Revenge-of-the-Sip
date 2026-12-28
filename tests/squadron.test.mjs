import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import * as THREE from 'three';
import { FLEET } from '../src/assets/index.js';
import { Flight, PILOTED, shapeOf } from '../src/flight/flight.js';
import { lighten, roughen, simplifierReady } from '../src/flight/lighter.js';
import { assembleFlightShip } from '../src/flight/cartoon/squadron.js';
import { CARTOON, SMALL } from '../src/flight/traffic.js';
import { twin } from '../src/flight/cartoon/twin.js';
import { VIEWS } from '../src/flight/cartoon/world.js';

// Use the shipped GLBs here. The showroom tests also exercise the procedural hulls.
const ships = new Map(), shapes = new Map();
for (const spec of FLEET) {
  const data = await readFile(new URL(`../src/flight/cartoon/models/${spec.id}.glb`, import.meta.url));
  const ship = await assembleFlightShip(spec, data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
  ships.set(spec.id, ship);
  shapes.set(spec.id, shapeOf(ship));
}

test('all twelve flight models retain their paint and their aft-facing engines', () => {
  assert.equal(ships.size, 12);
  assert.equal(new Set([...ships.values()].map((s) => s.label)).size, 12);
  for (const [id, ship] of ships) {
    const { position, normal, aPaint } = ship.hull.geometry.attributes;
    assert.equal(normal.count, position.count);
    assert.equal(aPaint.count, position.count);
    assert.ok(aPaint.normalized);
    const finishes = new Set();
    for (let i = 0; i < aPaint.count; i++) finishes.add(aPaint.getW(i));
    assert.ok(finishes.has(0) && finishes.size >= 3, `${id} face, satin and gloss`);
    assert.ok(ship.engines.length >= 2);
    for (const { at, dir, r } of ship.engines) {
      assert.ok(ship.box.containsPoint(new THREE.Vector3(...at)), `${id} nozzle is mounted on the hull`);
      assert.ok(dir[2] > 0.8 && r > 0, `${id} thrust points aft`);
    }
  }
});

test('escorts share paint and geometry but have independent drives', async () => {
  await simplifierReady;
  for (const id of SMALL) {
    const ship = ships.get(id), copy = twin(ship), body = ship.hull.geometry;
    assert.equal(copy.hull.geometry, body);
    assert.equal(copy.hull.material, ship.hull.material);
    copy.throttle.value = 0.25;
    assert.equal(copy.group.getObjectByName(id + '-exhaust').material.uniforms.uThrottle.value, 0.25);
    assert.equal(ship.throttle.value, 1);
    for (const g of [lighten(body, ship.radius * 0.011), roughen([body], 420)]) {
      assert.ok(g.index.count > 0 && g.index.count < body.index.count / 2);
      assert.equal(g.attributes.aPaint.count, g.attributes.position.count);
      assert.ok(g.attributes.aPaint.normalized);
    }
  }
});

test('pilots can look forward past the goggles and the milk tin bridge', () => {
  for (const id of PILOTED) {
    const ship = ships.get(id), eye = ship.sockets.pilot.clone().add(new THREE.Vector3(...VIEWS[id].eye));
    for (const x of [-0.18, 0, 0.18]) {
      const ray = new THREE.Raycaster(eye, new THREE.Vector3(x, 0, -1).normalize());
      assert.equal(ray.intersectObject(ship.hull).length, 0, `${id} forward sightline`);
    }
  }
});

test('the spoon, tongs and milk tin extremities have collision probes', () => {
  const p = new THREE.Vector3();
  for (const id of PILOTED) {
    const { feelers, hull } = shapes.get(id), vertices = ships.get(id).hull.geometry.attributes.position;
    // Allow half the diagonal of a block between a vertex and its sampled cell centre.
    const reach = feelers.r + Math.sqrt(3) * hull.cell / 2;
    for (let i = 0; i < vertices.count; i++) {
      p.fromBufferAttribute(vertices, i);
      assert.ok(feelers.points.some((q) => q.distanceToSquared(p) <= reach * reach), id);
    }
  }
});

test('a bomber turning after reset clears the croissant patrol before control passes back to the keys', () => {
  const flight = new Flight(shapes, CARTOON), dt = 1 / 60;
  flight.choose('zonda');
  flight.traffic.set(7.65);
  flight.reset();
  const p = flight.player, advance = (stick = { x: 0, y: 0 }) => flight.step(dt, { ...stick, power: 0 });
  let yaw = p.heading, pitch = p.pitch;
  for (let i = 0; i < 43; i++) advance();
  // Reproduce the four mouse sweeps in verify-flight. The second vertical
  // sweep used to hit a Billhook at 13.83 s, leaving a sideways impulse.
  for (const [dx, dy] of [[0.52, 0], [-0.92, 0], [0, 0.38], [0, -0.76]]) {
    for (let i = 0; i < 102; i++) {
      if (i < 24 && i % 2 === 0) { yaw += dx / 12; pitch += dy / 12; }
      assert.equal(advance(p.toward(yaw, pitch)).length, 0);
    }
  }
  for (let i = 0; i < 36; i++) advance({ x: 1, y: 1 });
  const released = p.pos.clone(), nose = p.fwd.clone();
  for (let i = 0; i < 48; i++) advance();
  assert.ok(p.pos.clone().sub(released).normalize().dot(nose) > 0.99999);
});

test('waffle deck, donut straw and roll hangar stay clear of scheduled flights', () => {
  const { traffic } = new Flight(shapes, CARTOON), inverse = new THREE.Quaternion();
  const local = new THREE.Vector3(), out = new THREE.Vector3();
  assert.ok(shapes.get('harmattan').hull.holds(local), 'the waffle deck is solid');
  const small = traffic.craft.filter((c) => !c.pass);
  assert.equal(new Set([...small, ...traffic.large].map((c) => c.id)).size, 12);
  // Include later crossings where the straw and the radar used to graze fighters.
  for (const [from, until, step] of [[0, 420, 0.5], [672, 678, 0.05], [813, 818, 0.05], [1044, 1047, 0.05]]) {
    for (let t = from; t <= until; t += step) {
      traffic.set(t);
      for (const big of traffic.large) {
        inverse.copy(big.quat).invert();
        for (const c of small) {
          if (big.pos.distanceToSquared(c.pos) > (big.radius + c.radius) ** 2) continue;
          local.copy(c.pos).sub(big.pos).applyQuaternion(inverse);
          assert.equal(big.hull.touch(local, c.radius, out), 0, `${c.id} touches ${big.id} at ${t} s`);
        }
      }
    }
  }
});

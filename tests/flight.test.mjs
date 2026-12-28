import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { AssetKit, assembleShip, FLEET } from '../src/assets/index.js';
import { AREA, Craft, HANDLING } from '../src/flight/craft.js';
import { Flight, PILOTED, shapeOf } from '../src/flight/flight.js';
import { lighten, roughen, simplifierReady } from '../src/flight/lighter.js';
import { Pace } from '../src/flight/pace.js';
import { lean } from '../src/flight/touch.js';
import { VIEWS } from '../src/flight/serious/world.js';
import { CRUISERS, SMALL } from '../src/flight/traffic.js';

const kit = new AssetKit({ textureSize: 64 }), ships = new Map(FLEET.map((s) => [s.id, assembleShip(s, kit)])), shapes = new Map([...ships].map(([id, s]) => [id, shapeOf(s)]));
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), FREE = { x: 0, y: 0, power: 0, boost: false, brake: false }, DT = 1 / 60;
const fly = (c, seconds, stick, each = () => {}) => { for (let k = 0; k < seconds * 60; k++) { c.step(DT, { ...FREE, ...stick }); each(c, k * DT); } return c; };
const degrees = (a) => (a * 180) / Math.PI, large = [...new Set(CRUISERS.map((c) => c.id))];

test('the stick climbs, dives, banks and turns', () => {
  for (const kind of PILOTED) {
    const up = fly(new Craft(kind), 2, { y: 1 }); assert.ok(up.pos.y > 40 && up.pitch > 0.5, `${kind} climbs`); const down = fly(new Craft(kind), 2, { y: -1 }); assert.ok(down.pos.y < -40, `${kind} dives`);
    const right = fly(new Craft(kind), 2, { x: 1 }); assert.ok(right.pos.x > 25 && right.bank > 0.6 && right.heading > 0.4, `${kind} turns to starboard`); const left = fly(new Craft(kind), 2, { x: -1 }); assert.ok(left.pos.x < -25 && left.bank < -0.6, `${kind} turns to port`);
  }
});

test('releasing the stick flies straight along the current nose while the wings roll level', () => {
  for (const kind of PILOTED) for (const stick of [{ x: -1 }, { x: 1 }, { y: 1 }, { y: -1 }, { x: -0.7, y: 0.5 }, { x: 0.6, y: -0.8 }]) {
    const c = fly(new Craft(kind), 0.6, stick);
    const nose = c.fwd.clone(), start = c.pos.clone(), velocity = nose.clone().multiplyScalar(c.speed);
    const label = `${kind} ${JSON.stringify(stick)}`;
    assert.ok(nose.distanceTo(V(0, 0, -1)) > 0.05, `${label} leaves the starting course`);
    fly(c, 3, {}, () => {
      assert.ok(c.fwd.distanceTo(nose) < 1e-9, `${label} holds its facing`);
      assert.ok(c.vel.distanceTo(velocity) < 1e-8, `${label} travels along that facing`);
    });
    assert.ok(c.pos.clone().sub(start).normalize().distanceTo(nose) < 1e-9);
    assert.ok(Math.abs(c.bank) < 0.02, `${label} levels its wings`);
  }
});

test('each steering axis holds independently and the next input starts from the held direction', () => {
  for (const kind of PILOTED) {
    const c = fly(new Craft(kind), 0.4, { x: 1, y: 1 }), heading = c.heading, pitch = c.pitch;
    fly(c, 0.3, { y: 0.3 });
    assert.ok(Math.abs(c.heading - heading) < 1e-9 && c.pitch > pitch, `${kind} keeps climbing on the new heading`);
    const climb = c.pitch;
    c.step(DT, { ...FREE, x: -1 });
    assert.ok(c.heading < heading, `${kind} can reverse the turn while still banked`);
    fly(c, 1 - DT, { x: -1 });
    assert.ok(c.heading < heading && Math.abs(c.pitch - climb) < 1e-9, `${kind} turns without losing its climb`);
    fly(c, 0.3, { y: -0.5 });
    assert.ok(c.pitch > 0 && c.pitch < climb, `${kind} can trim its climb`);
    const nose = c.fwd.clone();
    for (const action of [{ boost: true }, { brake: true }, { power: -1 }]) {
      fly(c, 0.4, action);
      assert.ok(c.fwd.distanceTo(nose) < 1e-9, `${kind} keeps its course during speed changes`);
    }
  }
});

test('power, boost and brakes each do their own job', () => {
  for (const kind of PILOTED) {
    const h = HANDLING[kind], c = new Craft(kind), cruise = c.speed; fly(c, 4, { power: 1 }); assert.equal(c.power, 1); fly(c, 6, {}); assert.ok(Math.abs(c.speed - h.top) < 3, `${kind} reaches full speed`); fly(c, 4, { power: -1 }); assert.equal(c.power, 0); fly(c, 9, {}); assert.ok(c.speed < 6, `${kind} coasts to rest without power`);
    const b = new Craft(kind); let peak = 0, lit = 0; fly(b, 14, { boost: true }, () => { peak = Math.max(peak, b.speed); if (b.boosting) lit += DT; }); assert.ok(peak > cruise + h.surge * 0.8, `${kind} boosts to ${peak.toFixed(0)}`); assert.ok(lit > h.boost * 0.95 && lit < h.boost + 0.5, `${kind} boost runs dry after ${lit.toFixed(1)} s and stays off while held`); fly(b, h.refill, {}); assert.ok(b.charge > 0.99, `${kind} boost refills`); fly(b, 0.5, { boost: true }); assert.ok(b.boosting);
    const s = new Craft(kind); fly(s, 6, { brake: true }); assert.ok(s.speed < 0.6, `${kind} brakes to a stop`); assert.equal(s.power, 0.6); fly(s, 5, {}); assert.ok(s.speed > cruise * 0.8, `${kind} moves off again when the brakes are released`);
  }
});

test('the three ships handle differently: Mistral quickest, Sirocco between, Zonda steadiest', () => {
  const quarter = (kind) => { const c = new Craft(kind); let t = 0; while (c.heading < Math.PI / 2 && t < 20) { c.step(DT, { ...FREE, x: 1 }); t += DT; } return t; }, [s, m, z] = PILOTED.map(quarter);
  assert.ok(m < s * 0.85 && s < z * 0.8, `a quarter turn takes ${[m, s, z].map((v) => v.toFixed(1))} s`); assert.ok(HANDLING.mistral.top > HANDLING.sirocco.top && HANDLING.sirocco.top > HANDLING.zonda.top);
  const kept = PILOTED.map((kind) => { const c = new Craft(kind), v = c.speed; c.bump(V(0, 0, 1), 0.1); return c.speed / v; }); assert.ok(kept[2] > kept[0] && kept[0] > kept[1], 'a heavy ship is slowed least by a knock');
});

test('the mouse mark brings each ship onto a heading and a climb and holds it there', () => {
  for (const kind of PILOTED) { const c = new Craft(kind); for (let k = 0; k < 600; k++) c.step(DT, { ...FREE, ...c.toward(1.2, 0.4) }); assert.ok(Math.abs(c.heading - 1.2) < 0.03 && Math.abs(c.pitch - 0.4) < 0.03, `${kind} at ${degrees(c.heading).toFixed(1)}, ${degrees(c.pitch).toFixed(1)}`); assert.ok(Math.abs(c.bank) < 0.05); }
});

test('the edge of the flying area turns every ship back, whatever the pilot holds', () => {
  for (const kind of PILOTED) for (const heading of [0, 1.7, 3.6]) for (const stick of [{ boost: true }, { x: 1 }, { x: -1, y: 1 }, { y: 1, boost: true }, { y: -1, power: 1 }]) {
    const c = new Craft(kind); c.place(V(Math.sin(heading) * 4800, 0, -Math.cos(heading) * 4800), heading, 1); let far = 0, high = 0, back = 0;
    fly(c, 90, stick, (q, t) => { far = Math.max(far, Math.hypot(q.pos.x, q.pos.z)); high = Math.max(high, Math.abs(q.pos.y)); if (t > 45 && Math.hypot(q.pos.x, q.pos.z) < AREA.soft && Math.abs(q.pos.y) < AREA.softY + 300) back++; });
    assert.ok(far < AREA.hard - 1 && high < AREA.hardY - 1, `${kind} ${JSON.stringify(stick)} reached ${far.toFixed(0)} m out, ${high.toFixed(0)} m up`); assert.ok(back > 0, `${kind} ${JSON.stringify(stick)} came back`);
  }
  const free = new Craft('sirocco'); free.place(V(0, 0, 3000), 0); assert.equal(free.homeward(DT), null, 'no pull inside the area');
});

test('collision blocks cover every plate of the large ships and leave the hangar tunnel open', () => {
  const p = V();
  for (const id of large) {
    const s = ships.get(id), h = shapes.get(id).hull; let bare = 0, seen = 0; for (const m of s.group.children) if (/-(hull|mech)$/.test(m.name)) { const a = m.geometry.attributes.position, ix = m.geometry.index.array; for (let k = 0; k < ix.length; k += 9) { p.set(0, 0, 0); for (let e = 0; e < 3; e++) p.add(V().fromBufferAttribute(a, ix[k + e])); p.divideScalar(3); seen++; if (!h.holds(p)) bare++; } } assert.ok(bare / seen < 0.001, `${id}: ${bare} of ${seen} plates stand outside its blocks`);
    let solid = 0; for (const v of h.solid) solid += v; assert.ok(solid / h.solid.length < 0.62, `${id} is not just a box`);
  }
  const h = shapes.get('harmattan').hull, away = V(); for (let z = -560; z < 640; z += 5) for (const x of [-34, 0, 34]) assert.equal(h.touch(p.set(x, 18, z), 9, away), 0, `tunnel is clear at ${x}, ${z}`); assert.ok(h.holds(p.set(118, 20, 0)), 'the hulls beside it are solid');
});

test('clear flight paths through the ring and between the transport wings are preserved', () => {
  const ring = shapes.get('hollow-crown').hull, transport = shapes.get('ranseur').hull, p = V(), away = V();
  for (const sign of [-1, 1]) {
    for (let y = -260; y <= 260; y += 4) {
      assert.equal(ring.touch(p.set(332 * sign, y, 0), 24, away), 0, 'alongside the command sphere');
      assert.equal(transport.touch(p.set(129 * sign, y, 0), 13, away), 0, 'between the wings');
    }
    for (let z = -940; z < -259; z += 4) assert.equal(ring.touch(p.set(66 * sign, 0, z), 24, away), 0, 'between the hangars');
    assert.ok(ring.holds(p.set(652 * sign, 0, 0)), 'outside ring is solid');
    assert.ok(transport.holds(p.set(129, 9, sign * 61)), 'both wings are solid');
  }
  assert.ok(ring.holds(p.set(0, 0, 0)), 'command sphere is solid');
});

test('Bardiche leaves space alongside its bow and stops traffic at the swept wings', () => {
  const hull = shapes.get('bardiche').hull, away = V();
  for (const sign of [-1, 1]) {
    assert.ok(hull.holds(V(35 * sign, 0, -235)), 'armoured bow is solid');
    for (let z = -260; z <= 120; z += 5) assert.equal(hull.touch(V(111 * sign, 0, z), 13, away), 0, 'clear approach');
    assert.ok(hull.holds(V(111 * sign, 0, 182)), 'wing is solid');
  }
  assert.ok(hull.holds(V(0, 66, 158)), 'bridge is solid');
});

test('each pilot sits below the canopy with clear forward visibility', () => {
  for (const id of PILOTED) {
    const s = ships.get(id), eye = V(...VIEWS[id].eye).add(s.sockets.pilot);
    const models = s.group.children.filter((m) => !m.name.endsWith('-exhaust')).map((m) => new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ name: m.name, side: THREE.DoubleSide })));
    for (const dir of [V(0, 1, 0), V(0, 0, -1), V(-0.18, 0, -1), V(0.18, 0, -1)]) {
      const hits = new THREE.Raycaster(eye, dir.normalize()).intersectObjects(models);
      assert.ok(hits.length && hits[0].distance > 0.1 && hits.every((hit) => hit.object.material.name.endsWith('-glass')), `${id} sightline ${dir.toArray()}`);
    }
  }
});

test('collision probes cover all four strike wings and both bomber drives without filling the gap', () => {
  const covers = (id, p) => {
    const { points, r } = shapes.get(id).feelers;
    return points.some((q) => q.distanceTo(p) < r);
  };
  for (const sign of [-1, 1]) {
    for (const up of [-1, 1]) assert.ok(covers('sirocco', V(sign * 7.38, up * 3, 2)));
    for (const z of [-4, 0, 7, 12]) assert.ok(covers('zonda', V(sign * 5.65, 0.14, z)));
  }
  // The centre gun reaches 7.88 m aft. Test the open passage beyond its muzzle.
  assert.ok(covers('zonda', V(0, 0, 7.8)));
  assert.ok(shapes.get('zonda').hull.holds(V(0, 0, 7.7)));
  const gap = V(0, 0, 12);
  assert.ok(!covers('zonda', gap));
  assert.equal(shapes.get('zonda').hull.touch(gap, 3.2, V()), 0);
});

test('no ship can be flown through a large ship, from any side, at full boost', () => {
  const flight = new Flight(shapes), { traffic } = flight, local = V(), q = new THREE.Quaternion(); traffic.craft.length = 0; traffic.passes.length = 0; let met = 0;
  for (const kind of PILOTED) {
    flight.choose(kind);
    for (const c of traffic.large.filter((x, k, all) => all.findIndex((y) => y.id === x.id) === k)) for (let k = 0; k < 14; k++) {
      traffic.set(0); const y = 1 - (2 * (k + 0.5)) / 14, a = k * 2.399963, r = Math.sqrt(1 - y * y), dir = V(Math.cos(a) * r, y * 0.8, Math.sin(a) * r).normalize(), centre = ships.get(c.id).centre.clone().applyQuaternion(c.quat).add(c.pos), from = centre.clone().addScaledVector(dir, c.radius * 1.1 + 120), p = flight.player;
      p.place(from, Math.atan2(-dir.x, dir.z), 1); p.pitch = Math.asin(-dir.y); p.point(); p.along.copy(p.fwd); p.speed = p.how.top + p.how.surge; let hit = 0, before = 0, after = 1e9;
      for (let i = 0; i < 260; i++) {
        const v = p.speed, hits = flight.step(DT, { ...FREE, boost: true }); if (hits.length && !hit) { before = v; after = p.speed; } hit += hits.length;
        const at = c; local.copy(p.pos).sub(at.pos).applyQuaternion(q.copy(at.quat).invert()); assert.ok(!c.hull.holds(local), `${kind} got inside ${c.id} from side ${k}`);
      }
      if (hit) { met++; assert.ok(after < before * 0.75, 'a knock costs speed'); }
    }
  }
  assert.ok(met > 200, `${met} of 294 runs met a hull; the rest passed through open space`);
});

test('well over a hundred ships are always moving, and the scheduled ones never meet', () => {
  const { traffic: t } = new Flight(shapes), all = t.craft.filter((c) => !c.pass), was = all.map((c) => c.pos.clone()), away = V(), local = V(), q = new THREE.Quaternion(); assert.ok(t.flying() >= 200, `${t.flying()} ships`); for (const id of [...SMALL, ...large]) assert.ok([...all, ...t.large].some((c) => c.id === id), `${id} is out there`);
  t.set(1); all.forEach((c, k) => assert.ok(c.pos.distanceTo(was[k]) > 8, `${c.id} is moving`)); t.large.forEach((c) => { const v = c.vel.length(); assert.ok(v >= 10 && v <= 25, `${c.id} cruises at ${v}`); });
  let prev = null; for (let s = 0; s < 420; s += 0.5) {
    t.set(s); const now = all.map((c) => c.pos.toArray());
    if (prev) for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const x = prev[i][0] - prev[j][0], y = prev[i][1] - prev[j][1], z = prev[i][2] - prev[j][2]; if (x * x + y * y + z * z > 9e4) continue; const a = now[i][0] - now[j][0] - x, b = now[i][1] - now[j][1] - y, c = now[i][2] - now[j][2] - z, k = Math.max(0, Math.min(1, -(x * a + y * b + z * c) / (a * a + b * b + c * c + 1e-9))), d = Math.hypot(x + a * k, y + b * k, z + c * k); assert.ok(d > (all[i].radius + all[j].radius) * 0.9, `${all[i].id} and ${all[j].id} come within ${d.toFixed(1)} m at ${s} s`); }
    for (const c of t.large) { q.copy(c.quat).invert(); for (const o of all) if (o.pos.distanceTo(c.pos) < c.radius * 1.2) assert.equal(c.hull.touch(local.copy(o.pos).sub(c.pos).applyQuaternion(q), o.radius, away), 0, `${o.id} touches ${c.id} at ${s} s`); }
    prev = now;
  }
});

test('interceptors clear the banked escort when their orbits cross again', () => {
  const t = new Flight(shapes).traffic, escort = t.large.find((c) => c.id === 'bardiche');
  const interceptors = t.craft.filter((c) => !c.pass && c.id === 'mistral');
  const inverse = new THREE.Quaternion(), local = V(), away = V();
  // The outer tip used to clip a Mistral at 2,071.1 s, between the usual half-second samples.
  for (let tick = 0; tick <= 60; tick++) {
    const time = 2070 + tick / 20;
    t.set(time);
    inverse.copy(escort.quat).invert();
    for (const c of interceptors) {
      local.copy(c.pos).sub(escort.pos).applyQuaternion(inverse);
      assert.equal(escort.hull.touch(local, c.radius, away), 0, `Mistral touches Bardiche at ${time} s`);
    }
  }
});

/** Whether five points lie in a row: along one line, much longer than it is wide, with no big gap. */
const inRow = (five) => {
  const mid = five.reduce((s, p) => s.add(p), V()).divideScalar(5), d = five.map((p) => p.clone().sub(mid)), way = V(1, 0.7, 0.4), next = V(); for (let k = 0; k < 40; k++) { next.set(0, 0, 0); for (const p of d) next.addScaledVector(p, p.dot(way)); way.copy(next).normalize(); }
  const along = d.map((p) => p.dot(way)).sort((a, b) => a - b), all = d.reduce((s, p) => s + p.lengthSq(), 0), line = along.reduce((s, x) => s + x * x, 0); return (all - line) / line < 0.04 && Math.max(...along.slice(1).map((x, k) => x - along[k])) < (along[4] - along[0]) / 2;
};
test('small ships fly in loose groups and do not line up in rows', () => {
  const { traffic: t } = new Flight(shapes), all = t.craft.filter((c) => !c.pass).map((c) => c.pos);
  for (const s of [0, 45, 130, 300]) { t.set(s); const lined = all.filter((p) => { const near = all.map((o) => [o, o.distanceToSquared(p)]).sort((a, b) => a[1] - b[1]).slice(0, 5); return near[4][1] < 700 ** 2 && inRow(near.map((o) => o[0])); }).length / all.length; assert.ok(lined < 0.05, `${(lined * 100).toFixed(0)}% of small ships sit in a row at ${s} s`); }
});

test('a flyby must clear the moving command sphere even after the initial 14 seconds', () => {
  const t = new Flight(shapes).traffic, target = V(), dir = V(0, 0, -1), speed = 150;
  t.craft.length = 0;
  t.poseLarge(t.large.find((c) => c.id === 'hollow-crown'), 24, target, new THREE.Quaternion(), V());
  const from = target.clone().addScaledVector(dir, -speed * 24);
  assert.ok(t.isClear(from, dir, speed, 0, 14, 9));
  assert.equal(t.isClear(from, dir, speed, 0, 14, 9, true), false);
});

test('ships keep passing close by wherever the player goes, and none of them flies through a large ship', () => {
  for (const [kind, stick] of [['sirocco', () => ({})], ['mistral', (t) => ({ x: Math.sin(t / 5) * 0.6, y: Math.sin(t / 7) * 0.4 })], ['zonda', () => ({ x: 0.25 })]]) {
    const local = V(), away = V(), runs = new Map(), luck = [1, 2, 3]; let flown = 0; // one flight's luck says little, so take the average of three
    for (const seed of luck) { const f = new Flight(shapes), t = f.traffic; t.r.load(seed); f.choose(kind); for (let k = 0; k < 90 * 60; k++) { f.step(DT, { ...FREE, ...stick(k * DT) }); for (const p of t.passes) for (const c of p.craft) { if (c.away) continue; const d = c.pos.distanceTo(f.player.pos), key = `${seed} ${p.born}`; runs.set(key, Math.min(runs.get(key) ?? 1e9, d)); flown++; if (k % 10 === 0) for (const b of t.large) if (b.pos.distanceTo(c.pos) < b.radius * 1.2) assert.equal(b.hull.touch(local.copy(c.pos).sub(b.pos).applyQuaternion(b.quat.clone().invert()), c.radius, away), 0, `a pass meets ${b.id}`); } } }
    const close = [...runs.values()].filter((d) => d < 160).length / luck.length; assert.ok(flown && close >= 5, `${kind}: ${close.toFixed(1)} close passes in 90 s (${[...runs.values()].map((d) => d.toFixed(0))})`);
  }
});

test('the first seconds of every flight are clear, and reset finds clear space at any time', () => {
  for (const kind of PILOTED) { const f = new Flight(shapes); f.choose(kind); let hits = 0; for (let k = 0; k < 8 * 60; k++) hits += f.step(DT, FREE).length; assert.equal(hits, 0, `${kind} starts clear`); for (const at of [40, 131, 377]) { f.traffic.set(at); f.reset(); assert.ok(f.player.pos.distanceTo(f.start.pos) < 400); let h = 0; for (let k = 0; k < 120; k++) h += f.step(DT, FREE).length; assert.equal(h, 0, `${kind} is clear after a reset at ${at} s`); } }
});

test('touching a small ship bounces the player off and nudges the other ship', () => {
  const f = new Flight(shapes), t = f.traffic, c = t.craft.find((o) => o.id === 'zonda' && o.path && !o.host), p = f.player; const ahead = c.vel.clone().normalize(); p.place(c.pos.clone().addScaledVector(ahead, 90), Math.atan2(-ahead.x, ahead.z), 1); p.pitch = Math.asin(-ahead.y); p.point(); p.along.copy(p.fwd); const v = p.speed; let hits = [];
  for (let k = 0; k < 60 && !hits.length; k++) hits = f.step(DT, FREE); assert.equal(hits[0]?.with, 'zonda'); assert.ok(hits[0].closing > 150 && !hits[0].large); assert.ok(p.speed < v * 0.6 && p.knocked.length() > 40 && c.jolt.length() > 1); for (let k = 0; k < 120; k++) f.step(DT, FREE); assert.ok(p.pos.distanceTo(c.pos) > 60, 'both carry on');
});

test('lighter copies stay close to the original shape and cost far less to draw', async () => {
  await simplifierReady; const measure = (gs) => gs.reduce((b, g) => { const p = g.attributes.position; for (let k = 0; k < p.count; k++) b.expandByPoint(V().fromBufferAttribute(p, k)); return b; }, new THREE.Box3()).getSize(V()), count = (gs) => gs.reduce((n, g) => n + g.index.count / 3, 0);
  for (const [id, s] of ships) {
    const parts = s.group.children.filter((m) => /-(hull|mech)$/.test(m.name)).map((m) => m.geometry), whole = measure(parts), middle = parts.map((g) => lighten(g, s.radius * 0.011)), rough = roughen(parts, 900);
    assert.ok(count(middle) < count(parts) * 0.45, `${id}: ${count(middle)} of ${count(parts)} triangles`); assert.ok(count([rough]) < 1600, `${id}: ${count([rough])} triangles far off`);
    for (const [name, size, slack] of [['middle', measure(middle), 0.09], ['far', measure([rough]), 0.2]]) for (const e of ['x', 'y', 'z']) assert.ok(Math.abs(size[e] - whole[e]) < s.radius * 2 * slack, `${id} ${name} ${e}: ${size[e].toFixed(1)} for ${whole[e].toFixed(1)} m`);
    for (const g of [...middle, rough]) { assert.ok(g.attributes.position.array.every(Number.isFinite)); assert.ok(g.index.array.every((v) => v < g.attributes.position.count)); }
  }
});

test('resolution steps down for a slow graphics chip, but not when the browser itself caps the frame rate', () => {
  const run = (frame) => { const p = new Pace(1.5); for (let k = 0; k < 4000; k++) p.add(frame(p.scale)); return p; };
  assert.equal(run(() => 16.7).scale, 1.5, 'a fast machine keeps the sharp picture'); const slow = run((s) => Math.max(16.7, 14 * s * s)); assert.ok(slow.scale < 1.2 && slow.scale > 0.9 && slow.fps > 50, `settles at ${slow.scale.toFixed(2)}`);
  assert.equal(run((s) => 60 * s * s).scale, 0.7, 'a very slow one stays at the lowest'); assert.equal(run(() => 33.3).scale, 1.5, 'a 30 frame cap gains nothing from fewer pixels');
});

test('the thumb stick has slack in the middle, answers in proportion, and stops at its rim', () => {
  assert.deepEqual(lean(0, 0, 50), { x: 0, y: 0 }); assert.deepEqual(lean(4, 0, 50), { x: 0, y: 0 }, 'a resting thumb does nothing'); const half = lean(25, 0, 50), full = lean(50, 0, 50), past = lean(0, -400, 50);
  assert.ok(half.x > 0.4 && half.x < 0.5 && half.y === 0); assert.equal(full.x, 1); assert.ok(Math.abs(past.y - 1) < 1e-9 && past.x === 0, 'up the screen climbs'); const slant = lean(60, 60, 50); assert.ok(Math.abs(Math.hypot(slant.x, slant.y) - 1) < 1e-9 && slant.x > 0 && slant.y < 0);
  const p = new Pace(1.5, 0.9); for (let k = 0; k < 4000; k++) p.add(60 * p.scale * p.scale); assert.equal(p.scale, 0.9, 'a phone keeps a readable picture');
});

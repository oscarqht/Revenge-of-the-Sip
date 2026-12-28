import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { openShowroom } from './browser.mjs';

/** Which version to open: `serious` (the default) or `cartoon`. */
const VERSION = process.argv.includes('cartoon') ? 'cartoon' : 'serious';
/** Flies the built demo in desktop Chrome with real key presses and mouse moves, and writes outputs/flight-verification-<version>.txt. */
const lines = [], say = (t = '') => { lines.push(t); console.log(t); }; let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed++; say(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); };
const open = (o = {}) => openShowroom({ file: 'flight.html', name: 'flight', dpr: 2, query: `?version=${VERSION}`, ...o }), problems = [];

const { page, browser, problems: seen, loadMs, close } = await open(), wait = (ms) => page.waitForTimeout(ms);
const info = await page.evaluate(() => { const gl = flight.world.renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'; });
say(`Version   ${VERSION}`); say('Flight demo: desktop browser verification of the production build'); say(`Date      ${new Date().toISOString()}`); say(`Browser   Chrome ${browser.version()}, 1440 x 900 at 2x`); say(`Graphics  ${info}`); say(`Ready in  ${(loadMs / 1000).toFixed(1)} s`); say();

const now = () => page.evaluate(() => { const p = flight.world.flight.player, w = flight.world; return { screen: flight.state.screen, view: w.view, kind: p.kind, x: p.pos.x, y: p.pos.y, z: p.pos.z, heading: p.heading, pitch: p.pitch, bank: p.bank, speed: p.speed, power: p.power, charge: p.charge, boosting: p.boosting, contacts: flight.state.contacts, time: w.flight.traffic.time, start: w.flight.start.pos.distanceTo(p.pos) }; });
const turned = (a, b) => Math.atan2(Math.sin(b.heading - a.heading), Math.cos(b.heading - a.heading));
/** Hold keys for a while and report the flight before and during. */
const hold = async (keys, ms, after = 0) => { const a = await now(); for (const k of [keys].flat()) await page.keyboard.down(k); await wait(ms); const b = await now(); for (const k of [keys].flat()) await page.keyboard.up(k); if (after) await wait(after); return [a, b]; };
const reset = async () => { await page.keyboard.press('r'); await wait(900); };
const checkCourse = async (label, ms) => {
  const a = await now(); await wait(ms); const b = await now();
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, distance = Math.hypot(dx, dy, dz);
  const forward = (dx * Math.sin(a.heading) - dz * Math.cos(a.heading)) * Math.cos(a.pitch) + dy * Math.sin(a.pitch);
  const drift = Math.hypot(turned(a, b), b.pitch - a.pitch);
  check(`${label} holds its course after release`, distance > 10 && drift < 1e-6 && forward > 0.99999 * distance,
    `${distance.toFixed(0)} m travelled, ${(drift * 180 / Math.PI).toFixed(4)}° drift, ${b.contacts - a.contacts} contacts`);
};

say('Choosing a ship');
const names = await page.locator('.ship b').allTextContents(); check('Sirocco, Mistral and Zonda are offered', names.join() === 'Sirocco,Mistral,Zonda' && (await now()).screen === 'choose', names.join(', '));
await page.locator('input[name=ship]:checked').focus(); await page.keyboard.press('ArrowDown'); await wait(300); check('Arrow keys move between ships', (await page.locator('#fly').textContent()) === 'Fly Mistral');
const handling = {};
for (const [k, name] of ['Sirocco', 'Mistral', 'Zonda'].entries()) {
  await page.locator('.ship', { hasText: name }).click(); await wait(1500); const facts = await page.locator('#facts dd').allTextContents(); handling[name] = facts.join(', '); check(`${name} can be picked`, (await page.locator('#fly').textContent()) === `Fly ${name}`, `top speed, with boost, quarter turn: ${facts.join(', ')}`);
  await page.locator('#fly').click(); await wait(1300); const a = await now(); check(`${name} takes off in the chase view`, a.screen === 'fly' && a.view === 'chase' && a.kind === name.toLowerCase() && a.speed > 50, `${a.speed.toFixed(0)} m/s`);
  const framed = await page.evaluate(() => { const w = flight.world, p = w.mark({ x: 0, y: 0, z: 0 }); return { x: p.x / innerWidth, y: p.y / innerHeight, visible: w.own.group.visible }; }); check(`${name} is framed in the middle, below the line of flight`, framed.visible && Math.abs(framed.x - 0.5) < 0.08 && framed.y > 0.5 && framed.y < 0.8, `${(framed.x * 100).toFixed(0)}% across, ${(framed.y * 100).toFixed(0)}% down`);

  const pairs = k === 1 ? [['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']] : [['w', 's', 'a', 'd']];
  for (const [up, down, left, right] of pairs) {
    let [b, c] = await hold(up, 900); const climb = c.pitch; await checkCourse(`${name} climbing`, 700);
    await reset();
    [b, c] = await hold(down, 900); const dive = c.pitch; await checkCourse(`${name} diving`, 700);
    check(`${name}: ${up} climbs and ${down} dives`, climb > 0.25 && dive < -0.25, `${((climb * 180) / Math.PI).toFixed(0)}° and ${((dive * 180) / Math.PI).toFixed(0)}°`);
    [b, c] = await hold(left, 900); const port = turned(b, c), lean = c.bank; await checkCourse(`${name} turning left`, 900);
    [b, c] = await hold(right, 900); await checkCourse(`${name} turning right`, 900);
    check(`${name}: ${left} and ${right} bank and turn`, port < -0.12 && lean < -0.5 && turned(b, c) > 0.12 && c.bank > 0.5, `${((port * 180) / Math.PI).toFixed(0)}° and ${((turned(b, c) * 180) / Math.PI).toFixed(0)}°`);
  }
  await reset(); let [b, c] = await hold('e', 700); const more = c.power - b.power; [b, c] = await hold('q', 1200); check(`${name}: E adds power and Q takes it off`, more > 0.2 && c.power < b.power - 0.4, `${(more * 100).toFixed(0)}% up, ${((b.power - c.power) * 100).toFixed(0)}% down`);
  await reset(); [b, c] = await hold('Shift', 1600); check(`${name}: Shift boosts and uses the reserve`, c.speed > b.speed + 35 && c.charge < 0.85 && c.boosting, `${b.speed.toFixed(0)} to ${c.speed.toFixed(0)} m/s, ${(c.charge * 100).toFixed(0)}% left`);
  [b, c] = await hold('Space', 2300); check(`${name}: Space brakes`, c.speed < b.speed * 0.3, `${b.speed.toFixed(0)} to ${c.speed.toFixed(0)} m/s`);
  await page.keyboard.press('c'); await wait(300); const seat = await now(); await page.keyboard.press('c'); await wait(200); check(`${name}: C switches to the cockpit and back`, seat.view === 'cockpit' && (await now()).view === 'chase');
  await hold('Shift', 900); const far = await now(); await reset(); const home = await now(); check(`${name}: R goes back to the start point`, far.start > 300 && home.start < 330 && home.speed > 50, `from ${far.start.toFixed(0)} m away to ${home.start.toFixed(0)} m`);
  await page.keyboard.press('Escape'); await wait(500); const p0 = await now(); await wait(500); const p1 = await now(); check(`${name}: Esc pauses`, p0.screen === 'pause' && p0.x === p1.x && p0.time === p1.time && (await page.locator('#pause').isVisible()));
  if (k < 2) { await page.locator('#change').click(); await wait(900); check(`${name}: Change ship goes back to the choice`, (await now()).screen === 'choose' && (await page.locator('#choose').isVisible())); }
}

say(); say('Pause menu');
await page.keyboard.press('Escape'); await wait(500); check('Esc again resumes', (await now()).screen === 'fly'); await page.keyboard.press('Escape'); await wait(500); await page.locator('#resume').click(); await wait(500); check('Resume resumes', (await now()).screen === 'fly');
await wait(800); await page.keyboard.press('Escape'); await wait(400); const before = await now(); await page.locator('#restart').click(); await wait(400); const again = await now(); check('Restart goes back to the opening moment', again.screen === 'fly' && again.time < 1.5 && before.time > 5 && again.start < 200, `traffic clock ${before.time.toFixed(0)} s to ${again.time.toFixed(1)} s`);
await page.keyboard.press('Escape'); await wait(400); await page.getByRole('checkbox', { name: /Invert vertical controls/ }).click(); await page.locator('#resume').click(); await wait(1400); let [i0, i1] = await hold('w', 900, 900); const flipped = i1.pitch; await reset(); [i0, i1] = await hold('s', 900, 500); check('Inverted, W dives and S climbs', flipped < -0.15 && i1.pitch > 0.15); await page.keyboard.press('Escape'); await wait(400); await page.getByRole('checkbox', { name: /Invert vertical controls/ }).click(); check('The setting can be turned off again', !(await page.locator('#invert').isChecked())); await page.locator('#resume').click(); await wait(1500);

say(); say('Mouse');
const held = await page.evaluate(() => flight.controls.held); let x = 700, y = 450; await page.mouse.move(x, y); await reset(); const sweep = async (dx, dy) => { const a = await now(); for (let k = 0; k < 12; k++) { x += dx / 12; y += dy / 12; await page.mouse.move(x, y); await wait(16); } await wait(1300); return [a, await now()]; };
let [m0, m1] = await sweep(260, 0); const star = turned(m0, m1); const mark = await page.locator('#mark').isVisible(); [m0, m1] = await sweep(-460, 0); check('Moving the mouse sideways points the ship, with a mark on screen', held && mark && star > 0.25 && turned(m0, m1) < -0.4, `${((star * 180) / Math.PI).toFixed(0)}° right, ${((turned(m0, m1) * 180) / Math.PI).toFixed(0)}° left, cursor put away`);
[m0, m1] = await sweep(0, -190); const rise = m1.pitch; [m0, m1] = await sweep(0, 380); check('Moving it up climbs and down dives', rise > 0.2 && m1.pitch < -0.2, `${((rise * 180) / Math.PI).toFixed(0)}° and ${((m1.pitch * 180) / Math.PI).toFixed(0)}°`);

await hold(['w', 'd'], 600); await checkCourse('Keyboard steering after mouse aim', 800);
await reset(); await hold('w', 500);
[m0, m1] = await sweep(180, 0);
check('A sideways mouse movement keeps the climb set by the keys', m0.pitch > 0.15 && Math.abs(m1.pitch - m0.pitch) < 1e-6 && turned(m0, m1) > 0.15);

say(); say('Traffic'); await page.keyboard.press('Escape'); await wait(400); await page.locator('#restart').click(); await wait(500);
const sky = () => page.evaluate(() => { const w = flight.world, t = w.flight.traffic, v = w.camera.position.clone(), out = { all: [], inView: 0, clear: 0 }, h = innerHeight / (2 * Math.tan((w.camera.fov * Math.PI) / 360)); for (const c of [...t.large, ...t.craft]) { if (c.away) continue; out.all.push([c.id, c.pos.x, c.pos.y, c.pos.z, !!c.large, c.pos.distanceTo(w.flight.player.pos)]); v.copy(c.pos).applyMatrix4(w.camera.matrixWorldInverse); const d = -v.z; if (d < 1) continue; v.applyMatrix4(w.camera.projectionMatrix); if (Math.abs(v.x) < 1 && Math.abs(v.y) < 1) { out.inView++; if ((c.radius * 2 * h) / d > 10) out.clear++; } } return out; });
const s0 = await sky(); await wait(1000); const s1 = await sky(), n = Math.min(s0.all.length, s1.all.length); let moving = 0; for (let k = 0; k < 640; k++) if (Math.hypot(s1.all[k][1] - s0.all[k][1], s1.all[k][2] - s0.all[k][2], s1.all[k][3] - s0.all[k][3]) > 5) moving++;
const kinds = {}; for (const [id] of s1.all) kinds[id] = (kinds[id] || 0) + 1; check('Well over a hundred other ships are moving at once', n >= 100 && moving >= 600, `${s1.all.length} ships; 640 checked, ${moving} moving`); check('All twelve classes are flying, Caltrop and Billhook among them', Object.keys(kinds).length === 12, Object.entries(kinds).map(([k, v]) => `${v} ${k}`).join(', '));
check('The opening view is busy', s1.inView > 100 && s1.clear > 40, `${s1.inView} ships in view, ${s1.clear} of them more than 10 pixels long`); const large = s1.all.filter((s) => s[4]); check('Seven classes of large ship cruise among them', new Set(large.map((s) => s[0])).size === 7, `${large.length} large ships`);
const passes = await page.evaluate(() => new Promise((done) => { const t0 = performance.now(), near = new Map(), f = () => { const w = flight.world.flight; for (const c of w.traffic.craft) if (!c.away) { const d = c.pos.distanceTo(w.player.pos); if (d < 160) near.set(c, Math.min(near.get(c) ?? 1e9, d)); } if (performance.now() - t0 > 24000) done([...near.values()].sort((a, b) => a - b)); else requestAnimationFrame(f); }; f(); })); check('Some pass close by', passes.length >= 3, `${passes.length} ships came within 160 m in 24 s of level flight, the nearest ${passes[0]?.toFixed(0)} m`);

say(); say('Contact');
/** Fly level and flat out at a large ship's flank, from 320 m off the first solid block in the way. */
const ram = (id) => page.evaluate(async (id) => {
  const w = flight.world, f = w.flight, p = f.player, c = f.traffic.large.find((o) => o.id === id), ship = w.ships.get(id), V = p.pos.constructor, spot = ship.centre.clone();
  if (id === 'harmattan') spot.y = 20;
  if (id === 'ranseur') spot.set(0, 9, -61); // Forward wing, clear of the space between the two pairs.
  if (id === 'hollow-crown' || id === 'bardiche') spot.set(0, 0, 0);
  spot.x = ship.box.max.x + 20;
  while (!c.hull.holds(spot) && spot.x > ship.box.min.x) spot.x -= 1;
  if (!c.hull.holds(spot)) throw new Error('No flank to test on ' + id);
  // Aim at the moving flank at the expected time of impact. A thin wing can move
  // out of the flight path during the approach. Keep the test pilot level.
  const centre = new V(), orientation = c.quat.clone(), distance = 320;
  f.traffic.poseLarge(c, f.traffic.time + distance / p.how.top, centre, orientation, new V());
  const out = new V(1, 0, 0).applyQuaternion(orientation).setY(0).normalize();
  const from = spot.applyQuaternion(orientation).add(centre).addScaledVector(out, distance);
  p.place(from, Math.atan2(-out.x, out.z), 1); f.traffic.passes.forEach((q) => { q.wait = 60; for (const k of q.craft) k.away = true; });
  const start = flight.state.contacts, local = new V(), t0 = performance.now(); let inside = 0, slow = 1, shake = 0, last = p.speed;
  await new Promise((done) => { const tick = () => { local.copy(p.pos).sub(c.pos).applyQuaternion(c.quat.clone().invert()); if (c.hull.holds(local)) inside++; if (flight.state.contacts > start) { slow = Math.min(slow, p.speed / last); shake = Math.max(shake, w.shake); } else last = p.speed; if (performance.now() - t0 > 3200) done(); else requestAnimationFrame(tick); }; tick(); }); return { hits: flight.state.contacts - start, inside, slow, shake };
}, id);
await page.keyboard.press('Escape'); await wait(400); await page.locator('#change').click(); await wait(900); await page.locator('.ship', { hasText: 'Sirocco' }).click(); await page.locator('#fly').click(); await wait(1200);
for (const id of ['hollow-crown', 'harmattan', 'portcullis', 'bardiche', 'ranseur', 'levanter', 'tramontane']) { const r = await ram(id); check(`${id} cannot be flown through`, r.hits > 0 && r.inside === 0 && r.slow < 0.75 && r.shake > 0.2, `${r.hits} contacts, speed cut to ${(r.slow * 100).toFixed(0)}%, view shake ${r.shake.toFixed(2)}`); }
await page.evaluate(() => { const p = flight.world.flight.player; p.place(p.pos.clone().set(0, 0, -5600), 0, 1); }); await wait(1800); const told = await page.locator('#notice').textContent(); await wait(11000); const inner = await page.evaluate(() => { const p = flight.world.flight.player.pos; return Math.hypot(p.x, p.z); }); check('The edge of the area turns the ship back and says so', /Turning you back/.test(told) && inner < 5700, `"${told}", then ${inner.toFixed(0)} m from the middle`);

say(); say('Speed, live at 1440 x 900 with the page choosing its own resolution'); await page.keyboard.press('Escape'); await wait(400); await page.locator('#restart').click(); await wait(600);
const pace = (ms = 4000) => page.evaluate((ms) => new Promise((done) => { const d = []; let t0 = 0, last = 0; const f = (t) => { if (t0) d.push(t - last); else t0 = t; last = t; if (t - t0 > ms) { d.sort((a, b) => a - b); done({ fps: (d.length * 1000) / (t - t0), slow: d[Math.floor(d.length * 0.99)], scale: flight.quality.scale, ships: Object.values(flight.world.swarm.drawn).reduce((a, b) => a + b) }); } else requestAnimationFrame(f); }; requestAnimationFrame(f); }), ms);
const smooth = async (name) => { const r = await pace(); check(`${name} runs above 40 frames a second`, r.fps > 40, `${r.fps.toFixed(0)} frames a second, slowest 1% ${r.slow.toFixed(0)} ms, at ${r.scale.toFixed(2)}x with ${r.ships} small ships drawn`); };
await smooth('The opening view'); await page.keyboard.press('c'); await smooth('The cockpit view'); await page.keyboard.press('c');
for (const id of ['harmattan', 'portcullis', 'hollow-crown']) { await page.evaluate((id) => { const f = flight.world.flight, p = f.player, c = f.traffic.large.find((o) => o.id === id), V = p.pos.constructor, off = new V(c.radius * 0.9, c.radius * 0.35, c.radius * 0.7).applyQuaternion(c.quat); p.place(c.pos.clone().add(off), Math.atan2(-off.x, off.z), 0.25); }, id); await smooth(`Close to ${id}`); }

say(); say('Page'); await page.keyboard.press('Escape'); await wait(500);
const tidy = (where) => page.evaluate((where) => { const out = [], box = (e) => e.getBoundingClientRect(), hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom, shown = (q) => [...document.querySelectorAll(q)].filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed'); for (const e of shown(`${where} button, ${where} h1, ${where} h2, ${where} dd, ${where} dt, ${where} td, ${where} th, ${where} .ship, ${where} .gauges, ${where} .keys`)) { const b = box(e); if (!b.width) continue; if (b.left < 0 || b.right > innerWidth + 1 || b.top < 0 || b.bottom > innerHeight + 1) out.push(`${e.textContent.trim().slice(0, 18)} runs off the screen`); if (e.scrollWidth > e.clientWidth + 1 && !['DD', 'DT', 'TH', 'TD'].includes(e.tagName)) out.push(`${e.textContent.trim().slice(0, 18)} is clipped`); } const g = shown('.gauges')[0], k = shown('.keys')[0]; if (g && k && box(k).width && hit(box(g), box(k))) out.push('gauges under the controls'); return out; }, where);
const sizes = [[1920, 1080], [2560, 1440], [1440, 900], [1280, 720], [1024, 700]]; for (const [w, h] of sizes) { await page.setViewportSize({ width: w, height: h }); await wait(350); const bad = [...(await tidy('#pause')), ...(await tidy('#display'))]; check(`Pause menu and flight display hold at ${w} x ${h}`, !bad.length, bad.slice(0, 4).join(', ')); }
await page.locator('#change').click(); await wait(900); for (const [w, h] of sizes) { await page.setViewportSize({ width: w, height: h }); await wait(350); const bad = await tidy('#choose'); check(`Ship choice holds at ${w} x ${h}`, !bad.length, bad.slice(0, 4).join(', ')); }
check('No graphics errors', (await page.evaluate(() => flight.world.renderer.getContext().getError())) === 0); problems.push(...seen); await close();

say(); say('Other settings');
{ const q = await open({ context: { reducedMotion: 'reduce' } }), p = q.page; await p.locator('#fly').click(); await p.waitForTimeout(500); const fov = await p.evaluate('flight.world.camera.fov'); await p.keyboard.down('Shift'); await p.waitForTimeout(1500); const r = await p.evaluate(() => { flight.world.jolt(300); const w = flight.world; return { calm: w.calm, fov: w.camera.fov, shake: w.shake, trail: w.dust.material.uniforms.uTrail.value.length(), speed: w.flight.player.speed, boosting: w.flight.player.boosting }; }); await p.keyboard.up('Shift'); check('Reduced motion: no shake, no widening view and no streaks, and boost still works', r.calm && r.shake === 0 && r.fov === fov && r.trail === 0 && r.boosting && r.speed > 180, `view stays at ${r.fov}°, ${r.speed.toFixed(0)} m/s`); problems.push(...q.problems); await q.close(); }
{ const q = await open(), p = q.page; await p.evaluate(() => { document.getElementById('view').requestPointerLock = () => Promise.reject(new Error('not allowed here')); }); await p.locator('#fly').click(); await p.waitForTimeout(900); await p.mouse.move(720, 450); await p.waitForTimeout(100); const a = await p.evaluate('flight.world.flight.player.heading'); await p.mouse.move(1080, 450, { steps: 6 }); await p.waitForTimeout(900); const b = await p.evaluate(() => ({ heading: flight.world.flight.player.heading, bank: flight.world.flight.player.bank, held: flight.controls.held })); check('Where the browser will not put the cursor away, the loose cursor still steers', !b.held && b.bank > 0.4 && Math.sin(b.heading - a) > 0.1); problems.push(...q.problems); await q.close(); }
{ const q = await open({ url: pathToFileURL(resolve('dist/flight.html')).href, file: '' }); await q.page.waitForTimeout(800); check('The built page also opens straight from disk', q.problems.length === 0 && (await q.page.evaluate('flight.ready')), q.problems.slice(0, 2).join(' | ')); await q.close(); }
check('No console errors, warnings or failed requests', problems.length === 0, problems.slice(0, 4).join(' | '));
say(); say(failed ? `${failed} checks failed` : `All ${lines.filter((l) => l.startsWith('PASS')).length} checks passed`);
mkdirSync('outputs', { recursive: true }); writeFileSync(`outputs/flight-verification-${VERSION}.txt`, `${lines.join('\n')}\n`); process.exit(failed ? 1 : 0);

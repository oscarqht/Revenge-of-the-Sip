import { mkdirSync, writeFileSync } from 'node:fs';
import { openShowroom } from './browser.mjs';

/** Which version to open: `serious` (the default) or `cartoon`. */
const VERSION = process.argv.includes('cartoon') ? 'cartoon' : 'serious';
/** Flies the built demo with fingers in desktop Chrome set up as a phone and a tablet, several fingers at once, and writes outputs/touch-verification-<version>.txt. */
const lines = [], say = (t = '') => { lines.push(t); console.log(t); }; let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed++; say(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); };
const deg = (a) => `${((a * 180) / Math.PI).toFixed(0)}°`, phone = { isMobile: true, hasTouch: true };
const { page, browser, problems, loadMs, close } = await openShowroom({ file: 'flight.html', name: 'flight', width: 844, height: 390, dpr: 3, query: `?version=${VERSION}`, context: phone }), cdp = await page.context().newCDPSession(page), wait = (ms) => page.waitForTimeout(ms);
say('Flight demo: touchscreen verification of the production build'); say(`Date      ${new Date().toISOString()}`); say(`Browser   desktop Chrome ${browser.version()} emulating a touch device; not a real phone`); say(`Ready in  ${(loadMs / 1000).toFixed(1)} s`); say();

/* Fingers, each with its own number, so two can be down at once. */
const fingers = new Map(), send = (type, list = fingers) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...list].map(([id, p]) => ({ id, x: p.x, y: p.y })) });
const put = async (id, p) => { fingers.set(id, p); await send('touchStart'); }, slide = async (id, to, steps = 5) => { const a = fingers.get(id); for (let k = 1; k <= steps; k++) { fingers.set(id, { x: a.x + ((to.x - a.x) * k) / steps, y: a.y + ((to.y - a.y) * k) / steps }); await send('touchMove'); await wait(12); } }, take = async (id) => { const p = fingers.get(id); fingers.delete(id); await send('touchEnd', [[id, p]]); }; // only the finger named is lifted
const middle = async (sel) => { const b = await page.locator(sel).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width }; }, key = (k) => `#touch [data-key="${k}"]`, tap = async (sel) => { await put(9, await middle(sel)); await wait(60); await take(9); };
const now = () => page.evaluate(() => { const w = flight.world, p = w.flight.player; return { screen: flight.state.screen, view: w.view, kind: p.kind, heading: p.heading, pitch: p.pitch, bank: p.bank, speed: p.speed, power: p.power, charge: p.charge, boosting: p.boosting, braking: p.braking, x: flight.controls.touch.x, y: flight.controls.touch.y, touch: flight.controls.touch.on, start: w.flight.start.pos.distanceTo(p.pos), time: w.flight.traffic.time }; });
const turned = (a, b) => Math.atan2(Math.sin(b.heading - a.heading), Math.cos(b.heading - a.heading));
/** Lean on the stick with finger 1 for a while; dx to starboard and dy up, as shares of its reach. */
const lean = async (dx, dy, ms, keep = false) => { const s = await middle('#stick > div'), a = await now(); await put(1, s); await slide(1, { x: s.x + dx * s.w * 0.4, y: s.y - dy * s.w * 0.4 }); await wait(ms); const b = await now(); if (!keep) await take(1); return [a, b]; };
const back = async () => { await tap(key('Escape')); await wait(200); await page.locator('#again').tap(); await wait(900); };

const checkCourse = async (label, ms) => {
  const a = await now(); await wait(ms); const b = await now();
  check(`Releasing the stick after ${label} centres it and keeps the flight direction`, b.x === 0 && b.y === 0 && b.time > a.time && Math.abs(b.pitch - a.pitch) < 1e-6 && Math.abs(turned(a, b)) < 1e-6, `heading ${deg(b.heading)}, pitch ${deg(b.pitch)}`);
};

say('Choosing and flying with thumbs'); let s = await now(); check('A touch device gets thumb controls and no key hints', s.touch && s.screen === 'choose' && (await page.locator('.by-key:visible').count()) === 0);
for (const name of ['Mistral', 'Zonda', 'Sirocco']) { await page.locator('.ship', { hasText: name }).tap(); await wait(350); check(`${name} can be picked by tapping`, (await page.locator('#fly').textContent()) === `Fly ${name}`); }
await page.locator('#fly').tap(); await wait(1300); s = await now(); check('Fly takes off, with the stick and buttons on screen', s.screen === 'fly' && (await page.locator('#stick > div').isVisible()) && (await page.locator('#touch button:visible').count()) === 7);
let [a, b] = await lean(0, 1, 900); check('Stick up climbs', b.pitch > 0.3, deg(b.pitch)); await checkCourse('a climb', 1500);
await back();
[a, b] = await lean(0, -1, 900); check('Stick down dives', b.pitch < -0.3, deg(b.pitch)); await checkCourse('a dive', 1200);
[a, b] = await lean(-1, 0, 1000); check('Stick left banks and turns to port', turned(a, b) < -0.2 && b.bank < -0.6, deg(turned(a, b))); await checkCourse('a left turn', 900);
[a, b] = await lean(1, 0, 1000); const full = b.bank; check('Stick right banks and turns to starboard', turned(a, b) > 0.2 && full > 0.6, deg(turned(a, b))); await checkCourse('a right turn', 900);
[a, b] = await lean(0.5, 0, 1000); check('Half a lean makes a gentler bank', b.bank > 0.2 && b.bank < full * 0.7, `${deg(b.bank)} against ${deg(full)}`); await back();

[a, b] = await lean(-1, 0.4, 500, true); await put(2, await middle(key('ShiftLeft'))); await wait(1200); s = await now(); check('Two thumbs at once: steering and Boost together', s.boosting && s.bank < -0.6 && s.x < -0.8 && s.speed > b.speed + 30, `${b.speed.toFixed(0)} to ${s.speed.toFixed(0)} m/s while banked ${deg(s.bank)}`);
await slide(2, await middle(key('Space')), 8); await wait(700); let t = await now(); check('A thumb can slide from Boost to Brake while the other still steers', t.braking && !t.boosting && t.speed < s.speed - 30 && t.x < -0.8, `${s.speed.toFixed(0)} to ${t.speed.toFixed(0)} m/s`); await take(2); await wait(150); t = await now(); check('Lifting one thumb leaves the other steering', !t.braking && t.x < -0.8);
await put(2, await middle(key('KeyC'))); await take(2); await wait(150); t = await now(); check('View switches to the cockpit while the other thumb steers', t.view === 'cockpit' && t.x < -0.8); await put(2, await middle(key('KeyC'))); await take(2); await wait(150); check('and back again', (await now()).view === 'chase');
await put(2, await middle(key('Escape'))); await wait(80); await take(2); await wait(200); t = await now(); check('Pause works with a thumb still on the stick, and lets go of it', t.screen === 'pause' && t.x === 0); await take(1); await wait(200); check('Lifting the last thumb does not press anything in the menu', (await now()).screen === 'pause');
await page.locator('#resume').tap(); await wait(300); a = await now(); await put(2, await middle(key('KeyE'))); await wait(600); await take(2); b = await now(); await put(2, await middle(key('KeyQ'))); await wait(1100); await take(2); t = await now(); check('Power buttons add and take off power', b.power > a.power + 0.2 && t.power < b.power - 0.4, `${(a.power * 100).toFixed(0)}% to ${(b.power * 100).toFixed(0)}% to ${(t.power * 100).toFixed(0)}%`);
await wait(2500); a = await now(); await back(); b = await now(); check('Back to the start point works from the menu', b.screen === 'fly' && b.start < a.start && b.start < 400, `${a.start.toFixed(0)} m to ${b.start.toFixed(0)} m`);
await tap(key('Escape')); await wait(200); await page.getByRole('checkbox', { name: /Invert vertical controls/ }).tap(); await page.locator('#resume').tap(); await wait(300); [a, b] = await lean(0, 1, 800); check('Inverted, stick up dives', b.pitch < -0.25, deg(b.pitch)); await tap(key('Escape')); await wait(200); await page.getByRole('checkbox', { name: /Invert vertical controls/ }).tap(); await page.locator('#restart').tap(); await wait(300); s = await now(); check('Restart works by tapping', s.screen === 'fly' && s.time < 1.5);

say(); say('The page stays put'); const still = () => page.evaluate(() => ({ zoom: visualViewport.scale, x: scrollX, y: scrollY, text: String(getSelection()) }));
for (let k = 0; k < 2; k++) { await put(3, { x: 420, y: 120 }); await take(3); await wait(50); } await put(3, { x: 380, y: 150 }); await put(4, { x: 460, y: 150 }); await slide(3, { x: 250, y: 150 }); await slide(4, { x: 600, y: 150 }); await take(3); await take(4); await put(3, { x: 420, y: 60 }); await slide(3, { x: 420, y: 330 }); await take(3); await wait(200); let z = await still(); check('Double taps, pinches and swipes neither zoom nor scroll it', z.zoom === 1 && z.x === 0 && z.y === 0 && !z.text && (await now()).screen === 'fly');
await page.mouse.move(420, 150); await page.mouse.down(); await page.mouse.up(); await wait(150); const byMouse = await now(); await put(3, { x: 420, y: 150 }); await take(3); await wait(150); check('A mouse puts the thumb controls away, and the next touch brings them back', !byMouse.touch && (await now()).touch);

say(); say('Shapes and sizes'); await page.evaluate(() => flight.controls.touch.show(true));
if ((await now()).screen === 'pause') await page.locator('#resume').tap(); await wait(200);
const faults = (where) => page.evaluate((where) => {
  const out = [], edge = window.insets || { top: 0, right: 0, bottom: 0, left: 0 }, name = (e) => e.dataset?.key || e.id || e.textContent.trim().slice(0, 14) || e.className, seen = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && getComputedStyle(e).visibility !== 'hidden'; }, items = [...document.querySelectorAll(where)].filter(seen).map((e) => ({ e, b: e.getBoundingClientRect() }));
  for (const { e, b } of items) { if (b.left < edge.left - 1 || b.top < edge.top - 1 || b.right > innerWidth - edge.right + 1 || b.bottom > innerHeight - edge.bottom + 1) out.push(`${name(e)} runs off the safe screen`); if (e.matches('button, label') && Math.min(b.width, b.height) < 43.5) out.push(`${name(e)} is only ${b.width.toFixed(0)} x ${b.height.toFixed(0)}`); if (e.matches('h1 span, .gauges, .go') && e.scrollWidth > e.clientWidth + 1) out.push(`${name(e)} is clipped`); }
  items.forEach((x, i) => items.slice(i + 1).forEach((y) => { if (x.e.contains(y.e) || y.e.contains(x.e)) return; if (x.b.left < y.b.right - 1 && y.b.left < x.b.right - 1 && x.b.top < y.b.bottom - 1 && y.b.top < x.b.bottom - 1) out.push(`${name(x.e)} over ${name(y.e)}`); })); return out;
}, where);
/** Where the hull really falls on screen, from its own points, in shares of the width and height. */
const hull = () => page.evaluate(() => { const w = flight.world, s = w.view === 'berth' ? w.fleet.get(w.look.pick) : w.own, v = w.camera.position.clone(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const m of s.group.children) if (/-(hull|mech)$/.test(m.name)) { const p = m.geometry.attributes.position; for (let k = 0; k < p.count; k += 7) { v.fromBufferAttribute(p, k).applyMatrix4(s.group.matrixWorld).project(w.camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } } return { x0: x0 / 2 + 0.5, x1: x1 / 2 + 0.5, y0: 0.5 - y1 / 2, y1: 0.5 - y0 / 2 }; });
const notch = { side: { top: 0, right: 59, bottom: 21, left: 59 }, up: { top: 59, right: 0, bottom: 34, left: 0 } };
for (const [label, w, h, insets] of [['Phone on its side', 844, 390], ['Phone upright', 390, 844], ['Notched phone on its side', 852, 393, notch.side], ['Notched phone upright', 393, 852, notch.up], ['Small phone on its side, browser bars showing', 667, 320], ['Small phone upright, browser bars showing', 360, 600], ['Tablet upright', 820, 1180], ['Tablet on its side', 1180, 820]]) {
  await page.setViewportSize({ width: w, height: h }); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: insets || {} }); await page.evaluate((i) => { window.insets = i; }, insets || null); await wait(500); const bad = [];
  bad.push(...(await faults('.gauges, .stick > div, .pad button, .corner button'))); await tap(key('Escape')); await wait(250); if ((await now()).screen !== 'pause') bad.push('no pause'); bad.push(...(await faults('.card, .acts button, .switch, .card table'))); await page.locator('#change').tap(); await wait(900); bad.push(...(await faults('h1 span, .ship, #facts, #fly'))); const spans = [];
  for (const name of ['Mistral', 'Sirocco', 'Zonda']) { await page.locator('.ship', { hasText: name }).tap(); await wait(1700); const c = await hull(), open = await page.evaluate(() => flight.world.open); if (c.x0 < open.left || c.x1 > 1.01 || c.y0 < open.top - 0.02 || c.y1 > 1 - open.bottom + 0.02) bad.push(`${name} runs under the choices`); await page.locator('#fly').tap(); await wait(1400); const f = await hull(); spans.push(`${name} ${((f.x1 - f.x0) * 100).toFixed(0)}%`); if (f.x0 < 0.02 || f.x1 > 0.98 || f.y1 > 0.97) bad.push(`${name} does not fit in flight`); if (w === 844) {
      const launched = await now();
      await tap(key('KeyC')); await wait(250); const seat = await now();
      await tap(key('KeyC')); await wait(250); const back = await now();
      check(`${name} launches, flies, and switches to cockpit and back by touch`, launched.screen === 'fly' && launched.kind === name.toLowerCase() && launched.speed > 50 && launched.view === 'chase' && seat.view === 'cockpit' && back.view === 'chase');
    }
    if (name !== 'Zonda') { await tap(key('Escape')); await wait(200); await page.locator('#change').tap(); await wait(900); } }
  check(`${label}, ${w} x ${h}`, !bad.length, bad.length ? bad.slice(0, 5).join(', ') : `ship across the screen: ${spans.join(', ')}`);
}
await page.setViewportSize({ width: 844, height: 390 }); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: {} }); await wait(400); [a, b] = await lean(1, 0, 400, true); await page.setViewportSize({ width: 390, height: 844 }); await page.evaluate(() => dispatchEvent(new Event('orientationchange'))); await wait(400); s = await now(); check('Turning the phone in flight lets go of the stick and keeps flying', b.x > 0.8 && s.x === 0 && s.screen === 'fly'); await take(1);

say(); say('Load'); await page.setViewportSize({ width: 844, height: 390 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await wait(500);
const pace = await page.evaluate(() => new Promise((done) => { let n = 0, t0 = 0; const f = (t) => { t0 ||= t; if (t - t0 > 4000) done({ fps: (n * 1000) / (t - t0), scale: flight.quality.scale, lite: flight.world.lite }); else { n++; requestAnimationFrame(f); } }; requestAnimationFrame(f); })); check('With the processor slowed four times it stays above 40 frames a second', pace.fps > 40 && pace.lite, `${pace.fps.toFixed(0)} frames a second at ${pace.scale.toFixed(2)}x, on this computer's graphics chip`); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
check('No graphics errors', (await page.evaluate(() => flight.world.renderer.getContext().getError())) === 0); await close();
{ const q = await openShowroom({ file: 'flight.html', name: 'flight', query: `?version=${VERSION}` }); await q.page.locator('#fly').click(); await q.page.waitForTimeout(1200); check('A desktop computer still gets keys and mouse, at full quality', (await q.page.locator('#touch').isHidden()) && (await q.page.locator('.keys').isVisible()) && (await q.page.evaluate(() => !flight.world.lite && flight.controls.held))); problems.push(...q.problems); await q.close(); }
check('No console errors, warnings or failed requests', !problems.length, problems.slice(0, 4).join(' | ')); say(); say(failed ? `${failed} checks failed` : `All ${lines.filter((l) => l.startsWith('PASS')).length} checks passed`);
mkdirSync('outputs', { recursive: true }); writeFileSync(`outputs/touch-verification-${VERSION}.txt`, `${lines.join('\n')}\n`); process.exit(failed ? 1 : 0);

import { spawn } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { openShowroom } from './browser.mjs';

/**
 * Review media for the flight page: `stills`, `phone` (stills at phone size, with a thumb on the stick), `video`, or all three. The page runs on a hand-stepped clock so every frame is finished
 * before it is saved. Menus are worked with real clicks and keys; in the recording a scripted pilot holds the stick.
 * Add `cartoon` for that version; the default is `serious`.
 */
const VERSION = process.argv.includes('cartoon') ? 'cartoon' : 'serious', want = process.argv.slice(2).filter((a) => a !== VERSION), all = !want.length, OUT = 'outputs'; mkdirSync(OUT, { recursive: true });
/** Steers at points given in the world or in a large ship's own frame, at a set power, and moves to the next when near. */
const pilot = () => {
  window.route = (points) => {
    const w = flight.world, V = w.camera.position.constructor; let k = 0; const at = new V(), read = flight.controls.read;
    flight.controls.read = (p) => {
      const t = points[Math.min(k, points.length - 1)], host = t.ship && w.flight.traffic.large.find((c) => c.id === t.ship); at.set(...t.at); if (host) at.applyQuaternion(host.quat).add(host.pos); at.sub(p.pos); const d = at.length(); if (d < (t.near || 150) && k < points.length - 1) k++;
      const s = p.toward(Math.atan2(at.x, -at.z), Math.asin(at.y / d)); return { x: s.x, y: s.y, power: Math.sign(Math.round(((t.power ?? 0.6) - p.power) * 20)), boost: !!t.boost, brake: !!t.brake };
    }; window.leg = () => k; window.letGo = () => { flight.controls.read = read; };
  };
};

if (all || want.includes('stills')) {
  const { page, close } = await openShowroom({ file: 'flight.html', name: 'flight', width: 1920, height: 1080, query: '?version=' + VERSION + '&manual&scale=1.5' }); const run = (s) => page.evaluate((n) => { for (let i = 0; i < n; i++) flight.step(1 / 30); }, Math.round(s * 30)), shot = async (name) => { await page.waitForTimeout(200); await page.evaluate(() => flight.step(1 / 60)); await page.screenshot({ path: `${OUT}/${name}.png` }); console.log(`${name}.png`); };
  await page.evaluate(pilot); await run(2); await shot('flight-choose-ship'); for (const name of ['Mistral', 'Zonda']) { await page.locator('.ship', { hasText: name }).click(); await run(2.5); await shot(`flight-choose-${name.toLowerCase()}`); }
  await page.locator('.ship', { hasText: 'Sirocco' }).click(); await run(1); await page.locator('#fly').click(); await run(1.2); await shot('flight-opening');
  await page.evaluate(() => route([{ at: [700, -60, 900], power: 0.7 }])); await run(4.5); await shot('flight-chase-traffic'); await page.keyboard.press('c'); await run(1.5); await shot('flight-cockpit'); await page.keyboard.press('c');
  // Up beside the carrier, then through its hangar.
  await page.evaluate(() => { const f = flight.world.flight, c = f.traffic.large.find((o) => o.id === 'harmattan'), p = f.player, V = p.pos.constructor, at = new V(60, 60, 1150).applyQuaternion(c.quat).add(c.pos), d = new V(0, 0, -1).applyQuaternion(c.quat); p.place(at, Math.atan2(d.x, -d.z), 0.7); route([{ ship: 'harmattan', at: [0, 17, 660], near: 90 }, { ship: 'harmattan', at: [0, 17, -640], near: 90 }, { ship: 'harmattan', at: [300, 260, -1800] }]); }); await run(2.2); await shot('flight-carrier'); await run(3.4); await shot('flight-hangar-tunnel');
  // Approach the open hangars from above the banked ring.
  await page.evaluate(() => {
    const f = flight.world.flight, c = f.traffic.large.find((o) => o.id === 'hollow-crown'), p = f.player, V = p.pos.constructor;
    const start = new V(465, 710, -1930), target = [-260, -600, 130];
    const d = new V(...target).sub(start).applyQuaternion(c.quat);
    p.place(start.applyQuaternion(c.quat).add(c.pos), Math.atan2(d.x, -d.z), 0.6);
    flight.world.place('chase');
    route([{ ship: 'hollow-crown', at: target }]);
  });
  await run(1.6); await shot('flight-flagship');
  await page.keyboard.press('Escape'); await page.waitForTimeout(300); await shot('flight-pause'); await close();
}

if (all || want.includes('phone')) {
  const { page, close } = await openShowroom({ file: 'flight.html', name: 'flight', width: 844, height: 390, dpr: 2, query: '?version=' + VERSION + '&manual&scale=2', context: { isMobile: true, hasTouch: true } }), cdp = await page.context().newCDPSession(page), run = (s) => page.evaluate((n) => { for (let i = 0; i < n; i++) flight.step(1 / 30); }, Math.round(s * 30)), shot = async (name) => { await page.waitForTimeout(250); await page.evaluate(() => flight.step(1 / 60)); await page.screenshot({ path: `${OUT}/${name}.png` }); console.log(`${name}.png`); };
  const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }), middle = async (sel) => { const b = await page.locator(sel).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  for (const [w, h, way] of [[844, 390, 'side'], [390, 844, 'upright']]) {
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(300); await run(1.5); await shot(`flight-phone-${way}-choose`); await page.locator('#fly').tap(); await run(3.4);
    const [sx, sy] = await middle('#stick > div'), [bx, by] = await middle('#touch [data-key=ShiftLeft]'); await touch('touchStart', [{ id: 1, x: sx, y: sy }]); await touch('touchMove', [{ id: 1, x: sx + 26, y: sy - 12 }]); await touch('touchStart', [{ id: 1, x: sx + 26, y: sy - 12 }, { id: 2, x: bx, y: by }]); await run(1.3); await shot(`flight-phone-${way}`); await touch('touchEnd', []);
    const [px, py] = await middle('#touch [data-key=Escape]'); await page.touchscreen.tap(px, py); await run(0.1); await shot(`flight-phone-${way}-pause`); await page.locator('#change').tap(); await run(1);
  } await close();
}

if (all || want.includes('video')) {
  const FPS = 30, { page, close } = await openShowroom({ file: 'flight.html', name: 'flight', width: 1600, height: 900, query: '?version=' + VERSION + '&manual&scale=1.5' }), file = `${OUT}/flight-demo.mp4`; await page.evaluate(pilot);
  const enc = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  await page.evaluate(() => { const c = document.createElement('div'); c.id = 'pointer'; c.innerHTML = '<svg width="26" height="30" viewBox="0 0 26 30"><path d="M3 2v21l5.6-5 3.6 8.6 4.2-1.8-3.6-8.4H21z" fill="#fff" stroke="#05070a" stroke-width="1.6"/></svg>'; c.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:9'; document.body.append(c); addEventListener('mousemove', (e) => { c.style.transform = `translate(${e.clientX - 3}px,${e.clientY - 2}px)`; }, true); new MutationObserver(() => { c.hidden = document.body.dataset.screen === 'fly'; }).observe(document.body, { attributes: true }); });
  let x = 900, y = 640, frames = 0; const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  const frame = async () => { await page.evaluate((dt) => flight.step(dt), 1 / FPS); const jpg = await page.screenshot({ type: 'jpeg', quality: 93 }); if (!enc.stdin.write(jpg)) await new Promise((r) => enc.stdin.once('drain', r)); if (++frames % 150 === 0) console.log(`${frames / FPS} s, leg ${await page.evaluate('window.leg?.()')}, ${await page.evaluate('flight.state.contacts')} contacts`); };
  const film = async (s) => { for (let k = 0; k < s * FPS; k++) await frame(); }, legs = async (n, most) => { for (let k = 0; k < most * FPS && (await page.evaluate('leg()')) < n; k++) await frame(); };
  const click = async (locator, s = 0.6) => { const b = await locator.boundingBox(), [ax, ay] = [x, y], tx = b.x + b.width * 0.5, ty = b.y + b.height * 0.55, n = Math.round(s * FPS); for (let k = 1; k <= n; k++) { const e = ease(k / n); x = ax + (tx - ax) * e; y = ay + (ty - ay) * e; await page.mouse.move(x, y); await frame(); } await page.mouse.down(); await frame(); await page.mouse.up(); await frame(); };
  await page.mouse.move(x, y); await film(1.6); await click(page.locator('.ship', { hasText: 'Mistral' })); await film(1.5); await click(page.locator('.ship', { hasText: 'Zonda' })); await film(1.5); await click(page.locator('.ship', { hasText: 'Sirocco' })); await film(1.3);
  await page.evaluate(() => route([{ at: [230, 30, -250], power: 0.7 }, { at: [260, -60, 560], power: 0.75 }, { ship: 'harmattan', at: [40, 120, 1500], near: 420, power: 1, boost: true }, { ship: 'harmattan', at: [0, 17, 760], near: 150, power: 0.75 }, { ship: 'harmattan', at: [0, 17, -640], near: 110, power: 0.7 }, { ship: 'harmattan', at: [500, 420, -2200], near: 500, power: 1, boost: true }, { at: [0, 300, 3000], power: 0.8 }]));
  await click(page.locator('#fly')); await legs(1, 9); await film(1); await page.keyboard.press('c'); await film(4.5); await page.keyboard.press('c'); await legs(5, 34); await film(5); await page.keyboard.press('Escape'); await page.waitForTimeout(200); await film(0.4); await click(page.locator('#resume'), 1); await film(2.5);
  enc.stdin.end(); await new Promise((r) => enc.on('close', r)); await close(); console.log(`flight-demo.mp4, ${(frames / FPS).toFixed(0)} s, ${(statSync(file).size / 1e6).toFixed(1)} MB`);
}

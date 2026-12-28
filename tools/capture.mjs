import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, statSync } from 'node:fs';
import { openShowroom } from './browser.mjs';

/**
 * Review media from the production build: `stills`, `video` or both. The page runs on a hand-stepped
 * clock so every frame is finished before it is saved; the mouse and wheel events are real ones.
 */
const want = process.argv.slice(2), all = !want.length, OUT = 'outputs';
mkdirSync(OUT, { recursive: true });

if (all || want.includes('stills')) {
  const { page, close } = await openShowroom({ width: 1920, height: 1080, query: '?manual&scale=2' });
  const run = (n) => page.evaluate((k) => { for (let i = 0; i < k; i++) showroom.step(1 / 30); }, n), shot = async (name) => { await run(1); await page.waitForTimeout(250); await run(1); await page.screenshot({ path: `${OUT}/${name}.png` }); console.log(`${name}.png`); };
  const spin = page.getByRole('button', { name: 'Auto-rotate' }), view = (name) => page.getByRole('button', { name, exact: true }).click(), asset = (name) => page.getByRole('navigation', { name: 'Assets' }).getByRole('button', { name }).click();
  await spin.click(); const FLEET = await page.evaluate(() => [...showroom.stage.ships.values()].map((s) => ({ id: s.id, name: s.spec.name, role: s.spec.type, fleet: s.spec.fleet, long: s.size.z })));
  for (const { id } of FLEET) { await page.evaluate((k) => showroom.select(k), id); await run(70); await shot(`ship-${id}`); }
  await asset('Tessera'); await run(70); await shot('planet-terminator'); for (const [v, name] of [['Day side', 'planet-day'], ['Night side', 'planet-night'], ['Low orbit, day', 'planet-low-orbit-day'], ['Low orbit, night', 'planet-low-orbit-night']]) { await view(v); await run(90); await shot(name); }
  await asset('Full fleet'); await run(90); await shot('fleet-formation'); await view('Line-up'); await run(80); await shot('fleet-line-up');
  // Contact sheets: the whole roster on one, and three close-ups a ship on one for each side.
  await page.evaluate(() => { document.querySelector('#tools button:last-child').click(); document.getElementById('reveal').hidden = true; }); const cells = `${OUT}/frames`, clear = () => rmSync(cells, { recursive: true, force: true });
  const sheet = async (name, size, grid, list, each) => {
    clear(); mkdirSync(cells); await page.setViewportSize(size); let n = 0; for (const it of list) { await each(it); await page.waitForTimeout(120); await run(1); await page.screenshot({ path: `${cells}/${String(n++).padStart(2, '0')}.png` }); }
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', `${cells}/%02d.png`, '-vf', `scale=960:-1:flags=lanczos,tile=${grid}:padding=6:margin=6:color=0x05070a`, '-frames:v', '1', '-q:v', '2', `${OUT}/${name}.jpg`]); clear(); if (r.status) throw new Error(String(r.stderr)); console.log(`${name}.jpg`);
  };
  const go = (id, v) => page.evaluate(([s, k]) => { const run = (n) => { for (let i = 0; i < n; i++) showroom.step(1 / 30); }, st = showroom.stage; showroom.select(s); run(40); if (k >= 0) { st.showShip(s, st.focus.spec.views[k], 0.01); run(12); } }, [id, v]);
  await page.evaluate(() => { const e = document.createElement('div'); e.id = 'caption'; e.style.cssText = 'position:fixed;left:28px;bottom:22px;font-size:19px;line-height:1.3;text-shadow:0 0 10px #05070a'; document.body.append(e); });
  const caption = (html) => page.evaluate((h) => { document.getElementById('caption').innerHTML = h; }, html);
  await sheet('fleet-roster', { width: 960, height: 600 }, '3x4', FLEET, async (s) => { await caption(`<b style="font-size:27px;font-weight:640;color:var(--${s.fleet})">${s.name}</b><br>${s.role}, ${s.long < 100 ? Number(s.long.toFixed(1)) : Math.round(s.long).toLocaleString('en')} m`); await go(s.id, -1); }); await caption('');
  for (const [side, name] of [['allied', 'close-ups-allied'], ['hostile', 'close-ups-enemy']]) await sheet(name, { width: 1280, height: 720 }, '3x6', FLEET.filter((s) => s.fleet === side).flatMap((s) => [0, 1, 2].map((k) => [s.id, k])), ([id, k]) => go(id, k));
  await close();
}

if (all || want.includes('video')) {
  const FPS = 30, { page, close } = await openShowroom({ width: 1920, height: 1080, query: '?manual&scale=1.5' }), file = `${OUT}/showroom-walkthrough.mp4`;
  const enc = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '26', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  await page.evaluate(() => { const c = document.createElement('div'); c.innerHTML = '<svg width="26" height="30" viewBox="0 0 26 30"><path d="M3 2v21l5.6-5 3.6 8.6 4.2-1.8-3.6-8.4H21z" fill="#fff" stroke="#05070a" stroke-width="1.6"/></svg>'; c.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:9'; document.body.append(c); addEventListener('pointermove', (e) => { c.style.transform = `translate(${e.clientX - 3}px,${e.clientY - 2}px)`; }, true); });
  let x = 900, y = 640, frames = 0; const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  const frame = async () => { await page.evaluate((dt) => showroom.step(dt), 1 / FPS); const jpg = await page.screenshot({ type: 'jpeg', quality: 95 }); if (!enc.stdin.write(jpg)) await new Promise((r) => enc.stdin.once('drain', r)); if (++frames % 150 === 0) console.log(`${frames / FPS} s`); };
  const hold = async (s) => { for (let k = 0; k < s * FPS; k++) await frame(); };
  const glide = async (tx, ty, s) => { const [ax, ay] = [x, y], n = Math.max(2, Math.round(s * FPS)); for (let k = 1; k <= n; k++) { const e = ease(k / n); x = ax + (tx - ax) * e; y = ay + (ty - ay) * e; await page.mouse.move(x, y); await frame(); } };
  const click = async (locator, s = 0.55) => { const b = await locator.boundingBox(); await glide(b.x + b.width * 0.55, b.y + b.height * 0.55, s); await page.mouse.down(); await frame(); await page.mouse.up(); await frame(); };
  const drag = async (dx, dy, s) => { await page.mouse.down(); await glide(x + dx, y + dy, s); await page.mouse.up(); }, scroll = async (dy, s) => { for (let k = 0; k < s * FPS; k++) { await page.mouse.wheel(0, dy); await frame(); } };
  const asset = (name) => click(page.getByRole('navigation', { name: 'Assets' }).getByRole('button', { name })), button = (name) => click(page.getByRole('button', { name, exact: true }));
  await page.mouse.move(x, y); await hold(2.2); await glide(1080, 560, 0.5); await drag(-420, -70, 1.8); await hold(0.3); await scroll(-26, 1.2); await hold(0.6);
  await asset('Zonda'); await hold(2); await button('Torpedoes'); await hold(2.2); await asset('Tramontane'); await hold(2); await button('Flak tower'); await hold(2.2); await asset('Harmattan'); await hold(2); await button('Flight deck'); await hold(2.4); await button('Hangar tunnel'); await hold(2.4);
  await asset('Caltrop'); await hold(1.8); await button('Sensor hood'); await hold(2); await asset('Ranseur'); await hold(1.8); await button('Missile cells'); await hold(2.2); await asset('Portcullis'); await hold(2); await button('Drone docks'); await hold(2.4); await asset('Hollow Crown'); await hold(1.6); await button('Show scale'); await hold(2.2);
  await asset('Tessera'); await hold(2.6); await glide(960, 540, 0.4); await drag(260, 20, 1.8); await button('Night side'); await hold(2.8); await button('Low orbit, night'); await hold(3.4); await button('Low orbit, day'); await hold(2.4);
  await asset('Full fleet'); await hold(2.8); await glide(980, 620, 0.4); await drag(-300, 40, 1.6); await drag(330, -30, 1.6); await button('Line-up'); await hold(2.4); await glide(700, 470, 0.5); await scroll(-30, 1.4); await hold(0.8); await button('Formation'); await hold(1.4); await button('Hide panels'); await hold(3.4);
  enc.stdin.end(); await new Promise((r) => enc.on('close', r)); await close(); console.log(`showroom-walkthrough.mp4, ${(frames / FPS).toFixed(0)} s, ${(statSync(file).size / 1e6).toFixed(1)} MB`);
}

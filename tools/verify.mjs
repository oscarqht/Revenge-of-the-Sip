import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { openShowroom } from './browser.mjs';

const lines = [], say = (t = '') => { lines.push(t); console.log(t); }; let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed++; say(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); };

const { page, browser, problems, loadMs, close } = await openShowroom({ dpr: 2 });
const info = await page.evaluate(() => { const gl = showroom.stage.renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return { gpu: e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown', gl: gl.getParameter(gl.VERSION) }; });
say('Fleet showroom: desktop browser verification of the production build'); say(`Date      ${new Date().toISOString()}`); say(`Browser   Chrome ${browser.version()}, 1440 x 900 at 2x`); say(`Graphics  ${info.gpu}`); say(`Ready in  ${(loadMs / 1000).toFixed(1)} s`); say();

const SHIPS = await page.evaluate(() => [...showroom.stage.ships.keys()]); check('Twelve ships are in the gallery, six to a side', SHIPS.length === 12 && (await page.locator('#gallery ul').evaluateAll((l) => l.map((u) => u.children.length).join())) === '6,6,2'); say();
const settle = (ms = 1900) => page.waitForTimeout(ms);
const cam = () => page.evaluate(() => { const s = showroom.stage, o = s.camera.position.clone().sub(s.rig.controls.target); return { r: o.length(), az: Math.atan2(o.x, o.z), el: Math.asin(o.y / o.length()), id: showroom.state.id, mode: s.mode, fov: s.camera.fov, min: s.rig.controls.minDistance, max: s.rig.controls.maxDistance }; });
const turned = (a, b) => Math.abs(Math.atan2(Math.sin(a.az - b.az), Math.cos(a.az - b.az)));
/** Mean light and share of lit pixels in the open middle of the picture. */
const picture = async () => { const png = (await page.screenshot({ type: 'png' })).toString('base64'); return page.evaluate(async (b64) => { const im = new Image(); im.src = `data:image/png;base64,${b64}`; await im.decode(); const f = showroom.stage.free, k = im.width / innerWidth, w = innerWidth - f.left - f.right, h = innerHeight - f.bottom, c = document.createElement('canvas'); c.width = 160; c.height = Math.round((160 * h) / w); const g = c.getContext('2d'); g.drawImage(im, f.left * k, 0, w * k, h * k, 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height).data; let sum = 0, lit = 0, warm = 0; const n = d.length / 4, all = []; for (let i = 0; i < d.length; i += 4) { const l = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; sum += l; all.push(l); if (l > 0.3) lit++; if (l > 0.2 && d[i] > d[i + 2] * 1.35) warm++; } all.sort((a, b) => a - b); return { mean: sum / n, median: all[n >> 1], lit: lit / n, warm: warm / n }; }, png); };
const middle = async () => { const b = await page.evaluate(() => { const f = showroom.stage.free; return [(f.left + innerWidth - f.right) / 2, (innerHeight - f.bottom) / 2]; }); return b; };
const drag = async (dx, dy) => { const [x, y] = await middle(); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 6 }); await page.mouse.move(x + dx, y + dy, { steps: 6 }); await page.mouse.up(); await settle(700); };
const wheel = async (dy, n = 4) => { const [x, y] = await middle(); await page.mouse.move(x, y); for (let k = 0; k < n; k++) { await page.mouse.wheel(0, dy); await page.waitForTimeout(60); } await settle(700); };
const auto = page.getByRole('button', { name: 'Auto-rotate' }), open = async (name) => { await page.getByRole('navigation', { name: 'Assets' }).getByRole('button', { name }).click(); await settle(); };

say('Ships'); await auto.click();
for (const id of SHIPS) {
  const spec = await page.evaluate((k) => { const s = showroom.stage.ships.get(k); return { name: s.spec.name, tris: s.triangles, views: s.spec.views.map((v) => v.label) }; }, id);
  if (id !== 'sirocco') await open(spec.name); else await settle();
  const seen = await page.evaluate((k) => { const s = showroom.stage, p = s.locate(s.ships.get(k)), f = s.free; return { only: [...s.ships].every(([n, x]) => x.group.visible === (n === k)), inside: p.x0 > f.left - 4 && p.x1 < innerWidth - f.right + 4 && p.y0 > -4 && p.y1 < innerHeight - f.bottom + 4, title: document.querySelector('#dossier h2').textContent, current: document.querySelector('[aria-current]').dataset.id }; }, id), pic = await picture();
  check(`${spec.name} loads alone and fits the open area`, seen.only && seen.inside && seen.title === spec.name && seen.current === id && pic.lit > 0.02, `${spec.tris.toLocaleString('en')} triangles, ${(pic.lit * 100).toFixed(0)}% of the view lit`);
  const a = await cam(); await drag(220, 60); const b = await cam(); await wheel(-240); const c = await cam(); await wheel(400, 6); const d = await cam();
  check(`${spec.name} rotates by dragging`, turned(a, b) > 0.25 && Math.abs(a.el - b.el) > 0.05, `turned ${((turned(a, b) * 180) / Math.PI).toFixed(0)}°`); check(`${spec.name} zooms both ways inside its limits`, c.r < b.r * 0.8 && d.r > c.r * 1.3 && c.r >= c.min * 0.99 && d.r <= d.max * 1.01, `${c.r.toFixed(0)} m to ${d.r.toFixed(0)} m`);
  const frames = new Set(); for (const v of ['Three-quarter', 'Side', 'Top', 'Front', 'Rear', ...spec.views]) { const btn = page.getByRole('group', { name: 'Camera views' }).getByRole('button', { name: v, exact: true }); await btn.click(); await settle(1650); const q = await cam(); if ((await btn.getAttribute('aria-pressed')) === 'true') frames.add(`${q.az.toFixed(1)}|${q.el.toFixed(1)}|${q.r.toFixed(1)}`); }
  check(`${spec.name} has 8 working views, 3 of them close-ups`, frames.size === 8, spec.views.join(', '));
  await page.getByRole('group', { name: 'Camera views' }).getByRole('button', { name: 'Three-quarter' }).click(); await page.getByRole('button', { name: 'Show scale' }).click(); await settle(1700); const tags = await page.locator('.tag').allTextContents(); check(`${spec.name} shows a true-size comparison`, tags.length === 2 && (await page.evaluate(() => showroom.stage.measured.group.visible && showroom.stage.measured.group.scale.x === 1)), tags.join(' beside '));
}

say(); say('Planet'); await open('Tessera');
const shots = {}; for (const v of ['Day side', 'Terminator', 'Night side', 'Low orbit, day', 'Low orbit, night']) { await page.getByRole('button', { name: v, exact: true }).click(); await settle(2700); shots[v] = await picture(); }
const tell = (v) => `median ${shots[v].median.toFixed(2)}, ${(shots[v].lit * 100).toFixed(0)}% bright, ${(shots[v].warm * 100).toFixed(0)}% amber`;
check('Day side is sunlit', shots['Day side'].lit > 0.4, tell('Day side')); check('Terminator has a bright crescent beside a dark world', shots.Terminator.median < 0.25 && shots.Terminator.lit > 0.05 && shots.Terminator.lit < 0.4, tell('Terminator'));
check('Night side is dark ground lit by amber city lights', shots['Night side'].median < 0.2 && shots['Night side'].warm > 0.03, tell('Night side')); check('Low orbit is bright by day, dark and amber by night', shots['Low orbit, day'].lit > 0.4 && shots['Low orbit, night'].median < 0.25 && shots['Low orbit, night'].warm > 0.05, tell('Low orbit, night'));
const p0 = await cam(); await drag(-260, 0); const p1 = await cam(); await wheel(400, 8); const p2 = await cam(); check('Planet rotates and zooms', turned(p0, p1) > 0.25 && p2.r > p1.r * 1.3, `${p1.r.toFixed(1)} to ${p2.r.toFixed(1)} radii`);

say(); say('Fleet'); await open('Full fleet');
const fleet = () => page.evaluate(() => { const s = showroom.stage, f = s.free; return [...s.ships.values()].map((x) => { const p = s.locate(x); return { id: x.id, seen: x.group.visible && p.ahead && p.x1 > f.left && p.x0 < innerWidth - f.right && p.y1 > 0 && p.y0 < innerHeight - f.bottom, inside: p.x0 > f.left - 12 && p.x1 < innerWidth - f.right + 12 && p.y0 > -12 && p.y1 < innerHeight - f.bottom + 12, scale: x.group.scale.toArray().join(), px: p.x1 - p.x0, m: x.size.z }; }); });
let all = await fleet(); check('Formation frames all twelve ships together', all.length === 12 && all.every((s) => s.seen && s.inside && s.scale === '1,1,1'), all.map((s) => `${s.id} ${s.px.toFixed(0)}px`).join(', ')); 
const labels = () => page.evaluate(() => {
  const s = showroom.stage, f = s.free, bad = [];
  const t = [...document.querySelectorAll('.tag')].filter((e) => getComputedStyle(e).visibility === 'visible').map((e) => ({ n: e.querySelector('b').textContent, r: e.getBoundingClientRect() }));
  const hulls = [...s.ships.values()].map((ship) => ({ name: ship.spec.name, ...s.locate(ship) }));
  t.forEach(({ n, r }, i) => {
    if (r.left < f.left || r.right > innerWidth - f.right || r.top < f.top || r.bottom > innerHeight - f.bottom) bad.push(`${n} runs under a panel`);
    for (const b of t.slice(i + 1)) if (r.left < b.r.right && b.r.left < r.right && r.top < b.r.bottom && b.r.top < r.bottom) bad.push(`${n} over ${b.n}`);
    for (const p of hulls) if (r.left < p.x1 && p.x0 < r.right && r.top < p.y1 && p.y0 < r.bottom) bad.push(`${n} covers the hull of ${p.name}`);
  });
  return { count: t.length, bad };
});
let marks = await labels(); check('Formation labels every ship without overlap', marks.count === 12 && !marks.bad.length, marks.bad.join(', '));
const f0 = await cam(); await drag(140, 0); const f1 = await cam(); await wheel(-240, 3); const f2 = await cam(); check('Formation can be turned and zoomed', turned(f0, f1) > 0.03 && f2.r < f1.r, `${((turned(f0, f1) * 180) / Math.PI).toFixed(0)}° of parallax`);
await page.getByRole('button', { name: 'Line-up' }).click(); await settle(); all = await fleet(); const ratio = all.map((s) => s.px / s.m), mid = ratio.slice().sort((a, b) => a - b)[ratio.length >> 1]; marks = await labels(); check('Line-up labels every ship without overlap', marks.count === 12 && !marks.bad.length, marks.bad.join(', '));
check('Line-up shows true relative scale', all.every((s) => s.seen) && all.filter((s) => s.m > 100).every((s) => Math.abs(s.px / s.m / mid - 1) < 0.25), all.map((s) => `${s.id} ${s.m.toFixed(0)}m = ${s.px.toFixed(0)}px`).join(', '));
await page.getByRole('button', { name: 'Formation' }).click(); await settle(); await page.getByRole('button', { name: 'Open Levanter' }).click(); await settle(); check('A label opens its ship', (await cam()).id === 'levanter');

say(); say('Page'); await page.locator('#view').focus();
const opened = []; for (const [key, id] of [['Digit1', 'sirocco'], ['Digit6', 'harmattan'], ['Shift+Digit1', 'caltrop'], ['Shift+Digit6', 'hollow-crown'], ['Digit7', 'tessera'], ['Digit8', 'fleet'], ['Digit5', 'levanter']]) { await page.keyboard.press(key); await settle(1300); if ((await cam()).id === id) opened.push(key); } check('Number keys choose assets', opened.length === 7, opened.join(', '));
const k0 = await cam(); for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight'); await page.keyboard.press('+'); await settle(500); const k1 = await cam(); check('Arrow and plus keys move the camera', turned(k0, k1) > 0.3 && k1.r < k0.r);
await page.keyboard.press('h'); await settle(500); const hidden = await page.locator('#panels').isHidden(); await page.getByRole('button', { name: 'Show panels' }).click(); await settle(400); check('Panels hide and return', hidden && (await page.locator('#panels').isVisible()));
await auto.click(); await settle(2200); const r0 = await cam(); await settle(1500); check('Auto-rotate turns the ship', turned(r0, await cam()) > 0.03); await auto.click();
for (const [name, what] of [['Hollow Crown', 'Ship page'], ['Full fleet', 'Fleet page']]) { await open(name);
for (const [w, h] of [[1920, 1080], [2560, 1440], [1280, 720], [1024, 640], [760, 800]]) { await page.setViewportSize({ width: w, height: h }); await settle(500); const bad = await page.evaluate(() => { const box = (q) => document.querySelector(q).getBoundingClientRect(), hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom, g = box('.gallery'), d = box('#dossier'), b = box('.bar'), out = []; if (hit(g, b)) out.push('gallery and bar'); if (hit(d, b)) out.push('dossier and bar'); if (d.bottom > innerHeight || b.right > innerWidth) out.push('off screen'); const nav = document.querySelector('.gallery'); if (nav.scrollHeight > nav.clientHeight + 1) out.push('gallery is cut off'); for (const e of document.querySelectorAll('.chart .mark')) { const m = e.getBoundingClientRect(); if (m.width && m.right > d.right + 1) out.push('chart wider than its panel'); } for (const e of document.querySelectorAll('button, h2, .role, dd')) if (e.scrollWidth > e.clientWidth + 1) out.push(`clipped ${e.textContent}`); const s = showroom.stage, f = s.free, p = s.focus && s.locate(s.focus); if (p && (p.x0 < f.left - 14 || p.x1 > innerWidth - f.right + 14 || p.y0 < f.top - 14 || p.y1 > innerHeight - f.bottom + 14)) out.push('ship runs under a panel'); return out; }); if (name === 'Full fleet') { await settle(900); bad.push(...(await labels()).bad); } check(`${what} holds at ${w} x ${h}`, !bad.length, bad.join(', ')); } }

for (const name of ['Formation', 'Line-up']) {
  await page.getByRole('button', { name, exact: true }).click(); await settle();
  for (const [width, height] of [[1366, 768], [844, 390], [390, 844]]) {
    await page.setViewportSize({ width, height }); await settle(1400);
    const { count, bad } = await labels();
    check(`${name} keeps all labels clear of hulls at ${width} x ${height}`, count === 12 && !bad.length, bad.join(', '));
  }
}

say(); say('Speed, live at 1440 x 900 with the page choosing its own resolution'); await page.setViewportSize({ width: 1440, height: 900 }); await settle(500);
for (const name of ['Sirocco', 'Harmattan', 'Portcullis', 'Hollow Crown', 'Tessera', 'Full fleet']) { await open(name); const fps = await page.evaluate(() => new Promise((done) => { let n = 0, t0 = 0; const f = (t) => { if (!t0) t0 = t; if (t - t0 > 2500) return done((n * 1000) / (t - t0)); n++; requestAnimationFrame(f); }; requestAnimationFrame(f); })); check(`${name} runs smoothly`, fps > 40, `${fps.toFixed(0)} frames a second at ${(await page.evaluate('showroom.quality.scale')).toFixed(2)}x`); }

const glError = await page.evaluate(() => showroom.stage.renderer.getContext().getError()); say(); check('No graphics errors', glError === 0); check('No console errors, warnings or failed requests', problems.length === 0, problems.slice(0, 4).join(' | ')); await close();
const file = await openShowroom({ url: pathToFileURL(resolve('dist/index.html')).href }); await file.page.waitForTimeout(800); check('The built page also opens straight from disk', file.problems.length === 0 && (await file.page.evaluate('showroom.ready')), file.problems.slice(0, 2).join(' | ')); await file.close();
say(); say(failed ? `${failed} checks failed` : `All ${lines.filter((l) => l.startsWith('PASS')).length} checks passed`);
mkdirSync('outputs', { recursive: true }); writeFileSync('outputs/browser-verification.txt', `${lines.join('\n')}\n`); process.exit(failed ? 1 : 0);

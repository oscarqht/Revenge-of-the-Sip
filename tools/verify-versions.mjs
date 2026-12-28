import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { preview } from 'vite';
import { chromium } from 'playwright-core';

/** Chooses between the serious and cartoon versions in the built demo: by mouse, keyboard, touch, link, reload and Back, and from disk. Saves stills in outputs/versions. */
const OUT = 'outputs/versions'; mkdirSync(OUT, { recursive: true });
let failed = 0, passed = 0; const check = (name, ok, detail = '') => { ok ? passed++ : failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); };
const server = process.env.PLAY_URL ? null : await preview({ preview: { host: '127.0.0.1', port: 4319 }, logLevel: 'error' });
const base = process.env.PLAY_URL || `${server.resolvedUrls.local[0]}flight.html`;
const browser = await chromium.launch({ channel: process.env.SHOWROOM_BROWSER || 'chrome', headless: true, args: [`--use-angle=${process.platform === 'darwin' ? 'metal' : 'default'}`, '--enable-gpu', '--ignore-gpu-blocklist'] });
const problems = [], open = async (o = {}) => {
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, ...o })).newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(m.text().slice(0, 200)); }); page.on('pageerror', (e) => problems.push(e.message)); return page;
};
const ready = async (page) => { await page.waitForFunction('window.flight?.ready || window.flightError', null, { timeout: 90000 }); const e = await page.evaluate('window.flightError'); if (e) throw new Error(e); await page.waitForTimeout(700); };
const about = (page) => page.evaluate(() => ({ version: flight.state.version, screen: flight.state.screen, ship: flight.state.ship, queen: flight.world.flight.traffic.large[0].y, types: [...document.querySelectorAll('.ship small')].map((e) => e.textContent).join() }));
const asking = (page) => page.evaluate(() => !window.flight && !document.getElementById('versions').hidden && document.getElementById('choose').hidden);
const fits = (v, a) => a.version === v && a.screen === 'choose' && a.queen === (v === 'cartoon' ? 820 : 546) && a.types.includes('Spoon fighter') === (v === 'cartoon');

const page = await open(); await page.goto(base); await page.waitForTimeout(500);
check('The page asks which version to play before building anything', await asking(page)); await page.screenshot({ path: `${OUT}/choose-version.png` });
check('Both covers load', await page.evaluate(() => [...document.querySelectorAll('.version img')].every((i) => i.naturalWidth > 500)));
await page.locator('#cartoon').click(); await ready(page); let a = await about(page); check('Clicking Cartoon opens the breakfast fleet', fits('cartoon', a), a.types); await page.screenshot({ path: `${OUT}/cartoon-menu.png` });
await page.locator('.ship', { hasText: 'Mistral' }).click(); await page.locator('#fly').click(); await page.waitForTimeout(1500); check('Cartoon flies', (await about(page)).screen === 'fly'); await page.screenshot({ path: `${OUT}/cartoon-flight.png` });
await page.reload(); await ready(page); check('Reload keeps the version', fits('cartoon', await about(page)));
await page.locator('#swap').click(); await page.waitForTimeout(700); check('Change version asks again, with the last one in focus', (await asking(page)) && (await page.evaluate('document.activeElement.id')) === 'cartoon');
await page.locator('#serious').focus(); await page.keyboard.press('Enter'); await ready(page); a = await about(page); check('Enter on Serious opens the original fleet', fits('serious', a), a.types); check('The chosen ship carries over', a.ship === 'mistral'); await page.screenshot({ path: `${OUT}/serious-menu.png` });
await page.locator('#fly').click(); await page.waitForTimeout(1500); check('Serious flies', (await about(page)).screen === 'fly'); await page.screenshot({ path: `${OUT}/serious-flight.png` });
await page.goBack(); await page.waitForTimeout(900); check('Back returns to the choice', await asking(page)); await page.goForward(); await ready(page); check('Forward returns to the version', fits('serious', await about(page)));
await page.goto(`${base}?version=unknown`); await page.waitForTimeout(400); check('An unknown version in the link asks', await asking(page)); await page.context().close();

/* The new button must stay on screen, clear of everything else, and be the thing under the pointer. */
const sizes = [[1920, 1080], [1440, 900], [1280, 720], [1024, 700], [1024, 560], [844, 390], [667, 320], [390, 844], [360, 640], [768, 1024], [820, 1180]];
const crowd = () => { const out = [], q = (s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length), b = document.getElementById('swap').getBoundingClientRect();
  if (b.left < 0 || b.top < 0 || b.right > innerWidth || b.bottom > innerHeight) out.push('off screen');
  for (const e of q('.choose h1 strong, .choose h1 > span, .choose legend, .ship, #facts, #fly')) { if (getComputedStyle(e).clipPath !== 'none') continue; const c = e.getBoundingClientRect(); if (b.left < c.right - 1 && c.left < b.right - 1 && b.top < c.bottom - 1 && c.top < b.bottom - 1) out.push(e.id || e.className || e.tagName); }
  if (document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.id !== 'swap') out.push('covered'); return out; };
for (const v of ['serious', 'cartoon']) {
  const p = await open(); await p.goto(`${base}?version=${v}`); await ready(p);
  for (const [width, height] of sizes) { await p.setViewportSize({ width, height }); await p.waitForTimeout(350); const bad = await p.evaluate(crowd); check(`${v}: Change version has its own space at ${width} x ${height}`, !bad.length, bad.join(', ')); if (width === 390 || width === 844) await p.screenshot({ path: `${OUT}/${v}-menu-${width}.png` }); } await p.context().close();
}
const q = await open(); await q.goto(base);
for (const [width, height] of sizes) { await q.setViewportSize({ width, height }); await q.waitForTimeout(150); const bad = await q.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(), h = r('.versions header p'), out = []; for (const v of ['serious', 'cartoon']) for (const t of ['b', 'small']) { const c = r(`#${v} ${t}`), o = r(`#${v}`); if (c.left < o.left || c.right > o.right || c.top < o.top || c.bottom > o.bottom) out.push(`${v} ${t} cut off`); if (c.top < h.bottom && c.bottom > h.top) out.push(`${v} ${t} under heading`); } return out; }); check(`The choice fits ${width} x ${height}`, !bad.length, bad.join(', ')); if (width === 390) await q.screenshot({ path: `${OUT}/choose-version-phone.png` }); }
await q.context().close();

const phone = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); await phone.goto(base); await phone.locator('#cartoon').tap(); await ready(phone); check('A tap chooses on a phone', fits('cartoon', await about(phone)));
await phone.locator('#swap').tap(); await phone.waitForTimeout(700); await phone.locator('#serious').tap(); await ready(phone); check('A tap switches on a phone', fits('serious', await about(phone))); await phone.context().close();

/* Switching in flight, by click, key, pause menu and thumb. */
const flown = async (p) => { await ready(p); await p.waitForFunction("flight.state.screen === 'fly'", null, { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(700); return p.evaluate(() => ({ version: flight.state.version, screen: flight.state.screen, ship: flight.state.ship, view: flight.world.view, menu: !document.getElementById('choose').hidden })); };
const leave = async (p, act) => { await p.evaluate('window.stale = true'); await act(); await p.waitForFunction('!window.stale', null, { timeout: 20000 }); return flown(p); };
const flying = (s, v, view = 'chase') => s.version === v && s.screen === 'fly' && s.ship === 'zonda' && s.view === view && !s.menu;
const f = await open(); await f.goto(`${base}?version=serious`); await ready(f); await f.locator('.ship', { hasText: 'Zonda' }).click(); await f.locator('#fly').click(); await flown(f);
check('The flight button names the other version', (await f.locator('#flip').innerText()).startsWith('Cartoon version')); await f.screenshot({ path: `${OUT}/serious-switch.png` });
await f.keyboard.press('c'); await f.waitForTimeout(300); let s = await leave(f, () => f.keyboard.press('m')); check('M switches to Cartoon in the same ship and view', flying(s, 'cartoon', 'cockpit'), JSON.stringify(s));
await f.keyboard.press('c'); await f.waitForTimeout(300); await f.screenshot({ path: `${OUT}/cartoon-switch.png` });
await f.keyboard.press('Escape'); await f.waitForTimeout(500); check('The pause menu offers the switch', (await f.locator('#flipPaused').innerText()) === 'Switch to serious version'); await f.screenshot({ path: `${OUT}/cartoon-pause.png` });
s = await leave(f, () => f.locator('#flipPaused').click()); check('The pause menu switches back', flying(s, 'serious'), JSON.stringify(s));
await f.evaluate(() => { flight.controls.play(false); }); await f.waitForTimeout(300); s = await leave(f, () => f.locator('#flip').click()); check('Clicking the flight button switches', flying(s, 'cartoon'), JSON.stringify(s));
await f.reload(); await ready(f); check('A later reload opens the ship menu', (await about(f)).screen === 'choose'); await f.context().close();
for (const v of ['serious', 'cartoon']) for (const [width, height] of [[390, 844], [360, 640], [844, 390], [667, 320]]) {
  const t = await open({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); await t.goto(`${base}?version=${v}`); await ready(t); await t.locator('.ship', { hasText: 'Zonda' }).tap(); await t.locator('#fly').tap(); await flown(t);
  const bad = await t.evaluate(() => { const box = (e) => e.getBoundingClientRect(), b = box(document.querySelector('[data-key=KeyM]')), out = []; document.getElementById('notice').textContent = 'Edge of the traffic lanes. Turning you back.'; if (b.left < 0 || b.right > innerWidth || b.top < 0 || b.bottom > innerHeight) out.push('off screen'); for (const e of document.querySelectorAll('.gauges, #notice, .pad button, .stick > div, .corner button:not([data-key=KeyM])')) { const c = box(e); if (b.left < c.right && c.left < b.right && b.top < c.bottom && c.top < b.bottom) out.push(e.id || e.className || e.dataset.key); } return out; });
  check(`${v}: the switch is clear of the touch controls at ${width} x ${height}`, !bad.length, bad.join(', ')); await t.screenshot({ path: `${OUT}/${v}-switch-${width}.png` });
  if (width === 390) { s = await leave(t, () => t.locator('[data-key=KeyM]').tap()); check(`${v}: a tap switches in flight`, flying(s, v === 'serious' ? 'cartoon' : 'serious'), JSON.stringify(s)); }
  await t.context().close();
}

if (!process.env.PLAY_URL) {
  const disk = await open(); await disk.goto(pathToFileURL(resolve('dist/flight.html')).href); await disk.locator('#cartoon').click(); await ready(disk); const c = await about(disk); await disk.locator('#swap').click(); await disk.waitForTimeout(700); const back = await asking(disk); await disk.locator('#serious').click(); await ready(disk);
  check('Both versions open from disk', fits('cartoon', c) && back && fits('serious', await about(disk))); await disk.context().close();
}
check('No console errors or warnings', !problems.length, problems.slice(0, 4).join(' | ')); console.log(`${passed} passed, ${failed} failed`);
await browser.close(); server?.httpServer.close(); process.exit(failed ? 1 : 0);

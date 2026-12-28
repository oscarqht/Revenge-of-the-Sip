import '@fontsource-variable/archivo/wdth.css';
import './style.css';
import { FLEET, byId } from '../assets/index.js';
import { planetMark, silhouette } from './icons.js';
import { GLOBE_VIEWS, SCALE_AGAINST, SHIP_VIEWS, Stage } from './stage.js';

const $ = (id) => document.getElementById(id), params = new URLSearchParams(location.search), manual = params.has('manual');
const TONE = { allied: 'var(--allied)', hostile: 'var(--hostile)', world: 'var(--world)', all: 'var(--bone)' };
const metres = (v) => `${v < 100 ? (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, '') : Math.round(v).toLocaleString('en')} m`;
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const state = { id: null, view: null, layout: 'formation', spin: true, scale: false, panels: true, fps: 0 };
let stage;

const EXTRA = {
  tessera: { id: 'tessera', name: 'Tessera', role: 'City planet', fleet: 'world', about: 'One city covers the whole world. Its great ring cities are joined by straight roads of light, and the lamps come on wherever night falls.' },
  fleet: { id: 'fleet', name: 'Full fleet', role: 'All twelve ships in orbit', fleet: 'all' },
};
const entry = (id) => byId(id) || EXTRA[id];

/* Gallery */
function mark(canvas, w, h) { const i = make('i'); i.style.cssText = `--mark:url(${canvas.toDataURL()});width:${w}px;height:${h}px`; return i; }
function shipMark(ship, spec, boxW, boxH) {
  const [w, h] = spec.icon === 'top' ? [ship.size.z, ship.size.x] : spec.icon === 'side' ? [ship.size.z, ship.size.y] : [ship.size.x, ship.size.y], k = Math.min(boxW / w, boxH / h), c = silhouette(stage.renderer, ship, spec.icon, k * 2);
  return mark(c, c.width / 2, c.height / 2);
}
function buildGallery() {
  const groups = [['Allied fleet', FLEET.filter((s) => s.fleet === 'allied')], ['Droid fleet', FLEET.filter((s) => s.fleet === 'hostile')], ['Orbit', [EXTRA.tessera, EXTRA.fleet]]];
  for (const [title, items] of groups) {
    const list = make('ul');
    for (const it of items) {
      const ship = stage.ships.get(it.id), icon = ship ? shipMark(ship, it, 72, 36) : it.id === 'tessera' ? mark(planetMark(76), 38, 38) : fleetMark(), b = make('button', { className: 'asset', type: 'button', onclick: () => select(it.id) }, icon, make('div', {}, make('b', { textContent: it.name }), make('span', { textContent: it.type || it.role })));
      b.dataset.id = it.id; b.style.setProperty('--tone', TONE[it.fleet]); list.append(make('li', {}, b));
    }
    $('gallery').append(make('h2', { textContent: title, className: items[0].fleet }), list);
  }
}
function fleetMark() {
  const c = document.createElement('canvas'); c.width = 168; c.height = 88; const g = c.getContext('2d');
  for (const [id, view, x, y, w] of [['hollow-crown', 'top', 88, 4, 76], ['harmattan', 'top', 2, 2, 76], ['portcullis', 'side', 24, 55, 39], ['sirocco', 'top', 0, 61, 18]]) { const s = stage.ships.get(id), k = silhouette(stage.renderer, s, view, w / s.size.z); g.drawImage(k, x, y); }
  return mark(c, 74, 39);
}

/* Dossier */
function dossier(it) {
  const box = $('dossier'), ship = stage.ships.get(it.id); box.replaceChildren(make('h2', { textContent: it.name }), make('p', { className: 'role', textContent: it.type || it.role })); box.style.setProperty('--accent', TONE[it.fleet]);
  if (it.id === 'fleet') {
    box.append(make('p', { className: 'about', textContent: state.layout === 'lineup' ? 'All bows point left at the same distance. Scroll over a ship to zoom in. Right-drag to move along the line.' : 'Allied fighters cross the droid screen above Tessera. Select a ship’s name to inspect it, or switch to Line-up to compare lengths.' }), scaleChart()); return;
  }
  box.append(make('p', { className: 'about', textContent: it.about }));
  if (ship) box.append(facts([['Length', metres(ship.size.z)], ['Width', metres(ship.size.x)], ['Height', metres(ship.size.y)]]));
}
const facts = (rows) => make('dl', {}, ...rows.map(([k, v]) => make('div', {}, make('dt', { textContent: k }), make('dd', { textContent: v }))));
let chart;
function scaleChart() {
  if (chart) return chart;
  const L = stage.ships.get('hollow-crown').size.z, k = 165 / L, fig = make('figure'), share = (px) => `${px / 3}%`; // sized as shares of the panel, which narrows in a small window
  for (const { id } of FLEET.slice().sort((a, b) => stage.ships.get(b.id).size.z - stage.ships.get(a.id).size.z)) {
    const s = stage.ships.get(id), c = silhouette(stage.renderer, s, 'side', k * 2), i = mark(c, 0, 0); i.className = 'mark'; i.style.width = share(c.width / 2); i.style.height = 'auto'; i.style.aspectRatio = `${c.width} / ${c.height}`; i.style.background = TONE[byId(id).fleet]; i.title = `${byId(id).name}, ${metres(s.size.z)}`; fig.append(i);
  }
  const ruler = make('i'); ruler.style.width = share(500 * k); fig.setAttribute('role', 'img'); fig.setAttribute('aria-label', 'Side profiles of all twelve ships drawn to one scale');
  chart = make('div', { className: 'chart' }, fig, make('p', {}, ruler, '500 m. All twelve ships, one scale.'));
  return chart;
}

/* Bottom bar */
function toggle(text, on, act, hint = '') { const b = make('button', { type: 'button', textContent: text, onclick: act }); if (hint) b.title = `Shortcut: ${hint}`; b.setAttribute('aria-pressed', String(on)); return b; }
function drawBar() {
  const views = $('views'), group = (list, pick) => make('div', { className: 'set' }, ...list.map((v) => { const b = toggle(v.label, state.view === v.id, () => pick(v)); b.dataset.view = v.id; return b; }));
  if (byId(state.id)) views.replaceChildren(group(SHIP_VIEWS, look), group(byId(state.id).views, look)); else if (state.id === 'tessera') views.replaceChildren(group(GLOBE_VIEWS.slice(0, 3), look), group(GLOBE_VIEWS.slice(3), look)); else views.replaceChildren(group([{ id: 'formation', label: 'Formation' }, { id: 'lineup', label: 'Line-up' }], (v) => arrange(v.id)));
  const tools = make('div', { className: 'set' }); if (state.id !== 'fleet') tools.append(toggle('Auto-rotate', state.spin, () => setSpin(!state.spin), 'R')); if (byId(state.id)) tools.append(toggle('Show scale', state.scale, () => setScale(!state.scale), 'S')); tools.append(Object.assign(make('button', { type: 'button', textContent: 'Hide panels', title: 'Shortcut: H' }), { onclick: () => setPanels(false) })); $('tools').replaceChildren(tools);
}
function look(v) {
  state.view = v.id;
  if (v.at) { // Hold the close-up on its fitting until the viewer deliberately turns it.
    state.spin = stage.spin = false;
    if (state.scale) setScale(false);
  }
  if (state.id === 'tessera') stage.showGlobe(v, 2.2); else stage.showShip(state.id, v, 1.4);
  drawBar();
}
function setSpin(on) { state.spin = stage.spin = on; drawBar(); }
function setScale(on) {
  if (on && stage.view.at) look(SHIP_VIEWS[0]);
  state.scale = on;
  tagShips(stage.measure(on) ? [state.id, SCALE_AGAINST[state.id]] : []); drawBar();
}
function arrange(layout) { if (state.layout === layout) { stage.showFleet(layout); return; } state.layout = layout; state.view = layout; stage.cut(() => { stage.showFleet(layout); tagShips(FLEET.map((s) => s.id)); }); dossier(EXTRA.fleet); drawBar(); }
function setPanels(on) { state.panels = on; $('panels').hidden = !on; $('reveal').hidden = on; $('labels').hidden = !on; stage.refit(measureFree); if (!on) $('reveal').focus({ preventScroll: true }); }

/* Selection */
function select(id, instant = false) {
  if (!entry(id) || state.id === id) return;
  state.id = id; state.scale = false; tagShips([]); document.querySelectorAll('.asset').forEach((b) => (b.dataset.id === id ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
  document.querySelector('.asset[aria-current]').scrollIntoView({ block: 'nearest', inline: 'center' });
  const first = byId(id) ? SHIP_VIEWS[0] : id === 'tessera' ? GLOBE_VIEWS[0] : { id: state.layout }; state.view = first.id;
  dossier(entry(id)); drawBar(); const change = () => { measureFree(); if (byId(id)) stage.showShip(id, first); else if (id === 'tessera') stage.showGlobe(first); else { stage.showFleet(state.layout); tagShips(FLEET.map((s) => s.id)); } };
  if (instant) change(); else stage.cut(change);
  if (location.hash.slice(1) !== id) history.replaceState(null, '', `#${id}`); document.title = `${entry(id).name} | Fleet showroom`;
}

/* Labels that follow ships across the screen */
let tags = [];
function tagShips(ids) {
  tags = ids.map((id) => {
    const ship = stage.ships.get(id) || stage.extras.get(id), spec = byId(id), still = state.id !== 'fleet', e = make(still ? 'div' : 'button', { className: 'tag' }, make('b', { textContent: spec ? spec.name : 'Pilot' }), make('span', { textContent: spec ? metres(ship.size.z) : '1.8 m tall' }));
    if (still) e.dataset.still = ''; else { e.type = 'button'; e.setAttribute('aria-label', `Open ${spec.name}`); e.onclick = () => select(id); } e.style.setProperty('--tone', TONE[spec ? spec.fleet : 'all']); return { ship, e };
  });
  $('labels').replaceChildren(...tags.map((t) => t.e)); $('labels').hidden = !tags.length || !state.panels;
}
function placeTags() {
  if (!state.panels || !tags.length) return;
  const { w, h } = stage.size, f = stage.free, gap = w > 1100 ? 13 : 5;
  const clamp = (a, lo, hi) => Math.max(lo, Math.min(a, hi));
  // Reserve every visible hull before the first label, then reserve each label as we go.
  const used = [];
  for (const t of tags) {
    t.w ??= t.e.offsetWidth; t.h ??= t.e.offsetHeight;
    const p = stage.locate(t.ship), shown = p.ahead && t.ship.group.visible && stage.fade > 0.6 && p.x1 > f.left && p.x0 < w - f.right && p.y1 > f.top && p.y0 < h - f.bottom;
    t.e.style.visibility = shown ? 'visible' : 'hidden';
    t.bounds = shown && t.w ? p : null;
    if (t.bounds) used.push(p);
  }
  for (const { e, w: width, h: height, bounds: p } of tags) {
    if (!p) continue;
    const mx = (p.x0 + p.x1) / 2, my = (p.y0 + p.y1) / 2;
    const left = f.left + 4, right = w - f.right - width - 4, top = f.top + 4, bottom = h - f.bottom - height - 4;
    const cx = clamp(mx - width / 2, left, right), cy = clamp(my - height / 2, top, bottom);
    let x = cx, y = clamp(p.y0 - height - gap, top, bottom), best = Infinity;
    const tryAt = (a, b) => {
      const d = (a - cx) ** 2 + (b - cy) ** 2;
      if (d >= best || a < left || a > right || b < top || b > bottom) return;
      if (used.some((q) => a < q.x1 + 2 && a + width + 2 > q.x0 && b < q.y1 + 2 && b + height + 2 > q.y0)) return;
      best = d; x = a; y = b;
    };
    tryAt(x, y);
    if (!Number.isFinite(best)) {
      // Allow an off-centre label to fit a narrow gap above or below the hull.
      for (const a of [cx - width / 3, cx + width / 3]) {
        tryAt(a, p.y0 - height - 3); tryAt(a, p.y1 + 3);
      }
      for (const q of used) {
        tryAt(cx, q.y0 - height - 3); tryAt(cx, q.y1 + 3);
        tryAt(q.x0 - width - 3, cy); tryAt(q.x1 + 3, cy);
      }
    }
    used.push({ x0: x, x1: x + width, y0: y, y1: y + height });
    const sx = clamp(mx, x, x + width), sy = clamp(my, y, y + height);
    const dx = clamp(sx, p.x0, p.x1) - sx, dy = clamp(sy, p.y0, p.y1) - sy;
    e.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    e.style.setProperty('--at', `${sx - x}px`); e.style.setProperty('--from', `${sy - y}px`);
    e.style.setProperty('--stem', `${Math.max(0, Math.hypot(dx, dy) - 2)}px`);
    e.style.setProperty('--angle', `${Math.atan2(-dx, dy)}rad`);
  }
}

/** The part of the window the panels leave open. A small window trims the dossier to a heading, so the scene gets the space below it. */
const small = matchMedia('(max-width: 900px), (max-height: 540px)');
function measureFree() {
  const f = stage.free; if (!state.panels) { f.left = f.right = f.top = f.bottom = 0; return; }
  const g = document.querySelector('.gallery').getBoundingClientRect(), d = $('dossier').getBoundingClientRect(), b = document.querySelector('.bar').getBoundingClientRect();
  const strip = g.width >= innerWidth - 1;
  f.left = strip ? 10 : g.right + 12; f.right = small.matches ? 12 : innerWidth - d.left + 12;
  f.top = strip ? g.bottom + 10 : small.matches && d.right > g.right + 1 ? d.bottom + 12 : 0; f.bottom = innerHeight - b.top + 6;
}

/* Frame loop with a resolution that follows the machine */
const quality = { scale: 1, top: 1, sum: 0, n: 0 };
function resize() { for (const t of tags) t.w = t.h = null; quality.top = manual ? Number(params.get('scale') || 1) : Math.min(1.6, Math.max(1.25, devicePixelRatio)); quality.scale = quality.top; stage.refit(() => { stage.resize(innerWidth, innerHeight, quality.scale); measureFree(); stage.centreView(1); }); }
function tune(ms) {
  quality.sum += ms; if (++quality.n < 45) return; const mean = quality.sum / quality.n; quality.sum = quality.n = 0; state.fps = 1000 / mean;
  if (mean > 23 && quality.scale > 0.7) { quality.scale = Math.max(0.7, quality.scale * 0.86); stage.resize(innerWidth, innerHeight, quality.scale); }
}
function step(dt) { stage.update(dt); stage.render(); placeTags(); }
let last = 0;
function loop(now) { const ms = Math.min(100, now - last); last = now; if (document.visibilityState === 'visible') { step(ms / 1000); if (ms < 100) tune(ms); } requestAnimationFrame(loop); }

/* Keyboard */
function keys(e) {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const n = Number(/^Digit([1-6])$/.exec(e.code)?.[1] || 0), onView = document.activeElement === $('view') || document.activeElement === document.body, turn = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, -0.09], ArrowDown: [0, 0.09] }[e.key];
  if (n) select(FLEET[n - 1 + (e.shiftKey ? 6 : 0)].id); else if (e.key === '7' || e.key === 'p') select('tessera'); else if (e.key === '8' || e.key === 'f') select('fleet'); else if (e.key === 'r' && state.id !== 'fleet') setSpin(!state.spin); else if (e.key === 's' && byId(state.id)) setScale(!state.scale); else if (e.key === 'h') setPanels(!state.panels);
  else if (turn && onView) { stage.rig.nudge(...turn); e.preventDefault(); } else if (onView && (e.key === '+' || e.key === '=')) stage.rig.nudge(0, 0, 0.88); else if (onView && e.key === '-') stage.rig.nudge(0, 0, 1.14);
}

async function start() {
  try { stage = new Stage($('view')); } catch { throw new Error('This browser could not start WebGL 2. Turn on hardware acceleration, or open the page in a current desktop browser.'); }
  stage.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; if (stage.calm) state.spin = stage.spin = false;
  stage.size = { w: innerWidth, h: innerHeight, scale: 1 };
  await stage.load((text, k) => { $('step').textContent = text; $('fill').style.transform = `scaleX(${k})`; }); await document.fonts.ready;
  buildGallery(); $('panels').hidden = false; resize(); const asked = location.hash.slice(1); select(entry(asked) ? asked : 'sirocco', true); $('loading').classList.add('done');
  // A wrap in the camera bar or a switch to the horizontal gallery changes the free area.
  const panels = new ResizeObserver(() => stage.refit(() => { measureFree(); stage.centreView(1); }));
  for (const el of document.querySelectorAll('.gallery, .dossier, .bar')) panels.observe(el);
  addEventListener('resize', resize); addEventListener('keydown', keys); addEventListener('hashchange', () => select(location.hash.slice(1))); $('reveal').onclick = () => setPanels(true);
  $('view').addEventListener('pointerdown', () => { state.view = null; document.querySelectorAll('.views [aria-pressed=true]').forEach((b) => state.id !== 'fleet' && b.setAttribute('aria-pressed', 'false')); });
  $('labels').addEventListener('wheel', (e) => { e.preventDefault(); $('view').dispatchEvent(new WheelEvent('wheel', e)); }, { passive: false });
  stage.renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail(new Error('The graphics driver stopped the 3D view. Reload the page to start it again.')); });
  if (manual) step(1 / 60); else requestAnimationFrame((t) => { last = t; loop(t); });
  window.showroom = { stage, state, select, step, quality, ready: true };
}
function fail(e) { $('loading').className = 'loading failed'; $('step').textContent = e.message; window.showroomError = String(e.stack || e); console.error(e); }
start().catch(fail);

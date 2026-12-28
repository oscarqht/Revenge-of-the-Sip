import '@fontsource-variable/archivo/wdth.css';
import './style.css';
import { byId } from '../assets/index.js';
import { silhouette } from '../showroom/icons.js';
import { createControls } from './controls.js';
import { Craft, HANDLING } from './craft.js';
import { PILOTED } from './flight.js';
import { Pace } from './pace.js';
import { World } from './world.js';

const $ = (id) => document.getElementById(id), params = new URLSearchParams(location.search), manual = params.has('manual');
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const MANNER = { sirocco: 'Balanced', mistral: 'Fast and nimble', zonda: 'Heavy and steady' }, KEEP = 'captain-kopi-sip';
const saved = (() => { try { return JSON.parse(localStorage.getItem(KEEP)) || {}; } catch { return {}; } })(), save = () => { try { localStorage.setItem(KEEP, JSON.stringify({ ship: state.ship, invert: state.invert })); } catch { /* private window: settings last until the page closes */ } };
/** `screen` is loading, choose, launch (the short cut to black between the two), fly or pause. */
const state = { screen: 'loading', ship: PILOTED.includes(saved.ship) ? saved.ship : 'sirocco', invert: saved.invert === true, view: 'chase', contacts: 0 };
let world, controls, paint = 0;

/* Choosing a ship */
/** Seconds a ship takes to turn through a right angle, flown for real. */
function quarterTurn(kind) { const c = new Craft(kind); let t = 0; while (c.heading < Math.PI / 2 && t < 20) { c.step(1 / 60, { x: 1, y: 0, power: 0 }); t += 1 / 60; } return t; }
function buildChoices() {
  for (const id of PILOTED) {
    const ship = world.ships.get(id), { icon: view, name, type } = ship.spec, { x, y, z } = ship.size;
    const scale = view === 'front' ? Math.min(58 / x, 40 / y) : Math.min(54 / x, 42 / z);
    const c = silhouette(world.renderer, ship, view, scale * 2), icon = make('i'); icon.style.cssText = `--mark:url(${c.toDataURL()});width:${c.width / 2}px;height:${c.height / 2}px`;
    const input = make('input', { type: 'radio', name: 'ship', value: id, onchange: () => pick(id) }); $('ships').append(make('label', { className: 'ship' }, input, make('span', { className: 'icon ' + view }, icon), make('span', { className: 'identity' }, make('b', { textContent: name }), make('small', { textContent: type })), make('span', { className: 'manner', textContent: MANNER[id] })));
  }
}
function pick(id) {
  state.ship = world.look.pick = id; const h = HANDLING[id]; document.querySelector(`input[value=${id}]`).checked = true; $('fly').textContent = `Fly ${byId(id).name}`; save();
  $('facts').replaceChildren(...[['Top speed', `${h.top} m/s`], ['With boost', `${h.top + h.surge} m/s`], ['Quarter turn', `${quarterTurn(id).toFixed(1)} s`]].map(([k, v]) => make('div', {}, make('dt', { textContent: k }), make('dd', { textContent: v }))));
}

/* Screens */
function show(screen) { state.screen = screen; $('choose').hidden = screen !== 'choose'; $('display').hidden = screen !== 'fly' && screen !== 'pause'; $('pause').hidden = screen !== 'pause'; document.body.dataset.screen = screen; frameShip(); paint = 2; }
function choose() { controls.play(false); show('launch'); world.cut(() => { world.flight.restart(); world.look.pick = state.ship; world.place('berth'); show('choose'); document.querySelector('input[name=ship]:checked').focus({ preventScroll: true }); }); }
function fly() { if (state.screen !== 'choose') return; state.screen = 'launch'; state.view = 'chase'; controls.play(true); world.cut(() => { world.flight.choose(state.ship); world.flight.restart(); world.place('chase'); show('fly'); $('view').focus({ preventScroll: true }); }); }
function restart() { world.flight.restart(); world.place(state.view); resume(); }
let pausedAt = 0;
function pause() { if (state.screen !== 'fly') return; pausedAt = performance.now(); controls.play(false); show('pause'); $('resume').focus({ preventScroll: true }); }
function resume() { if (state.screen !== 'pause') return; show('fly'); controls.play(true); $('view').focus({ preventScroll: true }); }
function setInvert(on) { state.invert = controls.invert = on; $('invert').checked = on; for (const id of ['climbKeys', 'climbThumb']) $(id).textContent = on ? 'Dive, climb' : 'Climb, dive'; $('climbRow').textContent = on ? 'Dive and climb' : 'Climb and dive'; save(); }
function swapView() { if (state.screen !== 'fly') return; state.view = state.view === 'chase' ? 'cockpit' : 'chase'; world.place(state.view); }
function reset() { if (state.screen !== 'fly') return; controls.rest(); world.cut(() => { world.flight.reset(); world.place(state.view); }); }

/* Flight display */
const text = (e, v) => { if (e.textContent !== v) e.textContent = v; };
function draw() {
  const p = world.flight.player, aim = controls.aim; text($('speed'), String(Math.round(p.vel.length()))); text($('powerValue'), `${Math.round(p.power * 100)}%`); $('power').firstElementChild.style.transform = `scaleX(${p.power})`; $('power').setAttribute('aria-valuenow', Math.round(p.power * 100));
  $('kopi').setAttribute('y', (7 + 31 * (1 - p.charge)).toFixed(1)); $('cup').classList.toggle('sipping', p.boosting); $('cup').classList.toggle('empty', p.spent); $('cup').setAttribute('aria-label', `Boost ${Math.round(p.charge * 100)}%`);
  text($('notice'), p.returning ? 'Edge of the traffic lanes. Turning you back.' : '');
  let at = null; if (aim.on) at = world.mark({ x: Math.sin(aim.yaw) * Math.cos(aim.pitch), y: Math.sin(aim.pitch), z: -Math.cos(aim.yaw) * Math.cos(aim.pitch) }); $('mark').hidden = !at; if (at) $('mark').style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px)`;
}

/* Frames, with a resolution that follows the machine */
let quality = new Pace(1);
/** On a wide screen the choices stand to the left of the ship; on a tall one they lie above and below it. */
const tall = matchMedia('(max-aspect-ratio: 1/1)');
function frameShip() { if (state.screen !== 'choose') return; const { clientWidth: w, clientHeight: h } = $('view'), box = (id) => $(id).getBoundingClientRect(); world.setOpen(tall.matches ? { top: box('title').bottom / h, bottom: 1 - box('ships').top / h } : { left: box('choose').right / w }); }
function resize() { const top = manual ? Number(params.get('scale') || 1) : Math.min(1.5, Math.max(1.2, devicePixelRatio)); const { clientWidth: w, clientHeight: h } = $('view'); if (!w || !h) return; if (top !== quality.top) quality = new Pace(top, Math.min(0.9, Math.max(0.7, Math.sqrt(3.5e5 / (w * h))))); // a phone's small picture has fewer pixels to spare
  const z = world.size; if (z.w !== w || z.h !== h || z.scale !== quality.scale) world.resize(w, h, quality.scale); frameShip(); paint = 2; }
function step(dt) {
  if (state.screen === 'fly') { const hits = world.flight.step(dt, world.pending ? { x: 0, y: 0, power: 0 } : controls.read(world.flight.player)); for (const h of hits) { state.contacts++; world.jolt(h.closing); } } else if (state.screen !== 'pause') world.flight.traffic.update(dt, null);
  world.update(state.screen === 'pause' ? 0 : dt); world.render(); if (state.screen === 'fly') draw();
}
/** A compact readout for replay checks in the same coordinate system as the hulls. */
function flightText() {
  const { player: p, traffic } = world.flight, round = (n) => Number(n.toFixed(2));
  const status = { screen: state.screen, ship: state.ship, view: world.view, contacts: state.contacts };
  if (state.screen === 'choose') return JSON.stringify({ ...status, choices: PILOTED });
  const nearest = traffic.large.slice().sort((a, b) => a.pos.distanceToSquared(p.pos) - b.pos.distanceToSquared(p.pos))[0];
  return JSON.stringify({
    ...status, axes: 'metres, +Y up, heading 0 along -Z, radians', position: p.pos.toArray().map(round),
    velocity: p.vel.toArray().map(round), heading: round(p.heading), pitch: round(p.pitch), bank: round(p.bank),
    speed: round(p.speed), power: round(p.power), boost: round(p.charge), boosting: p.boosting, braking: p.braking,
    nearestCapital: { ship: nearest.id, range: round(nearest.pos.distanceTo(p.pos)) }, time: round(traffic.time),
  });
}
let last = 0;
function loop(now) { const ms = now - last; last = now; if (state.screen !== 'pause') { step(Math.min(0.05, ms / 1000)); if (ms < 100 && quality.add(ms)) world.resize(world.size.w, world.size.h, quality.scale); } else if (paint > 0) { paint--; step(0); } requestAnimationFrame(loop); }

async function start() {
  try { world = new World($('view'), { lite: matchMedia('(pointer: coarse)').matches }); } catch { throw new Error('This browser could not start WebGL 2. Turn on hardware acceleration, or open the page in a current browser.'); }
  const still = matchMedia('(prefers-reduced-motion: reduce)'); world.calm = still.matches; still.addEventListener('change', () => { world.calm = still.matches; });
  await world.load((label, k) => { $('step').textContent = label; $('fill').style.transform = `scaleX(${k})`; }); await document.fonts.ready;
  controls = createControls($('view')); controls.lost = pause; setInvert(state.invert); buildChoices(); show('choose'); resize(); pick(state.ship); world.place('berth'); $('loading').classList.add('done'); if (!controls.touch.on) document.querySelector('input[name=ship]:checked').focus({ preventScroll: true });
  new ResizeObserver(resize).observe($('view')); $('choose').onsubmit = (e) => { e.preventDefault(); fly(); }; $('resume').onclick = resume; $('restart').onclick = restart; $('change').onclick = choose; $('again').onclick = () => { resume(); reset(); }; $('invert').onchange = (e) => setInvert(e.target.checked);
  controls.on('KeyC', swapView); controls.on('KeyR', reset); controls.on('Escape', () => { if (state.screen === 'fly') pause(); else if (state.screen === 'pause' && performance.now() - pausedAt > 300) resume(); });
  $('pause').addEventListener('keydown', (e) => { if (e.key !== 'Tab') return; const all = [...$('pause').querySelectorAll('button, input')], edge = e.shiftKey ? all[0] : all.at(-1); if (document.activeElement === edge) { e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0]).focus(); } });
  $('view').addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail(new Error('The graphics driver stopped the 3D view. Reload the page to start it again.')); });
  window.render_game_to_text = flightText;
  if (manual) {
    window.advanceTime = (ms) => {
      const n = Math.max(1, Math.ceil(ms * 0.06));
      for (let k = 0; k < n; k++) step(ms / (1000 * n));
    };
    step(1 / 60);
  } else requestAnimationFrame((t) => { last = t; loop(t); }); window.flight = { world, state, controls, step, get quality() { return quality; }, ready: true };
}
function fail(e) { $('loading').className = 'loading failed'; $('step').textContent = e.message; window.flightError = String(e.stack || e); console.error(e); }
start().catch(fail);

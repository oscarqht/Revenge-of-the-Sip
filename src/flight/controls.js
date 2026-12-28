import { MathUtils } from 'three';
import { createTouch } from './touch.js';

const { clamp } = MathUtils, SENSE = 0.002, LEAD = 1.2, WILD = 250; // SENSE: radians a pixel. LEAD: how far ahead of the nose the mark can go. WILD: more pixels than a hand can move between two events
const FLYING = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyE', 'KeyQ', 'Space', 'ShiftLeft', 'ShiftRight']);

/**
 * Keyboard, mouse and touch, laid out as in Captain Kopi's flight mode. While flying, the browser puts the cursor away and the mouse
 * moves a mark in the sky that the ship turns to face. Where that is not allowed, the loose cursor is the stick itself.
 * On a touchscreen thumbs take the place of the keys (createTouch).
 */
export function createControls(canvas) {
  const keys = new Set(), press = new Map(); let live = false, leaving = false, dx = 0, dy = 0, loose = null, used = false, keyX = false, keyY = false;
  const has = (...codes) => (codes.some((c) => keys.has(c)) ? 1 : 0), stick = (v) => Math.sign(v) * clamp((Math.abs(v) - 0.06) / 0.7, 0, 1) ** 1.3;
  const push = (code) => { if (live && FLYING.has(code)) keys.add(code); press.get(code)?.(); }, touch = createTouch({ down: push, up: (code) => keys.delete(code), swap: (on) => { keys.clear(); s.rest(); if (on && s.held) free(); } });
  const free = () => { leaving = true; document.exitPointerLock(); }, ask = (again) => { if (live && !s.held && !touch.on) canvas.requestPointerLock?.()?.catch?.(() => { if (again) setTimeout(ask, 1300); }); }; // browsers refuse for about a second after Esc
  const s = {
    held: false, invert: false, touch, aim: { on: false, yaw: 0, pitch: 0 }, lost() {}, on: (code, act) => press.set(code, act),
    /** On while somebody flies, off for the menus, which need the cursor. */
    play(on) { live = on; touch.letGo(); keys.clear(); s.rest(); if (on) ask(true); else if (s.held) free(); },
    /** Leave the steering alone until the mouse moves again. */
    rest() { dx = dy = 0; loose = null; used = keyX = keyY = false; s.aim.on = false; },
    /** @returns stick for Craft.step */
    read(craft) {
      const up = s.invert ? -1 : 1, out = { x: has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft'), y: (has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown')) * up, power: has('KeyE') - has('KeyQ'), boost: !!has('ShiftLeft', 'ShiftRight'), brake: !!has('Space') }, aim = s.aim, most = craft.how.climb;
      out.x ||= touch.x; out.y ||= touch.y * up;
      if (!s.held && loose) {
        if (out.x) loose.x = 0; else out.x = stick(loose.x);
        if (out.y) loose.y = 0; else out.y = -stick(loose.y) * up;
      } else if (s.held && used) {
        // On key release, start that axis of the mouse mark at the actual nose after the last steering step.
        if (!aim.on || keyX || out.x) aim.yaw = craft.heading;
        if (!aim.on || keyY || out.y) aim.pitch = craft.pitch;
        keyX = !!out.x; keyY = !!out.y; aim.on = true;
        if (!keyX) aim.yaw = craft.heading + clamp(Math.atan2(Math.sin(aim.yaw + dx * SENSE - craft.heading), Math.cos(aim.yaw + dx * SENSE - craft.heading)), -LEAD, LEAD);
        if (!keyY) aim.pitch = clamp(aim.pitch - dy * SENSE * up, -most, most);
        const to = craft.toward(aim.yaw, aim.pitch); out.x ||= to.x; out.y ||= to.y;
      }
      dx = dy = 0; return out;
    },
  };
  addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (live && FLYING.has(e.code)) { e.preventDefault(); touch.show(false); keys.add(e.code); } if (!e.repeat) press.get(e.code)?.(e); });
  addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { touch.letGo(); keys.clear(); if (live) s.lost(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && live) s.lost(); });
  document.addEventListener('pointerlockchange', () => { const ours = leaving; leaving = false; s.held = document.pointerLockElement === canvas; s.rest(); if (s.held && !live) free(); else if (!s.held && live && !ours) s.lost(); });
  addEventListener('mousemove', (e) => {
    if (!live || touch.on) return; if (s.held) { dx += clamp(e.movementX, -WILD, WILD); dy += clamp(e.movementY, -WILD, WILD); used = true; return; }
    if (e.target !== canvas) { loose = null; return; } const r = Math.min(innerWidth, innerHeight) / 2, x = (e.clientX - innerWidth / 2) / r, y = (e.clientY - innerHeight / 2) / r; used ||= Math.hypot(x, y) < 0.5; loose = used ? { x, y } : null; // it sets out from the button that began the flight, so wait until it nears the middle
  });
  addEventListener('mouseout', (e) => { if (!e.relatedTarget) loose = null; }); canvas.addEventListener('pointerdown', () => ask()); canvas.addEventListener('contextmenu', (e) => { if (live) e.preventDefault(); });
  touch.show(matchMedia('(pointer: coarse)').matches); return s;
}

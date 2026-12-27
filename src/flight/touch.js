const DEAD = 0.1; // how far the stick moves, as a share of its reach, before it counts

/** Where a thumb at (dx, dy) from the middle puts the stick: x to starboard and y up, both from -1 to 1, with a little slack in the middle. */
export function lean(dx, dy, reach) { const l = Math.hypot(dx, dy), m = Math.min(1, l / reach), k = m > DEAD ? (m - DEAD) / (1 - DEAD) / l : 0; return { x: dx * k, y: dy ? -dy * k : 0 }; }

/**
 * Thumbs instead of keys, as in Captain Kopi's flight mode. The left thumb has a stick, which comes to wherever the thumb lands.
 * Under the right are buttons, each standing for the key named in its data-key, so a thumb and a keyboard always do the same thing.
 * They are on screen from the first touch, and gone once a mouse or a flying key takes over.
 */
export function createTouch({ down, up, swap }) {
  const zone = document.getElementById('stick'), ring = zone.firstElementChild, knob = ring.firstElementChild, held = new Map(), s = { on: false, x: 0, y: 0 }; // held: finger to the button it is on
  let finger = null, home = null, cx = 0, cy = 0; const at = (x, y) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;

  // The ring keeps clear of the screen's edges, and follows a thumb that wanders.
  const settle = () => { cx = Math.max(cx, home.x - home.w * 0.15); cy = Math.min(cy, home.y + home.w * 0.15); ring.style.transform = at(cx - home.x, cy - home.y); };
  const aim = (e) => {
    const reach = home.w * 0.4, far = reach * 1.4; let dx = e.clientX - cx, dy = e.clientY - cy, l = Math.hypot(dx, dy);
    if (l > far) { cx += dx * (1 - far / l); cy += dy * (1 - far / l); settle(); dx = e.clientX - cx; dy = e.clientY - cy; l = Math.hypot(dx, dy); }
    Object.assign(s, lean(dx, dy, reach)); const k = Math.min(1, reach / (l || 1)); knob.style.transform = at(dx * k, dy * k);
  };
  const rest = () => { finger = null; s.x = s.y = 0; zone.classList.remove('down'); ring.style.transform = knob.style.transform = ''; };
  const take = (e) => { rest(); const z = zone.getBoundingClientRect(), w = ring.offsetWidth; home = { x: z.left + ring.offsetLeft + w / 2, y: z.top + ring.offsetTop + w / 2, w }; zone.classList.add('down'); finger = e.pointerId; cx = e.clientX; cy = e.clientY; settle(); aim(e); };

  const lift = (id) => { const b = held.get(id); if (!b) return; held.delete(id); if ([...held.values()].includes(b)) return; b.classList.remove('down'); up(b.dataset.key); };
  const push = (id, b) => { held.set(id, b); b.classList.add('down'); down(b.dataset.key); };
  /** Drop everything: the screen changed under the player's thumbs. */
  s.letGo = () => { for (const id of [...held.keys()]) lift(id); rest(); };
  s.show = (on) => { if (s.on === on) return; s.on = on; document.body.classList.toggle('touch', on); s.letGo(); swap(on); };

  // Pointer events rather than clicks: a browser sends no click for a second finger while the first is still down.
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { s.show(false); return; } s.show(true); const b = e.target.closest?.('#touch [data-key]'); if (b) push(e.pointerId, b); else if (zone.contains(e.target)) take(e); }, true);
  addEventListener('pointermove', (e) => { if (e.pointerId === finger) { aim(e); return; } if (!held.get(e.pointerId)?.closest('.pad')) return; const b = document.elementFromPoint(e.clientX, e.clientY)?.closest('.pad [data-key]'); if (b && b !== held.get(e.pointerId)) { lift(e.pointerId); push(e.pointerId, b); } }); // a thumb can slide from one button to the next
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (e.pointerId === finger) rest(); lift(e.pointerId); });
  addEventListener('touchstart', (e) => { if (e.cancelable && e.target.closest?.('#touch, #view')) e.preventDefault(); }, { passive: false }); // no zooming, text loupe or stray click in mid-flight
  for (const b of document.querySelectorAll('#touch .corner [data-key]')) b.addEventListener('click', (e) => { if (!e.detail) { down(b.dataset.key); up(b.dataset.key); } }); // from a screen reader or a switch
  addEventListener('orientationchange', s.letGo); return s;
}

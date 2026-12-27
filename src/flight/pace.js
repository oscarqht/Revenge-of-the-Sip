const SLOW = 19, BATCH = 40;

/** Picks a resolution the machine can keep up with: it starts at `top` and steps down as far as `floor` while frames run slow. */
export class Pace {
  constructor(top, floor = 0.7) { this.top = this.scale = top; this.floor = floor; this.sum = this.n = this.was = this.idle = 0; this.cut = this.settled = false; this.fps = 0; }
  /** Add one frame time in milliseconds. Returns true when the scale has changed. */
  add(ms) {
    this.sum += ms; if (++this.n < BATCH) return false; const mean = this.sum / this.n, old = this.scale; this.sum = this.n = 0; this.fps = 1000 / mean; if (mean <= SLOW || this.settled) return false;
    // Fewer pixels help only when pixels are what is slow. After three cuts in a row that change nothing, something else is
    // holding the pace, such as the browser's energy saver, so the sharp picture comes back for good.
    if (this.cut) this.idle = mean > this.was * 0.95 ? this.idle + 1 : 0; this.was = mean; this.cut = false;
    if (this.idle > 2) { this.settled = true; this.scale = this.top; } else if (this.scale > this.floor) { this.scale = Math.max(this.floor, this.scale * 0.88); this.cut = true; }
    return this.scale !== old;
  }
}

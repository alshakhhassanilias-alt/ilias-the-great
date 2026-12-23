// Frame pacing: steady simulation time, GPU timing, and automatic quality that settles instead of hunting.
import { gl, caps } from './gl.js';
export class Pace {
  constructor(r) { this.r = r; this.q = r.q; this.top = r.q.scale; this.lv = 0; this.ceil = -1; this.ceilT = 0; this.sd = 1 / 60; this.debt = 0; this.hist = new Float32Array(48); this.n = 0; this.hold = 1.2; this.gpu = 0; this.qs = []; this.vs = 16.7; this.good = 0; this.crawl = 0; this.auto = true; this.steps = this.table(); this.hit = 0; }
  // every step costs less than the one before: resolution first, then distance and effects
  table() { const t = this.top, m = Math.min(t, this.q.min || .5), L = [], S = s => Math.max(m, t * s); L.push([t, 0], [S(.9), 0], [S(.8), 1], [S(.72), 1], [S(.66), 2], [S(.6), 2], [m, 3], [m * .88, 3], [m * .78, 4], [m * .66, 4]); return L; }
  // evens out display jitter without letting game time drift from real time
  step(ms) { const raw = Math.min(.12, ms / 1000); this.sd += (raw - this.sd) * (raw > this.sd * 1.8 ? .6 : .18); this.debt += raw - this.sd; if (Math.abs(this.debt) > .1) this.debt = 0; const c = Math.max(-.12 * this.sd, Math.min(.12 * this.sd, this.debt * .2)); this.debt -= c; return Math.max(.001, this.sd + c); }
  begin() { const t = caps.timer; if (!t) return; for (let i = 0; i < this.qs.length; i++) { const q = this.qs[i]; if (q.on && gl.getQueryParameter(q.q, gl.QUERY_RESULT_AVAILABLE)) { q.on = 0; if (!gl.getParameter(t.GPU_DISJOINT_EXT)) { const ms = gl.getQueryParameter(q.q, gl.QUERY_RESULT) / 1e6; if (ms > 0 && ms < 500) this.gpu += (ms - this.gpu) * (this.gpu ? .12 : 1); } } } let q = this.qs.find(q => !q.on); if (!q) { if (this.qs.length > 5) return; this.qs.push(q = { q: gl.createQuery(), on: 0 }); } gl.beginQuery(t.TIME_ELAPSED_EXT, q.q); this.cur = q; }
  end() { if (!this.cur) return; gl.endQuery(caps.timer.TIME_ELAPSED_EXT); this.cur.on = 1; this.cur = null; }
  apply(lv) { this.lv = Math.max(0, Math.min(this.steps.length - 1, lv)); const [s, e] = this.steps[this.lv]; this.q.scale = s; this.r.setEco(e); this.n = 0; this.hold = .7; this.good = 0; this.gpu = 0; }
  // called once per displayed frame with the measured interval and the script time of the frame
  tick(ms, cpu) {
    const dt = ms / 1000; if (!this.auto) return; if (ms > 400) { /* one is a hitch, several in a row is a machine far below this level */ this.n = 0; if (++this.crawl > 2 && this.lv < this.steps.length - 1) this.apply(this.steps.length - 1); return; } this.crawl = 0; this.ceilT -= dt; if ((this.hold -= dt) > 0) { this.n = 0; return; } this.cpu = (this.cpu ?? cpu) + (cpu - (this.cpu ?? cpu)) * .1; this.hist[this.n++] = ms; if (this.n < this.hist.length && !(this.n >= 14 && this.sd > .045)) return;
    const h = this.hist.slice(0, this.n).sort(), med = h[h.length >> 1], hi = h[h.length * .85 | 0]; this.n = 0; this.vs = Math.min(this.vs, Math.max(6.5, h[2])); const tgt = 1000 / 60, L = this.steps.length - 1; this.med = med;
    if (med > tgt * 1.22 || hi > tgt * 2.1) { // too slow: jump as far as the measurement says is needed
      if (this.cpu > med * .8 && this.gpu && this.gpu < med * .5 && this.lv > 5) return; const k = med / tgt; if (this.up) { this.ceil = this.lv; this.ceilT = 45 * ++this.hit; this.up = 0; } if (this.lv < L) this.apply(this.lv + (k > 2.6 ? 4 : k > 1.8 ? 3 : k > 1.4 ? 2 : 1)); return; }
    if (this.up) this.up--; const room = this.gpu ? this.gpu < tgt * .62 : med < tgt * 1.06; this.good = room ? this.good + 1 : 0; if (this.lv > 0 && this.good > (this.gpu ? 4 : 9) && (this.lv - 1 > this.ceil || this.ceilT <= 0)) { this.apply(this.lv - 1); this.up = 3; }
  }
}

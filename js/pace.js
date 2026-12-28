// Frame pacing: steady simulation time, GPU timing, and automatic quality that never trades away a sharp picture.
import { gl, caps } from './gl.js';
export class Pace {
  constructor(r) { this.r = r; this.q = r.q; this.lv = 0; this.sd = 1 / 60; this.debt = 0; this.hist = new Float32Array(60); this.n = 0; this.hold = 2; this.gpu = 0; this.qs = []; this.good = 0; this.crawl = 0; this.auto = true; this.steps = this.table(); this.ceil = -1; this.ceilT = 0; this.hit = 0; this.lock = 0; this.from = null; this.up = 0; this.cpu = 0; this.load = 0; this.busy = 0; this.calmT = 0; this.per = 1; }
  // The picture is rebuilt at screen size whatever the drawing size, so drawing size goes together with effects and distance.
  // Steps are shares of the preset's own size; the two end steps are only for machines that draw without a graphics card.
  table() { const b = this.b0 ??= this.q.scale, m = Math.max(.46, b * (this.q.min || .7)), k = f => Math.max(m, b * f), L = [[b, 0], [k(.93), 1], [k(.86), 1], [k(.86), 2], [k(.78), 3], [k(.7), 3], [m, 4]]; this.soft = L.length; return [...L, [Math.min(m, .42), 4], [Math.min(m, .34), 4]]; }
  // evens out display jitter without letting game time drift from real time
  // Even steps for the eye, however unevenly the frames come. What a slow frame leaves over is made up in small shares of the
  // next ones, so the clock of the game never runs ahead of the real one: speech is real time, and a fast clock talks over itself.
  step(ms) { const raw = Math.min(.12, ms / 1000); this.sd += (Math.min(raw, this.sd * 2.5) - this.sd) * .1; this.debt += raw; const l = .2 * this.sd, o = Math.max(.001, Math.min(this.debt + .04, this.sd + Math.max(-l, Math.min(l, (this.debt - this.sd) * .08)))); this.debt = Math.min(.12, this.debt - o); return o; }
  begin() { const t = caps.timer; if (!t) return; for (let i = 0; i < this.qs.length; i++) { const q = this.qs[i]; if (q.on && gl.getQueryParameter(q.q, gl.QUERY_RESULT_AVAILABLE)) { q.on = 0; if (!gl.getParameter(t.GPU_DISJOINT_EXT)) { const ms = gl.getQueryParameter(q.q, gl.QUERY_RESULT) / 1e6; if (ms > 0 && ms < 500) this.gpu += (ms - this.gpu) * (this.gpu ? .12 : 1); } } } let q = this.qs.find(q => !q.on); if (!q) { if (this.qs.length > 5) return; this.qs.push(q = { q: gl.createQuery(), on: 0 }); } gl.beginQuery(t.TIME_ELAPSED_EXT, q.q); this.cur = q; }
  end() { if (!this.cur) return; gl.endQuery(caps.timer.TIME_ELAPSED_EXT); this.cur.on = 1; this.cur = null; }
  apply(lv) { this.lv = Math.max(0, Math.min(this.steps.length - 1, lv)); const [s, e] = this.steps[this.lv]; this.q.scale = s; this.r.setEco(e); this.n = 0; this.hold = 1.2; this.good = 0; this.gpu = 0; }
  // the processor side: when the game code itself eats the frame, fewer people and cars are kept up, a step at a time
  work(ms, dt) { this.cpu += (Math.min(ms, 60) - this.cpu) * .03; const c = this.cpu / this.per; this.busy = c > 11 ? this.busy + dt : 0; this.calmT = c < 6 ? this.calmT + dt : 0; let n = this.load; if (this.busy > 3 && n < 3) n++; else if (this.calmT > 25 && n > 0) n--; if (n !== this.load) { this.load = n; this.busy = this.calmT = 0; this.onload?.([1, .8, .62, .48][n]); } }
  // called once per displayed frame with the measured interval and the script time of the frame
  tick(ms, cpu) {
    const dt = ms / 1000; if (!this.auto) return; if (ms < 400) this.work(cpu, dt);
    if (ms > 400) { this.n = 0; if (++this.crawl > 5 && this.lv < this.steps.length - 1) { this.crawl = 0; this.apply(Math.max(this.soft, this.lv + 1)); } return; } this.crawl = 0; // one slow frame is a hitch, six in a row is a machine without a graphics card
    this.ceilT -= dt; this.lock -= dt; if ((this.hold -= dt) > 0) { this.n = 0; return; } this.hist[this.n++] = ms / this.per; /* a limit of 30 frames allows twice the time for each */ if (this.n < this.hist.length && !(this.n >= 20 && this.sd > .06)) return;
    const h = this.hist.slice(0, this.n).sort(), mid = h[h.length >> 1]; this.n = 0;
    // a display that waits for the next refresh shows trouble as every third or fourth frame arriving late, not as a slower middle frame: those count too.
    // Lateness is only blamed on the graphics chip when its own clock, or the lack of script work, says so
    let late = 0; for (const x of h) if (x > mid * 1.55) late++; late /= h.length; const mean = h.reduce((a, b) => a + b, 0) / h.length, G = this.gpu / this.per, med = late > .055 && (G ? G > 11.5 : this.cpu / this.per < 9) || G > 15.2 && mean > 17.4 ? Math.max(mean, 21, G) : mid; this.med = med; this.late = late;
    if (this.from) { // did the last step help? A capped browser or a busy computer gets its picture back
      const f = this.from; this.from = null; if ((G && f.gpu ? G > f.gpu * .97 : med > f.med * .93) && med < 60) { this.apply(f.lv); this.lock = 60; return; } }
    if (this.lv !== this.kept && med <= 20.5) { this.kept = this.lv; this.keep?.(this.lv); } const next = this.steps[this.lv + 1], lim = !next ? 1e9 : this.lv + 1 >= this.soft ? 90 : 20.5;
    if (med > lim) { if (this.lock > 0) return; if (this.up) { this.ceil = this.lv; this.ceilT = 60 * ++this.hit; this.up = 0; } const L = med < 90 ? this.soft - 1 : this.steps.length - 1, to = Math.min(L, this.lv + (med > 34 ? 3 : med > 25 ? 2 : 1)); if (to > this.lv) { this.from = { lv: this.lv, med, gpu: G }; this.apply(to); } return; }
    if (this.up) this.up--; const room = late < .06 && (G ? G < 9.5 : med < 17.6); this.good = room ? this.good + 1 : 0; if (this.lv > 0 && this.good > (this.gpu ? 3 : 7) && (this.lv - 1 > this.ceil || this.ceilT <= 0)) { this.apply(this.lv - 1); this.up = 3; }
  }
}

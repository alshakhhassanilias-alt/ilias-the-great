// Recorded sounds of the city and of people without words. Everything here replaces a made-up sound in audio.js; when a file is not there
// (yet), the old sound plays instead.
import { WORLD } from './worldsnd.js'; import { PEOPLE } from './peoplesnd.js';
const R = Math.random, cl = (x, a, b) => Math.max(a, Math.min(b, x));
export function foley(Audio) {
  const A = Audio.prototype, old = {};
  for (const k of ['crash', 'thud', 'grunt', 'scream', 'door', 'horn', 'bell', 'alarm', 'step', 'splash', 'flap', 'coo', 'caw', 'meow', 'purr', 'knock', 'shutter', 'whoosh', 'cash', 'ring', 'engineOn', 'engineOff', 'flesh', 'boom']) old[k] = A[k];
  const put = (k, f) => { A[k] = function (...a) { return this.on && this.wb && f.apply(this, a) !== false ? undefined : old[k]?.apply(this, a); }; };
  A.foleyBank = async function () {
    if (this.fb) return; this.fb = 1; const get = async f => { for (let i = 0; i < 3; i++) try { const r = await fetch('assets/' + f + '.ogg'); if (r.ok) return await this.c.decodeAudioData(await r.arrayBuffer()); } catch { await new Promise(q => setTimeout(q, 800)); } return null; };
    get('people').then(b => this.hb = b); get('bullets').then(b => this.bulb = b); this.wb = await get('world'); if (this.wb) this.beds();
  };
  const one = function (B, T, n, out, gain = 1, rate = 1, delay = 0, i) {
    const L = T[n]; if (!L || !B) return null; const q = this.wl ??= {}; if (i === undefined) { i = L.length > 1 ? (q[n] = ((q[n] ?? (R() * L.length | 0)) + 1 + (R() * (L.length - 1) | 0)) % L.length) : 0; } const [t, d] = L[i % L.length], c = this.c, b = c.createBufferSource(), g = c.createGain(); b.buffer = B; b.playbackRate.value = rate; g.gain.value = gain; b.connect(g); g.connect(out); b.start(c.currentTime + delay, t, d); b.onended = () => g.disconnect(); return { s: b, g, d: d / rate, stop: () => { g.gain.setTargetAtTime(0, c.currentTime, .05); try { b.stop(c.currentTime + .3); } catch { } } };
  };
  /* a round going past your ear, and one that glances off something hard: recordings of real ones */
  const BUL = { by: [[0, .08]], ric: [[.18, .55], [.83, .62], [1.55, .56], [2.21, .65]] };
  A.bullet = function (n, o, gain = 1, delay = 0) { if (!this.on || !this.bulb || this.c.currentTime - (this.bulT || -1) < .055) return; const out = this.at(o, n === 'by' ? 3 : 9, n === 'by' ? 12 : 70); if (!out) return; this.bulT = this.c.currentTime; one.call(this, this.bulb, BUL, n, out, gain, n === 'by' ? .75 + R() * .6 : .85 + R() * .35, delay); };
  A.world = function (n, out, gain, rate, delay, i) { return one.call(this, this.wb, WORLD, n, out || this.fx, gain, rate, delay, i); };
  A.near = function (n, o, gain = 1, ref = 8, far = 90, rate = 1, delay = 0) { if (!this.on || !this.wb) return null; const out = this.at(o, ref, far); return out ? this.world(n, out, gain, rate, delay) : null; };
  // a person: everybody keeps one pitch
  A.human = function (n, o, gain = 1, ref = 7, far = 80, delay = 0) { if (!this.on || !this.hb) return null; const f = o.f && PEOPLE[n + 'F'] ? 'F' : '', out = this.at(o, ref, far); if (!out) return null; return one.call(this, this.hb, PEOPLE, n + f, out, gain, (o.vr ??= .92 + R() * .16) * (.97 + R() * .06), delay); };
  // a loop from the world file with the same handles as Audio.loop, plus its own level K
  A.wloop = function (n, k = 1, out = this.fx) { const c = this.c, [t, d] = WORLD[n][0], s = c.createBufferSource(), F = c.createBiquadFilter(), G = c.createGain(), K = c.createGain(); s.buffer = this.wb; s.loop = true; s.loopStart = t; s.loopEnd = t + d; F.type = 'lowpass'; F.frequency.value = 20000; G.gain.value = 0; K.gain.value = k; s.connect(F); F.connect(G); G.connect(K); K.connect(out); s.start(0, t + R() * d * .9); return { s, F, G, K }; };
  A.beds = function () {  // the standing sounds: city, rain, wind, tyres, siren
    const swap = (k, n, m) => { const o = this[k], w = this.wloop(n, m); if (o) { w.G.gain.value = o.G.gain.value; o.G.disconnect(); try { o.s.stop(); } catch { } } this[k] = Object.assign(w, { F: { frequency: this.c.createGain().gain }, rec: 1 }); return this[k]; };
    swap('city', 'city', 1.35); swap('rain', 'rain', 2.6); swap('wind', 'wind', 1.3); swap('skid', 'skid', .62);
    this.wetb = this.wloop('wetcity', 1); this.inb = this.wloop('rainin', 1); const w = this.wloop('siren', 2.1); this.sir = { o: { frequency: {} }, G: w.G, s: w.s }; if (this.hv) { this.hv.G.disconnect(); this.hv = null; }
  };
  A.bedsUp = function (dt) {  // called every frame after update()
    if (!this.wetb) return; const g = this.g, w = g.r.w, v = g.player.veh, near = g.traffic.cars.length / Math.max(1, g.preset.cars), ins = v && v.k !== 'heli' && g.player.cam.mode === 2;
    this.set(this.wetb.G.gain, w.wet > .45 ? .5 * near * cl((w.wet - .45) * 3, 0, 1) : 0, .6); this.set(this.inb.G.gain, ins ? w.rain * 1.4 : 0, .3);
    if (v && this.skid.s) this.set(this.skid.s.playbackRate, cl(.8 + Math.abs(v.u || 0) * .012 + (v.slip || 0) * .12, .7, 1.35), .08);
    for (const q of this.hh || []) if (q.h && this.c.currentTime > q.hu) { q.h.G.gain.setTargetAtTime(0, this.c.currentTime, .02); const s = q.h.s; setTimeout(() => s.stop(), 200); q.h = null; this.hh = this.hh.filter(x => x.h); }
  };
  // ---- things
  put('crash', function (o, k) { const out = this.at(o, 14 + 10 * Math.min(1, k)); if (!out) return; k = Math.min(1, k); const now = this.c.currentTime; if (now < (this.crT || 0) && k <= this.crK) return; this.crT = now + .12; this.crK = k; if (k > .42) { this.world('crash', out, .5 + k * .75, .92 + R() * .2); if (k > .62) this.world('pane', out, .3 + k * .4, .85 + R() * .3, .05 + R() * .08); if (R() < .6) this.world('bump', out, .5, .7 + R() * .2, .28 + R() * .3); this.tone(out, 'sine', 74, 30, .28, .7 * k); } else { this.world('bump', out, .22 + k * 1.5, .85 + R() * .35); this.tone(out, 'sine', 95, 42, .1, k); } });
  put('thud', function (o, k) { const out = this.at(o); if (!out) return; this.world('fall', out, Math.min(1.1, .85 * k), .9 + R() * .2); });
  put('flesh', function (o) { const out = this.at(o, 9, 80); if (out) this.world('heavy', out, .7, 1.1 + R() * .25); });
  A.punch = function (o, k = 1) { if (!this.on) return; const out = this.at(o, 9, 80); if (!out) return; if (!this.wb) { old.flesh.call(this, o); return; } this.world(k > 1.2 ? 'heavy' : 'punch', out, Math.min(1.25, .85 * k), .92 + R() * .18); if (R() < .45) this.world('slap', out, .35, .9 + R() * .3, .004); };
  put('door', function (o, open) { const out = this.at(o, 6, 70); if (!out) return; this.world(open ? 'dopen' : 'dclose', out, open ? .6 : .8, .94 + R() * .12); });
  put('horn', function (v, held) {
    const now = this.c.currentTime, big = v.loud || v.k === 'truck' || v.k === 'bus';
    if (held) { v.hu = now + .16; if (v.h) return; const out = this.at(v, big ? 26 : 16, 300); if (!out) return; v.h = this.wloop('hornl', big ? 1.5 : 1.1, out); v.h.s.playbackRate.value = big ? .62 : v.hr ??= .88 + R() * .26; v.h.G.gain.value = 1; (this.hh ??= []).push(v); return; }
    if (v.hornT > now) return; const out = this.at(v, big ? 24 : 15, big ? 300 : 200); v.hornT = now + .5; if (!out) return; v.hr ??= (/vaz|niva|volga/.test(v.k) ? 1.02 : .9) + R() * .16; v.hi ??= R() * 8 | 0; if (big) this.world('hornbig', out, .8, .9 + v.hr * .1); else if (R() < .55) { this.world('toot', out, .7, v.hr, 0, v.hi); if (R() < .4) this.world('toot', out, .7, v.hr, .34 + R() * .1, v.hi); } else { this.world('horn', out, .7, v.hr, 0, v.hi); v.hornT = now + 1; }
  });
  put('bell', function (v) { const now = this.c.currentTime; if (v.hornT > now) return; v.hornT = now + 1.6; const o = this.at(v, 18); if (o) this.world('tbell', o, 1.1); });
  put('alarm', function (v) { const o = this.at(v, 16); if (!o || R() > .5) return; this.world('alarm', o, .6); });
  put('step', function (k, s) { const w = this.g.r.w, P = this.g.player; if (s === 5) this.world('icestep', this.fx, .4 * k, .92 + R() * .2); else if (w.snow > .4 && !this.g.rooms?.cur) this.world('snow', this.fx, .34 * k, .92 + R() * .2); else { this.world('step', this.fx, .2 * k, .88 + R() * .26); if (w.wet > .5 && !this.g.rooms?.cur) this.noise(this.fx, .08, 2600, 900, .035 * k, 'bandpass', .8); } });
  put('splash', function () { this.world('splash', this.fx, .7, .92 + R() * .16); });
  put('flap', function (o, n = 6) { const out = this.at(o, 7, 90); if (!out) return; this.world('flap', out, .5 + Math.min(.5, n * .05), .92 + R() * .2); if (n > 6) this.world('flap', out, .5, .9 + R() * .2, .12); });
  put('coo', function (o) { return !!this.near('coo', o, .55, 4, 40, .95 + R() * .1); }); put('caw', function (o) { this.near('caw', o, .8, 12, 200, .94 + R() * .12); });
  put('meow', function (o) { this.near('meow', o, .7, 5, 45, o.mr ??= .9 + R() * .25); });
  put('purr', function (o) { const out = this.at(o, 3, 14); if (!out) return; const w = this.wloop('purr', 1.6, out); w.G.gain.setTargetAtTime(1, this.c.currentTime, .1); w.G.gain.setTargetAtTime(0, this.c.currentTime + 3.6, .4); w.s.stop(this.c.currentTime + 5.5); });
  put('knock', function () { this.world('knock', this.fx, .9); }); put('shutter', function () { this.world('cam', this.fx, .7); });
  put('whoosh', function (o) { const out = o ? this.at(o, 5, 40) : this.fx; if (out) this.world('swish', out, .45, .85 + R() * .3); }); put('cash', function () { this.world('cash', this.fx, .5); });
  put('ring', function () { this.world('buzz', this.fx, .5, 1, 0, 0); this.world('buzz', this.fx, .5, 1, 1.1, 0); const o = this.fx; for (const t of [0, .14, .28, .42, 1.1, 1.24, 1.38, 1.52]) this.tone(o, 'sine', 1318, 1318, .13, .1, t); });
  // ---- people
  A.grunt = function (o, k = 1) { if (!this.on || (this.gr || 0) > this.c.currentTime) return; this.gr = this.c.currentTime + .12; if (!this.hb) return old.grunt.call(this, o, k); if ((o.gt || 0) > this.c.currentTime) return; o.gt = this.c.currentTime + .35; this.human('pain', o, Math.min(1, .45 + .3 * k)); };
  A.scream = function (o) { if (!this.on || this.scT > this.c.currentTime) return; if (!this.hb) return old.scream.call(this, o); this.scT = this.c.currentTime + .9; this.human('scream', o, .8, 12, 160); };
  A.dies = function (o) { if (!this.on || !this.hb || (this.dyT || 0) > this.c.currentTime) return; this.dyT = this.c.currentTime + .25; this.human('die', o, .8, 10, 110); };
  A.effort = function (o) { if (!this.on || !this.hb || (o.et || 0) > this.c.currentTime) return; o.et = this.c.currentTime + .9; this.human('hit', o, .45); };
  // ---- the engine: three recordings of one car (idling, at 2,000 and at 2,500 a minute), mixed and pitched by the revs
  A.engineOn = function (v) {
    if (!this.on) return; if (!this.wb) return old.engineOn.call(this, v); this.engineOff(); const c = this.c, G = c.createGain(), F = c.createBiquadFilter(), heli = v.k === 'heli', big = v.spec.mass > 3000, hot = v.spec.pw > 6; G.gain.value = 0; F.type = 'lowpass'; F.frequency.value = 900; F.connect(G); G.connect(this.fx);
    const L = (heli ? [['heli', 1]] : big ? [[v.k === 'tank' ? 'tankeng' : 'diesel', 0], ['mid', 67], ['high', 85]] : [[hot ? 'v8' : 'idle', hot ? 62.4 : 27.9], ['mid', 67], ['high', 85]]).map(([n, f]) => { const w = this.wloop(n, 1, F); return [w.s, f, w.G]; }); L[0][2].gain.value = heli ? 1 : 0; this.eng = { G, F, O: L, v, heli, big, hot, t: 0, up: heli ? null : 1, p: .2 };
    if (!heli) { const cold = (v.lit || 0) + 60 < this.g.time || !v.lit; if (cold) { this.world(big ? 'startd' : 'start', this.fx, .55, big ? .92 : .96 + R() * .1); this.eng.t = -1.1; } v.lit = this.g.time || 1; } else this.eng.lfo = { frequency: {}, stop() { } };
  };
  A.engineUp = function (dt) {
    const e = this.eng, V = e.v, rp = cl(V.rpm || .2, .16, 1), g = this.g, inp = g.player.g.input, load = inp?.y > 0 ? 1 : .45; e.t += dt; e.l = (e.l ?? .5) + (load - (e.l ?? .5)) * Math.min(1, dt * 7); V.lit = g.time;
    const f = (27 + (rp - .16) / .84 * (e.hot ? 150 : 128)) * (e.big ? .62 : 1) * (1 + Math.sin(g.time * 31) * .004), idle = cl((50 - f) / 16, 0, 1), hi = cl((f - 70) / 26, 0, 1), mid = Math.max(0, 1 - idle - hi), S = [e.big ? .85 : idle, mid * (e.big ? .55 : 1), hi * (e.big ? .5 : 1)];
    e.O.forEach(([s, b, G], i) => { this.set(s.playbackRate, e.big && !i ? .62 + rp * .75 : cl(f / b, .5, 2.4), .03); this.set(G.gain, Math.sqrt(S[i]), .05); });
    const ins = g.player.cam.mode === 2; this.set(e.F.frequency, (420 + rp * 3600 * (.35 + .65 * e.l) + (e.hot ? 900 : 0)) * (ins ? .55 : 1), .06); this.set(e.G.gain, V.hp > 0 && e.t > 0 ? (.42 + rp * .55) * (.55 + .45 * e.l) * (e.hot ? 1.2 : 1) * (ins ? .8 : 1) : 0, e.t < .5 ? .25 : .05);
  };
  A.engineOff = function () { const e = this.eng; if (!e) return; this.eng = null; this.set(e.G.gain, 0, .12); setTimeout(() => { e.O.forEach(([o]) => { try { o.stop(); } catch { } }); e.lfo?.stop(); e.G.disconnect(); }, 700); };
}

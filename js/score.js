// Music: real recordings by real musicians (credits.js names them all). The radio stations keep playing whether anybody listens
// or not, and a score follows what happens: chases, fights, sneaking, scenes, and quiet walks through the city.
import { TRACKS } from './tracks.js';
import { CUES } from './story/cues.js';
import { hyp } from './nav.js';
import { load, store } from './store.js';
const R = Math.random, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const BY = {}; for (const t of TRACKS) for (const k of t.in) (BY[k] ??= []).push(t);
export const ID = Object.fromEntries(TRACKS.map(t => [t.id, t]));
export const STATIONS = [{ n: 'Радио выкл.', s: '' },
{ n: 'Дворовый Бит 88.3', s: 'Phonk and trap', k: 'phonk' },
{ n: 'Подвал 97.7', s: 'Drum and bass, techno', k: 'bass' },
{ n: 'Гараж 91.2', s: 'Rock and metal', k: 'rock' },
{ n: 'Район FM 103.1', s: 'Russian rap', k: 'rap' },
{ n: 'Кольцо 101.4', s: 'Night synthwave', k: 'synth' },
{ n: 'Хит Садовое 99.9', s: 'Russian pop and dance', k: 'pop' },
{ n: 'Гармонь FM 95.0', s: 'Accordions, balalaikas and classics', k: 'folk' },
{ n: 'Ночной эфир 107.3', s: 'Lo-fi and jazz', k: 'chill' }].filter(s => !s.k || BY[s.k]?.length);
const shuffle = L => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0;[L[i], L[j]] = [L[j], L[i]]; } return L; };

// ---------- one track at a time, streamed from memory ----------
class Store { // the files in use; a song is a couple of megabytes, so only a few are held
  constructor(base) { this.base = base; this.m = new Map(); this.bad = 0; }
  get(t) {
    let p = this.m.get(t.id); if (p) { this.m.delete(t.id); this.m.set(t.id, p); return p; }
    p = (async () => { for (let i = 0; i < 3; i++) { try { const r = await fetch(this.base + 'music/' + t.id + '.ogg'); if (r.ok) { const b = await r.arrayBuffer(); return { b, url: URL.createObjectURL(new Blob([b], { type: 'audio/ogg' })) }; } } catch { } await new Promise(f => setTimeout(f, 500 * (i + 1))); } this.m.delete(t.id); return null; })();
    this.m.set(t.id, p); if (this.m.size > 7) { const [k, q] = this.m.entries().next().value; this.m.delete(k); q.then(f => f && setTimeout(() => URL.revokeObjectURL(f.url), 60000)); } return p;
  }
}
class Deck {
  constructor(c, out, S) { this.c = c; this.S = S; this.n = 0; this.on = 0; this.t = null; const G = this.G = c.createGain(); G.gain.value = 0; G.connect(out); }
  ramp(v, s) { const p = this.G.gain, t = this.c.currentTime; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(v, t + Math.max(.02, s)); }
  async play(t, from = 0, fade = .5, vol = 1) {
    const my = ++this.n; this.t = t; this.on = 1; this.vol = vol; this.from = from; this.at = this.c.currentTime; const f = await this.S.get(t); if (my !== this.n) return false; if (!f) { this.on = 0; return false; }
    from = clamp(this.from + (this.clock ? this.c.currentTime - this.at : 0), 0, t.d - 1); this.halt(); let ok = 0;
    if (!this.S.bad) { try { ok = await this.media(f.url, from, my); } catch { this.S.bad = 1; } if (my !== this.n) return false; }
    if (!ok) { try { const b = await this.c.decodeAudioData(f.b.slice(0)); if (my !== this.n) return false; const s = this.s = this.c.createBufferSource(); s.buffer = b; s.connect(this.G); s.start(0, from); } catch { this.on = 0; return false; } }
    this.p0 = from; this.at = this.c.currentTime; this.G.gain.cancelScheduledValues(0); this.G.gain.value = 0; this.ramp(vol, fade); return true;
  }
  media(url, from, my) {
    return new Promise((yes, no) => {
      let e = this.el; if (!e) { e = this.el = document.createElement('audio'); e.preload = 'auto'; this.c.createMediaElementSource(e).connect(this.G); } let done = 0; const fin = (f, v) => { if (!done) { done = 1; e.onerror = e.onloadedmetadata = null; f(v); } };
      e.onerror = () => fin(no); e.onloadedmetadata = () => { if (my !== this.n) return fin(yes, 2); if (from > .05) e.currentTime = from; e.play().then(() => fin(yes, 1), x => fin(x?.name === 'AbortError' ? yes : no, 2)); }; e.src = url; setTimeout(() => fin(yes, 0), 12000); /* a slow start is no proof that the player can't do it */
    });
  }
  get pos() { return this.el && !this.s && !this.el.paused ? this.el.currentTime : this.p0 === undefined ? 0 : this.p0 + this.c.currentTime - this.at; }
  get left() { return this.t && this.p0 !== undefined ? this.t.d - this.pos : 99; }
  halt() { this.p0 = undefined; if (this.s) { try { this.s.stop(); } catch { } this.s.disconnect(); this.s = null; } if (this.el && !this.el.paused) this.el.pause(); }
  stop(fade = .5) { if (!this.on) return; const my = ++this.n; this.on = 0; this.ramp(0, fade); setTimeout(() => { if (my === this.n) this.halt(); }, fade * 1000 + 80); }
  level(v, s = .4) { if (this.on && v !== this.vol) { this.vol = v; this.ramp(v, s); } }
  hold(h) { if (!this.el || this.s) return; if (h) { this.held = !this.el.paused; this.el.pause(); } else if (this.held) { this.held = 0; this.el.play().catch(() => { }); } }
}
class Pair { // two decks, so that one song can run into the next
  constructor(c, out, S) { this.D = [new Deck(c, out, S), new Deck(c, out, S)]; this.i = 0; } get d() { return this.D[this.i]; }
  play(t, from, fade, vol, out = fade) { this.d.stop(out); this.i ^= 1; return this.d.play(t, from, fade, vol); }
  stop(f) { this.D[0].stop(f); this.D[1].stop(f); } hold(h) { this.D[0].hold(h); this.D[1].hold(h); }
}

// ---------- radio ----------
export class Radio {
  constructor(a, S) { this.a = a; const c = a.c; this.out = c.createGain(); this.out.gain.value = 0; this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 16000; this.out.connect(this.lp); this.lp.connect(a.mu); this.P = new Pair(c, this.out, S); this.S = S; const k = load('sadovoye-radio', s => s && typeof s.k === 'string'); this.fav = STATIONS.findIndex(s => s.k === k?.k); this.st = 0; this.q = {}; }
  // every station is on the air all the time: what plays is a matter of the clock
  air(st = this.st) {
    const s = STATIONS[st], now = this.a.c.currentTime; if (!s?.k) return null; let q = this.q[st]; if (!q) { const L = shuffle(BY[s.k]); q = this.q[st] = { L, i: 0, t0: now - (L[0].cue || 0) }; }
    for (; ;) { const t = q.L[q.i], e = t.d - 1.2; if (now - q.t0 < e) return { t, at: now - q.t0 }; q.t0 += e; if (++q.i >= q.L.length) { const last = t; q.L = shuffle(q.L); if (q.L[0] === last && q.L.length > 1) q.L.push(q.L.shift()); q.i = 0; } }
  }
  set(i, quiet) { this.st = i; if (!quiet) { this.fav = i; store('sadovoye-radio', { k: STATIONS[i].k || '' }); if (this.car) this.car.rst = i; if (this.a.on) this.a.noise(this.a.mu, .22, 1200, 4200, .12, 'bandpass', 1.5); } this.now = null; }
  next() { this.set((this.st + 1) % STATIONS.length); return STATIONS[this.st]; }
  label() { const s = STATIONS[this.st], t = this.st && this.air()?.t; return [s.n, t ? `${t.by} · ${t.t}` : s.s]; }
  // other people's cars have their own taste
  tune(v) { if (v === this.car) return; this.car = v; if (!v) return; if (v.rst === undefined) { const k = v.k || '', own = v.role === 'taxi' || v.role === 'own' || v.story, L = /truck|lorry/.test(k) ? ['rock', 'folk'] : /bus|tram/.test(k) ? ['pop', 'folk'] : /vaz|niva|volga|uaz|loaf/.test(k) ? ['rap', 'folk', 'pop', 'phonk'] : v.spec?.pw > 6 ? ['phonk', 'bass'] : ['phonk', 'bass', 'rock', 'rap', 'synth', 'pop', 'chill'], w = L[R() * L.length | 0]; v.rst = own && this.fav >= 0 ? this.fav : Math.max(1, STATIONS.findIndex(s => s.k === w)); } this.set(v.rst, 1); }
  update(play, v, low) { // low: the score has the floor
    const c = this.a.c; if (play) this.tune(v || this.phones || (this.phones = { rst: this.fav > 0 ? this.fav : this.st || 1 })); else this.car = null;
    const on = play && this.st && !low, k = on ? 1 : 0; if (k !== this.was) { this.was = k; const g = this.out.gain, t = c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(k, t, low ? .3 : .16); this.idle = 0; }
    if (!on) { if (this.now && (this.idle += this.a.dt) > 1.4) { this.P.stop(.05); this.now = null; } return; }
    const w = this.air(); if (!w || w.t === this.now) { if (w && w.t.d - w.at < 25) { const q = this.q[this.st], n = q.L[q.i + 1]; if (n) this.S.get(n); } return; }
    const follow = this.now && w.at < 3; this.now = w.t; this.P.d.clock = this.P.D[this.P.i ^ 1].clock = 1; this.P.play(w.t, w.at, follow ? .5 : .25, 1, follow ? 1.2 : .15); if (follow || this.told !== w.t.id) { this.told = w.t.id; this.a.g.ui?.radioName?.(follow ? 0 : 1); }
  }
}

// ---------- score ----------
// how loud, how fast it comes in and how long it takes to leave
const MOOD = { theme: [.9, 1.2, 4], chase: [1, .18, 2.6], race: [1, .18, 2.6], fight: [.95, .15, 2.4], heat: [.85, .5, 3], big: [1, .25, 3], clock: [.85, .3, 1.5], sneak: [.62, 1.4, 2], tense: [.55, 1.6, 2.4], noir: [.5, 2, 3], warm: [.42, 2, 3], sad: [.5, 2, 4], epic: [.9, .8, 3], fun: [.55, .6, 1.6], day: [.34, 4, 5], night: [.36, 4, 5], end: [1, 1, 4] };
const LOUD = new Set(['theme', 'chase', 'race', 'fight', 'heat', 'big', 'clock', 'epic', 'end']);
// what the helpers of story.js mean in music
const ACT = { shake: 'chase', chase: 'chase', escape: 'heat', race: 'race', lean: 'chase', tail: 'sneak', brawl: 'fight', kill: 'fight', waves: 'fight', burn: 'fight', blaze: 'clock', sneak: 'sneak', overhear: 'sneak', dial: 'sneak', dark: 'sneak', countdown: 'clock', quick: 'clock', smooth: 'clock', fly: 'epic', volley: 'chase' };
const RANK = { chase: 5, race: 5, fight: 5, big: 6, heat: 4, clock: 3, epic: 2, sneak: 1 };
// music that belongs to a place, heard in the room and, muffled, at its door
const PLACE = { club: ['bass', .85], bar: ['pop', .3], cafe: ['chill', .3], rest: ['chill', .28], shop: ['pop', .2], clothes: ['pop', .24], garage: ['rock', .2] };
export class Score {
  constructor(a, S) { this.a = a; this.S = S; const c = a.c; this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 18000; this.lp.connect(a.sc); this.P = new Pair(c, this.lp, S); this.rl = c.createBiquadFilter(); this.rl.type = 'lowpass'; this.rl.frequency.value = 9000; this.rl.connect(a.mu); this.Q = new Pair(c, this.rl, S); this.stg = new Deck(c, a.sc, S); this.used = {}; this.t = 0; this.mood = null; this.quiet = 25; this.hush = 0; this.acts = []; this.pin = {}; }
  // the story says what is going on: begin() returns the way to end it
  act(k) { const o = { k: ACT[k] || k }; this.acts.push(o); return () => { const i = this.acts.indexOf(o); if (i >= 0) this.acts.splice(i, 1); }; }
  clear() { this.acts.length = 0; this.force = null; }
  // a mood set by hand, until it is taken back or the time is up
  set(m, s = 1e9) { this.force = m ? { m, t: s } : null; }
  has(m) { return !!BY[m]?.length; }
  // short pieces: passed, failed. The rest makes room
  sting(k) { const L = BY[k]; if (!L) return false; const t = this.choose(k); this.hush = Math.min(t.d, 9); this.P.stop(.25); this.mood = null; this.stg.play(t, t.cue || 0, .02, 1).then(ok => { if (!ok) this.hush = 0; }); return true; }
  choose(m, key) { const L = BY[m], u = this.used[m] ??= []; if (key && this.pin[key]) return ID[this.pin[key]]; const F = L.filter(t => !u.includes(t.id)), t = (F.length ? F : L.filter(q => q.id !== u[u.length - 1]))[R() * (F.length || Math.max(1, L.length - 1)) | 0] || L[0]; if (!F.length) u.length = 0; u.push(t.id); if (key) this.pin[key] = t.id; return t; }
  want() {
    const g = this.a.g, T = g.story, P = g.player; if (this.a.title) return 'theme'; if (!P || P.dead || g.bust) return null; if (this.force) return this.force.m;
    const on = T?.on && T.cur, C = on ? CUES[T.cur.id] : null, base = C ? C.at?.[T.stage] ?? C.m : null; if (T?.ending || T?.failPick) return null;
    if (T?.on && T.scene_) return C?.scene?.[T.stage] ?? (g.rooms?.inside && this.room ? null : base) ?? null;
    let k = null; for (const o of this.acts) if (!k || (RANK[o.k] || 0) > (RANK[k] || 0)) k = o.k; if (on) for (const o of T.tint || []) if (T.tasks?.includes(o.f)) { const q = ACT[o.k]; if (!k || (RANK[q] || 0) > (RANK[k] || 0)) k = q; }
    const s = g.police.stars, H = this.foes(); let keep = 2.2; if (H && (RANK[k] || 0) < 5) { k = H; keep = 7; } /* people come in and out of sight: the song stays */ if (s >= 3) k = 'big'; else if (s > (P.veh ? 1 : 0) && (RANK[k] || 0) < 4) k = 'heat'; /* a single star doesn't take the radio away */
    if (k) { if (this.hold > 0 && this.far && H && RANK[this.last] >= 5) k = this.last; this.last = k; this.far = keep > 3; this.hold = keep; return k; } if (this.hold > 0) return this.last; if (base) return base === '-' ? null : base; return this.stroll();
  }
  // somebody nearby means harm, story or not
  foes() { const g = this.a.g, P = g.player; let n = 0, car = 0; for (const a of g.actors.list) { if (a.team !== 'foe' || a.killed || a.removed) continue; const c = a.seat && a.seat.ai ? 1 : 0; if (!c && !a.alert && a.st !== 'fight' && a.cmd?.k !== 'shoot' && a.cmd?.k !== 'attack') continue; const d = hyp(a.x - P.x, a.z - P.z); if (c ? d < 160 && P.veh : d < 45) { n++; car += c; } } return n ? car * 2 > n ? 'chase' : 'fight' : null; }
  // on foot, with nothing to do: now and then something quiet
  stroll() { const g = this.a.g, P = g.player; if (P.veh || this.room || this.a.phones || g.photo) return null; if (this.quiet > 0) return null; const h = g.r.hour; return h > 7 && h < 19.5 ? 'day' : 'night'; }
  update(dt) {
    const a = this.a, g = a.g, c = a.c; if (this.force && (this.force.t -= dt) < 0) this.force = null; this.hold = Math.max(0, (this.hold || 0) - dt); this.hush = Math.max(0, this.hush - dt); if ((this.t -= dt) > 0) return; this.t = .2;
    if (!a.title) this.place(); let m = a.hush ? null : this.want(); if (this.hush > 0) { if (['chase', 'race', 'fight', 'clock'].includes(m)) { this.hush = 0; this.stg.stop(.3); } else m = null; } // trouble doesn't wait for the fanfare
    while (m && !BY[m]) m = { big: 'chase', race: 'chase', heat: 'chase', clock: 'tense', noir: 'tense', fun: 'warm', end: 'theme', epic: 'big', night: 'day' }[m] || null;
    const P = g.player, veh = P?.veh && P.veh.k !== 'heli', loud = LOUD.has(m), radio = !a.title && (veh || a.phones) && a.radio.st > 0; if (m && radio && !loud && !g.story?.scene_ && m !== 'sneak') m = null; // a drive and a talk: the radio is the music
    this.big = !!m && (loud || m === 'sneak' || !!g.story?.scene_) || this.hush > 0; const M = m && MOOD[m];
    if (m !== this.mood) {
      const o = this.mood && MOOD[this.mood]; if (this.mood === 'day' || this.mood === 'night') this.quiet = 45 + R() * 60; { const d = this.P.d; if (this.mood && d.on && d.p0 !== undefined) (this.back ??= {})[this.mood] = { t: d.t, pos: d.pos, at: c.currentTime }; } this.mood = m; this.g0 = c.currentTime;
      if (!m) this.P.stop(o ? o[2] : 1); else { const T = g.story, key = T?.on && T.cur && RANK[m] ? T.cur.id + T.stage + m : null, pick = T?.on && T.cur && CUES[T.cur.id]?.song?.[m], t = pick && ID[pick] || this.choose(m, key), hot = (RANK[m] || 0) >= 3 || m === 'theme', b = this.back?.[m], same = b && b.t === t && c.currentTime - b.at < 60 && b.pos < t.d - 25; /* it flares up again: the song goes on where it was */ this.P.play(t, same ? b.pos : hot ? t.cue || 0 : 0, M[1], M[0], o ? Math.min(o[2], loud ? .5 : 2) : .3); }
    } else if (m) {
      const d = this.P.d; if (d.on && d.left < 3.2) { if (m === 'day' || m === 'night') { this.quiet = 60 + R() * 90; this.mood = null; d.stop(3); } else { const t = this.choose(m); this.P.play(t, RANK[m] ? t.cue || 0 : 0, 1.6, M[0], 2.4); } } else if (!d.on && c.currentTime - this.g0 > 12) this.mood = null;
    }
    if (!m && !radio && !this.room) this.quiet = Math.max(0, this.quiet - .2);
  }
  // the dance floor: a record with a steady beat; the arrows of the game are laid out on it
  dance(id) {
    if (id === null) { if (this.dn) { this.dn = null; this.dd.stop(1.2); } return null; } const t = ID[id] || (BY.dance || [])[0]; if (!t || !this.a.on) return null; this.dd ??= new Deck(this.a.c, this.a.mu, this.S); this.dn = t; this.dd.play(t, 0, .05, 1); return t; }
  // seconds since the record's first downbeat, or false while it isn't running
  dancing() { const d = this.dd; return this.dn && d.on && d.p0 !== undefined ? d.pos - (this.dn.beat || 0) : false; }
  // clubs, bars and shops play their own
  place() {
    const g = this.a.g, P = g.player, Q = g.rooms?.cur; let w = null, k = 1, f = 9000; if (g.rooms?.inside && Q && PLACE[Q.type]) w = Q.type; else if (!P.veh || P.veh.k !== 'heli') { const C = this.club ??= g.story?.W?.('club'); if (C) { const d = hyp(P.x - C.x, P.z - C.z); if (d < 34) { w = 'club'; k = .5 * (1 - d / 34); f = 190; } } }
    if (this.a.hush) k = 0; if (g.story?.dance || this.big && !g.story?.scene_) k *= g.story?.dance ? 0 : .25; this.room = w && f > 1000 ? w : null; const a = this.a; if (w) { const [s, v] = PLACE[w], L = BY[s]; a.set(this.rl.frequency, f, .2); const q = this.Q.d, same = q.on && this.where === w; if (L && (!same || q.left < 2)) { this.where = w; const A = STATIONS.findIndex(x => x.k === s), o = !same && A > 0 ? a.radio.air(A) : null, t = o ? o.t : this.choose(s); this.Q.play(t, o ? o.at : 0, .6, v * k, .8); } else q.level(v * k, .35); } else if (this.where) { this.where = null; this.Q.stop(.8); }
  }
  hold_(h) { this.P.hold(h); this.Q.hold(h); this.stg.hold(h); this.a.radio.P.hold(h); }
}
export const makeStore = base => new Store(base);

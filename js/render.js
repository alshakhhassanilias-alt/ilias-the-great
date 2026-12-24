// Deferred HDR renderer: G-buffer → AO / SSR / volumetrics → lighting → particles → TAA → bloom → grade.
import { gl, caps, Program, texture, fbo, bind, fullscreen, M4, frustum, clamp, lerp, smooth, upload, mips, buffer, freeTex } from './gl.js';
import * as S from './shaders_geo.js';
import * as X from './shaders_fx.js';
import { stream } from './world.js';
// scale is the share of the canvas that is drawn: always all of it, automatic quality may go down to min and no further
export const PRESETS = {
  low: { scale: 1, min: .8, px: 1920 * 1080, envN: 5, shN: 3, sh: 1024, casc: 3, ssr: 0, ao: 1, vol: 0, contact: 0, taps: 4, tex: .5, peds: 110, cars: 36, draw: 1100, detail: 150, room: 60, trees: .6, bloom: 4, env: 64 },
  medium: { scale: 1, min: .8, px: 2560 * 1440, envN: 3, shN: 2, sh: 1536, casc: 4, ssr: 14, ao: 1, vol: 1, contact: 0, taps: 6, tex: 1, peds: 150, cars: 50, draw: 2200, detail: 240, room: 140, trees: .8, bloom: 5, env: 128 },
  high: { scale: 1, min: .8, px: 3200 * 1800, envN: 1, shN: 1, sh: 2048, casc: 4, ssr: 24, ao: 1, vol: 1, contact: 1, taps: 6, tex: 1, peds: 200, cars: 64, draw: 3600, detail: 330, room: 280, trees: 1, bloom: 5, env: 128 },
  ultra: { scale: 1, min: .85, px: 3840 * 2160, envN: 1, shN: 1, sh: 3072, casc: 4, ssr: 40, ao: 1, vol: 1, contact: 1, taps: 8, tex: 1, peds: 240, cars: 84, draw: 6000, detail: 450, room: 420, trees: 1.3, bloom: 6, env: 256 }
};
export const WEATHERS = {
  clear: { cover: .37, dens: .9, wet: 0, rain: 0, snow: 0, fog: .00006, mie: 1, wind: .25 }, cloudy: { cover: .45, dens: 1, wet: 0, rain: 0, snow: 0, fog: .00009, mie: 1.4, wind: .4 },
  overcast: { cover: .9, dens: .8, wet: .25, rain: 0, snow: 0, fog: .00022, mie: 2.4, wind: .5 }, afterrain: { cover: .44, dens: 1, wet: .95, rain: 0, snow: 0, fog: .00012, mie: 1.7, wind: .3 },
  rain: { cover: .95, dens: 1, wet: 1, rain: 1, snow: 0, fog: .0005, mie: 3, wind: .8 }, fog: { cover: .75, dens: .7, wet: .4, rain: 0, snow: 0, fog: .0042, mie: 6, wind: .1 },
  snow: { cover: .92, dens: .75, wet: 0, rain: 0, snow: 1, fog: .0008, mie: 2.4, wind: .45, flakes: 1 }, winter: { cover: .34, dens: .8, wet: 0, rain: 0, snow: 1, fog: .0001, mie: 1.2, wind: .15 }
};
const NB = 256;
export class Renderer {
  constructor(canvas, preset) {
    this.c = canvas; this.q = { ...PRESETS[preset] }; this.preset = preset; this.dyn = 1; this.eco = 0; this.lodK = 1; this.frame = 0; this.reset = 3; this.time = 0;
    this.hour = 19.2; this.w = { ...WEATHERS.afterrain }; this.wt = WEATHERS.afterrain; this.windK = [0, 0]; this.U = new Float32Array(216); this.UE = new Float32Array(216); this.ubo = gl.createBuffer(); this.uboE = gl.createBuffer(); for (const b of [this.ubo, this.uboE]) { gl.bindBuffer(gl.UNIFORM_BUFFER, b); gl.bufferData(gl.UNIFORM_BUFFER, 216 * 4, gl.DYNAMIC_DRAW); }
    this.VP = M4.id(); this.V = M4.id(); this.P = M4.id(); this.iVP = M4.id(); this.pVP = M4.id(); this.uVP = M4.id(); this.JP = M4.id(); this.casc = [0, 1, 2, 3].map(() => ({ m: M4.id(), fr: null, r: 1, tx: .01 })); this.sunDir = [0, 1, 0]; this.moonDir = [0, 1, 0]; this.sky0 = ''; this.exposureKey = .225; this.dof = [10, 0]; this.fx = { bloom: .05, vig: .2, grain: .006 }; this.grade = [1.03, .1, .3, 0];
    this.sprites = null; this.envFace = 0; this.envW = 0; this.shIdx = 0; this.stats = { draws: 0, tris: 0 }; this.forceSky = 6;
    this.programs(); this.staticTargets();
  }
  programs() {
    const q = this.q, P = (n, v, f, d) => new Program(n, v, f, d), fs = (n, f, d) => new Program(n, X.fsVS, f, d);
    const room = { ROOM: (q.room || 280).toFixed(1) }; this.p = { bld: P('bld', S.bldVS, S.bldFS, room), bldF: P('bldF', S.bldVS, S.bldFS, { ...room, FENCE: 1 }), gnd: P('gnd', S.gndVS, S.gndFS), mrk: P('mrk', S.mrkVS, S.mrkFS), wat: P('wat', S.watVS, S.watFS), prop: P('prop', S.propVS, S.propFS), tree: P('tree', S.treeVS, S.treeFS), car: P('car', S.carVS, S.carFS), chr: P('chr', S.chrVS, S.chrFS), gls: P('gls', S.carVS, S.glsFS), sgn: P('sgn', S.sgnVS, S.sgnFS), propd: P('propd', S.propdVS, S.propFS),
      bldS: P('bldS', S.bldVS, S.depthFS, { SHADOW: 1 }), bldR: P('bldR', S.bldVS, S.depthFS, { SHADOW: 1, RAILCUT: 1 }), gndS: P('gndS', S.gndVS, S.depthFS, { SHADOW: 1 }), propS: P('propS', S.propVS, S.depthFS, { SHADOW: 1 }), propdS: P('propdS', S.propdVS, S.depthFS, { SHADOW: 1 }), treeS: P('treeS', S.treeVS, S.treeFS, { SHADOW: 1 }), carS: P('carS', S.carVS, S.depthFS, { SHADOW: 1 }), chrS: P('chrS', S.chrVS, S.chrFS, { SHADOW: 1 }),
      tr: fs('tr', X.trFS), ms: fs('ms', X.msFS), sv: fs('sv', X.svFS), n3: fs('n3', X.n3FS), cld: fs('cld', X.cldFS), cmix: fs('cmix', X.cmixFS), hz: fs('hz', X.hzFS), ao: fs('ao', X.aoFS), aob: fs('aob', X.aobFS), lit: fs('lit', X.litFS, { SHTAPS: q.taps, SHR: q.sh.toFixed(1), CONTACT: !!q.contact, SSR: !!q.ssr, VOL: !!q.vol }), penv: fs('penv', X.penvFS, { SHR: q.sh.toFixed(1) }),
      taa: fs('taa', X.taaFS), mb: fs('mb', X.mbFS), bdn: fs('bdn', X.bdnFS), bup: fs('bup', X.bupFS), exp: fs('exp', X.expFS), fin: fs('fin', X.finFS), par: P('par', X.parVS, X.parFS), copy: fs('copy', X.copyFS) };
    if (q.ssr) this.p.ssr = fs('ssr', X.ssrFS, { SSRN: q.ssr }); if (q.vol) this.p.vol = fs('vol', X.volFS, { SHR: q.sh.toFixed(1) });
    for (const k in this.p) this.p[k].start();
  }
  // cheaper settings that can change while playing; each stage also switches off effects by clearing their buffers once
  setEco(e) { if (this.eco === e) return; const q = this.q, b = this.q0 ??= { ...q }; this.eco = e; this.lodK = [1, .92, .84, .76, .68][e]; q.envN = Math.max(b.envN, [1, 2, 4, 6, 10][e]); q.shN = Math.max(b.shN, [1, 1, 2, 3, 4][e]); q.ssr = e > 1 ? 0 : b.ssr; q.vol = e > 2 ? 0 : b.vol; q.ao = e > 3 ? 0 : b.ao; this.clearFx = 1; }
  progress() { const a = Object.values(this.p); return a.filter(p => p.ready()).length / a.length; }
  staticTargets() {
    const T = o => texture(o), R = t => ({ ...t, fb: fbo([t]) }), q = this.q;
    this.trT = T({ w: 256, h: 64, fmt: 'rgba16f' }); this.trF = fbo([this.trT]); this.msT = T({ w: 32, h: 32, fmt: 'rgba16f' }); this.msF = fbo([this.msT]); this.skyT = T({ w: 256, h: 128, fmt: 'rgba16f', wrap: 'repeat', wrapT: 'clamp' }); this.skyF = fbo([this.skyT]);
    this.n3 = T({ w: 96, h: 96, d: 96, vol: 1, fmt: 'rgba8', wrap: 'repeat' }); const cs = this.cldS = q.cloud || (q.tex < .7 ? 512 : 1024); this.cld = [0, 1, 2].map(() => { const t = T({ w: cs, h: cs, fmt: 'rgba16f' }); return { t, f: fbo([t]) }; }); this.cldTile = 0; { const t = T({ w: cs, h: cs, fmt: 'rgba16f' }); this.cldM = { t, f: fbo([t]) }; }
    // noise
    const n = NB, d = new Uint8Array(n * n * 4), oct = (seed, f0, os) => { const o = new Float32Array(n * n); let amp = 1, tot = 0; for (let k = 0; k < os; k++) { const f = f0 << k, g = new Float32Array(f * f); let s = seed * 7919 + k * 104729 + 1; for (let i = 0; i < f * f; i++) { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9E3779B1 | 0; g[i] = (s >>> 8 & 65535) / 65535; } for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X_ = x * f / n, Y_ = y * f / n, i = X_ | 0, j = Y_ | 0; let u = X_ - i, v = Y_ - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = g[j * f + i], b = g[j * f + (i + 1) % f], c = g[(j + 1) % f * f + i], e = g[(j + 1) % f * f + (i + 1) % f]; o[y * n + x] += amp * ((a + (b - a) * u) * (1 - v) + (c + (e - c) * u) * v); } tot += amp; amp *= .55; } let mn = 9, mx = -9; for (const v of o) { mn = Math.min(mn, v); mx = Math.max(mx, v); } for (let i = 0; i < o.length; i++) o[i] = (o[i] - mn) / (mx - mn); return o; };
    [oct(1, 4, 6), oct(2, 8, 5), oct(3, 4, 4), oct(4, 6 & 4, 6)].forEach((o, k) => { for (let i = 0; i < n * n; i++) d[i * 4 + k] = o[i] * 255; }); this.noise = T({ w: n, h: n, fmt: 'rgba8', mips: 1, wrap: 'repeat', data: d }); this.noiseData = d;
    this.sh = T({ w: q.sh, h: q.sh, d: 4, fmt: 'd24', cmp: 1 }); this.shF = [0, 1, 2, 3].map(i => fbo([], [this.sh, i]));
    const es = q.env, el = Math.log2(es) + 1; this.envs = [0, 1].map(() => { const t = T({ w: es, h: es, cube: 1, fmt: 'rgba16f', mips: 1, levels: el }); return { t, f: [0, 1, 2, 3, 4, 5].map(i => fbo([[t, i]])) }; }); const ed = T({ w: es, h: es, fmt: 'd24', filter: 'nearest' }), e4 = ['rgba8', 'rgba8', 'rgba8', 'rg16f'].map(f => T({ w: es, h: es, fmt: f, filter: 'nearest' })); this.eg = { t: e4, d: ed, f: fbo(e4, ed) };
    for (const e of this.envs) for (const f of e.f) { bind(f); gl.clearColor(.3, .35, .4, 1); gl.clear(gl.COLOR_BUFFER_BIT); } for (const e of this.envs) mips(e.t);
    this.ex = [0, 1].map(() => { const t = T({ w: 1, h: 1, fmt: 'rgba16f', filter: 'nearest' }); return { t, f: fbo([t]) }; }); this.exI = 0; for (const e of this.ex) { bind(e.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    this.lgT = T({ w: 192, h: 64, fmt: 'rgba16ui', filter: 'nearest' }); this.liT = T({ w: 768, h: 8, fmt: 'rgba32f', filter: 'nearest' }); this.lmT = T({ w: 512, h: 512, fmt: 'rgba16f' }); this.lightGrid = { ox: 0, oz: 0, cell: 16, n: 64 };
  }
  resize(force) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), W = Math.max(2, Math.round(this.c.clientWidth * dpr)), H = Math.max(2, Math.round(this.c.clientHeight * dpr)); const cap = this.maxPix || this.q.px, k = Math.min(1, Math.sqrt(cap / (W * H))); const cw = Math.round(W * k), ch = Math.round(H * k); if (this.c.width !== cw || this.c.height !== ch) { this.c.width = cw; this.c.height = ch; force = true; }
    const s = this.q.scale * this.dyn, full = s > .995, w = full ? cw : Math.max(16, Math.round(cw * s) & ~1), h = full ? ch : Math.max(16, Math.round(ch * s) & ~1); if (!force && this.R && this.R.w === w && this.R.h === h) return; if (this.R) { for (const t of this.R.all) freeTex(t); for (const f of this.R.fb) gl.deleteFramebuffer(f.f); }
    const all = [], fb = [], T = o => { const t = texture(o); all.push(t); return t; }, F = (a, d) => { const f = fbo(a, d); fb.push(f); return f; }, n = 'nearest', hw = w >> 1, hh = h >> 1;
    const g = ['rgba8', 'rgba8', 'rgba8', 'rg16f'].map(f => T({ w, h, fmt: f, filter: n })), d = T({ w, h, fmt: 'd24', filter: n }), hdr = T({ w, h, fmt: 'rgba16f' }), hz = T({ w: hw, h: hh, fmt: 'r32f', filter: n }), ao = T({ w: hw, h: hh, fmt: 'r8' }), aob = T({ w: hw, h: hh, fmt: 'r8' }), ss = T({ w: hw, h: hh, fmt: 'rgba16f' }), vl = T({ w: w >> 2, h: h >> 2, fmt: 'r8' }), vl2 = T({ w: w >> 2, h: h >> 2, fmt: 'r8' });
    const hs = [0, 1].map(() => T({ w, h, fmt: 'rgba16f' })), bl = []; let bw = w >> 1, bh = h >> 1; for (let i = 0; i < this.q.bloom; i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); const a = T({ w: bw, h: bh, fmt: 'rgba16f' }); bl.push({ t: a, f: F([a]) }); }
    this.O = { w, h, hs, hsF: hs.map(t => F([t])), bl }; this.reset = 3; if (this.mb) { freeTex(this.mb.t); gl.deleteFramebuffer(this.mb.f.f); this.mb = null; }
    this.R = { w, h, all, fb, g, d, gF: F(g, d), hdr, hdrF: F([hdr]), hdrD: F([hdr], d), hz, hzF: F([hz]), ao, aoF: F([ao]), aob, aobF: F([aob]), ss, ssF: F([ss]), vl, vlF: F([vl]), vl2, vl2F: F([vl2]) }; this.clearFx = 1;
  }
  // ---------- sun / moon ----------
  celestial() {
    const phi = 55.75 * Math.PI / 180, dec = (this.w.snow > .5 ? -17 : 17) * Math.PI / 180, f = (H, d) => { const y = Math.sin(phi) * Math.sin(d) + Math.cos(phi) * Math.cos(d) * Math.cos(H); return [-Math.cos(d) * Math.sin(H), y, Math.sin(phi) * Math.cos(d) * Math.cos(H) - Math.cos(phi) * Math.sin(d)]; };
    const H = (this.hour - 12.55) / 24 * 2 * Math.PI; this.sunReal = f(H, dec); this.moonDir = f(H + Math.PI * .86, .25);
    const T = mu => { const o = [0, 0, 0], RG = 6360, r = RG + .15, b = r * mu, L = -b + Math.sqrt(b * b + 6460 ** 2 - r * r); if (mu < -.02) return [0, 0, 0]; for (let i = 0; i < 24; i++) { const a = ((i + 1) / 24) ** 2 * L, c = (i / 24) ** 2 * L, t = (a + c) / 2, h = Math.max(0, Math.sqrt(r * r + t * t + 2 * r * mu * t) - RG), ra = Math.exp(-h / 8), m = Math.exp(-h / 1.2) * this.w.mie * 8.4e-3, z = Math.max(0, 1 - Math.abs(h - 25) / 15); o[0] += (a - c) * (5.802e-3 * ra + m + .65e-3 * z); o[1] += (a - c) * (13.558e-3 * ra + m + 1.881e-3 * z); o[2] += (a - c) * (33.1e-3 * ra + m + .085e-3 * z); } return o.map(v => Math.exp(-v) * smooth(-.012, .02, mu)); };
    const sy = this.sunReal[1], tr = T(sy), k = 22; this.sunI = k; this.night = smooth(.06, -.14, sy); this.lamps = smooth(.05, -.03, sy); if (this.w.cover > .8) this.lamps = Math.max(this.lamps, smooth(.3, .15, sy) * .8);
    const od = 1 - .93 * smooth(.6, .98, this.w.cover); if (sy > -.012 && tr[0] > .004) { this.keySun = 1; this.sunDir = this.sunReal; this.sunCol = tr.map(v => v * k * od); } else { this.keySun = 0; const mt = T(this.moonDir[1]); this.sunDir = this.moonDir[1] > .05 ? this.moonDir : [.3, .9, .3]; const I = .16 * smooth(0, -.1, sy) * od; this.sunCol = [mt[0] * I * .62, mt[1] * I * .78, mt[2] * I]; }
  }
  ubuild(U, VP, V, P, iVP, pVP, uVP, cam, w, h, near, far, dt) {
    U.set(VP, 0); U.set(V, 16); U.set(P, 32); U.set(iVP, 48); U.set(pVP, 64); U.set(uVP, 80); const W = this.w, g = this.night;
    U.set([...cam, this.time], 96); U.set([...this.sunDir, this.keySun], 100); U.set([...this.sunCol, 0], 104); U.set([...this.moonDir, 0], 108); U.set([0, 0, 0, 0], 112); U.set([w, h, 1 / w, 1 / h], 116); U.set(this.jit || [0, 0, 0, 0], 120); U.set([W.wet, W.snow, g, W.rain], 124); U.set([this.frame, near, far, dt], 128); U.set([Math.cos(.7), Math.sin(.7), W.wind, 0], 132); U.set([W.fog, .012, clamp(W.fog * 900, .25, 1), .7], 136);
    const day = 1 - g; U.set([.012 * g + .0, .0085 * g, .0055 * g, this.groundY || 130], 140); const hr = this.hour, wl = hr > 16 ? lerp(.25, .62, smooth(16, 20.5, hr)) - .5 * smooth(22.8, 24.5, hr) : hr < 6 ? .08 : hr < 9 ? .3 : .2; U.set([hr, this.lamps, wl, 0], 144); for (let i = 0; i < 4; i++) U.set(this.casc[i].m, 148 + 16 * i); U.set(this.casc.map(c => c.tx), 212);
  }
  putU(buf, U) { gl.bindBuffer(gl.UNIFORM_BUFFER, buf); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, U); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, buf); }
  // ---------- atmosphere ----------
  atmosphere(dt) {
    const p = this.p; if (!this.n3done) { this.n3done = 1; p.n3.use(); for (let i = 0; i < 96; i++) { bind(fbo([[this.n3, i]])); p.n3.set('uZ', (i + .5) / 96); fullscreen(); } }
    const key = [this.sunReal[1].toFixed(3), this.sunReal[0].toFixed(2), this.w.mie.toFixed(1), this.night.toFixed(2)].join(); if (this.mieK !== this.w.mie.toFixed(1)) { this.mieK = this.w.mie.toFixed(1); bind(this.trF); p.tr.use().set('uMie', this.w.mie); fullscreen(); bind(this.msF); p.ms.use().set('uMie', this.w.mie).tex('trT', this.trT); fullscreen(); }
    if (this.sky0 !== key) { this.sky0 = key; bind(this.skyF); const g = this.night, cv = this.w.cover; p.sv.use().set('uMie', this.w.mie).set('uH', .2).set('uSun', this.sunReal).set('uMoon', this.moonDir).set('uSunI', [this.sunI, this.sunI, this.sunI]).set('uMoonI', [.07 * g, .09 * g, .13 * g]).set('uGlow', [.036 * g, .029 * g, .027 * g]).tex('trT', this.trT).tex('msT', this.msT); fullscreen(); }
    // clouds: refreshed tile by tile, cross-faded between finished maps
    this.windK[0] += dt * .00006 * (1 + this.w.wind * 3); this.windK[1] += dt * .00004 * (1 + this.w.wind * 3); const G = 16, n = G * G, cs = this.cldS, full = this.forceSky > 0; const sy = this.sunReal[1], u = p.cld.use(); const amb = sy > -.12 ? clamp((sy + .12) * 4.5, 0, 1) : 0, g = this.night;
    u.tex('n3', this.n3).tex('noiseT', this.noise).tex('trT', this.trT).set('uCover', this.w.cover).set('uDens', this.w.dens).set('uTime', this.time).set('uMie', this.w.mie).set('uWindK', this.windK).set('uSun', this.sunDir).set('uSunC', this.sunCol.map(v => v / (this.keySun ? 1 - .93 * smooth(.6, .98, this.w.cover) : 1) * (this.keySun ? 1 : .22))).set('uAmb', [.9 * amb + .010 * g, 1.25 * amb + .011 * g, 1.9 * amb + .014 * g]).set('uAmbL', [.55 * amb + .06 * g, .62 * amb + .040 * g, .75 * amb + .026 * g]);
    const run = (dst, i) => { gl.enable(gl.SCISSOR_TEST); const s = cs / G; gl.scissor(i % G * s, (i / G | 0) * s, s, s); bind(dst.f); fullscreen(); gl.disable(gl.SCISSOR_TEST); };
    this.cj = ((this.cj || 0) + .618034) % 1; u.set('uJ', this.cj);
    if (full) { this.forceSky--; for (let k = 0; k < 2; k++) { const [a, b] = this.cld; u.use().tex('prevT', a.t).set('uMix', this.fresh ? 1 / (this.fresh + 1) : 1).set('uJ', (this.fresh || 0) * .618034 % 1); bind(b.f); fullscreen(); this.cld = [b, a, this.cld[2]]; this.fresh = (this.fresh || 0) + 1; } bind(this.cld[1].f); p.copy.use().tex('tT', this.cld[0].t); fullscreen(); this.cldTile = 0; if (!this.forceSky) this.fresh = 0; }
    else { u.tex('prevT', this.cld[1].t).set('uMix', .2); run(this.cld[2], this.cldTile++); if (this.cldTile >= n) { this.cldTile = 0; this.cjT = 0; const [a, b, c] = this.cld; this.cld = [b, c, a]; } }
    this.cb = full ? 0 : this.cldTile / n; if (full || !(this.cldTile & 3)) { bind(this.cldM.f); p.cmix.use().tex('cldA', this.cld[0].t).tex('cldB', this.cld[1].t).set('uCB', this.cb); fullscreen(); }
  }
  skyU(P) { P.tex('skyT', this.skyT).tex('cldT', this.cldM.t).set('uMoonDir', this.moonDir); }
  // ---------- cascaded shadows ----------
  cascades(cam, world) {
    const q = this.q, far = [14, 52, 190, 900], fy = cam.fov, asp = this.R.w / this.R.h, t = Math.tan(fy / 2), L = this.sunDir; const up = Math.abs(L[1]) > .95 ? [1, 0, 0] : [0, 1, 0]; let zx = L[0], zy = L[1], zz = L[2], xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx, l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l; const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx; const d = cam.dir; const hs = cam.high ? 2.6 : 1;
    const f = this.frame, N = q.shN || 1, todo = [0]; if (f % N === 0 || this.reset) todo.push(1); if (f % (2 * N) === (N > 1 ? 1 : 0) || this.reset) todo.push(2); if ((f % (6 * N) === (N > 1 ? 3 : 1) || this.reset) && q.casc > 3) todo.push(3);
    let n0 = 0; for (let i = 0; i < 4; i++) { const n = i ? far[i - 1] * hs * .85 : 0, F = far[i] * hs, c = this.casc[i]; if (!todo.includes(i)) continue; if (i >= q.casc) { c.m.fill(0); c.m[15] = 1; c.m[12] = 9; c.m[13] = 9; continue; }
      const k = Math.sqrt(1 + t * t * (1 + asp * asp)), k2 = k * k - 1; let ce, r; if (k2 >= (F - n) / (F + n)) { ce = F; r = F * Math.sqrt(k2); } else { ce = .5 * (F + n) * (1 + k2); r = .5 * Math.sqrt((F - n) ** 2 + 2 * (F * F + n * n) * k2 + (F + n) ** 2 * k2 * k2); } r = Math.ceil(r); const C = [cam.pos[0] + d[0] * ce, cam.pos[1] + d[1] * ce, cam.pos[2] + d[2] * ce], tx = 2 * r / q.sh; let a = C[0] * xx + C[1] * xy + C[2] * xz, b = C[0] * yx + C[1] * yy + C[2] * yz, e = C[0] * zx + C[1] * zy + C[2] * zz; a = Math.round(a / tx) * tx; b = Math.round(b / tx) * tx; const zr = Math.max(r * 1.2, 320) + 60; const V = new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -a, -b, -e, 1]), O = M4.ortho(new Float32Array(16), -r, r, -r, r, -zr, zr); M4.mul(c.m, O, V); c.fr = frustum(c.m); c.r = r; c.tx = tx; c.C = C;
      bind(this.shF[i]); gl.clear(gl.DEPTH_BUFFER_BIT); if (this.sunCol[0] + this.sunCol[1] < 1e-4) continue; gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); world.draw(this, { kind: 's', casc: i, fr: c.fr, m: c.m, eye: cam.pos, r }); gl.disable(gl.POLYGON_OFFSET_FILL); }
  }
  env(cam, world, dt) {
    const D = [[[1, 0, 0], [0, -1, 0]], [[-1, 0, 0], [0, -1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, -1]], [[0, 0, 1], [0, -1, 0]], [[0, 0, -1], [0, -1, 0]]]; if (!this.reset && this.frame % (this.q.envN || 1)) return; const n = this.reset ? 6 : 1; for (let k = 0; k < n; k++) {
      if (this.envFace === 0) this.envO = [cam.focus[0], cam.focus[1] + 2.2, cam.focus[2]]; const i = this.envFace, V = M4.look(new Float32Array(16), this.envO, ...D[i]), P = M4.persp(new Float32Array(16), Math.PI / 2, 1, .6, 3000), VP = M4.mul(new Float32Array(16), P, V), I = M4.inv(new Float32Array(16), VP), s = this.q.env; this.ubuild(this.UE, VP, V, P, I, VP, VP, this.envO, s, s, .6, 3000, dt); this.putU(this.uboE, this.UE); bind(this.eg.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); world.draw(this, { kind: 'e', fr: frustum(VP), eye: this.envO });
      const dst = this.envs[1 - this.envW]; bind(dst.f[i]); const p = this.p.penv.use(); this.gb(p, this.eg.t, this.eg.d); this.skyU(p); p.tex('env', this.envs[this.envW].t).tex('shT', this.sh).tex('lmT', this.lmT).tex('noiseT', this.noise).set('uIV', I).set('uO', this.envO); fullscreen(); this.envFace = (i + 1) % 6; if (this.envFace === 0) { mips(dst.t); this.envW = 1 - this.envW; } }
    this.putU(this.ubo, this.U);
  }
  gb(p, g, d) { p.tex('g0', g[0]).tex('g1', g[1]).tex('g2', g[2]).tex('dT', d); }
  render(cam, world, dt) {
    stream.frame(); this.resize(); if (this.clearFx) { this.clearFx = 0; for (const f of [this.R.aobF, this.R.vlF]) { bind(f); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); } bind(this.R.ssF); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } const R = this.R, O = this.O, p = this.p, w = R.w, h = R.h; this.time += dt; this.stats.draws = this.stats.tris = 0;
    for (const k in this.wt) this.w[k] = lerp(this.w[k] ?? 0, this.wt[k], 1 - Math.exp(-dt * (k === 'wet' || k === 'snow' ? .25 : .5))); this.w.flakes = this.wt.flakes || 0; if (Math.abs(this.w.snow - this.wt.snow) < .01) this.w.snow = this.wt.snow; if (this.w.snow < .01) this.w.snow = 0; if (this.w.rain < .01) this.w.rain = 0; this.celestial();
    this.pVP.set(this.uVP); const near = cam.near || .12, far = 14000; M4.persp(this.P, cam.fov, w / h, near, far); M4.look(this.V, cam.pos, cam.dir, cam.up || [0, 1, 0]); M4.mul(this.uVP, this.P, this.V); if (this.reset === 3) this.pVP.set(this.uVP);
    const hal = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = i / b | 0; } return r; }, j = this.frame % 8 + 1, jx = (hal(j, 2) - .5) * 2 / w, jy = (hal(j, 3) - .5) * 2 / h; this.JP.set(this.P); this.JP[8] += jx; this.JP[9] += jy; M4.mul(this.VP, this.JP, this.V); M4.inv(this.iVP, this.VP); this.jit = [jx, jy, 0, 0];
    this.atmosphere(dt); this.groundY = cam.ground ?? 130; this.ubuild(this.U, this.VP, this.V, this.JP, this.iVP, this.pVP, this.uVP, cam.pos, w, h, near, far, dt); this.putU(this.ubo, this.U); this.cascades(cam, world); this.ubuild(this.U, this.VP, this.V, this.JP, this.iVP, this.pVP, this.uVP, cam.pos, w, h, near, far, dt); this.putU(this.ubo, this.U);
    this.env(cam, world, dt);
    bind(R.gF); gl.clearColor(0, 0, 0, 0); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT); gl.clearBufferfv(gl.COLOR, 3, [9, 9, 0, 0]); world.draw(this, { kind: 'g', fr: frustum(this.VP), eye: cam.pos });
    const q = this.q; if (q.ao || q.ssr || q.vol) { bind(R.hzF); p.hz.use().tex('dT', R.d); fullscreen(); }
    if (q.ao) { bind(R.aoF); this.gb(p.ao.use(), R.g, R.d); p.ao.tex('hzT', R.hz); fullscreen(); bind(R.aobF); p.aob.use().tex('tT', R.ao).tex('hzT', R.hz); fullscreen(); }
    if (q.ssr) { bind(R.ssF); this.gb(p.ssr.use(), R.g, R.d); p.ssr.tex('hzT', R.hz).tex('hisT', O.hs[this.frame & 1]); fullscreen(); }
    if (q.vol) { bind(R.vl2F); this.gb(p.vol.use(), R.g, R.d); p.vol.tex('hzT', R.hz).tex('shT', this.sh); fullscreen(); bind(R.vlF); p.aob.use().tex('tT', R.vl2).tex('hzT', R.hz); fullscreen(); }
    bind(R.hdrF); const L = p.lit.use(); this.gb(L, R.g, R.d); this.skyU(L); const lg = this.lightGrid; L.tex('env', this.envs[this.envW].t).tex('shT', this.sh).tex('aoT', R.aob).tex('ssT', R.ss).tex('vlT', R.vl).tex('lgT', this.lgT).tex('liT', this.liT).tex('lmT', this.lmT).tex('noiseT', this.noise).set('lgO', lg.ox, lg.oz, lg.cell, lg.n).set('lgS', lg.sn || 0).set('uCover', this.w.cover).set('uWindK', this.windK); fullscreen();
    if (world.glass) { bind(R.hdrD); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); world.glass(this, cam.pos); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); }
    if (this.sprites && this.sprites.n) this.particles(R);
    const cur = 1 - (this.frame & 1); bind(O.hsF[cur]); p.taa.use().tex('cT', R.hdr).tex('hT', O.hs[1 - cur]).tex('vT', R.g[3]).tex('dT', R.d).set('uReset', this.reset ? 1 : 0).set('uEx', this.night > .5 ? 2.5 : .6); fullscreen(); let out = O.hs[cur];
    if (this.dof[1] > 0) { if (!this.mb) { const t = texture({ w, h, fmt: 'rgba16f' }); this.mb = { t, f: fbo([t]) }; } bind(this.mb.f); p.mb.use().tex('cT', out).tex('dT', R.d).set('uDof', this.dof[0], this.dof[1], 0, 0); fullscreen(); out = this.mb.t; }
    p.bdn.use(); let src = out; O.bl.forEach((b, i) => { bind(b.f); p.bdn.tex('tT', src).set('uFirst', i ? 0 : 1); fullscreen(); src = b.t; });
    this.exI = 1 - this.exI; bind(this.ex[this.exI].f); p.exp.use().tex('tT', O.bl[Math.min(2, O.bl.length - 1)].t).tex('pT', this.ex[1 - this.exI].t).set('uDt', this.reset ? 99 : dt).set('uKey', lerp(this.exposureKey, this.exposureKey * .9, this.night)).set('uMin', .06).set('uMax', lerp(1.1, 11, this.night)); fullscreen();
    p.bup.use().set('uR', 1); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = O.bl.length - 1; i > 0; i--) { bind(O.bl[i - 1].f); p.bup.tex('tT', O.bl[i].t); fullscreen(); } gl.disable(gl.BLEND);
    bind(null); const F = this.fx, G = this.grade, n = this.night; p.fin.use().tex('cT', out).tex('bT', O.bl[0].t).tex('eT', this.ex[this.exI].t).set('uG', G[0], G[1], G[2] * (1 - .6 * n) * (1 - this.w.snow * .8), G[3]).set('uFx', F.bloom / O.bl.length * lerp(1, 1.9, n), w < this.c.width ? .24 : .15, F.vig, F.grain * lerp(.7, 1.5, n)).set('uOut', this.c.width, this.c.height); fullscreen();
    this.frame++; if (this.reset) this.reset--;
  }
  particles(R) { bind(R.hdrF); const s = this.sprites, p = this.p.par.use(); p.tex('dT', R.d).tex('noiseT', this.noise); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); s.draw(); gl.enable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); }
  draw(n, off = 0, type = gl.UNSIGNED_INT, inst = 0) { this.stats.draws++; this.stats.tris += n / 3 * (inst || 1); inst ? gl.drawElementsInstanced(gl.TRIANGLES, n, type, off, inst) : gl.drawElements(gl.TRIANGLES, n, type, off); }
}

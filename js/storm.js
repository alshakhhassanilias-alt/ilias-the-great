// Thunderstorms: in heavy rain the sky flashes, and the thunder arrives when sound would (recorded thunder, see foley.js).
const R = Math.random;
export class Storm {
  constructor(g) { this.g = g; this.t = 6 + R() * 10; this.f = null; this.n = 0; }
  // one stroke at d metres, or as far as it likes
  strike(d = 250 + R() * R() * 3800) {
    const r = this.g.r, A = this.g.audio; this.n++; r.flashA = R() * 6.283; if (R() < .5) { const y = this.g.player.cam.yaw; r.flashA = y + (R() - .5) * 1.1; } this.f = { t: 0, k: Math.min(1, 700 / (d + 300)) * .8 + .2, p: [0, .09 + R() * .05, .2 + R() * .12].slice(0, 1 + (R() * 3 | 0)) };
    const late = d / 340, near = Math.min(1, 420 / d); if (A?.on && A.wb) setTimeout(() => { if (!this.g.rooms?.cur) A.world('thunder', A.fx, .35 + near * .75, .72 + near * .3 + R() * .08); else A.world('thunder', A.fx, .16 + near * .25, .6); if (d < 700) { this.g.shake = Math.max(this.g.shake, .12 * near); for (const a of this.g.crowd.list) if (a.dist < 25 && R() < .12 && a.st === 'walk') A.human?.('gasp', a, .5, 6, 40, R() * .4); } }, late * 1000);
  }
  update(dt) {
    const r = this.g.r, F = this.f; if (F) { F.t += dt; let v = 0; for (const p of F.p) if (F.t > p) v += Math.exp(-(F.t - p) * 13); r.flash = v * F.k; if (F.t > .9) { this.f = null; r.flash = 0; } }
    if (r.w.rain < .62 || r.w.snow > .3) { this.t = Math.max(this.t, 5); return; } this.t -= dt; if (this.t < 0) { this.t = 11 + R() * 34; this.strike(); }
  }
}

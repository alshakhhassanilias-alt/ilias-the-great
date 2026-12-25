/** The war plan on the map (sim/warplan.ts): attack arrows, the line to hold, and the stroke being drawn. */
import type { MapGeometry } from './geometry';
import type { GameState, ProvId } from '../sim/types';
import { threatsTo } from '../sim/offensives';
import { plannedBlow } from '../sim/plots';
import { fighters, leagueOf } from '../sim/league';
import { warFor } from '../sim/warplan';
import { feudsOf } from '../sim/feuds';
import { areAtWar } from '../sim/relations';
import { clamp } from '../sim/util';
import { sketchOf, type Blow } from '../sim/sketch';
import { PENCIL, pencilArrow, pencilLine, pencilNote, pencilRing } from './nightwar';

export interface PlanView {
  arrows: { id: number; path: ProvId[] }[];
  hold: ProvId[];
  /** being drawn now, waiting for its day, or under way */
  mode: 'draft' | 'ready' | 'go';
}
export interface StrokeView { pts: [number, number][]; kind: 'attack' | 'hold' | 'none' }

const GOLD = ['#ffe6a0', '#e8a92e', '#3a2406'], BRONZE = ['#f3cfa0', '#c07a3c', '#2e1606'], RED = ['#ff9a86', '#d23a26', '#2e0804'];

const calmly = () => document.documentElement.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Catmull-Rom through the points, so an arrow bends like a pencil line and not like a railway map. */
function smooth(p: [number, number][], n = 14): [number, number][] {
  if (p.length < 3) {
    if (p.length < 2) return p;
    const [a, b] = p, dx = b[0] - a[0], dy = b[1] - a[1], c: [number, number] = [(a[0] + b[0]) / 2 - dy * 0.12, (a[1] + b[1]) / 2 + dx * 0.12];
    return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]] as [number, number]; });
  }
  const out: [number, number][] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    for (let j = 0; j < n; j++) {
      const t = j / n, t2 = t * t, t3 = t2 * t;
      const f = (x: 0 | 1) => 0.5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t2 + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t3);
      out.push([f(0), f(1)]);
    }
  }
  out.push(p[p.length - 1]);
  return out;
}

export class PlanLayer {
  /** the desktop's map: everything here is drawn by the general, in blue and red pencil (nightwar.ts) */
  pencil = false;
  private line: { key: string; edges: { pts: [number, number][]; to: [number, number] }[]; fill: Path2D } = { key: '', edges: [], fill: new Path2D() };
  constructor(private geom: MapGeometry) {}

  /** The sides of the line that face the enemy: every border from a held region toward land that is closer to them. */
  private lineEdges(state: GameState, hold: ProvId[], version: number) {
    const key = `${hold.join(',')}|${version}|${state.wars.length}`;
    if (this.line.key === key) return this.line;
    const geo = this.geom.geo, held = new Set(hold), fill = new Path2D(), edges: PlanLayer['line']['edges'] = [];
    // how far every region is from the enemy, over land
    const d = new Map<ProvId, number>();
    let q: ProvId[] = [];
    for (let p = 0; p < state.owner.length; p++) if (warFor(state, p)) { d.set(p, 0); q.push(p); }
    for (let k = 1; q.length && k < 40; k++) { const n: ProvId[] = []; for (const p of q) for (const x of geo.adj[p]) if (!d.has(x)) { d.set(x, k); n.push(x); } q = n; }
    for (const p of hold) {
      fill.addPath(this.geom.provPaths[p]);
      const me = d.get(p) ?? 99;
      const add = (pts: ArrayLike<number>, to: ProvId) => {
        const out: [number, number][] = [];
        for (let i = 0; i + 1 < pts.length; i += 2) out.push([pts[i] / 10, pts[i + 1] / 10]);
        if (out.length > 1) edges.push({ pts: out, to: geo.provinces[to].seed as [number, number] });
      };
      for (const n of geo.adj[p]) {
        if (held.has(n) || (d.get(n) ?? 99) >= me) continue;
        for (const e of geo.provinces[p].edges) if (e.n === n) add(e.pts, n);
        for (const e of geo.provinces[n].edges) if (e.n === p) add(e.pts, n);
      }
    }
    return (this.line = { key, edges, fill });
  }

  private spine(state: GameState, path: ProvId[]): [number, number][] | null {
    const geo = this.geom.geo, left = path.filter((p) => warFor(state, p));
    if (!left.length) return null;
    const first = left[0], at = path.indexOf(first), T = geo.provinces[first].seed;
    // from the ground just taken, or else from the nearest friendly region on its border (or across the sea)
    let from: ProvId | undefined = at > 0 ? path[at - 1] : undefined;
    if (from === undefined || !geo.adj[from].includes(first)) {
      const me = state.countries[state.player].provinces, near = geo.adj[first].filter((q) => state.owner[q] === state.player);
      const any = near.length ? near : geo.adj[first].filter((q) => !warFor(state, q) && state.wars.some((w) => [w.attackers, w.defenders].some((x) => x.includes(state.player) && x.includes(state.owner[q]))));
      from = [...(any.length ? any : me)].sort((a, b) => geo.dist(a, first) - geo.dist(b, first) || a - b)[0];
    }
    if (from === undefined) return null;
    const S = geo.provinces[from].seed;
    const pts: [number, number][] = [[S[0] + (T[0] - S[0]) * 0.2, S[1] + (T[1] - S[1]) * 0.2]];
    for (const p of left) pts.push([geo.provinces[p].seed[0], geo.provinces[p].seed[1]]);
    return pts;
  }

  /** points along the arrows drawn in this frame, for the names that must stay readable on top of them */
  drawn: [number, number][] = [];
  private shores = new Map<string, [number, number][]>();
  private sketchAt: { id: string; t0: number; line: PlanLayer['line']['edges'] } = { id: '', t0: 0, line: [] };
  /** From one region into the next: over the border they share (the middle of a region may lie far from it), or in from the sea. */
  private blow(b: Blow, k: number, side: 'us' | 'them'): [number, number][] {
    const geo = this.geom.geo, A = geo.provinces[b.from].seed, B = geo.provinces[b.prov].seed, runs: [number, number][][] = [];
    if (!b.sea) for (const [x, y] of [[b.from, b.prov], [b.prov, b.from]]) for (const e of geo.provinces[x].edges) if (e.n === y) { const r: [number, number][] = []; for (let i = 0; i + 1 < e.pts.length; i += 2) r.push([e.pts[i] / 10, e.pts[i + 1] / 10]); runs.push(r); }
    const pts = runs.sort((a, c) => c.length - a.length)[0] ?? [];
    const at = (x: number, y: number) => this.geom.pick(x, y, 0), M = pts.length ? pts[Math.floor((pts.length - 1) * (side === 'us' ? 0.3 : 0.65))] : null, from = M ?? A, d = Math.hypot(B[0] - from[0], B[1] - from[1]) || 1;
    let ux = (B[0] - from[0]) / d, uy = (B[1] - from[1]) / d;
    if (M) {
      let on = clamp(d * 0.75, 26 / k, 62 / k);
      // the middle of the region is somewhere else altogether: then straight across the border
      if (at(M[0] + ux * on, M[1] + uy * on) !== b.prov || at(M[0] - (ux * 30) / k, M[1] - (uy * 30) / k) !== b.from) {
        const E = pts[pts.length - 1], l = Math.hypot(E[0] - pts[0][0], E[1] - pts[0][1]) || 1, nx = -(E[1] - pts[0][1]) / l, ny = (E[0] - pts[0][0]) / l, s = at(M[0] + (nx * 14) / k, M[1] + (ny * 14) / k) === b.prov ? 1 : -1;
        ux = nx * s; uy = ny * s;
      }
      while (on > 16 / k && at(M[0] + ux * on, M[1] + uy * on) !== b.prov) on *= 0.8;
      return [[M[0] - (ux * 62) / k, M[1] - (uy * 62) / k], [M[0] + ux * on, M[1] + uy * on]];
    }
    // a landing: over the water, to the piece of coast nearest to where they come from
    const key = `${b.prov}<${b.from}/${k.toFixed(2)}`, was = this.shores.get(key);
    if (was) return was;
    const a = Math.atan2(uy, ux), step = 3 / k;
    let best = Infinity, hit: [number, number] = [B[0], B[1]];
    for (let n = 0; n < 16; n++) {
      const turn = ((n + 1) >> 1) * (n % 2 ? 0.39 : -0.39), x = Math.cos(a + turn), y = Math.sin(a + turn);
      let r = 0;
      while (r < 500 / k && at(B[0] - x * r, B[1] - y * r) !== null) r += step;
      // a bay is not the open sea
      if (r >= 500 / k || at(B[0] - x * (r + 45 / k), B[1] - y * (r + 45 / k)) !== null) continue;
      const far = (r + 40 / k) * (1 + Math.abs(turn) * 0.5);
      if (far < best) { best = far; hit = [B[0] - x * r, B[1] - y * r]; ux = x; uy = y; }
    }
    const line: [number, number][] = [[hit[0] - (ux * 118) / k, hit[1] - (uy * 118) / k], [hit[0] + (ux * 8) / k, hit[1] + (uy * 8) / k]];
    if (this.shores.size > 40) this.shores.clear();
    this.shores.set(key, line);
    return line;
  }
  /** The first day of a war: what the general expects, drawn while you look. True while the pencil still moves. */
  sketch(ctx: CanvasRenderingContext2D, state: GameState, war: number, k: number, now: number): boolean {
    const w = state.wars.find((x) => x.id === war), geo = this.geom.geo;
    if (!w) return false;
    const S = sketchOf(state, geo, w), id = `${state.settings.seed}/${state.player}/${w.start}/${war}`, defends = w.defenders.includes(state.player);
    if (this.sketchAt.id !== id) {
      // one of your regions on the border holds the line: the ones they are most likely to come for
      const was = this.line;
      this.sketchAt = { id, t0: now, line: defends ? this.lineEdges(state, S.theirs.filter((b) => !b.sea).map((b) => b.prov), -1).edges : [] };
      this.line = was;
    }
    const t = calmly() ? 99 : (now - this.sketchAt.t0) / 1000 - 0.7;
    const run = (b: Blow, side: 'us' | 'them', main: boolean, at: number) => { const u = (t - at) / 0.7; if (u <= 0) return; const line = smooth(this.blow(b, k, side)); this.drawn.push(...line); pencilArrow(ctx, line, k, { side, main, seed: b.prov, shown: Math.min(1, u) }); };
    const turns: [Blow[], 'us' | 'them'][] = defends ? [[S.theirs, 'them'], [S.ours, 'us']] : [[S.ours, 'us'], [S.theirs, 'them']];
    let at = 0;
    for (const [list, side] of turns) list.forEach((b, i) => { run(b, side, i === 0, at); at += 0.45; });
    if (this.sketchAt.line.length && t > at) pencilLine(ctx, this.sketchAt.line, k, 'us', Math.min(1, (t - at) / 0.8));
    at += this.sketchAt.line.length ? 0.6 : 0;
    // the place he cannot afford to lose
    const cap = state.countries[state.player].capital, near = S.theirs.some((b) => b.prov === cap || geo.adj[b.prov].includes(cap)), ring = near ? cap : S.theirs[0]?.prov;
    if (defends && ring !== undefined && t > at) { const q = geo.provinces[ring].seed; pencilRing(ctx, q[0], q[1], 27, k, 'us', Math.min(1, (t - at) / 0.7)); }
    return t < at + 1;
  }

  draw(ctx: CanvasRenderingContext2D, state: GameState, plan: PlanView | null, stroke: StrokeView | null, k: number, now: number, version: number, moving: boolean, font: string) {
    if (plan?.hold.length) {
      const L = this.lineEdges(state, plan.hold, version);
      ctx.fillStyle = `rgba(110,180,255,${this.pencil ? 0.1 : 0.16})`; ctx.fill(L.fill, 'evenodd');
      if (this.pencil) pencilLine(ctx, L.edges, k);
      // the border drawn in even strides, so the line is as clean over a jagged river as over a straight one
      if (!this.pencil) {
      const run = new Path2D(), teeth = new Path2D(), gap = 10 / k, h = 7 / k, b = 0.36;
      for (const e of L.edges) {
        const line: [number, number][] = [e.pts[0]];
        for (const q of e.pts) { const a = line[line.length - 1]; if (Math.hypot(q[0] - a[0], q[1] - a[1]) >= gap) line.push(q); }
        const end = e.pts[e.pts.length - 1], a = line[line.length - 1];
        if (line.length > 1 && Math.hypot(end[0] - a[0], end[1] - a[1]) < gap * 0.6) line[line.length - 1] = end; else line.push(end);
        run.moveTo(line[0][0], line[0][1]);
        for (let i = 1; i < line.length; i++) {
          const [x1, y1] = line[i - 1], [x2, y2] = line[i], l = Math.hypot(x2 - x1, y2 - y1);
          run.lineTo(x2, y2);
          if (l < gap * 0.6) continue;
          const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, ux = (x2 - x1) / l, uy = (y2 - y1) / l;
          const sgn = -uy * (e.to[0] - mx) + ux * (e.to[1] - my) < 0 ? -1 : 1, w = Math.min(l * b, 4 / k);
          teeth.moveTo(mx - ux * w, my - uy * w); teeth.lineTo(mx - uy * h * sgn, my + ux * h * sgn); teeth.lineTo(mx + ux * w, my + uy * w); teeth.closePath();
        }
      }
      if (!L.edges.length) run.addPath(L.fill);
      ctx.fillStyle = '#8cc8ff'; ctx.strokeStyle = 'rgba(6,14,26,0.9)'; ctx.lineWidth = 2 / k; ctx.stroke(teeth); ctx.fill(teeth);
      ctx.lineWidth = 6 / k; ctx.stroke(run);
      ctx.strokeStyle = '#8cc8ff'; ctx.lineWidth = 3.2 / k; ctx.stroke(run);
      }
    }
    // the main attack last, so it lies on top
    if (plan) for (let i = plan.arrows.length - 1; i >= 0; i--) {
      const pts = this.spine(state, plan.arrows[i].path);
      if (pts) this.arrow(ctx, smooth(pts), i === 0, plan.mode, k, now, moving);
      if (pts && plan.mode === 'draft' && plan.arrows.length > 1) {
        const [x, y] = pts[pts.length - 1];
        if (this.pencil) { pencilNote(ctx, String(i + 1), x, y - 22 / k, k, 'us', 19); continue; }
        ctx.beginPath(); ctx.arc(x, y - 16 / k, 9 / k, 0, 6.283); ctx.fillStyle = i === 0 ? GOLD[1] : BRONZE[1]; ctx.fill(); ctx.strokeStyle = '#1b1006'; ctx.lineWidth = 1.4 / k; ctx.stroke();
        ctx.fillStyle = '#1b1006'; ctx.font = `800 ${12 / k}px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), x, y - 15.6 / k);
      }
    }
    if (stroke && stroke.pts.length > 1) {
      const p = new Path2D(); stroke.pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
      ctx.strokeStyle = 'rgba(8,6,4,0.75)'; ctx.lineWidth = 8 / k; ctx.stroke(p);
      ctx.strokeStyle = this.pencil ? PENCIL[stroke.kind === 'none' ? 'other' : 'us'] : stroke.kind === 'attack' ? '#ffcf5a' : stroke.kind === 'hold' ? '#8cc8ff' : '#cfc6b4'; ctx.lineWidth = 4 / k; ctx.stroke(p);
    }
  }

  /** Attacks the scouts have seen being prepared against you: on top of everything, armies included. */
  threats(ctx: CanvasRenderingContext2D, state: GameState, k: number, now: number, moving: boolean, font: string) {
    const geo = this.geom.geo;
    const plan = plannedBlow(state);
    for (const t of [...threatsTo(state), ...(plan ? [plan] : [])]) {
      const T = geo.provinces[t.prov].seed, near = geo.adj[t.prov].filter((q) => state.owner[q] === t.by);
      const from = (near.length ? near : state.countries[t.by].provinces).reduce((a, b) => (geo.dist(b, t.prov) < geo.dist(a, t.prov) ? b : a)), S = geo.provinces[from].seed;
      // it starts well behind their line, so it can be seen at any zoom
      const d = Math.hypot(T[0] - S[0], T[1] - S[1]) || 1, l = Math.max(d, 96 / k), ux = (T[0] - S[0]) / d, uy = (T[1] - S[1]) / d;
      const A: [number, number] = [T[0] - ux * l, T[1] - uy * l];
      this.arrow(ctx, smooth([A, [T[0], T[1]]]), true, 'ready', k, now, moving, RED);
      const x = A[0], y = A[1] - (uy < -0.3 ? -20 : 20) / k, text = `${t === plan ? 'Planned attack' : 'Attack'} ${t.weeks === 1 ? 'next week' : `in about ${t.weeks} weeks`}`;
      if (this.pencil) { pencilNote(ctx, text, x, y, k, 'them'); continue; }
      ctx.font = `700 ${12.5 / k}px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const wd = ctx.measureText(text).width / 2 + 8 / k;
      ctx.fillStyle = 'rgba(58,10,5,0.95)'; ctx.strokeStyle = '#ff9a86'; ctx.lineWidth = 1 / k;
      ctx.beginPath(); ctx.roundRect(x - wd, y - 11 / k, wd * 2, 22 / k, 5 / k); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffe1d9'; ctx.fillText(text, x, y);
    }
  }

  /** The country you are looking at, and whom it is at odds with: a red thread to each, with what it is about. */
  rivalries(ctx: CanvasRenderingContext2D, state: GameState, id: number, k: number, font: string) {
    const geo = this.geom.geo, C = state.countries[id];
    if (!C?.alive) return;
    const S = geo.provinces[C.capital].seed, put: [number, number][] = [];
    for (const f of feudsOf(state, id).slice(0, 3)) {
      const x = f.a === id ? f.b : f.a;
      if (f.heat < 0.4 || areAtWar(state, id, x)) continue;
      const T = geo.provinces[state.countries[x].capital].seed, pts = smooth([[S[0], S[1]], [T[0], T[1]]]), line = new Path2D();
      pts.forEach(([a, b], i) => (i ? line.lineTo(a, b) : line.moveTo(a, b)));
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(30,6,3,0.7)'; ctx.lineWidth = 4.4 / k; ctx.stroke(line);
      ctx.strokeStyle = `rgba(255,${Math.round(150 - 90 * f.heat)},${Math.round(120 - 80 * f.heat)},0.95)`; ctx.lineWidth = 2.2 / k; ctx.setLineDash([7 / k, 6 / k]); ctx.stroke(line); ctx.setLineDash([]);
      for (const E of [S, T]) { ctx.beginPath(); ctx.arc(E[0], E[1], 4 / k, 0, 6.283); ctx.fillStyle = '#ffb09f'; ctx.fill(); ctx.strokeStyle = '#2e0804'; ctx.lineWidth = 1.4 / k; ctx.stroke(); }
      if (Math.hypot(T[0] - S[0], T[1] - S[1]) * k < 46) continue; // too close together for words
      const m = pts[Math.round(pts.length * 0.62)], text = f.about.replace(/^the /, '');
      let y = m[1];
      while (put.some((q) => Math.abs(q[0] - m[0]) < 150 / k && Math.abs(q[1] - y) < 23 / k)) y += 24 / k;
      put.push([m[0], y]);
      if (this.pencil) { pencilNote(ctx, text, m[0], y, k, 'them', 14.5); continue; }
      ctx.font = `600 ${12 / k}px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const wd = ctx.measureText(text).width / 2 + 7 / k;
      ctx.fillStyle = 'rgba(40,10,6,0.92)'; ctx.strokeStyle = 'rgba(255,154,134,0.8)'; ctx.lineWidth = 1 / k;
      ctx.beginPath(); ctx.roundRect(m[0] - wd, y - 10 / k, wd * 2, 20 / k, 5 / k); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffe1d9'; ctx.fillText(text, m[0], y);
    }
  }

  /** The pact against the player: a thread from each member to its leader, and arrows from the armies that would march. */
  pact(ctx: CanvasRenderingContext2D, state: GameState, k: number, now: number, moving: boolean, font: string) {
    const L = leagueOf(state), geo = this.geom.geo;
    if (!L) return;
    const at = (id: number) => geo.provinces[state.countries[id].capital].seed, S = at(L.lead), T = at(L.aim), put: [number, number][] = [];
    ctx.lineCap = 'round';
    for (const { c } of L.members) {
      if (c === L.lead) continue;
      const M = at(c), line = new Path2D();
      smooth([[M[0], M[1]], [S[0], S[1]]]).forEach(([a, b], i) => (i ? line.lineTo(a, b) : line.moveTo(a, b)));
      ctx.strokeStyle = 'rgba(30,6,3,0.7)'; ctx.lineWidth = 4.4 / k; ctx.stroke(line);
      ctx.strokeStyle = 'rgba(255,150,120,0.9)'; ctx.lineWidth = 2 / k; ctx.setLineDash([7 / k, 6 / k]); ctx.stroke(line); ctx.setLineDash([]);
    }
    for (const c of fighters(state, geo, L)) {
      const M = at(c), d = Math.hypot(T[0] - M[0], T[1] - M[1]) || 1, l = Math.min(d, 220 / k);
      if (d * k < 30) continue;
      this.arrow(ctx, smooth([[T[0] - ((T[0] - M[0]) / d) * l, T[1] - ((T[1] - M[1]) / d) * l], [T[0], T[1]]]), c === L.lead, 'ready', k, now, moving, RED);
    }
    for (const { c } of L.members) {
      const M = at(c), text = state.countries[c].name;
      ctx.beginPath(); ctx.arc(M[0], M[1], (c === L.lead ? 6 : 4) / k, 0, 6.283); ctx.fillStyle = '#ffb09f'; ctx.fill(); ctx.strokeStyle = '#2e0804'; ctx.lineWidth = 1.4 / k; ctx.stroke();
      let y = M[1] - 17 / k;
      while (put.some((q) => Math.abs(q[0] - M[0]) < 120 / k && Math.abs(q[1] - y) < 23 / k)) y -= 24 / k;
      put.push([M[0], y]);
      if (this.pencil) { pencilNote(ctx, text, M[0], y, k, 'them', c === L.lead ? 17 : 14.5); continue; }
      ctx.font = `${c === L.lead ? 700 : 600} ${12 / k}px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const wd = ctx.measureText(text).width / 2 + 7 / k;
      ctx.fillStyle = 'rgba(58,10,5,0.95)'; ctx.strokeStyle = '#ff9a86'; ctx.lineWidth = 1 / k;
      ctx.beginPath(); ctx.roundRect(M[0] - wd, y - 10 / k, wd * 2, 20 / k, 5 / k); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffe1d9'; ctx.fillText(text, M[0], y);
    }
  }

  /** A stand-off, while its card is open: who threatens whom, and the region it is about. */
  quarrel(ctx: CanvasRenderingContext2D, state: GameState, id: number, k: number, now: number, moving: boolean, font: string) {
    const q = state.standoffs?.find((x) => x.id === id), geo = this.geom.geo;
    if (!q || !state.countries[q.a].alive || !state.countries[q.b].alive) return;
    const at = q.ask?.k === 'land' && q.ask.p !== undefined ? q.ask.p : state.countries[q.b].capital, T = geo.provinces[at].seed, M = geo.provinces[state.countries[q.a].capital].seed;
    const d = Math.hypot(T[0] - M[0], T[1] - M[1]) || 1, l = Math.max(60 / k, Math.min(d, 260 / k)), mine = q.a === state.player;
    this.arrow(ctx, smooth([[T[0] - ((T[0] - M[0]) / d) * l, T[1] - ((T[1] - M[1]) / d) * l], [T[0], T[1]]]), true, 'ready', k, now, moving, mine ? BRONZE : RED);
    const w = Math.max(1, q.next - state.tick), text = `${q.ask?.k === 'land' ? geo.provinces[at].name || state.countries[q.b].name : state.countries[q.b].name}${q.stage === 3 && !mine ? `: ${w === 1 ? 'next week' : `in ${w} weeks`}` : ''}`, y = T[1] + (M[1] < T[1] ? 24 : -24) / k;
    if (this.pencil) { pencilNote(ctx, text, T[0], y, k, mine ? 'us' : 'them'); return; }
    ctx.font = `700 ${12.5 / k}px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const wd = ctx.measureText(text).width / 2 + 8 / k;
    ctx.fillStyle = 'rgba(58,10,5,0.95)'; ctx.strokeStyle = '#ff9a86'; ctx.lineWidth = 1 / k;
    ctx.beginPath(); ctx.roundRect(T[0] - wd, y - 11 / k, wd * 2, 22 / k, 5 / k); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffe1d9'; ctx.fillText(text, T[0], y);
  }

  /** Countries whose army stands ready to join the player's war: where they would come from, and when. */
  brinks(ctx: CanvasRenderingContext2D, state: GameState, k: number, now: number, moving: boolean, font: string) {
    const geo = this.geom.geo;
    for (const w of state.wars) {
      const mine = w.attackers.includes(state.player) ? 0 : w.defenders.includes(state.player) ? 1 : -1;
      if (mine < 0) continue;
      for (const b of state.brink ?? []) {
        if (b.w !== w.id || b.go === undefined || !state.countries[b.c].alive) continue;
        const us = b.side === mine, foe = state.countries[b.against].provinces, own = state.countries[b.c].provinces;
        let best: [number, number] | null = null, far = Infinity;
        for (const p of own) for (const q of geo.adj[p]) if (state.owner[q] === b.against && geo.dist(p, q) < far) { far = geo.dist(p, q); best = [p, q]; }
        const S = geo.provinces[best ? best[0] : state.countries[b.c].capital].seed;
        let x = S[0], y = S[1];
        if (best && foe.length) {
          const T = geo.provinces[best[1]].seed, d = Math.hypot(T[0] - S[0], T[1] - S[1]) || 1, l = Math.max(d, 96 / k);
          x = T[0] - ((T[0] - S[0]) / d) * l; y = T[1] - ((T[1] - S[1]) / d) * l;
          this.arrow(ctx, smooth([[x, y], [T[0], T[1]]]), true, 'ready', k, now, moving, us ? BRONZE : RED);
          y += (T[1] - S[1] < 0 ? 20 : -20) / k;
        }
        const n = Math.max(1, b.go - state.tick), text = `${state.countries[b.c].name}: ${us ? 'joins you' : 'joins them'} in ${n} week${n === 1 ? '' : 's'}`;
        if (this.pencil) { pencilNote(ctx, text, x, y, k, us ? 'us' : 'them'); continue; }
        ctx.font = `700 ${12.5 / k}px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const wd = ctx.measureText(text).width / 2 + 8 / k;
        ctx.fillStyle = us ? 'rgba(20,34,20,0.95)' : 'rgba(58,10,5,0.95)'; ctx.strokeStyle = us ? '#a8d8a0' : '#ff9a86'; ctx.lineWidth = 1 / k;
        ctx.beginPath(); ctx.roundRect(x - wd, y - 11 / k, wd * 2, 22 / k, 5 / k); ctx.fill(); ctx.stroke();
        ctx.fillStyle = us ? '#e2f5de' : '#ffe1d9'; ctx.fillText(text, x, y);
      }
    }
  }

  private arrow(ctx: CanvasRenderingContext2D, sp: [number, number][], main: boolean, mode: PlanView['mode'], k: number, now: number, moving: boolean, tint?: string[]) {
    if (this.pencil) { this.drawn.push(...sp); pencilArrow(ctx, sp, k, { side: tint === RED ? 'them' : 'us', main, waits: mode !== 'go', seed: Math.round(sp[sp.length - 1][0] * 10) }); return; }
    const col = tint ?? (main ? GOLD : BRONZE);
    const len: number[] = [0];
    for (let i = 1; i < sp.length; i++) len.push(len[i - 1] + Math.hypot(sp[i][0] - sp[i - 1][0], sp[i][1] - sp[i - 1][1]));
    const L = len[len.length - 1];
    if (!(L > 0)) return;
    const W = Math.min((main ? 11 : 7.5) / k, L * 0.16), head = Math.min(W * 2.6, L * 0.4), stop = L - head;
    const l: [number, number][] = [], r: [number, number][] = [];
    let base: [number, number, number, number] | null = null;
    for (let i = 0; i < sp.length; i++) {
      const a = sp[Math.max(0, i - 1)], b = sp[Math.min(sp.length - 1, i + 1)], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / m, ny = (b[0] - a[0]) / m;
      if (len[i] > stop) break;
      const w = W * (0.35 + 0.5 * (len[i] / L));
      l.push([sp[i][0] + nx * w, sp[i][1] + ny * w]); r.push([sp[i][0] - nx * w, sp[i][1] - ny * w]);
      base = [sp[i][0], sp[i][1], nx, ny];
    }
    if (!base) return;
    const tip = sp[sp.length - 1], P = new Path2D(), hw = W * 1.75;
    // the head points from where the body ends to the goal
    const hx = tip[0] - base[0], hy = tip[1] - base[1], hl = Math.hypot(hx, hy) || 1, px = -hy / hl, py = hx / hl;
    l.forEach(([x, y], i) => (i ? P.lineTo(x, y) : P.moveTo(x, y)));
    P.lineTo(base[0] + px * hw, base[1] + py * hw); P.lineTo(tip[0], tip[1]); P.lineTo(base[0] - px * hw, base[1] - py * hw);
    for (let i = r.length - 1; i >= 0; i--) P.lineTo(r[i][0], r[i][1]);
    P.closePath();
    ctx.strokeStyle = 'rgba(12,7,2,0.55)'; ctx.lineWidth = 5 / k; ctx.stroke(P);
    const g = ctx.createLinearGradient(sp[0][0], sp[0][1], tip[0], tip[1]);
    const thin = mode === 'go' ? 'ee' : tint ? 'd0' : mode === 'ready' ? '66' : 'c4';
    g.addColorStop(0, col[1] + (mode === 'go' ? '99' : '33')); g.addColorStop(1, col[0] + thin);
    ctx.fillStyle = g; ctx.fill(P);
    ctx.strokeStyle = mode === 'go' ? col[2] : col[0]; ctx.lineWidth = (mode === 'go' ? 1.4 : 1.8) / k;
    // an attack still waiting for its day is a dashed outline
    if (mode !== 'go') { ctx.setLineDash([7 / k, 5 / k]); ctx.lineDashOffset = moving ? -(now / 60) / k : 0; }
    ctx.stroke(P); ctx.setLineDash([]); ctx.lineDashOffset = 0;
  }
}

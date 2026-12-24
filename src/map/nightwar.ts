/**
 * War on the desktop's night map (night.ts): the red that creeps over your land from the front, the general's pencil, and
 * the armies. Blue is your side, red is theirs, everywhere. The phone draws its war in renderer.ts and planlayer.ts.
 */
import { hash01 } from '../sim/rng';
import { clamp } from '../sim/util';
import { NIGHT_FONT } from './night';

type Ctx = CanvasRenderingContext2D;
type Pt = [number, number];
export type Side = 'us' | 'ally' | 'them' | 'other';
export const PEN_FONT = 'Literata, Georgia, serif';
/** the pencils (a light tone that reads on the dark sea and on the sunlit land), and the dark edge under each stroke */
export const PENCIL = { us: '#a9cdfb', ally: '#a9cdfb', them: '#ff6b52', other: '#c3ccd6' } as const;
const EDGE = 'rgba(9,20,38,0.62)';

/** Your land burns from the front inwards: drawn small and stretched, like the light at your border. `reach` is in map units. */
let sheet: HTMLCanvasElement | null = null;
const S = 0.125;
export function burn(ctx: Ctx, land: Path2D, front: Path2D, reach: number) {
  const m = ctx.getTransform(), w = Math.ceil(ctx.canvas.width * S) + 1, h = Math.ceil(ctx.canvas.height * S) + 1;
  sheet ??= document.createElement('canvas');
  if (sheet.width < w || sheet.height < h) { sheet.width = Math.max(w, sheet.width); sheet.height = Math.max(h, sheet.height); }
  const g = sheet.getContext('2d')!;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, sheet.width, sheet.height);
  g.setTransform(m.a * S, 0, 0, m.d * S, m.e * S, m.f * S);
  g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = 'rgba(178,74,50,0.13)';
  const N = 14;
  for (let i = N; i > 0; i--) { g.lineWidth = reach * 2 * Math.pow(i / N, 1.25); g.stroke(front); }
  ctx.save();
  ctx.clip(land, 'evenodd');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(sheet, 0, 0, w, h, 0, 0, w / S, h / S);
  ctx.restore();
}

/** Evenly spaced points along a line, `step` map units apart. */
function even(p: Pt[], step: number): Pt[] {
  const out: Pt[] = [p[0]];
  let left = step;
  for (let i = 1; i < p.length; i++) {
    let [ax, ay] = p[i - 1];
    const [bx, by] = p[i];
    let l = Math.hypot(bx - ax, by - ay);
    while (l >= left && l > 0) { ax += ((bx - ax) * left) / l; ay += ((by - ay) * left) / l; out.push([ax, ay]); l -= left; left = step; }
    left -= l;
  }
  const end = p[p.length - 1], last = out[out.length - 1];
  if (Math.hypot(end[0] - last[0], end[1] - last[1]) > step * 0.3) out.push(end);
  return out;
}

/** One stroke of a pencil: a dark edge so it reads on any ground, the lead in two passes that do not quite meet, and the grain of the paper. */
function stroke(ctx: Ctx, p: Pt[], k: number, col: string, w: number, seed: number, shown = 1) {
  if (p.length < 2) return;
  const q = even(p, 5 / k), n = Math.max(2, Math.ceil(q.length * shown));
  const lay = (off: number, s: number) => {
    const path = new Path2D();
    for (let i = 0; i < n && i < q.length; i++) {
      const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const j = (off + (hash01('pen', seed, s, i >> 1) - 0.5) * 1.5) / k, x = q[i][0] - ((b[1] - a[1]) / l) * j, y = q[i][1] + ((b[0] - a[0]) / l) * j;
      if (i) path.lineTo(x, y); else path.moveTo(x, y);
    }
    return path;
  };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const body = lay(0, 1), over = lay(w * 0.2, 2);
  ctx.strokeStyle = EDGE; ctx.lineWidth = (w + 2.6) / k; ctx.stroke(body);
  ctx.strokeStyle = col;
  ctx.globalAlpha = 0.78; ctx.lineWidth = w / k; ctx.stroke(body);
  ctx.globalAlpha = 0.6; ctx.lineWidth = (w * 0.56) / k; ctx.stroke(over);
  // the grain: small gaps where the lead skipped over the paper
  ctx.globalAlpha = 0.3; ctx.strokeStyle = 'rgba(20,34,56,1)'; ctx.lineWidth = (w * 0.3) / k;
  ctx.setLineDash([1.6 / k, 5.4 / k, 0.9 / k, 7.3 / k]); ctx.stroke(lay(-w * 0.24, 3)); ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

export interface ArrowLook { side: Side; /** the main attack is the thick one */ main?: boolean; /** still waiting for its day */ waits?: boolean; seed?: number; /** smaller on a small front (0..1) */ size?: number; /** how much of it has been drawn (0..1) */ shown?: number }
/** An arrow in pencil along a bent line: the shaft in one stroke, then the head in two. */
export function pencilArrow(ctx: Ctx, line: Pt[], k: number, o: ArrowLook) {
  if (line.length < 2) return;
  const col = PENCIL[o.side], z = o.size ?? 1, w = (o.main ? 5 : 3.8) * z, seed = o.seed ?? 1, shown = clamp(o.shown ?? 1, 0, 1);
  let L = 0;
  for (let i = 1; i < line.length; i++) L += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
  if (!(L > 0) || shown <= 0) return;
  ctx.save();
  if (o.waits) ctx.globalAlpha = 1;
  stroke(ctx, line, k, col, o.waits ? w * 0.72 : w, seed, Math.min(1, shown / 0.75));
  if (shown > 0.75) {
    const tip = line[line.length - 1], h = Math.min(((o.main ? 21 : 16) * z) / k, L * 0.5), back = even(line, h * 0.9), from = back[Math.max(0, back.length - 2)];
    const a = Math.atan2(tip[1] - from[1], tip[0] - from[0]), u = (shown - 0.75) / 0.25;
    for (const [d, s] of [[2.55, 5], [-2.6, 6]] as const) {
      const e: Pt = [tip[0] + Math.cos(a + d) * h, tip[1] + Math.sin(a + d) * h];
      stroke(ctx, [e, [e[0] + (tip[0] - e[0]) * 0.55 - Math.sin(a) * 0.6 / k, e[1] + (tip[1] - e[1]) * 0.55 + Math.cos(a) * 0.6 / k], tip], k, col, o.waits ? w * 0.72 : w, seed + s, u);
    }
  }
  ctx.restore();
}

/** The line to hold: a long stroke just inside the border, with short ticks towards the enemy. */
export function pencilLine(ctx: Ctx, edges: { pts: Pt[]; to: Pt }[], k: number, side: Side = 'us', shown = 1) {
  edges.forEach((e, n) => {
    const raw = even(e.pts, 13 / k);
    if (raw.length < 2) return;
    // a pencil does not follow every bend of a river
    const p = raw.map((q, i): Pt => { const a = raw[Math.max(0, i - 1)], b = raw[Math.min(raw.length - 1, i + 1)]; return [(a[0] + q[0] * 2 + b[0]) / 4, (a[1] + q[1] * 2 + b[1]) / 4]; });
    const out = p.map((q, i): [number, number] => {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
      const s = nx * (e.to[0] - q[0]) + ny * (e.to[1] - q[1]) < 0 ? -1 : 1;
      return [nx * s, ny * s];
    });
    const inner = p.map((q, i): Pt => [q[0] - (out[i][0] * 7) / k, q[1] - (out[i][1] * 7) / k]);
    stroke(ctx, inner, k, PENCIL[side], 4.6, n + 11, shown);
    for (let i = 1; i < inner.length * shown; i += 2) stroke(ctx, [inner[i], [inner[i][0] + (out[i][0] * 9) / k, inner[i][1] + (out[i][1] * 9) / k]], k, PENCIL[side], 3, i + n * 31);
  });
}

/** A ring drawn round a place that matters. */
export function pencilRing(ctx: Ctx, x: number, y: number, r: number, k: number, side: Side, shown = 1) {
  const pts: Pt[] = [];
  for (let i = 0; i <= 26; i++) { const a = -2.2 + (i / 26) * 6.75, f = 1 + 0.07 * Math.sin(a * 2 + 1) - i * 0.0026; pts.push([x + (Math.cos(a) * r * 1.45 * f) / k, y + (Math.sin(a) * r * f) / k]); }
  stroke(ctx, pts, k, PENCIL[side], 3.2, 77, shown);
}

/** A few words in the margin, in the same hand. `x`, `y` in map units; returns nothing it did not draw. */
export function pencilNote(ctx: Ctx, text: string, x: number, y: number, k: number, side: Side, size = 16) {
  ctx.save();
  ctx.font = `italic 600 ${size / k}px ${PEN_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(8,17,30,0.86)'; ctx.lineWidth = 4.4 / k; ctx.strokeText(text, x, y);
  ctx.fillStyle = side === 'them' ? '#ffc1b3' : side === 'other' ? '#e3e9ef' : '#d5e7ff'; ctx.fillText(text, x, y);
  ctx.restore();
}

export interface Mark { side: Side; label: string; armor: boolean; /** 0..1; shown only when it is low */ org: number; /** the word under it, for the armies you command */ word?: string; num?: string; picked?: boolean; big?: boolean }
const FILL: Record<Side, string> = { us: '#2b5fae', ally: '#4a7cae', them: '#b0362a', other: '#50657b' };
/** How much room a mark needs around its middle: left, top, right, bottom (CSS pixels). */
export function markRoom(o: Mark): [number, number, number, number] {
  const r = o.big ? 12 : 9, wide = Math.max(o.label.length, (o.word?.length ?? 0) * 0.92) * (o.big ? 7 : 6.6);
  return [-r - 3, -r - 2, r + (wide ? 5 + wide : 0) + 5, r + 2];
}
/** An army: a small disc in the colour of its side, and beside it, in plain letters, how many or what it does. Screen coordinates. */
export function armyMark(ctx: Ctx, x: number, y: number, o: Mark, glyph: (ctx: Ctx, x: number, y: number, r: number, armor: boolean) => void) {
  const r = o.big ? 12 : 9;
  ctx.save();
  if (o.picked) { ctx.fillStyle = 'rgba(255,240,205,0.34)'; ctx.beginPath(); ctx.arc(x, y, r + 7, 0, 6.283); ctx.fill(); }
  ctx.fillStyle = 'rgba(6,14,25,0.42)'; ctx.beginPath(); ctx.arc(x + 0.6, y + 1.6, r + 1.6, 0, 6.283); ctx.fill();
  ctx.fillStyle = FILL[o.side]; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
  ctx.lineWidth = 1.5; ctx.strokeStyle = '#f6f1e2'; ctx.stroke();
  // worn out: part of the rim is gone, in amber or red
  if (o.org < 0.6) { ctx.strokeStyle = o.org < 0.35 ? '#ff7a5e' : '#ffc866'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(x, y, r + 0.4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.08, 1 - o.org)); ctx.stroke(); }
  if (o.num) { ctx.fillStyle = '#fff'; ctx.font = `700 ${o.num.length > 2 ? 10 : 12}px ${NIGHT_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.num, x, y + 0.6); } else glyph(ctx, x, y + 0.5, r * 0.74, o.armor);
  const text = o.word ?? o.label;
  if (text) {
    ctx.font = `600 ${o.big ? 13 : 12}px ${NIGHT_FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.lineWidth = 3.4; ctx.strokeStyle = 'rgba(8,18,31,0.84)'; ctx.strokeText(text, x + r + 5, y + 0.6);
    ctx.fillStyle = o.side === 'them' ? '#ffd3c8' : '#eef5fd'; ctx.fillText(text, x + r + 5, y + 0.6);
  }
  ctx.restore();
}

/** Where the fighting is: an ember, with two short strokes across it (a click opens the battle). */
export function ember(ctx: Ctx, x: number, y: number, heat: number, beat = 0.5, size = 1) {
  const r = (15 + 9 * heat + 2.5 * beat) * size, x3 = 3.6 * Math.max(0.8, size), g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, 'rgba(255,246,214,0.98)'); g.addColorStop(0.16, 'rgba(255,190,96,0.92)'); g.addColorStop(0.42, `rgba(255,104,38,${(0.5 + 0.12 * beat).toFixed(2)})`); g.addColorStop(1, 'rgba(255,60,20,0)');
  ctx.save();
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
  ctx.strokeStyle = 'rgba(70,16,6,0.92)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - x3, y - x3); ctx.lineTo(x + x3, y + x3); ctx.moveTo(x + x3, y - x3); ctx.lineTo(x - x3, y + x3); ctx.stroke();
  ctx.restore();
}

/** left, top, right, bottom, and how much it matters that nothing covers it (1 if left out) */
export type Box = [number, number, number, number, number?];
/** The spots tried, nearest first: rings of twelve around the place itself. */
const STEPS: Pt[] = [[0, 0]];
for (const r of [20, 32, 46, 62, 80]) for (let i = 0; i < 12; i++) { const a = -Math.PI / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 6); STEPS.push([Math.cos(a) * r * 1.15, Math.sin(a) * r]); }
/** The nearest place where a mark covers no name and no other mark; the spot itself is added to `taken`. */
export function clearSpot(x: number, y: number, room: Box, taken: Box[]): Pt {
  const at = (d: Pt): Box => [x + d[0] + room[0], y + d[1] + room[1], x + d[0] + room[2], y + d[1] + room[3]];
  const cover = (b: Box) => { let a = 0; for (const q of taken) { const w = Math.min(b[2], q[2]) - Math.max(b[0], q[0]), h = Math.min(b[3], q[3]) - Math.max(b[1], q[1]); if (w > 0 && h > 0) a += w * h * (q[4] ?? 1); } return a; };
  let best = STEPS[0], least = Infinity;
  // (a small overlap is better than an army drawn far from where it stands)
  for (const d of STEPS) { const c = cover(at(d)), n = c + (d[0] * d[0] + d[1] * d[1]) * 0.09; if (n < least) { least = n; best = d; } if (c === 0) break; }
  taken.push(at(best));
  return best;
}

/** How a town's name was drawn: enough to draw it again on top of a battle. */
export interface Said { t: string; fs: number; bold: boolean; /** to the right (1) or the left (-1) of its dot */ dir: 1 | -1; gap: number; prov: number; seen: number }
/** A town that is being fought over is written in white over the fire, the arrows and the red ground. */
export function townInFire(ctx: Ctx, x: number, y: number, n: Said) {
  ctx.save();
  ctx.globalAlpha = n.seen; ctx.font = `${n.bold ? 700 : 600} ${n.fs}px ${NIGHT_FONT}`; ctx.textAlign = n.dir > 0 ? 'left' : 'right'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(16,14,20,0.9)';
  ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(x, y, n.bold ? 4 : 2.9, 0, 6.283); ctx.stroke(); ctx.fill();
  ctx.lineWidth = 4.6; ctx.strokeText(n.t, x + n.dir * n.gap, y); ctx.fillText(n.t, x + n.dir * n.gap, y);
  ctx.restore();
}
/** Is this spot (pixels, `pad` around it) on one of the names? */
export const onName = (x: number, y: number, pad: number, names: Box[]) => names.some((n) => x > n[0] - pad && x < n[2] + pad && y > n[1] - pad && y < n[3] + pad);

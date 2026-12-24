/**
 * Election night on the desktop's map: your country goes dark when the polls close, and every region that votes for you
 * comes back into the light when it reports. The count itself runs in ui/Career.tsx, which writes `p` here.
 */
import { NIGHT_FONT } from './night';

export interface VoteRegion { name: string; provs: number[]; /** its part of the voters (0..1) */ w: number; /** your votes, in percent */ share: number; /** when it reports (0..1 of the count) */ at: number }
export const tally: { cur: { seq: number; regions: VoteRegion[]; p: number } | null } = { cur: null };

const seen = new Map<string, number>(), paths = new Map<string, Path2D>();
const FADE = 700;
/** Draws in screen coordinates; true while something is still changing. `land` gives the shape of a province. */
export function drawVote(ctx: CanvasRenderingContext2D, V: { k: number; x: number; y: number }, land: (p: number) => Path2D, seed: (p: number) => [number, number], weight: (p: number) => number, now: number): boolean {
  const T = tally.cur;
  if (!T) { seen.clear(); paths.clear(); return false; }
  let moving = T.p < 1;
  const boxes: [number, number, number, number][] = [], marks: { r: VoteRegion; x: number; y: number; f: number }[] = [];
  T.regions.forEach((r, i) => {
    const key = `${T.seq}/${i}`;
    let path = paths.get(key);
    if (!path) { path = new Path2D(); for (const p of r.provs) path.addPath(land(p)); paths.set(key, path); }
    if (T.p >= r.at && !seen.has(key)) seen.set(key, now);
    const f = seen.has(key) ? Math.min(1, (now - seen.get(key)!) / FADE) : 0;
    if (seen.has(key) && f < 1) moving = true;
    const yours = r.share >= 50, dark = 0.76 * (yours ? 1 - f : 1);
    ctx.save();
    ctx.translate(V.x, V.y); ctx.scale(V.k, V.k);
    if (dark > 0.01) { ctx.fillStyle = `rgba(8,17,28,${dark.toFixed(3)})`; ctx.fill(path, 'evenodd'); }
    if (!yours && f > 0) { ctx.fillStyle = `rgba(132,34,26,${(0.34 * f).toFixed(3)})`; ctx.fill(path, 'evenodd'); }
    ctx.restore();
    // the biggest town of the region carries its result
    const big = r.provs.reduce((a, b) => (weight(b) > weight(a) ? b : a), r.provs[0]), s = seed(big);
    marks.push({ r, x: s[0] * V.k + V.x, y: s[1] * V.k + V.y, f });
  });
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  for (const m of marks.sort((a, b) => b.r.w - a.r.w)) {
    const name = m.r.name.replace(/ & the capital$/, ''), yours = m.r.share >= 50, lit = yours && m.f > 0.5;
    ctx.font = `600 14px ${NIGHT_FONT}`;
    const w = ctx.measureText(name).width / 2 + 4;
    // two towns close together: the smaller one moves up or down until it has room
    // (on a small map it has none, and the list beside the map says it)
    let y = NaN;
    for (const d of [0, -14, 14, -28, 28]) { const b: [number, number, number, number] = [m.x - w, m.y + d - 19, m.x + w, m.y + d + 18]; if (!boxes.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) { boxes.push(b); y = m.y + d; break; } }
    if (Number.isNaN(y)) continue;
    const text = (t: string, dy: number, size: number, bold: number, a: number) => {
      ctx.font = `${bold} ${size}px ${NIGHT_FONT}`; ctx.globalAlpha = a;
      ctx.lineWidth = 3; ctx.strokeStyle = lit ? 'rgba(244,240,214,0.7)' : 'rgba(8,16,26,0.75)'; ctx.strokeText(t, m.x, y + dy);
      ctx.fillStyle = lit ? '#17222d' : yours ? '#e9f0f7' : m.f > 0 ? '#ffd3c8' : '#a9bfd4'; ctx.fillText(t, m.x, y + dy);
    };
    text(name, m.f > 0 ? -11 : 0, 14, 600, m.f > 0 ? 1 : 0.75);
    if (m.f > 0) text(`${m.r.share.toFixed(0)}%`, 8, 20, 700, m.f);
  }
  ctx.restore();
  return moving;
}

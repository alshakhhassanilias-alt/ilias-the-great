/**
 * Election night on the desktop's map: your country goes dark when the polls close, and every region that votes for you
 * comes back into the light when it reports. The count itself runs in ui/Career.tsx, which writes `p` here.
 */
import { NIGHT_FONT } from './night';

export interface VoteRegion { name: string; provs: number[]; /** its part of the voters (0..1) */ w: number; /** your votes, in percent */ share: number; /** when it reports (0..1 of the count) */ at: number }
export const tally: { cur: { seq: number; regions: VoteRegion[]; p: number } | null } = { cur: null };

const seen = new Map<string, number>(), paths = new Map<string, Path2D>();
const FADE = 700;
/** a share of the votes in whole numbers, except where that would say 50 to 50 */
export const votes = (v: number) => (Math.round(v) === 50 && Math.abs(v - 50) >= 0.05 ? v.toFixed(1) : v.toFixed(0));
/** Draws in screen coordinates; true while something is still changing. `land` gives the shape of a province, `room` the part of the screen without words. */
export function drawVote(ctx: CanvasRenderingContext2D, V: { k: number; x: number; y: number }, land: (p: number) => Path2D, seed: (p: number) => [number, number], weight: (p: number) => number, now: number, room: [number, number, number, number]): boolean {
  const T = tally.cur;
  if (!T) { seen.clear(); paths.clear(); return false; }
  let moving = T.p < 1;
  const boxes: [number, number, number, number][] = [], marks: { r: VoteRegion; path: Path2D; x: number; y: number; f: number }[] = [];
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
    marks.push({ r, path, x: s[0] * V.k + V.x, y: s[1] * V.k + V.y, f });
  });
  ctx.save();
  const all = new Path2D(); for (let i = 0; i < T.regions.length; i++) all.addPath(paths.get(`${T.seq}/${i}`)!);
  const dpr = ctx.getTransform().a; // (a point is tested in the canvas' own pixels)
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  for (const m of marks.sort((a, b) => b.r.w - a.r.w)) {
    const name = m.r.name.replace(/ & the capital$/, ''), yours = m.r.share >= 50, sun = yours && m.f > 0.5;
    ctx.font = `600 14px ${NIGHT_FONT}`;
    const w = ctx.measureText(name).width / 2 + 4;
    // two towns close together: the smaller one moves up or down, or elsewhere in its own region,
    // and where there is no room it stands outside the country with a line to its place
    let x = m.x, y = m.y, found = false, out = false;
    const on = (p: Path2D, sx: number, sy: number) => ctx.isPointInPath(p, ((sx - V.x) / V.k) * dpr, ((sy - V.y) / V.k) * dpr, 'evenodd');
    const fits = (sx: number, sy: number) => {
      const b: [number, number, number, number] = [sx - w, sy - 19, sx + w, sy + 18];
      if (boxes.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) return false;
      boxes.push(b); x = sx; y = sy; return true;
    };
    for (const d of [0, -14, 14, -28, 28]) if (fits(m.x, m.y + d)) { found = true; break; }
    for (let ring = 20; !found && ring < 170; ring += 10) for (let a = 0; a < 16 && !found; a++) {
      const sx = m.x + Math.cos((a * Math.PI) / 8) * ring, sy = m.y + Math.sin((a * Math.PI) / 8) * ring;
      if (on(m.path, sx - w * 0.85, sy) && on(m.path, sx, sy - 12) && on(m.path, sx, sy + 12) && on(m.path, sx + w * 0.85, sy)) found = fits(sx, sy);
    }
    for (let ring = 56; !found && ring < 260; ring += 22) for (let a = 0; a < 16 && !found; a++) {
      const sx = m.x + Math.cos((a * Math.PI) / 8) * ring * 1.3, sy = m.y + Math.sin((a * Math.PI) / 8) * ring;
      if (sx - w < room[0] || sx + w > room[2] || sy - 20 < room[1] || sy + 20 > room[3] || on(all, sx, sy)) continue;
      found = out = fits(sx, sy);
    }
    if (!found) continue;
    if (out) {
      const dx = m.x - x, dy = m.y - y, t = Math.min(Math.abs(w / (dx || 1)), Math.abs(20 / (dy || 1)), 1);
      ctx.beginPath(); ctx.moveTo(x + dx * t, y + dy * t); ctx.lineTo(m.x, m.y); ctx.strokeStyle = 'rgba(233,240,247,0.7)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.beginPath(); ctx.arc(m.x, m.y, 2.4, 0, 7); ctx.fillStyle = '#e9f0f7'; ctx.fill();
    }
    const lit = sun && !out; // (outside the country it stands on the night)
    const text = (t: string, dy: number, size: number, bold: number, a: number) => {
      ctx.font = `${bold} ${size}px ${NIGHT_FONT}`; ctx.globalAlpha = a;
      ctx.lineWidth = 3; ctx.strokeStyle = lit ? 'rgba(244,240,214,0.7)' : 'rgba(8,16,26,0.75)'; ctx.strokeText(t, x, y + dy);
      ctx.fillStyle = lit ? '#17222d' : sun ? '#f6e8c4' : yours ? '#e9f0f7' : m.f > 0 ? '#ffd3c8' : '#a9bfd4'; ctx.fillText(t, x, y + dy);
    };
    text(name, m.f > 0 ? -11 : 0, 14, 600, m.f > 0 ? 1 : 0.75);
    if (m.f > 0) text(`${votes(m.r.share)}%`, 8, 20, 700, m.f);
  }
  ctx.restore();
  return moving;
}

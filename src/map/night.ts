/**
 * The desktop's map: the world lies in the dark with its cities lit, and only your own country is in daylight.
 *
 * What is drawn when:
 *   - `nightSheet`: the terrain picture turned to night, made once per size of picture;
 *   - `Lights`: the lights of cities, towns and the land between them, painted into the terrain cache (which is only
 *     redrawn when the view leaves it), so a map that is dragged or at rest pays nothing for them;
 *   - `paintNight`: borders, coasts and your country in daylight. It has fewer strokes than the phone's map, not more.
 *
 * The phone keeps the painted atlas of renderer.ts.
 */
import type { GameState } from '../sim/types';
import type { MapGeometry } from './geometry';
import { hash01 } from '../sim/rng';
import { clamp } from '../sim/util';
import { burn } from './nightwar';

export const NIGHT_FONT = '"Archivo", WOIcons, "Segoe UI", system-ui, sans-serif';
export const DAY_EDGE = '#fffaf0';
const TEX_W = 1000, TEX_H = 520;
/** how far the light reaches past your border (CSS px), and how many map units one relief tile covers */
export const GLOW_REACH = 60;
export const RELIEF = 9;
type Ctx = CanvasRenderingContext2D;
type Sheet = HTMLCanvasElement | HTMLImageElement;

/** The painted terrain at night: drained of colour, darkened to slate blue, the sea nearly black. */
export function nightSheet(src: Sheet): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  const g = c.getContext('2d', { alpha: false })!;
  const wash = (op: GlobalCompositeOperation, col: string) => { g.globalCompositeOperation = op; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); };
  g.drawImage(src, 0, 0);
  wash('saturation', 'hsla(0,0%,50%,0.68)');
  wash('multiply', 'rgb(56,76,101)');
  wash('screen', 'rgb(11,21,33)');
  g.globalCompositeOperation = 'source-over';
  return c;
}

/** One round glow, stamped thousands of times. */
function glow(core: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  q.addColorStop(0, 'rgba(255,232,186,1)'); q.addColorStop(core, 'rgba(255,186,104,0.52)'); q.addColorStop(core * 2.4, 'rgba(255,160,80,0.17)'); q.addColorStop(1, 'rgba(255,140,60,0)');
  g.fillStyle = q; g.fillRect(0, 0, 64, 64);
  return c;
}

/**
 * Hills and hollows seen from above: a tileable relief, lit from the north-west. The terrain picture has four dots to a
 * map unit, so from close up it is a blur; this lies over it and stays sharp.
 */
export function reliefTile(size = 512): HTMLCanvasElement {
  const h = new Float32Array(size * size);
  for (const [cells, amp] of [[6, 1], [13, 0.62], [29, 0.36], [61, 0.2], [127, 0.1]] as [number, number][]) {
    const g: number[] = [];
    for (let i = 0; i < cells * cells; i++) g.push(hash01('relief', cells, i));
    const ease = (t: number) => t * t * (3 - 2 * t);
    for (let y = 0; y < size; y++) {
      const fy = (y / size) * cells, y0 = Math.floor(fy), ty = ease(fy - y0), r0 = (y0 % cells) * cells, r1 = ((y0 + 1) % cells) * cells;
      for (let x = 0; x < size; x++) {
        const fx = (x / size) * cells, x0 = Math.floor(fx), tx = ease(fx - x0), a = x0 % cells, b = (x0 + 1) % cells;
        const v = (g[r0 + a] * (1 - tx) + g[r0 + b] * tx) * (1 - ty) + (g[r1 + a] * (1 - tx) + g[r1 + b] * tx) * ty;
        h[y * size + x] += amp * (1 - Math.abs(2 * v - 1)); // ridges, not bubbles
      }
    }
  }
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const q = c.getContext('2d')!, img = q.createImageData(size, size), at = (x: number, y: number) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const v = clamp(128 + (at(x + 1, y + 1) - at(x - 1, y - 1)) * 620, 30, 226), i = (y * size + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  q.putImageData(img, 0, 0);
  return c;
}

/** The light that spills over your border, drawn small and stretched: soft without a blur, and a tenth of the work. */
const GLOW = 0.125;
let glowSheet: HTMLCanvasElement | null = null;
function spill(ctx: Ctx, path: Path2D, px: number, war = false) {
  const m = ctx.getTransform(), w = ctx.canvas.width, h = ctx.canvas.height, sw = Math.ceil(w * GLOW) + 1, sh = Math.ceil(h * GLOW) + 1;
  glowSheet ??= document.createElement('canvas');
  if (glowSheet.width < sw || glowSheet.height < sh) { glowSheet.width = Math.max(sw, glowSheet.width); glowSheet.height = Math.max(sh, glowSheet.height); }
  const g = glowSheet.getContext('2d')!;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, glowSheet.width, glowSheet.height);
  g.setTransform(m.a * GLOW, 0, 0, m.d * GLOW, m.e * GLOW, m.f * GLOW);
  g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = war ? 'rgba(255,128,92,0.036)' : 'rgba(255,238,200,0.034)';
  const N = 13;
  for (let i = N; i > 0; i--) { g.lineWidth = (px * 2 * Math.pow(i / N, 1.35)) / m.a; g.stroke(path); }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(glowSheet, 0, 0, sw, sh, 0, 0, sw / GLOW, sh / GLOW);
  ctx.restore();
}

interface Place { x: number; y: number; pop: number }
export class Lights {
  private big = glow(0.17);
  private small = glow(0.3);
  /** the lights of the countryside, worked out for a region when it first comes into view: x, y, size */
  private rural = new Map<number, Float32Array>();
  private wealth: number[] = [];
  constructor(private geom: MapGeometry, private cities: Place[], private towns: Place[]) {}

  /** How brightly a country is lit follows its output for its size, as in a photograph from space. */
  private bright(state: GameState): number[] {
    if (this.wealth.length === state.countries.length) return this.wealth;
    const area = state.countries.map(() => 0);
    this.geom.geo.provinces.forEach((p) => { area[p.country0] += p.area; });
    return (this.wealth = state.countries.map((c, i) => clamp((Math.log10(Math.max(1e6, c.eco.gdp) / Math.max(1, area[i])) - 8) / 2.6, 0.06, 1)));
  }
  private ruralOf(p: number, lit: number): Float32Array {
    let pts = this.rural.get(p);
    if (pts) return pts;
    const gp = this.geom.geo.provinces[p], b = gp.bbox, out: number[] = [];
    const n = Math.round(clamp(gp.area * 1.5, 5, 46) * lit);
    for (let i = 0; i < n; i++) {
      const x = b[0] + (b[2] - b[0]) * hash01('lx', p, i), y = b[1] + (b[3] - b[1]) * hash01('ly', p, i);
      if (this.geom.holds(p, x, y)) out.push(x, y, 0.35 + 0.65 * Math.pow(hash01('ls', p, i), 3));
    }
    pts = Float32Array.from(out);
    this.rural.set(p, pts);
    return pts;
  }
  /** `ctx` is in map units; `k` is the number of pixels per unit. */
  draw(ctx: Ctx, state: GameState | null, k: number, box: [number, number, number, number], rich: boolean) {
    const [x0, y0, x1, y1] = box;
    const z = clamp(Math.sqrt(k / 15), 0.36, 1.5);
    ctx.globalCompositeOperation = 'lighter';
    const stamp = (s: HTMLCanvasElement, x: number, y: number, r: number, a: number) => { ctx.globalAlpha = a; const u = r / k; ctx.drawImage(s, x - u, y - u, 2 * u, 2 * u); };
    if (state && rich && k > 3.2) {
      const lit = this.bright(state), share = clamp((k - 3) / 8, 0.12, 1), a = clamp(k / 14, 0.4, 0.8);
      this.geom.geo.provinces.forEach((gp, p) => {
        const b = gp.bbox;
        if (b[2] < x0 || b[0] > x1 || b[3] < y0 || b[1] > y1) return;
        const pts = this.ruralOf(p, lit[gp.country0] ?? 0.3), n = Math.ceil(pts.length / 3 * share) * 3;
        for (let i = 0; i < n; i += 3) stamp(this.small, pts[i], pts[i + 1], 3.1 * pts[i + 2] * z, a);
      });
    }
    for (const t of this.towns) if (t.x > x0 && t.x < x1 && t.y > y0 && t.y < y1) stamp(this.small, t.x, t.y, 4.6 * z, k > 3 ? 0.62 : 0.4);
    for (const c of this.cities) {
      if (c.x < x0 || c.x > x1 || c.y < y0 || c.y > y1) continue;
      stamp(this.big, c.x, c.y, (6 + 8.5 * Math.min(3.2, Math.sqrt(Math.max(c.pop, 1e5) / 1e6))) * z, 0.8);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}

export interface NightPaint {
  geom: MapGeometry;
  /** the terrain by day, for your own country */
  day: Sheet | null;
  relief: CanvasPattern | null;
  /** the country in daylight (none while nothing is chosen on the start screen) */
  lit: number | null;
  /** the lit country's land as one path */
  litPath: Path2D | null;
  /** countries at war with you */
  enemies: Set<number>;
  /** where the enemy stands on your border, and how far the red reaches into your land from there (map units) */
  front: Path2D | null;
  reach: number;
  /** the political map: no country colours, only light. The data maps keep theirs. */
  political: boolean;
  colors: string[];
  stripe: (color: string) => CanvasPattern;
  rivers: Path2D[];
  lakes: Path2D;
  rich: boolean;
  dpr: number;
  /** the map is being moved: the cheap picture */
  draft: boolean;
}
export interface NightPaths { inner: Path2D; coast: Path2D; land: Path2D; ally: Path2D | null; enemy: Path2D | null; player: Path2D | null; front: Path2D | null }

/** Everything of the base layer that lies on the night terrain. `ctx` is in map units at `k` pixels per unit. */
export function paintNight(ctx: Ctx, state: GameState, k: number, zoomIn: number, provs: number[], paths: NightPaths, o: NightPaint) {
  const own = state.owner, land = o.geom.provPaths;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  if (o.political) {
    if (o.enemies.size) { ctx.fillStyle = 'rgba(190,44,32,0.17)'; for (const p of provs) if (o.enemies.has(own[p])) ctx.fill(land[p], 'evenodd'); }
  } else {
    ctx.globalAlpha = 0.6;
    for (const p of provs) { ctx.fillStyle = o.colors[own[p]] || '#555'; ctx.fill(land[p], 'evenodd'); }
    ctx.globalAlpha = 1;
  }

  // occupied land, hatched in the colour of the country it belongs to until it is integrated
  const hatch = (p: number, col: string) => {
    const pat = o.stripe(col);
    pat.setTransform(new DOMMatrix().scale(1 / k));
    ctx.globalAlpha = 0.14 + 0.42 * (1 - state.integ[p]);
    ctx.fillStyle = pat; ctx.fill(land[p], 'evenodd');
    ctx.globalAlpha = 1;
  };
  const taken = provs.filter((p) => own[p] !== state.core[p] && state.countries[state.core[p]].alive);
  for (const p of taken) if (own[p] !== o.lit && state.core[p] !== o.lit) hatch(p, o.colors[state.core[p]]);
  // what was yours has gone dark
  for (const p of taken) if (state.core[p] === o.lit) {
    ctx.fillStyle = 'rgba(34,7,7,0.74)'; ctx.fill(land[p], 'evenodd');
    const pat = o.stripe('rgba(255,92,66,0.95)'); pat.setTransform(new DOMMatrix().scale(1 / k));
    ctx.globalAlpha = 0.46; ctx.fillStyle = pat; ctx.fill(land[p], 'evenodd'); ctx.globalAlpha = 1;
  }

  ctx.fillStyle = '#0d1b2a'; ctx.fill(o.lakes, 'evenodd');
  if (zoomIn > 3.5) { ctx.strokeStyle = 'rgba(13,27,42,0.8)'; ctx.lineWidth = 1.1 / k; ctx.stroke(o.rivers[0]); ctx.stroke(o.rivers[1]); }

  if (zoomIn >= 2.6) {
    ctx.strokeStyle = `rgba(170,200,230,${clamp((zoomIn - 2.6) * 0.03, 0.03, 0.15).toFixed(3)})`; ctx.lineWidth = 0.7 / k;
    ctx.stroke(paths.inner);
  }
  ctx.strokeStyle = 'rgba(150,185,220,0.3)'; ctx.lineWidth = 0.9 / k; ctx.stroke(paths.coast);
  const b = clamp(0.24 + zoomIn * 0.022, 0.26, 0.42);
  if (o.rich && !o.draft && zoomIn > 2) { ctx.strokeStyle = 'rgba(6,13,22,0.4)'; ctx.lineWidth = 3.6 / k; ctx.stroke(paths.land); }
  ctx.strokeStyle = `rgba(176,203,230,${b.toFixed(2)})`; ctx.lineWidth = clamp(0.8 + zoomIn * 0.04, 0.8, 1.3) / k; ctx.stroke(paths.land);
  if (paths.ally) { ctx.strokeStyle = 'rgba(128,186,244,0.3)'; ctx.lineWidth = 1 / k; ctx.stroke(paths.ally); }
  if (paths.enemy) { ctx.strokeStyle = 'rgba(255,104,80,0.75)'; ctx.lineWidth = 1.4 / k; ctx.stroke(paths.enemy); }

  // your country, in daylight
  if (paths.player && o.litPath) {
    if (o.rich && !o.draft) {
      spill(ctx, paths.player, clamp(10 + zoomIn * 4.4, 12, GLOW_REACH) * o.dpr, o.political && o.enemies.size > 0);
    }
    ctx.save();
    ctx.clip(o.litPath, 'evenodd');
    ctx.fillStyle = '#dcdcae'; ctx.fillRect(0, 0, TEX_W, TEX_H);
    if (o.political) {
      if (o.day) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(o.day, 0, 0, TEX_W, TEX_H); }
      // the closer you come, the more the picture's blur gives way to an even tone and to the sharp relief
      ctx.fillStyle = `rgba(233,229,200,${clamp(0.14 + zoomIn * 0.014, 0.16, 0.4).toFixed(3)})`; ctx.fillRect(0, 0, TEX_W, TEX_H);
      if (o.relief && o.rich && !o.draft && zoomIn > 2.2) {
        o.relief.setTransform(new DOMMatrix().scale(RELIEF / 512));
        ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = clamp((zoomIn - 2.2) / 9, 0, 0.62);
        ctx.fillStyle = o.relief; ctx.fillRect(0, 0, TEX_W, TEX_H);
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      }
      ctx.strokeStyle = 'rgba(66,102,124,0.72)';
      ctx.lineWidth = clamp(0.9 + zoomIn * 0.08, 0.9, 2) / k; ctx.stroke(o.rivers[0]);
      if (zoomIn > 2) { ctx.lineWidth = clamp(0.5 + zoomIn * 0.06, 0.6, 1.4) / k; ctx.stroke(o.rivers[1]); }
      if (zoomIn > 5) { ctx.globalAlpha = 0.6; ctx.lineWidth = 0.9 / k; ctx.stroke(o.rivers[2]); ctx.globalAlpha = 1; }
      ctx.fillStyle = 'rgba(84,122,146,0.85)'; ctx.fill(o.lakes, 'evenodd');
    } else if (o.lit !== null) { ctx.fillStyle = o.colors[o.lit] || '#ddb'; ctx.fillRect(0, 0, TEX_W, TEX_H); }
    ctx.restore();
    if (o.front && o.political && o.rich) burn(ctx, o.litPath, o.front, o.reach);
    for (const p of taken) if (own[p] === o.lit) hatch(p, 'rgba(70,58,40,0.9)');
    if (zoomIn >= 2) {
      ctx.save(); ctx.clip(o.litPath, 'evenodd');
      ctx.strokeStyle = `rgba(44,52,40,${clamp(0.12 + zoomIn * 0.02, 0.14, 0.36).toFixed(2)})`; ctx.lineWidth = 0.9 / k;
      ctx.setLineDash([3 / k, 3 / k]); ctx.stroke(paths.inner); ctx.setLineDash([]);
      ctx.restore();
    }
    ctx.strokeStyle = o.political && o.enemies.size ? '#ffe2d5' : DAY_EDGE; ctx.lineWidth = clamp(1.1 + zoomIn * 0.09, 1.1, 2.1) / k; ctx.stroke(paths.player);
  }
  if (paths.front) {
    if (o.rich) { ctx.strokeStyle = 'rgba(255,84,40,0.13)'; ctx.lineWidth = 17 / k; ctx.stroke(paths.front); }
    ctx.strokeStyle = 'rgba(255,86,44,0.34)'; ctx.lineWidth = 8 / k; ctx.stroke(paths.front);
    ctx.strokeStyle = 'rgba(255,96,56,0.98)'; ctx.lineWidth = 3 / k; ctx.stroke(paths.front);
    ctx.strokeStyle = 'rgba(255,232,196,0.95)'; ctx.lineWidth = 1 / k; ctx.stroke(paths.front);
  }
}

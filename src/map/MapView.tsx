import { useEffect, useRef, useState } from 'react';
import { store, useStore } from '../state/store';
import { MapGeometry } from './geometry';
import { MapRenderer } from './renderer';
import { areAtWar, getRelation } from '../sim/relations';
import { shortName } from '../sim/util';
import { toggleFocus } from '../sim/actions';
import { actArmyTarget } from '../sim/armies';
import { sfx } from '../audio';
import { readStroke } from '../sim/warplan';
import { attackCandidates } from '../sim/war';
import { PlanButton } from '../ui/WarPlan';
import { isDesk } from '../ui/desk';
import { orderNow } from '../ui/WarMoment';
import { yearNow } from '../ui/YearDesk';
import { sceneAt } from '../ui/scene';
import { sketchOf } from '../sim/sketch';

let geomSingleton: MapGeometry | null = null;
const getGeom = () => (geomSingleton ??= new MapGeometry(store.geo));

interface Props {
  /** interaction mode: "play" selects countries/provinces in a running game, "pick" is used on the start screen */
  onPick?: (country: number, province: number) => void;
  insetBottom?: () => number;
  /** focus the selected country when first shown (game) vs show the whole world (start screen) */
  focusOnMount?: boolean;
}

export function MapView({ onPick, insetBottom, focusOnMount = true }: Props) {
  useStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLCanvasElement>(null);
  const battleRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const rendRef = useRef<MapRenderer | null>(null);
  const [tip, setTip] = useState<{ x: number; y: number; text: string; sub: string } | null>(null);
  const lastFocus = useRef(focusOnMount ? -1 : store.focusRequest);

  // create renderer + animation loop
  useEffect(() => {
    const canvas = canvasRef.current!;
    const wrap = wrapRef.current!;
    const r = new MapRenderer(canvas, overlayRef.current!, getGeom(), () => store.state, labelRef.current, battleRef.current);
    r.night = isDesk(); r.framed = focusOnMount;
    rendRef.current = r;
    (window as unknown as { __renderer?: MapRenderer }).__renderer = r;
    const coarse = !!window.matchMedia?.('(pointer: coarse)').matches;
    // on Auto, a level this machine was once stepped down to is remembered (a slow laptop should not have to stutter
    // for a minute every session before it is noticed again)
    const remembered = (): number => { try { const v = Number(localStorage.getItem('wo-auto-quality')); return Number.isFinite(v) && localStorage.getItem('wo-auto-quality') !== null ? v : 2; } catch { return 2; } };
    const pickQuality = (): 0 | 1 | 2 => store.graphics === 'high' ? 2 : store.graphics === 'medium' ? 1 : store.graphics === 'low' ? 0 : (Math.min(coarse ? 1 : 2, remembered()) as 0 | 1 | 2);
    let quality = pickQuality();
    let graphics = store.graphics;
    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      // backing resolution: up to 2x on desktops, 1.5x on phones, 1x in low quality (far cheaper to paint)
      const cap = quality === 0 ? 1 : coarse || quality === 1 ? 1.5 : 2;
      r.quality = quality; store.quality = quality; r.night = isDesk();
      // and a budget of pixels: the base layer (the view plus a margin) is redrawn whole, so on big high-DPI screens it is
      // drawn a little under full resolution rather than costing tens of milliseconds every time a border moves
      const m = Math.max(rect.width, rect.height) * 0.24, area = (rect.width + m) * (rect.height + m);
      const budget = quality === 2 ? 7.2e6 : 4.5e6;
      r.resize(rect.width, rect.height, Math.max(1, Math.min(window.devicePixelRatio || 1, cap, Math.sqrt(budget / Math.max(1, area)))));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    let raf = 0;
    let lastDraw = 0;
    // automatic graphics: if frames keep coming in slow while the clock runs, step the effects down (never back up on its own)
    let lastT = 0, samples = 0, slow = 0, drew = false;
    // a map on which nothing moves asks for no frames: a timer looks for changes, and the hand on the mouse or a key wakes it at once
    let resting = 0, active = performance.now();
    const next = () => {
      if (r.dirty || r.animating(store.state) || performance.now() - Math.max(lastDraw, active) < 500) raf = requestAnimationFrame(loop);
      else resting = window.setTimeout(() => { resting = 0; loop(performance.now()); }, 60);
    };
    const wake = (e: Event) => { if (e.type !== 'keydown' && !(e.target instanceof HTMLCanvasElement)) return; active = performance.now(); if (resting) { clearTimeout(resting); resting = 0; raf = requestAnimationFrame(loop); } };
    const WAKE = ['pointermove', 'pointerdown', 'wheel', 'keydown'] as const;
    for (const e of WAKE) window.addEventListener(e, wake, { passive: true, capture: true });
    const loop = (t: number) => {
      if (graphics !== store.graphics) { graphics = store.graphics; quality = pickQuality(); resize(); }
      const dt = t - lastT; lastT = t;
      // judged on frames that followed real drawing (the clock running, or the map being dragged or zoomed), so a slow
      // machine is noticed when you move the map as well, not only while time passes
      const busy = drew; drew = false;
      if (store.graphics === 'auto' && busy && !store.preview && dt < 1000) {
        samples++; if (dt > 42) slow++;
        if (samples >= 90) {
          if (slow / samples > 0.33 && quality > 0) { quality = (quality - 1) as 0 | 1; resize(); try { localStorage.setItem('wo-auto-quality', String(quality)); } catch { /* storage unavailable */ } store.toast(quality === 1 ? 'Graphics lowered a notch for smoother play (Settings → Graphics).' : 'Graphics set to Fast to keep the game smooth (Settings → Graphics).', 'info'); }
          samples = 0; slow = 0;
        }
      }
      // distant artillery when you are zoomed in on a running battle
      if (r.battleVisible && store.sound && store.speed > 0 && r.view.k > r.fitK * 2.2 && Math.random() < 0.012) sfx('boom');
      r.step(t);
      if (r.dirty) { r.dirty = false; lastDraw = t; r.draw(); drew = true; }
      // ambient animation: every frame in Beautiful (about 30 fps while the clock runs, so the simulation gets its share), ~18 fps otherwise
      else if (r.animating(store.state) && t - lastDraw > (quality === 2 ? (store.speed > 0 ? 30 : 12) : 55)) { lastDraw = t; r.draw(); drew = true; }
      next();
    };
    raf = requestAnimationFrame(loop);
    (window as unknown as { __map?: MapRenderer }).__map = r;
    return () => { cancelAnimationFrame(raf); clearTimeout(resting); for (const e of WAKE) window.removeEventListener(e, wake, { capture: true }); ro.disconnect(); };
  }, []);

  // sync renderer with store (runs every store notification)
  const s = store.state;
  const r = rendRef.current;
  if (r) {
    r.mode = store.mapMode;
    r.plain = store.preview;
    r.selected = store.selected;
    r.showRivalries = isDesk();
    r.showPact = isDesk() && !!s && store.inboxOpen !== null && s.inbox.some((x) => x.uid === store.inboxOpen && x.id.startsWith('league_'));
    { const it = isDesk() && s && store.inboxOpen !== null ? s.inbox.find((x) => x.uid === store.inboxOpen && x.id.startsWith('standoff_')) : undefined; r.quarrel = it ? it.data.k : null; }
    r.selectedProv = store.selectedProv;
    r.running = store.speed > 0 && !store.preview;
    r.selectedArmy = store.selectedArmy;
    const d = store.planDraft, wp = s?.warplan;
    r.planning = !!d;
    r.plan = d ? { arrows: d.arrows, hold: d.hold, mode: 'draft' } : wp && !store.preview ? { arrows: wp.arrows, hold: Object.keys(wp.hold).map(Number), mode: wp.begun === undefined ? 'ready' : 'go' } : null;
    if (!d) r.planStroke = null;
    r.dirty = true;
  }
  // the plan opens on the front (unless you are already looking at it)
  const lastLook = useRef(store.planLook);
  useEffect(() => {
    const rr = rendRef.current, st = store.state;
    if (!rr || !st || !store.planDraft || lastLook.current === store.planLook) return;
    lastLook.current = store.planLook;
    const me = st.countries[st.player], home = store.geo.provinces[me.capital].seed, far = (q: number) => Math.hypot(store.geo.provinces[q].seed[0] - home[0], store.geo.provinces[q].seed[1] - home[1]);
    const w = st.wars.find((x) => x.attackers.includes(st.player) || x.defenders.includes(st.player));
    const front = [...(w ? attackCandidates(st, store.geo, me, w).filter((c) => !c.amphibious).map((c) => c.prov) : []), ...store.planDraft.arrows.map((a) => a.path[a.path.length - 1])].sort((a, b) => far(a) - far(b)).slice(0, 10);
    if (!front.length) return;
    const phone = window.innerWidth < 900, low = phone ? 400 : 230;
    const seen = front.filter((p) => { const q = store.geo.provinces[p].seed, x = q[0] * rr.view.k + rr.view.x, y = q[1] * rr.view.k + rr.view.y; return x > 60 && x < rr.w - 30 && y > 30 && y < rr.h - low; }).length;
    if (seen >= Math.min(3, front.length) && rr.view.k > rr.fitK * 3) return;
    const xs = front.map((p) => store.geo.provinces[p].seed[0]), ys = front.map((p) => store.geo.provinces[p].seed[1]), pad = 5;
    rr.focusBox([Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad], low, 0);
  });
  // a war begins (desktop): the front comes into view, clear of the words on the left, and the general draws on it
  const lastWar = useRef(-1), begins = isDesk() ? orderNow(s) : null;
  if (r) r.sketch = begins && !begins.aside ? begins.w.id : null;
  // words over the map (desktop): no names behind them, and for a night of its own (an election, the end of a career, talks) the country in question beside them
  const scene = isDesk() ? sceneAt(s) : null, lastScene = useRef('');
  const reading = store.drawer.open === 'help' && isDesk() ? Math.min(r ? r.w * 0.96 : 0, 700) : 0; // the guide (guide.css)
  if (r && isDesk()) r.wordsTo = reading || (store.preview || store.planDraft || !focusOnMount ? 0 : yearNow(s) === 'open' && s?.plan?.pending ? Math.min(r.w * 0.94, 740) : scene || (begins && !begins.aside) || store.splash ? (window.innerWidth < 1240 ? r.w * 0.62 + 24 : Math.min(r.w * 0.52, 700)) : 0); // (the widths of .talks and .scene-in in career.css)
  useEffect(() => {
    const rr = rendRef.current, st = store.state;
    if (!isDesk() || !rr || !st) return;
    const o = orderNow(st), sp = store.splash, w = o?.w ?? (sp?.kind === 'war' ? st.wars.find((x) => x.attackers.includes(sp.a) && x.defenders.includes(sp.d)) : undefined), over = !w && sp?.kind === 'peace', id = store.preview ? -1 : w ? w.id * 1000 + st.player : over ? -2 - sp.rec.id * 1000 - st.player : -1;
    if (id === lastWar.current) return;
    lastWar.current = id;
    if (id === -1) return;
    const S = w ? sketchOf(st, store.geo, w) : { theirs: [], ours: [], hold: [] }, at = [...S.theirs.map((b) => b.prov), ...S.ours.map((b) => (b.sea ? b.prov : b.from))].map((p) => store.geo.provinces[p].seed), home = getGeom().focusBox(st, st.player, true);
    // a big country does not fit beside the words: then only the part that is at war
    const box: [number, number, number, number] = !at.length || Math.max(...[home, ...at.map((q) => [q[0], q[1], q[0], q[1]])].map((b) => b[2])) - Math.min(home[0], ...at.map((q) => q[0])) < 75 && home[3] - home[1] < 55 ? home : [Infinity, Infinity, -Infinity, -Infinity];
    for (const q of S.hold.length && S.hold.length < 40 ? [...at, ...S.hold.map((p) => store.geo.provinces[p].seed)] : at) { box[0] = Math.min(box[0], q[0] - 4); box[1] = Math.min(box[1], q[1] - 4); box[2] = Math.max(box[2], q[0] + 4); box[3] = Math.max(box[3], q[1] + 4); }
    const mx = (box[0] + box[2]) / 2, my = (box[1] + box[3]) / 2, tight = (v: number, m: number) => m + (v - m) * 0.74;
    rr.focusBox([tight(box[0], mx), tight(box[1], my), tight(box[2], mx), tight(box[3], my)], 0, 0, true, rr.w * 0.4);
  });
  const lastPing = useRef(store.pingSeq);
  useEffect(() => {
    const rr = rendRef.current;
    if (rr && lastPing.current !== store.pingSeq) { lastPing.current = store.pingSeq; if (store.pingProv >= 0) rr.ping(store.pingProv, store.pingColor); }
    if (rr && store.strikes.length) { for (const p of store.strikes) rr.strike(p); store.strikes = []; }
    if (rr && store.callouts.length) { for (const c of store.callouts) rr.callout(c.prov, c.text, c.color); store.callouts = []; }
  });
  useEffect(() => {
    const rr = rendRef.current;
    if (!rr || !store.state || store.selected === null) return;
    if (lastFocus.current === store.focusRequest) return;
    lastFocus.current = store.focusRequest;
    rr.focusBox(getGeom().focusBox(store.state, store.selected, isDesk()), insetBottom?.() ?? 0, 0);
  });

  useEffect(() => {
    const rr = rendRef.current, st = store.state, key = scene?.key ?? '';
    if (!rr || !st || key === lastScene.current) return;
    lastScene.current = key;
    if (scene) {
      const [a, b, c, d] = getGeom().focusBox(st, scene.who, true), z = scene.key.startsWith('vote') ? 0.12 : 0; // (closer on election night: every region carries a number)
      rr.focusBox([a + (c - a) * z, b + (d - b) * z, c - (c - a) * z, d - (d - b) * z], 0, 0, true, rr.w * 0.46);
    }
  });

  // pointer interaction
  useEffect(() => {
    const canvas = wrapRef.current!;
    const pts = new Map<number, { x: number; y: number }>();
    let start = { x: 0, y: 0, t: 0 };
    let moved = 0;
    let pinch = 0;
    let lastMove = 0;
    let dragArmy: number | null = null;
    // drawing the war plan: the regions under the stroke, in order, and how much of it lies in each
    let stroke: { p: number; len: number }[] | null = null;
    let pan = false; // while drawing, the right or middle button (or two fingers) moves the map
    let mid = { x: 0, y: 0 };
    const trace = (a: { x: number; y: number }, b: { x: number; y: number }) => {
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4));
      for (let i = 1; i <= n; i++) {
        const pr = pick(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n), last = stroke![stroke!.length - 1];
        if (pr === null) continue;
        if (last?.p === pr) last.len += Math.hypot(b.x - a.x, b.y - a.y) / n; else stroke!.push({ p: pr, len: 0 });
      }
    };
    const endStroke = () => { stroke = null; store.planStroke = false; const rr = rendRef.current; if (rr) { rr.planStroke = null; rr.dirty = true; } };
    const rel = (e: PointerEvent) => { const b = canvas.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
    const pick = (x: number, y: number) => {
      const rr = rendRef.current!;
      const [wx, wy] = rr.screenToWorld(x, y);
      return getGeom().pick(wx, wy, 7 / rr.view.k);
    };
    const down = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest('.map-zoom')) return;
      try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic or already-released pointer */ }
      const p = rel(e);
      pts.set(e.pointerId, p);
      if (pts.size === 1) { start = { ...p, t: performance.now() }; moved = 0; lastMove = e.timeStamp; }
      // grabbing one of your armies: drag it onto a region to give it an objective
      if (store.planDraft && !onPick) {
        dragArmy = null;
        if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; endStroke(); store.notify(); moved = 99; return; }
        pan = e.button !== 0;
        if (!pan && pts.size === 1) { stroke = []; trace(p, p); setTip(null); }
        return;
      }
      pan = false;
      dragArmy = !onPick && pts.size === 1 && e.button === 0 ? rendRef.current!.hitArmy(p.x, p.y) : null;
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
    };
    const move = (e: PointerEvent) => {
      const rr = rendRef.current!;
      const p = rel(e);
      const prev = pts.get(e.pointerId);
      if (!prev) {
        if (e.pointerType === 'mouse') { if ((e.target as HTMLElement).closest('.map-zoom')) setTip(null); else hover(p.x, p.y); }
        return;
      }
      if (store.planDraft && pts.size === 1 && !pan) {
        moved += Math.abs(p.x - prev.x) + Math.abs(p.y - prev.y);
        pts.set(e.pointerId, p);
        if (!stroke) return;
        trace(prev, p);
        if (moved > 8) {
          const kind = readStroke(store.state!, store.geo, stroke).kind;
          rr.planStroke = { kind, pts: [...(rr.planStroke?.pts ?? [rr.screenToWorld(start.x, start.y)]), rr.screenToWorld(p.x, p.y)] };
          if (!store.planStroke) { store.planStroke = true; store.notify(); }
          rr.dirty = true;
        }
        return;
      }
      if (pts.size === 1 && dragArmy !== null) {
        moved += Math.abs(p.x - prev.x) + Math.abs(p.y - prev.y);
        rr.dragArmy = moved > 6 ? { id: dragArmy, x: p.x, y: p.y, prov: pick(p.x, p.y) } : null;
        rr.dirty = true;
        setTip(null);
      } else if (pts.size === 1) {
        rr.panBy(p.x - prev.x, p.y - prev.y, e.timeStamp - lastMove); lastMove = e.timeStamp;
        if (rr.hoverOwner >= 0) rr.hoverOwner = -1; // the hover highlight would be redrawn on every frame of the drag
        moved += Math.abs(p.x - prev.x) + Math.abs(p.y - prev.y);
        setTip(null);
      } else if (pts.size === 2) {
        pts.set(e.pointerId, p);
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch > 0) rr.zoomNow((a.x + b.x) / 2, (a.y + b.y) / 2, d / pinch);
        if (store.planDraft) { const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; rr.panBy(m.x - mid.x, m.y - mid.y); mid = m; }
        pinch = d;
        moved += 20;
      }
      pts.set(e.pointerId, p);
    };
    const up = (e: PointerEvent) => {
      const p = rel(e);
      const had = pts.has(e.pointerId);
      pts.delete(e.pointerId);
      pinch = 0;
      if (store.planDraft && had) {
        const done = stroke, tap = moved < 8;
        endStroke();
        if (done && e.type === 'pointerup') store.drawPlan(tap ? done.slice(0, 1) : done); else store.notify();
        if (pts.size === 0 && !done) rendRef.current?.releasePan();
        return;
      }
      if (dragArmy !== null && had) {
        const id = dragArmy; dragArmy = null;
        const rr = rendRef.current!;
        rr.dragArmy = null; rr.dirty = true;
        if (moved < 8) { store.selectArmy(store.selectedArmy === id ? null : id); return; }
        const pr = pick(p.x, p.y);
        if (pr !== null) aimArmy(id, pr);
        return;
      }
      if (had && pts.size === 0 && moved < 8 && performance.now() - start.t < 600) click(p.x, p.y);
      else if (had && pts.size === 0) rendRef.current?.releasePan();
    };
    const hover = (x: number, y: number) => {
      const rr = rendRef.current!;
      const st = store.state;
      const ah = rr.hitArmy(x, y);
      if (!store.planDraft && ah !== null && st?.armies) { const a = st.armies.find((q) => q.id === ah); if (a) { setTip({ x, y, text: a.name, sub: 'Click to select · drag onto a region to send it there' }); return; } }
      const bh = rr.hitBattle(x, y);
      if (!store.planDraft && bh && st) { rr.hoverOwner = -1; rr.dirty = true; setTip({ x, y, text: `Battle of ${store.geo.provinces[bh.prov].name}`, sub: 'Click for the battle report' }); return; }
      const pr = pick(x, y);
      if (pr === null || !st) { rr.hoverOwner = -1; setTip(null); rr.dirty = true; return; }
      const o = st.owner[pr];
      rr.hoverOwner = o;
      rr.dirty = true;
      const C = st.countries[o];
      const region = store.geo.provinces[pr].name;
      const fr = st.wars.flatMap((w) => w.fronts).filter((f) => f.prov === pr).sort((a, b) => b.progress - a.progress)[0];
      const war = areAtWar(st, o, st.player);
      const parts = [region];
      if (fr) parts.push(`⚔ ${Math.round(Math.min(1, fr.progress) * 100)}% taken by ${shortName(st.countries[fr.by].name)}`);
      else if (st.core[pr] !== o) parts.push(`occupied ${shortName(st.countries[st.core[pr]].name)} land`);
      parts.push(o === st.player ? 'your country' : war ? 'at war with you' : `relations ${Math.round(getRelation(st, o, st.player))}`);
      setTip({ x, y, text: shortName(C.name), sub: parts.join(' · ') });
    };
    const aimArmy = (id: number, pr: number) => {
      // under a plan, an order to an army is a change of the plan
      if (store.state?.warplan) { store.openWarPlan(); store.drawPlan([{ p: pr, len: 0 }]); return; }
      const r2 = store.act((g) => actArmyTarget(g, store.geo, id, pr));
      if (r2.ok) { const a = store.state?.armies?.find((x) => x.id === id); store.mapCallout(pr, `${a?.name.toUpperCase() ?? 'ARMY'} ${store.state?.owner[pr] === store.state?.player ? '🛡 HOLD' : '➤'}`, '#ffcf5a'); }
      store.selectedArmy = id; store.armyAim = false; store.notify();
    };
    const context = (e: MouseEvent) => {
      // right-click with an army selected: send it there
      if (store.planDraft) { e.preventDefault(); return; }
      if (store.selectedArmy === null || onPick) return;
      e.preventDefault();
      const p = rel(e as unknown as PointerEvent);
      const pr = pick(p.x, p.y);
      if (pr !== null) aimArmy(store.selectedArmy, pr);
    };
    const click = (x: number, y: number) => {
      if (store.selectedArmy !== null && store.armyAim && !onPick) { const pr = pick(x, y); if (pr !== null) aimArmy(store.selectedArmy, pr); return; }
      // battle markers take priority: open the battle report
      const bh = !onPick ? rendRef.current?.hitBattle(x, y) : null;
      if (bh) { store.openBattle({ war: bh.war, prov: bh.prov, by: bh.by }); return; }
      const pr = pick(x, y);
      const st = store.state;
      if (pr === null || !st) { if (!onPick) store.select(null); return; }
      const o = st.owner[pr];
      if (onPick) { onPick(o, pr); return; }
      // manual offensive targeting: clicking an enemy province toggles it as a target
      const me = st.countries[st.player];
      if (o !== st.player && store.atWarWithPlayer(o) && !me.mil.autoAdvance && store.selected === o) {
        store.act((g) => toggleFocus(g, g.player, pr), true);
        return;
      }
      store.select(o, pr);
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const p = rel(e as unknown as PointerEvent);
      rendRef.current!.zoomAt(p.x, p.y, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)));
    };
    const leave = () => { const rr = rendRef.current!; rr.hoverOwner = -1; rr.dirty = true; setTip(null); };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerleave', leave);
    canvas.addEventListener('wheel', wheel, { passive: false });
    // keyboard zoom (+ / −), dispatched by the app's key handler
    const keyZoom = (e: Event) => { const r = rendRef.current; if (r) r.zoomAt(r.w / 2, r.h / 2, (e as CustomEvent<number>).detail); };
    window.addEventListener('wo-zoom', keyZoom);
    canvas.addEventListener('contextmenu', context);
    return () => {
      canvas.removeEventListener('contextmenu', context);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('wheel', wheel);
      window.removeEventListener('wo-zoom', keyZoom);
    };
  }, [onPick]);

  void s;
  const zoomBy = (f: number) => { const rr = rendRef.current; if (rr) rr.zoomAt(rr.w / 2, rr.h / 2, f); };
  return (
    <div className="map-wrap" ref={wrapRef}>
      <canvas ref={canvasRef} className="map-canvas" aria-label="World map" />
      <canvas ref={labelRef} className="map-canvas map-labels" aria-hidden="true" />
      <canvas ref={battleRef} className="map-canvas map-labels" aria-hidden="true" />
      <canvas ref={overlayRef} className="map-overlay" aria-hidden="true" />
      {tip && (
        <div className="map-tip" style={{ left: tip.x + 14, top: tip.y + 14 }}>
          <b>{tip.text}</b>
          <span>{tip.sub}</span>
        </div>
      )}
      <div className="map-zoom">
        <button aria-label="Zoom in" onClick={() => zoomBy(1.6)}>+</button>
        <button aria-label="Zoom out" onClick={() => zoomBy(1 / 1.6)}>−</button>
        <button aria-label="Reset view" onClick={() => { const rr = rendRef.current; if (rr) rr.focusBox([...getGeom().bounds] as [number, number, number, number], 0, 0); }}>⌂</button>
        {!onPick && <PlanButton />}
      </div>
    </div>
  );
}

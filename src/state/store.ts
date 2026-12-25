import type { Place } from '../ui/learn/find';
/**
 * Game store: owns the GameState, the simulation clock (pause / speeds), selection, notifications and saves.
 * The simulation itself is plain TypeScript (src/sim); React only reads from here.
 */
import { drillPlayer, drillSettings, startDrill } from '../sim/drill';
import { justNow } from '../sim/people';
import { isDesk } from '../ui/desk';
import { MAX_ARROWS, readStroke, type PlanDraft } from '../sim/warplan';
import { breakAway, peripheryOf, unite } from '../sim/epochs';
import type { Goal } from '../sim/negotiate';
import { useEffect, useReducer, useSyncExternalStore } from 'react';
import { loadGeo } from '../sim/load';
import { createGame } from '../sim/init';
import { tick as simTick, tickSlices } from '../sim/tick';
import { setInTick } from '../sim/relations';
import { serialize, serializeSlices, deserialize } from '../sim/save';
import { DEFAULT_SETTINGS, type CountryId, type GameState, type LogEntry, type Settings, type WarRecord } from '../sim/types';
import { alliesOf, areAtWar } from '../sim/relations';
import { neighborsOf } from '../sim/diplomacy';
import { eventById } from '../sim/events';
import { titleOf } from '../sim/cards';
import { sfx, setSound, audio, type Sfx } from '../audio';
import type { ActionResult } from '../sim/actions';
import { achieve, saves, type SaveMeta } from '../platform';
import type { Ask } from '../ui/SystemScreens';
import { prefs, setPrefs } from '../prefs';
import { dateLabel } from '../sim/tick';
import { thrillOf, type Cine, type Jolt } from '../thrill';
import { ai, aiOn, connectAi } from '../ai/bridge';
import { saveFile } from '../saveFile';
import { askOrder, askSeason, askTalk } from '../ai/brief';
import { applyAct, applyFx, inOffice, noteOrder, noteTalk, plainAnswer, readOrder, takeAnswer, type Done } from '../sim/will';
import { markOf, type Mark } from '../sim/digest';
import { plainNews, topStories, type Story } from '../sim/newsroom';
import { isCapture, logEvent } from '../sim/log';

export type Tab = 'overview' | 'politics' | 'goals' | 'research' | 'economy' | 'military' | 'diplomacy';
export type MapMode = 'political' | 'blocs' | 'spheres' | 'diplomacy' | 'wealth' | 'power' | 'stability';
/** Ticks (weeks) per real second: a year takes 52s at Slow, 26s at Normal, 13s at Fast. */
export const SPEEDS = [
  { label: 'Pause', tps: 0, hint: 'paused' },
  { label: 'Slow', tps: 1, hint: '1 week per second' },
  { label: 'Normal', tps: 2, hint: '2 weeks per second' },
  { label: 'Fast', tps: 4, hint: '4 weeks per second' },
  { label: 'Very fast', tps: 8, hint: '8 weeks per second' },
  { label: 'Centuries', tps: 60, hint: 'as fast as your computer allows: watch history unfold' },
] as const;
export const DEFAULT_SPEED = 2;

export interface Toast { id: number; text: string; kind: LogEntry['kind']; ok?: boolean }
export interface Drawer { open: 'none' | 'world' | 'settings' | 'menu' | 'peace' | 'help' | 'legacy' | 'record' | 'campaign' | 'summit' | 'operation' | 'bill' | 'save' | 'load'; worldTab: 'rankings' | 'blocs' | 'assembly' | 'wars' | 'news' | 'trophies' | 'history' }

const QUICK = 'Quicksave';

/** the sound of a moment in the log that concerns the player (promises, rivals, stars, coalition) */
function momentSound(text: string, me: string): Sfx | null {
  if (/PROMISE KEPT/.test(text)) return 'promise';
  if (/PROMISE BROKEN/.test(text)) return 'broken';
  if (/STAR WON/.test(text)) return 'star';
  if (/^📈/.test(text)) return 'overtake';
  if (/^📉/.test(text) && text.includes(me)) return 'slip';
  if (/^🎙/.test(text)) return 'rival';
  if (/^✅ Demand met/.test(text)) return 'met';
  if (/^💥 .*(leave your coalition|turn against the regime)/.test(text)) return 'walkout';
  if (/^📋 .* in review/.test(text)) return null; // the State of the Nation rings its own bell
  return null;
}
class Store {
  geo = loadGeo();
  state: GameState | null = null;
  version = 0;
  speed = 0;
  selected: CountryId | null = null;
  selectedProv: number | null = null;
  tab: Tab = 'overview';
  mapMode: MapMode = 'political';
  toasts: Toast[] = [];
  drawer: Drawer = { open: 'none', worldTab: 'rankings' };
  peaceTarget: CountryId | null = null;
  unread = 0;
  sheet: 'peek' | 'half' | 'full' = 'half';
  focusRequest = 0; // bumps when the map should pan to the selected country
  pauseOnWar = true;
  pauseOnDecision = false;
  /** the clock holds while you read a decision, a menu or a dialog, so nothing lapses while your eyes are elsewhere */
  holdWhileReading = (() => { try { return localStorage.getItem('wo-hold') !== '0'; } catch { return true; } })();
  setHoldWhileReading(on: boolean) { this.holdWhileReading = on; try { localStorage.setItem('wo-hold', on ? '1' : '0'); } catch { /* storage unavailable */ } this.notify(); }
  /** pause before a decision with consequences lapses unanswered (urgent ones, or ones with a default outcome) */
  pauseBeforeLapse = true;
  private lapseWarned = new Set<number>();
  /** dialogs that hold the clock while open (negotiation, legacy dossier, ...) */
  private holds = new Set<string>();
  hold(key: string, on: boolean) { const had = this.holds.has(key); if (on) this.holds.add(key); else this.holds.delete(key); if (had !== on) this.notify(); }
  /** why the clock is held right now (null: it is not) */
  get heldBy(): string | null {
    if (!this.holdWhileReading || !this.state || this.preview) return null;
    if (this.inboxOpen !== null && this.state.inbox.some((x) => x.uid === this.inboxOpen)) return 'a decision';
    if (this.holds.size) return [...this.holds][0];
    if (this.drawer.open !== 'none') return 'the menu';
    return null;
  }
  /** graphics: auto adapts to the device (drops effects if frames get slow) */
  graphics: 'auto' | 'high' | 'medium' | 'low' = (() => { try { return (localStorage.getItem('wo-graphics') as 'auto' | 'high' | 'medium' | 'low') || 'auto'; } catch { return 'auto'; } })();
  /** quality currently in use (0 low, 1 medium, 2 high), set by the map view */
  quality: 0 | 1 | 2 = 2;
  setGraphics(g: 'auto' | 'high' | 'medium' | 'low') {
    this.graphics = g;
    try { localStorage.setItem('wo-graphics', g); if (g === 'auto') localStorage.removeItem('wo-auto-quality'); } catch { /* storage unavailable */ } // choosing Auto again starts the detection afresh
    this.notify();
  }
  autoSlow = true;
  reviewSeen = 0;
  /** the battle whose report card is open */
  battle: { war: number; prov: number; by: number } | null = null;
  // ---- drawing the war plan (ui/WarPlan.tsx, map/MapView.tsx) ----
  /** the plan being drawn; null: not drawing */
  planDraft: PlanDraft | null = null;
  planHint = '';
  /** counts up when the map should show the front */
  planLook = 0;
  /** a finger or the mouse is drawing right now */
  planStroke = false;
  private planSpeed = 0;
  openWarPlan() {
    const s = this.state;
    if (!s || this.planDraft) return;
    const p = s.warplan, commit = s.countries[s.player].mil.commit;
    this.planDraft = {
      arrows: (p?.arrows ?? []).map((a) => ({ id: a.id, path: [...a.path] })), hold: Object.keys(p?.hold ?? {}).map(Number),
      force: p?.force ?? (commit < 0.45 ? 0 : commit < 0.75 ? 1 : 2), wait: !p || p.begun !== undefined ? 0 : p.go < 0 ? -1 : Math.max(0, p.go - s.tick),
    };
    this.planLook++; this.planHint = ''; this.planSpeed = this.speed; this.selectedArmy = null; this.battle = null; this.sheet = 'peek';
    if (this.speed) { this.lastSpeed = this.speed; this.setSpeed(0); }
    this.notify();
  }
  closeWarPlan() { this.planDraft = null; this.planStroke = false; if (this.planSpeed && !this.speed) this.setSpeed(this.planSpeed); this.notify(); }
  /** What a stroke (or a tap) over these regions means, added to the drawing. */
  drawPlan(raw: { p: number; len: number }[]) {
    const s = this.state, d = this.planDraft;
    if (!s || !d) return;
    const st = readStroke(s, this.geo, raw), tap = raw.length === 1, goal = st.path[st.path.length - 1];
    this.planHint = st.why ?? '';
    if (st.kind === 'attack') {
      const end = (a: { path: number[] }) => a.path[a.path.length - 1], i = d.arrows.findIndex((a) => end(a) === goal);
      const over = d.arrows.find((a) => a.path.includes(goal)), longer = d.arrows.find((a) => st.path.includes(end(a)));
      if (i >= 0) { const [a] = d.arrows.splice(i, 1); if (!tap) a.path = st.path; if (tap) d.arrows.unshift(a); else d.arrows.splice(i, 0, a); }
      else if (over) this.planHint = `${this.geo.provinces[goal].name || 'That region'} is already on the road to ${this.geo.provinces[end(over)].name || 'your goal'}.`;
      else if (longer) longer.path = st.path; // the same road, further: one attack, not two
      else if (d.arrows.length >= MAX_ARROWS) this.planHint = `${MAX_ARROWS} attacks at most: remove one first.`;
      else d.arrows.push({ id: Math.max(0, ...d.arrows.map((a) => a.id)) + 1, path: st.path });
    } else if (st.kind === 'hold') {
      if (tap && d.hold.includes(goal)) d.hold = d.hold.filter((p) => p !== goal); else d.hold = [...new Set([...d.hold, ...st.path])];
    }
    if (st.kind !== 'none') sfx('confirm');
    this.notify();
  }
  openBattle(b: { war: number; prov: number; by: number } | null) { this.battle = b; this.notify(); }
  breaking: { seq: number; text: string; kind: LogEntry['kind']; prov?: number } | null = null;
  pingSeq = 0; pingProv = -1; pingColor = '#ffd36a';
  /** a dramatic full-width card: a war involving you begins, or one ends (with its result) */
  splash: { kind: 'war'; a: number; d: number } | { kind: 'peace'; rec: WarRecord } | null = null;
  private splashTimer = 0;
  showSplash(sp: NonNullable<Store['splash']>) {
    this.splash = sp;
    clearTimeout(this.splashTimer);
    this.splashTimer = window.setTimeout(() => { this.splash = null; this.notify(); }, sp.kind === 'war' ? 8000 : 10000);
    sfx(sp.kind === 'war' ? 'drums' : sp.rec.winner === 'draw' ? 'peace' : (sp.rec.winner === 'a') === (sp.rec.a === this.state?.player) ? 'fanfare' : 'lost');
  }
  closeSplash() { this.splash = null; clearTimeout(this.splashTimer); this.notify(); }
  // ---- the feel of the game (thrill.ts decides, ui/Thrill.tsx shows)
  /** the screen's physical reaction to a blow or a triumph */
  jolt: (Jolt & { seq: number }) | null = null;
  private joltAt = 0;
  shake(kind: Jolt['kind'], power = 1) {
    if (this.preview) return;
    const now = performance.now();
    if (this.jolt && now - this.joltAt < 500 && this.jolt.power >= power) return; // the bigger blow wins
    this.joltAt = now;
    this.jolt = { seq: (this.jolt?.seq ?? 0) + 1, kind, power };
  }
  /** a moment that takes the whole screen for a few seconds */
  cine: (Cine & { seq: number }) | null = null;
  private cineTimer = 0;
  private cineAt = 0;
  private cineLast = '';
  showCine(c: Cine) {
    if (this.preview) return;
    const now = performance.now();
    if (this.cine && now - this.cineAt < 2600 && c.tone !== 'red') return; // let the last one be read
    if (c.title === this.cineLast && now - this.cineAt < 45000) return; // the same word twice in a minute is noise, not drama
    this.cineLast = c.title;
    this.cineAt = now;
    this.cine = { ...c, seq: (this.cine?.seq ?? 0) + 1 };
    sfx(c.tone === 'gold' ? 'slam-gold' : 'slam');
    clearTimeout(this.cineTimer);
    this.cineTimer = window.setTimeout(() => { this.cine = null; this.notify(); }, 3900);
  }
  closeCine() { this.cine = null; clearTimeout(this.cineTimer); this.notify(); }
  /** regions where something just exploded (a missile, a bomb run, a fallen capital), handed to the map renderer */
  strikes: number[] = [];
  /** election night: the count plays out before the morning paper */
  election: { seq: number; share: number; won: boolean; free: boolean; term: number } | null = null;
  closeElection() { this.election = null; this.notify(); }
  /** floating words over the map ("CAPTURED", "ENCIRCLED" ...), handed to the map renderer */
  callouts: { prov: number; text: string; color: string }[] = [];
  private lastHist = 0;
  /** army group selected on the map (and whether the next map click sets its objective) */
  selectedArmy: number | null = null;
  armyAim = false;
  selectArmy(id: number | null) { this.selectedArmy = id; this.armyAim = false; this.notify(); }
  /** Legacy: newest term newspaper already read, and whether the history book was closed */
  termSeen = 0;
  cableSeen = 0;
  /** the last round of world reactions the player has dismissed */
  voiceSeen = 0;
  bookSeen = false;
  get sound() { return audio.enabled; }
  setSound(on: boolean) { setSound(on); this.notify(); }
  inboxOpen: number | null = null;
  /** desktop: the foreign offer being read (it opens from the home screen's list) */
  offerOpen: number | null = null;
  /** the negotiating table, when open */
  nego: { them: number; goal: Goal } | null = null;
  /** the war room, when open (a running war, or a past one from the history) */
  warRoom: { id: number; past?: boolean } | null = null;
  openWarRoom(id: number, past = false) { this.warRoom = { id, past }; this.notify(); }
  openNego(them: number, goal: Goal) { this.nego = { them, goal }; this.notify(); }
  /** the leader a summit is being prepared with (summit.ts; the summit itself lives in the game state) */
  summitWith: number | null = null;
  openSummit(them: number) { this.summitWith = them; if (this.speed !== 0) { this.lastSpeed = this.speed; this.speed = 0; } this.drawer = { ...this.drawer, open: 'summit' }; this.notify(); }
  private lastInboxUid = 0;
  rippleSeen = '';
  helpStep = 0;
  /** the guide (desktop, ui/learn): the page that is open ('' = the contents), "What is this?" switched on, and a thing being shown */
  guidePage = '';
  pointing = false;
  showing: { place: Place; until: number } | null = null;
  preview = true; // true while showing the start-screen world
  private listeners = new Set<() => void>();
  private lastSeq = -1;
  private toastId = 1;
  private acc = 0;
  private raf = 0;
  private last = 0;
  private notifyTimer = 0;
  private lastNotify = 0;

  subscribe = (fn: () => void) => { this.listeners.add(fn); return () => this.listeners.delete(fn); };
  getVersion = () => this.version;
  /** true when the latest notification came from the player (click, key), false when it came from the clock */
  lastUser = true;
  notify(force = true, user = force) {
    const now = performance.now();
    if (!force && now - this.lastNotify < 90) {
      // throttled: make sure the latest state still gets rendered shortly afterwards
      if (!this.notifyTimer) this.notifyTimer = window.setTimeout(() => { this.notifyTimer = 0; this.notify(true, false); }, 100);
      return;
    }
    this.lastUser = user;
    this.lastNotify = now;
    this.version++;
    this.listeners.forEach((l) => l());
  }

  // ---- lifecycle ----
  newGame(settings: Settings, player: CountryId) {
    this.pending = null;
    // every new game is its own world: a fresh seed (unless one was chosen on purpose)
    // (a world can be replayed or shared by its seed: ?seed=12345 in the address)
    const fixed = typeof location !== 'undefined' ? Number(new URLSearchParams(location.search).get('seed')) : NaN;
    if (settings.seed === DEFAULT_SETTINGS.seed) settings = { ...settings, seed: Number.isFinite(fixed) && fixed > 0 ? fixed : (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0 };
    this.state = createGame(this.geo, settings, player);
    this.preview = false;
    this.afterLoad(player);
    // the first game starts with the walkthrough (How to play stays in the menu)
    if (prefs.walk < 0) setPrefs(isDesk() ? { walk: 99, lesson: settings.drill ? '' : 'first', lessonAt: 0 } : { walk: 0 });
  }
  /** The practice war of the last lesson. The game being played is saved first, and `endDrill` brings it back. */
  async startDrill() {
    const s = this.state;
    if (!this.preview && s && !s.settings.drill) {
      const slot = 'Before the practice war';
      if (!(await this.saveAs(slot, true))) return false; // the message says why; without a save the game would be lost
      setPrefs({ drillBack: slot });
    } else if (this.preview) setPrefs({ drillBack: '' });
    this.drawer.open = 'none';
    this.newGame(drillSettings(), drillPlayer());
    startDrill(this.state!, this.geo);
    this.lastSeq = this.state!.logSeq - 1; this.lastStory = this.state!.logSeq - 1;
    this.notify();
    return true;
  }
  /** Out of the exercise: back to the game that waited, or to the first screen. */
  async endDrill() {
    const back = prefs.drillBack;
    setPrefs({ drillBack: '' });
    this.planDraft = null;
    if (!back || !(await this.loadSlot(back))) this.quitToMenu();
  }
  /** World shown behind the start screen (never simulated). */
  startPreview() {
    void connectAi(() => this.notify());
    this.pending = null;
    this.state = createGame(this.geo, { ...DEFAULT_SETTINGS }, 0);
    this.preview = true;
    this.speed = 0;
    this.selected = null;
    this.notify();
  }
  setPreviewPlayer(id: CountryId) {
    const s = this.state;
    if (!s || !this.preview) return;
    s.countries[s.player].isPlayer = false;
    s.player = id;
    s.countries[id].isPlayer = true;
    this.selected = id;
    this.notify();
  }
  private afterLoad(player: CountryId) {
    const s = this.state!;
    this.selected = player;
    this.selectedProv = null;
    this.tab = 'overview';
    this.speed = 0;
    this.toasts = [];
    this.unread = 0;
    this.lastSeq = s.logSeq - 1; this.lastStory = s.logSeq - 1;
    this.lastInboxUid = s.nextInbox - 1;
    this.lastHist = s.warHistory?.length ?? 0;
    this.termSeen = s.stats.reviewTerm ?? 0;
    this.cableSeen = s.stats.cableSeq ?? 0;
    this.voiceSeen = s.stats.voiceSeq ?? 0;
    this.bookSeen = false;
    this.room = 'none'; this.orderCard = null; this.report = null; this.talkWith = null; this.holds.delete('the command room');
    this.pointing = false; this.showing = null; this.planDraft = null;
    if (prefs.lesson === 'war' && !s.settings.drill) setPrefs({ lesson: '', lessonAt: 0 });
    this.planOpen = false;
    this.scenSeen = !!s.scen?.done;
    this.scenResultOpen = false;
    this.scenClosed = s.scen?.done?.tick ?? -1;
    this.achSent = new Set();
    this.splash = null; this.callouts = []; this.jolt = null; this.cine = null; this.election = null; this.strikes = []; this.saving = null;
    this.focusRequest++;
    this.startLoop();
    this.notify();
  }
  /** floating feedback over the screen ("−$12B", "Law passed"): rises and fades where you clicked */
  pops: { id: number; x: number; y: number; text: string; tone: 'good' | 'bad' | 'gold' }[] = [];
  private popSeq = 0;
  pop(text: string, x: number, y: number, tone: 'good' | 'bad' | 'gold' = 'gold') {
    const id = ++this.popSeq;
    this.pops.push({ id, x, y, text, tone });
    if (this.pops.length > 6) this.pops.shift();
    window.setTimeout(() => { this.pops = this.pops.filter((p) => p.id !== id); this.notify(); }, 1400);
    this.notify();
  }
  /** one-click fixes used (desk, mission card, goals): the walkthrough watches it */
  deskActs = 0;
  /** bumps on every player action (panels that are costly to compute cache on it and on the week) */
  actSeq = 0;
  /** the State of the Nation, opened by hand (it opens by itself every January) */
  planOpen = false;
  openPlan(on = true) { this.planOpen = on; this.notify(); }
  /** the scenario result has been shown */
  scenSeen = false;
  scenResultOpen = false;
  /** the result was closed (keep playing) */
  scenClosed = -1;
  quitToMenu() { this.speed = 0; this.stopLoop(); this.drawer.open = 'none'; this.startPreview(); }

  // ---- clock ----
  setSpeed(i: number) {
    if (i > 0) this.lastSpeed = i;
    this.speed = i;
    this.acc = 0;
    this.notify();
  }
  lastSpeed = DEFAULT_SPEED;
  togglePause() { if (this.speed === 0) this.setSpeed(this.lastSpeed || DEFAULT_SPEED); else { this.lastSpeed = this.speed; this.setSpeed(0); } }
  stepOnce() { if (this.state) { this.flushTick(); this.runTicks(1, false); this.notify(); } }
  private startLoop() {
    if (this.raf) return;
    this.last = performance.now();
    const loop = (t: number) => {
      // while the clock stands still a slow timer looks after it: asking for frames all the time keeps a laptop busy for nothing
      if (this.state && (this.speed === 0 || this.heldBy) && !this.pending && !this.jumping && !this.saving) this.rest = window.setTimeout(() => loop(performance.now()), 60);
      else this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.25, (t - this.last) / 1000);
      this.last = t;
      if (!this.state || this.state.victory?.achieved === false) return;
      if (this.jumping) return; // jump() runs the weeks itself
      if (this.saving) return; // an autosave is being written (a few frames)
      if (this.speed === 0 || this.heldBy) { if (this.pending) { this.flushTick(); this.notify(false); } return; }
      this.acc = Math.min(3, this.acc + dt * SPEEDS[this.speed].tps);
      // run the simulation in slices within a small time budget per frame: drawing always gets its share
      const s = this.state, t0 = performance.now();
      let weeks = 0;
      while (performance.now() - t0 < (this.speed >= 5 ? this.sliceBudget + 9 : this.speed >= 4 ? this.sliceBudget + 3 : this.sliceBudget)) {
        if (!this.pending) { if (this.acc < 1) break; this.acc -= 1; this.pending = tickSlices(s, this.geo); }
        setInTick(true);
        let r: IteratorResult<void>;
        const dbg = (globalThis as { __sliceLog?: [string, number][] }).__sliceLog, ts = dbg ? performance.now() : 0;
        try { r = this.pending.next(); }
        catch (err) {
          // a bug in the simulation: pause and report it instead of failing every frame
          setInTick(false);
          this.pending = null; this.speed = 0;
          this.onSimError?.(err);
          this.toast('The simulation hit an error and paused. A report was saved; you can save your game and carry on.', 'danger');
          this.notify();
          return;
        } finally { setInTick(false); }
        if (dbg) dbg.push([(globalThis as { __simSlice?: string }).__simSlice ?? '?', performance.now() - ts]);
        if (r.done) {
          this.pending = null; weeks++;
          const tl = dbg ? performance.now() : 0;
          this.processLog();
          if (dbg) dbg.push(['processLog', performance.now() - tl]);
          const ta = dbg ? performance.now() : 0;
          if (this.autosaveDue(s.tick)) this.autosave();
          if (dbg) dbg.push(['autosave', performance.now() - ta]);
          if (this.speed === 0) break; // an event (e.g. war against us) paused the clock
        }
      }
      const tn = performance.now();
      if (weeks > 0) this.notify(false);
      const dbg = (globalThis as { __sliceLog?: [string, number][] }).__sliceLog;
      if (dbg && weeks > 0) dbg.push(['notify', performance.now() - tn]);
    };
    this.raf = requestAnimationFrame(loop);
  }
  /** the week being simulated right now (in slices), if any */
  private pending: Generator<void> | null = null;
  /** milliseconds of simulation per frame */
  sliceBudget = 7;
  /** finish the week in progress at once (before saving, stepping or changing games) */
  flushTick() {
    if (!this.pending) return;
    setInTick(true);
    try { while (!this.pending.next().done) { /* finish */ } } finally { setInTick(false); }
    this.pending = null;
    this.processLog();
  }
  private rest = 0;
  private stopLoop() { if (this.raf) cancelAnimationFrame(this.raf); clearTimeout(this.rest); this.raf = 0; }
  private runTicks(n: number, respectPause: boolean) {
    const s = this.state!;
    for (let i = 0; i < n; i++) {
      simTick(s, this.geo);
      this.processLog();
      if (respectPause && this.speed === 0) break; // an event (e.g. war against us) paused the clock
    }
    if (this.autosaveDue(s.tick)) this.autosave();
  }
  private campPause = -1;
  private lastStory = -1;
  private processLog() {
    const s = this.state!;
    // the campaign is played week by week: a full hand of campaign days stops the clock so it is never over in seconds
    const cm = s.campaign;
    if (cm && !this.preview && cm.days >= 3 && this.campPause !== s.tick && this.speed !== 0) {
      this.campPause = s.tick; this.lastSpeed = this.speed; this.speed = 0;
      this.toast('🗳 Three campaign days in hand: spend them in Campaign HQ, or your team acts without you.', 'info');
    }
    // something has happened to one of your people: their name, over their town (desktop, and not while there is a war to look at)
    const folk = isDesk() && !this.preview && !s.wars.some((w) => w.attackers.includes(s.player) || w.defenders.includes(s.player)) ? justNow(s) : null;
    if (folk) this.callouts.push({ prov: folk.p.home, text: folk.p.name.split(' ')[0], color: folk.line.up > 0 ? '#a9d6a6' : folk.line.up < 0 ? '#f0a797' : '#ffd36a' });
    // the badge counts stories, not lines
    for (const x of s.news ?? []) if (x.seq > this.lastStory) { this.unread++; this.lastStory = x.seq; }
    for (const e of s.log) {
      if (e.seq <= this.lastSeq) continue;
      this.lastSeq = e.seq;
      const mine = e.countries.includes(s.player);
      // an election is not a headline: it is a night of counting (ui/Thrill.tsx), so the banner must not give the result away
      const vote = !this.preview && mine && s.stats.lastVote !== undefined && /^🗳 (ELECTION|PARTY CONGRESS|PALACE COUP):.*( wins a | loses with |is ousted)/.exec(e.text);
      if (e.big && !vote) this.announce(e);
      if (!this.preview) {
        const th = thrillOf(e, s.player, e.big ? this.relevant(e) : false);
        if (th.jolt) this.shake(th.jolt.kind, th.jolt.power);
        if (th.cine && !this.splash) this.showCine(th.cine);
        // the bill (bill.ts): the clock stops the week before the vote, and on vote night the roll call takes the screen
        if (mine && /^⏳ THE VOTE IS NEXT WEEK/.test(e.text) && this.speed !== 0) { this.lastSpeed = this.speed; this.speed = 0; this.toast('📜 The vote is next week: last moves in the whip\'s room.', 'info'); }
        if (mine && /^🗳 THE VOTE:/.test(e.text)) { if (this.speed !== 0) { this.lastSpeed = this.speed; this.speed = 0; } this.drawer = { ...this.drawer, open: 'bill' }; }
        if (mine && /THE CAMPAIGN BEGINS/.test(e.text)) { if (this.speed !== 0) { this.lastSpeed = this.speed; this.speed = 0; } this.drawer = { ...this.drawer, open: 'campaign' }; }
        if (th.strike !== undefined) { this.strikes.push(th.strike); if (this.strikes.length > 6) this.strikes.shift(); }
        if (vote) {
          this.election = { seq: e.seq, share: s.stats.lastVote!, won: / wins a /.test(e.text), free: vote[1] === 'ELECTION', term: s.legacy?.term ?? 1 };
          if (this.speed !== 0) { this.lastSpeed = this.speed; this.speed = 0; }
        }
      }
      if (!this.preview && mine && e.kind === 'war' && /declared war on/.test(e.text)) this.showSplash({ kind: 'war', a: e.countries[0], d: e.countries[1] });
      if (!this.preview && e.prov !== undefined && (mine || e.big)) {
        const tag = e.tag === 'freed' ? (mine ? (e.countries[2] === s.player ? 'LOST' : 'FREED') : '') : isCapture(e) ? (e.countries[0] === s.player ? 'CAPTURED' : e.countries[1] === s.player ? 'LOST' : '') : (/^\S*\s?([A-Z][A-Z ]{3,}[A-Z]):/.exec(e.text)?.[1] ?? (/at the gates/.test(e.text) ? 'AT THE GATES' : ''));
        if (tag) this.callouts.push({ prov: e.prov, text: tag, color: tag === 'LOST' || (e.kind === 'danger' || e.kind === 'war') && !(mine && e.countries[0] === s.player) ? '#ff7a64' : '#ffd36a' });
        if (this.callouts.length > 12) this.callouts.splice(0, this.callouts.length - 12);
      }
      else if (mine && !this.preview) {
        if (e.kind === 'war' && /declared war/.test(e.text) && e.countries[0] !== s.player) sfx('war');
        else if (e.kind === 'territory' && (isCapture(e) || e.tag === 'freed')) sfx(e.countries[0] === s.player || (e.tag === 'freed' && e.countries[1] === s.player) ? 'capture' : 'lost');
        else if (!e.big) { const k = momentSound(e.text, s.countries[s.player].name); if (k) sfx(k); }
      }
      // a toast only for what really happens to you (a war, land won or lost, peace, real danger); the rest of the
      // world is in the news ticker and the News tab, not in your face
      if (!e.big && mine && e.important && (e.kind === 'war' || e.kind === 'territory' || e.kind === 'peace' || e.kind === 'danger')) this.toast(plainNews(s, e.news ?? e.text), e.kind);
      if (this.pauseOnWar && e.kind === 'war' && mine && e.countries[0] !== s.player && /declared war|join/.test(e.text) && this.speed !== 0) {
        this.speed = 0;
        this.toast('Simulation paused: a war involving your country began.', 'danger');
      }
    }
    // trophies are Steam achievements in the desktop app (Steam ignores ones already unlocked)
    for (const id in s.trophies) if (s.trophies[id] > 0 && !this.achSent.has(id)) { this.achSent.add(id); achieve(`ACH_${id.toUpperCase()}`); }
    const hist = s.warHistory ?? [];
    if (this.lastHist > hist.length) this.lastHist = hist.length;
    while (this.lastHist < hist.length) {
      const rec = hist[this.lastHist++];
      if (!this.preview && (rec.a === s.player || rec.b === s.player)) this.showSplash({ kind: 'peace', rec });
    }
    // Legacy: the agenda draft and the newspaper are big moments: the clock stops for them
    const L = s.legacy;
    if (L && s.settings.mode === 'legacy' && !this.preview && this.speed !== 0 && ((L.status === 'office' && L.hand.length > 0) || (s.stats.reviewTerm ?? 0) > this.termSeen || (L.status === 'ended' && !this.bookSeen) || !!s.dynasty?.pending)) { this.lastSpeed = this.speed || this.lastSpeed; this.speed = 0; }
    if (s.victory && !this.victoryShown) { this.victoryShown = true; this.speed = 0; }
    // the State of the Nation (plan.ts) and the end of a scenario stop the clock
    if (!this.preview && this.speed !== 0 && s.plan?.pending && s.settings.yearPlan !== false) { this.lastSpeed = this.speed || this.lastSpeed; this.speed = 0; }
    if (!this.preview && s.scen?.done && !this.scenSeen) { this.scenSeen = true; this.speed = 0; }
    // war as the main event (warmode.ts): a war council stops the clock; a major war is not fought at top speed
    if (!this.preview && this.speed !== 0 && s.warx && Object.values(s.warx).some((x) => x.council)) { this.lastSpeed = this.speed || this.lastSpeed; this.speed = 0; }
    if (!this.preview && this.speed > 3 && s.warx && Object.values(s.warx).some((x) => x.tier >= 4) && this.autoSlow) this.speed = 3;
    for (const it of s.inbox) {
      if (it.uid <= this.lastInboxUid) continue;
      this.lastInboxUid = it.uid;
      if (it.urgent) {
        sfx('alert');
        if (this.speed > 2) this.speed = 2; // slow down, never stop
      }
      if (this.pauseOnDecision && this.speed !== 0) this.speed = 0;
    }
    // last chance: stop the clock two weeks before a decision with consequences lapses unanswered
    if (this.pauseBeforeLapse && !this.preview) {
      for (const it of s.inbox) {
        if (this.lapseWarned.has(it.uid) || it.expires - s.tick > 2) continue;
        const def = eventById(it.id);
        if (!it.urgent && !def.lapse) continue;
        this.lapseWarned.add(it.uid);
        if (this.speed !== 0) { this.lastSpeed = this.speed; this.speed = 0; }
        // (the desktop says it once: first in the home screen's list, or on the red button over the map)
        if (!isDesk()) this.toast(`⏳ “${titleOf(this.state!, def, it.data)}” needs your answer`, 'danger');
      }
    }
  }
  private breakTimer = 0;
  private breakPrio = 0;
  private breakAt = 0;
  /** a world-shaking event: full-width banner, sound, a ring on the map. Rate-limited so fast-forward is not a slideshow of banners. */
  private announce(e: LogEntry) {
    if (this.preview) return;
    const s = this.state!;
    const prio = e.countries.includes(s.player) || (e.kind === 'war' && this.relevant(e)) || /WORLD CRISIS/.test(e.text) ? 2 : 1;
    const now = performance.now();
    if (prio < 2) return; // world news goes to the ticker; the banner is for what concerns you
    if (prio >= 2 && this.autoSlow && this.speed > 2) { this.speed = 2; this.acc = 0; } // big news about you: ease off so you can read it
    if (this.breaking && now - this.breakAt < 5500 && prio <= this.breakPrio) return; // let the current one be read
    if (prio < 2 && now - this.breakAt < 8000) return;
    this.breaking = { seq: e.seq, text: plainNews(s, e.news ?? e.text), kind: e.kind, prov: e.prov };
    this.breakPrio = prio; this.breakAt = now;
    if (e.prov !== undefined) { this.pingSeq++; this.pingProv = e.prov; this.pingColor = e.kind === 'war' || e.kind === 'danger' ? '#ff6b5a' : '#ffd36a'; }
    sfx(momentSound(e.text, s.countries[s.player].name) ?? (/TROPHY|complete!/.test(e.text) ? 'success' : e.kind === 'war' || e.kind === 'danger' ? 'war' : 'breaking'));
    clearTimeout(this.breakTimer);
    this.breakTimer = window.setTimeout(() => { this.breaking = null; this.notify(); }, 5000);
  }
  dismissBreaking() { this.breaking = null; this.notify(); }
  private victoryShown = false;
  openInbox(uid: number | null) { this.inboxOpen = uid; this.notify(); }
  private nearCache: { tick: number; set: Set<number> } | null = null;
  /** Is a world event close enough to the player (neighbour, ally, or a major power) to deserve a pop-up? */
  private relevant(e: LogEntry): boolean {
    const s = this.state!;
    if (!this.nearCache || this.nearCache.tick !== s.tick) {
      const set = new Set<number>(neighborsOf(s, this.geo, s.player));
      for (const a of alliesOf(s, s.player)) set.add(a);
      [...s.countries].filter((c) => c.alive).sort((a, b) => b.eco.gdp - a.eco.gdp).slice(0, 15).forEach((c) => set.add(c.id));
      this.nearCache = { tick: s.tick, set };
    }
    return e.countries.some((c) => this.nearCache!.set.has(c));
  }
  toast(text: string, kind: LogEntry['kind'] = 'info') {
    if (this.toasts.some((x) => x.text === text)) return; // no duplicates
    const now = performance.now();
    if (kind !== 'danger' && now - this.lastToast < 2500) return; // never a stream of them
    this.lastToast = now;
    const t = { id: this.toastId++, text, kind };
    this.toasts = [...this.toasts.slice(-1), t]; // at most two on screen
    setTimeout(() => { this.toasts = this.toasts.filter((x) => x.id !== t.id); this.notify(); }, 4500);
  }
  private lastToast = 0;
  dismissToast(id: number) { this.toasts = this.toasts.filter((x) => x.id !== id); this.notify(); }

  // ---- selection / UI ----
  select(c: CountryId | null, prov: number | null = null, focus = false) {
    this.selected = c;
    this.selectedProv = prov;
    if (focus) this.focusRequest++;
    if (c !== null && this.sheet === 'peek') this.sheet = 'half';
    this.notify();
  }
  setTab(t: Tab) { if (t !== this.tab && this.state && !this.preview) sfx('tab'); this.tab = t; this.homeFront = false; this.notify(); }
  /** the button in the top bar opens the Military tab with the home front unfolded */
  homeFront = false;
  openHomeFront() { this.select(this.state!.player, null, false); this.setTab('military'); this.homeFront = true; this.notify(); }
  setMapMode(m: MapMode) { this.mapMode = m; this.notify(); }
  setSheet(m: 'peek' | 'half' | 'full') { this.sheet = m; this.notify(); }
  openDrawer(d: Drawer['open'], worldTab?: Drawer['worldTab']) {
    this.drawer = { open: d, worldTab: worldTab ?? this.drawer.worldTab };
    if (d === 'world' && this.drawer.worldTab === 'news') this.unread = 0;
    this.notify();
  }
  openPeace(target: CountryId) { this.peaceTarget = target; this.openDrawer('peace'); }

  /** Run a player action that mutates the state, show feedback, refresh UI. */
  act<T extends ActionResult>(fn: (s: GameState) => T, quiet = false): T {
    const s = this.state!;
    this.finishSave(); // an autosave in progress is written as the world stood before this action
    const r = fn(s);
    this.actSeq++;
    this.processLog(); // consume events caused by the action so they don't re-trigger later
    if (!quiet && r.message) this.toast(r.message, r.ok ? 'econ' : 'danger');
    if (!quiet && !this.preview) sfx(!r.ok ? 'deny' : / is law\.|passes parliament|signed into force/.test(r.message) ? 'law' : /Paid|borrowed|Recruited|under way/.test(r.message) ? 'coin' : 'confirm');
    this.notify();
    return r;
  }
  mutate(fn: (s: GameState) => void) { fn(this.state!); this.actSeq++; this.notify(); }
  /** float a word over a region on the map (feedback for a player action) */
  mapCallout(prov: number, text: string, color = '#ffd36a') { if (prov >= 0) { this.callouts.push({ prov, text, color }); this.notify(); } }
  atWarWithPlayer(c: CountryId) { return !!this.state && areAtWar(this.state, c, this.state.player); }

  private achSent = new Set<string>();
  /** set by the crash module: records simulation errors */
  onSimError: ((err: unknown) => void) | null = null;

  // ---- orders in plain words, calls to other leaders, jumping ahead (ui/Command.tsx) ----
  /** which part of the command room is open */
  room: 'none' | 'talk' | 'jump' | 'report' = 'none';
  talkWith: CountryId | null = null;
  /** what the player is waiting for (null: nothing) */
  waiting: 'order' | 'talk' | 'season' | 'jump' | null = null;
  private abort: AbortController | null = null;
  stopWaiting() { this.abort?.abort(); }
  /** the answer to the last order */
  orderCard: { text: string; reply: string; did: Done[]; note: string } | null = null;
  talkNotes: string[] = [];
  report: { from: Mark; to: Mark; news: Story[]; outlook: string; stopped: string | null } | null = null;
  openRoom(r: Store['room'], who?: CountryId) { this.room = r; if (who !== undefined) { this.talkWith = who; this.talkNotes = []; } this.hold('the command room', r !== 'none'); this.notify(); }
  private async wait<T>(what: NonNullable<Store['waiting']>, fn: (sig: AbortSignal) => Promise<T>): Promise<T | null> {
    const s = this.state;
    this.flushTick();
    const ctl = (this.abort = new AbortController());
    this.waiting = what; this.hold('the answer', true);
    try { const r = await fn(ctl.signal); return this.state === s ? r : null; }
    catch (e) { this.onSimError?.(e); return null; }
    finally { if (this.abort === ctl) this.abort = null; this.waiting = null; this.hold('the answer', false); this.notify(); }
  }
  /** Give an order in your own words. */
  async giveOrder(text: string): Promise<void> {
    const s = this.state; text = text.trim();
    if (!s || !text || this.waiting) return;
    if (!inOffice(s)) { this.orderCard = { text, reply: 'You are out of office. The ministries do not take your calls.', did: [], note: '' }; this.notify(); return; }
    const live = aiOn();
    const ans = live ? await this.wait('order', (sig) => askOrder(s, text, sig)) : null;
    if (this.state !== s) return;
    const acts = ans ? ans.acts : readOrder(s, text), note = live && !ans ? ai.note : '';
    if (!ans && !acts.length) { this.orderCard = { text, reply: live ? 'Nothing was done.' : 'Your ministers did not understand. Without the live AI they know plain orders: “ally with France”, “embargo Russia and Iran”, “raise defence spending”, “recruit 30k soldiers”, “invest in energy”.', did: [], note }; this.notify(); return; }
    const war = acts.filter((a) => a.do === 'war' && a.to !== undefined).map((a) => s.countries[a.to!].name);
    if (war.length && !(await this.ask({ title: `War with ${war.join(' and ')}?`, text: 'Your order means war, starting now. There is no taking it back.', ok: 'Declare war', cancel: 'Not yet', danger: true }))) { this.orderCard = { text, reply: 'The order was withdrawn before it left the room.', did: [], note: '' }; this.notify(); return; }
    if (this.state !== s) return;
    const did: Done[] = [];
    this.act((g) => {
      for (const a of acts) { const r = applyAct(g, this.geo, g.player, a); if (r.message) did.push(r); }
      if (ans) {
        const fx = Object.keys(ans.fx).length ? applyFx(g, ans.fx, text) : [];
        if (fx.length) did.push({ ok: !fx[0].startsWith('The treasury cannot'), message: fx.join(' · ') });
        if (ans.headline) logEvent(g, ans.headline, 'info', [g.player], true);
        if (ans.later.length) (g.later ??= []).push(...ans.later);
        if (ans.moves.length) (g.moves ??= []).push(...ans.moves);
      }
      noteOrder(g, text, ans?.reply ?? '', did.map((d) => `${d.ok ? '' : 'failed: '}${d.message}`));
      return { ok: true, message: '' };
    }, true);
    this.orderCard = { text, reply: ans?.reply ?? '', did, note };
    this.notify();
  }
  /** Say something to a foreign leader. */
  async talk(id: CountryId, text: string): Promise<void> {
    const s = this.state; text = text.trim();
    if (!s || !text || this.waiting || !s.countries[id]?.alive) return;
    this.talkNotes = [];
    const live = aiOn();
    // the question goes along separately: what is on record is what was said before it
    const p = live ? this.wait('talk', (sig) => askTalk(s, id, text, sig)) : null;
    noteTalk(s, id, true, text); this.notify();
    const ans = p ? await p : plainAnswer(s, this.geo, id, text);
    if (this.state !== s) return;
    if (!ans) { this.talkNotes = [ai.note || 'The line went dead.']; const t = s.talks?.[id]; if (t?.length && t[t.length - 1].me) t.pop(); this.notify(); return; }
    this.act((g) => { noteTalk(g, id, false, ans.say); this.talkNotes = takeAnswer(g, this.geo, id, ans); return { ok: true, message: '' }; }, true);
  }
  /** Let time run at full speed for some weeks, or until something needs you; then show what changed. */
  async jump(weeks: number, until = false): Promise<void> {
    const s = this.state;
    if (!s || this.waiting || this.preview) return;
    this.flushTick(); this.finishSave();
    this.speed = 0;
    let outlook = '';
    if (aiOn()) {
      const r = await this.wait('season', (sig) => askSeason(s, weeks, sig));
      if (this.state !== s) return;
      if (r) { outlook = r.outlook; (s.moves ??= []).push(...r.moves); } else if (ai.note) this.toast(ai.note, 'info');
    }
    const from = markOf(s);
    let stopped: string | null = null;
    this.waiting = 'jump'; this.jumping = true; this.notify();
    const ctl = (this.abort = new AbortController());
    try {
      let t0 = performance.now();
      for (let i = 0; i < weeks && this.state === s && !ctl.signal.aborted; i++) {
        const uid = s.nextInbox;
        this.speed = 1; // processLog sets it to 0 when something must not be missed
        simTick(s, this.geo);
        this.processLog();
        if ((this.speed as number) === 0) { stopped = this.jumpStop(s); break; }
        const urgent = s.inbox.find((x) => x.uid >= uid && x.urgent);
        if (until && urgent) { stopped = eventById(urgent.id) ? titleOf(this.state!, eventById(urgent.id), urgent.data) : 'A decision'; break; }
        if (s.victory?.achieved === false) break;
        if (performance.now() - t0 > 28) { this.notify(false); await new Promise((r) => requestAnimationFrame(r)); t0 = performance.now(); }
      }
    } catch (e) { this.onSimError?.(e); this.toast('The simulation hit an error and paused. A report was saved.', 'danger'); }
    finally { this.jumping = false; this.waiting = null; this.speed = 0; if (this.abort === ctl) this.abort = null; }
    if (this.state !== s) return;
    this.autosave();
    this.breaking = null; this.toasts = [];
    this.report = { from, to: markOf(s), news: topStories(s, from.tick), outlook, stopped };
    this.openRoom('report');
  }
  private jumping = false;
  private jumpStop(s: GameState): string {
    if (s.wars.some((w) => w.start >= s.tick - 1 && (w.attackers.includes(s.player) || w.defenders.includes(s.player)))) return 'War';
    if (s.plan?.pending) return 'A new year to plan';
    const it = s.inbox.find((x) => x.expires - s.tick <= 2) ?? s.inbox.find((x) => x.urgent);
    return it ? (eventById(it.id) ? titleOf(this.state!, eventById(it.id), it.data) : 'A decision') : 'Something needs you';
  }

  // ---- dialogs ----
  asking: Ask | null = null;
  /** an in-game confirmation dialog (instead of the browser's confirm box) */
  ask(a: Omit<Ask, 'resolve'>): Promise<boolean> {
    return new Promise((resolve) => { if (this.asking) this.asking.resolve(false); this.asking = { ...a, resolve }; this.notify(); });
  }

  // ---- saves ----
  /** the save slots on this computer (newest first), refreshed after every save/delete */
  saveList: SaveMeta[] = [];
  savesLoaded = false;
  async refreshSaves() { this.saveList = await saves.list(); this.savesLoaded = true; this.notify(); return this.saveList; }
  hasSave() { return this.saveList.length > 0; }
  hasAutosave() { return this.saveList.some((m) => m.auto); }
  private meta(name: string, auto = false): SaveMeta {
    const s = this.state!, c = s.countries[s.player];
    return { name, country: c.name, iso3: c.iso3, date: dateLabel(s.tick), tick: s.tick, mode: s.settings.mode ?? 'sandbox', savedAt: Date.now(), auto };
  }
  /** Save into a named slot (overwrites it). */
  async saveAs(name?: string, quiet = false): Promise<boolean> {
    if (!this.state) return false;
    this.flushTick();
    const slot = (name ?? '').trim() || `${this.state.countries[this.state.player].name}, ${dateLabel(this.state.tick)}`;
    try {
      await saves.write(slot, serialize(this.state), this.meta(slot));
      if (!quiet) this.toast(`Saved: ${slot}.`, 'info');
      void this.refreshSaves();
      return true;
    } catch (e) { this.toast(`Could not save (${(e as Error).message || 'storage full or blocked'}). Use Export instead.`, 'danger'); return false; }
  }
  /** older name kept for the menu and tests */
  save(): Promise<boolean> { return this.saveAs(QUICK); }
  quickSave() { return this.saveAs(QUICK); }
  /** The snapshot is taken at the week boundary (so it is consistent); writing waits for an idle moment. Autosaves rotate through a few slots. */
  private autosave() {
    if (!this.state || prefs.autosaveMonths <= 0) return;
    // built over a few frames while the clock is held, so the save never freezes the screen
    if (this.saving) return;
    const gen = serializeSlices(this.state);
    this.saving = gen;
    const step = () => {
      if (this.saving !== gen) return;
      let r: IteratorResult<void, string>;
      try { r = gen.next(); } catch { this.saving = null; return; }
      if (!r.done) { requestAnimationFrame(step); return; }
      this.saving = null;
      this.storeAutosave(r.value);
    };
    requestAnimationFrame(step);
  }
  /** an autosave being written: the clock waits for it (and any player action finishes it first) */
  private saving: Generator<void, string> | null = null;
  private finishSave() { const g = this.saving; if (!g) return; let r = g.next(); while (!r.done) r = g.next(); this.saving = null; this.storeAutosave(r.value); }
  private storeAutosave(text: string) {
    const n = Math.max(1, prefs.autosaveSlots);
    const autos = this.saveList.filter((m) => m.auto && /^Autosave \d+$/.test(m.name));
    const free = Array.from({ length: n }, (_, i) => `Autosave ${i + 1}`).find((x) => !autos.some((m) => m.name === x));
    const slot = free ?? [...autos].sort((a, b) => a.savedAt - b.savedAt)[0]?.name ?? 'Autosave 1';
    const meta = this.meta(slot, true);
    const write = () => { void saves.write(slot, text, meta).then(() => this.refreshSaves()).catch(() => { /* storage full or unavailable */ }); };
    const ric = (globalThis as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    if (ric) ric(write, { timeout: 2000 }); else setTimeout(write, 0);
  }
  /** autosave due this week? (every N months of game time) */
  private autosaveDue(tick: number) { const m = prefs.autosaveMonths; return m > 0 && !this.state?.settings.drill && tick > 0 && tick % Math.max(4, Math.round(m * 52 / 12)) === 0; }
  async loadSlot(name: string): Promise<boolean> {
    try {
      const txt = await saves.read(name);
      if (!txt) { this.toast('That save is missing.', 'danger'); return false; }
      this.pending = null; this.saving = null;
      this.state = deserialize(txt, this.geo.provinces.length);
      this.victoryShown = !!this.state.victory;
      this.preview = false;
      this.afterLoad(this.state.player);
      this.toast(`Loaded: ${name}.`, 'info');
      return true;
    } catch (e) { this.toast(`Load failed: ${(e as Error).message}`, 'danger'); return false; }
  }
  /** older entry point: the quick save, or the newest save of any kind */
  async load(auto = false): Promise<boolean> {
    if (!this.savesLoaded) await this.refreshSaves();
    const pick = auto ? this.saveList.find((m) => m.auto) : this.saveList.find((m) => m.name === QUICK) ?? this.saveList[0];
    return pick ? this.loadSlot(pick.name) : false;
  }
  quickLoad() { return this.saveList.some((m) => m.name === QUICK) ? this.loadSlot(QUICK) : Promise.resolve(false); }
  continueLatest() { return this.saveList[0] ? this.loadSlot(this.saveList[0].name) : Promise.resolve(false); }
  async deleteSlot(name: string) { await saves.remove(name); await this.refreshSaves(); }
  exportFile() {
    if (!this.state) return;
    this.flushTick();
    const blob = new Blob([serialize(this.state)], { type: 'application/json' });
    void saveFile(blob, `world-order-${this.state.countries[this.state.player].iso3}-${this.state.tick}.json`).then((r) => { if (r === 'no') this.toast('This page cannot hand out files. Your game is still saved here in the browser.', 'info'); });
  }
  importText(text: string) {
    try {
      this.pending = null;
      this.state = deserialize(text, this.geo.provinces.length);
      this.victoryShown = !!this.state.victory;
      this.preview = false;
      this.afterLoad(this.state.player);
      this.toast('Save imported.', 'info');
    } catch (e) { this.toast(`Import failed: ${(e as Error).message}`, 'danger'); }
  }
}

export const store = new Store();
void store.refreshSaves();
// handy for debugging and automated tests
(globalThis as unknown as { __store?: Store }).__store = store;
// (test hook: the history engine, so browser tests can stage a breakaway or a union without waiting centuries)
(globalThis as unknown as { __epochs?: unknown }).__epochs = { breakAway, unite, peripheryOf };
export function useStore() {
  useSyncExternalStore(store.subscribe, store.getVersion);
  return store;
}
/** Re-render only when the selected (primitive) value changes. */
export function useStoreSelect<T extends string | number | boolean | null>(sel: () => T): T {
  return useSyncExternalStore(store.subscribe, sel);
}
/**
 * For heavy panels: re-render immediately after player actions, but at most every `ms` while the clock runs,
 * so a busy simulation never makes the interface stutter.
 */
export function useStoreThrottled(ms: number) {
  const [, force] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    let last = 0, timer = 0;
    const fn = () => {
      const now = performance.now();
      // at the fastest speeds the panels refresh a little less often (the numbers change faster than anyone reads them)
      const gap = store.speed >= 3 ? ms * 1.6 : ms;
      if (store.lastUser || now - last >= gap) { last = now; if (timer) { clearTimeout(timer); timer = 0; } force(); }
      else if (!timer) timer = window.setTimeout(() => { timer = 0; last = performance.now(); force(); }, gap - (now - last));
    };
    const un = store.subscribe(fn);
    return () => { un(); if (timer) clearTimeout(timer); };
  }, [ms]);
  return store;
}
export const defaultSettings = (): Settings => ({ ...DEFAULT_SETTINGS });

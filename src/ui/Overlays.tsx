import { TheirVote } from './TheirLaws';
import { PlotSum } from './PlotSum';
import { StandoffSum } from './Quarrel';
import { LeagueSum } from './LeagueSum';
import { plainNews } from '../sim/newsroom';
import { extrasText } from '../sim/peaceterms';
import { previewLapse } from '../sim/events';
import { FOLLOW_UPS } from '../sim/events7';
import { costHint, hintCost } from '../sim/eventkit';
import { balanceText, budgetReport, fundingText } from '../sim/treasury';
import { fmtMoney as fmtM, pct } from './format';
import type { Country } from '../sim/types';
import { store, useStore } from '../state/store';
import { actAcceptOffer, actDeclineOffer } from '../sim/actions';
import { PROPOSAL_LABEL, type Proposal } from '../sim/diplomacy';
import { actResolveEvent } from '../sim/actions';
import { eventById } from '../sim/events';
import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { dateLabel } from '../sim/tick';
import { nationalColor } from '../map/palette';
import { Emblem } from './art/Emblem';
import { strength } from '../sim/military';
import { warSupport } from '../sim/warsupport';
import { fmtNum } from './format';
import { Portrait, faceFor } from './art/Portrait';
import { previewReactions } from '../sim/politics';
import { actReplyCable } from '../sim/cables';
import { traitsText } from '../sim/leaders';
import { adviceOf, presenterOf, roleTitle } from '../sim/cabinet';
import { placeLabel } from '../sim/places';
import { storyChip } from '../sim/story';
import { isDesk } from './desk';
import { waiting } from './needs';
import { Glyph } from './art/Glyphs';
import { answersOf, chipsOf, fill, titleOf } from '../sim/cards';
import { cardGlyph } from './cardglyph';
import type { GameState, InboxItem } from '../sim/types';

const DOMESTIC = new Set(['strike', 'disaster', 'quake', 'flood', 'refugees', 'separatists', 'pandemic', 'housing', 'harvest', 'famine', 'oil_province', 'deposit', 'mutiny', 'cyber_blackout', 'olympics', 'world_cup', 'bank_run', 'brain_drain', 'investment', 'tech_giant', 'free_zone', 'coup_plot', 'coup', 'scandal', 'pension', 'green_transition']);
/** Where a domestic event is happening: the region it names, or one of yours picked for it. */
function placeOf(s: GameState, it: InboxItem): string | null {
  const geo = store.geo;
  const p = it.data?.p;
  if (typeof p === 'number' && p >= 0 && geo.provinces[p]) return placeLabel(p);
  if (!DOMESTIC.has(it.id)) return null;
  const mine = s.countries[s.player].provinces;
  if (!mine.length) return null;
  // big cities are where strikes, crashes and riots happen; disasters can strike anywhere
  const pool = /quake|flood|harvest|famine|disaster|deposit|oil_province/.test(it.id) ? mine : [...mine].sort((a, b) => geo.provinces[b].w - geo.provinces[a].w).slice(0, 4);
  return placeLabel(pool[(it.uid * 7) % pool.length]);
}

export function Toasts() {
  useStore();
  return (
    <div className="toasts" aria-live="polite">
      {store.toasts.map((t) => (
        <div key={t.id} className={`toast ${t.kind}${/^(Objective complete|🤝 THE |🏆)/.test(t.text) ? ' toast-win' : ''}`} role="status" onClick={() => store.dismissToast(t.id)}>{t.text}</div>
      ))}
    </div>
  );
}

const KIND_GIVES: Record<string, string[]> = {
  trade: ['Both economies grow: more exports, cheaper imports', 'Relations +6 now, and they keep improving'],
  nap: ['Neither of you may attack the other without a heavy reputation penalty', 'Relations +6'],
  alliance: ['Mutual defence: if either of you is attacked, the other is called to war', 'Relations +12 · their rivals will dislike you'],
  coop: ['Joint exercises and technology sharing', 'Relations +6 · a step toward an alliance'],
};
export function Offers() {
  useStore();
  const s = store.state!;
  return (
    <div className="offers">
      <CableCard />
      {s.offers.slice(0, 2).map((o) => <OfferCard key={o.id} o={o} />)}
    </div>
  );
}

function OfferCard({ o }: { o: GameState['offers'][number] }) {
  const s = store.state!;
  const C = s.countries[o.from];
  // the covering note sent with this offer (not a later message, which would repeat on every offer from them)
  const quote = (s.cables ?? []).find((x) => x.from === o.from && x.tick === o.tick);
  // who would react, and how: recomputed monthly, not on every repaint
  const react = useMemo(() => (o.kind !== 'peace' ? previewReactions(s, o.from, s.player, o.kind).filter((x) => x.id !== s.player).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 3) : []), [o.id, o.kind, s.tick >> 2]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="offer" role="alert">
      <div className="offer-top">
        {C.leader && <Portrait f={faceFor(C, C.leader.name, 'leader')} size={52} title={C.leader.name} />}
        <div className="grow">
          <small className="faint">{C.leader ? `${C.leader.name} · ${C.name}` : C.name}</small>
          <div><b>{o.kind === 'peace' ? `Offers peace: ${({ status_quo: 'ceasefire on current lines', restore: 'pre-war borders', demand: 'they want territory', concede: 'they give concessions', surrender: 'their surrender' } as Record<string, string>)[o.terms?.kind ?? ''] ?? o.terms?.kind}${o.terms?.extras?.length ? `, plus ${extrasText(o.terms.extras)}` : ''}` : `Proposes a ${PROPOSAL_LABEL[o.kind as Proposal].toLowerCase()}`}</b></div>
        </div>
      </div>
      {quote && s.tick - quote.tick < 30 && <div className="offer-quote">“{quote.text}”</div>}
      {o.kind !== 'peace' && <ul className="offer-gives">{(KIND_GIVES[o.kind] ?? []).map((g, i) => <li key={i}>{g}</li>)}</ul>}
      {react.length > 0 && <div className="offer-react">{react.map((r) => <span key={r.id} className={r.delta < 0 ? 'bad' : 'good'}>{s.countries[r.id]?.name} {r.delta > 0 ? '+' : ''}{r.delta.toFixed(0)}</span>)}</div>}
      <div className="btnrow">
        <button className="btn good" onClick={() => store.act((g) => actAcceptOffer(g, store.geo, o.id))}>Accept</button>
        <button className="btn" onClick={() => store.act((g) => actDeclineOffer(g, o.id), true)}>Decline</button>
      </div>
    </div>
  );
}

/** the newest unread message, unless it is the covering note of an offer (the offer card already quotes it) */
const cableNow = (s: GameState) => [...(s.cables ?? [])].reverse().find((x) => x.seq > store.cableSeen && s.tick - x.tick < 10 && !s.offers.some((o) => o.from === x.from && o.tick === x.tick));
const voiceNow = (s: GameState) => [...(s.voices ?? [])].reverse().find((v) => v.seq > store.voiceSeen && s.tick - v.tick <= 20);
const rippleNow = (s: GameState) => { const r = s.lastRipple; return r && (r.a === s.player || r.b === s.player) && store.rippleSeen !== `${r.tick}:${r.a}:${r.b}:${r.kind}` && s.tick - r.tick <= 26; };
const reviewNow = (s: GameState) => !!s.review && store.reviewSeen < s.review.tick && s.tick - s.review.tick <= 12;

/**
 * Desktop: every notice that is not a decision (offers, cables, how the world reacted, the year in review) in one
 * column on the right, most actionable first. Two are shown; the rest wait behind "+N more", so fast play never
 * buries the map or the decision tray.
 */
export function NotesColumn() {
  useStore();
  const s = store.state!;
  const [all, setAll] = useState(false);
  const cards: { key: string; el: ReactElement }[] = [
    // an offer waits in the home screen's list and opens here when you read it
    ...s.offers.filter((o) => o.id === store.offerOpen).map((o) => ({ key: `o${o.id}`, el: <div className="offer-read"><button className="x" aria-label="Decide later" onClick={() => { store.offerOpen = null; store.notify(); }}>×</button><OfferCard o={o} /></div> })),
    ...(voiceNow(s) ? [{ key: 'voices', el: <VoicesCard /> }] : []),
    ...(rippleNow(s) ? [{ key: 'ripple', el: <RippleCard /> }] : []),
    ...(reviewNow(s) ? [{ key: 'review', el: <YearReview /> }] : []),
  ];
  if (!cards.length) return null;
  // one notice at a time: the map is the game, not the paperwork
  const shown = all ? cards : cards.slice(0, 1);
  return (
    <div className="notes-col" role="region" aria-label="Notices">
      {shown.map((x) => <div key={x.key} className="note-slot">{x.el}</div>)}
      {cards.length > 1 && <button className="notes-more" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `+${cards.length - 1} more`}</button>}
    </div>
  );
}

/** How the world answered your last move: leaders' words with the change in relations, then your own press and public. */
export function VoicesCard() {
  useStore();
  const [open, setOpen] = useState(false);
  const s = store.state;
  if (!s) return null;
  const v = voiceNow(s);
  if (!v) return null;
  const close = () => { store.voiceSeen = v.seq; store.notify(); };
  const back = v.voices.filter((x) => x.delta > 0).map((x) => s.countries[x.cid].name), against = v.voices.filter((x) => x.delta < 0).map((x) => s.countries[x.cid].name);
  if (!open) return (
    <div className="voices compact" role="status" aria-live="polite">
      <button className="x" aria-label="Dismiss" onClick={close}>×</button>
      <button className="voices-sum" onClick={() => setOpen(true)}>
        <span aria-hidden="true">{v.icon}</span> <b>The world reacts</b>
        {back.length > 0 && <span className="good"> · {back.length} back you</span>}
        {against.length > 0 && <span className="bad"> · {against.length} against you</span>}
        <span className="faint"> · details</span>
      </button>
    </div>
  );
  return (
    <div className="voices" role="status" aria-live="polite">
      <button className="x" aria-label="Dismiss" onClick={close}>×</button>
      <h4><span aria-hidden="true">{v.icon}</span> {v.title}</h4>
      {v.lead && <div className="voices-lead">{v.lead}</div>}
      <ul className="voices-list">
        {v.voices.map((x) => {
          const C = s.countries[x.cid];
          return (
            <li key={x.cid} className={`tone-${x.tone}`}>
              <Portrait f={faceFor(C, C.leader?.name ?? C.name, 'leader')} size={34} title={C.leader?.name ?? C.name} />
              <div className="vq"><b>{C.leader?.name ?? C.name}</b> <span className="faint">{C.name}</span><div className="vq-text">“{x.text}”</div></div>
              {x.delta !== 0 && <span className={`vq-d ${x.delta > 0 ? 'good' : 'bad'}`} title="Change in relations with you">{x.delta > 0 ? '+' : ''}{x.delta}</span>}
            </li>
          );
        })}
      </ul>
      {v.home.length > 0 && <div className="voices-home">{v.home.map((h, i) => <div key={i}>{h}</div>)}</div>}
    </div>
  );
}

/** A message from a foreign leader. Reply warmly or firmly, or ignore it. */
export function CableCard() {
  useStore();
  const s = store.state;
  if (!s?.cables?.length) return null;
  const cb = cableNow(s);
  if (!cb) return null;
  const C = s.countries[cb.from];
  const close = () => { store.cableSeen = cb.seq; store.notify(); };
  return (
    <div className={`cable mood-${cb.mood}`} role="status" aria-live="polite">
      <button className="x" aria-label="Dismiss" onClick={close}>×</button>
      <div className="cable-head">
        {C.leader ? <Portrait f={faceFor(C, C.leader.name, 'leader')} size={58} title={C.leader.name} /> : <Emblem c={C} size={50} />}
        <div>
          <small>📨 Diplomatic cable · {dateLabel(cb.tick)}</small>
          <b>{C.leader?.name ?? C.name}</b>
          <span className="faint">{C.gov === 'M' ? 'Monarch' : C.gov === 'D' || C.gov === 'F' ? 'Head of government' : 'Ruler'} of {C.name}{C.leader ? ` · ${traitsText(C.leader)}` : ''}</span>
        </div>
      </div>
      <p className="cable-text">“{cb.text}”</p>
      <div className="btnrow">
        <button className="btn" onClick={() => { store.act((g) => actReplyCable(g, cb.seq, 'warm')); close(); }}>Reply warmly <small>relations +4</small></button>
        <button className="btn" onClick={() => { store.act((g) => actReplyCable(g, cb.seq, 'firm')); close(); }}>Reply firmly <small>stability +1 · relations −4</small></button>
      </div>
    </div>
  );
}

export function VictoryBanner() {
  useStore();
  const v = store.state?.victory;
  if (!v) return null;
  return (
    <div className={`banner ${v.achieved ? '' : 'lose'}`} role="alert">
      <h3>{v.achieved ? 'Victory' : 'Game over'}</h3>
      <div>{v.text}</div>
      <div className="btnrow" style={{ marginTop: 10 }}>
        {v.achieved && <button className="btn primary" onClick={() => { store.mutate((g) => { g.victory = null; g.settings.victory = 'none'; }); }}>Keep playing</button>}
        <button className="btn" onClick={() => store.quitToMenu()}>Main menu</button>
      </div>
    </div>
  );
}

export function MapModes() {
  useStore();
  const modes: { v: typeof store.mapMode; label: string }[] = [
    { v: 'political', label: 'Political' }, { v: 'blocs', label: 'Blocs' }, { v: 'spheres', label: 'Spheres' }, { v: 'diplomacy', label: 'Relations' }, { v: 'wealth', label: 'Wealth' }, { v: 'power', label: 'Power' }, { v: 'stability', label: 'Stability' },
  ];
  const gradients: Record<string, [string, string, string]> = {
    diplomacy: ['linear-gradient(90deg,#b43232,#46506a,#3cbe82)', 'hostile', 'friendly'],
    wealth: ['linear-gradient(90deg,#18285a,#1e6088,#28969a,#96be5a,#ecd660)', 'poor', 'rich (GDP/capita)'],
    power: ['linear-gradient(90deg,#1e283c,#56466e,#aa465a,#e8783c,#ffc85a)', 'weak', 'strong'],
    stability: ['linear-gradient(90deg,#aa3232,#c88232,#bebe50,#50a064,#32aa8c)', 'unstable', 'stable'],
    blocs: ['linear-gradient(90deg,#c8503c,#c89a3c,#4aa86a,#3c8cc8,#8a5cc8)', 'each colour = one alliance bloc', 'grey = non-aligned'],
  };
  const g = gradients[store.mapMode];
  const [open, setOpen] = useState(false);
  if (isDesk()) return (
    <>
      <div className="mm-pick" onMouseLeave={() => setOpen(false)}>
        <button className="mm-now" aria-expanded={open} aria-label="Choose the map" onClick={() => setOpen(!open)}><Glyph name="globe" size={15} />{modes.find((m) => m.v === store.mapMode)!.label} map</button>
        {open && <div className="mm-list" role="group" aria-label="Map mode">{modes.map((m) => <button key={m.v} className={store.mapMode === m.v ? 'on' : ''} onClick={() => { store.setMapMode(m.v); setOpen(false); }}>{m.label}</button>)}</div>}
      </div>
      {g && <div className="legend"><div className="ramp" style={{ background: g[0] }} /><div className="ends"><span>{g[1]}</span><span>{g[2]}</span></div></div>}
    </>
  );
  return (
    <>
      <div className="mapmodes-top" role="group" aria-label="Map mode">
        {modes.map((m) => <button key={m.v} className={store.mapMode === m.v ? 'on' : ''} onClick={() => store.setMapMode(m.v)}>{m.label}</button>)}
      </div>
      {g && <div className="legend"><div className="ramp" style={{ background: g[0] }} /><div className="ends"><span>{g[1]}</span><span>{g[2]}</span></div></div>}
    </>
  );
}

const lapseMemo = new Map<string, { text: string; fx: string[] }>();
function lapseOf(uid: number) {
  const s = store.state!, key = `${uid}:${s.tick}`;
  let v = lapseMemo.get(key);
  if (!v) { v = previewLapse(s, store.geo, uid); lapseMemo.clear(); lapseMemo.set(key, v); }
  return v;
}
/** What happens without an answer. Working it out copies the whole world, so the card is on the screen first and this line follows. */
function LapseLine({ uid, label }: { uid: number; label: string }) {
  const [ready, setReady] = useState(() => lapseMemo.has(`${uid}:${store.state!.tick}`));
  useEffect(() => { if (ready) return; const t = window.setTimeout(() => setReady(true), 350); return () => clearTimeout(t); }, [ready]);
  const lp = ready ? lapseOf(uid) : null, fx = lp?.fx.filter((f) => !lp.text.toLowerCase().includes(f.toLowerCase())) ?? [];
  return <div className="lapse-line"><b>{label}:</b> {lp ? lp.text : '…'}{fx.length > 0 && <span className="lapse-fx"> {fx.join(' · ')}</span>}</div>;
}
/** "Costs 0.5% of GDP" → where the money would come from */
function optionFunding(c: Country, hint: string) {
  const cost = hintCost(c, hint);
  if (cost) return `one-off: ${fundingText(c, cost)}`;
  // a lasting budget change: say it is per year and what it does to the balance
  const r = /(spending|budget|Revenue)[^·]*?([+−-])([\d.]+)% of GDP/i.exec(hint);
  if (r) {
    const s = store.state!, amt = (Number(r[3]) / 100) * c.eco.gdp * (r[2] === '+' ? 1 : -1);
    const bal = budgetReport(s, c).balance + (/revenue/i.test(r[1]) ? amt : -amt);
    return `every year: ${amt > 0 ? '+' : '−'}${fmtM(Math.abs(amt))} ${/revenue/i.test(r[1]) ? 'revenue' : 'spending'} → ${balanceText(bal)}`;
  }
  const d = /Debt \+([\d.]+)% of GDP/.exec(hint);
  return d ? `adds ${fmtM((Number(d[1]) / 100) * c.eco.gdp)} to debt (${pct((c.eco.debt + (Number(d[1]) / 100) * c.eco.gdp) / c.eco.gdp)} of GDP), with interest every year` : null;
}

/** Desktop, away from the home screen: how many decisions and offers wait there. */
function WaitingPill({ s }: { s: GameState }) {
  const n = waiting(s);
  if (!n || store.inboxOpen !== null || (store.selected === s.player && store.tab === 'overview')) return null;
  const last = s.inbox.some((x) => x.urgent || x.expires - s.tick <= 4);
  return <button className={`waiting-pill ${last ? 'hot' : ''}`} onClick={() => { store.select(s.player, null, false); store.setTab('overview'); }}>{n === 1 ? '1 thing needs' : `${n} things need`} your answer</button>;
}

/** Decisions wait here, most urgent first (desktop: in the home screen's list; only the one you read opens here). While one is open the clock holds (unless switched off in the menu). */
export function InboxTray() {
  useStore();
  const s = store.state, desk = isDesk();
  if (!s) return null;
  if (desk && !s.inbox.some((x) => x.uid === store.inboxOpen)) return <WaitingPill s={s} />;
  if (!s.inbox.length) return null;
  const c = s.countries[s.player];
  const items = [...s.inbox].filter((x) => !desk || x.uid === store.inboxOpen).sort((a, b) => Number(b.urgent) - Number(a.urgent) || a.expires - b.expires);
  return (
    <div className="inbox" role="region" aria-label="Decisions waiting">
      {items.length > 1 && <div className="inbox-head">{items.length} decisions waiting · most urgent first</div>}
      {items.map((it) => {
        const def = eventById(it.id);
        const title = titleOf(s, def, it.data);
        const open = store.inboxOpen === it.uid;
        const left = Math.max(0, it.expires - s.tick);
        const total = Math.max(1, it.expires - it.tick);
        return (
          <div key={it.uid} className={`inbox-item ${it.urgent ? 'urgent' : ''} ${open ? 'open' : ''}`}>
            <button className="inbox-row" aria-expanded={open} onClick={() => store.openInbox(open ? null : it.uid)}>
              <span className="inbox-icon" aria-hidden="true">{desk ? <Glyph name={cardGlyph(def.icon)} size={24} /> : def.icon}</span>
              <span className="inbox-title"><b>{title}</b><small className={left <= 3 ? 'soon' : ''}>{it.urgent ? 'Urgent · ' : ''}{left <= 0 ? 'lapses now' : `${left} wk left · ${desk ? 'until' : 'lapses'} ${dateLabel(it.expires)}`}</small></span>
              <span className="inbox-go">{open ? '▾' : 'Decide'}</span>
              <i className="inbox-bar" style={{ width: `${(100 * left) / total}%` }} />
            </button>
            {open && (() => {
              const who = presenterOf(s, it.id, it.data);
              const sp = def.speaker?.(s, c, it.data) ?? null;
              const ans = answersOf(s, def, it.data);
              const en = def.options.map((o) => !o.enabled || o.enabled(s, c));
              const adv = who && !it.id.startsWith('min_') ? (def.advice ? def.advice(s, c, it.data, en) : adviceOf(who, ans, en, c)) : null;
              const place = placeOf(s, it);
              const spC = sp ? s.countries[sp.cid] : c;
              return (
              <div className="inbox-body">
                {(() => { const f = FOLLOW_UPS.find((x) => x.next === it.id); return f && it.data.t !== undefined ? <div className="arc-chip conseq">↩ A consequence of how you handled “{titleOf(s, eventById(f.after), it.data)}” ({dateLabel(it.data.t)})</div> : null; })()}
                {it.id.startsWith('sit_b_') && it.data.t !== undefined && <div className="arc-chip conseq">↩ This began with something you did ({dateLabel(it.data.t)})</div>}
                {it.id.startsWith('story') && c.story && <div className="arc-chip story-chip">📖 {storyChip(c)}<span className="arc-steps">{[1, 2, 3, 4].map((i) => <i key={i} className={i <= c.story!.act ? 'on' : ''} />)}</span></div>}
                {def.arc && <div className="arc-chip">⚠ {fill(s, it.data, def.arc.title)} · stage {def.arc.stage} of {def.arc.of}<span className="arc-steps">{Array.from({ length: def.arc.of }, (_, i) => <i key={i} className={i < def.arc!.stage ? 'on' : ''} />)}</span></div>}
                {(sp || who) && (
                  <div className="presenter">
                    <Portrait f={faceFor(spC, sp ? sp.name : who!.name, sp ? sp.kind : 'minister', 0, sp?.age)} size={46} title={sp ? sp.name : who!.name} />
                    <div><small>{sp && sp.cid !== s.player ? 'A message from' : it.id === 'min_scandal' || it.id === 'min_revolt' || sp?.about ? 'About' : sp ? 'From' : 'On your desk from'}</small><b>{sp ? sp.name : who!.name}</b><span className="faint">{sp ? sp.role : roleTitle(who!.role)}</span></div>
                    {place && <span className="place-chip" title="Where it is happening">📍 {place}</span>}
                  </div>
                )}
                <EventText text={def.text(s, c, it.data)} />
                {it.id === 'plot_desk' && <PlotSum />}
                {(it.id.startsWith('standoff_') || it.id === 'arc_standoff_3') && <StandoffSum d={it.data} />}
                {it.id === 'league_desk' && <LeagueSum />}
                {it.id === 'their_vote' && s.countries[it.data.n]?.law?.v && <TheirVote c={s.countries[it.data.n]} />}
                {adv && <div className="advice-line">💬 <b>{who!.name.split(' ')[0]}</b> recommends <i>{ans[adv.idx].label}</i>: {adv.why}.</div>}
                <div className="event-options">
                  {def.options.map((o, i) => {
                    const ok = en[i];
                    return (
                      <button key={i} className={`btn event-opt ${i === 0 && !desk ? 'primary' : ''} ${adv?.idx === i ? 'advised' : ''}`} disabled={!ok}
                        onClick={() => { store.act((g) => actResolveEvent(g, store.geo, i, it.uid)); store.inboxOpen = null; store.notify(); }}>
                        {desk ? <b className="opt-label">{ans[i].label}</b> : ans[i].label}{desk ? <Effects hint={costHint(c, ans[i].hint)} why={ok ? undefined : o.why?.(s, c) ?? 'Cannot afford this'} /> : <small>{ok ? costHint(c, ans[i].hint) : (o.why?.(s, c) ?? 'Cannot afford this')}</small>}{ok && optionFunding(c, o.hint) && !(desk && /^one-off: \S+ from the treasury$/.test(optionFunding(c, o.hint)!)) && <small className="opt-fund">💰 {optionFunding(c, o.hint)}</small>}
                      </button>
                    );
                  })}
                </div>
                <LapseLine key={it.uid} uid={it.uid} label={`${desk ? 'If you give no answer' : 'If you let it lapse'} (${dateLabel(it.expires)})`} />
                <button className="linkbtn" onClick={() => store.openInbox(null)}>Decide later{store.holdWhileReading ? ' (the clock is held while this is open)' : ' (the game keeps running)'}</button>
              </div>
              );
            })()}
          </div>
        );
      })}
    </div>
  );
}

/** A decision's story. On the desktop a long one shows its first lines, and the rest on request (the phone shows all). */
/** What an answer does, one effect at a time: a price, what it helps, what it hurts, and the odds of a gamble as a number. */
function Effects({ hint, why }: { hint: string; why?: string }) {
  return (
    <span className="fx">
      {why && <i className="fx-why">{why}</i>}
      {chipsOf(hint).map((x, i) => x.p === undefined ? <i key={i} className={`fx-${x.tone}`}>{x.text}</i> : <i key={i} className="fx-odds" title={`It goes well ${Math.round(x.p * 100)} times in 100`}><b>{Math.round(x.p * 100)}%</b>{x.text}</i>)}
    </span>
  );
}

function EventText({ text }: { text: string }) {
  const [more, setMore] = useState(false);
  const parts = text.match(/[^.!?]+[.!?]+["”']?\s*|[^.!?]+$/g) ?? [text];
  let short = '';
  for (const p of parts) { if (short.length >= 110) break; short += p; }
  short = short.trim();
  if (text.length <= 460 || short.length >= text.trim().length - 20) return <p className="event-text">{text}</p>;
  return (
    <>
      <p className="event-text mob-only">{text}</p>
      <p className="event-text desk-only">{more ? text : short} <button className="linkbtn more-btn" onClick={() => setMore(!more)}>{more ? 'Less' : 'More…'}</button></p>
    </>
  );
}

export function Ticker() {
  useStore();
  const s = store.state!;
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((x) => x + 1), 4200); return () => clearInterval(t); }, []);
  // the last few stories that still matter, newest first; before the first one, the line that opened the game
  const items = (s.news ?? []).filter((x) => s.tick - x.tick < 20).slice(-5).reverse().map((x) => ({ seq: x.seq, tick: x.tick, kind: x.kind, text: x.head }));
  if (!items.length) { const e = s.news?.at(-1), l = s.log.filter((x) => x.countries.includes(s.player)).at(-1); if (e) items.push({ seq: e.seq, tick: e.tick, kind: e.kind, text: e.head }); else if (l) items.push({ seq: l.seq, tick: l.tick, kind: l.kind, text: plainNews(s, l.text) }); }
  if (!items.length) return null;
  const e = items[i % items.length];
  return (
    <button className="ticker" onClick={() => store.openDrawer('world', 'news')} aria-label="Open the news feed">
      <span className="ticker-tag">NEWS</span>
      <span key={e.seq} className={`ticker-text k-${e.kind}`}>{e.text}</span>
      <span className="ticker-date">{dateLabel(e.tick)}</span>
    </button>
  );
}

export function RippleCard() {
  useStore();
  const s = store.state;
  const r = s?.lastRipple;
  if (!s || !r || (r.a !== s.player && r.b !== s.player)) return null;
  const id = `${r.tick}:${r.a}:${r.b}:${r.kind}`;
  if (store.rippleSeen === id || s.tick - r.tick > 26) return null;
  const other = r.a === s.player ? r.b : r.a;
  const kind = ({ trade: 'trade agreement', nap: 'non-aggression pact', alliance: 'alliance', coop: 'military cooperation', guarantee: 'security guarantee', sanction: 'sanctions', embargo: 'embargo' } as Record<string, string>)[r.kind] ?? r.kind;
  return (
    <div className="ripple" role="status" aria-live="polite">
      <button className="x" aria-label="Dismiss" onClick={() => { store.rippleSeen = id; store.notify(); }}>×</button>
      <h4>How the world reacted</h4>
      <div style={{ fontSize: 13, marginBottom: 6 }}>Your {kind} with <b>{s.countries[other].name}</b>: {r.summary}.</div>
      {r.reactions.length === 0 && <div className="faint" style={{ fontSize: 12 }}>Nobody paid much attention.</div>}
      {r.reactions.slice(0, 6).map((x) => (
        <div className="rr" key={x.id}><b className={x.delta < 0 ? 'bad' : 'good'}>{x.delta > 0 ? '+' : ''}{x.delta.toFixed(0)}</b><span>{x.text}</span></div>
      ))}
    </div>
  );
}

export function BreakingBanner() {
  useStore();
  const b = store.breaking;
  if (!b) return null;
  const danger = b.kind === 'war' || b.kind === 'danger';
  return (
    <button className={`breaking ${danger ? 'hot' : ''}`} key={b.seq} onClick={() => { store.dismissBreaking(); if (b.prov !== undefined && store.state) { const o = store.state.owner[b.prov]; store.select(o, b.prov, true); } }} aria-live="assertive">
      <span className="breaking-tag">BREAKING</span>
      <span className="breaking-text"><span className="desk-only gazette">The World Order Gazette · {store.state ? dateLabel(store.state.tick) : ''}</span>{b.text}</span>
    </button>
  );
}

export function YearReview() {
  useStore();
  const s = store.state;
  const r = s?.review;
  if (!s || !r || store.reviewSeen >= r.tick || s.tick - r.tick > 30 || (s.plan && s.settings.yearPlan !== false)) return null; // the State of the Nation has the year in review
  return (
    <div className="ripple review" role="status">
      <button className="x" aria-label="Dismiss" onClick={() => { store.reviewSeen = r.tick; store.notify(); }}>×</button>
      <h4>{r.title}</h4>
      {r.lines.map((l, i) => <div className="rr" key={i} style={{ display: 'block' }}>{l}</div>)}
    </div>
  );
}

/** The big moments: a war involving you begins (both sides at a glance), or ends (the result, the cost). */
export function Splash() {
  useStore();
  const s = store.state;
  const sp = store.splash;
  if (!s || !sp) return null;
  if (sp.kind === 'war') {
    const A = s.countries[sp.a], D = s.countries[sp.d];
    if (!A || !D) return null;
    const w = s.wars.find((x) => x.attackers.includes(sp.a) && x.defenders.includes(sp.d));
    const g = s;
    const side = (ids: number[]) => ids.filter((x) => g.countries[x]?.alive);
    const atk = side(w?.attackers ?? [sp.a]), def = side(w?.defenders ?? [sp.d]);
    const sum = (ids: number[], f: (c: (typeof g.countries)[number]) => number) => ids.reduce((t, x) => t + f(g.countries[x]), 0);
    const tA = sum(atk, (c) => c.mil.troops), tD = sum(def, (c) => c.mil.troops);
    const pA = sum(atk, (c) => strength(c)), pD = sum(def, (c) => strength(c));
    const mine = sp.a === s.player ? 'attack' : 'defend';
    const odds = pA / Math.max(1, pA + pD);
    return (
      <div className="splash war" role="alert" onClick={() => store.closeSplash()}>
        <div className="splash-kicker">{mine === 'attack' ? 'You have gone to war' : 'You are under attack'}</div>
        <div className="splash-title">WAR</div>
        <div className="splash-sides">
          <div className="sd"><span className="desk-only splash-faces"><Emblem c={A} size={76} />{(() => { const n = A.id === s.player ? s.legacy?.leader : A.leader?.name; return n ? <Portrait f={faceFor(A, n, 'leader')} size={64} title={n} /> : null; })()}</span><i style={{ background: nationalColor(A) }} /><b>{A.name}</b><small>{atk.length > 1 ? `+${atk.length - 1} ${atk.length > 2 ? 'allies' : 'ally'}` : 'alone'}</small></div>
          <div className="vs">⚔</div>
          <div className="sd"><span className="desk-only splash-faces">{(() => { const n = D.id === s.player ? s.legacy?.leader : D.leader?.name; return n ? <Portrait f={faceFor(D, n, 'leader')} size={64} title={n} /> : null; })()}<Emblem c={D} size={76} /></span><i style={{ background: nationalColor(D) }} /><b>{D.name}</b><small>{def.length > 1 ? `+${def.length - 1} ${def.length > 2 ? 'allies' : 'ally'}` : 'alone'}</small></div>
        </div>
        <div className="splash-grid">
          <span>{fmtNum(tA)}</span><label>troops</label><span>{fmtNum(tD)}</span>
          <span>{fmtNum(pA)}</span><label>power</label><span>{fmtNum(pD)}</span>
          <span>{Math.round(warSupport(A) * 100)}%</span><label>war support</label><span>{Math.round(warSupport(D) * 100)}%</span>
        </div>
        <div className="splash-bar"><i style={{ width: `${odds * 100}%`, background: nationalColor(A) }} /><i style={{ width: `${(1 - odds) * 100}%`, background: nationalColor(D) }} /></div>
        <div className="splash-sub">{odds > 0.62 ? `${A.name} has the stronger hand.` : odds < 0.38 ? `${D.name} has the stronger hand.` : 'An even fight. Supply, terrain and morale will decide it.'}</div>
        <div className="btnrow" onClick={(e) => e.stopPropagation()}>
          <button className="btn primary" onClick={() => { store.closeSplash(); store.select(s.player, null, false); store.setTab('military'); }}>To the war room</button>
          <button className="btn" onClick={() => store.closeSplash()}>Continue</button>
        </div>
      </div>
    );
  }
  const r = sp.rec;
  const meA = r.a === s.player;
  const me = meA ? r.a : r.b, them = meA ? r.b : r.a;
  const won = r.winner === 'draw' ? null : (r.winner === 'a') === meA;
  const myCas = meA ? r.casA : r.casB, theirCas = meA ? r.casB : r.casA;
  const myProvs = meA ? r.provsA : r.provsB;
  const weeks = r.end - r.start;
  const terms: Record<string, string> = { status_quo: 'Ceasefire on current lines', restore: 'Pre-war borders restored', demand: 'Territory ceded', concede: 'Concessions made', surrender: 'Total surrender' };
  return (
    <div className={`splash ${won === null ? 'draw' : won ? 'win' : 'lose'}`} role="alert" onClick={() => store.closeSplash()}>
      <div className="splash-kicker">{r.name} · {terms[r.terms] ?? 'Peace'}</div>
      <div className="desk-only splash-emblems"><Emblem c={s.countries[me]} size={60} /><span>{won === null ? '🕊' : won ? '🏆' : '🏳'}</span><Emblem c={s.countries[them]} size={60} /></div>
      <div className="splash-title">{won === null ? 'PEACE' : won ? 'VICTORY' : 'DEFEAT'}</div>
      <div className="splash-sub">{won === null ? `Neither ${s.countries[me].name} nor ${s.countries[them].name} got what it wanted.` : won ? `${s.countries[them].name} has yielded.` : `${s.countries[them].name} got the better of you.`}</div>
      <div className="splash-grid">
        <span>{weeks >= 104 ? `${(weeks / 52).toFixed(1)} yrs` : `${weeks} wks`}</span><label>duration</label><span />
        <span className="bad">{fmtNum(myCas)}</span><label>casualties</label><span>{fmtNum(theirCas)}</span>
        <span className={myProvs > 0 ? 'good' : myProvs < 0 ? 'bad' : ''}>{myProvs > 0 ? '+' : ''}{myProvs}</span><label>regions</label><span>{(meA ? r.provsB : r.provsA) > 0 ? '+' : ''}{meA ? r.provsB : r.provsA}</span>
      </div>
      <div className="splash-legend"><span>you</span><span>{s.countries[them].name}</span></div>
      <div className="btnrow" onClick={(e) => e.stopPropagation()}>
        <button className="btn primary" onClick={() => { store.closeSplash(); store.openDrawer('world', 'wars'); }}>War history</button>
        <button className="btn" onClick={() => store.closeSplash()}>Continue</button>
      </div>
    </div>
  );
}

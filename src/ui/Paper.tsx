/**
 * The papers on your desk (desktop; the phone has its own cards in Overlays.tsx). Paper is only for what you sign: a
 * decision is a letter from the ministry it belongs to, with a line to sign at every answer; an offer from another
 * country is a treaty with its leader's signature already on it. It lies where the panel is, so the map stays free.
 */
import { useMemo, useRef } from 'react';
import { store, useStore } from '../state/store';
import type { GameState, InboxItem } from '../sim/types';
import { actAcceptOffer, actDeclineOffer, actResolveEvent } from '../sim/actions';
import { eventById } from '../sim/events';
import { FOLLOW_UPS } from '../sim/events7';
import { costHint } from '../sim/eventkit';
import { adviceOf, presenterOf, roleTitle } from '../sim/cabinet';
import { answersOf, chipsOf, fill, titleOf } from '../sim/cards';
import { previewReactions } from '../sim/politics';
import { placeName } from '../sim/places';
import { storyChip } from '../sim/story';
import { inText, upperFirst } from '../sim/log';
import { OFFER_WEEKS } from '../sim/ai';
import { EventText, LapseLine, optionFunding, placeOf } from './Overlays';
import { TheirVote } from './TheirLaws';
import { PlotSum } from './PlotSum';
import { StandoffSum } from './Quarrel';
import { LeagueSum } from './LeagueSum';
import { fullDate } from './format';
import { letterhead, peaceArticles } from './letterhead';
import { pressing, waiting } from './needs';
import { orderNow } from './WarMoment';
import { yearNow } from './YearDesk';
import { oathNow, talksNow } from './scene';
import { useFit } from './fit';

const dot = (t: string) => (/[.!?…]$/.test(t) ? t : `${t}.`);
/** "This" → “This” */
const quotes = (t: string) => t.replace(/"([^"]*)"/g, '“$1”');
/** the last day, without the year: "by 12 February" */
const dayOf = (tick: number) => fullDate(tick).replace(/ \d+$/, '');

/** You have signed (or sent it back): the paper stays a moment with your word on it, then goes off the desk. Only a picture: the game has already moved on. */
export function takeAway(row: HTMLElement | null) {
  const paper = row?.closest<HTMLElement>('.paper'), app = row?.closest('.app');
  if (!paper || !app || document.documentElement.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = paper.parentElement!.getBoundingClientRect(), at = paper.querySelector('.paper-in')!.scrollTop;
  row!.classList.add('signed');
  const copy = paper.cloneNode(true) as HTMLElement;
  row!.classList.remove('signed');
  copy.classList.add('gone');
  copy.setAttribute('aria-hidden', 'true');
  copy.inert = true;
  Object.assign(copy.style, { left: `${box.left}px`, top: `${paper.offsetTop + box.top}px`, width: `${paper.offsetWidth}px`, height: `${paper.offsetHeight}px` });
  app.append(copy);
  copy.querySelector('.paper-in')!.scrollTop = at;
  window.setTimeout(() => copy.remove(), 1150);
}

/** What an answer does, one effect after the other, in green and red ink; a gamble starts with its odds. */
function Ink({ hint, why }: { hint: string; why?: string }) {
  if (why) return <span className="ink"><i className="fx-why">{dot(why)}</i></span>;
  return (
    <span className="ink">
      {chipsOf(hint).map((x, i) => <i key={i} className={`fx-${x.tone}`}>{x.p !== undefined && <b title={`It goes well ${Math.round(x.p * 100)} times in 100`}>{Math.round(x.p * 100)}% chance: </b>}{dot(x.text)} </i>)}
    </span>
  );
}

function Decision({ s, it }: { s: GameState; it: InboxItem }) {
  const c = s.countries[s.player], def = eventById(it.id), ans = answersOf(s, def, it.data), en = def.options.map((o) => !o.enabled || o.enabled(s, c));
  const head = letterhead(s, it), who = presenterOf(s, it.id, it.data), left = Math.max(0, it.expires - s.tick);
  const adv = who && !it.id.startsWith('min_') ? (def.advice ? def.advice(s, c, it.data, en) : adviceOf(who, ans, en, c)) : null;
  const from = FOLLOW_UPS.find((x) => x.next === it.id), where = placeOf(s, it), place = where && where.split(',')[0] !== head.city ? where : null, own = head.by?.name === who?.name;
  const notes = [
    from && it.data.t !== undefined && `This follows from “${titleOf(s, eventById(from.after), it.data)}” (${fullDate(it.data.t)}).`,
    it.id.startsWith('sit_b_') && it.data.t !== undefined && `This began with something you did on ${fullDate(it.data.t)}.`,
    it.id.startsWith('story') && c.story && dot(storyChip(c)),
  ].filter(Boolean);
  // a story told in several papers: its name only where the title is another one
  const part = def.arc && `${fill(s, it.data, def.arc.title) === titleOf(s, def, it.data) ? 'Paper' : `${fill(s, it.data, def.arc.title)}: paper`} ${def.arc.stage} of ${def.arc.of}.`;
  const sign = (i: number, row: HTMLElement) => { takeAway(row); store.act((g) => actResolveEvent(g, store.geo, i, it.uid)); store.openInbox(null); };
  return (
    <>
      <header className="paper-head">
        <span><b>{head.office}</b>{head.city}</span>
        <span className="r">{fullDate(it.tick)}<em>For your signature</em></span>
      </header>
      <h2>{titleOf(s, def, it.data)}</h2>
      {(head.about || place || part) && <p className="paper-about">{head.about && <>About {head.about}. </>}{place && <>In {place}. </>}{part}</p>}
      {notes.map((n, i) => <p key={i} className="paper-note">{n}</p>)}
      <EventText text={quotes(def.text(s, c, it.data))} />
      {it.id === 'plot_desk' && <PlotSum />}
      {(it.id.startsWith('standoff_') || it.id === 'arc_standoff_3') && <StandoffSum d={it.data} />}
      {it.id === 'league_desk' && <LeagueSum />}
      {it.id === 'their_vote' && s.countries[it.data.n]?.law?.v && <TheirVote c={s.countries[it.data.n]} />}
      {adv && own && <p className="paper-advice">I advise “{ans[adv.idx].label}”: {dot(adv.why)}</p>}
      {head.by && <div className="paper-sig"><span>{head.by.name}</span><small>{head.by.role.replace(' · ', ', ')}</small></div>}
      {adv && !own && <p className="paper-advice">{who!.name}, your {roleTitle(who!.role).toLowerCase()}, advises “{ans[adv.idx].label}”: {dot(adv.why)}</p>}
      <div className="signs">
        {def.options.map((o, i) => {
          const fund = en[i] ? optionFunding(c, o.hint) : null;
          return (
            <button key={i} className={`sign ${adv?.idx === i ? 'advised' : ''}`} disabled={!en[i]} onClick={(e) => sign(i, e.currentTarget)}>
              <span className="sign-what"><b>{ans[i].label}</b><Ink hint={costHint(c, ans[i].hint)} why={en[i] ? undefined : o.why?.(s, c) ?? 'You cannot afford this'} />{fund && !/^one-off: \S+ from the treasury$/.test(fund) && <small>{dot(upperFirst(fund))}</small>}</span>
              <span className="sign-line"><i>{en[i] ? 'Sign here' : ''}</i><em aria-hidden="true">Approved</em></span>
            </button>
          );
        })}
      </div>
      <footer className="paper-foot">
        <LapseLine key={it.uid} uid={it.uid} label={left <= 0 ? 'If you do not sign this week' : `If you do not sign by ${dayOf(it.expires)}`} />
      </footer>
    </>
  );
}

const TREATY: Record<string, string> = { trade: 'Trade agreement', nap: 'Non-aggression pact', alliance: 'Defensive alliance', coop: 'Military cooperation' };
/** what each side promises, and what that does for you */
const SAYS: Record<string, [string, string]> = {
  trade: ['Each opens its markets to the other.', 'Both economies grow. Relations +6 now, and they keep improving.'],
  nap: ['Neither attacks the other.', 'Relations +6. Whoever breaks it loses a lot of reputation.'],
  alliance: ['If one is attacked, the other is called to war at its side.', 'Relations +12. Their rivals will like you less.'],
  coop: ['The two armies train together and share technology.', 'Relations +6. It can lead to an alliance.'],
};

function Treaty({ s, o }: { s: GameState; o: GameState['offers'][number] }) {
  const C = s.countries[o.from], me = s.countries[s.player], peace = o.kind === 'peace', ref = useRef<HTMLDivElement>(null);
  // the covering note sent with this offer (not a later message, which would repeat on every offer from them)
  const quote = (s.cables ?? []).find((x) => x.from === o.from && x.tick === o.tick);
  const react = useMemo(() => (peace ? [] : previewReactions(s, o.from, s.player, o.kind as Exclude<typeof o.kind, 'peace'>).filter((x) => x.id !== s.player && Math.abs(x.delta) >= 0.5).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 3)), [o.id, o.kind, s.tick >> 2]); // eslint-disable-line react-hooks/exhaustive-deps
  const end = (yes: boolean) => { if (yes) takeAway(ref.current); store.offerOpen = null; store.act((g) => (yes ? actAcceptOffer(g, store.geo, o.id) : actDeclineOffer(g, o.id)), !yes); };
  return (
    <>
      <header className="paper-head">
        <span><b>Government of {inText(s, o.from)}</b>{placeName(C.capital)}</span>
        <span className="r">{fullDate(o.tick)}<em>For your signature</em></span>
      </header>
      <h2>{peace ? 'Peace' : TREATY[o.kind] ?? 'Treaty'}</h2>
      <p className="paper-about">Between {inText(s, o.from)} and {inText(s, me.id)}.</p>
      {quote && <p className="event-text">“{quote.text}”</p>}
      <ol className="articles">
        {(peace ? peaceArticles(s, store.geo, o) : [SAYS[o.kind][0]]).map((g, i) => <li key={i}>{g}</li>)}
      </ol>
      {!peace && <p className="paper-note">{SAYS[o.kind][1]}</p>}
      {react.length > 0 && <p className="paper-note">What others would think of you: {react.map((r, i) => <span key={r.id}>{i > 0 && ', '}{s.countries[r.id]?.name} <b className={r.delta < 0 ? 'bad' : 'good'}>{r.delta > 0 ? '+' : '−'}{Math.abs(r.delta).toFixed(0)}</b></span>)}.</p>}
      <div className="both" ref={ref}>
        <div className="side-sig"><span className="sign-line"><em>{C.leader?.name ?? 'Signed'}</em></span><small>For {inText(s, o.from)}</small></div>
        <button className="side-sig sign" onClick={() => end(true)}><span className="sign-line"><i>Sign here</i><em aria-hidden="true">Approved</em></span><small>For {inText(s, me.id)}</small></button>
      </div>
      <footer className="paper-foot">
        <div className="lapse-line"><b>If you do not sign by {dayOf(o.tick + OFFER_WEEKS)}:</b> the offer ends.</div>
        <button className="linkbtn" onClick={() => end(false)}>Send it back unsigned</button>
      </footer>
    </>
  );
}

/** Desktop, away from the home screen: how many papers wait there. */
function WaitingPill({ s }: { s: GameState }) {
  const n = waiting(s);
  if (!n || (store.selected === s.player && store.tab === 'overview')) return null;
  const last = s.inbox.some((x) => x.urgent || x.expires - s.tick <= 4);
  return <button className={`waiting-pill ${last ? 'hot' : ''}`} onClick={() => { store.select(s.player, null, false); store.setTab('overview'); }}>{n === 1 ? 'A paper needs' : `${n} papers need`} your signature</button>;
}

export function Papers() {
  const page = useFit<HTMLDivElement>();
  useStore();
  const s = store.state, seen = useRef({ id: '', at: '' });
  if (!s || orderNow(s) || yearNow(s) === 'open' || talksNow(s) === 'open' || oathNow(s) === 'open') return null; // (the orders for a war that has just begun come first)
  const it = s.inbox.find((x) => x.uid === store.inboxOpen), o = it ? undefined : s.offers.find((x) => x.id === store.offerOpen);
  if (!it && !o) { seen.current = { id: '', at: '' }; return <WaitingPill s={s} />; }
  // you look up a country or another tab while you think: the paper waits at the foot of the panel, and the clock stays held
  const id = it ? `d${it.uid}` : `o${o!.id}`, now = `${store.selected}|${store.selectedProv}|${store.tab}`;
  if (seen.current.id !== id) seen.current = { id, at: now };
  const title = it ? titleOf(s, eventById(it.id), it.data) : `${TREATY[o!.kind] ?? 'Peace'} with ${inText(s, o!.from)}`;
  const close = () => { store.offerOpen = null; store.openInbox(null); };
  if (seen.current.at !== now) return (
    <div className="papers aside"><button className="paper-slip" onClick={() => { seen.current.at = now; store.notify(); }}><b>{title}</b><span>Back to the paper</span></button></div>
  );
  const rest = [...s.inbox].filter((x) => x !== it).sort((a, b) => Number(b.urgent) - Number(a.urgent) || a.expires - b.expires), deals = s.offers.filter((x) => x !== o && pressing(s, x)), n = rest.length + deals.length;
  const next = () => { store.offerOpen = rest.length ? null : deals[0].id; store.openInbox(rest[0]?.uid ?? null); };
  return (
    <div className={`papers ${it?.id === 'league_desk' ? 'wide' : ''}`} role="region" aria-label="A paper to sign">
      <div className="paper-pile" key={id}>
        {n > 1 && <i className="under two" />}{n > 0 && <i className="under" />}
        <article className="paper"><div className="paper-in" ref={page}>{it ? <Decision s={s} it={it} /> : <Treaty s={s} o={o!} />}</div></article>
      </div>
      <div className="papers-foot">
        <button className="linkbtn" onClick={close}>Decide later</button>
        {n > 0 && <button className="linkbtn" onClick={next}>{n === 1 ? 'The other paper' : `Next of ${n} more papers`}</button>}
        <span>{store.speed > 0 && <>{it && store.holdWhileReading ? 'The clock is held' : 'The clock is running'}</>}</span>
      </div>
    </div>
  );
}

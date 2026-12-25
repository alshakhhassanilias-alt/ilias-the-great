/**
 * The command room: say what you want in your own words, ring another leader, or let time run until something needs you.
 * With the live AI (src/ai) orders and answers are read by it; without it the built-in reader and leaders do the job.
 * On a wide screen it is a bar above the news line; on a phone one round button opens the same things in a window.
 */
import { isDesk } from './desk';
import { titleOf } from '../sim/cards';
import { useEffect, useMemo, useRef, useState } from 'react';
import { store, useStore } from '../state/store';
import { ai, aiOn } from '../ai/bridge';
import { cast } from '../ai/brief';
import { actAcceptOffer, actDeclineOffer } from '../sim/actions';
import { PROPOSAL_LABEL } from '../sim/diplomacy';
import { eventById } from '../sim/events';
import { getRelation } from '../sim/relations';
import { traitsText } from '../sim/leaders';
import { dateLabel } from '../sim/tick';
import { Portrait, faceFor } from './art/Portrait';
import { Emblem } from './art/Emblem';
import type { CountryId } from '../sim/types';

const LIVE = () => (ai.state === 'on' ? 'Live AI' : ai.state === 'checking' ? 'Looking for the AI…' : 'Built-in brains');
const LIVE_TIP = () => (ai.state === 'on' ? 'Orders, calls and jumps ahead are read by the AI in your own account. Each one uses some of your plan.' : ai.state === 'checking' ? 'Checking whether this page may use your AI.' : 'claude' in globalThis ? 'The live AI works only for the owner of this page. The game’s own leaders answer, and simple orders are understood.' : 'No live AI on this page. The game’s own leaders answer, and simple orders are understood.');
const clean = (t: string) => t.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{1F1E6}-\u{1F1FF}]/gu, '').replace(/\s+/g, ' ').trim();

function Waiting({ what }: { what: string }) {
  const [n, setN] = useState(0);
  useEffect(() => { const t = setInterval(() => setN((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  return <div className="cmd-wait" role="status"><i aria-hidden="true" /><span>{what}{n > 2 ? ` ${n}s` : ''}</span><button className="btn" onClick={() => store.stopWaiting()}>Stop</button></div>;
}

function OrderForm({ auto = false }: { auto?: boolean }) {
  const [text, setText] = useState('');
  const send = (e: React.FormEvent) => { e.preventDefault(); if (!text.trim() || store.waiting) return; const t = text; setText(''); (document.activeElement as HTMLElement | null)?.blur?.(); void store.giveOrder(t); };
  return (
    <form className="cmd-form" onSubmit={send}>
      <input type="text" value={text} maxLength={1500} autoFocus={auto} onChange={(e) => setText(e.target.value)} aria-label="Your order" placeholder={aiOn() ? 'Give any order, in your own words' : `${isDesk() ? 'Give an order' : 'Order'}: “embargo Russia”, “ally with France”`} disabled={!!store.waiting} />
      <button className="btn primary" type="submit" disabled={!text.trim() || !!store.waiting}>Order</button>
    </form>
  );
}
function OrderAnswer() {
  const o = store.orderCard;
  if (store.waiting === 'order') return <div className="cmd-card"><Waiting what="The cabinet is working it out…" /></div>;
  if (!o) return null;
  return (
    <div className="cmd-card" role="status">
      <button className="cmd-x" aria-label="Close the answer" onClick={() => { store.orderCard = null; store.notify(); }}>✕</button>
      <div className="cmd-you">“{o.text}”</div>
      {o.reply && <p>{o.reply}</p>}
      {o.did.length > 0 && <ul>{o.did.map((d, i) => <li key={i} className={d.ok ? 'ok' : 'no'}>{clean(d.message)}</li>)}</ul>}
      {o.note && <p className="cmd-note">{o.note}</p>}
    </div>
  );
}

/** Desktop: the bar above the news line. Phone: one button. */
export function CommandBar({ desk }: { desk: boolean }) {
  useStore();
  const [open, setOpen] = useState(false);
  if (!store.state) return null;
  const btns = <><button className="btn" disabled={!!store.waiting} onClick={() => { setOpen(false); store.openRoom('talk'); }}>Call a leader</button><button className="btn" disabled={!!store.waiting} onClick={() => { setOpen(false); store.openRoom('jump'); }}>Jump ahead</button></>;
  if (desk) return <div className="cmd"><OrderAnswer /><div className="cmd-bar"><OrderForm />{btns}<span className={`cmd-live ${ai.state}`} title={LIVE_TIP()}>{LIVE()}</span></div></div>;
  return (
    <>
      <button className="cmd-fab" aria-label="Give an order" onClick={() => { setOpen(true); store.hold('your order', true); }}>✎</button>
      {open && (
        <Room title="Your orders" close={() => { setOpen(false); store.hold('your order', false); }}>
          <OrderForm auto /><OrderAnswer /><div className="btnrow">{btns}</div><p className="faint">{LIVE()}. {LIVE_TIP()}</p>
        </Room>
      )}
    </>
  );
}

function Room({ title, close, children }: { title: string; close: () => void; children: React.ReactNode }) {
  return (
    <div className="scrim" role="presentation" onClick={close}>
      <div className="modal cmd-room" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head"><h2>{title}</h2><button className="iconbtn" aria-label="Close" onClick={close}>✕</button></div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function CommandRoom() {
  useStore();
  const s = store.state;
  if (!s || store.room === 'none') return null;
  const close = () => { store.stopWaiting(); store.openRoom('none'); };
  if (store.room === 'talk') return <Room title={store.talkWith === null ? 'Who do you want to call?' : `On the line: ${s.countries[store.talkWith].name}`} close={close}>{store.talkWith === null ? <Phonebook /> : <Call key={store.talkWith} id={store.talkWith} />}</Room>;
  if (store.room === 'jump') return <Room title="Jump ahead" close={close}><Jump /></Room>;
  return <Room title={store.report?.stopped ? `Stopped: ${clean(store.report.stopped)}` : 'What changed'} close={close}><Report /></Room>;
}

function Phonebook() {
  const s = store.state!;
  const [q, setQ] = useState('');
  const main = useMemo(() => cast(s), [s, s.tick]);
  const ids: CountryId[] = q.trim() ? s.countries.filter((c) => c.alive && c.id !== s.player && c.name.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 18).map((c) => c.id) : main;
  return (
    <>
      <input className="cmd-search" type="text" value={q} autoFocus onChange={(e) => setQ(e.target.value)} placeholder="Find a country" aria-label="Find a country" />
      <div className="cmd-book">
        {ids.map((id) => {
          const c = s.countries[id], r = Math.round(getRelation(s, id, s.player));
          return <button key={id} onClick={() => store.openRoom('talk', id)}><Emblem c={c} size={26} /><span><b>{c.name}</b><small>{c.leader?.name ?? ''}</small></span><em className={r >= 0 ? 'good' : 'bad'}>{r > 0 ? '+' : ''}{r}</em></button>;
        })}
        {!ids.length && <p className="faint">No country by that name.</p>}
      </div>
    </>
  );
}

function Call({ id }: { id: CountryId }) {
  const s = store.state!, C = s.countries[id], said = s.talks?.[id] ?? [], rel = Math.round(getRelation(s, id, s.player));
  const [text, setText] = useState('');
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [said.length, store.waiting, store.talkNotes.length]);
  const offers = s.offers.filter((o) => o.from === id);
  const send = (e: React.FormEvent) => { e.preventDefault(); if (!text.trim() || store.waiting) return; const t = text; setText(''); void store.talk(id, t); };
  return (
    <>
      <div className="cmd-who">
        {C.leader ? <Portrait f={faceFor(C, C.leader.name, 'leader')} size={64} title={C.leader.name} /> : <Emblem c={C} size={56} />}
        <div className="grow"><b>{C.leader?.name ?? C.name}</b><small>{C.name}{C.leader ? ` · ${traitsText(C.leader)}` : ''}</small><small>Relations <b className={rel >= 0 ? 'good' : 'bad'}>{rel > 0 ? '+' : ''}{rel}</b>{C.goal ? ` · wants to ${C.goal.text[0].toLowerCase()}${C.goal.text.slice(1).replace(/\.$/, '')}` : ''}</small></div>
        <button className="btn" onClick={() => { store.talkWith = null; store.notify(); }}>Someone else</button>
      </div>
      <div className="cmd-talk" aria-live="polite">
        {!said.length && <p className="faint">The line is open. Ask, bargain, warn, or make an offer. {C.leader?.name ?? 'They'} will remember what you say.</p>}
        {said.slice(-24).map((l, i) => <div key={`${l.tick}:${i}`} className={l.me ? 'me' : 'them'}><p>{l.text}</p><small>{l.me ? 'You' : C.leader?.name ?? C.name} · {dateLabel(l.tick)}</small></div>)}
        {store.talkNotes.length > 0 && <ul className="cmd-notes">{store.talkNotes.map((n, i) => <li key={i}>{clean(n)}</li>)}</ul>}
        {store.waiting === 'talk' && <Waiting what={`${C.leader?.name ?? C.name} is thinking…`} />}
        <div ref={end} />
      </div>
      {offers.map((o) => <div key={o.id} className="cmd-offer"><span>{C.name} offers a <b>{o.kind === 'peace' ? 'peace treaty' : PROPOSAL_LABEL[o.kind].toLowerCase()}</b>.</span><button className="btn good" onClick={() => store.act((g) => actAcceptOffer(g, store.geo, o.id))}>Sign</button><button className="btn" onClick={() => store.act((g) => actDeclineOffer(g, o.id), true)}>Decline</button></div>)}
      <form className="cmd-form" onSubmit={send}>
        <input type="text" value={text} maxLength={1200} autoFocus onChange={(e) => setText(e.target.value)} aria-label="What you say" placeholder={`Say something to ${C.leader?.name ?? C.name}`} disabled={!!store.waiting} />
        <button className="btn primary" type="submit" disabled={!text.trim() || !!store.waiting}>Say it</button>
      </form>
    </>
  );
}

function Jump() {
  const w = store.waiting;
  if (w === 'season') return <Waiting what="The other governments are making their plans…" />;
  if (w === 'jump') return <><Waiting what={`${dateLabel(store.state!.tick)}: time is passing…`} /></>;
  return (
    <>
      <p>Time runs at full speed. It stops early for a war, a new year to plan, or anything that cannot wait. Then you get a short report.</p>
      <div className="cmd-jumps">
        <button className="btn primary" onClick={() => void store.jump(52, true)}>Until something needs me<small>at most a year</small></button>
        <button className="btn" onClick={() => void store.jump(4)}>1 month</button>
        <button className="btn" onClick={() => void store.jump(13)}>3 months</button>
        <button className="btn" onClick={() => void store.jump(26)}>6 months</button>
      </div>
      <p className="faint">{aiOn() ? 'Before it starts, the live AI plays the other governments: one question to it for each jump. This can take up to a minute.' : 'No live AI on this page, so the other governments follow their own built-in plans.'}</p>
    </>
  );
}

function Report() {
  const s = store.state!, r = store.report;
  if (!r) return null;
  const { from: a, to: b } = r, weeks = b.tick - a.tick;
  const rows: [string, string, number][] = [
    ['Economy', `${((b.gdp / a.gdp - 1) * 100).toFixed(1)}%`, b.gdp / a.gdp - 1],
    ['Stability', `${Math.round(a.stability)} → ${Math.round(b.stability)}`, b.stability - a.stability],
    ['Debt', `${Math.round(a.debt * 100)}% → ${Math.round(b.debt * 100)}% of GDP`, a.debt - b.debt],
    ['Army', `${Math.round(a.troops / 1000)}k → ${Math.round(b.troops / 1000)}k`, b.troops - a.troops],
    ['Allies', `${a.allies} → ${b.allies}`, b.allies - a.allies],
    ['Reputation', `${Math.round(a.reputation)} → ${Math.round(b.reputation)}`, b.reputation - a.reputation],
    ['Regions', `${a.regions} → ${b.regions}`, b.regions - a.regions],
  ];
  const moved = rows.filter(([, t]) => { const m = /^(.+?) → (.+?)(%| |$)/.exec(t); return !m || m[1].replace('%', '') !== m[2].replace('%', ''); });
  const todo = [...s.inbox].sort((x, y) => Number(y.urgent) - Number(x.urgent) || x.expires - y.expires).slice(0, 3);
  return (
    <>
      <p className="faint">{dateLabel(a.tick)} to {dateLabel(b.tick)} · {weeks} week{weeks === 1 ? '' : 's'}</p>
      {r.outlook && <p className="cmd-outlook">{r.outlook}</p>}
      {r.news.length ? <ol className="cmd-news">{r.news.map((e) => <li key={e.seq} className={e.mine ? 'mine' : ''}><small>{dateLabel(e.tick)}</small><span>{e.head}{e.why && <em className="news-why">{e.why}</em>}</span></li>)}</ol> : <p>A quiet stretch. Nothing that made the front page.</p>}
      <h3>Your country</h3>
      <div className="cmd-stats">{moved.length ? moved.map(([k, v, d]) => <div key={k}><span>{k}</span><b className={d > 0 ? 'good' : d < 0 ? 'bad' : ''}>{v}</b></div>) : <span className="faint">Much as you left it.</span>}</div>
      {todo.length > 0 && <><h3>Waiting for you</h3><ul className="cmd-todo">{todo.map((i) => <li key={i.uid}>{eventById(i.id) ? clean(titleOf(s, eventById(i.id), i.data)) : 'A decision'}{i.urgent ? <b className="bad"> · urgent</b> : ''}</li>)}</ul></>}
      <div className="btnrow"><button className="btn primary" autoFocus onClick={() => store.openRoom('none')}>{todo.length ? 'Deal with it' : 'Back to the map'}</button><button className="btn" onClick={() => store.openRoom('jump')}>Jump again</button></div>
    </>
  );
}

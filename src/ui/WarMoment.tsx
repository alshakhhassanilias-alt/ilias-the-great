/**
 * A war begins, or ends (desktop; the phone has its cards in Overlays.tsx and WarCouncil.tsx). The map stays: the country
 * reddens, one sentence stands beside it, and the general draws what he expects (map/planlayer.ts). His order lies on the
 * panel with the three decisions of the war council on it, and one line to sign.
 */
import { useEffect, useRef, useState } from 'react';
import { store, useStore } from '../state/store';
import type { CountryId, GameState, War } from '../sim/types';
import { actWarCouncil, playerWars, warScale, type WarX } from '../sim/warmode';
import { MOBILISATION, STRATEGIES, type MobLevel, type StratId } from '../sim/mobdata';
import { GOALS_META, type WarGoal } from '../sim/goalmeta';
import { homeCommander } from '../sim/generals';
import { ministerOf, roleTitle } from '../sim/cabinet';
import { strength } from '../sim/military';
import { warSideOf } from '../sim/relations';
import { placeName } from '../sim/places';
import { sketchOf } from '../sim/sketch';
import { inText, namesOf, upperFirst } from '../sim/log';
import { fmtMoney, fullDate } from './format';
import { takeAway } from './Paper';
import { sfx } from '../audio';
import { useFit } from './fit';

const many = (n: number) => (n >= 995000 ? `${(n / 1e6).toFixed(n < 9.95e6 ? 1 : 0).replace(/\.0$/, '')} million` : (n >= 10000 ? Math.round(n / 1000) * 1000 : Math.round(n / 100) * 100).toLocaleString('en-US'));
const and = (x: string[]) => (x.length < 2 ? x[0] ?? '' : `${x.slice(0, -1).join(', ')} and ${x[x.length - 1]}`);
const dot = (t: string) => (/[.!?]$/.test(t) ? t : `${t}.`);
const uniq = <T,>(x: T[]) => [...new Set(x)];

/** The war whose first orders wait for you, and whether you are looking at something else meanwhile. */
const look = { id: -1, at: '' };
export function orderNow(s: GameState | null): { w: War; x: WarX; aside: boolean } | null {
  const mw = s && !store.preview ? playerWars(s).find((x) => x.x.council) : undefined;
  if (!mw) { look.id = -1; return null; }
  const now = `${store.selected}|${store.tab}`;
  if (look.id !== mw.w.id) { look.id = mw.w.id; look.at = now; }
  return { ...mw, aside: look.at !== now || !!store.planDraft };
}

function teams(s: GameState, w: War) {
  const mine = warSideOf(w, s.player) === 0, alive = (ids: CountryId[]) => ids.filter((x) => s.countries[x]?.alive);
  return { attack: mine, us: alive(mine ? w.attackers : w.defenders), them: alive(mine ? w.defenders : w.attackers) };
}
/** What has happened, in one sentence, and who is in it. */
function opening(s: GameState, w: War): { head: string; say: string[] } {
  const { attack, us, them } = teams(s, w), me = s.player, foe = inText(s, them[0] ?? (attack ? w.defenders[0] : w.attackers[0])), lead = (attack ? w.attackers : w.defenders)[0];
  const friends = us.filter((x) => x !== me), theirs = them.slice(1), say: string[] = [];
  let head = attack ? `You have declared war on ${foe}.` : `${upperFirst(foe)} has declared war on you.`;
  if (lead !== me) { head = `You are at war with ${foe}.`; say.push(attack ? `You fight at the side of ${inText(s, lead)}, which began it.` : `${upperFirst(foe)} attacked ${inText(s, lead)}, and you stand by your friend.`); }
  const rest = friends.filter((x) => x !== lead);
  if (theirs.length) say.push(`${upperFirst(namesOf(s, theirs))} ${theirs.length > 1 ? 'fight' : 'fights'} on their side.`);
  if (rest.length) say.push(`${upperFirst(namesOf(s, rest))} ${rest.length > 1 ? 'fight' : 'fights'} ${theirs.length ? 'on yours' : 'on your side'}.`);
  else if (lead === me) say.push('You fight alone.');
  return { head, say };
}

const regions = (n: number) => `${n === 1 ? 'one region' : `${n} regions`}`;
function ending(s: GameState, r: Extract<NonNullable<typeof store.splash>, { kind: 'peace' }>['rec']): { head: string; say: string[]; tone: string } {
  const meA = r.a === s.player, them = inText(s, meA ? r.b : r.a), won = r.winner === 'draw' ? null : (r.winner === 'a') === meA;
  const land = meA ? r.provsA : r.provsB, weeks = Math.max(1, r.end - r.start), months = Math.round(weeks / 4.35);
  const time = weeks < 9 ? `${weeks} week${weeks === 1 ? '' : 's'}` : months < 24 ? `${months} months` : `${Math.floor(weeks / 52)} years`;
  const terms: Record<string, string> = { status_quo: 'The guns stop where the armies stand.', restore: 'The old border is back.', surrender: won ? 'They gave up everything.' : 'You gave up everything.' };
  return {
    tone: won === null ? 'even' : won ? 'won' : 'lost',
    head: won === null ? `Peace with ${them}.` : won ? `You have beaten ${them}.` : `${upperFirst(them)} has beaten you.`,
    say: [
      ...(terms[r.terms] ? [terms[r.terms]] : []),
      `The war lasted ${time}. It killed or wounded ${many(meA ? r.casA : r.casB)} of your soldiers and ${many(meA ? r.casB : r.casA)} of theirs.`,
      land > 0 ? `You gained ${regions(land)}.` : land < 0 ? `You lost ${regions(-land)}.` : 'No land changed hands.',
    ],
  };
}

/** The sentence over the map. */
export function WarWords() {
  useStore();
  const s = store.state, order = orderNow(s), sp = store.splash;
  if (!s || store.preview || store.planDraft) return null;
  if (sp?.kind === 'peace') {
    const e = ending(s, sp.rec);
    return (
      <div className={`moment ${e.tone}`} role="alert">
        <div className="moment-in">
          <h1>{e.head}</h1>
          {e.say.map((x) => <p key={x}>{x}</p>)}
          <div className="moment-do"><button className="btn primary" onClick={() => store.closeSplash()}>Continue</button><button className="linkbtn" onClick={() => { store.closeSplash(); store.openDrawer('world', 'wars'); }}>All wars so far</button></div>
        </div>
      </div>
    );
  }
  const w = order ? order.w : sp?.kind === 'war' ? s.wars.find((x) => x.attackers.includes(sp.a) && x.defenders.includes(sp.d)) : undefined;
  if (!w || order?.aside) return null;
  const e = opening(s, w);
  return (
    <div className="moment war" role="alert" key={w.id}>
      <div className="moment-in">
        <h1>{e.head}</h1>
        {e.say.map((x) => <p key={x}>{x}</p>)}
        {!order && <div className="moment-do"><button className="btn primary" onClick={() => store.closeSplash()}>Continue</button><button className="linkbtn" onClick={() => { store.closeSplash(); store.select(s.player, null, false); store.setTab('military'); }}>Go to the military</button></div>}
      </div>
    </div>
  );
}

/** What the general writes: who is stronger, and what the arrows on the map mean. */
function report(s: GameState, w: War): string[] {
  const { us, them } = teams(s, w), men = (ids: CountryId[]) => ids.reduce((t, x) => t + s.countries[x].mil.troops, 0), pow = (ids: CountryId[]) => ids.reduce((t, x) => t + strength(s.countries[x]), 0);
  const friends = us.filter((x) => x !== s.player), share = pow(us) / Math.max(1, pow(us) + pow(them)), S = sketchOf(s, store.geo, w);
  const red = uniq(S.theirs.map((b) => placeName(b.prov))), blue = uniq(S.ours.map((b) => placeName(b.prov))), hit = S.ours.every((b) => b.sea) ? 'land' : 'strike';
  const odds = share > 0.66 ? 'We are clearly stronger' : share > 0.55 ? 'We are somewhat stronger' : share > 0.45 ? 'The two sides are about equal' : share > 0.34 ? 'They are stronger' : 'They are much stronger';
  const worry = warScale(s, w, s.player).reasons.filter((x) => !/stronger|nations are|major power/.test(x)).map((x) => x.replace('weapons, we do not', 'weapons, and we do not'));
  return [
    `They have ${many(men(them))} soldiers, we have ${many(s.countries[s.player].mil.troops)}${friends.length ? `, and our friends ${many(men(friends))}` : ''}. ${odds}: ${Math.round(share * 100)}% of the strength is ours.`,
    red.length ? `In red: I expect them ${red.length > 1 ? `first at ${red[0]}, then at ${and(red.slice(1))}` : `at ${red[0]}`}.${blue.length ? ` In blue: we could ${hit} at ${and(blue)}.` : ''}`
      : `They cannot reach our own land for now.${blue.length ? ` In blue: we could ${hit} at ${and(blue)}.` : ' We cannot reach theirs either.'}`,
    ...(worry.length ? [dot(upperFirst(worry.slice(0, 2).join(', and ')))] : []),
  ];
}

function Pick<T extends string | number>({ title, note, list, value, set, open, children }: { /** the one you touched last: in a small window only this one is explained */ open: boolean; title: string; note: string; list: [T, string][]; value: T; set: (v: T) => void; children: React.ReactNode }) {
  return (
    <fieldset className={`order-q ${open ? 'open' : ''}`}>
      <legend>{title} <small>{note}</small></legend>
      <div className="order-opts" role="radiogroup" aria-label={title}>
        {list.map(([v, l], i) => <button key={l} role="radio" aria-checked={value === v} className={value === v ? 'on' : ''} onClick={() => { sfx('select', i + 1); set(v); }}>{l}</button>)}
      </div>
      <p className="ink">{children}</p>
    </fieldset>
  );
}

function Order({ s, w, x }: { s: GameState; w: War; x: WarX }) {
  const page = useFit<HTMLDivElement>();
  const c = s.countries[s.player], { attack, them } = teams(s, w), cur = c.mob ?? 0;
  const [goal, setGoal] = useState<WarGoal>(attack ? 1 : 3), [mob, setMob] = useState<MobLevel>(Math.max(cur, x.tier >= 4 ? 2 : 1) as MobLevel), [strat, setStrat] = useState<StratId>(attack ? 'balanced' : 'depth'), [no, setNo] = useState(''), [at, setAt] = useState(0);
  const line = useRef<HTMLButtonElement>(null), gen = homeCommander(c), chief = ministerOf(c, 'defence'), M = MOBILISATION[mob], T = STRATEGIES.find((t) => t.id === strat)!, short = c.name.length > 18 ? 'Orders for the war' : `War with ${inText(s, them[0] ?? x.enemy)}`;
  const sign = (draw: boolean) => {
    takeAway(line.current);
    const r = store.act((g) => actWarCouncil(g, w.id, { goal, mob, strat }), true);
    if (!r.ok) { document.querySelectorAll('.paper.gone').forEach((e) => e.remove()); setNo(r.message); return; }
    sfx('begin'); store.closeSplash();
    if (draw) store.openWarPlan(); else if (store.speed === 0) store.setSpeed(store.lastSpeed || 1);
  };
  return (
    <>
      <div className="paper-in" ref={page}>
      <header className="paper-head">
        <span><b>General Staff</b>{placeName(c.capital)}</span>
        <span className="r">{fullDate(s.tick)}<em>For your signature</em></span>
      </header>
      <h2>{short}</h2>
      {report(s, w).map((t) => <p key={t}>{t}</p>)}
      {gen ? <div className="paper-sig"><span>General {gen.name}</span></div> : chief && <div className="paper-sig"><span>{chief.name}</span><small>{roleTitle('defence')}</small></div>}
      <Pick title="What do we want?" note="You are judged by it at the end." open={at === 0} value={goal} set={(v) => { setAt(0); setGoal(v); }} list={([1, 2, 3] as WarGoal[]).map((g) => [g, GOALS_META[g].title])}>
        {GOALS_META[goal].desc} <b>Success: {GOALS_META[goal].success}.</b>
      </Pick>
      <Pick title="Whom do we call up?" note="Sending them home later is free." open={at === 1} value={mob} set={(v) => { setAt(1); setMob(v); }} list={MOBILISATION.map((m) => [m.level, m.level === 0 ? 'Nobody' : m.level === 3 ? 'Everyone' : m.short === 'Partial' ? 'Some' : 'Many'])}>
        {M.pros.map((p) => <i key={p} className="fx-good">{dot(p)} </i>)}{M.cons.map((p) => <i key={p} className="fx-bad">{dot(p)} </i>)}{mob > cur && <i className="fx-cost">Costs {fmtMoney(0.004 * (mob - cur) * c.eco.gdp)} now.</i>}
      </Pick>
      <Pick title="How do we fight?" note="Changing it later costs 5 political capital." open={at === 2} value={strat} set={(v) => { setAt(2); setStrat(v); }} list={STRATEGIES.map((t) => [t.id, t.short])}>
        {T.desc} {T.pros.map((p) => <i key={p} className="fx-good">{dot(p)} </i>)}{T.cons.map((p) => <i key={p} className="fx-bad">{dot(p)} </i>)}
      </Pick>
      </div>
      <div className="order-foot">
        <button ref={line} className="sign order-go" onClick={() => sign(false)}>
          <span className="sign-what"><b>{attack ? 'Give the order' : 'Defend the country'}</b><span className="ink">{no ? <i className="fx-bad">{dot(no)}</i> : 'The generals choose where to attack.'}</span></span>
          <span className="sign-line"><i>Sign here</i><em aria-hidden="true">Approved</em></span>
        </button>
        <button className="linkbtn" onClick={() => sign(true)}>Sign it, and draw the attack yourself</button>
      </div>
    </>
  );
}

/** The general staff's order, where every paper lies. */
export function WarOrder() {
  useStore();
  const s = store.state, o = orderNow(s), show = !!o;
  useEffect(() => { if (show) sfx('drums'); }, [show, o?.w.id]);
  useEffect(() => { store.hold('council', show); return () => store.hold('council', false); }, [show]);
  if (!s || !o || store.planDraft) return null;
  if (o.aside) return <div className="papers aside"><button className="paper-slip" onClick={() => { look.at = `${store.selected}|${store.tab}`; store.notify(); }}><b>{o.w.name}: your orders</b><span>Back to the paper</span></button></div>;
  return (
    <div className="papers war-order" role="region" aria-label="The orders for the war">
      <div className="paper-pile" key={`${s.player}/${o.w.start}/${o.w.id}`}><article className="paper"><Order s={s} w={o.w} x={o.x} /></article></div>
    </div>
  );
}

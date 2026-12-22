/** Drawing the war plan: the button on the map, and the one bar that turns a drawing into orders (sim/warplan.ts). */
import { useEffect } from 'react';
import { store, useStore } from '../state/store';
import { actAttackNow, actClearWarPlan, actSetWarPlan, blowFor, digMax, noticeChance, oddsWord, PLAN_FORCE, preparing, reportPlan, warFor, type ArrowReport } from '../sim/warplan';
import { men } from '../sim/warwords';
import { threatsTo } from '../sim/offensives';
import { inText, upperFirst } from '../sim/log';
import { warsOf } from '../sim/relations';

const Ico = ({ k }: { k: 'attack' | 'line' }) => (
  <svg className={`pl-ico ${k}`} viewBox="0 0 28 16" width="28" height="16" aria-hidden="true">
    {k === 'attack' ? <path d="M1 11 C8 8 12 6 18 6 L18 2 L27 8 L18 14 L18 10 C12 10 8 12 2 15 Z" /> : <path d="M1 12 H27 V9 H25 L22 4 L19 9 H17 L14 4 L11 9 H9 L6 4 L3 9 H1 Z" />}
  </svg>
);
const nm = (p: number) => store.geo.provinces[p].name || 'this region';

/** The button under the zoom buttons, while you are at war. It also says what the plan is waiting for. */
export function PlanButton() {
  useStore();
  const s = store.state;
  if (!s || store.preview || !warsOf(s, s.player).length) return null;
  const p = s.warplan, wait = preparing(s);
  const txt = store.planDraft ? 'Close' : !p ? 'Plan' : wait ? (p.go < 0 ? 'Ready' : `${Math.max(0, p.go - s.tick)} wk`) : p.done ? 'Next' : 'Plan';
  const why = store.planDraft ? 'Stop drawing' : !p ? 'Draw your war plan on the map' : wait ? (p.go < 0 ? 'The army is ready and waits for your word' : 'Weeks until your attack starts') : p.done ? 'Your plan is complete: draw the next one' : 'Change your war plan';
  return <button className={`pl-btn${p ? ' on' : ''}${wait || p?.done || !p ? ' call' : ''}`} aria-label={why} title={why} onClick={() => (store.planDraft ? store.closeWarPlan() : store.openWarPlan())}><Ico k="attack" /><span>{txt}</span></button>;
}

/** The same on a phone, in the war strip (which lies over the map's own button there). */
export function PlanStripButton() {
  const s = store.state!, p = s.warplan;
  return <button className="btn sm" onClick={() => store.openWarPlan()}>{!p ? 'Draw your plan' : p.done ? 'Next plan' : preparing(s) ? (p.go < 0 ? 'Ready: attack?' : `Attack in ${Math.max(0, p.go - s.tick)} wk`) : 'Your plan'}</button>;
}

function Row({ r, i, n, joint }: { r: ArrowReport; i: number; n: number; /** it starts with the main attack */ joint: boolean }) {
  const d = store.planDraft!, o = oddsWord(r.ratio);
  const name = i === 0 ? (n > 1 ? 'Main attack' : 'Attack') : `Attack ${i + 1}`;
  const drop = () => { d.arrows = d.arrows.filter((a) => a.id !== r.id); store.notify(); };
  const lead = () => { const a = d.arrows.find((x) => x.id === r.id)!; d.arrows = [a, ...d.arrows.filter((x) => x !== a)]; store.notify(); };
  const time = r.weeks === Infinity ? '' : r.weeks > 52 ? ' · over a year' : ` · about ${r.weeks} weeks`;
  return (
    <li className={i === 0 ? 'main' : ''}>
      <Ico k="attack" />
      <div className="grow">
        <b>{name}: {nm(r.goal)}</b>
        {r.blocked ? <small className="bad">No way through to {nm(r.next)} right now</small>
          : joint ? <small>Goes in with the main attack at {nm(r.next)} first</small>
          : <small>{r.next !== r.goal ? `First ${nm(r.next)}: ` : ''}{men(r.men)} against {men(r.foe)} · <em className={o.tone}>{o.word}</em>{time}{r.supply < 0.5 ? <em className="bad"> · thin supply</em> : null}{r.held ? <em className="mid"> · slowed by red lines</em> : null}</small>}
      </div>
      {i > 0 && <button className="btn sm" onClick={lead}>Make main</button>}
      <button className="pl-x" aria-label={`Remove: ${name}`} onClick={drop}>×</button>
    </li>
  );
}

const WAITS: [number, string][] = [[0, 'Now'], [4, 'In 4 weeks'], [8, 'In 8 weeks'], [-1, 'On my word']];

export function PlanBar() {
  useStore();
  const s = store.state, d = store.planDraft, on = !!s && !!d;
  useEffect(() => { document.documentElement.classList.toggle('planning', on); return () => document.documentElement.classList.remove('planning'); }, [on]);
  if (!s || !d) return null;
  const old = s.warplan, wait = preparing(s), gathered = wait ? s.tick - old!.set : 0;
  const same = !!old?.arrows[0] && !!d.arrows[0] && old.arrows[0].path.some((p) => d.arrows[0].path.includes(p) && warFor(s, p));
  const running = same && old!.begun !== undefined;
  const weeks = (same ? gathered : 0) + Math.max(0, d.wait), seen = same && !!old!.seen;
  const blow = blowFor(weeks) * (seen ? 0.5 : 1);
  const rep = reportPlan(s, store.geo, { arrows: d.arrows, force: d.force, blow: running ? old!.blow ?? 0 : blow, seen });
  const foe = d.arrows[0] && d.arrows[0].path.find((p) => warFor(s, p));
  const risk = foe === undefined ? 0 : 1 - Math.pow(1 - noticeChance(s, s.owner[foe]), Math.max(0, d.wait));
  const set = () => { const r = store.act((g) => actSetWarPlan(g, store.geo, d)); if (r.ok) store.closeWarPlan(); };
  const go = () => { store.act((g) => { const x = actSetWarPlan(g, store.geo, { ...d, wait: d.wait || -1 }); if (x.ok) actAttackNow(g, store.geo); return { ok: x.ok, message: x.ok ? '' : x.message }; }); store.closeWarPlan(); };
  const drawn = d.arrows.length > 0 || d.hold.length > 0;
  return (
    <div className={`plan-bar${store.planStroke ? ' drawing' : ''}`} role="dialog" aria-label="War plan">
      {store.planHint && <p className="pl-hint" role="status">{store.planHint}</p>}
      {!drawn && (
        <div className="pl-how">
          <p><Ico k="attack" /><span><b>Draw into the enemy to attack.</b> Your army takes the regions in that order. The first arrow is the main attack. A tap on a region works too.</span></p>
          <p><Ico k="line" /><span><b>Draw along your own land to hold it.</b> More soldiers stand there and dig in. Everywhere else gets thinner.</span></p>
        </div>
      )}
      {drawn && (
        <ul className="pl-list">
          {rep.map((r, i) => <Row key={r.id} r={r} i={i} n={rep.length} joint={i > 0 && !r.blocked && r.next === rep[0].next} />)}
          {d.hold.length > 0 && (
            <li className="line"><Ico k="line" />
              <div className="grow"><b>Line: {d.hold.length === 1 ? nm(d.hold[0]) : `${d.hold.length} regions`}</b><small>Digs in week by week, up to +{Math.round(digMax(d.hold.length) * 100)}% defence{d.hold.length > 6 ? '. A shorter line would be stronger' : ''}</small></div>
              <button className="pl-x" aria-label="Remove the line" onClick={() => { d.hold = []; store.notify(); }}>×</button>
            </li>
          )}
        </ul>
      )}
      {d.arrows.length > 0 && (
        <div className="pl-set">
          <div role="radiogroup" aria-label="How hard">{PLAN_FORCE.map((f, i) => <button key={f.label} role="radio" aria-checked={d.force === i} className={d.force === i ? 'on' : ''} title={f.desc} onClick={() => { d.force = i as 0 | 1 | 2; store.notify(); }}>{f.label}</button>)}</div>
          {!running && <div role="radiogroup" aria-label="When">{WAITS.map(([v, l]) => { const cur = d.wait === v || (v > 0 && d.wait > 0 && Math.abs(d.wait - v) < 2 + (v === 8 ? 1 : 0)); return <button key={l} role="radio" aria-checked={cur} className={cur ? 'on' : ''} onClick={() => { d.wait = v; store.notify(); }}>{l}</button>; })}</div>}
          <p className="pl-say">
            {PLAN_FORCE[d.force].desc}{' '}
            {running ? 'The attack is under way.' : d.wait === 0 ? (gathered && same ? `After ${gathered} weeks of gathering it hits ${Math.round(blow * 100)}% harder.` : 'No time to prepare.')
              : d.wait > 0 ? <>Until then nobody attacks: the army gathers and hits <b>{Math.round(blow * 100)}% harder</b>. {seen ? 'They have already seen it.' : <>Chance they notice: <b>{Math.round(risk * 100)}%</b>.</>}</>
                : <>Until then nobody attacks. Every week of waiting it hits harder, up to {Math.round(blowFor(8) * 100)}% after eight weeks. {seen ? 'They have already seen it.' : 'Every week they may notice.'}</>}
          </p>
        </div>
      )}
      {drawn && !d.arrows.length && <p className="pl-say">Only a line: nobody attacks. Draw into the enemy to add an attack.</p>}
      <div className="pl-act">
        {old && <button className="btn" onClick={() => { store.act((g) => actClearWarPlan(g)); store.closeWarPlan(); }}>Drop the plan<small>generals decide</small></button>}
        <button className="btn" onClick={() => store.closeWarPlan()}>Cancel</button>
        {wait && same && <button className="btn danger" onClick={go}>Attack now</button>}
        <button className="btn primary" disabled={!drawn} onClick={set}>Give the order</button>
      </div>
    </div>
  );
}

/** The plan in one sentence, with the way in (the Military tab and the war room). */
export function PlanCard() {
  const s = store.state!;
  if (!warsOf(s, s.player).length) return null;
  const p = s.warplan, r = p ? reportPlan(s, store.geo, { ...p, blow: p.blow ?? 0 })[0] : undefined, line = Object.keys(p?.hold ?? {}).length;
  const own = s.wars.flatMap((w) => w.offs ?? []).find((o) => o.by === s.player && o.end === undefined), threat = threatsTo(s)[0];
  const say = !p && own ? (own.begun === undefined ? `Your generals prepare an attack on ${nm(own.prov)}. It starts ${own.go - s.tick <= 1 ? 'next week' : `in about ${own.go - s.tick} weeks`}.` : `Your generals' offensive is at ${nm(own.prov)}.`)
    : !p ? 'Your generals choose where to attack. Draw on the map to decide it yourself.'
    : p.done ? 'Your plan is complete. The army holds and waits for the next one.'
      : !r ? `Your army holds a line of ${line} region${line === 1 ? '' : 's'}. Nobody attacks.`
        : preparing(s) ? `The army gathers against ${nm(r.next)}. ${p.go < 0 ? 'It attacks on your word.' : `It attacks in ${Math.max(0, p.go - s.tick)} weeks.`}`
          : `Your main attack is at ${nm(r.next)}${r.next === r.goal ? '' : `, on the way to ${nm(r.goal)}`}.`;
  return (
    <div className="pl-card"><Ico k="attack" /><span className="grow">{say}{threat && <b className="pl-threat">{upperFirst(inText(s, threat.by))} gathers for an attack on {nm(threat.prov)}, in about {threat.weeks} week{threat.weeks === 1 ? '' : 's'}. A line drawn there would hold better.</b>}</span>
      <button className="btn primary sm" onClick={() => { store.warRoom = null; store.openWarPlan(); }}>{!p || p.done ? 'Draw your plan' : 'Change it'}</button>
    </div>
  );
}

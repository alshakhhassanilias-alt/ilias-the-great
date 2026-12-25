/**
 * The home screen (desktop): what a head of government needs to see first, and nothing else. At most three things that
 * need you, the one thing you are playing for with its next step, and the latest headlines. Rivals, ministers and the
 * numbers are one click below. The phone keeps the longer Overview.
 */
import { useState, type ReactNode } from 'react';
import { store } from '../../state/store';
import { Section } from '../widgets';
import { deskNow, DeskRow, priced } from './Desk';
import { needsOf } from '../needs';
import { goalHelp, guideLevel } from '../guides';
import { activeGoals } from '../../sim/goals';
import { raceOf, tierLabel } from '../../sim/power';
import { inText } from '../../sim/log';
import { dateLabel } from '../../sim/tick';
import { WarBrief } from '../WarCouncil';
import { ScenarioPanel } from '../Scenario';
import { ProvincePanel } from './ProvincePanel';
import { YourPeople } from '../People';
import { LearnHome } from '../learn/Guide';
import { whoRemembers } from '../../sim/comebacks';

function Needs() {
  const s = store.state!;
  const [all, setAll] = useState(false);
  // out of power there are decisions, but no levers of government
  const out = s.settings.mode === 'legacy' && s.legacy?.status === 'opposition';
  const { now, later } = needsOf(s, out ? [] : deskNow(), {
    place: (p) => store.geo.provinces[p].name || 'your border',
    decision: (uid) => { store.offerOpen = null; store.openInbox(uid); },
    offer: (id) => { store.inboxOpen = null; store.offerOpen = id; store.notify(); },
    threat: (p) => { store.select(s.player, p, true); store.openWarPlan(); },
  });
  const spare = !now.length ? later[0] : undefined, rest = spare ? later.slice(1) : later;
  return (
    <section className="section needs opp-wrap">
      <h3>{now.length ? 'What needs you' : 'Nothing needs you'}</h3>
      {!now.length && <p className="needs-calm">Let time run{spare ? ', or use the quiet:' : '.'}</p>}
      <div className="desk">
        {now.map((it) => <DeskRow key={it.key} it={it} />)}
        {spare && <DeskRow it={spare} />}
        {all && rest.map((it) => <DeskRow key={it.key} it={it} />)}
      </div>
      {rest.length > 0 && <button className="linkbtn desk-more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show less' : `${rest.length} more can wait`}</button>}
    </section>
  );
}

function Aim() {
  const s = store.state!, geo = store.geo, c = s.countries[s.player];
  const race = raceOf(s), above = race.above ? race.above.id : null;
  const goals = activeGoals(s).filter((g) => s.goalsDone[g.id] === undefined);
  const pledge = s.plan?.pledge && !s.plan.pledge.done ? s.plan.pledge.id : null;
  // the promise first, then whatever is closest to done
  const g = goals.find((x) => x.id === pledge) ?? [...goals].sort((a, b) => b.progress(s, c).value - a.progress(s, c).value)[0];
  const p = g?.progress(s, c), fix = g && guideLevel(s) !== 'none' ? goalHelp(g.id, s, c, geo).fix : null, pr = fix ? priced(c, fix.label) : null;
  return (
    <section className="section aim">
      <h3>Your goal</h3>
      <button className="aim-race" onClick={() => store.openDrawer('world', 'rankings')} title="The table of world power">
        <b>{race.tier ? tierLabel(race.tier) : race.rank === 1 ? 'Stay first for five years' : 'Rise in the world'}</b>
        <span>You are number {race.rank}. {above !== null ? <>Next to pass: {inText(s, above)}, {Math.round(race.toNext * 100)}% of the way.</> : `${race.yearsTop.toFixed(1)} years done.`}</span>
        {above !== null && <i className="mr-bar"><i style={{ width: `${Math.round(race.toNext * 100)}%` }} /></i>}
      </button>
      {g && p && (
        <div className="aim-step">
          <div><small>{g.id === pledge ? 'Your promise this year' : 'Next step'}</small><b>{g.title}</b><span>{p.text}</span></div>
          {fix && <button className="btn" title={pr?.label} onClick={() => { if (fix.run) { if (store.act((x) => fix.run!(x, geo)).ok) store.deskActs++; } else if (fix.open) fix.open(); else if (fix.tab) store.setTab(fix.tab); }}>{pr?.label}{pr?.price ? <small>{pr.price}</small> : null}</button>}
        </div>
      )}
    </section>
  );
}

function Headlines() {
  const s = store.state!;
  const list = (s.news ?? []).filter((x) => s.tick - x.tick < 26).slice(-3).reverse();
  if (!list.length) return null;
  return (
    <section className="section heads opp-wrap">
      <h3>In the news</h3>
      {list.map((x) => <button key={x.key + x.start} className={`head-line k-${x.kind}`} onClick={() => store.openDrawer('world', 'news')}><b>{x.head}</b><small>{dateLabel(x.tick)}</small></button>)}
    </section>
  );
}

const MOOD = { grateful: 'grateful', bitter: 'bitter', waiting: 'waiting' } as const;
/** People and countries that have not forgotten what you did (sim/marks.ts). They come back; it does not say when. */
function Remember() {
  const list = whoRemembers(store.state!);
  if (!list.length) return null;
  return (
    <Section fold="home-remember" closed title="Who remembers you" hint={`${list.length}`}>
      {list.map((x) => <div key={x.key} className={`rem-line m-${x.mood}`}><b>{x.name}</b><i>{MOOD[x.mood]}</i><span>{x.what}.</span><small>{dateLabel(x.tick)}</small></div>)}
    </Section>
  );
}

export function HomeTab({ children }: { children: ReactNode }) {
  const s = store.state!;
  return (
    <>
      {store.selectedProv !== null && <ProvincePanel p={store.selectedProv} />}
      <WarBrief />
      <ScenarioPanel />
      <Needs />
      <LearnHome />
      <YourPeople />
      <Aim />
      <Headlines />
      <Remember />
      <div className="home-more"><Section fold="home-more" closed title={`More about ${inText(s, s.player)}`} hint="rivals, ministers, numbers">{children}</Section></div>
    </>
  );
}

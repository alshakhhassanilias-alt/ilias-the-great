/** Rivalries (sim/feuds.ts) on the desktop: on a country's page, and the list in the World drawer. */
import { useState } from 'react';
import { store } from '../state/store';
import { Section } from './widgets';
import { inText, upperFirst } from '../sim/log';
import { fmtMoney } from '../sim/util';
import { dateLabel } from '../sim/tick';
import { areAtWar } from '../sim/relations';
import { isMajor } from '../sim/drama';
import { FEUD_PC, actFeud, feudCost, feudOdds, feudWait, feudWhy, feudsOf, heatWord, type Feud, type FeudAct } from '../sim/feuds';

const LABEL: Record<FeudAct, [string, string]> = {
  settle: ['Settle it', 'Talks, money and patience. When it is cold enough, it ends.'],
  press: ['Make it a national cause', 'Stability +1.5, relations −10. It heats up, and a war over it has a cause.'],
  mediate: ['Calm them down', 'Reputation +2 if it works, and both are grateful.'],
  stoke: ['Stir it up in secret', 'They will be busy with each other. If you are caught, both hate you.'],
};
const Heat = ({ f }: { f: Feud }) => <span className="fd-heat" title={`Heat ${Math.round(f.heat * 100)}%`}><i className={f.heat >= 0.5 ? 'hot' : undefined} style={{ width: `${Math.round(f.heat * 100)}%` }} /></span>;
const since = (f: Feud) => (f.born < 0 ? 'since before your time' : `since ${dateLabel(f.born)}`);
const tally = (f: Feud) => [f.crises ? `${f.crises} stand-off${f.crises > 1 ? 's' : ''}` : '', f.wars ? `${f.wars} war${f.wars > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ');

function Acts({ f, kinds }: { f: Feud; kinds: FeudAct[] }) {
  const s = store.state!, wait = feudWait(s, f), poor = (s.countries[s.player].politics?.pc ?? 99) < FEUD_PC;
  if (areAtWar(s, f.a, f.b)) return <p className="fd-note">They are at war over it now.</p>;
  if (wait) return <p className="fd-note">You acted on this a short time ago. You can try again in {wait} week{wait === 1 ? '' : 's'}.</p>;
  return (
    <div className="btnrow">
      {kinds.map((k) => {
        const cost = feudCost(s, f, k), odds = Math.round(feudOdds(s, f, k) * 100);
        return (
          <button key={k} className="btn" disabled={poor} title={LABEL[k][1]} onClick={() => { const r = store.act((g) => actFeud(g, f.id, k), true); store.toast(r.message, r.ok ? 'diplo' : 'danger'); }}>
            {LABEL[k][0]}<small>{[cost ? fmtMoney(cost) : '', `${FEUD_PC} capital`, k === 'press' ? 'gives you a cause for war' : k === 'stoke' ? `${100 - odds}% to be caught` : `${odds}% chance`].filter(Boolean).join(' · ')}</small>
          </button>
        );
      })}
    </div>
  );
}
function Story({ f }: { f: Feud }) {
  if (!f.past.length) return null;
  return <ul className="fd-past">{f.past.slice(-4).map((x, i) => <li key={i}><small>{dateLabel(x.tick)}</small>{x.text}</li>)}</ul>;
}

/** On a country's page: your quarrel with it, and whom else it is at odds with. */
export function FeudSection({ id }: { id: number }) {
  const s = store.state!, all = feudsOf(s, id), mine = all.find((f) => f.a === s.player || f.b === s.player), others = all.filter((f) => f !== mine && f.heat >= 0.2).slice(0, 4);
  const [open, setOpen] = useState<number | null>(null);
  if (!mine && !others.length) return null;
  return (
    <Section title={mine ? 'Your rivalry' : 'Rivalries'} hint={mine ? heatWord(mine.heat).toLowerCase() : `${others.length}`}>
      {mine && (
        <div className="card fd-card">
          <div className="fd-top"><b>{upperFirst(mine.about)}</b><small>{[since(mine), tally(mine)].filter(Boolean).join(' · ')}</small></div>
          <Heat f={mine} />
          <p>{feudWhy(s, mine)}</p>
          <Story f={mine} />
          <Acts f={mine} kinds={['settle', 'press']} />
        </div>
      )}
      {mine && others.length > 0 && <div className="fd-sub">Its other rivalries</div>}
      {others.map((f) => <Row key={f.id} f={f} name={upperFirst(inText(s, f.a === id ? f.b : f.a))} open={open === f.id} toggle={() => setOpen(open === f.id ? null : f.id)} />)}
    </Section>
  );
}
function Row({ f, name, open, toggle }: { f: Feud; name: string; open: boolean; toggle: () => void }) {
  const s = store.state!, mine = f.a === s.player || f.b === s.player;
  return (
    <div className={`fd-row${open ? ' open' : ''}`}>
      <button className="fd-head" aria-expanded={open} onClick={toggle}><b>{name}</b><span>{f.about}</span><em>{areAtWar(s, f.a, f.b) ? 'At war' : heatWord(f.heat)}</em><Heat f={f} /></button>
      {open && <div className="fd-more"><p>{feudWhy(s, f)} <small>{[since(f), tally(f)].filter(Boolean).join(' · ')}</small></p><Story f={f} /><Acts f={f} kinds={mine ? ['settle', 'press'] : ['mediate', 'stoke']} /></div>}
    </div>
  );
}

/** The list in the World drawer: yours first, then the ones that could set something on fire. */
export function FeudList() {
  const s = store.state!, [open, setOpen] = useState<number | null>(null);
  const rank = (f: Feud) => (f.a === s.player || f.b === s.player ? 2 : 0) + f.heat + (f.born >= 0 ? 0.15 : 0) + (isMajor(s, f.a) || isMajor(s, f.b) ? 0.2 : 0);
  const list = (s.feuds ?? []).filter((f) => f.heat >= 0.2 || f.a === s.player || f.b === s.player).sort((a, b) => rank(b) - rank(a) || a.id - b.id).slice(0, 14);
  const ended = (s.feudHist ?? []).filter((x) => s.tick - x.tick < 260).slice(-5).reverse();
  return (
    <div className="fd-list">
      <div className="fd-sub">Rivalries that could become a war</div>
      {!list.length && <p className="muted">None. That is rare.</p>}
      {list.map((f) => <Row key={f.id} f={f} name={`${upperFirst(inText(s, f.a))} and ${inText(s, f.b)}`} open={open === f.id} toggle={() => setOpen(open === f.id ? null : f.id)} />)}
      {ended.length > 0 && <><div className="fd-sub">Made up</div>{ended.map((x, i) => <p className="fd-note" key={i}>{dateLabel(x.tick)}: {inText(s, x.a)} and {inText(s, x.b)}, over {x.about}.</p>)}</>}
    </div>
  );
}

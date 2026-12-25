/** The attacks under way, on the desktop: one row each (the phone keeps its cards in MilitaryTab.tsx). The rest of a wartime order is in the war panel above. */
import { useState } from 'react';
import { store } from '../../state/store';
import { actAirstrike } from '../../sim/actions';
import { Meter, Section } from '../widgets';
import { fmtMoney, fmtNum } from '../format';
import { warsOf } from '../../sim/relations';
import { supTone } from './HomeFront';

const SHOWN = 4;
export function Attacks() {
  const s = store.state!, c = s.countries[s.player], [all, setAll] = useState(false);
  const list = warsOf(s, c.id).flatMap((w) => w.fronts.filter((f) => f.by === c.id).map((f) => ({ f, w }))).sort((a, b) => b.f.progress - a.f.progress);
  const pace = (f: (typeof list)[number]['f']) => f.rate !== undefined && f.rate > 0.0005 ? `about ${Math.ceil((1 - Math.min(1, f.progress)) / f.rate)} weeks to go` : f.rate !== undefined && f.rate < -0.0005 ? 'being pushed back' : 'stuck';
  return (
    <Section title="Where you attack" hint={list.length ? `${list.length} attack${list.length === 1 ? '' : 's'} under way` : undefined}>
      {!list.length && <p className="faint" style={{ margin: 0 }}>Nowhere at the moment. Draw an attack on the map, or leave it to your generals.</p>}
      {(all ? list : list.slice(0, SHOWN)).map(({ f, w }) => (
        <div className="atk" key={f.prov}>
          <button className="atk-main" onClick={() => store.openBattle({ war: w.id, prov: f.prov, by: f.by })} title="Odds, and what makes them">
            <b>{store.geo.provinces[f.prov].name}</b>
            <span>{Math.round(Math.min(1, f.progress) * 100)}% · {pace(f)}</span>
            <Meter value={Math.min(1, f.progress)} color="var(--accent)" />
            <small>{f.atk ? fmtNum(f.atk) : '…'} against {f.def ? fmtNum(f.def) : '…'}{f.atk && f.def ? ` · odds ${(f.atk / Math.max(1, f.def)).toFixed(1)} to 1` : ''}{f.sup !== undefined && <> · <i style={{ color: supTone(f.sup) }}>supply {Math.round(f.sup * 100)}%</i></>}{f.pocket ? ' · encircled' : ''}</small>
          </button>
          <button className="btn sm" onClick={() => store.act((g) => actAirstrike(g, g.player, f.prov))}>Air strike<small>{fmtMoney(0.0015 * c.eco.gdp)}</small></button>
        </div>
      ))}
      {list.length > SHOWN && <button className="linkbtn" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `${list.length - SHOWN} more`}</button>}
    </Section>
  );
}

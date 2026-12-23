/** Their sum, on your desk: why a country would attack you and why not, with the line it has to cross (sim/plots.ts, sim/league.ts). */
import { store } from '../state/store';
import { NEED, plotOf, sums, type Sums } from '../sim/plots';
import { inText, upperFirst } from '../sim/log';

export function SumView({ sum, who, yes, no, note, mid, none, sure = 'sure', nice }: { sum: Sums; who: string; yes: string; no: string; note: string; /** a second line, below which something else happens */ mid?: number; none?: string; sure?: string; /** a full bar is good news */ nice?: boolean }) {
  const { list, total } = sum, on = total >= NEED;
  const up = list.filter((x) => x.v > 0).sort((a, b) => b.v - a.v), down = list.filter((x) => x.v < 0).sort((a, b) => a.v - b.v);
  const row = (x: (typeof list)[number]) => <li key={x.k} className={x.v > 0 ? 'up' : 'down'}><b>{x.v > 0 ? '+' : '−'}{Math.abs(x.v)}</b>{x.text}</li>;
  return (
    <div className={`plot-sum ${nice ? 'nice' : ''}`}>
      <div className="plot-head"><span>{who} is <b>{total} in 100</b> {sure}</span><span className={on !== !!nice ? 'bad' : 'good'}>{on ? yes : no}</span></div>
      <div className="plot-bar" role="img" aria-label={`${total} in 100. The line is at ${NEED}`}><i className={on ? 'on' : ''} style={{ width: `${total}%` }} /><u style={{ left: `${NEED}%` }} />{mid !== undefined && <u className="mid" style={{ left: `${mid}%` }} />}</div>
      <small>{note}</small>
      <div className="plot-cols"><ul>{up.map(row)}</ul><ul>{down.length ? down.map(row) : <li className="none">{none ?? 'Nothing holds it back yet'}</li>}</ul></div>
    </div>
  );
}
export function PlotSum() {
  const s = store.state, p = s && plotOf(s);
  if (!s || !p) return null;
  return <SumView sum={sums(s, store.geo, p)} who={upperFirst(inText(s, p.by))} yes="It would attack" no="It would not attack" note={`It attacks if this is ${NEED} or more when the day comes.`} />;
}

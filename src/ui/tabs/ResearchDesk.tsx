/**
 * Research on the desktop: one question first (what do your scientists work on next?), one line for each of the five
 * ladders, and the ladder itself only for the one you open. What makes research faster is folded below.
 * The phone keeps the long page in ResearchTab.tsx.
 */
import { useState } from 'react';
import { BRANCH_GLYPH, Glyph } from '../art/Glyphs';
import { store } from '../../state/store';
import { Section, Meter } from '../widgets';
import {
  BRANCHES, actSetResearch, branchStanding, ensureResearch, fxText, isChoice, pickKey, researchFactor, researchPoints, rungCost, techAt,
} from '../../sim/research';
import { BRANCH_NOTE, ResearchPace, months } from './ResearchTab';

export function ResearchDesk() {
  const s = store.state!, c = s.countries[s.player], rs = ensureResearch(c), rp = researchPoints(s, c), f = researchFactor(s, c), cur = rs.cur;
  const [open, setOpen] = useState(-1), [whole, setWhole] = useState(false);
  const cost = cur >= 0 ? rungCost(s, c, cur) : 0, t = cur >= 0 ? techAt(cur, rs.lv[cur] + 1, undefined, rs) : null;
  const pick = (b: number, a?: 0 | 1) => { store.act((g) => actSetResearch(g, b, a)); setOpen(-1); };
  return (
    <>
      <Section title="Research" hint={`output ${f >= 1 ? '+' : '−'}${Math.abs((f - 1) * 100).toFixed(1)}% since you began · ${rs.got ?? 0} breakthrough${rs.got === 1 ? '' : 's'}`}>
        {t ? (
          <div className="rd-now" style={{ ['--bc' as string]: BRANCHES[cur].color }}>
            <Glyph name={BRANCH_GLYPH[cur]} size={26} />
            <div className="grow">
              <small>Your scientists work on</small>
              <b>{t.name}</b>
              <p>{t.desc} <span className="rs-fx">{fxText(t.fx).join(' · ')}</span></p>
              <Meter value={rs.acc[cur] / cost} color={BRANCHES[cur].color} />
              <small>{Math.round((100 * rs.acc[cur]) / cost)}% · ready in about {months(Math.max(0, (cost - rs.acc[cur]) / Math.max(0.01, rp.v)) * 52)}</small>
            </div>
          </div>
        ) : <p className="rd-ask">What should your scientists work on? Until you choose, the ministry spreads the work where it sees fit.</p>}
      </Section>
      <Section title={cur >= 0 ? 'Or switch to' : 'Choose one'} hint="work already done is kept">
        {BRANCHES.map((br, b) => {
          const st = branchStanding(s, c, b), lv = rs.lv[b], next = lv + 1, is = open === b, choose = isChoice(next) && rs.pick[pickKey(b, next)] === undefined, behind = st.frontier - lv;
          const T = (a?: 0 | 1) => techAt(b, next, a, rs), to = Math.max(10, lv + 2), from = whole ? 1 : next;
          return (
            <div className={`rd-row ${cur === b ? 'on' : ''} ${is ? 'open' : ''}`} key={br.key} style={{ ['--bc' as string]: br.color }}>
              <div className="rd-line">
                <button className="rd-head" aria-expanded={is} onClick={() => { setOpen(is ? -1 : b); setWhole(false); }}>
                  <Glyph name={BRANCH_GLYPH[b]} size={20} />
                  <span><b>{br.name}</b><small>{choose ? 'Next: one of two roads' : `Next: ${T().name}`} · {behind > 0 ? <i className="bad">{behind} step{behind === 1 ? '' : 's'} behind the best</i> : <i className="good">among the best</i>}</small></span>
                </button>
                {cur === b ? <span className="rd-tag">Now</span> : <button className="btn sm" onClick={() => (choose ? (setOpen(is ? -1 : b), setWhole(false)) : pick(b))}>{choose ? 'Choose' : 'Research'}</button>}
              </div>
              {is && (
                <div className="rd-body">
                  {choose && <>
                    <p>Take one road, and the other closes for good.</p>
                    <div className="rd-two">{([0, 1] as const).map((a) => <button key={a} className="rs-alt" onClick={() => pick(b, a)}><b>{T(a).name}</b><span>{T(a).desc}</span><small>{fxText(T(a).fx).join(' · ')}</small></button>)}</div>
                  </>}
                  <ol className="rd-steps">
                    {Array.from({ length: Math.min(to, whole ? to : next + 2) - from + 1 }, (_, i) => from + i).filter((n) => !(choose && n === next)).map((n) => {
                      const two = n > lv && isChoice(n) && rs.pick[pickKey(b, n)] === undefined, x = two ? null : techAt(b, n, undefined, rs);
                      return <li key={n} className={n <= lv ? 'done' : ''}><span>{n <= lv ? '✓' : n}</span><div>{x ? <><b>{x.name}</b> <small>{fxText(x.fx).join(' · ')}</small></> : <><b>{techAt(b, n, 0).name}</b> or <b>{techAt(b, n, 1).name}</b></>}</div></li>;
                    })}
                  </ol>
                  <p className="faint">You are number {st.rank} in the world. Ahead: {st.leaders.map((id) => s.countries[id].name).join(', ')}. {BRANCH_NOTE[b].replace(/^each/, 'Each')}. <button className="linkbtn" onClick={() => setWhole(!whole)}>{whole ? 'Only the next steps' : 'The whole ladder'}</button></p>
                </div>
              )}
            </div>
          );
        })}
      </Section>
      <Section quiet="pace" title="Go faster" hint={`${rp.v.toFixed(2)} points a year`}><ResearchPace /></Section>
    </>
  );
}

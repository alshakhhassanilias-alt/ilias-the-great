import { openGuide } from './learn/Guide';
import { store, useStore, useStoreThrottled } from '../state/store';
import { fmtMoney, pct, signedPct } from './format';
import { fiscalNow } from '../sim/economy';
import { warSupport } from '../sim/warsupport';
import { isAtWar } from '../sim/relations';
import { LegacyChip } from './Legacy';
import { ScenarioChip } from './Scenario';
import { Glyph } from './art/Glyphs';
import { Tween, DeltaPop } from './Tween';
import { raceOf, tierLabel } from '../sim/power';
import { stabilityParts } from './explain';
import type { Country } from '../sim/types';
import { isDesk } from './desk';
import { fullDate } from './format';
import { crisisById, crisisLeft } from '../sim/crises';
import { SPEEDS } from '../state/store';
import { shortName } from '../sim/util';

/** When stability is falling: its biggest drag, in two words (the "why" next to the number). */
function stabWhy(c: Country): string | null {
  const h = c.hist.stab;
  if (h.length < 3 || h[h.length - 1] > h[h.length - 3] - 0.8) return null;
  const worst = stabilityParts(c).filter((p) => p.key !== 'base' && p.v < -1.5).sort((a, b) => a.v - b.v)[0];
  return worst ? `▼ ${worst.label.toLowerCase().replace(/^the /, '').split(/[ (]/).slice(0, 2).join(' ')}` : '▼ falling';
}

const nth = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;

/** The desktop's top left corner: whose country this is, the day, and what hangs over it. */
function Who() {
  useStore();
  const s = store.state!, name = shortName(s.countries[s.player].name), z = s.crisis ? crisisById(s.crisis.id) : null;
  const clock = store.speed === 0 ? 'paused' : store.heldBy ? 'waiting for you' : SPEEDS[store.speed].label.toLowerCase();
  return (
    <div className="who">
      <h1 style={{ ['--len' as string]: Math.max(6, name.length) }}><button title="Your country" onClick={() => { store.select(s.player, null, true); store.setTab('overview'); }}>{name}</button></h1>
      <p className="who-day"><b>{fullDate(s.tick)}</b><span className={store.heldBy && store.speed ? 'held' : ''}>{clock}</span></p>
      {z && <p className={`who-crisis ${z.id === 'boom' ? 'good' : ''}`} title={z.blurb}>{z.title}, {crisisLeft(s)} more {crisisLeft(s) === 1 ? 'week' : 'weeks'}</p>}
      <LegacyChip />
      <ScenarioChip />
    </div>
  );
}

export function TopBar() {
  useStoreThrottled(300);
  const s = store.state!;
  const c = s.countries[s.player];
  const e = c.eco;
  const fn = fiscalNow(c, s);
  const bal = fn.balance / e.gdp;
  return (
    <header className="topbar">
      {isDesk() && <Who />}
      <div className="brand desk-hide" aria-label="World Order">
        <svg width="26" height="26" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#0d1b2a" stroke="#f2b84b" strokeWidth="2" /><path d="M2 16h28M16 2c6 5 6 23 0 28M16 2c-6 5-6 23 0 28" fill="none" stroke="#f2b84b" strokeWidth="1.4" /></svg>
        <span>World Order</span>
      </div>
      {!isDesk() && <><LegacyChip /><ScenarioChip /></>}
      <div className="kpis" role="list">
        {(() => {
          const r = raceOf(s);
          const A = r.above ? s.countries[r.above.id] : null;
          return (
            <button className="kpi kpi-btn race-kpi desk-only" role="listitem" title={`World power: your economy, army and influence against every other nation. ${r.tier ? `Next milestone: ${tierLabel(r.tier)}.` : 'You are first: hold it for five years to win.'} Click for the table.`} onClick={() => store.openDrawer('world', 'rankings')}>
              <label>in the world</label>
              <b className="race-rank">{nth(r.rank)}<DeltaPop value={-r.rank} min={1} fmt={(d) => (d > 0 ? `▲${d}` : `▼${-d}`)} /></b>
              <small>{A ? <>next: <b>{A.name.length > 12 ? A.iso3 : A.name}</b><i className="race-bar"><i style={{ width: `${Math.round(r.toNext * 100)}%` }} /></i></> : r.yearsTop > 0 ? `#1 for ${r.yearsTop.toFixed(1)} of 5 years` : 'first in the world'}</small>
            </button>
          );
        })()}
        {c.politics && (!s.legacy || s.legacy.status === 'office') && <button className="kpi kpi-btn hide-m pc-kpi" role="listitem" title="Political capital: spend it on laws, reforms and crisis responses. Click for politics." onClick={() => { store.select(s.player, null, false); store.setTab('politics'); }}><label>Political capital</label><b className={c.politics.pc < 15 ? 'warn' : 'good'}><Tween value={c.politics.pc} format={(v) => Math.floor(v).toString()} /><DeltaPop value={Math.floor(c.politics.pc)} min={2} fmt={(d) => `${d > 0 ? '+' : '−'}${Math.abs(Math.round(d))}`} /></b><small>{c.politics.arc ? '⚠ crisis' : c.politics.unrest && s.tick < c.politics.unrest.until ? '🔥 unrest' : c.politics.pc >= 99 ? 'full · goodwill' : `${c.politics.laws.length} ${c.politics.laws.length === 1 ? 'law' : 'laws'}`}</small></button>}
        <div className="kpi" role="listitem" title={`Treasury: cash in hand now. Below it, the annual budget balance (revenue − spending): ${fn.balance >= 0 ? 'a surplus' : 'a deficit'} of ${fmtMoney(Math.abs(fn.balance))} a year.${fn.balance < 0 ? ' A deficit drains the treasury, then is borrowed.' : ''}`}><label>Treasury</label><b className={e.cash <= 0 ? 'warn' : ''}><Tween value={e.cash} format={(v) => fmtMoney(v)} /><DeltaPop value={e.cash} min={0.0015 * e.gdp} fmt={(d) => `${d > 0 ? '+' : '−'}${fmtMoney(Math.abs(d))}`} /></b><small className={bal < 0 ? 'bad' : 'good'}>{bal >= 0 ? 'surplus ' : 'deficit '}{fmtMoney(Math.abs(fn.balance))}/yr</small></div>
        <div className={`kpi desk-hide ${isAtWar(s, c.id) ? "hide-s" : ""}`} role="listitem"><label>GDP</label><b><Tween value={e.gdp} format={(v) => fmtMoney(v)} /></b><small className={e.growth < 0 ? 'bad' : ''}>{signedPct(e.growth)} real</small></div>
        <div className="kpi hide-m desk-hide" role="listitem"><label>GDP / capita</label><b><Tween value={e.gdp / e.pop} format={(v) => fmtMoney(v, 1)} /></b><small>{c.name.length > 14 ? c.iso3 : c.name}</small></div>
        <div className="kpi hide-s desk-hide" role="listitem"><label>Debt</label><b className={e.debt / e.gdp > 1.5 ? 'bad' : ''}><Tween value={e.debt / e.gdp} format={(v) => pct(v, 0)} /></b><small>of GDP</small></div>
        <div className="kpi hide-m desk-hide" role="listitem"><label>Inflation</label><b className={e.inflation > 0.08 ? 'bad' : ''}><Tween value={e.inflation} format={(v) => pct(v)} /></b><small>jobless {pct(e.unemployment)}</small></div>
        {isAtWar(s, c.id) && (() => {
          const ws = warSupport(c);
          const trend = Object.entries(c.mil.wsParts ?? {}).filter(([k]) => !k.startsWith('+')).reduce((t, [, v]) => t + v, 0);
          return (
            <button className="kpi kpi-btn ws-kpi" role="listitem" title="War support: public backing for the war. Click for the home front." onClick={() => store.openHomeFront()}>
              <label>War support</label><b className={ws < 0.3 ? 'bad' : ws < 0.45 ? 'warn' : 'good'}>{Math.round(ws * 100)}%</b><small className={trend < -0.0005 ? 'bad' : trend > 0.0005 ? 'good' : ''}>{trend > 0.0005 ? '▲ rising' : trend < -0.0005 ? '▼ falling' : 'steady'}</small>
            </button>
          );
        })()}
        <div className="kpi hide-s" role="listitem"><label>Stability</label><b className={e.stability < 35 ? 'bad' : e.stability > 60 ? 'good' : 'warn'}><Tween value={e.stability} format={(v) => v.toFixed(0)} /><DeltaPop value={Math.round(e.stability)} min={2} fmt={(d) => `${d > 0 ? '+' : '−'}${Math.abs(Math.round(d))}`} /></b><small>{stabWhy(c) ?? (s.wars.some((w) => w.attackers.includes(c.id) || w.defenders.includes(c.id)) ? '⚔ at war' : 'at peace')}</small></div>
      </div>
      <div className="topbtns">
        <button className="iconbtn" aria-label="World rankings, wars and news" onClick={() => store.openDrawer('world')}><span className="desk-only tb-g"><Glyph name="globe" size={17} /></span><span className="desk-hide">🌍</span><span className="hide-m"> World</span>{store.unread > 0 && <span className="badge">{Math.min(store.unread, 99)}</span>}</button>
        <button className="iconbtn desk-only guide-btn" aria-label="Guide and lessons" title="Guide and lessons" onClick={() => openGuide()}><span className="tb-g"><Glyph name="book" size={18} /></span></button>
        <button className="iconbtn desk-only what-btn" aria-label="What is this?" title="What is this? Point at anything." onClick={() => { store.pointing = true; store.notify(); }}><span className="tb-g"><Glyph name="ask" size={18} /></span></button>
        <button className="iconbtn" aria-label={store.sound ? 'Mute sound' : 'Turn sound on'} aria-pressed={store.sound} onClick={() => store.setSound(!store.sound)}><span className="desk-only tb-g"><Glyph name={store.sound ? 'speaker' : 'mute'} size={18} /></span><span className="desk-hide">{store.sound ? '🔊' : '🔇'}</span></button>
        <button className="iconbtn" aria-label="Menu" onClick={() => store.openDrawer('menu')}><span className="desk-only tb-g"><Glyph name="menu" size={18} /></span><span className="desk-hide">☰</span></button>
      </div>
    </header>
  );
}

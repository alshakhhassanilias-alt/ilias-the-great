/** The war in plain words, and who is holding whose land: the player's soldiers on allied ground, and theirs on yours. */
import { store } from '../state/store';
import { HELP_LEVELS, helpLevel, setHelpLevel, sideOf } from '../sim/alliedwar';
import { linesHeld, men, warStory } from '../sim/warwords';
import { inText, upperFirst } from '../sim/log';
import { warSideOf } from '../sim/relations';
import { nationalColor } from '../map/palette';

import type { GameState, War } from '../sim/types';

export function WarStory({ s, w }: { s: GameState; w: War }) {
  const t = warStory(s, store.geo, w);
  return t.length ? <p className="wl-story">{t.join(' ')}</p> : null;
}

export function WarLines({ s, w }: { s: GameState; w: War }) {
  const mine = warSideOf(w, s.player);
  const friends = mine >= 0 ? sideOf(w, s.player).filter((x) => x !== s.player) : [];
  const held = linesHeld(s, w).filter((x) => x.helpers.length && (mine < 0 || warSideOf(w, x.host) === mine)).slice(0, 5);
  if (!friends.length && !held.length) return null;
  const lvl = helpLevel(s, w);
  return (
    <>
      {held.length > 0 && <h4 className="wr-h">Allied troops on the line</h4>}
      {held.map((h) => {
        const tot = h.helpers.reduce((t, x) => t + x.n, 0), you = h.host === s.player;
        const mineN = h.helpers.find((x) => x.f === s.player)?.n ?? 0;
        return (
          <div className="wl-host" key={h.host}>
            <b>{men(tot)}</b> allied soldiers help hold {you ? 'your country' : inText(s, h.host)}{mineN ? <>, <b>{men(mineN)}</b> of them yours</> : ''}.
            <div className="wl-bar" aria-hidden>{h.helpers.map((x) => <i key={x.f} style={{ width: `${(100 * x.n) / tot}%`, background: nationalColor(s.countries[x.f]) }} />)}</div>
            <small>{h.helpers.slice(0, 4).map((x) => `${upperFirst(inText(s, x.f))} ${men(x.n)}`).join(' · ')}{h.helpers.length > 4 ? ` · ${h.helpers.length - 4} more` : ''}</small>
          </div>
        );
      })}
      {friends.length > 0 && (
        <>
          <h4 className="wr-h">Your soldiers for your allies</h4>
          <div className="wl-help" role="radiogroup" aria-label="Troops for your allies">
            {HELP_LEVELS.map((l, i) => (
              <button key={l.label} type="button" role="radio" aria-checked={lvl === i} className={lvl === i ? 'on' : ''}
                onClick={() => store.act((g) => { setHelpLevel(g, w.id, i); return { ok: true, message: i === 0 ? 'Your soldiers will come home over the next weeks.' : i === 1 ? 'Part of your reserves will march to allies under attack.' : 'Most of your reserves will march to allies under attack.' }; })}>
                {l.label}<small>{l.desc}</small>
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}

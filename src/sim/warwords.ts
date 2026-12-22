/** The words of a war: what happened, to whom, and why it matters, in one or two short sentences. */
import type { Geo } from './geo';
import { battles, foesOf, helpersOf, sideOf } from './alliedwar';
import { inText, namesOf, upperFirst } from './log';
import { hash01 } from './rng';
import { neighbours } from './supply';
import { warSideOf } from './relations';
import type { CountryId, GameState, ProvId, War } from './types';

const round = (v: number) => (v >= 1e6 ? `${(v / 1e6).toFixed(1).replace('.0', '')} million` : v >= 1e4 ? `${(Math.round(v / 1e3) * 1000).toLocaleString('en-US')}` : v >= 1000 ? `${(Math.round(v / 100) * 100).toLocaleString('en-US')}` : v >= 100 ? `${Math.round(v / 10) * 10}` : 'a few dozen');
export const men = round;
export const span = (weeks: number) => (weeks < 2 ? 'days' : weeks < 9 ? `${weeks} weeks` : weeks < 100 ? `${Math.round(weeks / 4.33)} months` : `${(weeks / 52).toFixed(1).replace('.0', '')} years`);
const place = (geo: Geo, s: GameState, p: ProvId) => geo.provinces[p].name || `a region of ${inText(s, s.core[p])}`;

export interface Capture { w: War; p: ProvId; winner: CountryId; loser: CountryId; with: CountryId[]; la: number; ld: number; weeks: number; general?: string; first: boolean; /** nobody has said yet that the capital is next */ road: boolean }

const sideFoe = (s: GameState, w: War, q: ProvId) => { const a = warSideOf(w, s.player), b = warSideOf(w, s.owner[q]); return a >= 0 && b >= 0 && a !== b; };
/** Why losing this place matters: the most important thing about it, or what it cost. */
function matters(s: GameState, geo: Geo, c: Capture): string {
  const L = s.countries[c.loser], you = c.loser === s.player, them = you ? 'You have' : `${upperFirst(inText(s, c.loser))} has`;
  const drawn = c.winner === s.player ? s.warplan?.arrows.find((a) => a.path.includes(c.p)) : undefined;
  if (drawn && L.alive && L.provinces.length > 2) {
    const next = drawn.path.find((q) => q !== c.p && c.w && sideFoe(s, c.w, q)), main = drawn === s.warplan!.arrows[0] ? 'your main attack' : 'this attack';
    return next === undefined ? `That was the goal of ${main}.` : `Next on ${main === 'your main attack' ? 'the road of your main attack' : 'its road'}: ${place(geo, s, next)}.`;
  }
  if (you && L.alive && s.warplan?.hold[c.p] !== undefined) return 'Your line is broken there.';
  if (L.alive && L.provinces.length <= 2) return `${them} ${L.provinces.length === 1 ? 'one region' : 'two regions'} left.`;
  if (L.alive && c.road && neighbours(geo)[c.p].includes(L.capital)) return `Next on the road is the capital, ${place(geo, s, L.capital)}.`;
  if (c.first) return 'It is the first town to fall in this war.';
  const total = c.la + c.ld, gone = (c.w.startProvs[c.loser] ?? 0) - L.provinces.length;
  if (c.weeks >= 20) return `It took ${span(c.weeks)} and ${men(total)} killed or wounded.`;
  if (gone >= 3 && gone % 3 === 0) return `${them} lost ${gone} regions in this war.`;
  if (c.la > 2.5 * c.ld && c.la > 4000) return `The price was high: ${men(c.la)} killed or wounded, the defenders ${men(c.ld)}.`;
  if (c.ld > 2.5 * c.la && c.ld > 3000) return `The defence broke: it lost ${men(c.ld)} killed or wounded, the attackers ${men(c.la)}.`;
  return total > 2000 ? `${upperFirst(men(total))} soldiers were killed or wounded there.` : 'There was little fighting.';
}

export function captureText(s: GameState, geo: Geo, c: Capture): string {
  const N = place(geo, s, c.p), T = inText(s, c.winner), L = inText(s, c.loser), k = Math.floor(hash01('cap', c.p, s.tick, s.settings.seed) * 3);
  const gen = c.general ? ` under General ${c.general}` : '';
  const friends = c.with.length ? `, together with ${c.with.includes(s.player) && c.winner !== s.player ? namesOf(s, [s.player, ...c.with.filter((x) => x !== s.player)], 2).replace(inText(s, s.player), 'you') : namesOf(s, c.with, 2)},` : '';
  const lead = c.winner === s.player ? [`Your army${gen} takes ${N} from ${L}.`, `${N} is yours. ${upperFirst(L)} has pulled out.`, `Your soldiers${gen} raise the flag over ${N}, taken from ${L}.`][k]
    : c.loser === s.player ? [`You lose ${N} to ${T}.`, `${N} has fallen to ${T}.`, `Your army leaves ${N}. ${upperFirst(T)} moves in.`][k]
      : friends ? `${upperFirst(T)}${friends} takes ${N} from ${L}.`
        : [`${upperFirst(T)} takes ${N} from ${L}.`, `${N} falls: ${L} loses it to ${T}.`, `${upperFirst(T)} drives ${L} out of ${N}.`][k];
  return `${lead} ${matters(s, geo, c)}`;
}

export function freedText(s: GameState, geo: Geo, c: Capture, owner: CountryId, back: boolean): string {
  const N = place(geo, s, c.p), T = inText(s, c.winner), O = inText(s, owner), L = inText(s, c.loser);
  if (back) return `🏳 ${s.countries[owner].name.toUpperCase()} IS BACK: ${c.winner === s.player ? 'you drive' : `${T} drives`} ${L} out of ${N}, and the government comes home from exile.`;
  if (owner === s.player) return `${N} is free. ${upperFirst(T)} drives ${L} out and gives it back to you.`;
  if (c.winner === s.player) return `You free ${N} and give it back to ${O}. They will not forget it.`;
  return `${upperFirst(T)} frees ${N} from ${L} and gives it back to ${O}.`;
}

/** Where the war stands today, in two or three sentences a head of government could repeat. */
export function warStory(s: GameState, geo: Geo, w: War): string[] {
  const out: string[] = [], A = w.attackers[0], D = w.defenders[0];
  if (A === undefined || D === undefined) return out;
  const weeks = s.tick - w.start;
  const all = [...w.attackers, ...w.defenders];
  // the ground, counted from what each side holds of the other's homeland
  const held = (side: CountryId[], foes: CountryId[]) => { let n = 0; for (const x of side) for (const p of s.countries[x].provinces) if (foes.includes(s.core[p]) || s.stats[`exile:${s.core[p]}`] !== undefined && Math.floor(s.stats[`exile:${s.core[p]}`] / 2) === w.id) n++; return n; };
  const a = held(w.attackers, w.defenders), d = held(w.defenders, w.attackers);
  const side = (ids: CountryId[]) => (ids.includes(s.player) ? (ids.length > 1 ? 'Your side' : 'You') : ids.length > 1 ? `${upperFirst(inText(s, ids[0]))}'s side` : upperFirst(inText(s, ids[0])));
  const verb = (ids: CountryId[]) => (ids.length === 1 && ids[0] === s.player ? 'hold' : 'holds');
  const reg = (n: number) => `${n} enemy region${n === 1 ? '' : 's'}`;
  if (!a && !d) out.push(weeks < 6 ? 'The armies are still moving up. Nobody has broken through.' : `After ${span(weeks)}, neither side holds any enemy land.`);
  else if (a && d) out.push(`${side(w.attackers)} ${verb(w.attackers)} ${reg(a)}; ${side(w.defenders).replace(/^You/, 'you')} ${verb(w.defenders)} ${d}.`);
  else { const ids = a ? w.attackers : w.defenders; out.push(`${side(ids)} ${verb(ids)} ${reg(a || d)}. The other side holds none.`); }
  // the hottest battle, from the player's side when it is in this war
  const bs = battles(s, w), mine = warSideOf(w, s.player);
  const near = (p: ProvId) => (mine >= 0 ? 0.6 * Math.max(0, 1 - geo.dist(p, s.countries[s.player].capital) / 60) : 0);
  const score = (b: (typeof bs)[number]) => b.lead.progress + (s.owner[b.lead.prov] === s.player || b.lead.by === s.player ? 0.5 : 0) + near(b.lead.prov) + ((b.lead.def ?? 0) + b.atk) / 1e6;
  const hot = bs.filter((b) => (b.atk ?? 0) > 0).sort((x, y) => score(y) - score(x))[0];
  if (hot) {
    const f = hot.lead, o = s.owner[f.prov], N = place(geo, s, f.prov), r = f.r ?? 1;
    const us = mine >= 0 && warSideOf(w, o) === mine, who = f.by === s.player ? (hot.allies.length ? 'Your side is' : 'You are') : `${upperFirst(inText(s, f.by))} is`;
    const troops = `${men(hot.atk)} attackers against ${men(f.def ?? 0)} defenders${(f.aid ?? 0) > 0.15 * (f.def ?? 1) ? `, ${men(f.aid!)} of them allied troops` : ''}`;
    out.push(`The hardest fighting is at ${N}: ${troops}. ${who} ${f.progress > 0.7 ? 'close to taking it' : r > 0.9 ? 'gaining ground' : r > 0.67 ? 'gaining ground slowly' : us ? 'being held' : 'getting nowhere'}.`);
  }
  // who is worn out
  const tired = all.filter((x) => s.countries[x].mil.exhaustion > 0.6).sort((x, y) => s.countries[y].mil.exhaustion - s.countries[x].mil.exhaustion)[0];
  if (tired !== undefined) out.push(tired === s.player ? 'Your country is worn out and will not carry this much longer.' : `${upperFirst(inText(s, tired))} is close to exhaustion.`);
  return out;
}

/** Who is holding whose land: each country under attack, its own soldiers there, and the allies standing with it. */
export function linesHeld(s: GameState, w: War): { host: CountryId; own: number; helpers: { f: CountryId; n: number }[] }[] {
  const hosts = new Set(battles(s, w).map((b) => s.owner[b.lead.prov]));
  for (const k in w.help ?? {}) hosts.add(Number(k.split(':')[1]));
  return [...hosts].filter((h) => warSideOf(w, h) >= 0 && s.countries[h].alive)
    .map((host) => ({ host, own: s.countries[host].mil.troops, helpers: helpersOf(w, host) }))
    .sort((a, b) => b.helpers.reduce((t, x) => t + x.n, 0) - a.helpers.reduce((t, x) => t + x.n, 0) || a.host - b.host);
}
export { foesOf, sideOf };

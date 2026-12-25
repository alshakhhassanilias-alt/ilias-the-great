/** Who has a painted face of their own (ui/art/paintings.ts): the player's leader, the people around them, and everybody who governs a country. */
import { store } from '../state/store';
import { activeGenerals } from '../sim/generals';
import { faceFor, type FaceSpec } from './art/Portrait';
import { castFrom, type Cast } from './art/paintings';
import { leaderFace } from './LookEditor';
import { faceOf } from './People';

castFrom(() => {
  const s = store.state;
  if (!s || store.preview) return null;
  const key = `${s.settings.seed}|${s.player}|${s.legacy?.leader ?? ''}|${s.legacy?.look?.paint ?? ''}`, book = (s.faces ??= {});
  if (last && key === last.key && s.tick === last.week && book === last.book) return last;
  const c = s.countries[s.player], P = c.politics, people: FaceSpec[] = [s.legacy ? leaderFace(s) : faceFor(c, c.leader?.name ?? 'You', 'leader')];
  for (const m of c.cabinet ?? []) people.push(faceFor(c, m.name, 'minister'));
  for (const f of P?.factions ?? []) people.push(faceFor(c, f.leader, f.id === 'military' ? 'general' : 'minister'));
  for (const g of activeGenerals(c)) people.push(faceFor(c, g.name, 'general'));
  const rival = s.legacy?.persona?.rival.name;
  if (rival) people.push(faceFor(c, rival, 'leader'));
  if (s.people?.who === s.player) for (const p of s.people.list) people.push(faceOf(p));
  // the great powers choose first: theirs are the faces you see most
  const leaders = s.countries.filter((x) => x.alive && x.leader && x.id !== s.player).sort((a, b) => b.eco.gdp - a.eco.gdp).map((x) => ({ f: faceFor(x, x.leader!.name, 'leader'), from: Math.max(0, x.leader!.since) }));
  return (last = { key, week: s.tick, book, people, leaders });
});
let last: Cast | null = null;

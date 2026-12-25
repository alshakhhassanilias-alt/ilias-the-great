/** Who stands in line for a painted face first (ui/art/paintings.ts): the player's leader, and then the people around them. */
import { store } from '../state/store';
import { activeGenerals } from '../sim/generals';
import { faceFor, type FaceSpec } from './art/Portrait';
import { castFrom } from './art/paintings';
import { leaderFace } from './LookEditor';
import { faceOf } from './People';

castFrom(() => {
  const s = store.state;
  if (!s || store.preview) return null;
  const key = `${s.settings.seed}|${s.player}|${s.legacy?.leader ?? ''}`;
  if (key === last.key) return last;
  const c = s.countries[s.player], P = c.politics, out: FaceSpec[] = [s.legacy ? leaderFace(s) : faceFor(c, c.leader?.name ?? c.name, 'leader')];
  for (const m of c.cabinet ?? []) out.push(faceFor(c, m.name, 'minister'));
  for (const f of P?.factions ?? []) out.push(faceFor(c, f.leader, f.id === 'military' ? 'general' : 'minister'));
  for (const g of activeGenerals(c)) out.push(faceFor(c, g.name, 'general'));
  const rival = s.legacy?.persona?.rival.name;
  if (rival) out.push(faceFor(c, rival, 'leader'));
  if (s.people?.who === s.player) for (const p of s.people.list) out.push(faceOf(p));
  return (last = { key, people: out });
});
let last: { key: string; people: FaceSpec[] } = { key: '', people: [] };

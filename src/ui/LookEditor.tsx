/**
 * Design a face: the leader you play, and the heirs who follow. Every control overrides one thing a name would have
 * given (skin, hair, beard, glasses, expression); "Surprise me" rolls a new face, "From the name" clears it all.
 */
import { Portrait, faceFor, ALL_HAIR, ALL_SKIN, FACIAL, HAIR_STYLES, type FaceSpec } from './art/Portrait';
import { PAINTINGS, groupsOf, paintingOf, taken, type Painting } from './art/paintings';
import { isDesk } from './desk';
import { isFemaleName } from '../sim/names';
import type { Country, GameState, Look } from '../sim/types';

/** The player's leader as they look now: their name's face, their age, and whatever they designed. */
export function leaderFace(s: GameState): FaceSpec {
  const c = s.countries[s.player], L = s.legacy;
  const name = L?.leader ?? 'Leader';
  const f = faceOf(c, name, L?.look, L?.persona?.age);
  if (L?.persona) f.since = Math.round((L.start.tick - L.persona.born) / 52);
  return f;
}
export function faceOf(c: Pick<Country, 'id' | 'region' | 'gov' | 'color' | 'name'>, name: string, look?: Look, age?: number): FaceSpec {
  const f = faceFor(c, name, 'leader');
  if (age !== undefined) f.age = age;
  if (look) { f.look = look; if (look.female !== undefined) f.female = look.female; }
  return f;
}

const HAIR_LABEL: Record<string, string> = { short: 'Short', side: 'Side part', swept: 'Swept', receding: 'Receding', bald: 'Bald', bob: 'Bob', long: 'Long', bun: 'Bun', shoulder: 'Shoulder' };
const FACIAL_LABEL: Record<string, string> = { none: 'Clean', stubble: 'Stubble', moustache: 'Moustache', beard: 'Beard' };

const AGE = 52; // when the player leaves it open
/** A look with its painting written down, so that it stays whatever else changes. */
export const withPaint = (c: Country, name: string, look: Look = {}, age?: number): Look => ({ ...look, paint: paintingOf(faceOf(c, name, look, age ?? AGE)).id });

/** On the desktop you choose a painting: the people of your country first, and then everybody else. */
function PaintEditor({ c, name, look, age, onChange, size }: { c: Country; name: string; look: Look; age?: number; onChange: (l: Look) => void; size: number }) {
  const me = faceOf(c, name, look, age ?? AGE), now = paintingOf(me), named = isFemaleName(name), female = look.female ?? named, own = groupsOf({ region: c.region, land: c.name });
  const all = PAINTINGS.filter((p) => !p.uniform && p.f === female && (p.id === now.id || !taken(p.id, me.seed))).sort((a, b) => Number(own.includes(b.group)) - Number(own.includes(a.group)) || a.age - b.age);
  const set = (p: Painting) => { const l: Look = { ...look, paint: p.id }; if (p.f === named) delete l.female; else l.female = p.f; onChange(l); };
  const sex = (f: boolean) => { const l: Look = { ...look, female: f }; delete l.paint; set(paintingOf(faceOf(c, name, l, age ?? AGE))); };
  return (
    <div className="look-ed paint-ed">
      <div className="look-face"><Portrait f={faceOf(c, name, { ...look, paint: now.id }, age ?? AGE)} size={Math.max(size, 128)} title={name} />
        <div className="look-btns">
          <div className="seg">{[false, true].map((f) => <button type="button" key={String(f)} className={female === f ? 'on' : ''} aria-pressed={female === f} onClick={() => sex(f)}>{f ? 'Woman' : 'Man'}</button>)}</div>
          <button type="button" className="linkbtn" onClick={() => { const near = all.filter((p) => own.includes(p.group) && p.id !== now.id); set(near[Math.floor(Math.random() * near.length)] ?? now); }}>Somebody else</button>
        </div>
      </div>
      <div className="face-grid" role="radiogroup" aria-label="Faces">{all.map((p) => <button type="button" key={p.id} role="radio" aria-checked={p.id === now.id} aria-label={`Face ${p.id}`} className={p.id === now.id ? 'on' : ''} onClick={() => set(p)}><img src={p.url} width={54} height={54} alt="" loading="lazy" decoding="async" draggable={false} /></button>)}</div>
    </div>
  );
}

export function LookEditor(props: { c: Country; name: string; look: Look; age?: number; onChange: (l: Look) => void; size?: number }) {
  return isDesk() ? <PaintEditor {...props} size={props.size ?? 120} /> : <DrawnEditor {...props} />;
}
function DrawnEditor({ c, name, look, age, onChange, size = 120 }: { c: Country; name: string; look: Look; age?: number; onChange: (l: Look) => void; size?: number }) {
  const female = look.female ?? isFemaleName(name);
  const set = (p: Partial<Look>) => onChange({ ...look, ...p });
  const roll = () => {
    const r = () => Math.random();
    const fem = r() < 0.5;
    const styles = HAIR_STYLES[fem ? 'female' : 'male'];
    onChange({ female: fem, skin: Math.floor(r() * ALL_SKIN.length), hairColor: Math.floor(r() * 8), hair: styles[Math.floor(r() * styles.length)], facial: fem ? 'none' : FACIAL[Math.floor(r() * FACIAL.length)], glasses: r() < 0.3, smile: r() < 0.5 });
  };
  const styles = HAIR_STYLES[female ? 'female' : 'male'];
  return (
    <div className="look-ed">
      <div className="look-face"><Portrait f={faceOf(c, name, look, age)} size={size} title={name} />
        <div className="look-btns"><button type="button" className="linkbtn" onClick={roll}>🎲 Surprise me</button><button type="button" className="linkbtn" onClick={() => onChange({})}>From the name</button></div>
      </div>
      <div className="look-ctl">
        <div className="look-row"><small>Presents as</small>
          <div className="seg">{[false, true].map((fm) => <button type="button" key={String(fm)} className={female === fm ? 'on' : ''} onClick={() => set({ female: fm, hair: undefined, facial: fm ? 'none' : look.facial })}>{fm ? 'Woman' : 'Man'}</button>)}</div>
        </div>
        <div className="look-row"><small>Skin</small>
          <div className="swatches">{ALL_SKIN.map((col, i) => <button type="button" key={col} aria-label={`skin tone ${i + 1}`} className={look.skin === i ? 'on' : ''} style={{ background: col }} onClick={() => set({ skin: i })} />)}</div>
        </div>
        <div className="look-row"><small>Hair</small>
          <div className="chips">{styles.map((st) => <button type="button" key={st} className={`pill ${look.hair === st ? 'gold' : ''}`} onClick={() => set({ hair: st })}>{HAIR_LABEL[st]}</button>)}</div>
        </div>
        <div className="look-row"><small>Colour</small>
          <div className="swatches">{ALL_HAIR.map((col, i) => <button type="button" key={col} aria-label={`hair colour ${i + 1}`} className={look.hairColor === i ? 'on' : ''} style={{ background: col }} onClick={() => set({ hairColor: i })} />)}</div>
        </div>
        {!female && <div className="look-row"><small>Face</small>
          <div className="chips">{FACIAL.map((fc) => <button type="button" key={fc} className={`pill ${look.facial === fc ? 'gold' : ''}`} onClick={() => set({ facial: fc })}>{FACIAL_LABEL[fc]}</button>)}</div>
        </div>}
        <div className="look-row"><small>Details</small>
          <div className="chips">
            <button type="button" className={`pill ${look.glasses ? 'gold' : ''}`} aria-pressed={!!look.glasses} onClick={() => set({ glasses: !look.glasses })}>Glasses</button>
            <button type="button" className={`pill ${look.smile ? 'gold' : ''}`} aria-pressed={!!look.smile} onClick={() => set({ smile: !look.smile })}>{look.smile ? 'Warm smile' : 'Stern look'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

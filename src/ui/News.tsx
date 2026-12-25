/** The News tab: the stories of the last years (sim/newsroom.ts), and the full record underneath for whoever wants it. */
import { useState } from 'react';
import { store } from '../state/store';
import { dateLabel } from '../sim/tick';
import { plainNews, type Story } from '../sim/newsroom';
import { Segmented } from './widgets';

type Filter = 'all' | 'you' | 'war' | 'world' | 'record';
const SHOW: Record<Exclude<Filter, 'record'>, (x: Story) => boolean> = {
  all: () => true, you: (x) => !!x.mine, war: (x) => /^(war|so):/.test(x.key) || x.kind === 'war' || x.kind === 'territory', world: (x) => !x.mine,
};

function StoryCard({ x, onMap }: { x: Story; onMap: (p: number) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <article className={`nw k-${x.kind}${x.mine ? ' mine' : ''}`}>
      <time>{dateLabel(x.tick)}</time>
      <div>
        <h4>{x.head}</h4>
        {x.more?.map((m) => <p key={m}>{m}</p>)}
        {x.why && <p className="nw-why">{x.why}</p>}
        {open && <ol>{x.past.map((p) => <li key={`${p.tick}${p.text}`}><time>{dateLabel(p.tick)}</time><span>{p.text}</span></li>)}</ol>}
        {(x.past.length > 0 || x.prov !== undefined) && (
          <div className="nw-act">
            {x.past.length > 0 && <button className="linkbtn" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Close' : 'How it came to this'}</button>}
            {x.prov !== undefined && <button className="linkbtn" onClick={() => onMap(x.prov!)}>Show on the map</button>}
          </div>
        )}
      </div>
    </article>
  );
}

export function NewsTab({ onClose }: { onClose: () => void }) {
  const s = store.state!;
  const [f, setF] = useState<Filter>('all');
  const onMap = (p: number) => { store.select(s.owner[p], p, true); onClose(); };
  const list = f === 'record' ? [] : (s.news ?? []).filter(SHOW[f]).slice(-60).reverse();
  return (
    <>
      <Segmented value={f} onChange={setF} label="News" options={[{ v: 'all', label: 'All' }, { v: 'you', label: 'About you' }, { v: 'war', label: 'Wars' }, { v: 'world', label: 'Abroad' }, { v: 'record', label: 'Full record' }]} />
      {f === 'record' ? (
        <div className="list" style={{ marginTop: 10 }}>
          {[...s.log].reverse().slice(0, 150).map((l) => (
            <div className={`row news k-${l.kind}`} key={l.seq} style={{ alignItems: 'flex-start' }}><span className="t" style={{ minWidth: 78 }}>{dateLabel(l.tick)}</span><span className="grow">{plainNews(s, l.text)}</span></div>
          ))}
        </div>
      ) : (
        <div className="nw-list">
          {list.map((x) => <StoryCard key={x.key + x.start} x={x} onMap={onMap} />)}
          {!list.length && <p className="muted">{f === 'all' ? 'Nothing worth a headline yet.' : 'Nothing here yet.'}</p>}
        </div>
      )}
    </>
  );
}

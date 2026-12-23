import { seededRandom } from "./engine.js";

/* ---------- persistence (chunked; archive per decade) ---------- */
let _saveChain = Promise.resolve(true);
function saveWorld(world){
  // serialize saves: rapid tournament loops must never interleave writes,
  // or a stale save can clobber a newer archive chunk
  _saveChain = _saveChain.then(()=>_doSave(world)).catch(()=>false);
  return _saveChain;
}
async function storageProbe(){
  if (typeof window === "undefined" || !window.storage) return false;
  try {
    await window.storage.set("ledger-probe", "ok");
    const r = await window.storage.get("ledger-probe");
    return !!(r && r.value === "ok");
  } catch(e){ return false; }
}
/* Old rows were thinned to {m, ko} on export, and the next match then did
   undefined++ on them. JSON stores the resulting NaN as null. The lost split
   can't be recovered, so it restarts at zero and stays flagged as partial. */
const H2H_FIELDS = ["m","ko","d","w1","w2","g1","g2"];
function repairH2H(row){
  if (Array.isArray(row)) {
    const out = {}; H2H_FIELDS.forEach((f,i)=>{ out[f]=row[i]; });
    if (row[7]) out.thin = true;
    return out;
  }
  if (H2H_FIELDS.every(f=>Number.isFinite(row[f]))) return row;
  const out = {...row, thin:true};
  H2H_FIELDS.forEach(f=>{ if(!Number.isFinite(out[f])) out[f]=0; });
  return out;
}

/* A tournament in progress has already changed the world (host, continental
   cups, caps, goals), so it has to travel with the save. Dropping it made the
   same year play twice. */
function packCore(world){
  const {archive, lastTournament, pending, ...core} = world;
  if (pending) { const {rng, ...rest} = pending; core.pending = {...rest, rngState:rng.state()}; }
  return core;
}

const decadeOf = year => Math.floor(year/10)*10;
const _savedThrough = new WeakMap(); // world -> last year fully written to storage

async function _doSave(world){
  if (typeof window === "undefined" || !window.storage) return false;
  try {
    const year = world.year;
    const core = JSON.stringify(packCore(world));
    const byDecade = {};
    world.archive.forEach(a=>{ const d=decadeOf(a.year); (byDecade[d]=byDecade[d]||[]).push(a); });
    const decades = Object.keys(byDecade).map(Number);
    const lastDecade = Math.max(...decades);
    const from = _savedThrough.get(world);
    // finished decades never change again: only write what moved since the last save
    const chunks = decades.filter(d => from===undefined || d>=decadeOf(from))
      .map(d => ["ledger-arch-"+d, JSON.stringify(byDecade[d].map(a=> d===lastDecade ? a : (({groupMatches, ...rest})=>rest)(a)))]);
    for (const [key, text] of chunks) await window.storage.set(key, text);
    await window.storage.set("ledger-core", core);
    if (from===undefined) {
      // first save of this universe: clear decades left behind by a longer one
      const list = await window.storage.list("ledger-arch-");
      for (const k of (list && list.keys) || []) if (!byDecade[k.slice("ledger-arch-".length)]) await window.storage.delete(k);
    }
    _savedThrough.set(world, year);
    return true;
  } catch(e){ console.error("save failed", e); return false; }
}

function hydrateWorld(world, archive){
  world.lastTournament = null;
  if (world.pending) { const {rngState, ...rest} = world.pending; world.pending = {...rest, rng:seededRandom(rngState)}; }
  else world.pending = null;
  world.archive = archive || [];
  world.frontPages = world.frontPages || [];
  world.curses = world.curses || {}; world.h2h = world.h2h || {};
  Object.keys(world.h2h).forEach(k=>{ world.h2h[k]=repairH2H(world.h2h[k]); });
  /* CRITICAL: restore the player-id counter past every existing id,
     otherwise regens collide with loaded players and corrupt goal attribution */
  let maxId = 0;
  Object.values(world.nations).forEach(n=>n.squad.forEach(p=>{ if(p.id>maxId) maxId=p.id; }));
  (world.legends||[]).forEach(l=>{ if(l.id&&l.id>maxId) maxId=l.id; });
  world.nextPlayerId = Math.max(world.nextPlayerId||1, maxId + 1);
  world.archive.sort((a,b)=>a.year-b.year);
  if(world.archive.length){
    const a = world.archive[world.archive.length-1];
    world.lastTournament = {year:a.year, groupTables:(a.groupMatches||[]).map((gm,i)=>({group:gm.group, standings:a.groupStandings[i].standings, matches:gm.matches})), rounds:a.rounds, champion:a.champion, runnerUp:a.runnerUp, third:a.third, boot:a.boot, host:a.host};
    if(!a.groupMatches) world.lastTournament.groupTables = a.groupStandings.map(g=>({group:g.group, standings:g.standings, matches:[]}));
  }
  return world;
}

function exportWorldFile(world){
  const core = packCore(world);
  /* Two things keep the file small:
     (1) H2H rows are written as bare number arrays. Every pair keeps its full record.
     (2) Archive keeps full knockout-match-and-scorer detail for every tournament ever
         played. Only the most recent window keeps that detail; older years compress to
         a result-and-awards summary — everything the world-level chronicle/GOAT/HOF/
         records systems need, since none of those read from archive detail at runtime. */
  core.h2h = {};
  Object.entries(world.h2h).forEach(([k,v])=>{
    core.h2h[k] = [...H2H_FIELDS.map(f=>v[f]), ...(v.thin?[1]:[])];
  });

  const FULL_DETAIL_WINDOW = 6;
  const cutoffIdx = Math.max(0, world.archive.length - FULL_DETAIL_WINDOW);
  const archive = world.archive.map((a,i)=>{
    if (i >= cutoffIdx) { const {groupMatches, ...rest} = a; return rest; }
    return { year:a.year, champion:a.champion, runnerUp:a.runnerUp, third:a.third, boot:a.boot,
             host:a.host, playerOfTournament:a.playerOfTournament, goldenGlove:a.goldenGlove,
             bestYoung:a.bestYoung, summarized:true };
  });
  return JSON.stringify({ledgerSave:1, core, archive});
}

function importWorldFile(text){
  const data = JSON.parse(text);
  if(!data || data.ledgerSave!==1 || !data.core || !data.core.nations) throw new Error("not a Ledger save file");
  return hydrateWorld(data.core, data.archive||[]);
}

/* null means "nothing saved yet". A save that exists but can't be read throws,
   so the app never mistakes it for a new game and saves over it. */
async function loadWorld(){
  if (typeof window === "undefined" || !window.storage) return null;
  const has = await window.storage.list("ledger-core");
  if(has && has.keys && !has.keys.includes("ledger-core")) return null;
  const coreRes = await window.storage.get("ledger-core");
  if(!coreRes) return null;
  const world = JSON.parse(coreRes.value);
  const byYear = {};
  const list = await window.storage.list("ledger-arch-");
  for(const k of ((list && list.keys) || []).sort()){
    const r = await window.storage.get(k);
    // a year past the core is a half-finished save or another universe's leftovers
    for(const a of JSON.parse(r.value)) if(a.year<=world.year) byYear[a.year]=a;
  }
  return hydrateWorld(world, Object.values(byYear));
}

async function storageProbeRetry(){
  for(const delay of [0, 600, 1500, 3000]){
    if(delay) await new Promise(r=>setTimeout(r,delay));
    if(await storageProbe()) return true;
  }
  return false;
}

async function resetSave(){
  if (typeof window === "undefined" || !window.storage) return;
  try {
    await window.storage.delete("ledger-core").catch(()=>{});
    const list = await window.storage.list("ledger-arch-");
    if(list && list.keys) for(const k of list.keys) await window.storage.delete(k).catch(()=>{});
  } catch(e){}
}

export { saveWorld, storageProbeRetry, storageProbe, loadWorld, resetSave, exportWorldFile, importWorldFile };

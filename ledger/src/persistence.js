import { makeRng } from "./rng.js";
import { FULL_YEARS, compactYear } from "./history.js";
import { migrateWorld } from "./migrate.js";

/* Storage allows about 5 MB per key, so a universe is spread over several:
     ledger-core            everything the future depends on
     ledger-arch-<decade>   recent tournaments, match by match
     ledger-past-<century>  packed old tournaments and the yearly rolls of honour
   The core is written last. Anything dated after it is a half-finished save. */
let _saveChain = Promise.resolve(true);
/* A world may only overwrite the saved one if it came from it, or if the player
   said so. Otherwise a slow start, where storage answers late and the app opens
   a fresh universe, would end with the fresh one saved over the real one. */
const _mayOverwrite = new WeakSet();
/* true: saved. false: storage failed. "occupied": another universe is saved. */
function saveWorld(world, {replace}={}){
  if (replace) _mayOverwrite.add(world);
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

/* The yearly lists only ever grow, so they are stored by century. */
const ANNALS = ["results","finalsHistory","goldenBoots","potyHistory","gloveHistory","bypHistory"];
const packH2H = h2h => Object.fromEntries(Object.entries(h2h).map(([k,v])=>[k, [...H2H_FIELDS.map(f=>v[f]), ...(v.thin?[1]:[])]]));

/* A tournament in progress has already changed the world (host, continental
   cups, caps, goals), so it has to travel with the save. Dropping it made the
   same year play twice. */
function packCore(world){
  const {archive, lastTournament, pending, ...core} = world;
  if (pending) { const {rng, ...rest} = pending; core.pending = {...rest, rngState:rng.state()}; }
  core.h2h = packH2H(world.h2h);
  return core;
}
function packSlimCore(world){ // what goes under ledger-core
  const core = packCore(world); for (const k of ANNALS) delete core[k];
  return {...core, layout:2};
}

const decadeOf = year => Math.floor(year/10)*10, centuryOf = year => Math.floor(year/100)*100;
const isFull = a => !a.packed && !a.summarized;
const _savedThrough = new WeakMap(); // world -> last year fully written to storage

async function _doSave(world){
  if (typeof window === "undefined" || !window.storage) return false;
  try {
    const S = window.storage;
    if (!_mayOverwrite.has(world)) {
      const there = await S.list("ledger-core");
      if (((there && there.keys) || []).includes("ledger-core")) return "occupied";
      _mayOverwrite.add(world);
    }
    const year = world.year, from = _savedThrough.get(world);
    const core = JSON.stringify(packSlimCore(world)), arch = {}, past = {}, chunks = [];
    const century = y => past[centuryOf(y)] ??= {archive:[], ...Object.fromEntries(ANNALS.map(k=>[k,[]]))};
    world.archive.forEach(a=> isFull(a) ? (arch[decadeOf(a.year)] ??= []).push(a) : century(a.year).archive.push(a));
    ANNALS.forEach(k=>(world[k]||[]).forEach(r=>century(r.year)[k].push(r)));
    const newest = Math.max(...Object.keys(arch).map(Number));
    // only write what moved since the last save
    for (const c of Object.keys(past)) if (from===undefined || +c>=centuryOf(from-FULL_YEARS)) chunks.push(["ledger-past-"+c, JSON.stringify(past[c])]);
    for (const d of Object.keys(arch)) if (from===undefined || +d>=decadeOf(from))
      chunks.push(["ledger-arch-"+d, JSON.stringify(arch[d].map(a=> +d===newest ? a : (({groupMatches, ...rest})=>rest)(a)))]);
    for (const [key, text] of chunks) await S.set(key, text);
    await S.set("ledger-core", core);
    // clear decades that have been packed, or left behind by another universe
    for (const [prefix, kept] of [["ledger-arch-",arch],["ledger-past-",past]]) {
      const list = await S.list(prefix);
      for (const k of (list && list.keys) || []) if (!kept[k.slice(prefix.length)]) await S.delete(k);
    }
    _savedThrough.set(world, year);
    return true;
  } catch(e){ console.error("save failed", e); return false; }
}

function hydrateWorld(world, archive){
  delete world.layout;
  world.lastTournament = null;
  world.archive = (archive || []).sort((a,b)=>a.year-b.year);
  world.h2h = world.h2h || {};
  Object.keys(world.h2h).forEach(k=>{ world.h2h[k]=repairH2H(world.h2h[k]); });
  /* CRITICAL: restore the player-id counter past every existing id,
     otherwise regens collide with loaded players and corrupt goal attribution */
  let maxId = 0;
  Object.values(world.nations).forEach(n=>n.squad.forEach(p=>{ if(p.id>maxId) maxId=p.id; }));
  (world.legends||[]).forEach(l=>{ if(l.id&&l.id>maxId) maxId=l.id; });
  world.nextPlayerId = Math.max(world.nextPlayerId||1, maxId + 1);
  if (world.pending) { const {rngState, ...rest} = world.pending; world.pending = {...rest, rng:makeRng(rngState)}; }
  else world.pending = null;
  migrateWorld(world);
  const a = world.archive.at(-1);
  if (a) world.lastTournament = {year:a.year, rounds:a.rounds||[], champion:a.champion, runnerUp:a.runnerUp, third:a.third, boot:a.boot, host:a.host,
    groupTables:(a.groupStandings||[]).map((g,i)=>({group:g.group, standings:g.standings, matches:a.groupMatches?a.groupMatches[i].matches:[]}))};
  return world;
}

/* One text file with everything in it. Recent tournaments keep every knockout
   match; older ones are packed the same way they are in storage. */
const EXPORT_FULL = 6;
function exportWorldFile(world){
  const cut = world.archive.length - EXPORT_FULL;
  return JSON.stringify({ledgerSave:1, core:packCore(world), archive:world.archive.map((a,i)=> i<cut ? compactYear(a) : (({groupMatches, ...rest})=>rest)(a))});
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
  const byYear = {}, keysOf = async p => { const l = await window.storage.list(p); return ((l && l.keys) || []).sort((x,y)=>parseInt(x.slice(p.length))-parseInt(y.slice(p.length))); };
  const read = async k => JSON.parse((await window.storage.get(k)).value);
  // a year past the core is a half-finished save or another universe's leftovers
  for (const k of await keysOf("ledger-arch-")) for (const a of await read(k)) if (a.year<=world.year) byYear[a.year] = a;
  if (world.layout===2) {
    ANNALS.forEach(k=>world[k]=[]);
    for (const key of await keysOf("ledger-past-")) {
      const c = await read(key);
      for (const a of c.archive) if (a.year<=world.year) byYear[a.year] = a;
      ANNALS.forEach(k=>{ for (const r of c[k]) if (r.year<=world.year) world[k].push(r); });
    }
  }
  const loaded = hydrateWorld(world, Object.values(byYear));
  _mayOverwrite.add(loaded);
  return loaded;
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
    for (const p of ["ledger-arch-","ledger-past-"]) { const list = await window.storage.list(p); for (const k of (list && list.keys) || []) await window.storage.delete(k).catch(()=>{}); }
  } catch(e){}
}

export { saveWorld, storageProbeRetry, storageProbe, loadWorld, resetSave, exportWorldFile, importWorldFile, packSlimCore };

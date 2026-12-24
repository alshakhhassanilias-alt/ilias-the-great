/* Headless balance check.
     node tools/balance.mjs                          4 universes x 1,000 years
     node tools/balance.mjs --years 5000 --seeds 4   the long one
     --strict  exit 1 if a balance target fails (integrity failures always do)
     --json f  write the raw numbers
   One universe per CPU core. */
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { availableParallelism } from "node:os";
import { writeFileSync } from "node:fs";
import { createWorld, beginTournament, playNextRound, bestXI, whyTrend } from "../src/engine.js";
import { packSlimCore } from "../src/persistence.js";

const mean = a => a.length ? a.reduce((x,y)=>x+y,0)/a.length : 0;
const sd = a => { const m=mean(a); return Math.sqrt(mean(a.map(x=>(x-m)**2))); };
const corr = (a,b) => { const ma=mean(a), mb=mean(b); return mean(a.map((x,i)=>(x-ma)*(b[i]-mb)))/((sd(a)*sd(b))||1); };
const KEY_LIMIT = 5e6; // artifact storage allows about 5 MB per key

function simulate(seed, years){
  const w = createWorld(seed), N = Object.values(w.nations), errors = new Set();
  const ratings = () => N.map(n=>n.rating);
  const start = ratings(), eras = [start], trail = [];
  const champRank = [], podium = {second:[], third:[]}, firstNames = {};
  let moves=0, caused=0, hostWins=0, streak=0, maxStreak=0, prev=null, unfair=0, places=0, coreLimitYear=null;
  const t0 = performance.now();
  for (let y=1; y<=years; y++) {
    const idMark = w.nextPlayerId;
    beginTournament(w);
    const P = w.pending;
    for (const rows of Object.values(P.qualTables)) {
      const through = rows.filter(r=>r.through);
      const onPoints = new Set([...rows].sort((a,b)=>b.mp-a.mp||b.gd-a.gd||b.gf-a.gf).slice(0,through.length).map(r=>r.flag));
      places += through.length; unfair += through.filter(r=>!onPoints.has(r.flag)).length;
    }
    const before = Object.fromEntries(N.map(n=>[n.flag,n.rating]));
    const order = [...N].sort((a,b)=>b.rating-a.rating).map(n=>n.flag);
    let r; do r = playNextRound(w); while (!r.done);
    const T = w.lastTournament;
    champRank.push(order.indexOf(T.champion)+1);
    podium.second.push(w.nations[T.runnerUp].rating-before[T.runnerUp]);
    podium.third.push(w.nations[T.third].rating-before[T.third]);
    if (T.host===T.champion) hostWins++;
    streak = T.champion===prev ? streak+1 : 1; prev = T.champion; maxStreak = Math.max(maxStreak, streak);
    for (const n of N) {
      const first = n.squad.filter(p=>p.id>=idMark).sort((a,b)=>a.id-b.id)[0];
      if (first) (firstNames[n.flag] ??= []).push(first.name.split(" ")[0]);
      if (!Number.isFinite(n.rating)) errors.add("rating is not a number");
      if (bestXI(n.squad).length!==11) errors.add("nation can't field eleven players");
    }
    if (N.length!==192) errors.add("nation count changed");
    
    if (y>=40 && y%10===0) { // the 15 biggest risers and fallers of the last 25 years: do they have a cause, or was it luck?
      const m = N.map(n=>({n, d:n.rating-n.history.find(h=>h.year>=w.year-25).r})).sort((a,b)=>b.d-a.d);
      for (const [list,dir] of [[m.slice(0,15),1],[m.slice(-15),-1]]) for (const {n} of list) { moves++; const why = whyTrend(n, w.year, dir); if (why && why.k!=="crop") caused++; }
    }
    if (y%50===0) {
      eras.push(ratings());
      const coreBytes = Buffer.byteLength(JSON.stringify(packSlimCore(w)));
      if (!coreLimitYear && coreBytes>KEY_LIMIT) coreLimitYear = w.year;
      trail.push({y, mean:mean(ratings()), sd:sd(ratings()), coreMB:coreBytes/1e6});
    }
  }
  if (new Set(w.results.map(r=>r.year)).size!==years) errors.add("a year is missing or played twice");
  const players = N.flatMap(n=>n.squad), titles = {};
  w.results.forEach(r=>titles[r.first]=(titles[r.first]||0)+1);
  const repeat = Object.values(firstNames).map(a=>{ const c={}; a.forEach(f=>c[f]=(c[f]||0)+1); return Math.max(...Object.values(c))/a.length; });
  return {
    seed, years, errors:[...errors], trail,
    drift: mean(ratings())-mean(start), sdStart: sd(start), sdEnd: sd(ratings()),
    halfCentury: mean(eras.slice(1).map((e,i)=>corr(eras[i],e))),
    outsiders: mean(champRank.slice(-500).map(r=>r>40?1:0)),
    capped: mean(players.map(p=>p.talent>=96?1:0)), floored: mean(players.map(p=>p.talent<=40?1:0)),
    second: mean(podium.second), third: mean(podium.third),
    nameRepeat: mean(repeat), unfair: unfair/places,
    caused: caused/moves, hostWins: hostWins/years, maxStreak, champions: Object.keys(titles).length, topShare: Math.max(...Object.values(titles))/years,
    coreLimitYear, coreMB: trail.at(-1)?.coreMB ?? 0, archiveMB: Buffer.byteLength(JSON.stringify(w.archive))/1e6, msPerYear: (performance.now()-t0)/years,
  };
}

const pct = x => (100*x).toFixed(1)+"%", num = d => x => x.toFixed(d);
/* What a healthy universe looks like. [what, how to read it, good?, target, format] */
const TARGETS = [
  ["average rating drift",                 r=>r.drift,       x=>Math.abs(x)<=40,      "within 40",  num(0)],
  ["gap between strong and weak (sd)",     r=>r.sdEnd,       x=>x>=70&&x<=140,        "70 to 140",  num(0)],
  ["power order kept over 50 years",       r=>r.halfCentury, x=>x>=0.6&&x<=0.95,      "0.60-0.95",  num(2)],
  ["champions ranked worse than 40th",     r=>r.outsiders,   x=>x<=0.05,              "under 5%",   pct],
  ["players at the talent ceiling",        r=>r.capped,      x=>x<=0.02,              "under 2%",   pct],
  ["players stuck on the talent floor",    r=>r.floored,     x=>x<=0.15,              "under 15%",  pct],
  ["runner-up's rating change",            r=>r.second,      x=>x>0,                  "above 0",    num(2)],
  ["third place's rating change",          r=>r.third,       x=>x>0,                  "above 0",    num(2)],
  ["first newcomer has the same name",     r=>r.nameRepeat,  x=>x<=0.25,              "under 25%",  pct],
  ["places given against the real table",  r=>r.unfair,      x=>x<=0.001,             "none",       pct],
  ["most successful nation's share",       r=>r.topShare,    x=>x<=0.15,              "under 15%",  pct],
  ["hosts winning at home",                r=>r.hostWins,    x=>x>=0.03&&x<=0.12,     "3% to 12%",  pct],
  ["big rises and falls led by a cause",  r=>r.caused,      x=>x>=0.3,               "over 30%",   pct],
  ["year the main save passes 5 MB",       r=>r.coreLimitYear, x=>x==null,            "never",      x=>x==null?"-":String(x)],
];

if (!isMainThread) {
  parentPort.on("message", seed => parentPort.postMessage(simulate(seed, workerData.years)));
} else {
  const arg = (k,d) => { const i=process.argv.indexOf("--"+k); return i<0 ? d : process.argv[i+1]; };
  const years = +arg("years",1000), count = +arg("seeds",4), base = +arg("seed",1900);
  if (!(years>=50 && count>=1 && base>=1)) { console.error("need --years 50 or more, --seeds 1 or more, --seed 1 or more"); process.exit(2); }
  const queue = Array.from({length:count}, (_,i)=>base+i*7919), results = [];
  await Promise.all(Array.from({length:Math.min(count, availableParallelism())}, () => new Promise((resolve,reject)=>{
    const worker = new Worker(new URL(import.meta.url), {workerData:{years}});
    const next = () => queue.length ? worker.postMessage(queue.shift()) : worker.terminate().then(resolve);
    worker.on("message", r=>{ results.push(r); next(); }).on("error", reject);
    next();
  })));
  results.sort((a,b)=>a.seed-b.seed);

  console.log(`\n${count} universes x ${years} years, ${mean(results.map(r=>r.msPerYear)).toFixed(1)} ms per year\n`);
  let failed = 0;
  for (const [label, get, ok, target, fmt] of TARGETS) {
    const good = results.every(r=>ok(get(r))); if (!good) failed++;
    console.log((good?"  ok   ":"  FAIL ")+label.padEnd(38)+results.map(r=>fmt(get(r)).padStart(8)).join("")+"   target "+target);
  }
  console.log("\n  year   avg rating   spread   main save");
  const T = results[0].trail;
  for (const t of T.filter((_,i)=>i===0||(i+1)%Math.max(1,Math.round(T.length/8))===0))
    console.log("  "+String(t.y).padEnd(7)+t.mean.toFixed(0).padStart(8)+t.sd.toFixed(0).padStart(11)+(t.coreMB.toFixed(1)+" MB").padStart(12));
  console.log("  (first universe; full archive "+results[0].archiveMB.toFixed(0)+" MB)");
  const broken = [...new Set(results.flatMap(r=>r.errors))];
  console.log(broken.length ? "\nBROKEN: "+broken.join("; ") : "\nIntegrity: 192 nations, eleven players each, no NaN, every year played once.");
  console.log(`Balance: ${TARGETS.length-failed} of ${TARGETS.length} targets met.`);
  const out = arg("json"); if (out) writeFileSync(out, JSON.stringify(results));
  process.exitCode = broken.length || (failed && process.argv.includes("--strict")) ? 1 : 0;
}

import { START_YEAR, SEED, CONFED_OF, CONFEDS, QUAL_SLOTS, KO_PHASES } from "./data.js";
import { makeRng, stream, gauss, shuffle, clamp, pick } from "./rng.js";
import { POSITIONS, makePlayer, playerCurrent, bestXI, makeCoach } from "./people.js";
import { pairKey, playMatch } from "./match.js";
import { foundFederation } from "./federation.js";
import { finalizeTournament } from "./history.js";

const TIER_BASE = {1:1560, 2:1450, 3:1370, 4:1300, 5:1220};
const ENGINE = 3;
const newSeed = () => Math.floor(Math.random()*2147483647);

/* Same seed, same universe. */
function createWorld(worldSeed = newSeed()){
  const rng = stream(worldSeed, "creation"), nations = {};
  const world = { engine:ENGINE, worldSeed, rngSeed:worldSeed, nextPlayerId:1, nextCoachId:1, year:START_YEAR-1, nations,
    results:[], lastTournament:null, pending:null, archive:[], goldenBoots:[], legends:[], chronicle:[], finalsHistory:[],
    potyHistory:[], gloveHistory:[], bypHistory:[], continental:{}, h2h:{}, rivalry:{}, hof:[], coaches:[], managerLegends:[],
    hostHistory:[], greatFinals:[], curses:{}, genReviews:[], rankHistory:[], officialRank:[], frontPages:[], era:{no1:null},
    records:{biggestUpset:null, highestScoring:null, biggestFinalMargin:null, bootRecord:null, longestDroughtEnded:null} };
  for (const s of SEED) {
    const rating = TIER_BASE[s.tier] + (rng()*40-20);
    const n = nations[s.flag] = { flag:s.flag, name:s.name, tier:s.tier, region:s.region, rating, titles:0, finals:0, podiums:0, lastTitle:null,
      contTitles:0, suspendedIds:[], finalLossStreak:0, koStreak:0, lastGoldenGen:0, yearsAtNo1:0, bigWin:null, badLoss:null, unbeatenRun:0,
      manager:null, squad:[], history:[], story:[] };
    foundFederation(n, rng, levelFor(rating));
    POSITIONS.forEach(pos=>n.squad.push(makePlayer(world, n, rng, START_YEAR, {pos, age:17+Math.floor(rng()*15)})));
    n.squad.forEach(p=>p.current=playerCurrent(p));
    n.manager = {...makeCoach(world, rng, {flag:n.flag, region:n.region}), since:START_YEAR};
  }
  return world;
}
const levelFor = rating => clamp(8+(rating-1200)*0.222, 4, 95);

/* ---------- qualifying: every team in a confederation plays the same number
   of matches, against two opponents from each third of the seeding. What the
   table says is what happens. ---------- */
function runQualification(world, year, rng, host){
  const qualified = [host], notes = [], tables = {}, stand = {};
  const pos = Object.fromEntries(world.officialRank.map(r=>[r.flag,r.pos]));
  const seedOf = f => pos[f] || 200-world.nations[f].rating/20;
  for (const cf of Object.keys(QUAL_SLOTS)) {
    const seeded = Object.values(world.nations).filter(n=>CONFED_OF[n.flag]===cf && n.flag!==host).map(n=>n.flag).sort((a,b)=>seedOf(a)-seedOf(b));
    const T = Math.ceil(seeded.length/3), pots = [0,1,2].map(i=>shuffle(seeded.slice(i*T,(i+1)*T), rng)), ring = [];
    for (let i=0;i<T;i++) for (const p of pots) if (p[i]) ring.push(p[i]);
    const row = Object.fromEntries(ring.map(f=>[f,{flag:f, mp:0, gd:0, gf:0, w:0, d:0, l:0, lot:rng()}]));
    const play = (h,a) => {
      const m = playMatch(world, world.nations[h], world.nations[a], year, rng, {k:8, home:h, light:true}), H = row[h], A = row[a];
      H.gf+=m.ga; A.gf+=m.gb; H.gd+=m.ga-m.gb; A.gd+=m.gb-m.ga;
      if (m.ga>m.gb) { H.mp+=3; H.w++; A.l++; } else if (m.gb>m.ga) { A.mp+=3; A.w++; H.l++; } else { H.mp++; A.mp++; H.d++; A.d++; }
    };
    const steps = ring.length>7 ? [1,2,3,4] : [1,2,3];          // eight matches each: four at home, four away
    for (const s of steps) ring.forEach((f,i)=>play(f, ring[(i+s)%ring.length]));
    const table = Object.values(row).sort((a,b)=>b.mp-a.mp || b.gd-a.gd || b.gf-a.gf || a.lot-b.lot), slots = QUAL_SLOTS[cf];
    tables[cf] = table.map(({lot,...r},i)=>({...r, through:i<slots}));
    table.forEach((r,i)=>{
      stand[r.flag] = 1-i/table.length;
      if (i<slots) { qualified.push(r.flag); return; }
      const rank = pos[r.flag]; if (!rank || rank>20) return;
      notes.push({flag:r.flag, rank});
      world.chronicle.push({year, icon:"🚫", text: rank<=10 ? "DISASTER: "+world.nations[r.flag].name+" (ranked #"+rank+") FAIL TO QUALIFY" : world.nations[r.flag].name+" (ranked #"+rank+") miss the finals", weight: rank<=10?3:1});
    });
  }
  return {qualified, notes, tables, stand};
}

/* ---------- continental cups: seeds 1 and 2 can only meet in the final ---------- */
function runContinentalCups(world, year, rng){
  const events = [];
  for (const cf of Object.keys(CONFEDS)) {
    const field = Object.values(world.nations).filter(n=>CONFED_OF[n.flag]===cf).sort((a,b)=>b.rating-a.rating);
    let size = 2; while (size*2<=field.length) size *= 2;
    size = Math.min(size, 16);
    let slots = [1]; while (slots.length<size) { const L = slots.length*2+1; slots = slots.flatMap(s=>[s, L-s]); }
    let alive = slots.map(s=>field[s-1]), loser = null;
    while (alive.length>1) {
      const next = [];
      for (let i=0;i<alive.length;i+=2) {
        const [A,B] = [alive[i],alive[i+1]], m = playMatch(world, A, B, year, rng, {k:13, knockout:true});
        const aWon = m.ga>m.gb||m.pens==="A"; next.push(aWon?A:B); loser = aWon?B:A;
      }
      alive = next;
    }
    const W = alive[0];
    (world.continental[cf] ??= []).push({year, winner:W.flag, runnerUp:loser.flag});
    if (W.contTitles===0) world.chronicle.push({year, icon:"🌍", text:W.name+" win the "+CONFEDS[cf].cup+" for the first time", weight:2});
    else world.chronicle.push({year, icon:"🌍", text:W.name+" win the "+CONFEDS[cf].cup, weight:1});
    W.contTitles++; W.passion = Math.min(100, W.passion+3); W.bank += 6; if (W.manager) { W.manager.contTitles++; W.manager.rep = Math.min(100, W.manager.rep+4); }
    bestXI(W.squad).forEach(p=>p.contTitles++);
    events.push({type:"continental", confed:cf, cup:CONFEDS[cf].cup, winner:W.flag, runnerUp:loser.flag});
  }
  return events;
}

/* ---------- the draw: four pots by official ranking, no more than two from
   Europe and one from anywhere else in a group ---------- */
function drawGroups(world, flags, host, rng){
  const pos = Object.fromEntries(world.officialRank.map(r=>[r.flag,r.pos]));
  const seeded = flags.filter(f=>f!==host).sort((a,b)=>(pos[a]||999)-(pos[b]||999) || world.nations[b].rating-world.nations[a].rating);
  seeded.unshift(host);
  const fits = (g,f) => g.filter(x=>CONFED_OF[x]===CONFED_OF[f]).length < (CONFED_OF[f]==="UEFA"?2:1);
  for (let attempt=0; attempt<60; attempt++) {
    const groups = Array.from({length:16},()=>[]); let ok = true;
    for (let p=0; p<4 && ok; p++) {
      const open = groups.map((_,i)=>i);
      for (const f of p===0 ? [host, ...shuffle(seeded.slice(1,16),rng)] : shuffle(seeded.slice(p*16,(p+1)*16),rng)) {
        const can = open.filter(i=>fits(groups[i],f) || attempt>=50); if (!can.length) { ok = false; break; }
        const g = p===0 ? can[0] : pick(can,rng); groups[g].push(f); open.splice(open.indexOf(g),1);
      }
    }
    if (ok) return groups;
  }
}

function trackGoals(tGoals, scorers, flag){
  for (const s of scorers) if (!s.og) (tGoals[s.id] ??= {name:s.name, flag, goals:0}).goals++;
}
const FIXTURES = [[[0,1],[2,3]],[[0,2],[3,1]],[[3,0],[1,2]]];

function chooseHost(world, year, rng){
  const recent = new Set(world.hostHistory.slice(-30).map(h=>h.host));
  const bids = Object.values(world.nations).filter(n=>!recent.has(n.flag)).map(n=>({n, w:Math.pow(n.economy/100,2)*n.passion*(n.bank>0?1.5:0.6)}));
  let r = rng()*bids.reduce((s,b)=>s+b.w,0);
  for (const b of bids) { r -= b.w; if (r<=0) return b.n; }
  return bids[0].n;
}

function beginTournament(world){
  if (world.pending) return null;
  const year = world.year+1, rng = stream(world.rngSeed, "tournament", year), all = Object.values(world.nations);
  all.forEach(n=>{ n.suspendedIds = []; n.squad.forEach(p=>{ p.current = playerCurrent(p); p.injured = null; }); });
  const H = chooseHost(world, year, rng), host = H.flag;
  world.hostHistory.push({year, host}); H.passion = Math.min(100, H.passion+6);
  const events = year%4===0 ? runContinentalCups(world, year, rng) : [];
  events.push({type:"host", flag:host});
  const Q = runQualification(world, year, rng, host);
  events.push({type:"qualDone", count:Q.qualified.length, misses:Q.notes});
  Q.qualified.forEach(f=>{                                       // every so often a star doesn't make the plane
    const n = world.nations[f]; if (rng()>0.05) return;
    const star = bestXI(n.squad).sort((a,b)=>b.current-a.current)[0]; if (!star) return;
    star.injured = year; if (n.rating>1450 || star.gem) events.push({type:"injury", flag:f, name:star.name});
  });
  Q.qualified.forEach(f=>{ world.nations[f].suspendedIds = []; world.nations[f].tired = 0; });

  const tGoals = {}, perf = {}, startRating = Object.fromEntries(all.map(n=>[n.flag, Math.round(n.rating)]));
  const groups = drawGroups(world, Q.qualified, host, rng).map((flags,i)=>({group:String.fromCharCode(65+i), flags, matches:[],
    table:Object.fromEntries(flags.map(f=>[f,{flag:f,P:0,W:0,D:0,L:0,GF:0,GA:0,Pts:0,lot:rng()}]))}));
  FIXTURES.forEach((day,r)=>{
    events.push({type:"matchday", n:r+1});
    groups.forEach(g=>day.forEach(([i,j])=>{
      const fa = g.flags[i], fb = g.flags[j], A = world.nations[fa], B = world.nations[fb], ra = A.rating, rb = B.rating;
      const m = playMatch(world, A, B, year, rng, {k:14, home:fa===host||fb===host?host:null, perf});
      trackGoals(tGoals, m.scorersA, fa); trackGoals(tGoals, m.scorersB, fb);
      g.matches.push({a:fa, b:fb, ...m});
      const a = g.table[fa], b = g.table[fb]; a.P++; b.P++; a.GF+=m.ga; a.GA+=m.gb; b.GF+=m.gb; b.GA+=m.ga;
      if (m.ga>m.gb) { a.W++; b.L++; a.Pts+=3; } else if (m.gb>m.ga) { b.W++; a.L++; b.Pts+=3; } else { a.D++; b.D++; a.Pts++; b.Pts++; }
      events.push({type:"group", group:g.group, a:fa, b:fb, ga:m.ga, gb:m.gb, upset:(rb-ra>120&&m.ga>m.gb)||(ra-rb>120&&m.gb>m.ga)});
    }));
  });
  events.push({type:"groupsDone"});
  const groupTables = groups.map(g=>({group:g.group, matches:g.matches,
    standings:Object.values(g.table).sort((a,b)=>b.Pts-a.Pts || (b.GF-b.GA)-(a.GF-a.GA) || b.GF-a.GF || a.lot-b.lot).map(({lot,...s})=>s)}));
  const top = groupTables.map(g=>g.standings.slice(0,2).map(s=>s.flag)), left = [], right = [];
  for (let g=0; g<16; g+=2) { left.push([top[g][0],top[g+1][1]]); right.push([top[g+1][0],top[g][1]]); }
  world.pending = { year, rng, tGoals, perf, startRating, groupTables, host, qualified:Q.qualified, qualMisses:Q.notes, qualTables:Q.tables, qualStand:Q.stand,
    rounds:[], phase:0, pairs:[...left,...right], semiLosers:null, finalPair:null }; // two from one group can't meet again before the final
  return { year, events };
}

function playNextRound(world, choice){
  const P = world.pending; if (!P) return null;
  const {year, rng} = P, round = KO_PHASES[P.phase], shown = round==="Final"?"FINAL":round;
  const events = [{type:"roundStart", name:shown}];
  const pairs = round==="3rd Place" ? [P.semiLosers] : round==="Final" ? [P.finalPair] : P.pairs;
  const played = pairs.map(([fa,fb])=>{
    const A = world.nations[fa], B = world.nations[fb], ra = A.rating, rb = B.rating;
    const m = playMatch(world, A, B, year, rng, {k:round==="3rd Place"?12:19, knockout:true, final:round==="Final", perf:P.perf,
      home:P.host===fa||P.host===fb?P.host:null, override: choice&&(choice.flag===fa||choice.flag===fb)?choice:null});
    trackGoals(P.tGoals, m.scorersA, fa); trackGoals(P.tGoals, m.scorersB, fb);
    const aWon = m.ga>m.gb||m.pens==="A", winner = aWon?fa:fb, loser = aWon?fb:fa, gap = Math.round(aWon?rb-ra:ra-rb);
    const {hattrick, injuries, ...rest} = m, rec = {a:fa, b:fb, ...rest, winner, loser, gap};
    events.push({type:"ko", round:shown, ...rec, upset:gap>100});
    const d = m.pensDetail && m.pensDetail.decisive;
    if (m.pensDetail) events.push({type:"note", text:"🥅 Shootout "+m.pensDetail.sA+"–"+m.pensDetail.sB+(d?" — 💔 "+d.name+" misses the decisive kick":"")});
    if (d && ["SF","3rd Place","Final"].includes(round)) {
      const p = world.nations[d.flag].squad.find(x=>x.id===d.id); if (p) p.lastDecisiveMiss = year;
      if (round==="Final") world.chronicle.push({year, icon:"💔", text:d.name+"'s decisive miss costs "+world.nations[d.flag].name+" the title", weight:3});
    }
    if (hattrick) events.push({type:"note", text:"⚽⚽⚽ Hat-trick: "+hattrick});
    for (const r of [m.redA,m.redB]) if (r) events.push({type:"note", text:"🟥 "+r.name+" sent off after "+r.min+" minutes, banned for the next match"});
    for (const i of injuries) events.push({type:"note", text:"🚑 "+i.name+" ("+world.nations[i.flag].name+") is out of the tournament"+(i.bad?", and it looks serious":"")});
    // knockout meetings leave a mark
    const key = pairKey(fa,fb), before = world.rivalry[key]||0;
    const now = world.rivalry[key] = Math.min(1, before+(round==="Final"?0.28:round==="SF"?0.20:0.13)+(m.pens?0.10:0)+(m.redA||m.redB?0.05:0));
    if (before<0.6 && now>=0.6) world.chronicle.push({year, icon:"🔥", text:A.name+" against "+B.name+" is now a full-blown rivalry: "+world.h2h[key].ko+" knockout meetings", weight:2});
    return rec;
  });
  P.rounds.push({name:round, matches:played});
  if (round==="SF") { P.semiLosers = played.map(p=>p.loser); P.finalPair = played.map(p=>p.winner); }
  else if (P.phase<3) { P.pairs = []; for (let i=0;i<played.length;i+=2) P.pairs.push([played[i].winner, played[i+1].winner]); }
  P.phase++;
  const done = round==="Final";
  if (done) { finalizeTournament(world, played[0]); events.push({type:"champion", flag:played[0].winner}); }
  return { roundName:round, events, done, nextRound: done?null:KO_PHASES[P.phase] };
}

function runFullTournament(world){
  if (!world.pending) beginTournament(world);
  let r; do r = playNextRound(world); while (r && !r.done);
  return world.lastTournament;
}

export { ENGINE, TIER_BASE, levelFor, createWorld, beginTournament, playNextRound, runFullTournament };

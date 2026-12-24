import { SEED } from "./data.js";
import { stream, gauss, clamp } from "./rng.js";
import { playerCurrent, youthLevel, makeCoach } from "./people.js";
import { foundFederation } from "./federation.js";
import { compactYear, FULL_YEARS } from "./history.js";
import { ENGINE, TIER_BASE, levelFor } from "./tournament.js";

/* Brings a universe from the old engine into this one. Titles, records, names,
   careers and the chronicle stay as they are. Two things have to be rescaled,
   because the old maths pushed every rating up and every talent into the
   ceiling: ratings go back to a world average of 1325, and squads are spread
   out again, best nation first, in the order the old engine left them. */
function migrateWorld(world){
  if (world.engine===ENGINE) return world;
  const all = Object.values(world.nations), rng = stream(world.rngSeed ?? world.worldSeed ?? 1, "migration", world.year);
  const tier = Object.fromEntries(SEED.map(s=>[s.flag,s.tier]));
  Object.assign(world, { worldSeed:world.worldSeed ?? 1, rngSeed:world.rngSeed ?? world.worldSeed ?? 1, nextCoachId:1, coaches:[], rivalry:{}, era:{no1:world.officialRank?.[0]?.flag ?? null} });
  for (const k of ["frontPages","genReviews","rankHistory","officialRank","gloveHistory","bypHistory","potyHistory","goldenBoots","finalsHistory","hof","managerLegends","hostHistory","greatFinals","legends","chronicle","results"]) world[k] ??= [];
  for (const k of ["curses","continental","records"]) world[k] ??= {};
  for (const [key,h] of Object.entries(world.h2h)) if (h.ko>=2) world.rivalry[key] = Math.min(0.6, h.ko*0.03);

  const byRating = [...all].sort((a,b)=>a.rating-b.rating), mean = all.reduce((s,n)=>s+n.rating,0)/all.length;
  const spread = Math.sqrt(all.reduce((s,n)=>s+(n.rating-mean)**2,0)/all.length) || 1;
  byRating.forEach(n=>{
    const z = clamp((n.rating-mean)/spread, -2.4, 2.4), old = n.manager;
    n.rating = 1325 + z*135;
    foundFederation(n, rng, levelFor(TIER_BASE[tier[n.flag] ?? n.tier ?? 3]));
    n.pipeline = clamp(52+z*17, 8, 92); n.academy = (n.pipeline*2+n.academy)/3;
    n.heritage = clamp(n.heritage*0.5 + (n.titles||0)*4 + (n.finals||0)*2, 0, 80);
    n.manager = {...makeCoach(world, rng, {name:old&&old.name, flag:n.flag, region:n.region}), since:old?old.since:world.year, titles:old?old.titles||0:0, contTitles:old?old.contTitles||0:0, noQF:old?old.noQF||0:0};
    for (const [k,v] of Object.entries({story:[], history:[], suspendedIds:[], finalLossStreak:0, koStreak:0, lastGoldenGen:0, yearsAtNo1:0, unbeatenRun:0, contTitles:0})) n[k] ??= v;
    n.story.push({year:world.year, text:"Records before this year come from the old engine"});
    // squads keep their pecking order, around the level the new academy scale gives them
    const m = n.squad.reduce((s,p)=>s+p.talent,0)/n.squad.length, sd = Math.sqrt(n.squad.reduce((s,p)=>s+(p.talent-m)**2,0)/n.squad.length);
    const squeeze = sd>8 ? 8/sd : 1, noise = sd<5 ? Math.sqrt(49-sd*sd) : 0, level = youthLevel(n);
    n.squad.forEach(p=>{ p.talent = Math.round(clamp(level+(p.talent-m)*squeeze+gauss(rng)*noise, 25, 97)); p.seasons ??= 0; p.caps ??= 0; p.current = playerCurrent(p); });
  });
  if (world.pending) { // saved halfway through a tournament: finish it with the new engine
    const P = world.pending; P.perf ??= {}; P.qualStand ??= {}; P.qualMisses ??= []; P.startRating = Object.fromEntries(all.map(n=>[n.flag, Math.round(n.rating)]));
  }
  world.archive = world.archive.map((a,i)=> i<world.archive.length-FULL_YEARS ? compactYear(a) : a);
  world.engine = ENGINE; world.migrated = world.year;
  return world;
}

export { migrateWorld };

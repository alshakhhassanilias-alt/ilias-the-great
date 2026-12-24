import { stream, gauss, clamp, pick } from "./rng.js";
import { makeCoach, wageOf, coachBoost, legacyScore, youthLevel } from "./people.js";
import { squadStrength } from "./match.js";

/* The loop behind every rise and fall. All on a 0-100 scale:

     economy + fans -> money -> academy -> pipeline (about 12 years later)
       -> players -> results -> fans, heritage and prize money -> money

   What stops one country running away with it: academies cost more the better
   they get, good coaches price themselves up and get worked out, fans expect
   more after every success, and economies drift for reasons football can't fix. */

const STAGE = {MISSED:0, GROUPS:1, R32:2, R16:3, QF:4, SF:5, FINAL:6, CHAMPION:7};
const PRIZE = [0,2,4,6,9,12,15,20];
const upkeep = a => 0.12*a + 0.0080*a*a;
const income = n => 0.58*n.economy + 0.20*n.passion;

function foundFederation(n, rng, level){ // level: 0-100, how developed football already is there
  n.roots = level; n.econBase = clamp(level+gauss(rng)*8, 3, 100); n.economy = n.econBase;
  n.heritage = level*0.5; n.passion = clamp(35+level*0.4+gauss(rng)*6, 10, 100);
  n.academy = level; n.pipeline = level; n.cohort = gauss(rng)*4; n.bank = 10;
  n.form = 0; n.tired = 0;
}

/* What a team of that rank should manage. */
const expectedStage = rank => rank<=2 ? 3.7 : rank<=4 ? 3.3 : rank<=8 ? 2.9 : rank<=16 ? 2.4 : rank<=32 ? 1.7 : rank<=64 ? 1 : rank<=100 ? 0.45 : 0.1;

function runFederations(world, year, stageOf, rankOf, C){
  const all = Object.values(world.nations), rng = stream(world.rngSeed, "federation", year);
  const order = [...all].sort((a,b)=>rankOf[a.flag]-rankOf[b.flag]);
  for (const n of order) {
    const stage = stageOf[n.flag] ?? 0, rank = rankOf[n.flag], over = stage-expectedStage(rank);
    n.lastStage = stage;
    n.form = clamp(n.form*0.55 + over*0.12, -1, 1);

    n.heritage += ([4,24,38,52,66,80,90,100][stage] - n.heritage)*0.012;
    n.passion = clamp(n.passion + over*1.8 + (stage===7?6:0) + (30+0.5*n.heritage-n.passion)*0.06 + gauss(rng), 5, 100);

    // the economy belongs to the country, not to football
    n.econBase = clamp(n.econBase + (n.roots-n.econBase)*0.006 + gauss(rng)*2.0, 2, 100);
    n.economy = clamp(n.economy + (n.econBase-n.economy)*0.12 + gauss(rng)*1.6, 1, 100);
    const luck = rng();
    if (luck<0.0022) { n.economy = Math.max(1, n.economy*0.6); n.bank -= 15; note(n, year, "The economy crashes and the federation's income goes with it"); if (rank<=40) C("📉", n.name+"'s economy crashes. The academies will feel it in ten years", 2); }
    else if (luck<0.0040) { n.econBase = Math.min(100, n.econBase+14); note(n, year, "Boom years: money pours into the federation"); if (rank<=90) C("💰", n.name+" strike it rich. Watch them in a generation", 2); }
    else if (luck<0.0052 && n.bank>25) { n.bank = -20; n.passion *= 0.75; note(n, year, "Officials caught with the federation's money"); C("🕳", n.name+"'s federation is caught stealing. Funds frozen, fans furious", 2); }

    n.bank = clamp(n.bank + income(n) + PRIZE[stage] - upkeep(n.academy) - wageOf(n.manager), -60, 90);
    const was = n.academy;
    n.academy = n.academy*0.992 + gauss(rng)*2.2;             // standing still is falling behind
    if (n.bank>0) { const spend = n.bank*0.10; n.academy += spend*0.5*(1-n.academy/115); n.bank -= spend; }
    else { n.academy -= Math.min(2.5, -n.bank*0.06); n.bank *= 0.9; }
    n.academy = clamp(n.academy, 1, 100);
    for (const mark of [60,80]) if (was<mark && n.academy>=mark && year-(n.lastBuild||0)>40) {
      n.lastBuild = year; note(n, year, mark===80?"Opens one of the finest academies in the world":"Opens a national academy");
      if (mark===80) C("🏗", n.name+" open a world-class academy. Its first class graduates around "+(year+12), 1);
    }
    if (was>=55 && n.academy<55 && year-(n.lastCut||0)>40) { n.lastCut = year; note(n, year, "Academies close as the money runs out"); if (rank<=20) C("🏚", n.name+" are closing academies to pay the bills", 2); }
    n.pipeline += (n.academy-n.pipeline)/12;
    n.cohort = n.cohort*0.78 + gauss(rng)*1.3;                 // good year groups come in runs

    const c = n.manager;
    if (c) {
      c.age++;
      c.edge = Math.max(0.35, c.edge*(stage>=5?0.93:0.975));   // success gets studied
      c.rep = clamp(c.rep + over*2.2 + (stage===7?10:0) + (c.skill-c.rep)*0.05, 5, 100);
      c.trust = clamp(c.trust + over*(over<0?9+n.passion*0.05:8) + 2, 0, 100);
      if (stage===7) c.titles++;
      c.noQF = stage>=4 ? 0 : c.noQF+1;
    }
  }
  coachMarket(world, year, rankOf, C, rng);
}

function leave(world, n, year, how){
  const c = n.manager;
  if (c.titles>0 || c.contTitles>0) {
    world.managerLegends.push({name:c.name, flag:n.flag, titles:c.titles, contTitles:c.contTitles, since:c.since, sacked:year});
    if (world.managerLegends.length>150) world.managerLegends.sort((a,b)=>(b.titles*2+b.contTitles)-(a.titles*2+a.contTitles)).length = 150;
  }
  n.manager = null; n.lastCoach = {name:c.name, year, how};
  if (how!=="retired") { c.titles = c.contTitles = 0; c.edge = Math.min(1, c.edge+0.3); c.trust = 55; world.coaches.push(c); }
}

function coachMarket(world, year, rankOf, C, rng){
  const all = Object.values(world.nations).sort((a,b)=>rankOf[a.flag]-rankOf[b.flag]);
  for (const n of all) {
    const c = n.manager; if (!c) continue;
    if (c.age>=68 && rng()<0.35) leave(world, n, year, "retired");
    else if (c.trust<20) {
      if (rankOf[n.flag]<=12) C("🪑", n.name+" sack "+c.name+(c.noQF>=3?" after "+c.noQF+" years without a quarter-final":""), 1);
      note(n, year, c.name+" is sacked"); leave(world, n, year, "sacked");
    }
  }
  world.coaches.forEach(c=>{ c.age++; c.rep = Math.max(5, c.rep-1.5); });
  while (world.coaches.length<40) { const from = pick(all, rng); world.coaches.push(makeCoach(world, rng, {flag:from.flag, region:from.region})); }

  for (const n of all) if (!n.manager) {                       // the richest and best known choose first
    const budget = Math.max(1.2, income(n)*0.28);
    const best = world.coaches.filter(c=>c.age<68 && wageOf(c)<=budget)
      .map(c=>({c, v:c.rep + (c.skill-55)*0.5 + (c.flag===n.flag?14:0) + rng()*14})).sort((a,b)=>b.v-a.v)[0];
    const c = best ? best.c : makeCoach(world, rng, {flag:n.flag, region:n.region});
    world.coaches = world.coaches.filter(x=>x!==c);
    Object.assign(c, {since:year, trust:55, noQF:0, titles:0, contTitles:0}); n.manager = c;
    if (c.legend && rankOf[n.flag]<=48) C("🧠", (c.flag===n.flag?"The legend comes home: ":"")+c.name+" takes charge of "+n.name, c.flag===n.flag?2:1);
  }
  world.coaches = world.coaches.filter(c=>c.age<70).sort((a,b)=>b.rep-a.rep).slice(0,60);
}

/* A great player sometimes turns out to be a great coach. Fame gets them the
   job; whether they are any good is a separate roll. */
function maybeCoach(world, p, rng){
  if (p.caps<40 || rng()>0.10) return;
  const legacy = legacyScore(p), n = world.nations[p.flag];
  const c = makeCoach(world, rng, {name:p.name, flag:p.flag, region:n.region, age:p.age+2+Math.floor(rng()*5), skill:58+gauss(rng)*14, legend: legacy>=100});
  c.rep = clamp(35+legacy*0.12, 35, 75); world.coaches.push(c);
}

function note(n, year, text){ n.story.push({year, text}); if (n.story.length>14) n.story.shift(); }

/* ---------- reading the causes back ---------- */
const FACTORS = [["economy","Economy"], ["academy","Academies"], ["pipeline","Youth coming through"], ["passion","Fans"], ["heritage","Football heritage"]];
/* n.history rows, every five years. s: strength of the side, c: what the coach adds. */
const snapshot = (n, year) => ({year, r:Math.round(n.rating), e:Math.round(n.economy), a:Math.round(n.academy), p:Math.round(n.pipeline), f:Math.round(n.passion), h:Math.round(n.heritage),
  s:Math.round(squadStrength(n.squad)*10)/10, c:Math.round(coachBoost(n.manager)*10)/10});
const HIST = {economy:"e", academy:"a", pipeline:"p", passion:"f", heritage:"h"};

/* What moved this team over the last `span` years, measured in the points of
   strength each cause is worth. Fans and titles follow results, so they are
   never named as the reason for them. */
function whyTrend(n, year, dir, span=25){
  const then = n.history.find(h=>h.year>=year-span && h.s!=null); if (!then || year-then.year<5) return null;
  // today's players left the academies about seven years ago
  const taught = (y, now) => { const h = n.history.filter(h=>h.s!=null && h.year<=y-5).pop(); return youthLevel({pipeline:h?h.p:now, passion:0}); };
  const coach = coachBoost(n.manager)-then.c, squad = squadStrength(n.squad)-then.s;
  const school = taught(year, n.pipeline)-taught(then.year, then.p), crop = squad-school, up = dir>0;
  const money = (n.economy-then.e)*dir>=8;
  const [best,next] = [
    {k:"academy", d:school, text: up ? "better academies"+(money?", paid for by a growing economy":"") : "weaker academies"+(money?" in a shrinking economy":"")},
    {k:"crop", d:crop, text: up ? "an exceptional generation of players" : "a poor generation of players"},
    {k:"coach", d:coach, text: up ? "the work of "+(n.manager?n.manager.name:"the staff") : "a coach who gets less out of them than the last one did"},
  ].map(m=>({...m, d:m.d*dir})).sort((x,y)=>y.d-x.d);
  if (best.d<2 || (squad+coach)*dir<=0) return null;
  return {k:best.k, since:then.year, text:best.text+(next.d>=2 && next.d>=best.d*0.5 ? " and "+next.text : "")};
}

/* Everything the nation page needs to say why a team is good or bad. */
function explain(world, n){
  const then = n.history.filter(h=>h.e!=null && h.year<=world.year-10).pop();
  const c = n.manager;
  return {
    factors: FACTORS.map(([k,label])=>({k, label, value:Math.round(n[k]), change: then ? Math.round(n[k]-then[HIST[k]]) : null})),
    money: {income:Math.round(income(n)+PRIZE[n.lastStage||0]), academy:Math.round(upkeep(n.academy)), coach:Math.round(wageOf(c)), bank:Math.round(n.bank)},
    coach: c ? {rating:c.skill, style:c.style>0.3?"attacking":c.style<-0.3?"defensive":"balanced", edge:c.edge, trust:Math.round(c.trust)} : null,
    outlook: youthLevel({pipeline:n.academy, passion:n.passion}) - youthLevel(n),
    rising: whyTrend(n, world.year, 1), falling: whyTrend(n, world.year, -1), story: n.story,
  };
}

export { STAGE, foundFederation, runFederations, maybeCoach, note, snapshot, whyTrend, explain, expectedStage };

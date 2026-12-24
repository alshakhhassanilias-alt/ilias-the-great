import { POOLS } from "./data.js";
import { gauss, clamp, pick } from "./rng.js";

/* Players and coaches. A player's talent comes from the academy that raised
   them, never from the nation's rating. */
const POSITIONS = ["GK","GK","DF","DF","DF","DF","DF","DF","MF","MF","MF","MF","MF","MF","FW","FW","FW","FW"];
const SHAPE = {GK:2, DF:6, MF:6, FW:4};

function freshName(region, rng, taken){
  const pool = POOLS[region] || POOLS.anglo;
  let name;
  for (let i=0;i<12;i++) { name = pick(pool.first,rng)+" "+pick(pool.last,rng); if (!taken || !taken.has(name)) break; }
  return name;
}

/* What the youth system turns out in an ordinary year, on the 25-99 talent scale.
   Elite academies are where the last few points come from. */
const youthLevel = n => 37 + 0.24*n.pipeline + 0.0015*n.pipeline*n.pipeline + 0.07*n.passion;

function makePlayer(ids, n, rng, year, {pos, age, taken}){
  let talent = youthLevel(n) + (n.cohort||0) + gauss(rng)*6;
  if (rng() < 0.06) talent += 3 - Math.log(1-rng())*7;   // most teams get one player who breaks the mould
  const gem = rng() < 0.012;                    // now and then a small country raises a giant
  if (gem) talent += 14 + rng()*14;
  if (talent > 88) talent = 88 + (talent-88)*0.5;
  return {
    id: ids.nextPlayerId++, name: freshName(n.region, rng, taken), flag: n.flag, pos,
    age: age ?? 17+Math.floor(rng()*3),
    talent: Math.round(clamp(talent, 25, 99)), current: 0, gem,
    caps:0, goals:0, titles:0, seasons:0, poty:0, totx:0, contTitles:0, injured:null, debut:year, retired:null,
  };
}

function ageCurve(age){ // 1 at the peak, around 27
  if (age <= 20) return 0.72 + (age-17)*0.05;
  if (age <= 27) return 0.87 + (age-20)*0.13/7;
  if (age <= 30) return 1.0 - (age-27)*0.02;
  return Math.max(0.55, 0.94 - (age-30)*0.05);
}
const playerCurrent = p => Math.round(p.talent * ageCurve(p.age));
const legacyScore = p => Math.round((p.goals||0)*3 + (p.titles||0)*30 + (p.poty||0)*20 + (p.totx||0)*6 + (p.contTitles||0)*8 + (p.caps||0)*0.15);

/* One keeper, four, four, two. Anyone injured or suspended is out. */
function bestXI(squad, out){
  const line = {GK:[], DF:[], MF:[], FW:[]};
  for (const p of squad) if (!p.injured && !(out && out.includes(p.id))) line[p.pos].push(p);
  const top = (pos,k) => line[pos].sort((a,b)=>b.current-a.current).slice(0,k);
  const xi = [...top("GK",1), ...top("DF",4), ...top("MF",4), ...top("FW",2)];
  // a line wiped out by injuries: whoever is left fills in, out of position if need be
  if (xi.length<11) for (const spare of [[...line.DF,...line.MF,...line.FW,...line.GK], squad]) for (const p of [...spare].sort((a,b)=>b.current-a.current)) if (xi.length<11 && !xi.includes(p)) xi.push(p);
  return xi;
}

function makeCoach(world, rng, {name, flag, region, age, skill, legend}){
  return {
    id: world.nextCoachId++, name: name || freshName(region, rng), flag,
    age: age ?? 38+Math.floor(rng()*16),
    skill: Math.round(clamp(skill ?? 55+gauss(rng)*13, 25, 95)), // how good they are
    rep: 35 + Math.round(rng()*15),                              // how good people think they are
    style: Math.round(clamp(gauss(rng)*0.5, -1, 1)*100)/100,      // -1 sits deep, 1 goes for it
    edge: 1,                                                      // fades as rivals work them out
    trust: 55, since: 0, titles: 0, contTitles: 0, noQF: 0, ...(legend ? {legend} : {}),
  };
}
const wageOf = c => c ? Math.pow(c.rep/100, 2)*14 : 0;
const coachBoost = c => c ? (c.skill-55)*0.17*c.edge : -1;        // in talent points for the whole side

export { POSITIONS, SHAPE, freshName, youthLevel, makePlayer, playerCurrent, legacyScore, bestXI, makeCoach, wageOf, coachBoost };

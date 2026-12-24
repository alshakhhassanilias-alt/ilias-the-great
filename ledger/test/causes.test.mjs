/* Is anything actually connected? Change one cause, replay the same years, and
   see whether the consequences arrive, and when. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, runFullTournament, squadStrength, playMatch, scout, bestXI, pairKey, whyTrend } from "../src/engine.js";
import { makeRng } from "../src/rng.js";

const run = (w, n) => { for (let i=0;i<n;i++) runFullTournament(w); return w; };
const avg = a => a.reduce((x,y)=>x+y,0)/a.length;
const PICK = ["🇪🇬","🇯🇵","🇨🇱","🇳🇴","🇳🇬","🇨🇦"];
/* Mean effect on six nations' squads, against the same universe left alone. */
function effect(change, years, read=n=>squadStrength(n.squad)){
  return avg([1,2,3].map(seed=>{
    const a = run(createWorld(seed), 5), b = run(createWorld(seed), 5);
    PICK.forEach(f=>change(b.nations[f]));
    run(a, years); run(b, years);
    return avg(PICK.map(f=>read(b.nations[f])-read(a.nations[f])));
  }));
}

test("academies pay off a generation later, not tomorrow", () => {
  const build = n => { n.academy = Math.min(100, n.academy+35); n.bank += 60; };
  const soon = effect(build, 2), later = effect(build, 14);
  assert.ok(Math.abs(soon)<1, "after 2 years: "+soon.toFixed(2));
  assert.ok(later>2, "after 14 years: "+later.toFixed(2));
});

test("when the academies did it, the game says the academies did it", () => {
  let named = 0;
  for (const seed of [1,2,3]) {
    const w = run(createWorld(seed), 15);
    for (let i=0;i<22;i++) { PICK.forEach(f=>{ const n = w.nations[f]; n.academy = Math.min(98, n.academy+3); n.bank = 40; }); runFullTournament(w); }
    PICK.forEach(f=>{ const why = whyTrend(w.nations[f], w.year, 1); if (why && /academies/.test(why.text)) named++; });
  }
  assert.ok(named>=12, named+" of 18 blamed the right thing");
});

test("an economic crash reaches the pitch", () => {
  const crash = n => { n.econBase *= 0.35; n.roots *= 0.35; n.economy *= 0.35; n.bank = -40; };
  assert.ok(effect(crash, 25)<-1.5);
});

/* The same knockout match many times over, without the ratings moving. */
function replay(w, a, b, ctx, n=2500){
  const A = w.nations[a], B = w.nations[b], rng = makeRng(99), keep = JSON.stringify([A,B]); let through = 0;
  for (let i=0;i<n;i++) {
    const m = playMatch(w, A, B, w.year+1, rng, {k:0, knockout:true, ...ctx}); if (m.ga>m.gb||m.pens==="A") through++;
    Object.assign(A, JSON.parse(keep)[0]); Object.assign(B, JSON.parse(keep)[1]);
  }
  return through/n;
}

test("the odds on the take-charge screen are the real odds", () => {
  const w = run(createWorld(21), 15), order = Object.values(w.nations).sort((x,y)=>y.rating-x.rating).map(n=>n.flag);
  for (const [i,j,tactic] of [[0,3,"balanced"],[2,40,"attack"],[45,1,"defend"]]) {
    const me = order[i], opp = order[j], xiIds = bestXI(w.nations[me].squad, w.nations[me].suspendedIds).map(p=>p.id);
    const said = scout(w, me, opp, {xiIds, tactic}).chance, real = replay(w, me, opp, {override:{flag:me, xiIds, tactic}});
    assert.ok(Math.abs(said-real)<0.05, `${me} v ${opp}: said ${said.toFixed(2)}, happened ${real.toFixed(2)}`);
  }
});

test("your choices matter: the eleven, the tactic, and picking the right one for the match", () => {
  const w = run(createWorld(22), 15), order = Object.values(w.nations).sort((x,y)=>squadStrength(y.squad)-squadStrength(x.squad)).map(n=>n.flag);
  const strong = order[0], weak = order[50], ids = (f,sq=bestXI(w.nations[f].squad)) => sq.map(p=>p.id);
  const odds = (f,o,tactic,xi) => scout(w, f, o, {xiIds:xi||ids(f), tactic}).chance;
  assert.ok(odds(strong,weak,"attack")>odds(strong,weak,"defend"), "a favourite should want goals");
  assert.ok(odds(weak,strong,"defend")>odds(weak,strong,"attack"), "an underdog should not");
  const reserves = [...w.nations[strong].squad].sort((a,b)=>a.current-b.current).slice(0,11);
  assert.ok(odds(strong,weak,"balanced",ids(strong,reserves))<odds(strong,weak,"balanced")-0.05);
});

test("a rivalry shrinks the gap, and lost finals weigh on the next one", () => {
  const w = run(createWorld(23), 10), [a,b] = Object.values(w.nations).sort((x,y)=>y.rating-x.rating).filter((_,i)=>i===0||i===60).map(n=>n.flag);
  const chance = o => scout(w, a, b, {xiIds:null, tactic:"balanced", ...o}).chance;
  w.rivalry = {}; const calm = chance(); w.rivalry[pairKey(a,b)] = 1; assert.ok(chance()<calm); w.rivalry = {};
  w.nations[a].finalLossStreak = 3; assert.ok(chance({final:true})<chance({final:false}));
});

import { gauss, clamp, poisson } from "./rng.js";
import { bestXI, coachBoost } from "./people.js";

/* A match is played by the eleven on the pitch. The rating is only a record of
   results: it never decides one. */
const ATT = {GK:0, DF:0.12, MF:0.55, FW:1}, DEF = {GK:1.5, DF:0.70, MF:0.40, FW:0.05};
const FULL = {GK:1, DF:4, MF:4, FW:2};
const ATT_REF = 4*0.12 + 4*0.55 + 2, DEF_REF = 1.5 + 4*0.70 + 4*0.40 + 2*0.05;

/* Attack and defence of a lineup. Extra players in a line help half as much;
   missing ones cost in full, so eleven strikers is as bad an idea as it sounds. */
function lines(xi){
  const seen = {GK:0,DF:0,MF:0,FW:0}; let att = 0, def = 0, mid = 0;
  for (const p of xi) { // strongest first within each position
    const w = seen[p.pos]++ < FULL[p.pos] ? 1 : p.pos==="GK" ? 0 : 0.5;
    att += p.current*ATT[p.pos]*w; def += p.current*DEF[p.pos]*w;
    if (p.pos==="MF") mid += p.current*w/4;
  }
  return {att: att/ATT_REF, def: def/DEF_REF, mid};
}
const squadStrength = squad => { const l = lines(bestXI(squad)); return (l.att+l.def)/2; };

const pairKey = (a,b) => a<b ? a+"|"+b : b+"|"+a;
const HOME = 5.5;                 // talent points
const GOALS = 1.42, STEEP = 0.0355; // goals each in an even match, and how fast a gap shows

/* More goals suit the better side, fewer suit the underdog. */
const TACTICS = {balanced:1, attack:1.2, defend:0.8};
function coachTactic(c, gap){
  const lean = (c ? c.style*0.5 : 0) + clamp(gap/16, -1, 1)*0.6;
  return lean > 0.45 ? "attack" : lean < -0.45 ? "defend" : "balanced";
}

function pickScorer(xi, rng){
  const w = xi.map(p => p.current*(p.pos==="FW"?3.2 : p.pos==="MF"?1.4 : p.pos==="DF"?0.35 : 0.002));
  let r = rng()*w.reduce((a,b)=>a+b,0);
  for (let i=0;i<xi.length;i++) { r -= w[i]; if (r<=0) return xi[i]; }
  return xi[xi.length-1];
}

function shootout(sideA, sideB, rng){
  const order = xi => [...xi].sort((p,q)=>{ const w = x => (x.pos==="FW"?1.3:x.pos==="MF"?1.1:x.pos==="DF"?0.9:0.4)*x.current; return w(q)-w(p); });
  const S = [{t:order(sideA.xi), gk:sideB.gk, n:0, taken:0, nerve:sideA.nerve}, {t:order(sideB.xi), gk:sideA.gk, n:0, taken:0, nerve:sideB.nerve}];
  const first = rng()<0.5 ? 0 : 1, kicks = [];
  for (let i=0;;i++) {
    const s = (i+first)%2, me = S[s], you = S[1-s], p = me.t[me.taken % me.t.length];
    const hit = rng() < clamp(0.75 + (p.current-me.gk)*0.003 - me.nerve*0.02, 0.45, 0.93);
    me.taken++; if (hit) me.n++;
    p[hit?"penScores":"penMisses"] = (p[hit?"penScores":"penMisses"]||0)+1;
    kicks.push({name:p.name, id:p.id, side:s?"B":"A", miss:!hit, round:me.taken});
    const left = x => Math.max(0, 5-x.taken);
    const settled = me.taken>=5 && you.taken>=5 ? me.taken===you.taken && me.n!==you.n
                                               : me.n > you.n+left(you) || you.n > me.n+left(me);
    if (settled) break;
  }
  const win = S[0].n>S[1].n ? "A" : "B", lost = win==="A" ? "B" : "A";
  const miss = kicks.filter(k=>k.side===lost&&k.miss).pop();
  return {win, detail:{sA:S[0].n, sB:S[1].n, kicks, decisive: miss ? {name:miss.name, id:miss.id, side:lost} : null}};
}

/* The eleven a nation puts out, and everything that lifts or drags it. */
function fieldSide(n, year, ctx){
  const mine = ctx.override && ctx.override.flag===n.flag ? ctx.override : null;
  let xi = null;
  if (mine && Array.isArray(mine.xiIds)) {
    xi = n.squad.filter(p=>mine.xiIds.includes(p.id) && !p.injured && !n.suspendedIds.includes(p.id));
    for (const p of bestXI(n.squad, n.suspendedIds)) if (xi.length<11 && !xi.includes(p)) xi.push(p); // someone banned was picked
    xi = xi.slice(0,11).sort((p,q)=>q.current-p.current);
  }
  // qualifiers always field the first eleven, so work it out once a year
  const known = ctx.light && n.first && n.first.year===year;
  const l = known ? n.first.l : lines(xi || (xi = bestXI(n.squad, ctx.light ? null : n.suspendedIds)));
  if (ctx.light) { if (!known) n.first = {year, l}; xi = xi || []; }
  // three lost finals in a row is a weight on the shoulders in the fourth
  const nerve = ctx.final ? Math.min(3.5, (n.finalLossStreak||0)*0.9) : 0;
  const lift = coachBoost(n.manager) + n.form*2 + (ctx.home===n.flag?HOME:0) - (n.tired||0) - nerve;
  const keeper = xi.find(p=>p.pos==="GK");
  return {n, xi, mine, nerve, gk: keeper?keeper.current:25, att:l.att+lift, def:l.def+lift, mid:l.mid+lift};
}

/* Goals each side should score, given strengths, tactics and bad blood. */
function goalsExpected(a, b, tA, tB, heat){
  const steep = STEEP*(1-0.25*heat);                             // form goes out of the window in a derby
  let tempoA = TACTICS[tA]*TACTICS[tB], tempoB = tempoA;
  if (tA==="defend" && tB==="attack") tempoA *= 1.12;            // caught on the break
  if (tB==="defend" && tA==="attack") tempoB *= 1.12;
  return [Math.min(6, GOALS*Math.exp(steep*(a.att-b.def))*tempoA), Math.min(6, GOALS*Math.exp(steep*(b.att-a.def))*tempoB)];
}

/* The report on your desk before a knockout match. */
function scout(world, flag, opp, {xiIds, tactic, final, home}){
  const ctx = {override:{flag, xiIds}, final, home, knockout:true};
  const a = fieldSide(world.nations[flag], world.year+1, ctx), b = fieldSide(world.nations[opp], world.year+1, ctx);
  const heat = world.rivalry[pairKey(flag,opp)] || 0, gap = ((a.att+a.def)-(b.att+b.def))/2, theirs = coachTactic(b.n.manager, -gap);
  const [xa,xb] = goalsExpected(a, b, tactic, theirs, heat), P = x => { let p = Math.exp(-x), out = []; for (let k=0;k<12;k++) { out.push(p); p *= x/(k+1); } return out; };
  const pa = P(xa), pb = P(xb); let win = 0, draw = 0;
  pa.forEach((p,i)=>pb.forEach((q,j)=>{ if (i>j) win += p*q; else if (i===j) draw += p*q; }));
  return {chance: win+draw*win/(1-draw)*0.5+draw*0.25, theirs, heat, gap, xa, xb, theirCoach:b.n.manager, theirBest:[...b.xi].sort((p,q)=>q.current-p.current)[0], nerve:a.nerve, theirNerve:b.nerve};
}

/* ctx: knockout, final, k (how much ratings move), home (flag), light (no
   player records), override {flag, xiIds, tactic}, perf (tournament log). */
function playMatch(world, A, B, year, rng, ctx={}){
  const heat = world.rivalry[pairKey(A.flag,B.flag)] || 0;
  const side = n => { const s = fieldSide(n, year, ctx), day = gauss(rng); s.att += day; s.def += day; s.mid += day; return s; };
  const a = side(A), b = side(B), gap = ((a.att+a.def)-(b.att+b.def))/2;
  const tA = a.mine ? a.mine.tactic||"balanced" : coachTactic(A.manager, gap), tB = b.mine ? b.mine.tactic||"balanced" : coachTactic(B.manager, -gap);
  const [xgA,xgB] = goalsExpected(a, b, tA, tB, heat);

  const red = s => {
    if (ctx.light || rng() > 0.035+0.05*heat) return null;
    const outfield = s.xi.filter(p=>p.pos!=="GK"); if (!outfield.length) return null;
    const p = outfield[Math.floor(rng()*outfield.length)];
    return {name:p.name, id:p.id, min:15+Math.floor(rng()*75)};
  };
  const redA = red(a), redB = red(b), goals = [];
  const spell = (from, to, pace=1) => { // the match in pieces, because a red card changes it
    const downA = redA && redA.min<=from, downB = redB && redB.min<=from, share = (to-from)/90*pace;
    const add = (s, xg, down, up) => { for (let k=poisson(xg*share*(down?0.7:1)*(up?1.3:1), rng); k>0; k--) goals.push({s, min:from+1+Math.floor(rng()*(to-from))}); };
    add("A", xgA, downA, downB); add("B", xgB, downB, downA);
  };
  const cuts = [0, ...[redA,redB].filter(Boolean).map(r=>r.min).sort((x,y)=>x-y), 90];
  for (let i=1;i<cuts.length;i++) if (cuts[i]>cuts[i-1]) spell(cuts[i-1], cuts[i]);
  const count = s => goals.reduce((c,g)=>c+(g.s===s?1:0),0);
  let aet = false, pens = null, pensDetail = null;
  if (ctx.knockout && count("A")===count("B")) {
    aet = true; spell(90, 120, 0.9);
    if (count("A")===count("B")) {
      const so = shootout(a, b, rng); pens = so.win; pensDetail = so.detail;
      if (pensDetail.decisive) pensDetail.decisive.flag = (pensDetail.decisive.side==="A"?A:B).flag;
    }
  }
  const ga = count("A"), gb = count("B");

  // ratings: what you win, they lose
  const eA = 1/(1+Math.pow(10, (B.rating-A.rating - (ctx.home===A.flag?35:0) + (ctx.home===B.flag?35:0))/400));
  const got = ga>gb?1:gb>ga?0:0.5, move = ctx.k*(1+0.15*Math.min(3,Math.max(0,Math.abs(ga-gb)-1)))*(got-eA);
  A.rating += move; B.rating -= move;

  const key = pairKey(A.flag,B.flag), flip = A.flag>B.flag;
  const H = world.h2h[key] || (world.h2h[key]={m:0,ko:0,d:0,w1:0,w2:0,g1:0,g2:0});
  H.m++; H.g1 += flip?gb:ga; H.g2 += flip?ga:gb; if (ctx.knockout) H.ko++;
  const wonA = ga>gb||pens==="A", wonB = gb>ga||pens==="B";
  if (!wonA && !wonB) H.d++; else if (wonA!==flip) H.w1++; else H.w2++;
  if (ctx.light) return {ga, gb};

  const book = (own, other, s, sent) => goals.filter(g=>g.s===s).sort((x,y)=>x.min-y.min).map(g=>{
    if (rng()<0.03) { const d = other.xi.filter(p=>p.pos==="DF"), p = d.length ? d[Math.floor(rng()*d.length)] : other.xi[0]; return {name:p.name+" (og)", id:p.id, min:g.min, og:true}; }
    const p = pickScorer(sent && g.min>sent.min ? own.xi.filter(x=>x.id!==sent.id) : own.xi, rng);
    p.goals++; return {name:p.name, id:p.id, min:g.min};
  });
  const scorersA = book(a,b,"A",redA), scorersB = book(b,a,"B",redB);
  a.xi.forEach(p=>p.caps++); b.xi.forEach(p=>p.caps++);

  const possA = Math.round(clamp(50+(a.mid-b.mid)*0.55+gauss(rng)*4, 25, 75));
  const shots = (g,xg) => Math.max(g, Math.round(xg*8+2+rng()*4)), shA = shots(ga,xgA), shB = shots(gb,xgB);
  const onT = (g,sh) => clamp(Math.round(sh*(0.28+rng()*0.16)), g, sh);
  const stats = { possA, possB:100-possA, shA, shB, sotA:onT(ga,shA), sotB:onT(gb,shB),
    corA:Math.round(shA*0.35+rng()*2), corB:Math.round(shB*0.35+rng()*2),
    foulA:8+Math.floor(rng()*8+heat*6), foulB:8+Math.floor(rng()*8+heat*6), ycA:poisson(1.6+heat*1.5,rng), ycB:poisson(1.6+heat*1.5,rng), rcA:redA?1:0, rcB:redB?1:0 };

  // bans are served by this match, then new ones start
  A.suspendedIds = redA?[redA.id]:[]; B.suspendedIds = redB?[redB.id]:[];
  A.tired = aet?1.5:0; B.tired = aet?1.5:0;
  const injuries = [];
  for (const s of [a,b]) if (rng()<0.035) {
    const p = s.xi[Math.floor(rng()*s.xi.length)], bad = rng()<0.3;
    p.injured = year; if (bad) p.talent = Math.max(25, p.talent-2-Math.floor(rng()*5));
    injuries.push({flag:s.n.flag, name:p.name, bad});
  }
  if (ctx.perf) {
    const mark = (s, mineG, theirG, scorers, won) => s.xi.forEach(p=>{
      const g = scorers.reduce((c,x)=>c+(x.id===p.id&&!x.og?1:0),0);
      const r = 6 + (won?0.25:mineG<theirG?-0.25:0) + g*0.9 + (p.current-65)*0.015 + (theirG===0?(p.pos==="GK"?0.7:p.pos==="DF"?0.5:p.pos==="MF"?0.2:0):p.pos==="GK"||p.pos==="DF"?-theirG*0.15:0) + (rng()-0.5)*1.6;
      const e = ctx.perf[p.id] || (ctx.perf[p.id]={id:p.id, name:p.name, flag:s.n.flag, pos:p.pos, age:p.age, apps:0, goals:0, sum:0});
      e.apps++; e.goals += g; e.sum += r-6;
    });
    mark(a, ga, gb, scorersA, wonA); mark(b, gb, ga, scorersB, wonB);
  }
  records(world, A, B, a, b, year, {ga,gb,pens,scorersA,scorersB});
  const trio = [scorersA,scorersB].map(sc=>{ const c={}; sc.forEach(s=>{ if(!s.og) c[s.id]=(c[s.id]||0)+1; }); return sc.find(s=>c[s.id]>=3); }).find(Boolean);
  return { ga, gb, aet, pens, pensDetail, scorersA, scorersB, stats, redA, redB, injuries, tacticA:tA, tacticB:tB, hattrick: trio?trio.name:null };
}

function records(world, A, B, a, b, year, m){
  const R = world.records;
  const margin = (n,f,g,opp) => {
    if (f>g && (!n.bigWin || f-g>n.bigWin.mg)) n.bigWin = {mg:f-g, forG:f, agG:g, opp, year};
    if (g>f && (!n.badLoss || f-g<n.badLoss.mg)) n.badLoss = {mg:f-g, forG:f, agG:g, opp, year};
  };
  margin(A,m.ga,m.gb,B.flag); margin(B,m.gb,m.ga,A.flag);
  for (const [n,lost] of [[A, m.gb>m.ga||m.pens==="B"],[B, m.ga>m.gb||m.pens==="A"]]) {
    n.unbeatenRun = lost ? 0 : (n.unbeatenRun||0)+1;
    if (!R.longestUnbeaten || n.unbeatenRun>R.longestUnbeaten.len) R.longestUnbeaten = {flag:n.flag, len:n.unbeatenRun, year};
  }
  for (const [s,opp,sc] of [[a,B,m.scorersA],[b,A,m.scorersB]]) {
    const by = {}; sc.forEach(g=>{ if(!g.og) (by[g.id] ??= []).push(g); });
    for (const [id,gs] of Object.entries(by)) {
      const p = s.xi.find(x=>x.id===+id);
      if (gs.length>1 && (!R.mostGoalsOneMatch || gs.length>R.mostGoalsOneMatch.n)) R.mostGoalsOneMatch = {name:p.name, flag:s.n.flag, n:gs.length, year, vs:opp.flag};
      if (gs.length>2 && (!R.fastestHat || gs[2].min<R.fastestHat.min)) R.fastestHat = {name:p.name, flag:s.n.flag, min:gs[2].min, year};
      if (!R.youngestScorer || p.age<R.youngestScorer.age) R.youngestScorer = {name:p.name, flag:s.n.flag, age:p.age, year};
    }
  }
}

export { lines, squadStrength, pairKey, coachTactic, scout, playMatch };

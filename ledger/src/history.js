import { SEED, KO_PHASES } from "./data.js";
import { stream } from "./rng.js";
import { SHAPE, makePlayer, playerCurrent, legacyScore, bestXI } from "./people.js";
import { STAGE, runFederations, maybeCoach, note, snapshot, whyTrend } from "./federation.js";

const FULL_YEARS = 25; // tournaments kept match by match; older ones keep the results

/* Order matters here: prizes are given to the people who played, and only
   then does anyone age, retire or arrive. */
function finalizeTournament(world, finalMatch){
  const P = world.pending, year = P.year, all = Object.values(world.nations), N = f => world.nations[f], R = world.records;
  const C = (icon, text, weight=1) => world.chronicle.push({year, icon, text, weight});
  const champion = finalMatch.winner, runnerUp = finalMatch.loser, champ = N(champion), ru = N(runnerUp);
  const bronze = P.rounds.find(r=>r.name==="3rd Place").matches[0], third = bronze.winner, fourth = bronze.loser;
  const boot = Object.values(P.tGoals).sort((a,b)=>b.goals-a.goals)[0] || null;
  const teams = name => P.rounds.find(r=>r.name===name).matches.flatMap(m=>[m.a,m.b]);

  const stageOf = {};
  P.qualified.forEach(f=>stageOf[f]=STAGE.GROUPS);
  [["R32",STAGE.R32],["R16",STAGE.R16],["QF",STAGE.QF],["SF",STAGE.SF]].forEach(([r,s])=>teams(r).forEach(f=>stageOf[f]=s));
  stageOf[runnerUp] = STAGE.FINAL; stageOf[champion] = STAGE.CHAMPION;

  /* ---- the story of the final ---- */
  if (champ.titles===0) { const w = whyTrend(champ, year, 1, 40); C("🏆", champ.name+" win their FIRST EVER title"+(w?", built on "+w.text:""), 3); }
  else if (champ.lastTitle && year-champ.lastTitle>=20) {
    const gap = year-champ.lastTitle; C("⏳", champ.name+" end a "+gap+"-year title drought", 3);
    if (!R.longestDroughtEnded || gap>R.longestDroughtEnded.gap) R.longestDroughtEnded = {gap, flag:champion, year};
  }
  const last = world.results.at(-1);
  if (last && last.first===champion) C("👑", champ.name+" go BACK-TO-BACK", 2);
  else if (world.results.slice(-7).filter(r=>r.first===champion).length>=2) C("⚡", champ.name+" win again: three titles in eight years", 2);
  if (ru.finals===0) C("🌟", ru.name+" reach their first ever final", 2);
  if (champ.manager && champ.manager.legend && champ.manager.titles===0) C("🧠", champ.manager.name+", once a great player, wins it as coach of "+champ.name, 3);
  if (P.host===champion) C("🏟", champ.name+" are CHAMPIONS ON HOME SOIL", 3);
  else if (P.host===runnerUp||P.host===third) C("🏟", "Hosts "+N(P.host).name+" reach the podium on home soil", 2);

  let shock = null, wild = null;
  const scan = m => { const t = m.ga+m.gb; if (!wild || t>wild.tot) wild = {tot:t, a:m.a, b:m.b, ga:m.ga, gb:m.gb}; };
  P.groupTables.forEach(g=>g.matches.forEach(scan));
  P.rounds.forEach(rd=>rd.matches.forEach(m=>{ scan(m); if (m.gap>100 && (!shock||m.gap>shock.gap)) shock = {gap:m.gap, winner:m.winner, loser:m.loser, round:rd.name, ga:m.ga, gb:m.gb}; }));
  if (shock) {
    if (shock.gap>260 || (shock.gap>170 && shock.round!=="R32")) C("🚨", N(shock.winner).name+" stun "+N(shock.loser).name+" in the "+shock.round, 2);
    if (!R.biggestUpset || shock.gap>R.biggestUpset.gap) R.biggestUpset = {...shock, year};
  }
  if (wild.tot>=11) C("🎪", "Goal festival: "+N(wild.a).name+" "+wild.ga+"–"+wild.gb+" "+N(wild.b).name);
  if (!R.highestScoring || wild.tot>R.highestScoring.tot) R.highestScoring = {...wild, year};
  const margin = Math.abs(finalMatch.ga-finalMatch.gb);
  if (!R.biggestFinalMargin || margin>R.biggestFinalMargin.margin) R.biggestFinalMargin = {margin, a:finalMatch.a, b:finalMatch.b, ga:finalMatch.ga, gb:finalMatch.gb, year};
  if (boot && (!R.bootRecord || boot.goals>R.bootRecord.goals)) {
    if (R.bootRecord) C("👟", boot.name+" scores "+boot.goals+", a new single-tournament record", 2);
    R.bootRecord = {...boot, year};
  }
  const drama = (finalMatch.pens?3.5:finalMatch.aet?2:0) + (finalMatch.ga+finalMatch.gb)*0.8 + Math.max(0,finalMatch.gap)/50 + (margin===1?1:0);
  world.greatFinals.push({year, a:finalMatch.a, b:finalMatch.b, ga:finalMatch.ga, gb:finalMatch.gb, pens:finalMatch.pens, winner:champion, drama:Math.round(drama*10)/10});
  world.greatFinals.sort((x,y)=>y.drama-x.drama).splice(25);

  /* ---- curses: they weigh on the next final too ---- */
  ru.finalLossStreak++;
  if (ru.finalLossStreak===3) { world.curses[runnerUp] = {type:"finals", since:year, count:3}; C("🃏", "THE CURSE: "+ru.name+" lose a THIRD final in a row", 3); }
  else if (world.curses[runnerUp]) { world.curses[runnerUp].count = ru.finalLossStreak; C("🃏", ru.name+"'s curse deepens: "+ru.finalLossStreak+" finals lost in a row", 2); }
  if (world.curses[champion]) { C("⛓️", "CURSE BROKEN: "+champ.name+" are champions after "+world.curses[champion].count+" lost finals", 3); delete world.curses[champion]; }
  champ.finalLossStreak = 0;

  /* ---- medals and awards, to the players who were there ---- */
  world.finalsHistory.push({year, winner:champion, loser:runnerUp, ga:finalMatch.ga, gb:finalMatch.gb, pens:finalMatch.pens});
  champ.titles++; champ.finals++; champ.podiums++; champ.lastTitle = year; ru.finals++; ru.podiums++; N(third).podiums++;
  const people = {}; all.forEach(n=>n.squad.forEach(p=>people[p.id]=p));
  const perf = Object.values(P.perf).filter(e=>people[e.id]), score = e => e.sum/e.apps*Math.sqrt(e.apps) + (e.flag===champion?0.15:0);
  perf.filter(e=>e.flag===champion).forEach(e=>{
    const p = people[e.id]; p.titles++;
    if (p.lastDecisiveMiss && p.lastDecisiveMiss<year) { C("🕊", "REDEMPTION: "+p.name+", who missed the decisive kick in "+p.lastDecisiveMiss+", is a champion of the world", 3); p.lastDecisiveMiss = null; }
  });
  const best = [...perf].sort((a,b)=>score(b)-score(a)), line = (pos,k) => best.filter(e=>e.pos===pos).slice(0,k), tag = e => ({name:e.name, flag:e.flag, goals:e.goals});
  const xi = [...line("GK",1),...line("DF",4),...line("MF",4),...line("FW",2)];
  xi.forEach(e=>people[e.id].totx = (people[e.id].totx||0)+1);
  const star = best[0], keeper = xi.find(e=>e.pos==="GK"), kid = best.find(e=>e.age<=21);
  people[star.id].poty = (people[star.id].poty||0)+1;
  const poty = tag(star), glove = keeper ? {name:keeper.name, flag:keeper.flag} : null, byp = kid ? {...tag(kid), age:kid.age} : null;
  world.potyHistory.push({year, ...poty});
  if (glove) world.gloveHistory.push({year, ...glove});
  if (byp) world.bypHistory.push({year, ...byp});
  if (boot) world.goldenBoots.push({year, ...boot});
  const label = ["", "Groups", "R32", "R16", "QF", "4th", "Final", "CHAMPION"];
  perf.forEach(e=>{ const p = people[e.id]; (p.log ??= []).push({y:year, g:e.goals, s:e.flag===third?"3rd":label[stageOf[e.flag]]}); if (p.log.length>20) p.log.shift(); });

  /* ---- streaks ---- */
  const qf = new Set(teams("QF"));
  all.forEach(n=>{ n.koStreak = qf.has(n.flag) ? (n.koStreak||0)+1 : 0; if (!R.maxKoStreak || n.koStreak>R.maxKoStreak.len) R.maxKoStreak = {flag:n.flag, len:n.koStreak, year, stage:"QF"}; });
  let streak = 1; for (let i=world.results.length-1; i>=0 && world.results[i].first===champion; i--) streak++;
  if (!R.maxTitleStreak || streak>R.maxTitleStreak.len) R.maxTitleStreak = {flag:champion, len:streak, year};
  world.results.push({year, first:champion, second:runnerUp, third, boot});

  /* ---- official ranking: eight tournaments, recent ones worth more, and it
          decides the draw ---- */
  const PTS = [0,14,20,28,40,55,75,100], pts = {};
  all.forEach(n=>pts[n.flag] = stageOf[n.flag] ? PTS[stageOf[n.flag]] : Math.round(10*(P.qualStand[n.flag]||0)));
  world.rankHistory.push(pts); if (world.rankHistory.length>8) world.rankHistory.shift();
  const sum = {}; world.rankHistory.forEach((h,i)=>{ const w = Math.pow(0.82, world.rankHistory.length-1-i); for (const f in h) sum[f] = (sum[f]||0)+h[f]*w; });
  const was = Object.fromEntries(world.officialRank.map(r=>[r.flag,r.pos]));
  world.officialRank = Object.entries(sum).sort((a,b)=>b[1]-a[1] || N(b[0]).rating-N(a[0]).rating).map(([flag,p],i)=>({flag, pts:Math.round(p), pos:i+1, move:was[flag]?was[flag]-(i+1):0}));
  const no1 = N(world.officialRank[0].flag); no1.yearsAtNo1++;
  if (!R.mostYearsNo1 || no1.yearsAtNo1>R.mostYearsNo1.years) R.mostYearsNo1 = {flag:no1.flag, years:no1.yearsAtNo1};
  if (world.era.no1!==no1.flag) {
    const w = whyTrend(no1, year, 1); if (world.era.no1 && no1.yearsAtNo1===1) C("🥇", no1.name+" are ranked No. 1 for the first time"+(w?", on the back of "+w.text:""), 2);
    world.era.no1 = no1.flag;
  }

  /* ---- time passes ---- */
  const rankOf = {}; Object.entries(P.startRating).sort((a,b)=>b[1]-a[1]).forEach(([f],i)=>rankOf[f]=i+1);
  runFederations(world, year, stageOf, rankOf, C);
  all.forEach(n=>newSeason(world, n, year, P.perf, C));
  Object.keys(world.rivalry).forEach(k=>{ const h = world.rivalry[k]*0.95; if (h<0.05) delete world.rivalry[k]; else world.rivalry[k] = Math.round(h*1000)/1000; });
  riseAndFall(world, year, C);
  if ((year-1899)%25===0) generationReview(world, year, C);

  /* ---- the archive ---- */
  const news = world.chronicle.filter(c=>c.year===year), lead = news.find(c=>["🏆","⏳","👑","⛓️","🏟"].includes(c.icon));
  const lines = [lead ? lead.icon+" "+lead.text : "🏆 "+champ.name+" beat "+ru.name+" "+Math.max(finalMatch.ga,finalMatch.gb)+"–"+Math.min(finalMatch.ga,finalMatch.gb)+(finalMatch.pens?" on penalties":finalMatch.aet?" after extra time":"")+" to win the world title"];
  if (boot) lines.push("👟 "+boot.name+" takes the Golden Boot with "+boot.goals+" goals");
  news.filter(c=>c!==lead).sort((a,b)=>b.weight-a.weight).slice(0,3).forEach(c=>lines.push(c.icon+" "+c.text));
  world.frontPages.push({year, lines}); if (world.frontPages.length>60) world.frontPages.shift();
  world.archive.push({ year, champion, runnerUp, third, host:P.host, qualified:P.qualified, qualMisses:P.qualMisses, qualTables:P.qualTables, boot,
    teamOfTournament:xi.map(e=>({pos:e.pos, ...tag(e)})), playerOfTournament:poty, goldenGlove:glove, bestYoung:byp, lines,
    rounds:P.rounds, groupStandings:P.groupTables.map(({group,standings})=>({group,standings})), groupMatches:P.groupTables.map(({group,matches})=>({group,matches})) });
  const n = world.archive.length;
  if (n>8) delete world.archive[n-9].groupMatches;
  if (n>FULL_YEARS) world.archive[n-1-FULL_YEARS] = compactYear(world.archive[n-1-FULL_YEARS]);
  if (world.chronicle.length>600) world.chronicle.splice(0, world.chronicle.length-600);

  world.lastTournament = {year, groupTables:P.groupTables, rounds:P.rounds, champion, runnerUp, third, boot, host:P.host};
  world.year = year; world.pending = null;
}

/* One year older. Retirements, the class graduating from the academy, and the
   odd golden generation. */
function newSeason(world, n, year, perf, C){
  const rng = stream(world.rngSeed, "season", year, n.flag), teach = n.manager ? (n.manager.skill-50)/250 : 0;
  for (const p of n.squad) {
    p.age++; p.seasons++;
    if (p.age<=23 && perf[p.id] && p.talent<97 && rng()<0.25+teach) p.talent++;          // tournaments make young players
  }
  const taken = new Set(n.squad.map(p=>p.name)); world.legends.forEach(l=>{ if (l.flag===n.flag) taken.add(l.name); });
  n.squad = n.squad.filter(p=>{
    const now = playerCurrent(p), out = p.age>36 || (p.age>=31 && rng() < (p.age-30)*0.16 - (now-60)*0.006);
    if (out) retire(world, n, p, year, rng, C);
    return !out;
  });
  for (const pos of Object.keys(SHAPE)) while (n.squad.filter(p=>p.pos===pos).length<SHAPE[pos]) {
    const p = makePlayer(world, n, rng, year+1, {pos, taken}); taken.add(p.name); n.squad.push(p);
    if (p.talent>=90) { note(n, year, p.name+", "+p.age+", graduates from the academy"); C("💎", "Scouts can't stop talking about "+p.name+", "+p.age+", of "+n.name, p.gem&&n.rating<1400?2:1); }
  }
  n.squad.forEach(p=>p.current=playerCurrent(p));
  // a golden generation is a real cluster of talent in the under-26s, not a dice roll
  const young = n.squad.filter(p=>p.age<=25).map(p=>p.talent).sort((a,b)=>b-a).slice(0,7), level = young.length>=6 ? young.reduce((a,b)=>a+b,0)/young.length : 0;
  if (n.genBase==null) n.genBase = level || 50;
  if (level>n.genBase+9 && year>1912 && year-(n.lastGoldenGen||0)>25) {
    n.lastGoldenGen = year; const w = whyTrend(n, year, 1), names = n.squad.filter(p=>p.age<=25).sort((a,b)=>b.talent-a.talent).slice(0,2).map(p=>p.name);
    note(n, year, "A golden generation: "+names.join(", ")); C("✨", "A GOLDEN GENERATION in "+n.name+", led by "+names.join(" and ")+(w&&w.k==="academy"?". Behind it: "+w.text:""), n.rating>1380?2:1);
  }
  if (level) n.genBase += (level-n.genBase)*0.04;
}

function retire(world, n, p, year, rng, C){
  p.retired = year; const legacy = legacyScore(p);
  if (p.goals>=15 || p.titles>0 || legacy>=80) {
    const L = {id:p.id, name:p.name, flag:p.flag, pos:p.pos, goals:p.goals, caps:p.caps, titles:p.titles, poty:p.poty||0, totx:p.totx||0, contTitles:p.contTitles||0, talent:p.talent, gem:p.gem, debut:p.debut, retired:year, legacy, log:p.log||[]};
    world.legends.push(L); if (world.legends.length>400) world.legends.sort((a,b)=>b.legacy-a.legacy).splice(400);
    if (legacy>=IMMORTAL && (p.titles||p.poty)) { const {log, ...plaque} = L; world.hof.push({...plaque, inducted:year}); C("🎖", p.name+" ("+n.name+") retires into the Hall of Fame", 2); }
  }
  maybeCoach(world, p, rng);
}
const IMMORTAL = 235;

/* Every five years: who has climbed, who has fallen, and why. */
function riseAndFall(world, year, C){
  if (year%5) return;
  const all = Object.values(world.nations).sort((a,b)=>b.rating-a.rating);
  all.forEach((n,i)=>{
    const rank = i+1, slow = n.slowRank==null ? rank : n.slowRank;
    n.history.push(snapshot(n, year)); if (n.history.length>40) n.history.shift();
    if (rank<=10 && slow>30 && year-(n.lastRise||0)>40) { n.lastRise = year; const w = whyTrend(n, year, 1); note(n, year, "Break into the world's top ten"); C("🚀", n.name+" have broken into the world's top ten"+(w?" on the strength of "+w.text:""), 2); }
    if (rank>30 && slow<=10 && year-(n.lastFall||0)>40) { n.lastFall = year; const w = whyTrend(n, year, -1); note(n, year, "Drop out of the world's top thirty"); C("🥀", n.name+", once a power, have dropped out of the top thirty"+(w?". The cause: "+w.text:""), 2); }
    n.slowRank = slow+(rank-slow)*0.2;
  });
}

function generationReview(world, year, C){
  const start = year-24, win = world.results.filter(r=>r.year>=start), pts = {}, titles = {}, stars = {};
  win.forEach(r=>{ titles[r.first]=(titles[r.first]||0)+1; pts[r.first]=(pts[r.first]||0)+3; pts[r.second]=(pts[r.second]||0)+1.5; pts[r.third]=(pts[r.third]||0)+0.75; });
  const big10 = Object.entries(pts).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([f])=>f), most = Object.entries(titles).sort((a,b)=>b[1]-a[1])[0];
  world.potyHistory.filter(p=>p.year>=start).forEach(p=>{ const k = p.name+"|"+p.flag; stars[k]=(stars[k]||0)+1; });
  const top = Object.entries(stars).sort((a,b)=>b[1]-a[1])[0];
  C("📜", "A generation closes. Most titles "+start+"–"+year+": "+world.nations[most[0]].name+" ("+most[1]+")", 3);
  world.genReviews.push({genNo:Math.floor((year-1900)/25)+1, start, end:year, big10, topNation:big10[0],
    bestPlayer: top?{name:top[0].split("|")[0], flag:top[0].split("|")[1], awards:top[1]}:null,
    definingFinal: world.greatFinals.filter(f=>f.year>=start).sort((a,b)=>b.drama-a.drama)[0]||null});
}

/* ---------- old years ----------
   A full tournament is about 40 KB. After 25 years it is packed to under 1 KB:
   every knockout score, the awards and the headlines survive. */
const FLAGS = SEED.map(s=>s.flag), INDEX = Object.fromEntries(FLAGS.map((f,i)=>[f,i]));
function compactYear(a){
  if (a.packed || a.summarized) return a;
  const {year, champion, runnerUp, third, host, boot, playerOfTournament, goldenGlove, bestYoung, lines} = a;
  return { packed:1, year, champion, runnerUp, third, host, boot, playerOfTournament, goldenGlove, bestYoung, lines,
    ko:(a.rounds||[]).map(r=>r.matches.map(m=>[INDEX[m.a],INDEX[m.b],m.ga,m.gb,m.pens||(m.aet?"e":"")].join()).join(" ")).join("/"),
    names:(a.rounds||[]).map(r=>r.name).join("/"),
    xi:(a.teamOfTournament||[]).map(x=>[x.pos,INDEX[x.flag],x.goals,x.name].join()).join("/") };
}
function expandYear(a){
  if (!a || !a.packed) return a;
  const names = a.names.split("/");
  return {...a,
    rounds: a.ko ? a.ko.split("/").map((r,i)=>({name:names[i], matches:r.split(" ").map(s=>{
      const [x,y,ga,gb,end] = s.split(","), A = FLAGS[x], B = FLAGS[y], aWon = +ga>+gb||end==="A";
      return {a:A, b:B, ga:+ga, gb:+gb, pens:end==="A"||end==="B"?end:null, aet:!!end, winner:aWon?A:B, loser:aWon?B:A, packed:true}; })})) : [],
    teamOfTournament: a.xi ? a.xi.split("/").map(s=>{ const [pos,f,goals,...name] = s.split(","); return {pos, flag:FLAGS[f], goals:+goals, name:name.join()}; }) : null };
}

export { FULL_YEARS, finalizeTournament, compactYear, expandYear };

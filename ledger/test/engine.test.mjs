import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, beginTournament, playNextRound, runFullTournament, bestXI } from "../src/engine.js";

const run = (w, n) => { for (let i=0;i<n;i++) runFullTournament(w); return w; };
const text = w => JSON.stringify(w);

test("same seed, same universe, whoever else is running", () => {
  const alone = run(createWorld(42), 25), a = createWorld(42), b = createWorld(43);
  for (let i=0;i<25;i++) { runFullTournament(a); runFullTournament(b); }
  assert.equal(text(a), text(alone));
  const same = a.results.filter((r,i)=>r.first===b.results[i].first).length;
  assert.ok(same<=4, "neighbouring seeds share "+same+" of 25 champions");
});

test("qualifying: everyone plays the same number of matches and the table decides", () => {
  const w = run(createWorld(3), 12);
  for (let i=0;i<5;i++) {
    beginTournament(w); const P = w.pending;
    assert.equal(new Set(P.qualified).size, 64);
    for (const rows of Object.values(P.qualTables)) {
      assert.equal(new Set(rows.map(r=>r.w+r.d+r.l)).size, 1);
      rows.forEach((r,j)=>{ assert.equal(r.mp, r.w*3+r.d); if (j) { const q = rows[j-1]; assert.ok(q.mp>r.mp || (q.mp===r.mp && (q.gd>r.gd || (q.gd===r.gd && q.gf>=r.gf)))); assert.ok(q.through||!r.through); } });
    }
    P.groupTables.forEach(g=>g.standings.forEach(s=>assert.equal(s.P, 3)));
    runFullTournament(w);
  }
});

test("ratings only move between the two sides", () => {
  const w = createWorld(8), sum = () => Object.values(w.nations).reduce((s,n)=>s+n.rating,0), before = sum();
  run(w, 60); assert.ok(Math.abs(sum()-before)<1e-6);
});

test("shootouts stop the moment they're decided and always have a winner", () => {
  const w = createWorld(4); let seen = 0;
  for (let y=0;y<60;y++) { runFullTournament(w); w.lastTournament.rounds.forEach(r=>r.matches.forEach(m=>{
    if (!m.pens) { assert.notEqual(m.ga, m.gb); return; }
    seen++; assert.equal(m.ga, m.gb);
    const {sA,sB,kicks} = m.pensDetail, n = {A:0,B:0}, t = {A:0,B:0};
    kicks.forEach((k,i)=>{
      t[k.side]++; if (!k.miss) n[k.side]++;
      const left = s => Math.max(0,5-t[s]), over = t.A>=5&&t.B>=5 ? t.A===t.B&&n.A!==n.B : n.A>n.B+left("B")||n.B>n.A+left("A");
      assert.equal(over, i===kicks.length-1);
    });
    assert.deepEqual([n.A,n.B],[sA,sB]); assert.equal(m.pens, sA>sB?"A":"B");
  })); }
  assert.ok(seen>100);
});

test("prizes go to people who were there, and nobody has a past before their debut", () => {
  const w = run(createWorld(11), 5);
  for (let i=0;i<30;i++) {
    beginTournament(w);
    const before = new Map(); Object.values(w.nations).forEach(n=>n.squad.forEach(p=>before.set(p.id,{titles:p.titles, flag:n.flag})));
    let r; do r = playNextRound(w); while (!r.done);
    const champ = w.lastTournament.champion;
    Object.values(w.nations).forEach(n=>n.squad.forEach(p=>{
      const b = before.get(p.id); if (p.titles>(b?b.titles:0)) assert.equal(b.flag, champ);
      (p.log||[]).forEach(l=>assert.ok(l.y>=p.debut, p.name+" played before their debut"));
    }));
    assert.ok(Object.values(w.nations).every(n=>bestXI(n.squad).length===11));
  }
});

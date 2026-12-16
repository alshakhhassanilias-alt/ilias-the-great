// Fast learner: 6 s per answer, ACC right, rounds until 70 min, DAYS days. Logs each round's content.
const { chromium } = require('playwright'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const DAYS = +process.argv[2] || 2, ACC = +process.argv[3] || 0.85, MINS = +process.argv[4] || 60, SECS = +process.argv[5] || 6;
(async () => { const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
 await p.goto('http://localhost:8765/index.html'); await sleep(300);
 await p.click('[data-act=onb][data-v="1"]'); await p.click('[data-act=onb][data-v="2"]'); await p.click('[data-act=lvlpick][data-v=new]'); await p.click('[data-act=onbdone]'); await sleep(200);
 await p.evaluate(([a, m]) => { window.__acc = a; window.__wwTest().S().prof.mins = m; }, [ACC, MINS]);
 for (let day = 1; day <= DAYS; day++) {
  for (let k = 1; k <= 12; k++) {
   const r = await p.evaluate(sec => { const T = window.__wwTest(), A = T.acts(); const H = T.H(); const minsBefore = (H.s || 0) / 60;
     if (minsBefore >= 70) return null;
     const pl = T.plan(), ds = T.dayState(), btn = (document.querySelector('[data-act=daily]') || {}).textContent;
     const before = T.R(); T.start('daily'); const R0 = T.R();
     if (!R0 || R0 === before || R0.i >= R0.q.length) return { minsBefore, empty: (document.getElementById('toast').textContent || '').slice(0, 60), ds };
     const c = { rev: 0, newW: 0, newS: 0, lesson: 0, drills: 0 }; R0.q.forEach(e => { if (e.t === 'lesson') c.lesson++; else if (/^g/.test(e.t)) c.drills++; else if (e.isNew && e.t === 'wIntro') c.newW++; else if (e.isNew && e.t === 'sMc') c.newS++; else if (!e.isNew) c.rev++; });
     let steps = 0;
     while (T.R() && T.R().i < T.R().q.length && steps < 3000) { const R = T.R(), e = R.q[R.i]; steps++;
       if (R.fb) { T.next(); continue; } T.H().s = (T.H().s || 0) + sec;
       if (e.t === 'wIntro') { A.introok(); continue; } if (e.t === 'pause') { A.tiredgo(); continue; } if (e.t === 'lesson') { A.lnext(); continue; }
       const ok = Math.random() < window.__acc; T.grade(ok, ok ? String(T.rightAnswer(e, e.x)) : 'falsch', ok ? { q: 'good' } : {}); }
     const h = T.H(); return { minsBefore: Math.round(minsBefore), btn, plan: pl.newW + '+' + pl.newS, c, steps, learnedToday: (h.w || 0) + (h.g || 0), dsBefore: ds.enough ? ds.reason : '-' };
   }, SECS);
   if (!r) break; console.log(`day ${day} round ${k}:`, JSON.stringify(r));
   await p.evaluate(() => window.__wwTest().go('home'));
   if (r.empty) break;
  }
  await p.evaluate(() => { const T = window.__wwTest(), S = T.S(), D = 864e5;
    Object.values(S.it).forEach(r => { r[1] -= D; r[5] -= D; });
    const h = {}; Object.keys(S.hist).forEach(k => { h[T.dstr(new Date(k + 'T12:00').getTime() - D)] = S.hist[k]; }); S.hist = h;
    S.prof.start -= D; S.prof.target -= D; if (S.lastDay) S.lastDay = T.dstr(new Date(S.lastDay + 'T12:00').getTime() - D); (S.mist || []).forEach(m => m.t -= D); });
 }
 console.log('errors', errs); await b.close(); })();

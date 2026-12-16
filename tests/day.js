// Follows the home screen's main button like a learner would, for DAYS days. Fast learner (SECS per answer).
const { chromium } = require('playwright'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const DAYS = +process.argv[2] || 2, ACC = +process.argv[3] || 0.85, MINS = +process.argv[4] || 60, SECS = +process.argv[5] || 6, AIM = +process.argv[6] || 70;
const MOCK = () => { const sample = async () => ({ text: 'Gut!' }); sample.json = async () => ({}); window.claude = { use: n => Promise.resolve(n === 'sample' ? sample : null) }; };
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 400, height: 860 } }); await ctx.addInitScript(MOCK); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
 await p.goto('http://localhost:8765/index.html'); await sleep(400);
 await p.click('[data-act=onb][data-v="1"]'); await p.click('[data-act=onb][data-v="2"]'); await p.click('[data-act=lvlpick][data-v=new]'); await p.click('[data-act=onbdone]'); await sleep(200);
 await p.evaluate(([a, m]) => { window.__acc = a; window.__wwTest().S().prof.mins = m; }, [ACC, MINS]);
 for (let day = 1; day <= DAYS; day++) {
  const log = [];
  for (let k = 0; k < 25; k++) {
   await p.evaluate(() => window.__wwTest().go('home')); await sleep(30);
   const btn = await p.$eval('.board:not([hidden]) .btn.pri', e => ({ t: e.textContent.trim(), act: e.dataset.act, v: e.dataset.v || '' })).catch(() => null);
   const mins = await p.evaluate(() => Math.round((window.__wwTest().H().s || 0) / 60));
   if (!btn || mins >= AIM) { log.push(`[${mins}m] ${btn ? 'stop: reached ' + AIM + ' min' : 'REST BOARD'}`); break; }
   const r = await p.evaluate(([btn, sec]) => { const T = window.__wwTest(), A = T.acts(), H = T.H();
     if (btn.act === 'go' && btn.v === 'dialog') { H.hr = 1; H.lr = 1; H.s += 360; return 'Hören (6 min)'; }
     if (btn.act === 'go' && btn.v === 'reader') { H.rd = 1; H.lr = 1; H.s += 480; return 'Lesen (8 min)'; }
     if (btn.act === 'chat') { H.tu = 5; H.s += 600; return 'Tutor (10 min)'; }
     const before = T.R(); if (btn.act === 'deep') T.start('deep'); else T.start('daily');
     const R0 = T.R(); if (!R0 || R0 === before || R0.i >= R0.q.length) return 'NOTHING: ' + document.getElementById('toast').textContent.slice(0, 50);
     const c = { rev: 0, newW: 0, newS: 0, produce: 0, drills: 0 }; R0.q.forEach(e => { if (/^g/.test(e.t)) c.drills++; else if (e.isNew && e.t === 'wIntro') c.newW++; else if (e.isNew && e.t === 'sMc') c.newS++; else if (e.free) c.produce++; else if (!e.isNew && e.t !== 'lesson') c.rev++; });
     let steps = 0, s0 = H.s;
     while (T.R() && T.R().i < T.R().q.length && steps < 3000) { const R = T.R(), e = R.q[R.i]; steps++;
       if (R.fb) { T.next(); continue; } T.H().s += sec;
       if (e.t === 'wIntro') { A.introok(); continue; } if (e.t === 'pause') { A.tiredgo(); continue; } if (e.t === 'lesson') { A.lnext(); continue; }
       const ok = Math.random() < window.__acc; T.grade(ok, ok ? String(T.rightAnswer(e, e.x)) : 'falsch', ok ? { q: 'good' } : {}); }
     return `${R0.title} (${Math.round((T.H().s - s0) / 60)} min): ` + Object.entries(c).filter(([, v]) => v).map(([k, v]) => v + ' ' + k).join(', ');
   }, [btn, SECS]);
   log.push(`[${mins}m] "${btn.t}" → ${r}`);
  }
  const h = await p.evaluate(() => { const H = window.__wwTest().H(); return `learned today ${(H.w || 0) + (H.g || 0)}, reviews ${H.rv || 0}`; });
  console.log(`=== DAY ${day} (${MINS}-min goal) · ${h}\n  ` + log.join('\n  '));
  await p.evaluate(() => { const T = window.__wwTest(), S = T.S(), D = 864e5;
    Object.values(S.it).forEach(r => { r[1] -= D; r[5] -= D; });
    const h = {}; Object.keys(S.hist).forEach(k => { h[T.dstr(new Date(k + 'T12:00').getTime() - D)] = S.hist[k]; }); S.hist = h;
    S.prof.start -= D; S.prof.target -= D; if (S.lastDay) S.lastDay = T.dstr(new Date(S.lastDay + 'T12:00').getTime() - D); (S.mist || []).forEach(m => m.t -= D); });
 }
 console.log('errors', errs); await b.close(); })();

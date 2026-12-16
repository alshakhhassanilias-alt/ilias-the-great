const { chromium } = require('playwright'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const MOCK = () => { const sample = async (q) => ({ text: String(q).includes('Translate') ? 'I have been living in Hamburg for a year.' : 'Hamburg = Hamburg (city in northern Germany)' }); sample.json = async () => ({}); window.claude = { use: n => Promise.resolve(n === 'sample' ? sample : null) }; };
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); await ctx.addInitScript(MOCK); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
 await p.goto('http://localhost:8765/index.html'); await sleep(400);
 await p.click('[data-act=onb][data-v="1"]'); await p.click('[data-act=onb][data-v="2"]'); await p.click('[data-act=lvlpick][data-v=new]'); await p.click('[data-act=onbdone]'); await sleep(200);
 // a grammar sentence exercise answered wrong
 await p.evaluate(() => { const T = window.__wwTest(); T.start('station', { id: 's01' }); });
 await sleep(100);
 for (let i = 0; i < 80; i++) { const t = await p.evaluate(() => { const R = window.__wwTest().R(); return R.q[R.i] && R.q[R.i].t; }); if (t === 'sMc') break; await p.evaluate(() => { const T = window.__wwTest(), R = T.R(), e = R.q[R.i]; if (R.fb) return T.next(); if (e.t === 'wIntro') return T.acts().introok(); if (e.t === 'lesson') return T.acts().lnext(); T.grade(true, String(T.rightAnswer(e, e.x)), { q: 'good' }); }); }
 const before = await p.$$('.tw'); console.log('word buttons visible while answering:', before.length);
 await p.evaluate(() => { const T = window.__wwTest(), R = T.R(), e = R.q[R.i]; T.grade(false, 'falsch'); });
 await sleep(50); console.log('cheer line:', await p.$eval('.cheer', e => e.textContent).catch(() => 'none'));
 const tws = await p.$$('.fb .tw'); console.log('tappable words after answering:', tws.length);
 await tws[1].click(); await sleep(80); console.log('tap word 2 →', await p.$eval('.why.look', e => e.textContent));
 await p.screenshot({ path: __dirname + '/tap.png' });
 // break offer after 25 minutes of work, and no tiredness pause even with many mistakes
 await p.evaluate(() => { const T = window.__wwTest(); T.go('home'); T.start('daily'); T.H().s = 26 * 60; });
 let sawBreak = false, sawTired = false;
 for (let i = 0; i < 120; i++) { const st = await p.evaluate(() => { const T = window.__wwTest(), R = T.R(), e = R.q[R.i]; if (!e) return 'end'; if (R.fb) { T.next(); return ''; } if (e.t === 'pause') return e.why; if (e.t === 'wIntro') { T.acts().introok(); return ''; } if (e.t === 'lesson') { T.acts().lnext(); return ''; } T.grade(false, 'x'); return ''; });
   if (st === 'break') { sawBreak = true; await p.screenshot({ path: __dirname + '/break.png' }); await p.click('[data-act=brkstart]'); await sleep(1200); console.log('break timer shows:', await p.textContent('#brkt')); await p.click('[data-act=brkback]'); }
   if (st === 'tired' || st === 'time') sawTired = true; if (st === 'end') break; }
 console.log('break offered:', sawBreak, '| tiredness pause shown (should be false):', sawTired);
 console.log('errors', errs); await b.close(); })();

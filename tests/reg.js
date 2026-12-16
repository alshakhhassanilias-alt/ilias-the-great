const { chromium } = require('playwright'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const MOCK = () => { const sample = async () => ({ text: 'Hallo! Wie geht es dir?###Perfekt ✓' }); sample.json = async () => ({}); const tts = { speak: () => Promise.resolve({}), stop: () => Promise.resolve(), onState: () => () => {} };
  window.claude = { use: n => Promise.resolve({ sample, tts }[n] || null) }; };
(async () => { const b = await chromium.launch(); const errs = []; let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
 for (const scheme of ['light', 'dark']) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme }); await ctx.addInitScript(MOCK); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(scheme + ': ' + e.message));
  await p.goto('http://localhost:8765/index.html'); await sleep(400);
  await p.click('[data-act=onb][data-v="1"]'); await p.click('[data-act=onb][data-v="2"]'); await p.click('[data-act=lvlpick][data-v=new]'); await p.click('[data-act=onbdone]'); await sleep(200);
  // a real session through the UI with random answers
  if (scheme === 'light') { await p.click('[data-act=daily]'); let n = 0;
  for (; n < 900; n++) { await sleep(5); if (await p.$('.hero-n')) break;
    for (const sel of ['[data-act=introok]', '[data-act=tiredgo]', '[data-act=next]', '[data-act=skip]']) { const el = await p.$(sel); if (el) { await el.click({ timeout: 3000 }).catch(() => {}); break; } }
    if (await p.$('[data-act=lnext]')) { for (const o of await p.$$('.qcheck .opt:not([disabled])')) await o.click().catch(() => {}); await p.click('[data-act=lnext]').catch(() => {}); continue; }
    const o = await p.$$('.opt:not([disabled]), .g3 button:not([disabled])'); if (o.length) { await o[Math.random() * o.length | 0].click({ timeout: 3000 }).catch(() => {}); continue; }
    const tk = await p.$$('.pool .tk:not(.used)'); const chk = await p.$('[data-act=check]:not([disabled])'); if (tk.length && !chk) { await tk[0].click(); continue; }
    if (chk && !(await p.$('#ans'))) { await chk.click(); continue; }
    const fx = await p.$$('[data-act=fixtap]:not([disabled])'); if (fx.length) { await fx[0].click(); continue; }
    if (await p.$('#ans')) { await p.fill('#ans', 'test'); await p.click('[data-act=check]'); } }
  ok(await p.$('.hero-n'), scheme + ': session reached the end (' + n + ' steps)'); }
  for (const v of ['home', 'course', 'words', 'practice', 'me']) { await p.evaluate(v => window.__wwTest().go(v), v); await sleep(60);
    const ov = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1); ok(!ov, scheme + ': no horizontal overflow on ' + v); }
  for (const v of ['fehler', 'gram', 'read', 'hoeren', 'method']) { await p.evaluate(v => window.__wwTest().go(v), v); await sleep(60); ok(await p.$eval('h1', e => e.textContent.length > 2).catch(() => false), scheme + ': view ' + v + ' renders'); }
  await p.evaluate(() => window.__wwTest().go('home')); await sleep(60);
  ok(await p.$eval('.board:not([hidden]) .btn.pri', e => e.textContent.trim()).catch(() => '') !== '', scheme + ': home has a main button');
  await p.click('#nav [data-v=practice]'); await p.click('[data-act=deep]').catch(() => {}); await sleep(50);
  await p.evaluate(() => window.__wwTest().go('me')); await sleep(80); ok(/version \d{4}-\d\d-\d\d/.test(await p.textContent('#app')), scheme + ': version shown in Ich');
  if (scheme === 'light') { await p.evaluate(() => window.__wwTest().go('home')); await sleep(80); await p.screenshot({ path: __dirname + '/home.png', fullPage: true }); }
  await ctx.close();
 }
 // answer checker
 const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:8765/index.html'); await sleep(300);
 const res = await p.evaluate(() => { const T = window.__wwTest(), W = s => T.WORDS.find(w => w.ans === s), r = [];
   const c = (n, x, okv) => r.push([n, x && x.ok === okv]);
   c('Mutter exact', T.checkWord(W('die Mutter'), 'die Mutter'), true); c('Butter≠Mutter', T.checkWord(W('die Mutter'), 'die Butter'), false); c('Muter typo', T.checkWord(W('die Mutter'), 'die Muter'), true);
   c('no article', T.checkWord(W('der Tisch'), 'Tisch'), false); c('fahrt≠fährt', T.checkGram('fährt', 'fahrt'), false); c('einen≠einem', T.checkGram('einem', 'einen'), false);
   c('dem/den sentence', T.checkSent('Ich gebe dem Mann das Buch.', 'Ich gebe den Mann das Buch.'), false); c('stem typo sentence', T.checkSent('Wir haben gestern gegessen.', 'Wir haben gestern gegesen.'), true);
   r.push(['zeichnen du', T.conjRegular('zeichnen', 'du') === 'zeichnest']); r.push(['morgen not a verb', W('morgen').kind !== 'v']); return r; });
 res.forEach(([n, v]) => ok(v, 'checker: ' + n));
 console.log(fails ? fails + ' FAILED' : 'ALL PASSED', '| page errors:', errs.length ? errs : 'none'); await b.close(); })();

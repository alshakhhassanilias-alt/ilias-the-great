/**
 * Browser smoke test (Playwright + the preinstalled Chromium).  Usage:  npm run build && npm run e2e
 * Starts `vite preview`, plays through the main loop on desktop and mobile viewports and fails on any
 * console error or broken assertion.
 */
import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';

const PORT = 4179;
const URL = `http://127.0.0.1:${PORT}/`;
const exe = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--host', '127.0.0.1'], { stdio: 'ignore' });
let failures = 0;
const check = (name, cond, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name} ${extra}`); if (!cond) failures++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 40; i++) { try { await fetch(URL); break; } catch { await sleep(250); } }

const browser = await chromium.launch({ executablePath: exe });
const errors = [];
const watch = (pg) => { pg.on('console', (m) => m.type() === 'error' && errors.push(m.text())); pg.on('pageerror', (e) => errors.push(String(e.stack))); };

async function startGame(pg, country, opts = {}) {
  await pg.addInitScript(() => { try { localStorage.setItem('wo-tutorial-1', '1'); } catch {} });
  await pg.goto(URL);
  await pg.waitForSelector('.start');
  await pg.fill('input[type=search]', country);
  await pg.click(`.picklist button:has-text("${country}")`);
  if (opts.noAlliances) await pg.click('label.check:has-text("Defensive alliances") input');
  await pg.click(`button:has-text("Lead ${country}")`);
  await pg.waitForSelector('.app');
  await quiet(pg, true);
}
// quiet: no ordinary events and no new situations from the director (director.ts), so the checks see only what they set up
const quiet = (pg, on) => pg.evaluate((o) => { const s = window.__store.state; s.stats.lawCard = o ? 1e9 : s.tick; s.lastEventTick = o ? 1e9 : s.tick; s.dir = o ? { next: 1e9, opened: true, told: [] } : { ...(s.dir ?? { opened: true, told: [] }), next: s.tick }; if (o && !s.crisis) s.nextCrisis = 1e9; }, on);
// the desktop's tabs open short, the detail folded: open every fold of the tab on the screen
const unfold = async (pg) => { for (let i = 0; i < 12; i++) { const f = pg.locator('.side-body .fold.shut > h3 > .fold-h').first(); if (!(await f.count())) break; await f.click(); } await new Promise((r) => setTimeout(r, 150)); };
// a decision waits in the home screen's list and opens beside it
const readOne = async (pg) => { await pg.evaluate(() => { const st = window.__store; st.select(st.state.player, null, false); st.setTab('overview'); }); await pg.locator('.needs .t-urgent .desk-do:has-text("Decide"), .needs .t-decision .desk-do').first().click(); };
async function answerEvent(pg) {
  const o = pg.locator('.papers .sign:not([disabled]), .event-opt:not([disabled])').first();
  if (await o.count()) { await o.click(); return true; }
  return false;
}
// the State of the Nation stops the clock every January: check it, choose a focus and begin the year
const sotn = { n: 0, ok: true };
const clearSotn = async (pg) => {
  // a war that escalates calls the war council, which wears the same frame: take its default plan
  if (await pg.locator('.order-go, .wc-go').count()) { await pg.click('.order-go, .wc-go'); await new Promise((r) => setTimeout(r, 200)); }
  if (!(await pg.locator('.sotn, .year-paper').count())) return false;
  const desk = (await pg.locator('.year-paper').count()) > 0; // (the desktop signs a paper, the phone has its sheet)
  // a situation that just arrived may be open over the plan: fold the inbox first
  await pg.evaluate(() => window.__store.openInbox(null)); await new Promise((r) => setTimeout(r, 100));
  sotn.n++;
  sotn.ok = sotn.ok && (await pg.locator(desk ? '.year-focus [role=radio]' : '.sotn-focus').count()) === 6 && (await pg.locator(desk ? '.year-words .year-table' : '.sotn-report .sotn-grade').count()) === 1;
  await pg.click(`${desk ? '.year-focus [role=radio]' : '.sotn-focus'} >> nth=1`); await pg.click(desk ? '.year-go' : '.sotn-go'); await new Promise((r) => setTimeout(r, 200));
  sotn.ok = sotn.ok && (await pg.locator('.sotn, .year-paper').count()) === 0 && (await pg.evaluate(() => window.__store.state.countries[window.__store.state.player].focus)) === 'science';
  return true;
};
const S = (pg) => pg.evaluate(() => { const st = window.__store, s = st.state, c = s.countries[s.player]; return { tick: s.tick, speed: st.speed, wars: s.wars.length, cash: c.eco.cash, capital: c.eco.capital, troops: c.mil.troops, vat: c.budget.taxVat, rev: c.eco.revenue }; });

// ---------------- desktop ----------------
{
  const pg = await browser.newPage({ viewport: { width: 1440, height: 860 } });
  watch(pg);
  await startGame(pg, 'Poland');
  const s0 = await S(pg);
  check('game starts paused at tick 0', s0.tick === 0 && s0.speed === 0);
  {
    // the desktop's map: the world in the dark, your own country in daylight
    const m = await pg.evaluate(async () => {
      const r = window.__map, s = window.__store.state; r.draw(); await new Promise((q) => setTimeout(q, 900)); r.draw();
      const v = r.baseView, d = r.bdpr, g = r.base.getContext('2d');
      const lum = (p) => { const [wx, wy] = window.__store.geo.provinces[p].seed, x = Math.round((wx * v.k + v.x) * d), y = Math.round((wy * v.k + v.y) * d); if (x < 9 || y < 9 || x > r.base.width - 9 || y > r.base.height - 9) return null; const a = g.getImageData(x - 6, y - 6, 12, 12).data; let n = 0; for (let i = 0; i < a.length; i += 4) n += (a[i] + a[i + 1] + a[i + 2]) / 3; return n / (a.length / 4); };
      const avg = (l) => l.reduce((x, y) => x + y, 0) / Math.max(1, l.length), all = s.owner.map((o, p) => [o, lum(p)]).filter((q) => q[1] !== null);
      return { night: r.night, mine: Math.round(avg(all.filter((q) => q[0] === s.player).map((q) => q[1]))), others: Math.round(avg(all.filter((q) => q[0] !== s.player).map((q) => q[1]))) };
    });
    check('the desktop map is dark, and your own country is in daylight', m.night && m.mine > 150 && m.others < 110, JSON.stringify(m));
    // the frame: the map runs to every edge, and nothing in the frame lies on anything else, in windows of every width
    const frame = () => pg.evaluate(() => {
      const box = (q) => { const l = [...document.querySelectorAll(q)].filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect()); return l.length ? { q, l: Math.min(...l.map((b) => b.left)), t: Math.min(...l.map((b) => b.top)), r: Math.max(...l.map((b) => b.right)), b: Math.max(...l.map((b) => b.bottom)) } : { q, missing: true }; };
      const parts = ['.who h1 button', '.who p', '.kpi', '.topbtns', '.tabs', '.side-body', '.timebox', '.cmd-form', '.map-zoom', '.mm-now'].map(box), bad = parts.filter((p) => p.missing).map((p) => `${p.q} is missing`), W = innerWidth, H = innerHeight, map = box('.map-wrap');
      for (const p of parts) if (p.l < 0 || p.t < 0 || p.r > W + 1 || p.b > H + 1) bad.push(`${p.q} leaves the window`);
      for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) { const a = parts[i], b = parts[j]; if (a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1) bad.push(`${a.q} lies on ${b.q}`); }
      const k = [...document.querySelectorAll('.kpi')].filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect()).sort((a, b) => a.left - b.left);
      for (let i = 1; i < k.length; i++) if (k[i].left < k[i - 1].right) bad.push('two numbers overlap');
      if (map.l > 0 || map.t > 0 || map.r < box('.side').l || map.b < H) bad.push('the map does not run to the edges');
      return bad;
    });
    const bad = [];
    for (const [w, h] of [[1920, 1080], [1240, 720], [1000, 700], [1440, 860]]) { await pg.setViewportSize({ width: w, height: h }); await sleep(350); for (const b of await frame()) bad.push(`${w}: ${b}`); }
    check('the frame fits every window: the map behind it, nothing on top of anything else', bad.length === 0, bad.join('; '));
  }
  await pg.evaluate(() => { const s = window.__store.state; s.inbox.push({ uid: 99, id: 'tax_demand', tick: s.tick, expires: s.tick + 200, urgent: false, data: {} }); window.__store.notify(); });
  await clearSotn(pg); await pg.click('button[aria-label="Very fast"]');
  await sleep(1500);
  // (every new game is its own world, so another decision, such as a storyline act, may also have arrived by now)
  check('a decision waits in the inbox without stopping the game', (await pg.evaluate(() => window.__store.state.inbox.some((x) => x.uid === 99))) && (await pg.locator('.needs .desk-do:has-text("Decide")').count()) >= 1 && (await pg.locator('.papers .paper').count()) === 0 && (await S(pg)).speed === 4 && (await S(pg)).tick > 5, JSON.stringify(await pg.evaluate(() => ({ speed: window.__store.speed, tick: window.__store.state.tick, needs: [...document.querySelectorAll('.needs .desk-item')].map((x) => x.innerText.replace(/\n/g, ' ')) }))));
  check('home: at most three things need you, one goal, and the rest is folded', (await pg.locator('.needs .desk-item').count()) <= 3 && (await pg.locator('.aim').count()) === 1 && (await pg.locator('.home-more .fold.shut').count()) === 1);
  await readOne(pg);
  check('expanding a decision shows its choices', (await pg.locator('.papers .sign').count()) >= 2);
  await pg.locator('.papers .sign:not([disabled])').first().click();
  check('answering a decision clears it', (await pg.locator('.papers .paper').count()) === 0);
  {
    // the papers (Paper.tsx): on the panel and not on the map, put aside while you look something up, signed by two for a treaty
    const put = () => pg.evaluate(() => { const st = window.__store, s = st.state, from = s.countries.findIndex((x) => x.name === 'Lithuania'); st.setSpeed(0); s.inbox = [{ uid: 97, id: 'tax_demand', tick: s.tick, expires: s.tick + 9, urgent: false, data: {} }]; s.offers = [{ id: 7001, from, kind: 'trade', tick: s.tick }]; st.inboxOpen = null; st.offerOpen = null; st.select(s.player, null, false); st.setTab('overview'); });
    await put(); await sleep(250);
    check('home: what you sign is paper, with the office it comes from', (await pg.locator('.needs .slip').count()) === 2 && /Ministry of Finance/.test(await pg.locator('.needs').innerText()) && /Government of Lithuania/.test(await pg.locator('.needs').innerText()));
    await readOne(pg); await sleep(450);
    const at = await pg.evaluate(() => { const p = document.querySelector('.paper').getBoundingClientRect(), a = document.querySelector('.side').getBoundingClientRect(); return { over: Math.round(a.left - p.left), text: document.querySelector('.paper').innerText, name: window.__store.state.countries[window.__store.state.player].cabinet.find((m) => m.role === 'finance').name }; });
    check('a decision is a letter from a ministry, signed by the minister, and lies on the panel', at.over < 6 && /Ministry of Finance/.test(at.text) && /For your signature/.test(at.text) && at.text.includes(at.name) && (at.text.match(/Sign here/g) ?? []).length >= 2, JSON.stringify({ over: at.over }));
    await pg.click('.tabs button:has-text("Economy")'); await sleep(200);
    const aside = (await pg.locator('.papers .paper').count()) === 0 && (await pg.locator('.paper-slip').count()) === 1 && (await pg.evaluate(() => window.__store.inboxOpen)) === 97;
    await pg.click('.paper-slip'); await sleep(200);
    check('a paper waits at the foot of the panel while you look something up', aside && (await pg.locator('.papers .paper').count()) === 1);
    await pg.locator('.papers .sign:not([disabled])').first().click(); await sleep(120);
    const copy = await pg.locator('.paper.gone .signed').count(), left = await pg.evaluate(() => window.__store.state.inbox.length);
    await sleep(1300);
    check('a signed paper shows your word, then leaves the desk; the game has moved on at once', copy === 1 && left === 0 && (await pg.locator('.paper.gone').count()) === 0);
    await pg.evaluate(() => { const st = window.__store; st.select(st.state.player, null, false); st.setTab('overview'); }); await sleep(150);
    await pg.locator('.needs .slip .desk-do').first().click(); await sleep(200);
    const lead = await pg.evaluate(() => window.__store.state.countries.find((x) => x.name === 'Lithuania').leader.name), pact = await pg.locator('.paper').innerText();
    await pg.click('.side-sig.sign'); await sleep(200);
    check('an offer is a treaty with two names under it, and yours makes it real', pact.includes(lead) && /For Lithuania/.test(pact) && (await pg.evaluate(() => { const s = window.__store.state, x = s.countries.findIndex((y) => y.name === 'Lithuania'); return s.offers.length === 0 && Object.entries(s.treaties).some(([k, t]) => t.trade && k.match(/\d+/g).map(Number).sort().join() === [x, s.player].sort().join()); })));
    await pg.evaluate(() => window.__store.setSpeed(4));
  }
  await pg.evaluate(() => { const s = window.__store.state; s.inbox.push({ uid: 98, id: 'tax_demand', tick: s.tick, expires: s.tick + 200, urgent: false, data: {} }); window.__store.notify(); });
  await readOne(pg);
  const ht = (await S(pg)).tick; await sleep(1200);
  check('the clock holds while a decision is open', (await S(pg)).tick === ht && (await pg.evaluate(() => window.__store.heldBy)) === 'a decision');
  {
    // a card taller than the window used to be cut off, with its last answers out of reach
    const size = pg.viewportSize(); await pg.setViewportSize({ width: 1100, height: 560 }); await new Promise((r) => setTimeout(r, 600));
    const bx = await pg.locator('.paper-in').boundingBox(); await pg.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2);
    for (let i = 0; i < 6; i++) await pg.mouse.wheel(0, 400); await new Promise((r) => setTimeout(r, 300));
    const tall = await pg.evaluate(() => { const b = document.querySelector('.paper-in'), e = [...b.querySelectorAll('button')].pop(), r = e.getBoundingClientRect(), h = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { range: b.scrollHeight - b.clientHeight, top: b.scrollTop, reach: !!h && e.contains(h) }; });
    check('a card taller than the window scrolls to its last button', tall.range > 0 && tall.top > 0 && tall.reach, JSON.stringify(tall));
    await pg.setViewportSize(size); await new Promise((r) => setTimeout(r, 300));
    // nothing moves while you read: then the page must not be painted either (it used to be, sixty times a second)
    await pg.mouse.move(bx.x + bx.width / 2, bx.y + 20); await new Promise((r) => setTimeout(r, 7000));
    const idle = await pg.evaluate(async () => { let n = 0; const raf = window.requestAnimationFrame; window.requestAnimationFrame = (f) => { n++; return raf(f); }; await new Promise((r) => setTimeout(r, 1500)); window.requestAnimationFrame = raf; return { frames: n, moving: document.getAnimations().filter((a) => a.playState === 'running').map((a) => a.animationName) }; });
    check('a page on which nothing happens rests', idle.frames < 20 && !idle.moving.length, JSON.stringify(idle));
  }
  check('an open decision says what happens if it lapses', (await pg.locator('.lapse-line').count()) === 1);
  await answerEvent(pg); await sleep(800);
  check('the clock runs again once the decision is answered', (await S(pg)).tick > ht);
  await pg.evaluate(() => { const s = window.__store.state; s.log.push({ seq: s.logSeq++, tick: s.tick, text: 'TEST CAPITAL FALLS', kind: 'war', countries: [s.player], important: true, big: true, prov: 0 }); });
  await sleep(1200);
  check('breaking news shows a banner', (await pg.locator('.breaking').count()) === 1);
  await quiet(pg, true);
  check('home: the latest headlines, three at most, and no news line over the map', (await pg.locator('.head-line').count()) > 0 && (await pg.locator('.head-line').count()) <= 3 && (await pg.locator('.ticker').count()) === 0);
  await pg.evaluate(() => { const st = window.__store; st.openDrawer('world', 'news'); }); await sleep(150);
  check('the News tab tells stories in plain words, with the full record behind them', (await pg.locator('.nw h4').count()) > 0 && !/\p{Extended_Pictographic}/u.test(await pg.locator('.nw-list').innerText()));
  await pg.evaluate(() => { const st = window.__store; st.drawer = { ...st.drawer, open: 'none' }; st.notify(); });
  await clearSotn(pg); await pg.click('button[aria-label="Pause"]');
  await clearSotn(pg); await pg.click('button[aria-label="Very fast"]'); await sleep(2800); await clearSotn(pg); await pg.click('button[aria-label="Pause"]');
  const s1 = await S(pg);
  check('time advances at very fast speed and pauses', s1.tick > 10 && (await S(pg)).tick === s1.tick, `(tick ${s1.tick})`);
  // (the 1 January State of the Nation can open just as the clock crosses the year: put it away so it cannot cover the tabs)
  await pg.evaluate(() => { const s = window.__store.state; if (s.plan?.pending) { s.plan.pending = false; window.__store.notify(); } });
  await pg.click('.tabs button:has-text("Economy")');
  check('a tab opens on its main job, with the detail folded and its key number on the fold', (await pg.locator('.fin-grid').count()) === 0 && /(deficit|surplus) \$/.test(await pg.locator('.fold:has-text("Government finances") small').first().innerText()));
  await unfold(pg);
  {
    const fin = await pg.locator('.fin-grid').innerText();
    const top = await pg.locator('.kpi:has-text("Treasury") small').innerText();
    const bal = await pg.evaluate(() => { const st = window.__store, s = st.state, c = s.countries[s.player]; const e = c.eco, b = c.budget; return e.gdp * e.collection * (b.taxIncome * 0.5 + b.taxCorporate * 0.2 + b.taxVat * 0.55) > 0; });
    check('the budget names a deficit or a surplus the same way in the top bar and the Economy tab', bal && (/DEFICIT/i.test(fin) ? /deficit/.test(top) : /surplus/.test(top)));
  }
  await pg.locator('input[aria-label="Consumption tax (VAT)"]').fill('0.05');
  check('tax slider changes policy immediately', (await S(pg)).vat === 0.05);
  const k0 = (await S(pg)).capital;
  await pg.click('.build-tabs button:has-text("Development")');
  check('development: four ladders of named projects and five kinds of power station', (await pg.locator('.dev-track').count()) === 4 && (await pg.locator('.dev-src-btn').count()) === 5);
  await pg.click('.dev-track:has-text("Infrastructure") .btn');
  check('development: a rung goes under construction', (await pg.evaluate(() => window.__store.state.countries[window.__store.state.player].dev?.prog.length)) === 1);
  await pg.click('button:has-text("Build factories")');
  check('factory top-up adds capital instantly', (await S(pg)).capital > k0);
  await pg.click('.tabs button:has-text("Military")');
  const t0 = (await S(pg)).troops;
  await pg.click('button:has-text("Recruit +")');
  check('recruiting adds troops instantly', (await S(pg)).troops > t0);
  // map interaction: click Czechia's capital province
  const pos = await pg.evaluate(() => { const st = window.__store, m = window.__map, s = st.state; const c = s.countries.find((x) => x.name === 'Czechia'); const sd = st.geo.provinces[c.capital].seed; const b = document.querySelector('.map-wrap').getBoundingClientRect(); return { x: sd[0] * m.view.k + m.view.x + b.left, y: sd[1] * m.view.k + m.view.y + b.top }; });
  await pg.mouse.move(pos.x, pos.y); await sleep(200);
  check('hover tooltip shows country', (await pg.locator('.map-tip').count()) > 0 && (await pg.locator('.map-tip').innerText()).includes('Czechia'));
  await pg.mouse.click(pos.x, pos.y); await sleep(200);
  check('clicking the map selects the country', (await pg.locator('.side-head h2').innerText()) === 'Czechia');
  const kz = await pg.evaluate(() => window.__map.view.k);
  await pg.mouse.wheel(0, -500); await sleep(150);
  check('mouse wheel zooms', (await pg.evaluate(() => window.__map.view.k)) > kz);
  // diplomacy + war + fronts
  await pg.click('.tabs button:has-text("Diplomacy")');
  await pg.click('button:has-text("Negotiate…")');
  check('the negotiating table shows what they want, the odds and the factors', (await pg.locator('.nego-paper .paper').count()) === 1 && /%|refuse/.test(await pg.locator('.nego-chance').innerText()) && (await pg.locator('.nego-why li').count()) >= 2 && /What they want/.test(await pg.locator('.talks').innerText()));
  await pg.click('.nego-paper .linkbtn:has-text("Leave the table")');
  check('walking away closes the table', (await pg.locator('.nego-paper, .talks').count()) === 0);
  await pg.click('button:has-text("Declare war")'); await pg.click('.btnrow button:has-text("Declare war")');
  check('declaring war takes effect immediately', (await S(pg)).wars >= 1);
  await pg.evaluate(() => { window.__store.state.settings.yearPlan = false; }); // the January pause is checked on its own below
  await clearSotn(pg); await pg.click('button[aria-label="Very fast"]');
  // wait for the moment itself (how many weeks pass per second depends on the machine)
  for (let i = 0; i < 32 && (await S(pg)).speed !== 0; i++) { if (await clearSotn(pg)) continue; await sleep(250); }
  // an urgent decision about to lapse stops the clock and says so; answer it and carry on
  const lastChance = (await S(pg)).speed === 0 && (await pg.locator('.needs .t-urgent, .waiting-pill').count()) > 0;
  if (!(await pg.locator('.papers .sign').count())) await readOne(pg).catch(() => {});
  await answerEvent(pg);
  await pg.evaluate(() => window.__store.openInbox(null));
  const tAns = (await S(pg)).tick;
  await clearSotn(pg); await pg.click('button[aria-label="Very fast"]'); await sleep(1500);
  check('an urgent decision pauses the game before it lapses, and play resumes after answering', lastChance && (await S(pg)).tick > Math.max(s1.tick + 1, tAns), `(tick ${(await S(pg)).tick}, from ${s1.tick}, lastChance ${lastChance}, speed ${(await S(pg)).speed}, inbox ${await pg.evaluate(() => window.__store.state.inbox.map((x) => x.id + (x.urgent ? '!' : '')).join(','))}, holds ${await pg.evaluate(() => JSON.stringify(window.__store.holds ?? null))}, council ${await pg.evaluate(() => Object.values(window.__store.state.warx ?? {}).some((x) => x.council))})`);
  // the State of the Nation: step to the next January and it opens, with the report card, the rivals and six foci
  await clearSotn(pg); await pg.click('button[aria-label="Pause"]');
  await pg.evaluate(() => { const st = window.__store; st.closeSplash(); st.state.settings.yearPlan = true; for (let i = 0; i < 60 && !st.state.plan.pending; i++) { st.state.inbox = []; st.stepOnce(); } st.notify(); });
  await sleep(500);
  check('the State of the Nation opens on 1 January with a graded report card and your rivals', /grade [SABCDF]/.test(await pg.locator('.year-sum').textContent()) && /the one to catch|right behind you|your nemesis/.test(await pg.locator('.year-words').textContent()) && (await pg.locator('.year-paper .paper .sign').count()) === 1);
  check('choosing a focus and beginning the year closes it and applies the focus', await clearSotn(pg) && sotn.ok);
  await pg.click('button[aria-label="Pause"]');
  // battles: zoom onto the front, click a battle marker, the report opens
  await clearSotn(pg); await pg.click('button[aria-label="Pause"]');
  await pg.evaluate(() => window.__store.openInbox(null));
  await pg.evaluate(() => { const s = window.__store.state; const R = window.__renderer; const b = R.geom.focusBox(s, s.player); R.focusBox([b[0], b[1], b[2] + 12, b[3]], 0, 440, false); });
  await sleep(900);
  // a war scene may still be moving the camera, or this war's fronts may be off the screen: look at a real front, and wait
  // until the markers stand still before clicking one that no panel covers (the decision tray sits over the bottom-left)
  let hits = [];
  for (let a = 0; a < 4 && !(await pg.locator('.battle-card').count()); a++) {
    await pg.evaluate((n) => {
      const st = window.__store, s = st.state, R = window.__renderer; st.closeCine(); st.closeSplash();
      const fr = s.wars.flatMap((w) => w.fronts), f = fr[n % Math.max(1, fr.length)];
      if (n > 0 && f) { const [x, y] = st.geo.provinces[f.prov].seed; R.focusBox([x - 14, y - 10, x + 14, y + 10], 0, 440, false); }
    }, a);
    let free = null;
    for (let k = 0, last = ''; k < 12; k++) {
      await sleep(250);
      hits = await pg.evaluate(() => window.__renderer.battleHits);
      const box = await pg.locator('.map-wrap').boundingBox();
      free = await pg.evaluate(({ hs, bx, by }) => { const h = hs.find((q) => document.elementFromPoint(bx + q.x, by + q.y)?.classList.contains('map-canvas')); return h ? { x: bx + h.x, y: by + h.y } : null; }, { hs: hits, bx: box.x, by: box.y });
      const now = JSON.stringify(free); if (free && now === last) break; last = now;
    }
    if (free) { await pg.mouse.click(free.x, free.y); await sleep(300); }
  }
  check('clicking a battle opens the battle report', hits.length > 0 && (await pg.locator('.battle-card').count()) === 1, `(${hits.length} battles)`);
  if (await pg.locator('.battle-card .x').count()) await pg.click('.battle-card .x');
  // drawing the war plan: a stroke into the enemy with the real mouse, a date, the order
  {
    const at = await pg.evaluate(() => {
      const st = window.__store, s = st.state;
      if (!s.wars.some((w) => w.attackers.includes(s.player) || w.defenders.includes(s.player))) return null;
      const before = st.speed; st.openWarPlan(); void before;
      return true;
    });
    if (at) {
      await sleep(1300);
      const line = await pg.evaluate(() => {
        const st = window.__store, s = st.state, r = window.__renderer, box = document.querySelector('.map-wrap').getBoundingClientRect(), bar = document.querySelector('.plan-bar').getBoundingClientRect();
        const xy = (p) => { const q = st.geo.provinces[p].seed; return { x: q[0] * r.view.k + r.view.x + box.left, y: q[1] * r.view.k + r.view.y + box.top }; };
        const ok = (a) => a.x > box.left + 70 && a.x < box.right - 10 && a.y > box.top + 10 && a.y < bar.top - 8;
        const foes = new Set(s.wars.flatMap((w) => (w.attackers.includes(s.player) ? w.defenders : w.defenders.includes(s.player) ? w.attackers : [])));
        for (const p of s.countries[s.player].provinces) for (const q of st.geo.adj[p]) if (foes.has(s.owner[q]) && ok(xy(p)) && ok(xy(q))) return { a: xy(p), b: xy(q) };
        return null;
      });
      if (line) {
        await pg.mouse.move(line.a.x, line.a.y); await pg.mouse.down(); await pg.mouse.move(line.b.x, line.b.y, { steps: 12 }); await pg.mouse.up(); await sleep(200);
        check('drawing into the enemy makes an attack, with its odds', (await pg.locator('.pl-list li.main').count()) === 1 && /against/.test(await pg.locator('.pl-list li.main').innerText()));
        await pg.click('.pl-set button:has-text("In 4 weeks")'); await pg.click('.plan-bar .primary'); await sleep(200);
        check('the order is given: the army gathers and the map button counts the weeks', await pg.evaluate(() => window.__store.state.warplan?.go === window.__store.state.tick + 4) && /wk/.test(await pg.locator('.pl-btn').innerText()));
        await pg.evaluate(() => { const st = window.__store; delete st.state.warplan; st.speed = 0; st.notify(); });
      } else { check('drawing into the enemy makes an attack, with its odds', true, '(no land border in view: skipped)'); await pg.evaluate(() => window.__store.closeWarPlan()); }
    }
  }
  // war support + supply lines: the top bar pill opens the home front
  const atWarNow = await pg.evaluate(() => window.__store.state.wars.some((w) => w.attackers.includes(window.__store.state.player) || w.defenders.includes(window.__store.state.player)));
  if (atWarNow) {
    await pg.click('.ws-kpi');
    await sleep(200);
    const body = (await pg.locator('.side-body').evaluate((el) => el.textContent ?? '')).toLowerCase(); // textContent: sections below the fold skip rendering (content-visibility), so innerText leaves them out
    check('war support shows in the top bar and opens the home front with supply lines', body.includes('home front') && body.includes('supply lines') && (await pg.locator('.ws-big').count()) === 1);
    const ws0 = await pg.evaluate(() => window.__store.state.countries[window.__store.state.player].mil.warSupport);
    await pg.click('button:has-text("Propaganda campaign")');
    check('a propaganda campaign raises war support', (await pg.evaluate(() => window.__store.state.countries[window.__store.state.player].mil.warSupport)) > ws0);
    // an attack the scouts have seen: a red arrow on the map, a sentence on the war plan card
    const seen = await pg.evaluate(() => {
      const st = window.__store, s = st.state, w = s.wars.find((x) => x.attackers.includes(s.player) || x.defenders.includes(s.player));
      if (!w) return null;
      const by = (w.attackers.includes(s.player) ? w.defenders : w.attackers)[0], prov = s.countries[s.player].provinces[0];
      st.speed = 0; for (const x of s.wars) delete x.offs; // (real ones may be under way; the generals make new plans next week)
      w.offs = [{ by, prov, set: s.tick, go: s.tick + 4, blow: 0, won: 0, seen: true }]; st.notify();
      return st.geo.provinces[prov].name;
    });
    if (seen) {
      await sleep(500);
      const t = await pg.locator('.pl-threat').first().innerText().catch(() => '');
      check('an attack being prepared against you is announced, with the place and the weeks', t.includes(seen) && /about 4 weeks/.test(t), t.slice(0, 120));
      await pg.evaluate(() => { const st = window.__store, s = st.state, w = s.wars.find((x) => x.attackers.includes(s.player) || x.defenders.includes(s.player)); delete w.offs; st.notify(); });
    }
    // a country about to join the war: on the home screen and in the Military tab, with a price to keep it out
    const third = await pg.evaluate(() => {
      const st = window.__store, s = st.state, w = s.wars.find((x) => x.attackers.includes(s.player) || x.defenders.includes(s.player));
      if (!w) return null;
      const c = s.countries.find((x) => x.alive && x.id !== s.player && !s.wars.some((v) => v.attackers.includes(x.id) || v.defenders.includes(x.id)));
      s.brink = [{ w: w.id, c: c.id, side: w.attackers.includes(s.player) ? 1 : 0, against: s.player, why: 'chance', heat: 0.62, since: s.tick, go: s.tick + 3 }];
      s.countries[s.player].politics.pc = 40; s.inbox = []; s.countries[s.player].eco.cash = 1e5; st.select(s.player, null, false); st.setTab('overview'); st.notify();
      return c.name;
    });
    if (third) {
      await sleep(400);
      check('a country about to join your enemies is on the home screen, with the weeks', /could join your enemies in 3 weeks/.test(await pg.locator('.needs').innerText()));
      await pg.click('.tabs button:has-text("Military")'); await sleep(200);
      const row = pg.locator('.wj-row.them').first();
      check('the war panel says who could join, why, and what it costs to keep them out', (await row.innerText()).includes(third) && /and you are busy/.test(await row.innerText()) && /8 capital/.test(await row.innerText()));
      await row.locator('button').click(); await sleep(200);
      const after = await pg.evaluate(() => { const s = window.__store.state; return { pc: s.countries[s.player].politics.pc, left: s.brink.length }; });
      check('keeping them out costs the price and sends them home', after.pc === 32 && after.left === 0, JSON.stringify(after));
    }
  } else check('war support shows in the top bar and opens the home front with supply lines', true, '(war already over: skipped)');
  // goals tab
  await pg.evaluate(() => window.__store.select(window.__store.state.player, null, false));
  await pg.click('.tabs button:has-text("Goals")'); await unfold(pg);
  check('the Goals tab shows objectives and the country check-up', (await pg.locator('.goal-card').count()) >= 1 && (await pg.locator('.check-row').count()) >= 5);
  await pg.click('.tabs button:has-text("Home")'); await unfold(pg);
  check('the cabinet briefs you: four named ministers with portraits', (await pg.locator('.minister').count()) === 4 && (await pg.locator('.minister .portrait').count()) === 4);
  await pg.click('.min-head >> nth=0');
  check('a minister reports concrete numbers and can be replaced', /GDP/.test(await pg.locator('.min-more').innerText()) && (await pg.locator('.min-more button:has-text("Replace")').count()) === 1);
  await pg.evaluate(() => { const st = window.__store, s = st.state; const ru = s.countries.findIndex((x) => x.name === 'Russia'); s.offers = []; s.lastRipple = undefined; s.review = undefined; s.stats.cableSeq = (s.stats.cableSeq || 0) + 1; (s.cables ||= []).push({ tick: s.tick, from: ru, text: 'A test of the cable desk, from Moscow.', mood: 'cold', seq: s.stats.cableSeq }); st.notify(); });
  await sleep(100);
  // on the desktop a leader's messages do not pop up: they wait in that leader's dossier
  check('no diplomatic cable pops up over the map', (await pg.locator('.notes-col .cable').count()) === 0);
  await pg.evaluate(() => { const st = window.__store; st.select(st.state.countries.findIndex((x) => x.name === 'Russia'), null, false); st.setTab('overview'); });
  await sleep(200);
  check("a leader's latest message is in their dossier", /cable desk/.test(await pg.locator('.leader-quote').first().innerText()));
  await pg.evaluate(() => { const st = window.__store; st.select(st.state.player, null, false); });
  await pg.click('.tabs button:has-text("Politics")'); await unfold(pg);
  check('the Politics tab shows six factions, a parliament and political capital', (await pg.locator('.faction').count()) === 6 && (await pg.locator('.hemicycle circle').count()) >= 95 && (await pg.locator('.pc-big b').count()) === 1);
  const lawsBefore = await pg.evaluate(() => { const s = window.__store.state; const c = s.countries[s.player]; c.politics.pc = 100; window.__store.notify(); return c.politics.laws.length; });
  await pg.click('.law-head:has-text("Universal Healthcare")');
  await pg.click('.law.open .btn.primary');
  await pg.waitForSelector('.scene.bill');
  check('introducing a law opens the whip\'s room with the headcount and every faction\'s benches', (await pg.locator('.bench:not(.the-bill)').count()) >= 5 && (await pg.locator('.bill-chamber circle').count()) === 400 && /of 400 would vote for it/.test(await pg.locator('.scene.bill').innerText()) && (await pg.locator('.bill-banner').count()) === 0);
  const yes0 = await pg.evaluate(() => Math.round(window.__store.state.countries[window.__store.state.player].politics.bill ? 1 : 0));
  await pg.locator('.bench').first().click();
  await pg.locator('.bill-act:not([disabled]):has-text("Whip")').click();
  check('a move in the whip\'s room is made and noted', yes0 === 1 && (await pg.evaluate(() => window.__store.state.countries[window.__store.state.player].politics.bill.used.length)) === 1);
  await pg.evaluate(() => { const b = window.__store.state.countries[window.__store.state.player].politics.bill; for (const f of Object.keys(b.seats)) b.lock[f] = 0.9; window.__store.notify(); });
  await pg.click('.bill-call');
  await pg.click('.vn-skip').catch(() => {});
  await pg.waitForSelector('.vn-sign');
  check('vote night: the roll call ends in a verdict and the law is in force', /It passes/.test(await pg.locator('.roll-verdict').innerText()) && (await pg.locator('.law-paper').count()) === 1 && (await pg.evaluate(() => { const s = window.__store.state; return s.countries[s.player].politics.laws.length; })) === lawsBefore + 1);
  await pg.click('.vn-sign');
  await pg.click('.tabs button:has-text("Goals")'); await unfold(pg);
  check('the Goals tab shows the national path for the country', (await pg.locator('.path-node').count()) >= 6 && /Bastion of the East/i.test(await pg.locator('.side-body').evaluate((el) => el.textContent ?? '')));
  await pg.evaluate(() => { const s = window.__store.state; const c = s.countries[s.player]; c.politics.pc = 100; c.eco.cash = 1e13; window.__store.notify(); });
  await pg.click('.path-node:has-text("Silicon Vistula")');
  await pg.click('.path-detail .btn.primary');
  check('a national project can be started', (await pg.evaluate(() => { const s = window.__store.state; return s.countries[s.player].nat?.active?.id; })) === 'pl_vistula');
  await pg.click('.tabs button:has-text("Military")'); await unfold(pg);
  await pg.click('.prog:has-text("Drone Corps") .btn');
  check('a weapons programme can be started from the Military tab', (await pg.evaluate(() => { const s = window.__store.state; return (s.countries[s.player].progs ?? []).length; })) === 1);
  await clearSotn(pg); await pg.click('button[aria-label="Pause"]');
  // save / load
  await clearSotn(pg); await pg.click('button[aria-label="Menu"]'); await pg.click('.pause-menu button:has-text("Save game")');
  await pg.fill('#save-name', 'E2E test save'); await pg.click('.sv-new button[type=submit]'); await sleep(400);
  const saved = (await S(pg)).tick;
  check('a named save appears in the save list', await pg.evaluate(() => window.__store.saveList.some((m) => m.name === 'E2E test save')));
  await clearSotn(pg); await pg.click('button[aria-label="Very fast"]'); await sleep(800); await clearSotn(pg); await pg.click('button[aria-label="Pause"]');
  await clearSotn(pg); await pg.click('button[aria-label="Menu"]'); await pg.click('.pause-menu button:has-text("Load game")');
  await pg.click('.sv-row:has-text("E2E test save") button:has-text("Load")'); await pg.click('.ask button:has-text("Load")'); await sleep(400);
  check('save then load restores the earlier state', (await S(pg)).tick === saved);
  await pg.keyboard.press('F5'); await sleep(400);
  check('F5 quick saves', await pg.evaluate(() => window.__store.saveList.some((m) => m.name === 'Quicksave')));
  await clearSotn(pg); await pg.click('button[aria-label="Menu"]'); await pg.click('.pause-menu button:has-text("Settings")');
  check('settings has display, sound and controls', (await pg.locator('.set-tabs button').count()) === 4);
  await pg.click('.set-tabs button:has-text("Controls")');
  await pg.click('.kb-row:has-text("Pause / resume") .kb-key'); await pg.keyboard.press('KeyK');
  check('a key can be rebound', (await pg.locator('.kb-row:has-text("Pause / resume") .kb-key').innerText()) === 'K');
  await pg.click('button:has-text("Restore default keys")');
  await pg.keyboard.press('Escape'); await sleep(100);
  await pg.close();
}
// ---------------- Legacy mode ----------------
{
  const pg = await browser.newPage({ viewport: { width: 1440, height: 860 } });
  watch(pg);
  await pg.addInitScript(() => { try { localStorage.setItem('wo-tutorial-1', '1'); } catch {} });
  await pg.goto(URL);
  await pg.waitForSelector('.start');
  await pg.click('.mode-card:has-text("Legacy")');
  await pg.fill('input[type=search]', 'Poland'); await pg.click('.picklist button:has-text("Poland")');
  await pg.click('.start-side .foot .btn.primary');
  await pg.waitForSelector('.app');
  await pg.waitForSelector('.oath-paper');
  check('Legacy: taking office lays an oath with five promises on the desk', (await pg.locator('.oath-paper [role=checkbox]').count()) === 5 && (await pg.locator('.agenda-draft').count()) === 0);
  for (const i of [0, 1, 3]) await pg.click(`.oath-paper [role=checkbox] >> nth=${i}`);
  check('Legacy: no more than three promises', await pg.locator('.oath-paper [role=checkbox] >> nth=2').isDisabled());
  await pg.click('.oath-go');
  check('Legacy: the chosen promises become the agenda', (await pg.evaluate(() => window.__store.state.legacy.agenda.length)) === 3 && (await pg.locator('.oath-paper').count()) === 0);
  await pg.click('.legacy-chip');
  const dossier = (await pg.locator('.legacy-modal').innerText()).toLowerCase();
  check('Legacy: the chip opens the legacy dossier', dossier.includes('legacy') && dossier.includes('prosperity'));
  // designing your leader: on the desktop you choose a painting, and it shows at once, and the saved face is the one the game uses
  await pg.click('.ld-face'); await pg.waitForSelector('.look-ed');
  const faceIn = (sel) => pg.locator(`${sel} .portrait`).getAttribute('data-face');
  const face0 = await faceIn('.look-face');
  await pg.click('.face-grid button >> nth=7');
  const face1 = await faceIn('.look-face');
  await pg.click('.face-grid button >> nth=2');
  const face2 = await faceIn('.look-face');
  check('Leader editor: a choice changes the face at once', face0 !== face1 && face1 !== face2);
  await pg.click('.leader-ed .btn.primary');
  await pg.waitForSelector('.legacy-modal');
  check('Leader editor: the saved face is shown in the dossier', /^\d{3}$/.test(face2) && (await faceIn('.ld-face')) === face2);
  await pg.keyboard.press('Escape'); await pg.locator('.legacy-modal .iconbtn').click().catch(() => {});
  // your years: the pause menu opens the year-by-year record (empty in the first year, then one card per year)
  await pg.evaluate(() => window.__store.openDrawer('menu'));
  await pg.click('.pause-menu button:has-text("Your years")');
  await pg.waitForSelector('.rec-modal');
  check('Your years: the record opens from the menu', (await pg.locator('.rec-modal').innerText()).includes('first year'));
  await pg.evaluate(() => { const st = window.__store, s = st.state; s.plan.history.push({ year: 2021, grade: 'A', score: 74, headline: 'A test year.', lines: [{ key: 'growth', label: 'Growth', text: '+3%', pts: 6 }], gdppc: 15000, growth: 0.03, stab: 70, appr: 55, rank: 20, debt: 0.5, moments: ['Something happened.'], records: [], growthRank: 12, growthOf: 170 }, { year: 2022, grade: 'S', score: 90, headline: 'Another.', lines: [{ key: 'growth', label: 'Growth', text: '+6%', pts: 12 }], gdppc: 16000, growth: 0.06, stab: 75, appr: 63, rank: 18, debt: 0.45, moments: ['A big thing.'], records: ['Best year of the career'], growthRank: 3, growthOf: 170 }); st.notify(); });
  await pg.waitForSelector('.rec-year');
  const rec = await pg.locator('.rec-modal').innerText();
  check('Your years: every year has its card, grade and numbers', (await pg.locator('.rec-year').count()) === 2 && rec.includes('2022') && /#3 of 170/i.test(rec) && rec.includes('Best year of the career'));
  check('Your years: charts of the numbers by year', (await pg.locator('.rec-chart').count()) >= 6);
  await pg.click('.rec-modal .iconbtn');
  await pg.evaluate(() => { const s = window.__store.state; s.plan.history = []; window.__store.notify(); });
  // the campaign: twelve weeks before a vote, Campaign HQ opens; a rally moves the race and lands on the trail
  await pg.evaluate(() => { const st = window.__store, s = st.state; s.inbox = []; s.legacy.hand = []; s.legacy.nextVote = s.tick + 13; st.stepOnce(); st.cine = null; st.notify(); });
  await pg.waitForSelector('.camp-modal');
  check('Campaign: HQ opens when the campaign begins, with the regions of the country', (await pg.locator('.camp-reg').count()) >= 2);
  await pg.click('.camp-move:has-text("Rally")');
  check('Campaign: a rally speech lands on the campaign trail', /draws/.test(await pg.locator('.camp-trail').innerText()));
  await pg.click('.camp-modal .iconbtn');
  check('Campaign: the race stays on the map', (await pg.locator('.camp-banner').count()) === 1);
  await pg.evaluate(() => { const st = window.__store, s = st.state; delete s.campaign; s.legacy.nextVote = s.tick + 200; st.notify(); });
  // summits: a foreign leader has a face and a memory; a summit runs three rounds and ends at the press conference
  await pg.evaluate(() => { const st = window.__store, s = st.state; s.countries[s.player].politics.pc = 60; st.select(s.countries.findIndex((c) => c.name === 'Germany'), null, false); st.setTab('diplomacy'); });
  await pg.waitForSelector('.leader-card');
  await pg.click('.leader-card .btn'); await pg.waitForSelector('.scene.summit');
  await pg.click('.sm-ask:not([disabled]) >> nth=0'); await pg.click('.sm-go');
  for (const a of ['Shared interests', 'Personal charm', 'Honour their nation']) await pg.click(`.sm-say:has-text("${a}")`);
  check('Summit: the leader answers each approach in character', (await pg.locator('.sm-press-row').count()) === 3 && (await pg.locator('.two-faces .portrait').count()) === 2);
  await pg.click('.sm-press-row >> nth=1');
  await pg.waitForSelector('.sm-home');
  check('Summit: it ends in a headline and is remembered', /summit in/i.test(await pg.locator('.scene.summit').innerText()) && (await pg.evaluate(() => Object.values(window.__store.state.ties ?? {}).some((t) => t.met === 1))));
  const faces = await pg.evaluate(() => { const g = window.__store.state, f = g.faces ?? {}, ids = g.countries.filter((c) => c.alive && c.leader && c.id !== g.player).map((c) => f[`${c.leader.name}|${c.id}`]?.[0]); return { n: ids.length, own: new Set(ids.filter(Boolean)).size }; });
  check('Faces: every leader in the world has a painted face of their own', faces.n > 100 && faces.own === faces.n, JSON.stringify(faces));
  await pg.click('.sm-home');
  await pg.evaluate(() => { const st = window.__store; st.select(st.state.player, null, false); st.setTab('overview'); });
  // the pulse of the game: a big moment takes the screen without taking a click; an election is a night of counting
  await pg.evaluate(() => { const st = window.__store; st.showCine({ kicker: 'A test', title: 'TEST MOMENT', sub: 'It lands.', tone: 'gold' }); st.shake('hit', 1); st.notify(); });
  check('Pulse: a big moment takes the screen', (await pg.locator('.cine-title').innerText()).toUpperCase() === 'TEST MOMENT');
  check('Pulse: it never takes a click', (await pg.locator('.cine').evaluate((el) => getComputedStyle(el).pointerEvents)) === 'none');
  check('Pulse: the screen reacts to a blow', (await pg.locator('.impact.hit').count()) === 1);
  await pg.evaluate(() => { const st = window.__store; st.closeCine(); st.election = { seq: 9, share: 52.4, won: true, free: true, term: 1 }; st.notify(); });
  await pg.waitForSelector('.vote');
  check('Election night: the count starts open', (await pg.locator('.vote .btn.primary').count()) === 0);
  await pg.mouse.click(6, 6); // a click anywhere skips the count
  await pg.waitForSelector('.vote .btn.primary');
  const night = await pg.locator('.vote').innerText();
  check('Election night: it ends on the real result', night.includes('52.4') && /You have won the election/.test(night));
  await pg.click('.vote .btn.primary');
  check('Election night: then the morning comes', (await pg.locator('.vote').count()) === 0);
  await pg.close();
}
// ---------------- scenarios ----------------
{
  const pg = await browser.newPage({ viewport: { width: 1440, height: 860 } });
  watch(pg);
  await pg.addInitScript(() => { try { localStorage.setItem('wo-tutorial-1', '1'); } catch {} });
  await pg.goto(URL);
  await pg.waitForSelector('.start');
  await pg.click('.mode-card:has-text("Scenarios")');
  check('the start screen lists the scenarios', (await pg.locator('.scen-card').count()) >= 8);
  await pg.click('.scen-card:has-text("The Eagle Rises")');
  check('a scenario shows its brief and three goals', (await pg.locator('.scen-brief li').count()) === 3);
  await pg.click('.start-side .foot .btn.primary');
  await pg.waitForSelector('.app'); await sleep(600);
  const sc = await pg.evaluate(() => { const s = window.__store.state; return { id: s.scen?.id, player: s.countries[s.player].name, year: s.settings.startYear }; });
  check('the scenario starts as its nation, in its year, with the clock and stars in the top bar', sc.id === 'poland' && sc.player === 'Poland' && sc.year === 2024 && (await pg.locator('.scen-chip').count()) === 1, JSON.stringify(sc));
  check('the scenario goals sit at the top of the home screen', (await pg.locator('.scen-panel .scen-goal').count()) === 3);
  await pg.close();
}
// ---------------- a first-time player ----------------
{
  const pg = await browser.newPage({ viewport: { width: 1440, height: 860 } });
  watch(pg);
  await pg.goto(URL);
  await pg.waitForSelector('.start');
  check('the first screen offers to teach the game', (await pg.locator('.newhere').count()) === 1);
  await pg.click('.newhere'); await sleep(400);
  check('the guide opens before a game has begun, with seven lessons and all its pages', (await pg.locator('.gd-lessons li').count()) === 7 && (await pg.locator('.gd-group li').count()) >= 25);
  await pg.locator('.gd-lessons li button').first().click();
  await pg.waitForSelector('.app .ln-card'); await sleep(900);
  check('the first lesson starts a small game, with the clock stopped', /of \d/.test(await pg.locator('.ln-card small').innerText()) && (await S(pg)).tick === 0);
  await pg.click('.ln-card .btn.primary'); await sleep(900);
  check('a lesson rings what it is about and does not lie on it', await pg.evaluate(() => { const a = document.querySelector('.ln-ring')?.getBoundingClientRect(), b = document.querySelector('.ln-card')?.getBoundingClientRect(); return !!a && !!b && (a.right <= b.left + 4 || b.right <= a.left + 4 || a.bottom <= b.top + 4 || b.bottom <= a.top + 4); }));
  await pg.click('.ln-card button:has-text("Stop the lesson")'); await sleep(300);
  await pg.click('.tabs button:has-text("Politics")'); await sleep(200);
  check('a lesson can be stopped, and then each tab explains itself once', (await pg.locator('.ln-card').count()) === 0 && (await pg.locator('.tab-tip').count()) === 1);
  await pg.click('.tab-tip button:has-text("Got it")'); await sleep(200);
  check('a tab tip is read once', (await pg.locator('.tab-tip').count()) === 0);
  await pg.click('.how-link'); await sleep(400);
  check('"How this works" opens the page of the tab, with a line about this game', (await pg.locator('.guide h1').count()) === 1 && (await pg.locator('.gd-now').count()) === 1);
  await pg.click('.guide button:has-text("Show me")'); await sleep(1500);
  check('"Show me" rings the thing itself', (await pg.locator('.ln-ring').count()) === 1);
  await pg.keyboard.press('Escape'); await sleep(300);
  check('Escape closes the guide', (await pg.locator('.guide').count()) === 0);
  await pg.click('.what-btn'); await sleep(300);
  await pg.locator('.side .section h3').first().hover({ force: true }); await sleep(600);
  check('"What is this?" explains what you point at', (await pg.locator('.wh-card').innerText()).length > 40);
  await pg.keyboard.press('Escape'); await sleep(300);
  check('and Escape ends it', (await pg.locator('.wh-bar').count()) === 0);
  await pg.close();
}
// ---------------- army groups ----------------
{
  const pg = await browser.newPage({ viewport: { width: 1440, height: 860 } });
  watch(pg);
  await pg.addInitScript(() => { try { localStorage.setItem('wo-tutorial-1', '1'); } catch {} });
  await pg.goto(URL);
  await pg.waitForSelector('.start');
  await pg.fill('input[type=search]', 'Poland'); await pg.click('.picklist button:has-text("Poland")');
  await pg.click('.ctl-preset:has-text("Strategist")');
  await pg.click('label.check:has-text("Defensive alliances") input');
  await pg.click('.start-side .foot .btn.primary');
  await pg.waitForSelector('.app');
  await quiet(pg, true);
  await pg.evaluate(() => { const s = window.__store.state; const id = s.countries.findIndex((c) => c.name === 'Belarus'); window.__store.select(id, null, false); });
  await pg.click('.tabs button:has-text("Diplomacy")');
  await pg.click('button:has-text("Negotiate…")');
  check('the negotiating table shows what they want, the odds and the factors', (await pg.locator('.nego-paper .paper').count()) === 1 && /%|refuse/.test(await pg.locator('.nego-chance').innerText()) && (await pg.locator('.nego-why li').count()) >= 2 && /What they want/.test(await pg.locator('.talks').innerText()));
  await pg.click('.nego-paper .linkbtn:has-text("Leave the table")');
  check('walking away closes the table', (await pg.locator('.nego-paper, .talks').count()) === 0);
  await pg.click('button:has-text("Declare war")'); await pg.click('.btnrow button:has-text("Declare war")');
  // the war begins: one sentence over the map, the general's pencil on it, and his order to sign on the panel
  await pg.waitForSelector('.moment h1');
  // a war this small needs no war council: the sentence has its own button. Then the same war, big enough for one
  check('war: a small war is one sentence and a button', await pg.evaluate(() => !!Object.values(window.__store.state.warx).at(-1).council) || (await pg.locator('.moment .btn.primary').count()) === 1);
  await pg.evaluate(() => { const st = window.__store; Object.values(st.state.warx).at(-1).council = true; st.notify(); });
  await pg.waitForSelector('.war-order .order-go');
  check('war: one sentence says what happened, and the map stays', /^You have declared war on Belarus\.$/.test(await pg.locator('.moment h1').innerText()) && (await pg.locator('.splash, .war-council').count()) === 0);
  check('war: the general draws what he expects, and writes it down', (await pg.evaluate(() => window.__renderer.sketch !== null)) && /soldiers/.test(await pg.locator('.war-order').innerText()) && /In (red|blue)/.test(await pg.locator('.war-order').innerText()));
  check('war: the line to sign is on the screen without scrolling', await pg.evaluate(() => { const r = document.querySelector('.order-go').getBoundingClientRect(); return r.bottom <= innerHeight && document.elementFromPoint(r.x + 20, r.y + 10)?.closest('.order-go') !== null; }));
  await pg.click('.tabs button:has-text("Economy")');
  check('war: looking at another tab folds the order to a slip', (await pg.locator('.papers.aside .paper-slip').count()) === 1 && (await pg.locator('.moment').count()) === 0);
  await pg.click('.paper-slip');
  await pg.click('.order-opts [role=radio]:has-text("Total war")'); await pg.click('.order-opts [role=radio]:has-text("Attrition")');
  { const size = pg.viewportSize(); await pg.setViewportSize({ width: 1000, height: 700 }); await sleep(500);
    const cut = await pg.evaluate(() => { const b = document.querySelector('.war-order .paper-in'); return b.scrollHeight - b.clientHeight; });
    check('war: in a small window the whole order is on the screen', cut <= 4, `(${cut}px hidden)`);
    await pg.setViewportSize(size); await sleep(400); }
  await pg.click('.order-go'); await sleep(200);
  check('war: signing gives exactly the orders that were circled', await pg.evaluate(() => { const st = window.__store, x = Object.values(st.state.warx).find((q) => q.name.includes('Belarus')); const c = st.state.countries[st.state.player]; return !x.council && c.strat === 'attrition' && window.__renderer.sketch === null; }) && (await pg.locator('.war-order').count()) === 0);
  await pg.evaluate(() => window.__store.setSpeed(0));
  await pg.evaluate(() => { const st = window.__store; st.closeSplash(); for (let i = 0; i < 3; i++) st.stepOnce(); st.select(st.state.player, null, false); st.toasts = []; st.breaking = null; st.notify(); });
  await pg.evaluate(() => { const r = window.__renderer; const s = window.__store.state; const geo = window.__store.geo; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const n of ['Poland', 'Belarus']) for (const p of s.countries.find((c) => c.name === n).provinces) { const bb = geo.provinces[p].bbox; x0 = Math.min(x0, bb[0]); y0 = Math.min(y0, bb[1]); x1 = Math.max(x1, bb[2]); y1 = Math.max(y1, bb[3]); } r.focusBox([x0, y0, x1, y1], 0, 470, false); });
  await sleep(800);
  const info = await pg.evaluate(() => { const r = window.__renderer; const s = window.__store.state; const geo = window.__store.geo; const B = s.countries.find((c) => c.name === 'Belarus'); const sd = geo.provinces[B.capital].seed; return { n: s.armies?.length ?? 0, h: r.armyHits[0], tx: sd[0] * r.view.k + r.view.x, ty: sd[1] * r.view.k + r.view.y, cap: B.capital }; });
  check('armies: going to war forms army groups on the map', info.n >= 3 && !!info.h, `(${info.n} armies)`);
  // operations: plan one against a real objective; it goes under way and shows in the Military tab
  await pg.evaluate(() => { const st = window.__store; st.openDrawer('operation'); });
  await pg.waitForSelector('.op-modal');
  check('operations: the planner offers objectives on the real fronts and a staff estimate', (await pg.locator('.op-grid .op-opt').count()) >= 2 && /%/.test(await pg.locator('.op-est-box').innerText()));
  await pg.click('.op-row .op-opt:has-text("Now")').catch(() => {});
  await pg.click('.op-go');
  check('operations: approving the plan puts an operation under way', await pg.evaluate(() => !!window.__store.state.operations?.some((o) => o.status === 'running' || o.status === 'preparing')));
  await pg.evaluate(() => { const s = window.__store.state; for (const o of s.operations ?? []) o.status = 'cancelled'; for (const g of s.countries[s.player].generals ?? []) g.pinned = false; window.__store.notify(); });
  // the marks glide to a free place: wait until this one stands still before taking hold of it
  for (let i = 0, was = ''; i < 20 && info.h; i++) { const h = await pg.evaluate((id) => { const q = window.__renderer.armyHits.find((x) => x.id === id); return q && { ...q }; }, info.h.id); if (h) info.h = h; const now = JSON.stringify(h); if (h && now === was) break; was = now; await sleep(250); }
  if (info.h) {
    const box = await pg.locator('.map-wrap').boundingBox();
    await pg.mouse.move(box.x + info.h.x, box.y + info.h.y); await pg.mouse.down();
    for (let i = 1; i <= 10; i++) await pg.mouse.move(box.x + info.h.x + (info.tx - info.h.x) * i / 10, box.y + info.h.y + (info.ty - info.h.y) * i / 10);
    await pg.mouse.up(); await sleep(200);
    const tgt = await pg.evaluate((id) => window.__store.state.armies.find((a) => a.id === id).target, info.h.id);
    check('armies: dragging an army onto an enemy region sets its objective', tgt === info.cap, `(target ${tgt})`);
  }
  // round 33: research, industries, influence, the coalition
  await pg.evaluate(() => { const st = window.__store; st.setSpeed(0); st.select(st.state.player, null, false); st.setTab('research'); });
  await sleep(500);
  check('research: the tab shows five branches', (await pg.locator('.rs-branch, .rd-row').count()) === 5);
  const pick = pg.locator('.rs-go, .rd-line .btn:text-is("Research")').first();
  if (await pick.count()) { await pick.click(); await sleep(200); }
  else { if (await pg.locator('.rd-head').count()) await pg.locator('.rd-line .btn').first().click(); await pg.locator('.rs-alt').first().click(); await sleep(200); }
  check('research: picking a technology sets the current research', (await pg.evaluate(() => window.__store.state.countries[window.__store.state.player].rs.cur)) >= 0);
  await pg.evaluate(() => window.__store.setTab('economy')); await sleep(400);
  check('industries: eight sectors with world ranks', (await pg.locator('.ind-card').count()) === 8);
  await pg.evaluate(() => window.__store.setTab('politics')); await sleep(400);
  check('politics: the coalition panel lists the partners', (await pg.locator('.coal-card').count()) >= 1);
  await pg.evaluate(() => { const st = window.__store; const id = st.state.countries.findIndex((c) => c.name === 'Lithuania'); st.select(id, null, true); st.setTab('diplomacy'); });
  await sleep(500); await unfold(pg);
  check('influence: a foreign country shows who holds sway there', (await pg.locator('.inf-acts .btn').count()) === 5);
  await pg.evaluate(() => window.__store.setMapMode('spheres')); await sleep(400);
  check('influence: the Spheres map mode is available', (await pg.evaluate(() => window.__store.mapMode)) === 'spheres');
  // rivalries: on the home screen, on the rival's page, on the map and in the World drawer
  const riv = await pg.evaluate(() => {
    const st = window.__store, s = st.state, P = s.player;
    st.setMapMode?.('political');
    let f = s.feuds.find((x) => x.a === P || x.b === P);
    if (!f) { const o = s.countries.find((c) => c.alive && c.id !== P && s.stats[`nb:${P}:${c.id}`] === 1 && !s.wars.length) ?? s.countries.find((c) => c.alive && c.id !== P); f = { id: 9001, a: o.id, b: P, cause: 'gas', about: 'the gas field near the border', born: s.tick - 5, heat: 0.5, crises: 1, wars: 0, past: [{ tick: s.tick - 5, text: 'Gas is found.' }] }; s.feuds = [...s.feuds, f]; }
    s.wars = []; f.heat = 0.85; delete f.acted; s.countries[P].politics.pc = 90; s.countries[P].eco.cash = 1e12; s.inbox = []; s.offers = []; st.deskActs++;
    st.select(P, null, false); st.setTab('overview'); st.notify();
    return { id: f.id, x: f.a === P ? f.b : f.a, heat: f.heat };
  });
  await pg.waitForTimeout(400);
  check('rivalries: a dangerous one is on the home screen', /quarrel with .+ is getting dangerous/.test(await pg.locator('.needs').innerText()));
  await pg.evaluate((x) => { window.__store.select(x, null, true); window.__store.setTab('diplomacy'); }, riv.x);
  await pg.waitForTimeout(400);
  check('rivalries: the rival\'s page says what it is about', (await pg.locator('.fd-card .btn').count()) === 2 && (await pg.locator('.fd-card p').first().innerText()).length > 20);
  check('rivalries: the map draws them for the country you look at', await pg.evaluate(() => window.__map.showRivalries === true));
  await pg.locator('.fd-card .btn').first().click();
  await pg.waitForTimeout(300);
  const rv = await pg.evaluate((id) => { const s = window.__store.state, f = s.feuds.find((x) => x.id === id); return { acted: !f || f.acted === s.tick, pc: s.countries[s.player].politics.pc }; }, riv.id);
  check('rivalries: talks cost capital and cannot be repeated at once', rv.acted && rv.pc <= 82 && (await pg.locator('.fd-card .btn').count()) === 0, JSON.stringify(rv));
  await pg.evaluate(() => window.__store.openDrawer('world', 'wars'));
  await pg.waitForTimeout(300);
  await pg.locator('.fd-list .fd-head').nth(1).click();
  check('rivalries: the World drawer lists them, and you can meddle in those of others', (await pg.locator('.fd-list .fd-row').count()) >= 5 && (await pg.locator('.fd-more .btn').count()) >= 1);
  await pg.evaluate(() => window.__store.closeDrawer?.() ?? window.__store.openDrawer('none'));
  await pg.evaluate(() => window.__store.setMapMode('political'));
  await pg.close();
}
// ---------------- mobile ----------------
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const pg = await ctx.newPage();
  watch(pg);
  await startGame(pg, 'Japan');
  await sleep(1200);
  const layout = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, side: document.querySelector('.side').getBoundingClientRect().toJSON(), vh: innerHeight }));
  check('mobile: no horizontal overflow', layout.sw <= layout.cw);
  check('mobile: the map keeps its painted atlas', await pg.evaluate(() => !window.__map.night));
  check('mobile: the phone keeps its own frame', await pg.evaluate(() => { const on = (q) => !!document.querySelector(q)?.offsetParent; return on('.brand') && !document.querySelector('.who') && getComputedStyle(document.body).fontFamily.includes('Segoe'); }));
  await pg.evaluate(() => { const st = window.__store, s = st.state; s.inbox.push({ uid: 96, id: 'tax_demand', tick: s.tick, expires: s.tick + 9, urgent: false, data: {} }); st.openInbox(96); }); await sleep(200);
  check('mobile: decisions stay cards, no paper', (await pg.locator('.papers, .paper').count()) === 0 && (await pg.locator('.inbox-item.open .event-opt').count()) >= 2);
  await pg.evaluate(() => { const st = window.__store; st.state.inbox = st.state.inbox.filter((x) => x.uid !== 96); st.openInbox(null); });
  await pg.evaluate(() => { const st = window.__store, s = st.state; st.splash = { kind: 'war', a: s.player, d: s.countries.findIndex((c) => c.name === 'Belarus') }; st.notify(); }); await sleep(200);
  check('mobile: a war keeps its own card', (await pg.locator('.splash').count()) === 1 && (await pg.locator('.moment').count()) === 0);
  await pg.evaluate(() => window.__store.closeSplash());
  check('mobile: country details are a bottom sheet', layout.side.bottom >= layout.vh - 2 && layout.side.top > layout.vh * 0.3);
  const btn = await pg.locator('.speedrow button').first().boundingBox();
  check('mobile: touch targets are at least 40px', btn.height >= 40 && btn.width >= 40, `(${btn.width}x${btn.height})`);
  // pinch zoom through synthetic pointer events
  const k0 = await pg.evaluate(() => window.__map.view.k);
  await pg.evaluate(() => {
    const c = document.querySelector('.map-wrap'); const r = c.getBoundingClientRect();
    const ev = (type, id, x, y) => c.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: r.left + x, clientY: r.top + y, bubbles: true, isPrimary: id === 1 }));
    ev('pointerdown', 1, 150, 250); ev('pointerdown', 2, 230, 250);
    for (let i = 1; i <= 8; i++) ev('pointermove', 2, 230 + i * 12, 250);
    ev('pointerup', 2, 326, 250); ev('pointerup', 1, 150, 250);
  });
  check('mobile: pinch gesture zooms the map', (await pg.evaluate(() => window.__map.view.k)) > k0 * 1.3);
  await pg.tap('.sheet-handle');
  check('mobile: tapping the handle expands the sheet', (await pg.locator('.side.full').count()) === 1);
  await pg.tap('.tabs button:has-text("Economy")');
  check('mobile: tabs work in the sheet', (await pg.locator('.side-body').innerText()).toLowerCase().includes('why is the economy moving'));
  await ctx.close();
}
await browser.close();
server.kill();
check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
check('the State of the Nation opens each January, takes a focus and lets the year begin', sotn.ok, `(${sotn.n} seen)`);
console.log(failures ? `\n${failures} check(s) failed` : '\nAll smoke checks passed');
process.exit(failures ? 1 : 0);

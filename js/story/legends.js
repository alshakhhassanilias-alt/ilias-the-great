// Nine evenings that people will still talk about: the set pieces between the ordinary jobs. The machines behind them are in js/legend.js.
import { Dog, Stray, Fall, Beat } from '../legend.js';
import { rocket, chimes } from './games.js';
const KH = [.82, .84, .62], hyp = Math.hypot, R = Math.random, cl = (x, a, b) => Math.max(a, Math.min(b, x)), T5 = [0, 0, 0, 0, 0];
const gear = async m => { const L = m.g.legend; if (!L.ok) { let k = 0; L.load().then(() => k = 1, () => k = -1); await m.until(() => k); if (k < 0) return m.fail('The files for this mission could not be loaded. Check the connection'); } return L; };
const empty = (m, on = 1) => { const t = m.g.traffic; t.none = on; if (on) for (const c of [...t.cars]) if (c !== m.P.veh && !c.story) t.kill(c, t.cars); };
const crowdGone = (m, on) => { const C = m.g.crowd; C.none = on; m.g.sprites.p.length = 0; if (on) for (const a of [...C.list]) if (!a.scr && !a.team) a.gone = 1; };
const crowdOff = (m, r = 70) => { for (const a of [...m.g.crowd.list]) if (!a.scr && !a.team && hyp(a.x - m.P.x, a.z - m.P.z) < r) a.gone = 1; };
// from one car to another without stopping
const swap = (m, k, o = {}) => { const g = m.g, P = m.P, a = P.veh, x = a ? a.x : P.x, z = a ? a.z : P.z, v = m.car(k, x, z, { exact: 1, yaw: a ? a.yaw : P.yaw, ...o }); v.vx = a?.vx || 0; v.vz = a?.vz || 0; const L = m.A.list.filter(q => q.seat === a && a).map(q => [q, q.pass]); for (const [q] of L) q.seat = null; if (a) { P.veh = null; P.a.seat = null; m.audio?.engineOff(); if (a === m.T.taxi) m.T.taxi = null; m.A.dropCar(a); } P.board(v); for (const [q, s] of L) m.A.seat(q, v, s); return v; };
const flash = async (m, f, look = '') => { const c = m.g.canvas; c.style.transition = 'filter .16s'; const old = c.style.filter; c.style.filter = 'brightness(7) blur(5px)'; await m.wait(.22); f(); m.g.r.reset = 3; await m.wait(.12); c.style.transition = 'filter 1.3s'; c.style.filter = look || old; };
const near = (m, n, o, gain = 1, ref = 14, far = 260, rate = 1) => m.audio?.near?.(n, o, gain, ref, far, rate);
const fine = v => v && !v.dead && !v.sunk && v.hp > .1;

// ---------------------------------------------------------------- Act I
export const CASH = { id: 'cash', name: 'Cash Machine', ru: 'Банкомат', ch: 'Act I · The Meter', at: 'kostya', pay: 0, call: `
tamaz: Misha! What's your taxi doing tonight?
misha: Being a taxi.
tamaz: Has it ever pulled a bank?`, stages: [
  { at: 'kostya', hour: 1.4, weather: 'wet', run: async m => { const L = await gear(m), w = m.W('kostya'), q = m.at('kostya', .9, 6.5), yaw = Math.atan2(w.nx, w.nz); L.add('atm', q[0], q[1], { a: yaw, r: 1 }); m.cast('kostya', ...m.at('kostya', 3, 4.6)); m.cast('tamaz', ...m.at('kostya', 3.4, 7.4)); const d = new Stray(L, ...m.at('kostya', 3.8, 3.4)); d.e.a = yaw + 2; await m.go('kostya', 'Meet Tamaz and Kostya', { r: 6, foot: 1 }); await m.scene(`
misha: That's a cash machine.
kostya: It's a loan machine. It's one of theirs. You push a button and it gives you ten thousand, and then you belong to it.
kostya: It was outside my college. That's where I got mine.
tamaz: And now it's outside a kindergarten.
misha: So call somebody.
tamaz: I did. I called you. [chuckle] And I brought a chain.
kostya: Oh, and this is Thirteen. He follows me around.
misha: You gave a dog a number?
kostya: He gave it to himself. He just turned up after me.`); d.go(...m.at('kostya', 2, -3), 3); await m.use(q[0] + w.nx * 1.2, q[1] + w.nz * 1.2, 'Put the chain round the machine', 'Hook it up', { r: 2.2 }); near(m, 'chain', m.P, 1.3); await m.say(`atm: Hello! Do you need money?`, { phone: 1 }); } },
  { at: 'kostya', run: async m => {
    const L = await gear(m), w = m.W('kostya'), q = m.at('kostya', .9, 6.5), yaw = Math.atan2(w.nx, w.nz); for (const e of L.items.filter(e => e.n === 'atm')) L.drop(e); m.g.police.off = 1; let v = m.taxi(); { const p = m.A.road(q[0], q[1], { kerb: 1 }); if (p && m.P.veh !== v) { v.x = p.x; v.z = p.z; v.y = p.y + .05; v.yaw = p.yaw; v.first = 1; v.axes(); } } const len = Math.max(9.5, hyp(...['x', 'z'].map((k, i) => v.pt(-v.m.hx, 0, 0)[i * 2] - q[i])) + 3); let out = 0;
    const tow = L.haul(v, { at: q, fix: 3, len, yaw: -yaw, m: 560, onJolt: n => { if (n === 2) m.bg(`atm: Please do not remove your card.`, { phone: 1 }); if (n === 1) m.bg(`kostya: It moved! Do it again!`); if (n) m.T.objective('It moved. Back up a little, then put your foot down again'); if (!n) out = 1; } }); m.cast('kostya', ...m.at('kostya', 3, 1)); m.cast('tamaz', ...m.at('kostya', 4, -1)); await m.getIn(v, 'Get in your taxi'); m.aboard('tamaz', 'kostya'); const s = L.song('boatmen', { gain: .55, at: 8 }); m.failIf(() => !fine(v) && 'Your taxi is wrecked'); m.failIf(() => m.P.veh !== v && hyp(v.x - m.P.x, v.z - m.P.z) > 60 && 'You left the machine in the street'); m.T.needH = v; m.T.objective('Put your foot down and pull the machine out of the wall'); if (m.T.bot) m.task(() => { if (out) return false; const c = Math.cos(v.yaw), i = Math.sin(v.yaw); v.vx = c * 9; v.vz = i * 9; }); await m.until(() => out); m.T.objective(null); m.T.big('It has left the building'); (await s).stop(3); m.g.traffic.lull = .7; m.bg(`
atm: Thank you for choosing Koltso.
tamaz: It's still talking!
kostya: Misha, there's sparks! There's so many sparks!`);
    await m.go('garage', 'Drag it to Tamaz\'s garage', { car: 1, r: 60, fast: 1, stop: () => hyp(v.x - w.x, v.z - w.z) > 190 }); let n = 0; const H = m.hunters(4, { k: 'suv', d: 70, lim: 23, crew: 1, gun: 'pistol', acc: 2.4, hp: .7 }); tow.onHit = (o, k) => { if (!H.includes(o)) return; o.hp -= .16 + k * .035; n++; m.T.big(['Withdrawal', 'Overdraft', 'Late fee', 'Interest', 'Closed account'][n % 5]); if (n === 1) m.bg(`atm: Would you like a receipt?`, { phone: 1 }); if (n === 3) m.bg(`tamaz: Again! On the left! Hit him with the bank!`); }; m.bg(`
kostya: There's jeeps behind us! They want it back!
tamaz: Then let them have it! Turn hard! It swings!`);
    m.armour(v, .3); m.T.needH = v; let bt = 0; m.T.objective('Turn hard, and swing the machine into their cars'); const N = H.length; let t = 0; await m.until(dt => { t += dt; let k = 0; if (m.T.bot && (bt += dt) > 3) { bt = 0; const h = H.find(h => fine(h) && h.hp > .3); if (h) h.hp = .1; } for (const h of H) { if (fine(h) && h.hp > .3) { k++; if (t > 110) h.hp -= dt * .02; if (h.ai) h.ai.quiet = t > 60; if (h.ai) h.ai.lim = cl(hyp(v.vx, v.vz) + 3, 9, 23); } else if (h.ai) { h.ai = null; const b = m.T.blips.find(b => b.o === h); if (b) m.unblip(b); } } m.T.meter('Jeeps left', k / N, 1); return !k; }); m.T.meter(null); m.T.objective(null); m.T.needH = null; m.bg(`
atm: Your session has expired.
kostya: [laugh] I love it. Can we keep it?`); await m.go('garage', 'Drag it to Tamaz\'s garage', { car: 1, r: 26 }); } },
  { at: 'garage', run: async m => {
    const L = await gear(m); if (L.tow) { L.tow.end(); L.tow = null; } await m.black(async () => { const v = m.P.veh; if (v) { m.P.veh = null; m.P.a.seat = null; m.audio.engineOff(); } const c = m.at('garage', 5, 0), y = c[2]; L.add('atm', c[0], c[1], { a: y + .3, ro: 1.45, y: m.g.world.ground(c[0], c[1]) + .3, r: 1 }); m.P.place(...m.at('garage', 7, .8)); m.P.a.yaw = m.P.yaw = y + Math.PI; m.cast('tamaz', ...m.at('garage', 4.4, 2)); m.cast('kostya', ...m.at('garage', 4.6, -2)); }); await m.scene(`
tamaz: Okay. Three hundred and twenty thousand. And a lot of paper.
kostya: That's everybody who pushed the button. There's hundreds of them.
atm: Please tell us how we did today.
misha: How do you turn it off?
tamaz: I don't think you do.`); const q = await m.ask('Three hundred and twenty thousand, and four hundred signed contracts', ['Split the money and burn the contracts', 'Put the money back through the doors it came from']); m.flags.cash = q ? 'back' : 'split'; if (!q) m.money(110000); await m.scene(q ? `
kostya: All of it? Like, in envelopes?
misha: You've got a scooter.
kostya: Yeah. Yeah, I do. [chuckle] This is the best day of my life.` : `
kostya: That's a hundred and ten each. I could pay them off. I could actually pay them off.
misha: Then do it. Tomorrow. Before you buy anything.
kostya: Yeah. Tomorrow.`); m.leave('kostya'); } } ] };

export const METER = { id: 'meter', name: 'The Meter Runs Backwards', ru: 'Счётчик наоборот', ch: 'Act I · The Meter', at: 'tsar', pay: 0, call: `
vera: Nine, this one isn't work. There's an old man at the Belarus Station. He's been trying to get a taxi since ten o'clock.
misha: It's nearly three.
vera: Nobody stops for him. Would you?`, stages: [
  { at: 'tsar', hour: 2.8, weather: 'rain', run: async m => { const L0 = await gear(m); await m.getIn(m.taxi(), 'Get in your taxi'); const p = m.A.road(-1990, -930, { kerb: 1 }), S = m.spots(p.x, p.z, 1, 2.5, 7)[0]; L0.hat(m.cast('fyodor', S[0], S[1], 0), 'fur', [.75, .6, .5]); await m.go([p.x, p.z], 'Pick up the old man at the Belarus Station', { car: 1, r: 14 }); await m.ride('fyodor', 'Stop next to the old man'); await m.say(`
fyodor: Red Square, please. If it isn't too far.
misha: It's three in the morning. There's nobody there.
fyodor: They'll be there. I'm the one who's late.`); } },
  { at: [-1990, -930], car: 1, run: async m => {
    const L = await gear(m), g = m.g, w = g.world, X = 96, Z = -330; let v = m.P.veh; m.aboard('fyodor'); if (!m.cast('fyodor').santa) L.hat(m.cast('fyodor'), 'fur', [.75, .6, .5]); m.g.police.off = 1; const D = hyp(v.x - X, v.z - Z); let k = 0, era = 0; m.failIf(() => !fine(m.P.veh) && m.P.veh && 'The old man never got there');
    const f = m.task(() => { k = Math.max(k, cl(1 - (hyp(m.P.x - X, m.P.z - Z) - 60) / (D - 60), 0, 1)); const r = Math.round(640 * (1 - k)); m.T.meter(k > .02 ? `Meter: ${r} ₽` : 'Meter: 640 ₽', 1 - k); return era < 9; }), mk = m.mark(X, Z, { r: 40, car: 1 }), obj = () => m.T.objective('Drive the old man to Red Square'); obj(); let done = 0; m.bg(`
fyodor: You've got a good car. Warm.
misha: The heater's broken. It only does warm.
fyodor: That's the right way for it to break.
misha: Um. The meter's going the wrong way.
fyodor: Is it? [chuckle] It's about time.`).then(() => done = 1, () => done = 1);
    const go = async at => { await m.until(() => k >= at && done); };
    await go(.24); await flash(m, () => { era = 1; g.r.sepia = .2; m.hour(19.2); m.weather('clear'); g.traffic.only = ['volga21', 'volga', 'lada', 'volga'].filter(n => g.vlib.m[n]); empty(m, 1); empty(m, 0); g.traffic.warm = 0; v = swap(m, 'volga', { paint: [.93, .82, .25], dirt: .1 }); }, 'sepia(.28) saturate(1.35) contrast(.96) brightness(1.04)'); m.T.big('1980'); done = 0; const s1 = L.song('bala', { gain: .3, tone: 2600, at: 0 }); m.bg(`
misha: What was that? Where did all the cars go?
fyodor: The Olympics. They sent half the city away and painted the other half.
fyodor: I met my wife that summer. She was selling ice cream over there. I bought eleven.
misha: Eleven?
fyodor: I didn't know what else to say to her.`).then(() => done = 1, () => done = 1);
    await go(.5); await flash(m, () => { era = 2; g.r.sepia = .35; m.hour(12.5); g.traffic.only = ['volga21', 'gazaa']; empty(m, 1); empty(m, 0); g.traffic.warm = 0; v = swap(m, 'volga21', { paint: [1, 1, 1], dirt: .1 }); m.audio?.cheer?.(1); }, 'sepia(.42) saturate(1.05) contrast(1.02) brightness(1.05)'); m.T.big('12 April 1961'); near(m, 'cheer', m.P, 1.2, 30, 400); done = 0; m.bg(`
misha: Why is everybody shouting?
fyodor: A man went up today, all the way round, and came back. People I'd never met were kissing me.
fyodor: I'd been laying bricks for fifteen years by then. I remember thinking, okay. So it was worth it.
misha: What was?
fyodor: Drive on. You'll see.`).then(() => done = 1, () => done = 1);
    await go(.8); (await s1).stop(1.5); await flash(m, () => { era = 3; g.r.sepia = .8; m.hour(8.1); m.weather('snow'); g.r.w.snow = 1; g.traffic.only = ['gazaa']; empty(m, 1); g.r.black = 1; crowdGone(m, 1); v = swap(m, 'gazaa', { paint: [1, 1, 1], dirt: .3 }); for (const [x, z, a] of [[70, -215, .3], [84, -208, 1.1], [98, -204, .7], [112, -210, 2], [60, -400, .5], [74, -407, 1.7], [118, -404, .2], [132, -396, 1]]) L.add('hedge', x, z, { a, r: 1.4 }); for (const [x, z, a] of [[66, -260, 2.4], [122, -372, -.6]]) L.add('light', x, z, { a, r: 1.6 }); L.add('horn', 118, -286, { r: 4, a: -1.2 }); }, 'grayscale(.82) sepia(.18) contrast(1.14)'); m.T.big('7 November 1941'); near(m, 'siren', { x: m.P.x + 60, y: m.P.y, z: m.P.z }, .5, 40, 500, .6); done = 0; m.bg(`
misha: It's snowing. Fyodor Ivanovich, why is it snowing?
fyodor: The Germans are forty kilometres that way. And we're having a parade.
fyodor: Straight off the square, and straight to the front. Nobody told us that part until we were on it.
misha: How old are you?
fyodor: Eighteen. Since Tuesday.`).then(() => done = 1, () => done = 1);
    /* the lorries wait with their engines running, and so do the boys */ const T = []; for (let i = 0; i < 5; i++) { const t = m.car('gazaa', 104, -372 + i * 15, { exact: 1, yaw: -Math.PI / 2, paint: [1, 1, 1], dirt: .4 }); t.noenter = 1; T.push(t); } const S = []; for (let i = 0; i < 14; i++) { const a = m.A.add(['male-adult-13', 'male-adult-03', 'male-adult-07'][i % 3], 92 - (i % 2) * 1.3, -352 + (i >> 1) * 1.5, Math.PI / 2, { near: 1, up: [.115, .11, .07, 3], lo: [.14, .14, .1, .95] }); L.hat(a, 'fur', KH); S.push(a); } m.T.soldiers = S; m.T.lorries = T;
    m.task(dt => { for (const t of T) { if (t.dead || !g.fleet.list.includes(t)) return false; if (R() < dt * 5) { const p = t.pt(-t.m.hx, .4, .3); g.sprites.smoke(p[0], p[1], p[2], 1, .5, .2, .8, .4); } } for (const e of L.items) if (e.n === 'light') for (let i = 1; i < 26; i++) { const a = Math.sin(g.time * .16 + e.x) * .9 + e.a, d = i * 3.4; g.sprites.add(e.x + Math.sin(a) * d * .5, e.y + 1.8 + d * .86, e.z + Math.cos(a) * d * .5, .5 + i * .11, .05, .055, .06, 1, 0); } });
    await m.until(() => hyp(m.P.x - X, m.P.z - Z) < 46 && done && hyp(m.P.veh?.vx || 0, m.P.veh?.vz || 0) < 3); m.unmark(mk); m.T.objective(null); era = 9; m.T.meter('Meter: 0 ₽', 0); await m.wait(.6);
    await m.black(async () => { m.drop('fyodor'); v = m.P.veh; m.P.veh = null; m.P.a.seat = null; m.audio.engineOff(); v.x = 84; v.z = -322; v.yaw = -Math.PI / 2; v.vx = v.vz = 0; v.first = 1; v.y = w.ground(84, -322, 1e9); v.axes(); m.P.place(88, -319, Math.PI / 2); m.cast('fedya', 90.6, -319.4, -Math.PI / 2); m.cast('soldier', 97, -322, -Math.PI / 2 - .3); for (const n of ['fedya', 'soldier']) L.hat(m.cast(n), 'fur', KH); });
    await m.scene(`
soldier: Fedya! Where have you been? We're going!
fedya: I couldn't get a taxi!
fedya: What do I owe you?
misha: Nothing. Look. It says nothing.
fedya: That's the first time in my life. [chuckle]
misha: Fyodor Ivanovich. You don't have to get in that truck.
fedya: I know how it comes out, son. I had eleven ice creams. Go home. It's cold.`, { hold: 1 });
    const a = m.cast('fedya'), b = m.cast('soldier'); m.A.go(b, 103, -326, { run: 1 }); m.A.go(a, 103, -324.6, { run: 1 }); m.audio.horn?.(m.T.lorries[0], 1); for (const q of S) m.A.go(q, 103.4, q.z, { run: 1 }); await m.view([80, w.ground(80, -300) + 1.5, -300], [104, w.ground(104, -330) + 1.5, -330], 3.4, .8, { stay: 1 }); for (const q of [...S, a, b]) m.A.remove(q); T.forEach((t, i) => { t.driver = null; t.ai = { k: 'path', ghost: 1, p: [[t.x, t.z], [101, t.z - 14], [93, Math.min(-385, t.z - 40)], [90, -470], [90, -560]], lim: 7 - i * .3, calm: 1, cb: () => { } }; }); await m.view([84, w.ground(84, -397) + 1.1, -397], [98, w.ground(98, -350) + 2.2, -350], 8, .66, { to: [83.4, w.ground(84, -398) + 1.7, -399], at: [95, w.ground(95, -366) + 2, -366], stay: 1 }); } },
  { at: [96, -300], hour: 3.4, weather: 'rain', run: async m => {
    m.g.r.sepia = 0; m.g.r.black = 0; m.g.r.w.snow = 0; m.g.r.w.flakes = 0; m.g.r.reset = 3; m.g.sprites.p.length = 0; m.g.legend.clear(); m.T.meter(null); m.g.traffic.only = null; empty(m, 0); m.g.traffic.warm = 0; await m.black(async () => { for (const c of [...m.A.cars]) if (c !== m.T.taxi && c.k === 'gazaa') m.A.dropCar(c); const v = m.car('sedan', 92, -300, { exact: 1, yaw: -Math.PI / 2, role: 'taxi', paint: [1, .72, .05], dirt: .25 }); v.mine = 1; m.T.taxi = v; if (m.P.veh) m.P.veh = null; m.P.place(94, -297, 0); m.P.board(v); }); m.audio.ring(); await m.wait(1.4); await m.say(`
vera: Nine? That old man at the station. Don't go looking for him.
misha: I've got him. I just dropped him off.
vera: [sigh] Misha, the station police called back. He was on the bench by the door. He'd been there since ten.
vera: He looked asleep. That's why nobody stopped.
misha: What does my meter say, on your side?
vera: It says zero. Why does it say zero?
misha: Because he's paid.`, { phone: 1 }); } } ] };

// ---------------------------------------------------------------- Act II
const VANS = [[0, 0], [7, 0], [14, 0], [21, 0], [0, 13], [7, 13], [14, 13], [21, 13]], YARD = [322, -672], SHOTS = [180.24, 185.81, 192.55, 199.4, 206.75, 213.2, 217.29, 221.57, 227.53, 234.05, 240.35, 245.30, 250.68].map(t => t - 172);
const yardVans = m => { const L = []; for (const [x, z] of VANS) { const v = m.car('buhanka', YARD[0] + x, YARD[1] + z, { exact: 1, yaw: Math.PI / 2, paint: [.62, .08, .06], hp: 1, dirt: .3 }); v.noenter = 1; v.role = null; L.push(v); } return L; };
export const OVERTURE = { id: 'overture', name: 'Eighteen Twelve', ru: 'Тысяча восемьсот двенадцатый', ch: 'Act II · Number Nine', at: 'kostya', pay: 45000, call: `
vera: Nine. Do you like classical music?
misha: Is that a trick question?
vera: There's a concert on Red Square tonight. Tchaikovsky, with real cannons. Rustam needs somebody who can count.`, stages: [
  { at: 'kostya', hour: 21.2, weather: 'clear', run: async m => { await gear(m); await m.getIn(m.taxi(), 'Get in your taxi'); const p = m.A.road(YARD[0], YARD[1], { kerb: 1 }); m.cast('rustam', ...m.spots(p.x, p.z, 1, 3, 9)[0]); await m.go([p.x, p.z], 'Meet Rustam behind the vans', { car: 1, r: 16 }); await m.out('Get out'); await m.scene(`
rustam: Fast Money Limited. Eight vans. Every night they go out and take people's televisions.
misha: I thought that was us.
rustam: That's why Savin wants them gone.
misha: So we just blow them up? In the middle of Moscow?
rustam: Listen. The orchestra has twelve cannons. We have eight vans. Nobody counts cannons.
misha: And if I get it wrong?
rustam: Then somebody counts.`); } },
  { at: [YARD[0] + 18, YARD[1] - 24], hour: 21.6, weather: 'clear', run: async m => {
    const L = await gear(m), V = yardVans(m); m.g.police.off = 1; const r = m.cast('rustam', YARD[0] + 20, YARD[1] - 23, 0), G = m.foes([[YARD[0] + 10.5, YARD[1] + 6.5], [YARD[0] - 6, YARD[1] + 6.5], [YARD[0] + 27, YARD[1] + 5]], { gun: null, hp: 60, ids: ['security-male-01'], up: [.12, .12, .15, .9] }); const pt = [[[2, 6.5], [19, 6.5]], [[-6, -5], [-6, 18]], [[27, 18], [10, 19.5], [27, -5]]]; G.forEach((a, i) => { a.alert = 0; a.quiet = 1; a.path = pt[i].map(([x, z]) => [YARD[0] + x, YARD[1] + z]); }); const stop = m.sneak(G, { d: 10, cb: () => m.T.lost('A guard saw you under the vans') }); m.bg(`
rustam: One charge under each pair. Stay low, and wait until they look away.`, { phone: 1 }); let n = 0; for (const [x, z, t] of [[3.5, -3.4, 'left'], [17.5, -3.4, 'right'], [3.5, 16.4, 'left'], [17.5, 16.4, 'right']]) { const X = YARD[0] + x, Z = YARD[1] + z; await m.use(X, Z, `Put a charge under the vans: ${n} of 4 done. Stay out of the guards' sight`, 'Place the charge', { r: 2.6 }); n++; near(m, 'beep', m.P, .7, 6, 40); L.add('c4', X, Z + (z < 0 ? 1.2 : -1.2), { r: .4, y: m.g.world.ground(X, Z) + .05 }); if (n === 2) m.bg(`misha: Two more. They're tuning up. I can hear the violins.`, { phone: 1 }); } await m.go([YARD[0] + 18.6, YARD[1] - 24], 'Go back to Rustam', { r: 4, foot: 1 }); stop(); for (const a of G) { const b = m.T.blips.find(q => q.o === a); if (b) m.unblip(b); m.A.remove(a); } } },
  { at: [YARD[0] + 18, YARD[1] - 25], hour: 22, weather: 'clear', run: async m => {
    const L = await gear(m), g = m.g, w = g.world, V = yardVans(m), y = w.ground(YARD[0], YARD[1]); m.g.police.off = 1; empty(m, 1); m.cast('rustam', YARD[0] + 19.8, YARD[1] - 23.4, -1.4); m.P.place(YARD[0] + 18, YARD[1] - 24, 1.2); await m.scene(`
rustam: Here's the button. When the cannon goes, you go. Not before. Not after.
misha: I failed music at school.
rustam: What was wrong with it?
misha: The timing.`); const buf = await L.record('1812'); let hit = 0, bad = 0, used = new Set(), i = 0, held = 1, last = -9; const X = 238, Z = -530; m.T.lock = 1; m.T.letter(1); m.P.a.play?.('m_idle_neutral');
    const boom = v => { g.explode(v.x, v.y + .3, v.z, v); v.hp = 0; g.shake = .7; };
    const beat = L.beat = new Beat(L, buf, SHOTS, { lead: 1.2, gain: .95, fire: () => { m.audio?.world?.('cannon', m.audio.fx, .7, .85) ?? near(m, 'cannon', { x: g.cam.pos[0] - 30, y, z: g.cam.pos[2] + 40 }, 1, 60, 900, .85); g.lights.add(X, y + 20, Z, 200, 260, 190, 110); const f = rocket(g, X + (R() - .5) * 90, Z + (R() - .5) * 60, w.C.terr(X, Z)); m.task(dt => f(dt) ? undefined : false); } });
    let press = 0; const key = e => { if (e.repeat) return; if (e.type === 'keydown' && !['Space', 'KeyE', 'Enter'].includes(e.code)) return; press = 1; }; addEventListener('keydown', key); addEventListener('pointerdown', key); m.T.objective('Press Space or click exactly when the cannon fires'); let cam = 0;
    try { await m.until(dt => {
      const t = beat.t, d = beat.near(), nx = beat.next(), g0 = beat.i ? SHOTS[beat.i - 1] : 0, gap = beat.i < SHOTS.length ? SHOTS[beat.i] - g0 : 1; if (m.T.bot && Math.abs(d) < .06) press = 1; m.T.meter(nx > 90 ? 'The last one has gone' : nx < .25 || Math.abs(d) < .16 ? 'NOW' : `Next cannon in ${nx.toFixed(1)}    vans ${hit} of 8    ${'● '.repeat(bad)}${'○ '.repeat(3 - bad)}`, cl(1 - nx / gap, 0, 1), nx < .9);
      if (press) { press = 0; if (t - last > .5) { last = t; const v = V[hit]; if (Math.abs(d) < .42 && !used.has(Math.round((t + d) * 10))) { used.add(Math.round((t + d) * 10)); boom(v); hit++; m.T.big(Math.abs(d) < .14 ? 'Perfect' : '', ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'][hit]); if (hit === 1) m.bg(`rustam: Good. Nobody even turned round.`); if (hit === 4) m.bg(`misha: I think I'm starting to like this one.`); } else if (t > 1) { bad++; near(m, 'alarm', V[hit] || m.P, .5, 10, 120); m.T.big('', bad > 1 ? 'Somebody has stopped listening to the music' : 'Off the beat. A window lights up'); if (bad > 2) m.T.lost('Somebody counted the cannons'); } } }
      cam += dt; const k = cam * .05, px = YARD[0] + 17 + Math.sin(k) * 11, pz = YARD[1] - 17 - Math.cos(k * 1.3) * 3, tg = V[Math.min(hit, 7)]; (m.T.eye ??= [tg.x, tg.z]); m.T.eye[0] += (tg.x - m.T.eye[0]) * dt * .8; m.T.eye[1] += (tg.z - m.T.eye[1]) * dt * .8; m.T.cine({ pos: [px, y + 2.3 + Math.sin(k * .7) * .7, pz], at: [m.T.eye[0], y + 3.6, m.T.eye[1]], fov: .84, dof: 0 }, 1);
      if (8 - hit > SHOTS.length - beat.i + (beat.near() > -.42 && beat.near() < 0 ? 1 : 0) && t > SHOTS[0]) { if (hit < 6) m.T.lost('The concert is over, and the vans are still there'); else return true; } return hit >= 8; }); } finally { removeEventListener('keydown', key); removeEventListener('pointerdown', key); m.T.meter(null); m.T.eye = null; }
    m.T.objective(null); await m.wait(1.1); /* two men walk away from it, and neither of them looks round */ const a = m.cast('misha', YARD[0] + 15.4, YARD[1] - 6, 2.9), b = m.cast('rustam', YARD[0] + 17, YARD[1] - 5.6, 2.9); m.P.a.hide = 1; m.A.go(a, YARD[0] + 20.6, YARD[1] - 27, { r: .3 }); m.A.go(b, YARD[0] + 22.2, YARD[1] - 26.6, { r: .3 }); let left = V.filter(v => v.hp > 0), n = 0; m.task(() => { if (beat.t > SHOTS[SHOTS.length - 1] + 6) return false; }); const say = m.say(`
misha: Can I look now?
rustam: No.
misha: It's really big, isn't it?
rustam: [chuckle] Yes.`); m.task(dt => { n += dt; if (n > 2.4 && !m.T.bang) { m.T.bang = 1; const v = V[6]; g.explode(v.x - 3, y + .5, v.z, v); g.explode(v.x + 6, y + .5, v.z - 9); g.shake = .4; for (const q of left) { q.hp = 0; } } return n < 9; }); m.T.bang = 0; await m.view([YARD[0] + 22.6, y + 1.1, YARD[1] - 30], [YARD[0] + 14, y + 1.9, YARD[1] - 6], 8, .62, { to: [YARD[0] + 23.4, y + .9, YARD[1] - 32], at: [YARD[0] + 15, y + 2.2, YARD[1] - 9], stay: 1 }); await say; beat.stop(); m.P.a.hide = 0; m.drop('misha'); m.P.place(YARD[0] + 21, YARD[1] - 27, 2.9); m.endScene(); m.leave('rustam'); } } ] };

// ---------------------------------------------------------------- Act III
// Kostya died a hundred steps from his own door. Somebody is still waiting for him there
const PAL = [.92, .66, .42];
export const THIRTEEN = { id: 'thirteen', name: 'Thirteen', ru: 'Тринадцатый', ch: 'Act III · The Dispatcher', at: 'kostya', pay: 0, call: `
dasha: Misha? I was at Kostya's place, to get his things. There's a dog outside the door.
dasha: The neighbour says it's been there for nine days. It won't let anybody touch it.`, stages: [
  { at: 'kostya', hour: 6.4, weather: 'cloudy', run: async m => {
    const L = await gear(m), g = m.g, w = g.world, W = m.W('kostya'), S1 = m.W('store1'); let D; m.g.police.off = 1; await m.black(async () => { const v = m.P.veh; if (v) { m.P.veh = null; m.P.a.seat = null; m.audio.engineOff(); } const s = m.at('kostya', 1.6, .6); D = m.P.mode = new Dog(L, s[0], s[1], s[2], { tint: PAL }); m.P.cam.yaw = Math.atan2(W.nz, W.nx) + Math.PI; m.P.cam.pitch = -.1; }); m.T.big('Thirteen', 'Nine days');
    /* where he used to walk: from his door, past the bench and the kiosk, to the place where he went in and did not come out */ const E = m.at('store1', 3, .5), way = m.trek(W.x + W.nx * 3, W.z + W.nz * 3, E[0], E[1], 26); way.push([E[0], E[1]]); const P = []; for (let i = 0, l = [W.x + W.nx * 2, W.z + W.nz * 2]; i < way.length; i++) { const d = hyp(way[i][0] - l[0], way[i][1] - l[1]), n = Math.max(1, Math.round(d / 2.2)); for (let k = 1; k <= n; k++) P.push([l[0] + (way[i][0] - l[0]) * k / n, l[1] + (way[i][1] - l[1]) * k / n]); l = way[i]; } D.trail = P; m.g.traffic.lull = .5;
    let sn = 0; m.T.objective('Hold the right mouse button and find his smell'); await m.until(dt => { if (g.input.aim || m.T.bot) sn += dt; return sn > 1.6; }); m.T.objective(null);
    /* what a dog remembers */ const mem = [[.26, `
kostya: Hey, you. Are you following me?
kostya: I haven't got anything. Okay, half a sausage. You can have the bigger half.`, 'm_wave'], [.52, `
kostya: So I'm number twelve. I guess that makes you thirteen.
kostya: Don't tell anybody. You're not supposed to have a name either.`, 'm_idle_neutral'], [.76, `
kostya: I'm going to be a dentist. You'd hate that. You'd have to open your mouth.
kostya: Stay here, okay? I'll be ten minutes. I just have to give them something back.`, 'm_wave']]; let i = 0, on = 0; const N = P.length, fd = () => { let b = 0, bd = 1e9; P.forEach((p, j) => { const d = hyp(p[0] - m.P.x, p[1] - m.P.z); if (d < bd) { bd = d; b = j; } }); return [b, bd]; }; let best = 0, lost = 0, idle = 0;
    const auto = m.T.bot && m.task(dt => { if (on) return; const p = P[Math.min(N - 1, best + 2)]; if (p) { m.P.x = p[0]; m.P.z = p[1]; m.P.y = w.ground(p[0], p[1], m.P.y + 3); } return !!m.P.mode && best < N - 1; });
    await m.until(dt => {
      const [b, d] = fd(); if (d < 7) best = Math.max(best, b); m.T.objective(d > 24 ? 'You have lost the smell. Go back, and hold the right mouse button' : 'Follow his smell'); m.T.meter('', best / (N - 1)); if (best >= N - 3 && d < 5) return true;
      if (!on && i < mem.length && best >= mem[i][0] * N) { on = 1; const [, t, clip] = mem[i++], q = P[Math.min(N - 1, best + 2)], a = m.cast('kostya', q[0], q[1], Math.atan2(m.P.x - q[0], m.P.z - q[1]), { near: 1 }); a.ghost = 1; m.A.play(a, clip); D.sit = 1; g.canvas.style.transition = 'filter 1s'; g.r.sepia = .3; const s = m.view([(q[0] + m.P.x) / 2 - (q[1] - m.P.z) * .75, m.P.y + .75, (q[1] + m.P.z) / 2 + (q[0] - m.P.x) * .75], [q[0], m.P.y + 1.15, q[1]], 1.2, .8, { stay: 1 }).then(() => m.say(t)).then(async () => { await m.wait(.5); m.endScene(); m.drop('kostya'); g.r.sepia = 0; D.sit = 0; g.sprites.puff(q[0], m.P.y + 1, q[1], .9, .75, .5, 8, 1); on = 0; }); s.catch(() => { }); } return false; }); m.T.meter(null); m.T.objective(null); void lost; void idle; } },
  { at: 'store1', hour: 7.4, weather: 'cloudy', run: async m => {
    const L = await gear(m), g = m.g, W = m.W('store1'), e = m.at('store1', 1.5, .4), y = g.world.ground(e[0], e[1]) ; let D; m.g.police.off = 1; if (m.P.mode) { D = m.P.mode; } else { D = m.P.mode = new Dog(L, ...m.at('store1', 3, .5), { tint: PAL }); } m.T.objective('Scratch at the door'); const k = m.mark(e[0], e[1], { r: 1.6 }); let h = 0; m.T.hints.push({ ok: () => hyp(m.P.x - e[0], m.P.z - e[1]) < 2.6, t: 'Scratch at the door', f: () => h = 1 }); await m.until(() => h); m.unmark(k); m.T.hints.length = 0; m.T.objective(null); near(m, 'whine', m.P, 1.1, 8, 60);
    await m.black(async () => { m.P.mode = null; D.end(); L.items = L.items.filter(e => e.pal); m.hour(8.5); m.P.place(...m.at('store1', 40, 6)); m.P.a.hide = 1; }); const s = new Stray(L, e[0], e[1], { tint: PAL }); s.e.a = Math.atan2(W.nx, W.nz) + Math.PI; const C = m.at('store1', 6.5, 3.4), A = [C[0], y + .8, C[1]], B = [e[0], y + .5, e[1]]; /* he waits; the day goes by over him */ let t = 0; m.task(dt => { t += dt; g.r.hour = 8.5 + Math.min(13.2, t * 1.65); g.r.forceSky = 1; if (t > 4.5 && !m.T.rn) { m.T.rn = 1; g.setWeather('rain'); } return t < 8.2; }); m.T.rn = 0; await m.view(A, B, 8.4, .62, { to: [C[0] - W.nx * 1.4, y + .7, C[1] - W.nz * 1.4], stay: 1 }); near(m, 'whine', { ...s.e }, 1, 8, 60);
    const v = m.taxi() || m.car('sedan', W.x, W.z, { role: 'taxi' }), p = m.at('store1', 11, 1.5); v.x = p[0]; v.z = p[1]; v.y = g.world.ground(p[0], p[1], 1e9); v.yaw = Math.atan2(-W.nz, -W.nx); v.vx = v.vz = 0; v.first = 1; v.head = 1; v.axes(); m.P.a.hide = 0; const q = m.at('store1', 5.6, .7); m.P.place(q[0], q[1], Math.atan2(-W.nx, -W.nz)); m.P.a.yaw = m.P.yaw; s.e.a = Math.atan2(W.nx, W.nz) + .2; const face = m.at('store1', .45, -.35), eye = [face[0], y + 1, face[1]]; await m.view(eye, [q[0], y + 1.02, q[1]], 1.6, .86, { stay: 1 }); await m.say(`
misha: You're Kostya's.
misha: He's not coming out, buddy. I was there. I'm sorry.`); s.go(...m.at('store1', 3.2, .6), .9); m.P.a.play?.('m_crouch_idle', .3); await m.say(`
misha: I know. I waited for somebody too. I waited a whole year, and I knew the whole time.
misha: Listen. There's a taxi. It's warm. It smells of old people and pine trees.
misha: You don't have to like me.`); s.go(...m.at('store1', 4.8, .7), 1.2); await m.wait(1.6); near(m, 'bark', { ...s.e }, .7, 9, 60, 1.05); await m.say(`misha: Okay. Get in, Thirteen.`); m.P.a.play?.('m_idle_neutral', .3); m.flags.dog = 1; await m.wait(.8); await m.black(async () => { L.items = L.items.filter(e => e.pal); m.P.board(v); L.friend(1); }); m.endScene(); } },
  { at: 'store1', car: 1, run: async m => { const L = await gear(m); L.friend(1); m.bg(`
misha: So, rules. No chewing the belts. No barking at customers.
misha: And if somebody calls you a number, you bite them.`); await m.go('mama', 'Take Thirteen to Mama', { car: 1, r: 14 }); m.cast('mama', ...m.at('mama', 2.6, .5)); await m.out('Get out'); const d = m.at('mama', 3.6, -1.1), S = new Stray(L, d[0], d[1], { tint: PAL }); if (L.pal) L.pal.off = 1; S.e.a = Math.atan2(m.at('mama', 2.6, .5)[0] - d[0], m.at('mama', 2.6, .5)[1] - d[1]); near(m, 'bark', { ...S.e }, .7, 9, 60); await m.scene(`
mama: What's that?
misha: That's Thirteen.
mama: He's soaking wet. He's filthy.
misha: He was Kostya's.
mama: [sigh] Does he like soup?`); if (L.pal) L.pal.off = 0; L.drop(S.e); } } ] };

// Tamaz tells it, and Misha has heard it before. What happens on the ice depends on who is talking
const RIVER = m => { const w = m.g.world, o = []; let c = 460; for (let x = -390; x <= 1440; x += 30) { let b = null, bd = 1e9, a = null; for (let z = c - 260; z <= c + 260; z += 6) { const q = w.inWater(x, z); if (q && a === null) a = z; if ((!q || z + 6 > c + 260) && a !== null) { const k = (a + z) / 2; if (z - a > 36 && Math.abs(k - c) < bd) { bd = Math.abs(k - c); b = [x, k, z - a]; } a = null; } } if (b) { o.push(b); c = b[1]; } }
  while (o.length && o[o.length - 1][0] > 1280) o.pop(); /* where it turns south */ c = 1330; for (let z = 600; z <= 2300; z += 30) { let b = null, bd = 1e9, a = null; for (let x = c - 200; x <= c + 200; x += 6) { const q = w.inWater(x, z); if (q && a === null) a = x; if ((!q || x + 6 > c + 200) && a !== null) { const k = (a + x) / 2; if (x - a > 60 && Math.abs(k - c) < bd) { bd = Math.abs(k - c); b = [k, z, x - a]; } a = null; } } if (b) { o.push(b); c = b[0]; } } return o; };
export const ICE = { id: 'ice', name: 'Thin Ice, as Told by Tamaz', ru: 'Тонкий лёд', ch: 'Act III · The Dispatcher', at: 'bar', pay: 0, call: `
tamaz: Come to the bar. You look like a man who needs a story.
misha: Is it the one with the ice?
tamaz: It might be the one with the ice.`, stages: [
  { at: 'bar', hour: 20, weather: 'rain', run: async m => { await gear(m); await m.enter('bar', 'Meet Tamaz at the bar', Q => { m.into(Q, 'tamaz', -.6, 3, 0); }); await m.scene(`
tamaz: February, eighty-seven. It's my wife's birthday. The first wife. I've got her a present.
misha: A gramophone.
tamaz: A gramophone! And no time to pay for it.
misha: So you stole it.
tamaz: I was going to explain. But the police were in the way, and the bridge was up, and the river was frozen. So.
misha: So you drove on the river.
tamaz: Who's telling this?`); } },
  { at: [-360, 330], hour: 17.6, weather: 'snow', run: async m => {
    const L = await gear(m), g = m.g, w = g.world, Q = RIVER(m), Y = w.C.waterY; let v, G; m.g.police.off = 1; L.freeze(); g.r.sepia = .2; const S = [0]; for (let i = 1; i < Q.length; i++) S.push(S[i - 1] + hyp(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const at = s => { let i = 1; while (i < Q.length - 1 && S[i] < s) i++; const k = cl((s - S[i - 1]) / (S[i] - S[i - 1]), 0, 1), a = Q[i - 1], b = Q[i], d = hyp(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, (b[0] - a[0]) / d, (b[1] - a[1]) / d, a[2]]; }, idx = (x, z) => { let b = 0, bd = 1e9; for (let i = 0; i < Q.length - 1; i++) { const a = Q[i], c = Q[i + 1], l = S[i + 1] - S[i], k = cl(((x - a[0]) * (c[0] - a[0]) + (z - a[1]) * (c[1] - a[1])) / l / l, 0, 1), d = hyp(a[0] + (c[0] - a[0]) * k - x, a[1] + (c[1] - a[1]) * k - z); if (d < bd) { bd = d; b = S[i] + l * k; } } return b; }, END = S[S.length - 1] - 70;
    const ck = m.T.fails && ICE.ck || { s: 20, st: 0 }; ICE.ck = ck; /* a second try goes on from where the story had got to */ await m.black(async () => { const p = at(ck.s); m.weather('snow'); g.r.w.snow = 1; m.be('tamaz'); v = m.car('volga21', p[0], p[1], { exact: 1, yaw: Math.atan2(p[3], p[2]), paint: [1, 1, 1], dirt: .1, hp: 1 }); if (m.P.veh) m.P.veh = null; m.P.place(p[0], p[1], 0); m.P.board(v); G = L.add('gram', v.x, v.z, { r: 1, near: 60 }); G.tick = () => { const q = v.pt(-.1, v.m.h + .02, 0); G.x = q[0]; G.y = q[1]; G.z = q[2]; G.F = v.R; G.U = v.U; G.W = v.F.map(n => -n); G.hide = v.sunk; }; }); L.song('bala', { from: G, gain: .95, ref: 26, tone: 3800, loop: 1 }); v.vx = Math.cos(v.yaw) * 9; v.vz = Math.sin(v.yaw) * 9;
    m.failIf(() => (v.dunk || v.sunk) && 'Tamaz: "No, wait. I didn\'t drown. I\'m sitting right here"'); m.failIf(() => !fine(v) && 'Tamaz: "It didn\'t explode. Forget that part"'); m.failIf(() => m.P.veh !== v && 'Tamaz: "I never got out. Why would I get out?"'); let C = [], tank = null, stage = ck.st, s = ck.s, tH = 3, jump = 0, gap = 0, still = 0, dn = 1; const say = t => { dn = 0; m.bg(t).then(() => dn = 1, () => dn = 1); };
    const cop = (d, off) => { const s1 = Math.max(4, s + d), p = at(s1), c = m.car('volga', p[0] - p[3] * off, p[1] + p[2] * off, { exact: 1, yaw: Math.atan2(p[3], p[2]), paint: [.92, .78, .12], hp: 1, dirt: .3 }); c.off = off; c.cop = 1; c.vx = v.vx; c.vz = v.vz; m.blip(c, '#ffa02e'); g.sprites.puff(c.x, c.y + 1, c.z, .95, .95, 1, 16, 4); near(m, 'siren', c, .7, 30, 400); C.push(c); return c; }, lose = c => { const b = m.T.blips.find(q => q.o === c); if (b) m.unblip(b); };
    if (m.T.bot) m.task(() => { if (s > END) return false; const p = at(s + 1.3); v.x = p[0]; v.z = p[1]; v.yaw = Math.atan2(p[3], p[2]); v.vx = p[2] * 24; v.vz = p[3] * 24; });
    s = ck.s; cop(-26, 3); if (stage) { cop(-34, -5); if (m.T.fails < 3) { cop(-40, 0); cop(-46, 6); } } else say(`
tamaz: So there I am, on the ice. The gramophone's on the roof. And behind me, one police car.
misha: Last time it was four.`); m.T.objective(stage > 1 ? 'The ice is breaking up. Steer round the holes' : 'Drive down the frozen river. Do not stop: the ice is thin');
    await m.until(dt => {
      s = idx(v.x, v.z); const u = hyp(v.vx, v.vz); if (stage !== ICE.ck.st && stage !== 5) ICE.ck = { s, st: stage }; m.T.meter(v.strain > .3 ? 'The ice is giving way! Keep moving' : `The story so far`, v.strain > .3 ? v.strain : s / END, v.strain > .3); g.lights.add(v.x, Y + 2.4, v.z, 7, .1, .1, .1); still = u < 2.5 ? still + dt : 0;
      for (const c of C) { if (c.sunk || c.dunk || c.hp < .15) { if (!c.lost) { c.lost = 1; c.ai = null; lose(c); m.T.big('', ['Tamaz: "He was fine, he could swim"', 'Tamaz: "Goodbye, officer"', 'Tamaz: "That one was my cousin"'][C.filter(q => q.lost).length % 3]); } continue; } const cs = idx(c.x, c.z), d = hyp(c.x - v.x, c.z - v.z), a = d < 15 ? [v.x + v.vx * .5, v.z + v.vz * .5] : (() => { const p = at(cs + 16 + (c.u || 0) * .8); return [p[0] - p[3] * c.off, p[1] + p[2] * c.off]; })(); c.ai = { k: 'path', ghost: 1, p: [[c.x, c.z], a, [a[0] + (a[0] - c.x) * .3, a[1] + (a[1] - c.z) * .3]], lim: cl(u + (s - cs > 40 ? 9 : s - cs > 12 ? 3.5 : -1), 7, 33), calm: 0, cb: () => { } }; c.fl = (c.fl || 0) + dt; if (c.fl % .8 < .4) g.lights.add(c.x, c.y + 2, c.z, 14, 2, 5, 18); if (R() < dt * .3) near(m, 'siren', c, .5, 20, 260); if (still > 2.4 && d < 12) m.T.lost('Tamaz: "They didn\'t catch me. I\'d remember that"'); }
      /* the ice opens where the story needs it to */ if (stage >= 2 && stage !== 5 && (tH -= dt * cl(u / 18, .3, 1.2)) < 0) { tH = 1.9 + R() * 1.4 + Math.min(3, m.T.fails) * .7; const p = at(s + 40 + u * 2); let o = (R() - .5) * Math.min(38, p[4] * .5); if (m.T.bot && Math.abs(o) < 8) o = 9; L.crack(p[0] - p[3] * o, p[1] + p[2] * o, 3.4 + R() * 2.2); }
      if (stage === 0 && dn && s > 130) { stage = 1; cop(-30, -5); cop(-36, 0); cop(-42, 6); say(`
tamaz: Four! Four police cars. I was being modest.
misha: And the ice was breaking.
tamaz: I was getting to the ice!`); }
      else if (stage === 1 && dn && s > 330) { stage = 2; m.T.objective('The ice is breaking up. Steer round the holes'); say(`
tamaz: So the ice is breaking up, left and right. Boom! Boom! And the music's still playing!
misha: Wasn't there a blizzard?`); }
      else if (stage === 2 && dn && s > 620) { stage = 3; g.r.w.fog = Math.max(g.r.w.fog, .0032); g.r.wt.fog = g.r.w.fog; near(m, 'wind', v, 1.4, 30, 300); say(`
tamaz: There was a terrible blizzard.
misha: And then the tank came.
tamaz: And then the... Yes! And then a tank came!`); }
      else if (stage === 3 && dn && s > 830) { stage = 4; const p = at(s + 120); tank = L.tank(p[0], p[1], Math.atan2(-p[3], -p[2]), {}); tank.noenter = 1; tank.nocol = 0; tank.iceok = 1; tank.ty = 0; near(m, 'cannon', tank, 1, 60, 600); say(`
misha: Tamaz. I made up the tank.
tamaz: Oh. Okay. No tank.`); m.task(() => { if (!tank) return false; if (dn || hyp(tank.x - v.x, tank.z - v.z) < 16) { g.sprites.puff(tank.x, tank.y + 1.6, tank.z, .95, .95, 1, 60, 7); m.A.dropCar(tank); tank = null; near(m, 'cork', v, 1.4, 20, 200, .7); return false; } }); }
      else if (stage === 4 && dn && !tank && s > 1080) { stage = 5; gap = s + Math.max(150, u * 7); /* open sky over it: no bridges */ for (let k = 0, ok = 0; k < 150 && !ok; k++) { ok = 1; const c = at(gap); for (let d = -40; d <= 60; d += 5) { const q = at(gap + d); if (q[2] * c[2] + q[3] * c[3] < .985) ok = 0; /* a straight piece: round a bend you would land in the same hole again */ for (const o of [-6, 0, 6]) if (w.ground(q[0] - q[3] * o, q[1] + q[2] * o, 1e9) > Y + 2) ok = 0; } if (!ok) gap += 8; } const p = at(gap); for (let o = -p[4] / 2 + 2; o < p[4] / 2; o += 5) L.crack(p[0] - p[3] * o, p[1] + p[2] * o, 4.6); for (const c of C) if (!c.lost && idx(c.x, c.z) < s - 150) { c.x = v.x - v.vx * 1.6; c.z = v.z - v.vz * 1.6; } m.T.objective('There is a gap right across the river. Hit it at full speed'); say(`
tamaz: And then there was the hole. From one bank to the other. Ten metres!
misha: Last time it was five.
tamaz: I was a younger man last time. Hold on to your glass!`); }
      if (stage === 5) { const d = gap - s; m.T.meter(`${Math.round(u * 3.6)} km/h. You need 65. The gap is in ${Math.max(0, d) | 0} m`, u / 18, u < 18); if (d < 11 && !jump) { jump = 1; if (u >= 17.5 || m.T.fails > 2) { v.vy = 7.4; v.y += .4; v.dunk = 0; g.slow = .42; g.shake = .1; near(m, 'cheer', v, .8, 40, 300); jump = 2; } } }
      if (jump === 2 && s > gap + 9) { g.slow = 1; jump = 3; stage = 6; v.iceok = 1; m.T.big('Ten metres'); for (const c of C) if (!c.lost) { c.ai = null; c.vx *= .4; c.vz *= .4; } m.T.objective('Get the gramophone home'); say(`
tamaz: And I looked back, and they were all standing on the other side. And one of them was clapping.
misha: Nobody was clapping.
tamaz: One of them was clapping, Misha.`); } if (jump === 2) { const p = at(gap); g.cine = null; m.T.cine({ pos: [p[0] - p[3] * 15 + p[2] * 7, Y + 1.5, p[1] + p[2] * 15 + p[3] * 7], at: [v.x, v.y + .9, v.z], fov: .8, dof: 0 }, 1); } else if (jump === 3) { jump = 4; g.cine = null; g.r.reset = 2; }
      return stage === 6 && dn && s > gap + 30; }); m.T.meter(null); m.T.objective(null); g.slow = 1; await m.wait(.4); } },
  { at: 'bar', hour: 21.4, weather: 'rain', run: async m => { m.g.legend.clear(); m.g.r.sepia = 0; m.be(null); let Q; await m.black(async () => { if (m.P.veh) { m.P.veh = null; m.P.a.seat = null; m.audio.engineOff(); } Q = await m.room('bar', { in: [-.7, 2, 0] }); m.into(Q, 'tamaz', -.6, 3, 0); }); await m.scene(`
misha: So what did she say?
tamaz: She said, it's lovely, but we don't have a record.
misha: [chuckle] You drove across a river for it.
tamaz: So I sang. All evening. I was terrible. She laughed until she had to sit on the floor.
misha: How long were you married?
tamaz: Four years. Good ones. She lives in Riga now. She's still got the gramophone.
tamaz: People think a story has to be true, Misha. It only has to be warm.`); m.free(); } } ] };

// ---------------------------------------------------------------- Act IV
export const REHEARSAL = { id: 'rehearsal', name: 'Rehearsal', ru: 'Репетиция', ch: 'Act IV · The Twelve', at: 'garage2', pay: 0, call: `
tamaz: Misha, look out of the window! They've blocked us in! Concrete, jeeps, those iron things from the war!
misha: The bus is coming at one o'clock. It won't get through.
tamaz: No. But do you know what's driving past at midnight? For the parade?
misha: Tamaz.
tamaz: I rebuilt the gearbox on number eight. They think I'm the driver.`, stages: [
  { at: [-600, 2240], hour: 23.8, weather: 'clear', run: async m => {
    const L = await gear(m), g = m.g, w = g.world, P = m.ringway([[809, 2267], [-45, 2324], [-1213, 1922], [-1735, 1601]]); m.g.police.off = 1; empty(m, 1); const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); let i0 = P.findIndex(p => p[0] < -260); if (i0 < 2) i0 = 2; const yw = i => Math.atan2(P[Math.min(P.length - 1, i + 1)][1] - P[i - 1][1], P[Math.min(P.length - 1, i + 1)][0] - P[i - 1][0]); m.T.P = P; const T = []; for (let k = 0; k < 4; k++) { const i = i0 + k * 4, t = L.tank(P[i][0], P[i][1], yw(i), { shells: 9 }); t.armed = 0; if (k) t.noenter = 1; t.i = i; T.push(t); } const me = T[0], a = m.cast('sergeant', me.pt(0, 0, 4)[0], me.pt(0, 0, 4)[2], 0); await m.black(async () => { if (m.P.veh) { m.P.veh = null; m.P.a.seat = null; m.audio.engineOff(); } const q = me.pt(1.4, 0, 5.4); m.P.place(q[0], q[2], 0); m.cast('sergeant', me.pt(1, 0, 3.4)[0], me.pt(1, 0, 3.4)[2], 0);  }); await m.scene(`
sergeant: Number eight! Where's Tamaz?
misha: He's got a cold. I'm his nephew.
sergeant: Can you drive one of these?
misha: It's got a wheel, hasn't it?
sergeant: No.
misha: Then I'll learn fast.
sergeant: Stay twenty metres behind number seven. Don't touch anything. When we get to Smolenskaya, I count them.`); m.failIf(() => me.hp < .1 && 'You broke a seventy-year-old tank'); await m.getIn(me, 'Climb into the tank'); m.leave('sergeant'); m.toast('T-34-85', 'W/S drive, A/D turn on the spot, mouse turns the turret'); near(m, 'tankeng', me, 1); let far = 0, t = 0, out = 0; m.T.needH = me;
    for (const k of [1, 2, 3]) { const t = T[k]; t.kin = 1; } const goal = P.findIndex(p => p[0] < -1010), Z = m.mark(P[goal][0], P[goal][1], { r: 30, car: 1 }); m.T.objective('Stay in line behind number seven'); m.bg(`
tamaz: Well? How is it?
misha: It's like driving a house.
tamaz: Wait for the bridge, then turn right. They won't notice. They never look back. That's what tanks are for.`, { phone: 1 });
    if (m.T.bot) m.task(() => { if (out) return false; const i = Math.max(2, (T[1].i | 0) - 4), p = P[i]; me.x = p[0]; me.z = p[1]; me.yaw = yw(i); });
    await m.until(dt => { t += dt; const run = Math.min(9.5, t * 1.6); for (const k of [1, 2, 3]) { const q = T[k], gapp = hyp(me.x - T[1].x, me.z - T[1].z); q.i = Math.min(P.length - 2, q.i + dt * run / 6 * (gapp > 45 ? .45 : 1)); const j = q.i | 0, f = q.i - j, A = P[j], B = P[j + 1]; q.x = A[0] + (B[0] - A[0]) * f; q.z = A[1] + (B[1] - A[1]) * f; const y = yw(Math.max(1, j)), y2 = yw(Math.min(P.length - 2, j + 1)); q.yaw = y + Math.atan2(Math.sin(y2 - y), Math.cos(y2 - y)) * f; q.vx = Math.cos(q.yaw) * run; q.vz = Math.sin(q.yaw) * run; q.y = w.ground(q.x, q.z, q.y + 1.5); q.axes(); if (R() < dt * 9) { const p = q.pt(-3, .8, .3); g.sprites.smoke(p[0], p[1], p[2], 1, .15, .35, 1.4, 1); } } const d = hyp(me.x - T[1].x, me.z - T[1].z); far = d > 75 || d < 7 ? far + dt : 0; m.T.meter(`Number seven is ${d | 0} m ahead`, cl(d / 75, 0, 1), d > 55 || d < 9); if (far > 9) m.T.lost(d < 9 ? 'You drove into number seven' : 'The sergeant noticed the gap'); return hyp(me.x - P[goal][0], me.z - P[goal][1]) < 34; }); out = 1; m.unmark(Z); m.T.meter(null); m.T.objective(null); m.T.tk = me; m.T.col = T.slice(1); } },
  { at: [-1000, 2030], hour: 0.1, weather: 'clear', run: async m => {
    const L = await gear(m), g = m.g, w = g.world, W = m.W('garage2'), C = m.yard('garage2', 24); m.g.police.off = 1; empty(m, 1); let me = m.P.veh?.k === 'tank' ? m.P.veh : null; if (!me) { const p = m.A.road(-1000, 2030); me = L.tank(p.x, p.z, p.yaw, {}); if (m.P.veh) m.P.veh = null; m.P.place(me.x + 4, me.z, 0); await m.getIn(me, 'Climb into the tank'); } me.armed = 0; m.T.needH = me; m.failIf(() => me.hp < .1 && 'You broke a seventy-year-old tank'); m.armour(me, .12); m.bg(`
misha: Okay. I'm out of the line. Where am I going?
tamaz: Straight! There's a small street!
misha: Is it small like a tank?
tamaz: It is now!`, { phone: 1 });
    const p0 = m.A.road(W.x, W.z, { kerb: 0 }), dir = p0.yaw, at = (a, b) => [p0.x + Math.cos(dir) * a - Math.sin(dir) * b, p0.z + Math.sin(dir) * a + Math.cos(dir) * b], B = []; for (const s of [-1, 1]) { for (let i = -2; i <= 2; i++) { const q = at(s * 34, i * 1.9); B.push(L.add('ring', q[0], q[1], { a: R() * 6, r: 1.2, hp: 1 })); if (i % 2 === 0) { const r = at(s * 40, i * 1.9 + .6); B.push(L.add('hedge', r[0], r[1], { a: R() * 6, r: 1.4, hp: 1 })); } } } const J = [[27, -2.4], [27, 2.4], [-27, 0]].map(([a, b]) => { const q = at(a, b), v = m.car('suv', q[0], q[1], { exact: 1, yaw: dir + 1.5, paint: [.03, .03, .035], hp: 1 }); v.noenter = 1; v.jeep = 1; return v; }), F = m.foes([at(22, 3), at(22, -3), at(-22, 2), at(-22, -3), at(18, 0), at(-18, 0)], { gun: 'pistol', hp: 70, acc: 2.6 }); for (const f of F) m.unblip(m.T.blips.find(b => b.o === f));
    await m.go([p0.x, p0.z], 'Drive the tank to the garage', { car: 1, r: 95, fast: 1 }); m.alarm(F); me.armed = 1; me.shells = 40; let shot = 0, n0 = B.length + J.length; const pop = (e, k = 1) => { if (!e.hp) return; e.hp = 0; L.drop(e); g.sprites.puff(e.x, e.y + .7, e.z, .55, .54, .52, 16, 3 + k); near(m, 'crash', e, 1, 14, 160, .8); m.audio?.crash?.(e, .5 * k); g.shake = Math.max(g.shake, .22); if (!m.T.first) { m.T.first = 1; m.bg(`misha: It just goes over them! Tamaz, it just goes over everything!`, { phone: 1 }); } }; m.T.first = 0;
    me.onShell = (p, h) => { for (const e of [...B]) if (hyp(e.x - p[0], e.z - p[2]) < 5.5) pop(e, 2); for (const j of J) if (hyp(j.x - p[0], j.z - p[2]) < 6 && j.hp > 0) j.hp = 0; if (!shot++) m.bg(`
misha: You said they were blanks!
tamaz: They're supposed to be blanks!`, { phone: 1 }); }; const near5 = [...B, ...J]; let auto = 0; m.T.objective('Clear the road: drive over it, or shoot (left button)');
    await m.until(dt => { for (const e of B) if (e.hp) { const l = me.loc(e.x, e.y, e.z); if (Math.abs(l[0]) < me.m.hx + 1 && Math.abs(l[2]) < me.m.hz + .8) pop(e); } for (const j of J) { if (j.hp <= 0) { if (!j.done) { j.done = 1; } continue; } const l = me.loc(j.x, j.y, j.z); if (Math.abs(l[0]) < me.m.hx + 2.6 && Math.abs(l[2]) < me.m.hz + 2 && Math.abs(me.u) > 1) { j.hp -= dt * .9; j.dmg = Math.min(1, (j.dmg || 0) + dt * 2); g.shake = Math.max(g.shake, .15); } } if (m.T.bot && (auto += dt) > .5) { auto = 0; const e = near5.find(e => e.hp > 0); if (e) { if (B.includes(e)) pop(e); else e.hp = 0; } } const k = B.filter(e => e.hp).length + J.filter(j => j.hp > 0).length; m.T.meter('Still in the way', k / n0, 1); return !k; }); m.T.meter(null); m.T.objective(null); me.armed = 0; for (const f of F) if (!f.killed) { f.team = 'npc'; f.cmd = null; const q = m.spots(f.x, f.z, 1, 40, 60)[0]; m.A.go(f, q[0], q[1], { run: 1, cb: () => m.A.remove(f) }); } m.T.big('The road is open', 'Now get back before they count'); m.bg(`
tamaz: They ran! They all ran! I would've run too!
misha: How long until he counts them?
tamaz: Um. How fast does it go?`, { phone: 1 }); await m.wait(1); } },
  { at: 'garage2', run: async m => {
    const L = await gear(m), g = m.g, w = g.world, P = m.ringway([[-45, 2324], [-1213, 1922], [-1735, 1601], [-2106, 1210]]); m.g.police.off = 1; empty(m, 1); let me = m.P.veh?.k === 'tank' ? m.P.veh : null; if (!me) { const p = m.A.road(m.W('garage2').x, m.W('garage2').z); me = L.tank(p.x, p.z, p.yaw, {}); if (m.P.veh) m.P.veh = null; m.P.place(me.x + 4, me.z, 0); await m.getIn(me, 'Climb into the tank'); } me.armed = 0; for (const c of [...m.A.cars]) if (c.k === 'tank' && c !== me) m.A.dropCar(c); m.T.needH = me; m.failIf(() => me.hp < .1 && 'You broke a seventy-year-old tank'); let i = P.findIndex(p => p[0] < -1560); if (i < 6) i = P.length - 30; const yw = j => Math.atan2(P[j + 1][1] - P[j - 1][1], P[j + 1][0] - P[j - 1][0]); for (let k = 1; k < 5; k++) { const t = L.tank(P[i + k * 3][0], P[i + k * 3][1], yw(i + k * 3), {}); t.noenter = 1; } const e = P[i], s = m.cast('sergeant', P[i + 13][0] - Math.sin(yw(i)) * 4, P[i + 13][1] + Math.cos(yw(i)) * 4, 0); L.hat(s, 'fur', KH); m.A.go(s, e[0] - Math.sin(yw(i)) * 4.5, e[1] + Math.cos(yw(i)) * 4.5); await m.go([e[0], e[1]], 'Get back in line before the sergeant counts the tanks', { car: 1, r: 11, time: 105, late: 'He counted seven' }); await m.black(async () => { me.x = e[0]; me.z = e[1]; me.yaw = yw(i); me.vx = me.vz = 0; me.first = 1; m.P.veh = null; m.P.a.seat = null; m.audio.engineOff(); const q = me.pt(1.5, 0, 3.6), r = me.pt(3.6, 0, 3.9); m.P.place(q[0], q[2], 0); m.cast('sergeant', r[0], r[2], 0); }); await m.scene(`
sergeant: Six. Seven. Eight. Good.
sergeant: Why is there a car door on your tank?
misha: Traffic.
sergeant: [sigh] Every year. Tell your uncle to get well soon.`); await m.black(async () => { m.P.place(...m.at('garage2', 4, 1)); }); m.T.needH = null; } } ] };

const VOID = 760;
export const JUMP = { id: 'jump', name: 'The Long Way Down', ru: 'Долгий путь вниз', ch: 'Act IV · The Twelve', at: 'garage', pay: 0, call: `
vera: Lang's leaving, Misha. In twenty minutes, by helicopter, from the river side of Red Square.
misha: Good. Let him go.
vera: He's got the contract in his bag. The one Savin signed. If it leaves the country, forty-one thousand people belong to him.
misha: Okay. Don't let him go.`, stages: [
  { at: [560, -420], hour: 5.7, weather: 'clear', run: async m => { await gear(m); await m.getIn(m.taxi(), 'Get in your taxi'); m.bg(`
tamaz: My cousin's flying it! Ruslan! He says he can leave the back door open!
misha: Does he know why?
tamaz: He thinks you want to say goodbye!`, { phone: 1 }); await m.go([96, -290], 'Get to Red Square before the helicopter leaves', { car: 1, r: 34, time: 110, late: 'The helicopter has gone' }); } },
  { at: [70, -290], hour: 5.95, weather: 'clear', run: async m => { m.g.police.off = 1; const v = m.car('heli', 96, -345, { exact: 1, yaw: 1.2 }); v.noenter = 1; m.aboardIn(v, 'ruslan', 0); m.aboardIn(v, 'buyer', 3); const G = m.foes([[90, -334], [101, -335]], { gun: null, hp: 70, ids: ['security-male-01'] }); m.audio?.near?.('wind', v, .6, 20, 120); await m.out('Get out'); m.bg(`ruslan: I can wait one minute! Then he gets suspicious!`, { phone: 1 }); const c = m.countdown(75, 'The helicopter took off without you'); m.alarm(G); const q = v.pt(-.4, 0, -2.2); await m.use(q[0], q[2], 'Get past the guards and into the helicopter', 'Climb in', { r: 3 }); c(); for (const a of G) if (!a.killed) m.A.remove(a); } },
  { at: [96, -330], hour: 6.35, weather: 'clear', run: async m => {
    const L = await gear(m), g = m.g, w = g.world, X = 330, Z = -640, y0 = w.C.terr(X, Z); let v; m.g.police.off = 1; await m.black(async () => { for (const c of [...m.A.cars]) if (c.k === 'heli') m.A.dropCar(c); if (m.P.veh) m.P.veh = null; m.P.place(X, Z, 0); v = m.car('heli', X, Z, { exact: 1, yaw: 3.785 }); v.noenter = 1; v.nocol = 1; m.aboardIn(v, 'ruslan', 0); m.aboardIn(v, 'buyer', 3); m.aboardIn(v, 'misha', 2); m.P.a.hide = 1; m.P.god = 1; }); let hang = 1, t = 0; const pose = () => { v.x = X + Math.sin(t * .4) * 1.5; v.z = Z; v.y = y0 + VOID + Math.sin(t * .9) * .5; v.vx = v.vy = v.vz = 0; v.yaw = 3.785 + Math.sin(t * .3) * .03; v.rot = (v.rot || 0) + .5; v.rpm = 1; v.pv = v.rv = 0; v.axes(); if (hang) { m.P.x = v.x; m.P.y = v.y - 1.2; m.P.z = v.z; m.P.vy = 0; m.P.air = 0; } }; m.task(dt => { t += dt; if (!g.fleet.list.includes(v)) return false; pose(); }); pose(); const o = v.pt(6, 3.8, 8.6); await m.view([o[0], o[1], o[2]], [v.x, v.y + .6, v.z], 3.4, .8, { to: v.pt(3.8, 3, 6.6), stay: 1 }); await m.say(`
buyer: Mr Orlov. You're not on my ticket.
misha: I'll be quick. Give me the bag.
buyer: Or what? We're eight hundred metres up. Sit down. Have a yoghurt.
misha: [sigh] Ruslan, is there a parachute?
ruslan: There's one! It's behind the... Hey! Don't kick it!
buyer: There was one.
misha: Okay. That's fine. I'll catch it.`);
    /* out of the door, after the only parachute in Moscow */ m.drop('misha'); const d = v.pt(0, 0, -2.6); m.P.a.hide = 0; hang = 0; m.P.place(d[0], d[2], 0); m.P.y = d[1] - 1.5; m.P.cam.yaw = Math.atan2(-330 - d[2], 96 - d[0]); m.P.cam.pitch = -.95; m.P.cam.idle = 0; m.P.yaw = Math.PI / 2 - m.P.cam.yaw; const F = m.P.mode = new Fall(L, { vy: -4, no: 1, auto: 0 }); m.endScene(); near(m, 'wind', m.P, 1, 20, 200); const pk = L.add('chute', d[0] - 26, d[2] + 22, { y: d[1] - 60, s: .16, r: 2, far: 900, near: 1 }); F.goal = pk; let got = 0, py = d[1] - 60; const b = m.blip(pk, '#e8b86a'); m.T.objective('Dive after the parachute: forward to fall faster, and steer'); m.bg(`misha: This was a much better idea in the helicopter!`);
    pk.tick = dt => { if (got) return; const h = py - w.ground(pk.x, pk.z, py); py -= Math.min(33, 18 + t * 5) * dt; pk.y = py; pk.a += dt * 3; const dx = m.P.x - pk.x, dz = m.P.z - pk.z, D = hyp(dx, dz), dy = m.P.y - py; if (D < 16 && Math.abs(dy) < 26) { pk.x += dx / (D || 1) * dt * 5; pk.z += dz / (D || 1) * dt * 5; } g.sprites.smoke(pk.x, py + .6, pk.z, 1, .9, .7, 1.4, .3); m.T.meter(`Parachute ${Math.max(0, Math.hypot(D, dy)) | 0} m. Ground ${Math.max(0, m.P.y - w.ground(m.P.x, m.P.z, m.P.y)) | 0} m`, cl(h / 600, 0, 1), h < 230); if (m.T.bot && !m.T.hands) { m.P.x = pk.x; m.P.z = pk.z; m.P.y = py + 1; } if (Math.hypot(D, dy) < 4.6 || D < 4.6 && dy < 0 && dy > -9) got = 1; };
    m.failIf(() => !got && py < w.ground(pk.x, pk.z, py) + 40 && 'That was the only parachute'); await m.until(() => got || !m.P.mode); if (!got) { await m.wait(3); return m.fail('That was the only parachute'); } F.goal = null; L.drop(pk); m.unblip(b); m.T.meter(null); m.P.god = 0; near(m, 'flap', m.P, 1); g.shake = .25; F.no = 0; F.o.auto = 95; m.T.big('Got it'); m.T.objective('Press Space to open the parachute'); F.jl = 1; await m.until(() => F.st === 'chute' || !m.P.mode); m.bg(`
ruslan: Misha? He's asking me to turn round! I told him I don't know how!
misha: Tell him the view's better from here.`, { phone: 1 }); const k = m.mark(92, -300, { r: 22 }); m.T.objective('Land on Red Square. Left and right to steer, back to slow down'); await m.until(() => { m.T.meter(`Height ${Math.max(0, m.P.y - w.ground(m.P.x, m.P.z, m.P.y)) | 0} m`, cl(F.h / 300, 0, 1)); return !m.P.mode; }); m.unmark(k); m.T.meter(null); m.T.objective(null); m.flags.sky = 1; await m.wait(1.2); } },
  { at: [92, -300], hour: 6.6, weather: 'clear', run: async m => { const d = hyp(m.P.x - 92, m.P.z + 300); const c = d < 60 ? m.spots(m.P.x, m.P.z, 1, 5, 9)[0] : [92, -300]; m.cast('morozova', c[0], c[1], Math.atan2(m.P.x - c[0], m.P.z - c[1])); if (d >= 60) m.bg(`misha: Okay. Alive. Wrong place, but alive.`); await m.go(c, d < 60 ? 'Somebody has been watching you' : 'Go to Red Square. The Captain is waiting', { r: 4, foot: 1 }); await m.scene(`
morozova: Do you know what the fine is for that?
misha: How much?
morozova: I don't know. Nobody's ever done it before.
misha: This is the contract. Savin signed it, and Lang signed it. It's forty-one thousand people, on two pages.
morozova: And how did you get it?
misha: I caught a parachute.
morozova: [sigh] I didn't see you. I was looking at the pigeons.
morozova: Mr Orlov. That was the stupidest thing I've ever seen anybody do before breakfast. Do you want a coffee?`); m.leave('morozova'); m.toast('Parachute', 'It is yours now: jump from something high, and press Space again'); } } ] };

// ---------------------------------------------------------------- Act V
export const ECHELON = { id: 'echelon', name: 'Echelon', ru: 'Эшелон', ch: 'Act V · The Garden Ring', at: 'studio', pay: 0, call: `
valya: Is that Misha? You don't know me. I'm Valentina. I drive a snowplough.
valya: We heard you on the radio last night, all of us, in the depot. Savin's going to the airport at midnight, and it's just started to snow.
valya: There's an empty truck here. If you want it.`, stages: [
  { at: [-2140, -520], hour: 23.6, weather: 'snow', run: async m => {
    const L = await gear(m), g = m.g, w = g.world, P = m.ringway([[-2264, 246], [-2050, -900], [-1500, -1620], [-600, -1980], [300, -2150]]); m.g.police.off = 1; empty(m, 1); m.weather('snow'); let i0 = P.findIndex(p => p[1] < -420); if (i0 < 2) i0 = 2; const yw = i => { i = cl(i | 0, 1, P.length - 2); return Math.atan2(P[i + 1][1] - P[i - 1][1], P[i + 1][0] - P[i - 1][0]); }, off = (i, o) => { i = cl(i | 0, 0, P.length - 1); const y = yw(i); return [P[i][0] - Math.sin(y) * o, P[i][1] + Math.cos(y) * o, y]; }, LANE = [-7.2, 0, 7.2], V = LANE.map((o, k) => { const q = off(i0 + (k === 1 ? 0 : k ? 2 : 4), o), v = m.car('plow', q[0], q[1], { exact: 1, yaw: q[2], paint: [1, 1, 1], dirt: .25, hp: 1 }); v.o = o; if (k !== 1) v.noenter = 1; return v; }), me = V[1]; await m.black(async () => { if (m.P.veh) { m.P.veh = null; m.P.a.seat = null; m.audio.engineOff(); } const q = me.pt(5.5, 0, 4.5), r = me.pt(6.5, 0, 3); m.P.place(q[0], q[2], 0); L.hat(m.cast('valya', r[0], r[2], 0), 'fur', [.55, .6, .7]); }); await m.scene(`
misha: Which one of you is Valentina?
valya: That's me. Twenty-six winters. That's Oleg, that's Rashid. They've got numbers too.
misha: What do you want me to do?
valya: Drive down the middle. We call it an echelon. One truck a bit behind the next one, all the way across, and nobody gets past. Nobody ever does.
misha: And if they try?
valya: Then you clear the road. That's what it's for.`); m.failIf(() => !fine(me) && 'The plough broke down'); await m.getIn(me, 'Climb into the snowplough'); m.A.seat(m.cast('valya'), me, 1); m.T.needH = me; m.armour(me, .1); L.song('flowers', { gain: .75, tone: 9000 }); let idx = i0, sent = 0, out = 0, past = 0, tN = 7, t = 0; const N = 6, C = []; m.toast('Snowplough', 'Swing it into anybody who tries to pass');
    const prog = (x, z, i) => { let b = i, bd = 1e9; for (let j = Math.max(0, i - 6); j < Math.min(P.length, i + 14); j++) { const d = hyp(P[j][0] - x, P[j][1] - z); if (d < bd) { bd = d; b = j; } } return b; }, lat = (x, z, i) => { const y = yw(i); return -(x - P[i][0]) * Math.sin(y) + (z - P[i][1]) * Math.cos(y); };
    for (const v of V) { const f = dt => { if (!g.fleet.list.includes(v)) return false; const u = Math.abs(v.u || 0); if (u < 3) return; for (let k = 0; k < 2; k++) if (R() < dt * 34) { const p = v.pt(v.m.hx - .3, .3, 1.7 + R() * .4), q = v.R; g.sprites.emit({ x: p[0], y: p[1], z: p[2], vx: q[0] * (3 + u * .35) + v.vx * .6, vy: 2 + R() * 2.6, vz: q[2] * (3 + u * .35) + v.vz * .6, life: 1.1 + R() * .6, s0: .3, s1: 1.7, a: .5, r: .9, gg: .94, b: 1, drag: 1, g: 7 }); } v.bc = (v.bc || R() * 9) + dt * 7; const p = v.pt(1.6, v.m.h + .2, 0); g.lights.add(p[0], p[1], p[2], 16, 14 * Math.max(0, Math.sin(v.bc)), 7 * Math.max(0, Math.sin(v.bc)), .4); }; m.task(f); }
    m.bg(`
valya: Forty kilometres an hour. Smooth. Like you're ironing.
misha: Is this the radio?
valya: It's Tchaikovsky. I always put it on for the first snow.`); m.T.objective('Lead the ploughs along the Ring. Let nobody past'); let auto = 0; if (m.T.bot) m.task(dt => { if (out >= N) return false; const q = off(idx + 1, 0); me.x = q[0]; me.z = q[1]; me.yaw = q[2]; me.vx = Math.cos(q[2]) * 11; me.vz = Math.sin(q[2]) * 11; auto += dt; if (auto > 4) { auto = 0; const c = C.find(c => !c.out); if (c) c.hp = .1; } });
    const said = {}; const once = (k, s) => { if (!said[k]) { said[k] = 1; m.bg(s); } };
    await m.until(dt => {
      t += dt; idx = prog(me.x, me.z, idx); const u = hyp(me.vx, me.vz); for (const v of V) if (v !== me) { v.pi = prog(v.x, v.z, v.pi ?? idx); const d = idx + (v.o < 0 ? 3 : -3) - v.pi, tg = [-2, 0, 3, 7, 12].map(j => off(v.pi + j, v.o).slice(0, 2)); v.ai = { k: 'path', ghost: 1, p: tg, lim: cl(u + d * 1.3, 2, 19), calm: 0, cb: () => { } }; v.hp = 1; }
      if (sent < N && (tN -= dt) < 0 && u > 5) { tN = sent % 2 ? 11 : 2.2; const o = [-3.6, 3.6, -10.4, 10.4, 3.6, -3.6][sent], q = off(idx - 14, o), c = m.car(sent % 3 ? 'suv' : 'gwagon', q[0], q[1], { exact: 1, yaw: q[2], paint: [.02, .02, .025], hp: 1 }); m.crew(c, ['male-adult-08'], { team: 'npc' }); c.o = o; c.pi = Math.max(0, idx - 14); c.vx = Math.cos(q[2]) * 18; c.vz = Math.sin(q[2]) * 18; m.blip(c, '#ff4d2e'); m.audio.horn?.(c, 1); C.push(c); sent++; if (sent === 1) once('a', `valya: Lights behind us. Two of them. Here we go.`); if (sent === 3) once('b', `valya: They're trying the outside! Lean on them!`); if (sent === 5) once('c', `valya: Last two! Squeeze them!`); }
      for (const c of C) { if (c.out) continue; c.pi = prog(c.x, c.z, c.pi); const l = lat(c.x, c.z, c.pi); c.age = (c.age || 0) + dt; c.slow = (c.u || 0) < 2.5 && c.age > 3 ? (c.slow || 0) + dt : 0; const ah = c.pi - idx; if (Math.floor(c.age / 3.2) !== c.hop) { c.hop = Math.floor(c.age / 3.2); if (ah < 1) c.o = [-3.6, 3.6, -10.2, 10.2][R() * 4 | 0]; } if (c.imp0 !== undefined && c.hp < c.imp0 - .015 && hyp(c.x - me.x, c.z - me.z) < 9) { c.hp -= .2; const sd = Math.sign(l - lat(me.x, me.z, idx)) || 1, y = yw(c.pi); c.vx -= Math.sin(y) * sd * 5; c.vz += Math.cos(y) * sd * 5; g.sprites.puff(c.x, c.y + .8, c.z, .95, .95, 1, 18, 4); } c.imp0 = c.hp; if (c.hp < .4 || Math.abs(l) > 13.5 || c.slow > 1.6 || ah < -26) { c.out = 1; c.ai = null; out++; m.unblip(m.T.blips.find(b => b.o === c)); g.sprites.puff(c.x, c.y + .8, c.z, .95, .95, 1, 40, 6); near(m, 'icestep', c, 1.6, 16, 160, .5); m.T.big(['Into the snowbank', 'Cleared', 'Road works', 'Mind the kerb', 'Ironed', 'All clear'][out - 1]); if (out === 1) once('d', `misha: Sorry! No, I'm not. I'm not sorry.`); continue; } if (ah > 9) { c.out = 1; past++; m.unblip(m.T.blips.find(b => b.o === c)); out++; m.T.big('', 'One got past'); if (past > 2) m.T.lost('Too many of them got past you'); continue; } const tg = [-1, 0, 3, 7, 12].map(j => off(c.pi + j, c.o).slice(0, 2)); c.ai = { k: 'path', ghost: 1, p: tg, lim: cl(u + (ah < -7 ? 9 : 4.5), 8, 25), cb: () => { } }; }
      m.T.meter(`Cars stopped ${out - past} of ${N}`, out / N, past > 1); if (idx > P.length - 8 && out < N) m.T.lost('You ran out of road'); return out >= N && sent >= N; }); m.T.meter(null); m.T.objective(null); m.T.needH = null; m.T.where = [me.x, me.z, me.yaw]; await m.wait(1.5); } },
  { at: [-1500, -1560], hour: 0.2, weather: 'snow', run: async m => {
    const L = await gear(m), g = m.g, w = g.world; m.weather('snow'); m.g.police.off = 1; empty(m, 1); let W = m.T.where; m.T.where = null; if (!W) { const r = m.A.road(-1500, -1600); W = [r.x, r.z, r.yaw]; } const [x, z, y] = W, F = [Math.cos(y), Math.sin(y)], S = [-F[1], F[0]], at = (a, b) => [x + F[0] * a + S[0] * b, z + F[1] * a + S[1] * b]; await m.black(async () => { for (const c of [...m.A.cars]) if (c !== m.T.taxi) m.A.dropCar(c); if (m.P.veh) { m.P.veh = null; m.P.a.seat = null; m.audio.engineOff(); } for (let i = -1; i < 2; i++) { const p = at(9 - Math.abs(i) * 1.5, i * 5.2), v = m.car('plow', p[0], p[1], { exact: 1, yaw: y + Math.PI, paint: [1, 1, 1], dirt: .3 }); v.noenter = 1; v.head = 1; m.task(dt => { v.bc = (v.bc || i * 2) + dt * 6; const q = v.pt(1.6, v.m.h + .2, 0); g.lights.add(q[0], q[1], q[2], 18, 13 * Math.max(0, Math.sin(v.bc)), 6.5 * Math.max(0, Math.sin(v.bc)), .4); }); } const p = at(-11, .5), s = m.car('gwagon', p[0], p[1], { exact: 1, yaw: y, paint: [.02, .02, .025] }); s.noenter = 1; s.head = 1; const a = at(0, -.7), b = at(.3, 1.2), c = at(-3.4, .2); m.P.place(a[0], a[1], Math.atan2(-F[0], -F[1])); L.hat(m.cast('valya', b[0], b[1], Math.atan2(-F[0], -F[1])), 'fur', [.55, .6, .7]); m.cast('gleb', c[0], c[1], Math.atan2(F[0], F[1])); }); await m.scene(`
gleb: Move the trucks, Mikhail.
misha: They're not my trucks.
gleb: I've got a plane in an hour.
valya: Road works.
gleb: Do you know who I am?
valya: Yeah. Do you know who I am?
gleb: No.
valya: Twenty-two thousand and sixteen. My husband was twenty-two thousand and fifteen.
gleb: [sigh] I don't deal with the individual files.
valya: I know. We kept wondering about that.
misha: Go home, Mr Savin. It's going to snow all night.`); const s = m.cast('gleb'); m.leave('gleb', ...at(-30, 1)); await m.say(`
valya: He looked so small. Didn't he? In that big coat.
misha: What will you do now?
valya: What do you think? There's forty kilometres of Ring, and it's still coming down. [chuckle]`); void s; m.leave('valya'); } } ] };

// ---------------------------------------------------------------- after the epilogue
const RED = [.62, .045, .04, .96];
export const FROST = { id: 'frost', name: 'Forty Grandfathers', ru: 'Сорок дедов', ch: 'New Year\'s Eve', at: 'garage', when: f => f.end && f.end !== 'seat', pay: 0, call: `
tamaz: Misha! It's the thirty-first! Where are you?
misha: On my sofa.
tamaz: Get up! I've got forty red coats and thirty-nine drivers!`, stages: [
  { at: 'garage', hour: 20.6, weather: 'snow', run: async m => {
    const L = await gear(m); m.weather('snow'); const c = m.at('garage', 7, 0), S = m.spots(c[0], c[1], 9, 2.5, 11), dress = a => { a.up = [...RED]; L.hat(a); }; for (const [i, n] of ['tamaz', 'driver', 'driver2'].entries()) dress(m.cast(n, ...S[i], Math.atan2(c[0] - S[i][0], c[1] - S[i][1]))); for (let i = 3; i < 9; i++) { const a = m.A.add(['male-adult-02', 'male-adult-13', 'male-adult-03', 'male-adult-17', 'male-adult-04', 'male-adult-07'][i - 3], S[i][0], S[i][1], Math.atan2(c[0] - S[i][0], c[1] - S[i][1]), { near: 1 }); L.coat(a, RED); L.hat(a); m.A.play(a, ['m_idle_neutral', 'm_claphands', 'm_drink_drinking', 'm_laugh_loud'][i % 4]); } await m.go([c[0], c[1]], 'Go to Tamaz\'s garage', { r: 5, foot: 1 }); await m.scene(`
tamaz: Look at this! Look at them! Have you ever seen anything so beautiful?
driver: Mine's got a hole in it.
driver2: Mine's got somebody's lunch in it.
misha: What are we doing, Tamaz?
tamaz: You know the folders from Savin's truck. The last ones. Nobody came for them.
tamaz: Children live at those addresses. So tonight, Grandfather Frost brings the folder. And a present. And he says, that's yours, it's over, happy New Year.
misha: [chuckle] Give me the coat.`); await m.black(async () => { m.P.a.up = [...RED]; L.hat(m.P.a); }); m.T.big('Grandfather Frost', 'Number forty'); } },
  { at: 'garage', hour: 21, weather: 'snow', run: async m => {
    const L = await gear(m); m.weather('snow'); m.P.a.up = [...RED]; if (!m.P.a.santa) L.hat(m.P.a); await m.getIn(m.taxi(), 'Get in your taxi'); const v = m.P.veh, C = []; for (let i = 0; i < 3; i++) { const p = m.A.behind(50 + i * 14) || m.A.road(m.P.x, m.P.z), c = m.car('sedan', p.x, p.z, { exact: 1, yaw: p.yaw, role: 'taxi', paint: [1, .72, .05] }); const [a] = m.crew(c, ['male-adult-' + ['06', '13', '16'][i]], { up: RED }); L.hat(a); m.shadow(c, 14 + i * 11, {}); C.push(c); } void v; m.bg(`
driver: Car 411, coming up behind you! Is this going to go on my rating?
tamaz: Drive nicely! There's children watching!`, { phone: 1 }); await m.go('four', 'Take the first folder to Olga\'s flat', { car: 1, r: 14 }); await m.out('Get out'); const w = m.W('four'); await m.use(w.x + w.nx * 1.1, w.z + w.nz * 1.1, 'Ring the bell', 'Ring', { r: 2 }); m.audio.knock?.(); await m.wait(.8); m.cast('olga', ...m.at('four', .9, .5)); await m.scene(`
olga: Yes? Oh.
misha: Ho ho ho. No, wait, that's the other one.
olga: Misha, is that you?
misha: I've come a long way through the snow with a folder for the lady of the house.
olga: It's got his number on it. Four.
misha: It's the only copy. It burns really well.
olga: [sniff] He's asleep. He made a list, you know. He asked for a hat like Kostya's.
misha: Then it's lucky I've got one with me.`); m.leave('olga', w.x, w.z); } },
  { at: 'four', hour: 22.3, weather: 'snow', car: 1, run: async m => {
    const L = await gear(m); m.weather('snow'); m.P.a.up = [...RED]; if (!m.P.a.santa) L.hat(m.P.a); const p = m.A.road(1500, -1700, { kerb: 1 }), S = m.spots(p.x, p.z, 10, 4, 14), BLUE = [.05, .12, .5, .96]; const F = m.foes(S.slice(0, 6), { gun: null, hp: 75, ids: ['male-adult-05', 'male-adult-12', 'male-adult-17', 'male-adult-07', 'male-adult-13'] }); F.forEach(a => { a.alert = 0; a.quiet = 1; L.coat(a, BLUE); L.hat(a, 'hat', [-1, 1, 1]); m.A.play(a, 'm_wave'); }); const q = m.cast('promoter', ...S[0]); m.A.remove(F[0]); F[0] = q; q.up = [...BLUE]; q.team = 'foe'; q.hp = 80; q.quiet = 1; L.hat(q, 'hat', [-1, 1, 1]); m.bg(`
tamaz: Misha, there's a problem at Kurskaya! There's other Grandfathers!
misha: What do you mean, other Grandfathers?
tamaz: Blue ones!`, { phone: 1 }); await m.go([p.x, p.z], 'Find the other Grandfathers near the Kursk Station', { car: 1, r: 18 }); await m.out('Get out'); const A = ['tamaz', 'driver', 'driver2'].map((n, i) => { const a = m.cast(n, ...S[7 + i]); a.up = [...RED]; L.hat(a); return a; }); await m.scene(`
promoter: Money before midnight! Sign here, get ten thousand! Grandfather Frost loves you! Thirty percent a week!
misha: You're giving out loans. Dressed as him.
promoter: It's called marketing. Who are you supposed to be?
misha: Him.
tamaz: Is it all right to hit Grandfather Frost?
misha: It's all right to hit that one.`); for (const a of A) { a.team = 'ally'; a.hp = 260; } for (const f of F) f.quiet = 0; const s = L.song('bala', { gain: .8, at: 40 }); await m.brawl(F, 'Fight the blue Grandfathers'); (await s).stop(2); for (const a of A) { a.team = 'npc'; m.A.stand(a); } await m.say(`
tamaz: I lost my beard! I had a beard!
driver: It's twenty past eleven! Come on, the chimes!`); } },
  { at: [1420, -1690], hour: 23.45, weather: 'snow', car: 1, run: async m => { const L = await gear(m); m.weather('snow'); m.P.a.up = [...RED]; if (!m.P.a.santa) L.hat(m.P.a); m.bg(`
mama: Misha? We're on Red Square. Zinaida's brought cards. Where are you?
misha: Five minutes, Mama. We had to stop and hit somebody.
mama: Did you win?
misha: Yeah.
mama: Then hurry up. It's getting cold.`, { phone: 1 }); await m.go([96, -262], 'Get to Red Square before midnight', { car: 1, r: 30, time: 230, late: 'You heard the chimes from the car' }); } },
  { at: [96, -262], hour: 23.93, weather: 'snow', run: async m => {
    const L = await gear(m), g = m.g, w = g.world, X = 100, Z = -300; m.weather('snow'); m.g.police.off = 1; m.P.a.up = [...RED]; if (!m.P.a.santa) L.hat(m.P.a); await m.black(async () => { if (m.P.veh) { m.P.veh = null; m.P.a.seat = null; m.audio.engineOff(); } m.P.place(X, Z, 0); const n = ['mama', 'tamaz', 'zina', 'dasha', 'driver', 'driver2']; n.forEach((k, i) => { const a = i * 1.047 + .5, d = 2.5 + (i % 2) * .6, c = m.cast(k, X + Math.cos(a) * d, Z + Math.sin(a) * d, Math.atan2(-Math.cos(a), -Math.sin(a))); if (/tamaz|driver/.test(k)) { L.coat(c, RED); L.hat(c); } else { L.coat(c, k === 'mama' ? [.2, .05, .1] : k === 'zina' ? [.14, .13, .2] : [.36, .3, .22]); L.hat(c, 'fur', [.55, .5, .5]); } }); for (let i = 0; i < 26; i++) { const a = i * .242, d = 7.5 + (i * 37 % 10) * .7, f = i % 5 === 4, c = m.A.add(f ? 'female-adult-' + ['02', '04', '07', '09', '14'][i / 5 | 0] : 'male-adult-' + ['02', '04', '03', '07', '05', '12', '13', '17'][i % 8], X + Math.cos(a) * d, Z + Math.sin(a) * d, Math.atan2(-Math.cos(a), -Math.sin(a)), { near: 1 }); L.coat(c, f ? [[.3, .06, .09], [.05, .12, .2], [.34, .27, .18], [.09, .2, .14], [.12, .11, .14]][i / 5 | 0] : RED); if (!f) L.hat(c); (m.T.grand ??= []).push(c); m.A.play(c, f ? ['f_dancing_neutral', 'f_idle_neutral'][i % 2] : ['m_claphands', 'm_idle_neutral', 'm_cheer', 'm_drink_drinking'][i % 4]); } L.add('samovar', X + 1.2, Z - 1.2, { r: .5, s: 1 }); if (m.flags.dog) { const d = new Stray(L, X - 1.4, Z + 1.6, { tint: PAL }); d.e.a = 1; } });
    await m.scene(`
mama: You're late. You've got blood on your beard.
misha: It's not my beard. It's not my blood either.
tamaz: Quiet, quiet! Everybody! One minute!
zina: My husband used to say, whatever you're doing at midnight, that's what you'll do all year.
misha: I'm standing in the snow, dressed as somebody else, with everyone I know.
mama: Then it'll be a good year.
tamaz: To Lyosha.
misha: To Lyosha. And to Kostya.`); m.hour(23.99); chimes(g); const sk = []; for (let i = 0; i < 34; i++) { let t = 1 + i * .55 + R() * .4, f = null; const x = X + (R() - .5) * 130, z = Z - 60 + (R() - .5) * 90; m.task(dt => { if (!f) { if ((t -= dt) > 0) return; f = rocket(g, x, z, w.C.terr(x, z)); } return f(dt) ? undefined : false; }); } void sk; for (const a of m.T.grand || []) m.A.play(a, a.f ? 'f_dancing_aggressive' : ['m_cheer', 'm_claphands', 'm_dancing_silly', 'm_wave'][R() * 4 | 0]); m.T.grand = null; near(m, 'cheer', m.P, 1.4, 30, 300); const y = w.ground(X, Z); await m.view([X - 11, y + 1.6, Z + 9], [X, y + 2.2, Z], 6, .8, { to: [X - 15, y + 7, Z + 15], at: [X + 6, y + 16, Z - 40], stay: 1 }); L.song('flowers', { gain: .8, at: 38 }); await m.view([X + 13, y + 1.4, Z + 13], [X, y + 1.8, Z], 6.5, .7, { to: [X + 7, y + 1.3, Z + 8], stay: 1 }); await m.say(`
mama: What did you wish for?
misha: Nothing.
mama: Nothing?
misha: I looked. I couldn't think of anything.`); await m.view([X - 20, y + 9, Z + 26], [X, y + 4, Z - 6], 8, .85, { to: [X - 34, y + 30, Z + 52], at: [X + 10, y + 26, Z - 60], stay: 1 }); m.T.big('Happy New Year', 'С Новым годом'); await m.wait(2.5); m.endScene(); } } ] };

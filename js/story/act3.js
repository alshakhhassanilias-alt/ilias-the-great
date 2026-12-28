// Act III. The Dispatcher
const COAT = { up: [.12, .12, .14, .9], lo: [.14, .14, .16, .9] };
export const ACT3 = [
{ id: 'voice', name: 'The Voice', ru: 'Голос', ch: 'Act III · The Dispatcher', at: 'home', pay: 0, call: `
misha: The number three tram, and church bells on the hour. I've driven this city for eight years. I can find her.`, stages: [
  { at: 'home', hour: 20.6, weather: 'fog', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); const w = m.W('dispatch'); await m.go([-1500, -1050], 'Drive to the north-west part of the Ring and listen', { car: 1, r: 45, fast: 1 }); m.bg(`
misha: Dispatcher, keep the line open. Just keep talking.
vera: You're not on a job tonight, Nine.
misha: I'm picking someone up.
vera: Oh. Okay. Um, it's foggy. Drive carefully.`, { phone: 1 }); m.T.objective('Follow the signal: the bar grows when you get closer'); await m.until(() => { const d = Math.hypot(m.P.x - w.x, m.P.z - w.z); m.T.meter('Signal', 1 - d / 700); return d < 42; }); m.T.meter(null); await m.say(`
vera: I can hear a car outside. It's got a tick in the engine.
misha: That's me.
vera: Misha, there are four guards. One of them always goes out for a smoke.`, { phone: 1 }); } },
  { at: 'dispatch', run: async m => { await m.out('Get out quietly'); const w = m.W('dispatch'), c = m.at('dispatch', 7, 0), S = m.spots(c[0], c[1], 3, 3, 14), L = S.map(([x, z]) => { const a = m.A.add('security-male-01', x, z, m.R() * 6, { team: 'foe', near: 1, hp: 70, gun: 'pistol' }); a.alert = 0; a.quiet = 1; a.gun.hide = 1; m.blip(a, '#ff4d2e'); a.path = [[x, z], ...m.spots(c[0], c[1], 2, 3, 16)]; return a; }); let loud = 0; const stop = m.sneak(L, { d: 11, cb: () => { loud = 1; m.alarm(L); m.bg(`guard: Hey! You! Stop right there!`); } }); const Q = await m.enter('dispatch', 'Sneak past the guards, or fight your way in', Q => { m.sitIn(Q, 'vera', 'staff'); }); stop(); for (const a of L) if (!a.killed) { m.A.remove(a); } await m.scene(`
vera: You're taller than I thought.
misha: Hi, Vera.
vera: Kostya was sure I was a computer. [laugh] Sorry. I don't know why I'm laughing.
misha: How long have you been in here?
vera: Six years. I borrowed money for university.
misha: Come on. We're leaving.
vera: If I go, the phones go dead, and he'll know in a minute. If I stay, I can help you until the twenty-fourth.
misha: And if they catch you?
vera: Then they catch me. You decide, Misha. I've sent so many people to so many places. I can't pick this one.`); const q = await m.ask('Vera has given you the decision', ['"You\'re leaving with me. Now."', '"Stay. Be my eyes. I\'ll come back."']); m.flags.veraOut = q === 0; m.flags.vera = 1; await m.say(q ? `
misha: Stay. I'll come back for you. I promise.
vera: Okay. I'll be here.
vera: Go, quick. The smoker's coming back.` : `
misha: Get your coat.
vera: I don't have a coat. I came here in the summer.
misha: Take mine.
vera: They'll be here in a minute.
misha: Then run.`); m.free(); } },
  { at: 'dispatch', run: async m => { if (m.flags.veraOut) { const a = m.cast('vera'); m.A.follow(a); m.keep(a, 'Vera was killed'); const c = m.at('dispatch', 14, 0), L = m.foes(m.spots(c[0], c[1], 4, 5, 18), { gun: 'pistol', hp: 75, ids: ['security-male-01'] }); m.alarm(L); await m.kill(L, 'Protect Vera'); const v = m.taxi(); await m.getIn(v, 'Get Vera to the car'); m.T.objective('Wait until everybody is in'); await m.until(() => a.seat || (m.A.follow(a), 0)); m.T.objective(null); const H = m.hunters(2, { gun: 'pistol', d: 80, lim: 32 }); m.bg(`
vera: Right at the lights! Then second left!
misha: How do you know?
vera: I've been looking at this map for six years! I just never saw it!`); await m.shake(H, 'Lose them. Vera knows the way', { t: 8, d: 150, min: 30 }); await m.drive('mama', 'Hide Vera at Mama\'s', `
vera: Can I open the window?
misha: Sure. It's freezing, though.
vera: I don't care.`, { r: 14 }); m.ditch('vera'); await m.say(`
vera: What do I say to your mother?
misha: Say you're hungry. She'll do the rest.`); m.leave('vera', m.W('mama').x, m.W('mama').z); } else { const c = m.at('dispatch', 10, 0), L = m.foes(m.spots(c[0], c[1], 2, 4, 12), { gun: 'pistol', hp: 70, ids: ['security-male-01'] }); for (const a of L) { a.alert = 0; a.quiet = 1; a.gun.hide = 1; a.path = m.spots(c[0], c[1], 2, 4, 14); } const stop = m.sneak(L, { d: 11, cb: () => m.alarm(L) }); const r = m.A.road(-1880, -1010); await m.go([r.x, r.z], 'Leave without being seen', { r: 8 }); stop(); for (const a of L) if (!a.killed) m.A.remove(a); m.audio.ring(); await m.wait(1); await m.say(`
vera: Good evening, Nine. Nothing for you tonight.
misha: Thank you, Dispatcher.
vera: Check your coat pocket. I put something in there.
misha: It's a list. All twelve of us. Our real names.`, { phone: 1 }); } } } ] },

{ id: 'laststop', name: 'Belsky\'s Last Stop', ru: 'Конечная Бельского', ch: 'Act III · The Dispatcher', at: 'hostel', pay: 5000, call: `
belsky: Hello? Is this the driver? It's Anton, the accountant. I'm in a hostel. There's eight of us in one room. Please come and get me.`, stages: [
  { at: 'hostel', hour: 12, weather: 'clear', run: async m => { await m.enter('hostel', 'Find Belsky at the hostel', Q => { m.into(Q, 'belsky', -.8, 3.6, 0); }); await m.scene(`
belsky: You've still got the phone? You kept it? Are you crazy?
misha: You built the list.
belsky: I built a spreadsheet! I didn't know what it was for!
misha: How do I open it?
belsky: You need the code. And when it's open, there's a button in there. I put it in on my last day, and I never told anyone. You press it, and it wipes every debt. All of them.
misha: One button?
belsky: One button. And then they come and kill whoever pressed it.
misha: What's the code?
belsky: I don't know! Your brother changed it! He just sent me a photo of a dashboard, with a smiley face!
misha: A dashboard?
belsky: Oh no. Oh no, no. There's a black jeep outside.`); m.free(); } },
  { at: 'hostel', run: async m => { const b = m.cast('belsky'); m.A.follow(b); m.keep(b, 'Belsky was killed'); const v = m.taxi(); await m.getIn(v, 'Get Belsky to the car'); m.T.objective('Wait until everybody is in'); await m.until(() => b.seat || (m.A.follow(b), 0)); m.T.objective(null); const H = m.hunters(3, { gun: 'pistol', d: 65, lim: 33, acc: 1.5 }); m.bg(`
belsky: There's three of them! Last time there was one!
misha: Get down! Behind the seat!
belsky: I hate this! I hate this so much!`); await m.shake(H, 'Lose three cars', { t: 8, d: 160, min: 45 }); await m.drive('locker', 'Take Belsky to the station', `
belsky: [sigh] My sister's got goats. Up north. I always laughed at her.
misha: Goats sound good right now.
misha: Anton, that dashboard. Was it an old car? A Volga?
belsky: Yes, an old one. It had that row of numbers in the middle. What do you call it?
misha: The odometer. The mileage. It goes up a bit every day.
misha: Oh, you're kidding me. That's the code!`, { r: 15 }); m.ditch('belsky'); await m.say(`
belsky: Hey. Thank you. For both times.
misha: Go milk a goat, Anton.
belsky: [laugh] Yeah. Okay.`); m.leave('belsky', m.W('locker').x, m.W('locker').z); } } ] },

{ id: 'odometer', name: 'Odometer', ru: 'Одометр', ch: 'Act III · The Dispatcher', at: 'garage', pay: 0, call: `
tamaz: Lyosha's car? The police have got it, in the yard behind Lubyanka. They're crushing it on Friday. Misha? What are you thinking? I don't like it when you go quiet.`, stages: [
  { at: 'garage', hour: 1.6, weather: 'rain', run: async m => { await m.enter('garage', 'Get your tools from Tamaz', Q => { m.into(Q, 'tamaz', .6, 3.6, 0); }); await m.scene(`
tamaz: Here. Screwdriver, flashlight, sandwich. The odometer comes out from the back. Two screws.
misha: Why the sandwich?
tamaz: You haven't eaten all day.
tamaz: Misha. It's the car he died in. Let me go instead.
misha: You won't fit under the fence.
tamaz: [chuckle] That's mean. It's true, but it's mean.`); m.free(); await m.getIn(m.taxi(), 'Get in the taxi'); await m.go('police', 'Drive to the police yard. Park round the corner', { car: 1, r: 60 }); } },
  { at: 'police', run: async m => { const w = m.W('police'), c = m.yard('police', 46), v = m.car('volga', c[0], c[1], { exact: 1, yaw: m.R() * 3, paint: [.2, .24, .22], dirt: 1 }); v.hp = .2; v.noenter = 1; v.fixed = 1; const S = m.spots(c[0], c[1], 4, 7, 20), L = S.map(([x, z], i) => { const a = m.A.add('security-male-01', x, z, m.R() * 6, { team: 'npc', near: 1, hp: 90 }); a.path = [[x, z], ...m.spots(c[0], c[1], 2, 6, 22)]; m.blip(a, '#5b8cff'); return a; }); let seen = 0; const stop = m.sneak(L, { d: 13, cb: () => { seen = 1; m.heat(2, {}); m.T.objective(null); m.bg(`guard: Who's there? Hey! There's somebody in the yard!`); } }); await m.use(c[0] + 1.9, c[1] + 1.2, 'Sneak to Lyosha\'s Volga and take out the odometer', 'Unscrew the odometer', { r: 2.8 }); stop(); await m.say(`
misha: Hi, Lyosha.
misha: You always had the seat too far back.
misha: Okay. First screw. Second one. Come on, you rusty piece of... got it.
misha: Zero nine, one zero, six four. It was on the dashboard. The whole time, it was on the dashboard. [laugh] You idiot.`); if (!m.g.police.stars) m.heat(2, {}); await m.escape('They\'ve noticed. Get away with the odometer'); } } ] },

{ id: 'captain', name: 'Captain Morozova', ru: 'Капитан Морозова', ch: 'Act III · The Dispatcher', at: 'police', pay: 0, call: `
morozova: Mr Orlov? Captain Morozova, economic crimes. You left a sandwich in our yard. Come and see me. Today.`, stages: [
  { at: 'police', hour: 9.2, weather: 'cloudy', run: async m => { await m.enter('police', 'Go to the police station', Q => { m.into(Q, 'morozova', 0, 3.6, 0); }); await m.scene(`
morozova: Sit down. Cheese and tomato, right?
misha: Am I under arrest?
morozova: For a sandwich? No.
morozova: I've been after Savin for five years. I had four witnesses. Two left the country. Two are dead.
misha: So you know my brother was murdered.
morozova: I wrote it in my report. They sent it back with a different ending.
misha: And you signed it.
morozova: Yeah. I signed it. He owns my mortgage.
morozova: He's selling the list on the twenty-fourth. Wear a wire. If I get his voice and a price, they can't bury it. Dasha will have it online in an hour.
misha: You know Dasha?
morozova: Everybody knows Dasha.`); const q = await m.ask('Morozova wants you to wear a wire at the signing', ['Agree. Tell her about the key too', 'Agree, but say nothing about the key']); m.flags.toldCop = q === 0; await m.say(q ? `
misha: I'll wear it. That's all I've got.
morozova: You're a bad liar, Orlov. But fine. Keep it to yourself.` : `
misha: I've got the code. The one that opens it.
morozova: Don't tell me. If I know it, it goes in a file, and then the file disappears. Keep it in your head.`); m.free(); } },
  { at: 'police', run: async m => { await m.getIn(m.taxi(), 'Go back to the taxi'); const H = m.hunters(1, { k: 'sedan', gun: 0, quiet: 1, d: 60, lim: 22, catch: 0 }); m.bg(`
morozova: One more thing. There's a grey car behind you. He works in my office, but he doesn't work for me. Lose him. And don't hurt him.
misha: How many of your people work for Savin?
morozova: I don't know. That's the problem.`, { phone: 1 }); await m.shake(H, 'Shake off the police tail', { t: 8, d: 150, min: 15 }); await m.go('home', 'Go home', { car: 1, r: 14 }); } } ] },

{ id: 'diver', name: 'Three Black Cars', ru: 'Три чёрные машины', ch: 'Act III · The Dispatcher', at: 'rival', pay: 20000, call: `
morozova: Orlov. The diver who pulled your brother out is missing. He's been gone two weeks.
misha: Is he dead?
morozova: They're holding him in a house outside the city. Tonight they're moving him. Three black jeeps, and he's in one of them. I can't send my people.
misha: So you're sending me.
morozova: I'm telling you where they'll be.`, stages: [
  { at: 'rival', hour: 19.3, weather: 'clear', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); const w = m.W('rival'), c = [w.x + w.nx * 12, w.z + w.nz * 12], V = [], o = m.R() * 3 | 0; for (let i = 0; i < 3; i++) { const p = m.A.road(c[0] + (i - 1) * 42, c[1] + 10, { kerb: 1 }) || { x: c[0] + i * 7, z: c[1], yaw: 0 }, v = m.car('gwagon', p.x + i * .1, p.z, { exact: 1, yaw: p.yaw, paint: [.012, .012, .015], dirt: i === o ? 1 : 0, hp: .9 }); m.crew(v, ['male-adult-08'], { quiet: 1 }); v.noenter = 1; V.push(v); } const mud = V[o]; m.aboardIn(mud, 'stepan', 2); await m.say(`
morozova: Do you see them?
misha: Yeah. All three look the same.
morozova: Look closer. He's been out in the country for two weeks.
misha: What if I get it wrong?
morozova: Then the other two are gone, and so is he.`, { phone: 1 }); for (const v of V) { v.ai = { k: 'flee', lim: 15 }; m.blip(v, '#cfcfcf'); } m.g.police.off = 1; let t = 0; const hp = V.map(v => v.hp); m.T.objective('One of the three came from the country. Find it, and ram it until it stops'); await m.until(dt => { t += dt; const d = V.map(v => Math.hypot(v.x - m.P.x, v.z - m.P.z)); for (let i = 0; i < 3; i++) { const v = V[i]; if (!v.ai) continue; if (d[i] > 11) v.hp = Math.max(v.hp, hp[i]); hp[i] = v.hp; v.ai.lim = (d[i] < 40 ? 22 : d[i] < 110 ? 15 : 8) * (1 - Math.min(.3, t / 600)); if (d[i] < 8 && m.P.veh && Math.hypot(m.P.veh.vx - v.vx, m.P.veh.vz - v.vz) > 3) v.hp -= dt * .06; if (v.hp < .34) { if (v === mud) return true; m.T.lost('A decoy. This one was washed this morning'); return false; } } if (d[o] > 620) m.T.lost('The jeep with the diver got away'); m.T.meter('The jeep next to you', (V[d.indexOf(Math.min(...d))].hp - .34) / .56); return false; }); m.T.meter(null); m.T.objective(null); mud.ai = null; await m.until(() => Math.hypot(mud.vx, mud.vz) < 2); for (const v of V) if (v !== mud) m.A.dropCar(v); const g = m.A.list.find(a => a.seat === mud && a.pass === 0); m.A.unseat(m.T.cast.stepan); if (g) { m.A.unseat(g); g.team = 'foe'; g.hp = 60; } m.cast('stepan').cmd = { k: 'cower' }; if (g) await m.brawl([g], 'Deal with the driver'); const s = m.T.cast.stepan; m.A.stand(s); await m.ride('stepan', 'Get in your taxi and pick up the diver'); m.g.police.off = 0; } },
  { at: 'rival', car: 1, run: async m => { m.aboard('stepan'); await m.drive('studio', 'Take the diver to Dasha\'s studio', `
stepan: How did you know it was me?
misha: Your jeep was covered in mud.
stepan: [chuckle] Smart. Who are you?
misha: Orlov.
stepan: Oh.
stepan: You're the brother. I'm Stepan. I'm the one who found him.
misha: They said he fell asleep.
stepan: No. His seat belt was cut, from the inside. The window was open. He'd got out of the car.
misha: He got out?
stepan: He was swimming. The water's so cold in October. You get maybe two minutes. He was nearly up.
misha: [sniff]
stepan: I'm sorry. Maybe I shouldn't have told you.
misha: No. I thought he just gave up. All this time, I thought he gave up.
stepan: He fought like hell.`, { r: 15 }); m.ditch('stepan'); await m.scene(`
stepan: I kept this. They told me to throw it back.
misha: That's his watch. It was our dad's.
stepan: It stopped at one fourteen.
misha: Will you say all this into a microphone? For a friend of mine?
stepan: Yeah. Yeah, I will.`); m.flags.watch = 1; m.leave('stepan', m.W('studio').x, m.W('studio').z); await m.wait(2); } } ] },

{ id: 'armored', name: 'Cash in Transit', ru: 'Инкассация', ch: 'Act III · The Dispatcher', at: 'studio', pay: 180000, call: `
dasha: Lang's paying in cash. It's crossing the city this afternoon, in a yoghurt van. I say we take it.
misha: You want to rob a van?
dasha: You're the driver.`, stages: [
  { at: 'studio', hour: 14.4, weather: 'clear', run: async m => { await m.enter('studio', 'Meet Dasha and Tamaz in the studio', Q => { m.into(Q, 'dasha', -.6, 3.4, 0); m.into(Q, 'tamaz', 1, 3.8, 0); }); await m.scene(`
dasha: It leaves the bank at three, with two jeeps. If the money doesn't show up, the deal's off.
tamaz: I've seen this in the movies. We need a hacker and a girl in a red dress.
misha: We've got you and a podcaster.
tamaz: That works too.
misha: Nobody gets killed. We stop the van, we take the bags, we leave.
tamaz: Take my jeep. The big one. It weighs as much as a house.`); m.free(); } },
  { at: 'studio', run: async m => { const w = m.W('studio'), g = m.car('gwagon', w.x + w.nx * 12, w.z + w.nz * 12, { kerb: 1, paint: [.05, .1, .07], hp: 2.4 }); await m.getIn(g, 'Take Tamaz\'s jeep'); g.hp = 2.4; m.g.police.off = 1; m.failIf(() => g.hp < .1 && 'The jeep is finished'); const b = m.W('bank'); await m.go('bank', 'Drive to the bank', { car: 1, r: 40, fast: 1 }); const v = m.car('gazel', b.x + b.nx * 34, b.z + b.nz * 34, { kerb: 1, paint: [.9, .9, .92], hp: 1 }); m.crew(v, ['security-male-01'], { quiet: 1 }); const H = m.hunters(2, { k: 'suv', gun: 'pistol', d: 45, lim: 30, acc: 1.7 }); m.bg(`
dasha: There it is! The yoghurt van! Go, go!
tamaz: Hit it from the side! Hit it hard!
misha: Tamaz, get off the phone!`, { phone: 1 }); await m.chase(v, 'Ram the yoghurt van until it stops', { lim: 21, hp: .95, meter: 'The van' }); m.flags.vanAt = [v.x, v.z]; m.g.police.off = 1; await m.use(v.x + 2.2, v.z + 1.6, 'Take the bags from the van', 'Take the money', { r: 4 }); await m.say(`misha: Eight bags. And there's actually yoghurt in here.`); m.heat(3, {}); await m.getIn(g.dead || g.hp < .1 ? m.taxi() : g, 'Back to the car!'); for (const h of H) if (h.ai) h.ai.catch = 1; } },
  { at: 'bank', car: 1, run: async m => { if (!m.g.police.stars) { m.g.police.off = 1; if (!m.g.player.veh) await m.getIn(m.taxi(), 'Get in your taxi'); m.heat(3, {}); } await m.escape('Lose the police'); } },
  { at: 'studio', car: 1, run: async m => { await m.go('garage', 'Hide the money at Tamaz\'s garage', { car: 1, r: 15 }); m.cast('tamaz', ...m.at('garage', 2.4, 1)); await m.out('Get out'); await m.scene(`
tamaz: Holy... how much is that?
misha: I don't know. A lot.
tamaz: Can I sit on it?
misha: What? No. Okay, five minutes.
tamaz: [sigh] It's not even comfortable.`); const q = await m.ask('Two hundred million roubles of Lang\'s money', ['Give it back to the people on the couriers\' list', 'Keep it as a bargaining chip']); m.flags.money = q ? 'chip' : 'people'; await m.say(q ? `
misha: We keep it. He'll listen to us if we've got his money.
tamaz: You sounded like Savin just now.
misha: Don't say that.` : `
misha: We're giving it back. The widow, the florist, Four's kid. Seven's girls. Everyone on Vera's list.
tamaz: All of it?
misha: All of it. In envelopes. I'm good with envelopes.`); } } ] },

{ id: 'dinner', name: 'Dinner with Wolves', ru: 'Ужин с волками', ch: 'Act III · The Dispatcher', at: 'tsar', pay: 0, call: `
gleb: Mikhail. Dinner tonight, eight o'clock, at the Tsar. I'd like you at the table.`, stages: [
  { at: 'tsar', hour: 20, weather: 'clear', run: async m => { let L; await m.enter('tsar', 'Enter the restaurant with the wire on', Q => { m.sitIn(Q, 'gleb', 'guest', { i: 0 }); m.sitIn(Q, 'buyer', 'guest', { i: 1 }); m.into(Q, 'rustam', 2.4, 4.4, 3); }); await m.scene(`
gleb: Mr Lang, you remember Mikhail.
buyer: The pilot.
gleb: The driver, too. He does a bit of everything.
buyer: My money was stolen today.
gleb: I heard. I'm very sorry.
buyer: They knew the time. They knew the route. Somebody talked.
gleb: Yes. Somebody did.
rustam: Try the soup. It's good.`); let heat = 0; const Qs = [['Savin looks at you: "Mikhail, you know the roads. Who could do a thing like that?"', ['"Somebody who was in a hurry."', '"Anyone who listens to your radio."', '"I drive. I don\'t think."'], [0, 1, 0]], ['Lang leans over: "And the key? Show me that it opens."', ['Ask Savin the price, loudly', 'Drop your fork and check the wire', 'Say nothing'], [0, 1, 0]]]; for (const [q, a, bad] of Qs) { const r = await m.ask(q, a); heat += bad[r]; if (r === 0 && q.startsWith('Lang')) m.flags.price = 1; } m.flags.dinner = heat; await m.scene(`
gleb: Forty-one thousand people. Nine hundred million for all of them. That's cheap, Mr Lang.
buyer: Open it.
gleb: That's just a formality.
buyer: You don't have the code, do you?
gleb: No. But he does. Don't you, Mikhail? You were in the police yard. You took something out of a car.
misha: I went to say goodbye to my brother.
gleb: Rustam. Please.
rustam: Eat your soup, Mr Savin. It's getting cold.
gleb: Rustam!
buyer: I'm done here. My men will take the phone. And I don't need any of you.`); m.audio.shot('pistol', 0, m.P); m.free(); } },
  { at: 'tsar', run: async m => { m.P.has.pistol = 1; if (m.P.ammo.pistol[1] < 60) m.gun('pistol', 60); const c = m.at('tsar', 11, 0); m.bg(`rustam: Get up! Out the front, go! Don't stop!`); const r = m.cast('rustam', ...m.at('tsar', 3, 3)); r.team = 'ally'; r.hp = 400; if (!r.gun) m.A.arm(r, 'pistol'); m.arm('pistol'); const S = m.spots(c[0], c[1], 9, 9, 28); const L = m.foes(S.slice(0, 5), { gun: 'pistol', hp: 80, up: [.3, .3, .33, .9] }); m.alarm(L); await m.kill(L, 'Lang\'s men are outside. Fight your way out'); const M = m.foes(S.slice(5), { gun: 'ak', hp: 85, up: [.3, .3, .33, .9], acc: 1.5 }); m.alarm(M); await m.kill(M, 'They\'ve got rifles. Stay in cover'); await m.scene(`
misha: You could have killed me in there. He told you to.
rustam: Twice.
misha: So why didn't you?
rustam: You gave me a towel.
rustam: He's going to ask me again, and I'll have to do it. If you see me, don't talk to me. Just run.
misha: Did Lyosha say anything? At the end?
rustam: He asked me what time it was. I told him. He said, "My brother's still at work." And he smiled.`); m.leave('rustam'); await m.getIn(m.taxi(), 'Get out of here'); m.heat(3, {}); await m.escape('Lose the police'); m.audio.ring(); await m.wait(1); await m.say(`morozova: I got it. All of it, every word. Misha, get your family out of their homes. He knows it's you.`, { phone: 1 }); } } ] },

{ id: 'mother', name: 'Line B', ru: 'Троллейбус «Б»', ch: 'Act III · The Dispatcher', at: 'mama', pay: 0, call: `
mama: Misha? There are men in the flat. They want me to tell you I'm scared.
misha: Mama! Where are they taking you?
mama: They've got a bus. I'm not scared. I'm angry. One of them kicked the cat!`, stages: [
  { at: 'mama', hour: 6.4, weather: 'fog', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); const w = m.W('mama'), v = m.car('bus', w.x + w.nx * 60 + 60, w.z + w.nz * 60, { hp: 1 }); m.crew(v, ['male-adult-20'], { quiet: 1 }); const k = m.W('store3'); v.ai = { k: 'to', x: k.x + k.nx * 14, z: k.z, lim: 17 }; m.bg(`
tamaz: I can see them! Blue bus, heading east! I'm behind them in the Volga!
misha: Don't lose them!
tamaz: She only does forty, Misha! I'm trying!`, { phone: 1 }); const b = m.blip(v, '#ff4d2e'); m.T.objective('Follow the bus. Don\'t shoot: Mama is inside'); let far = 0; const hp = v.hp; await m.until(dt => { const d = Math.hypot(v.x - m.P.x, v.z - m.P.z); far = d > 320 ? far + dt : 0; m.T.meter(d > 220 ? 'Too far' : 'Distance', d / 320, d > 220); if (far > 10) m.T.lost('You lost the bus'); if (v.hp < .35) m.T.lost('Mama was in that bus'); return Math.hypot(v.x - k.x, v.z - k.z) < 40 || m.T.t - m.t0 > 240; }); m.T.meter(null); m.unblip(b); m.T.objective(null); } },
  { at: 'store3', run: async m => { m.P.has.pistol = 1; if (m.P.ammo.pistol[1] < 60) m.gun('pistol', 60); if (!m.P.has.ak) m.gun('ak', 90); const t = m.cast('tamaz', m.P.x + 2, m.P.z + 1); t.team = 'ally'; t.hp = 500; m.A.arm(t, 'ak'); await m.out('Get out of the car'); m.bg(`
tamaz: I brought my hunting rifle.
misha: That's not a hunting rifle.
tamaz: Depends what you're hunting.`); const c = m.at('store3', 10, 0), O = m.foes(m.spots(c[0], c[1], 5, 5, 20), { gun: 'pistol', hp: 80 }); m.alarm(O); await m.kill(O, 'Clear the yard'); let L; const Q = await m.enter('store3', 'Go in and find Mama', Q => { m.into(Q, 'mama', -3, 9.2, 0); L = [[2.4, 6.2], [-.6, 7.4], [3.4, 9.2]].map(([u, v]) => { const p = m.open(Q, u, v), [x, z] = m.g.rooms.at(Q, ...p); return m.foes([[x, z]], { gun: 'pistol', hp: 80, y: Q.y })[0]; }); }); m.keep(m.T.cast.mama, 'Mama was killed'); m.T.cast.mama.hp = 900; m.alarm(L); await m.kill(L, 'Free Mama'); await m.scene(`
mama: You took your time.
misha: Mama! Are you hurt?
mama: I'm fine. I heard him on the phone, the young one. He was talking to Savin. He said, after the twenty-fourth, no witnesses.
misha: Come on. We're going to Tamaz's.
mama: I'm driving.
misha: Mama...
mama: I drove a trolleybus for thirty-one years. Get in.`); m.free(); } },
  { at: 'store3', run: async m => { const v = m.taxi(); m.cast('mama'); m.A.follow(m.T.cast.mama); m.keep(m.T.cast.mama, 'Mama was killed'); await m.getIn(v, 'Get Mama to the car'); m.T.objective('Wait until Mama is in'); await m.until(() => m.T.cast.mama.seat || (m.A.follow(m.T.cast.mama), 0)); m.T.objective(null); const H = m.hunters(2, { gun: 'pistol', d: 90, lim: 30, acc: 1.9 }); m.bg(`
mama: Mirror. Signal.
misha: Mama, they're shooting at us!
mama: That's no reason not to signal!
misha: Oh my God. Faster!`); await m.shake(H, 'Get Mama away from them', { t: 8, d: 150, min: 25 }); await m.go('garage', 'Hide Mama at Tamaz\'s garage', { car: 1, r: 15 }); m.ditch('mama'); await m.say(`
mama: Remember when you lost Lyosha in the metro? He was four.
misha: I remember.
mama: You went round and round the Circle Line for three hours, until you found him.
misha: He was eating ice cream with a policewoman.
mama: You're still going round, Misha. It's time to get off.`); m.leave('mama', m.W('garage').x, m.W('garage').z); } } ] },

{ id: 'poem', name: 'Night, Street, Streetlight', ru: 'Ночь, улица, фонарь', ch: 'Act III · The Dispatcher', at: 'home', pay: 0, call: `
rustam: He asked me again.
misha: Where?
rustam: The bridge. One o'clock. Bring a gun.`, stages: [
  { at: 'home', hour: .7, weather: 'rain', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); await m.drive([1290, 620], 'Drive to the embankment by the bridge', `
misha: Lyosha, if you've got any ideas, now's a good time.
misha: No? Okay. Just me, then.`, { r: 16 }); } },
  { at: [1290, 620], hour: 1, weather: 'rain', run: async m => { m.P.has.pistol = 1; if (m.P.ammo.pistol[1] < 72) m.gun('pistol', 72); const s = m.spots(m.P.x, m.P.z, 7, 12, 26), r = m.cast('rustam', s[0][0], s[0][1], 0, { hp: 420, acc: 1.1 }); await m.out('Get out and meet Rustam'); await m.go([r.x, r.z], 'Walk to Rustam', { r: 7, foot: 1 }); await m.scene(`
rustam: You came with your lights on.
misha: I wanted you to know it was me.
rustam: It's a bad place for this. I'm sorry about that.
misha: You don't have to do it.
rustam: Yes, I do. Make it quick, Misha. For both of us.`); r.team = 'foe'; r.hp0 = r.hp; m.A.arm(r, 'pistol'); m.blip(r, '#ff4d2e'); m.A.attack(r); m.arm('pistol'); const G = m.spots(m.P.x, m.P.z, 3, 18, 32); let called = 0; r.nokill = 1; m.T.objective('Beat Rustam. Use cover'); await m.until(() => { m.T.meter('Rustam', (r.hp - 90) / 330, 1); if (!called && r.hp < 260) { called = 1; m.bg(`rustam: Come on! Again!`); const L = m.foes(G.slice(0, 2), { gun: 'pistol', hp: 60 }); m.alarm(L); } return r.hp < 95 || r.killed; }); m.T.meter(null); m.T.objective(null); for (const a of m.A.list.filter(a => a.team === 'foe' && a !== r)) m.A.remove(a); if (r.killed) { m.flags.rustam = 'dead'; await m.say(`misha: He's missing. He's missing on purpose.`); return; } r.team = 'npc'; m.A.disarm(r); m.A.stand(r); m.P.gun = null; await m.go([r.x, r.z], 'Go to Rustam', { r: 3, foot: 1 }); await m.scene(`
rustam: [groan] That's it. I did what he asked. It's your turn.
misha: He asked you what time it was.
rustam: Yes.
misha: And he smiled.
rustam: I see it every day.`); const q = await m.ask('Rustam killed your brother. He\'s on his knees in the rain', ['Shoot', 'Let him go']); m.flags.rustam = q ? 'spared' : 'dead'; if (q === 0) { m.audio.shot('pistol', 0, m.P); m.g.crowd.kill(r, m.P); await m.wait(3); await m.say(`
misha: It's one fourteen, Lyosha.
misha: I'm still at work.`); } else { await m.scene(`
misha: Get up.
rustam: No. Do it.
misha: You're going to tell people what you did. Out loud, in front of a judge. And you're going to live with it.
rustam: And then what?
misha: I don't know. Get in the car. I'll drive you.`); m.leave('rustam'); } } } ] },

{ id: 'truth', name: 'Say It Yourself', ru: 'Скажи сам', ch: 'Act III · The Dispatcher', at: 'garage', pay: 0, call: `
tamaz: I dried out your brother's tape. There's another side. I didn't listen to it. I'm going to go stand outside for a bit.`, stages: [
  { at: 'garage', hour: 4.6, weather: 'clear', run: async m => { const Q = await m.enter('garage', 'Listen to the last cassette', () => { }); const p = m.inR(Q, -1.4, 3.8); await m.use(p[0], p[1], 'Sit down with the cassette player', 'Press play', { r: 2 }); await m.scene(`
lyosha: Side B! If you got this far, you found the number. It's the mileage! [laugh] I drove round the Garden Ring nine times to make it stop on that date!
lyosha: So. You've got it now, and you've got to choose. You could sell it back to him. You could give it to the cops. Or you could press Belsky's button, and it's gone.
lyosha: I'd press it. But I'm the guy who bought a Volga.
lyosha: They just called me. A delivery, on the bridge. It's one in the morning. That's weird, right? [sigh] It's probably nothing.
lyosha: Hey, you were right about the car, by the way. The heater's broken, the seat's broken. I love it so much.
lyosha: I wanted to say... no. I'll tell you myself. I'll call you in the morning.
misha: I didn't pick up, did I? I never even saw it ring.`, { sit: 1, hold: 2.4 }); await m.wait(2); await m.say(`
misha: Good morning, Lyosha.`); m.free(); } },
  { at: 'garage', run: async m => { m.cast('tamaz', ...m.at('garage', 3, 1)); await m.go('garage', 'Go outside to Tamaz', { r: 4.5, stop: () => !m.g.rooms.inside && Math.hypot(m.P.x - m.T.cast.tamaz.x, m.P.z - m.T.cast.tamaz.z) < 3 }); await m.scene(`
tamaz: You okay?
misha: He drove round the Ring nine times.
tamaz: On my gas! I knew somebody was taking my gas!
misha: [laugh] Savin's got paper copies. Three warehouses. If I wipe the phone, he just starts again.
tamaz: So we burn the paper first.
misha: It's going to be dangerous, Tamaz.
tamaz: I'm sixty-one, my knee's shot, and I'm bored. What time do we start?`); m.leave('tamaz', m.W('garage').x, m.W('garage').z); } } ] },
];

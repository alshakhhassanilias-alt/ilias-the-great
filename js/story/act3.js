// Act III. The Dispatcher
const COAT = { up: [.12, .12, .14, .9], lo: [.14, .14, .16, .9] };
export const ACT3 = [
{ id: 'voice', name: 'The Voice', ru: 'Голос', ch: 'Act III · The Dispatcher', at: 'home', pay: 0, call: `
misha: Tram three, and bells on the hour. I've been driving round this city for eight years. If I can't find a woman by her tram, I should hand in my licence.`, stages: [
  { at: 'home', hour: 20.6, weather: 'fog', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); const w = m.W('dispatch'); await m.go([-1500, -1050], 'Drive to the north-west part of the Ring and listen', { car: 1, r: 45, fast: 1 }); m.bg(`
misha: Keep talking, Dispatcher. Read me the weather.
vera: Fog. Visibility a hundred metres. Nine, you are not on a job.
misha: I'm looking for a passenger. She didn't say where she was standing.
vera: ...That's very unprofessional of her.`, { phone: 1 }); m.T.objective('Follow the signal: the bar grows when you get closer'); await m.until(() => { const d = Math.hypot(m.P.x - w.x, m.P.z - w.z); m.T.meter('Signal', 1 - d / 700); return d < 42; }); m.T.meter(null); await m.say(`
vera: I can hear a car outside. The left valve ticks a little.
misha: Everybody's got something to say about my valve.
vera: Misha. There are guards. Four. They change at nine, and one of them always goes out to smoke.`, { phone: 1 }); } },
  { at: 'dispatch', run: async m => { await m.out('Get out quietly'); const w = m.W('dispatch'), c = m.at('dispatch', 7, 0), S = m.spots(c[0], c[1], 3, 3, 14), L = S.map(([x, z]) => { const a = m.A.add('security-male-01', x, z, m.R() * 6, { team: 'foe', near: 1, hp: 70, gun: 'pistol' }); a.alert = 0; a.quiet = 1; a.gun.hide = 1; m.blip(a, '#ff4d2e'); a.path = [[x, z], ...m.spots(c[0], c[1], 2, 3, 16)]; return a; }); let loud = 0; const stop = m.sneak(L, { d: 11, cb: () => { loud = 1; m.alarm(L); m.bg(`guard: Hey! You! Stop!`); } }); const Q = await m.enter('dispatch', 'Sneak past the guards, or fight your way in', Q => { m.sitIn(Q, 'vera', 'staff'); }); stop(); for (const a of L) if (!a.killed) { m.A.remove(a); } await m.scene(`
vera: You're taller. On the map you're a dot.
misha: And you're... not a computer.
vera: Kostya thought that too.
vera: This is it. One room, twelve lines. I haven't seen daylight on a weekday for six years. I borrowed money for a master's degree. In linguistics. I use the subjunctive a great deal.
misha: Come with me.
vera: If I leave, every phone goes quiet, and Savin knows within a minute. If I stay, I'm your eyes until the twenty-fourth.
misha: And if they find out?
vera: Then I'll be absent. It's a different column.
vera: I'd like it to be you who decides. I've decided for so many people. I'd like to know how it feels from the other end.`); const q = await m.ask('Vera has given you the decision', ['"You\'re leaving with me. Now."', '"Stay. Be my eyes. I\'ll come back."']); m.flags.veraOut = q === 0; m.flags.vera = 1; await m.say(q ? `
misha: Stay. I'll come back for you. I'm not saying it like people say it. I'm saying it like a taxi.
vera: Then I'll wait downstairs. It's what people do.
vera: Go. The smoker's coming back.` : `
misha: Get your coat.
vera: I haven't got a coat. I came here in summer.
misha: Then take mine. It's got stripes.
vera: They'll hear the lines go dead. You'll have one minute.
misha: I once crossed the city in seven for an envelope.
vera: Three thirty. I timed you.`); m.free(); } },
  { at: 'dispatch', run: async m => { if (m.flags.veraOut) { const a = m.cast('vera'); m.A.follow(a); m.keep(a, 'Vera was killed'); const c = m.at('dispatch', 14, 0), L = m.foes(m.spots(c[0], c[1], 4, 5, 18), { gun: 'pistol', hp: 75, ids: ['security-male-01'] }); m.alarm(L); await m.kill(L, 'Protect Vera'); const v = m.taxi(); await m.getIn(v, 'Get Vera to the car'); await m.until(() => a.seat || (m.A.follow(a), 0)); const H = m.hunters(2, { gun: 'pistol', d: 80, lim: 29 }); m.bg(`
vera: Right at the lights. Then the second left. There's a camera on the pharmacy, so look sad.
misha: How do you know all this?
vera: I've driven this city every night for six years. I've just never moved.`); await m.shake(H, 'Lose them. Vera knows the way', { t: 6, d: 150, min: 30 }); await m.drive('mama', 'Hide Vera at Mama\'s', `
vera: What's that smell?
misha: That's outside. It's lilac and diesel.
vera: Don't close the window.`, { r: 14 }); m.ditch('vera'); await m.say(`
vera: What do I say to your mother?
misha: Say that you're hungry. She'll do the rest.`); m.leave('vera', m.W('mama').x, m.W('mama').z); } else { const c = m.at('dispatch', 10, 0), L = m.foes(m.spots(c[0], c[1], 2, 4, 12), { gun: 'pistol', hp: 70, ids: ['security-male-01'] }); for (const a of L) { a.alert = 0; a.quiet = 1; a.gun.hide = 1; a.path = m.spots(c[0], c[1], 2, 4, 14); } const stop = m.sneak(L, { d: 11, cb: () => m.alarm(L) }); const r = m.A.road(-1880, -1010); await m.go([r.x, r.z], 'Leave without being seen', { r: 8 }); stop(); for (const a of L) if (!a.killed) m.A.remove(a); m.audio.ring(); await m.wait(1); await m.say(`
vera: Good evening, Nine. You have no appointments tonight.
misha: Thank you, Dispatcher.
vera: And, Nine? You've got something in your jacket pocket.
misha: ...A list. All twelve couriers. Names.
vera: Real ones. Somebody ought to know them.`, { phone: 1 }); } } } ] },

{ id: 'laststop', name: 'Belsky\'s Last Stop', ru: 'Конечная Бельского', ch: 'Act III · The Dispatcher', at: 'hostel', pay: 5000, call: `
belsky: Is this the driver? The quiet one? It's Anton. I'm in a hostel. There are eight of us in the room, and one of them sings. I want my old life back. Failing that, I want a lift.`, stages: [
  { at: 'hostel', hour: 12, weather: 'clear', run: async m => { await m.enter('hostel', 'Find Belsky at the hostel', Q => { m.into(Q, 'belsky', -.8, 3.6, 0); }); await m.scene(`
belsky: You kept it? You've still got the phone? You're insane. Thank you. You're insane.
misha: You built the book.
belsky: I designed a table! With columns! I didn't know what he'd put in the columns!
misha: How does it work?
belsky: The key opens it. Six digits. And inside there's one button that I put there myself, in secret, on my last day. It writes a zero against every name. All of them. For ever. I call it conscience. It's the only thing that I've ever made without a budget.
misha: One button, and everybody's free?
belsky: Everybody's free, and everybody will look for whoever pressed it.
misha: Who's got the key?
belsky: Your brother changed it! He sent me a photo of a dashboard, and a smiling face! I don't understand jokes! I'm an accountant!
misha: A dashboard. What was on it?
belsky: Dials. Numbers. Oh, dear God, there's a gwagon outside.`); m.free(); } },
  { at: 'hostel', run: async m => { const b = m.cast('belsky'); m.A.follow(b); m.keep(b, 'Belsky was killed'); const v = m.taxi(); await m.getIn(v, 'Get Belsky to the car'); await m.until(() => b.seat || (m.A.follow(b), 0)); const H = m.hunters(3, { gun: 'pistol', d: 65, lim: 30, acc: 1.5 }); m.bg(`
belsky: There are three of them! Last time there was one!
misha: You've been promoted!
belsky: I don't want to be promoted! I want to die at my desk!
misha: Get down! Behind the seat!
belsky: There's a flower here. And a towel!`); await m.shake(H, 'Lose three cars', { t: 6, d: 160, min: 45 }); await m.drive('locker', 'Take Belsky to the station', `
belsky: I have a sister in Petrozavodsk. She keeps goats. I've always looked down on goats.
misha: And now?
belsky: Goats don't sign anything.
misha: The dashboard, Anton. A Volga?
belsky: An old one. With the long row of numbers in the middle. What are they called?
misha: An odometer.
misha: It's in plain sight, and it's bigger every day. Lyosha, you genius. You complete idiot.`, { r: 15 }); m.ditch('belsky'); await m.say(`
belsky: Driver? That first night, I gave you five thousand.
misha: You did.
belsky: It was the best money that I've ever spent. Statistically.`); m.leave('belsky', m.W('locker').x, m.W('locker').z); } } ] },

{ id: 'odometer', name: 'Odometer', ru: 'Одометр', ch: 'Act III · The Dispatcher', at: 'garage', pay: 0, call: `
tamaz: The car they pulled from the river? It's in the police yard, behind the station on Lubyanka. Evidence. They'll crush it on Friday. Misha, I can hear you thinking. Think quieter.`, stages: [
  { at: 'garage', hour: 1.6, weather: 'rain', run: async m => { await m.enter('garage', 'Get your tools from Tamaz', Q => { m.into(Q, 'tamaz', .6, 3.6, 0); }); await m.scene(`
tamaz: A screwdriver, a torch and a sandwich. The odometer comes out from behind. Two screws, and one insult.
misha: What insult?
tamaz: You'll find it, when you get to the second screw.
tamaz: Misha. It's his car. He was in it. Let me go.
misha: You wouldn't fit under the fence.
tamaz: That's hurtful, and it's true.`); m.free(); await m.getIn(m.taxi(), 'Get in the taxi'); await m.go('police', 'Drive to the police yard. Park round the corner', { car: 1, r: 60 }); } },
  { at: 'police', run: async m => { const w = m.W('police'), c = m.yard('police', 46), v = m.car('volga', c[0], c[1], { exact: 1, yaw: m.R() * 3, paint: [.2, .24, .22], dirt: 1 }); v.hp = .2; v.noenter = 1; v.fixed = 1; const S = m.spots(c[0], c[1], 4, 7, 20), L = S.map(([x, z], i) => { const a = m.A.add('security-male-01', x, z, m.R() * 6, { team: 'npc', near: 1, hp: 90 }); a.path = [[x, z], ...m.spots(c[0], c[1], 2, 6, 22)]; m.blip(a, '#5b8cff'); return a; }); let seen = 0; const stop = m.sneak(L, { d: 13, cb: () => { seen = 1; m.heat(2, {}); m.T.objective(null); m.bg(`guard: Who's there? Stop! Control, there's somebody in the yard!`); } }); await m.use(c[0] + 1.9, c[1] + 1.2, 'Sneak to Lyosha\'s Volga and take out the odometer', 'Unscrew the odometer', { r: 2.8 }); stop(); await m.say(`
misha: Hello, Lyosha.
misha: The seat's all the way back. You always drove like you were on a sofa.
misha: First screw. Second screw. And... ah, you miserable, rusty son of a Soviet toaster. There.
misha: Zero, nine, one, zero, six, four. In plain sight, and bigger every day. Ten minutes he laughed, the Professor said. I'd have laughed for twenty.`); if (!m.g.police.stars) m.heat(2, {}); await m.escape('They\'ve noticed. Get away with the odometer'); } } ] },

{ id: 'captain', name: 'Captain Morozova', ru: 'Капитан Морозова', ch: 'Act III · The Dispatcher', at: 'police', pay: 0, call: `
morozova: Mister Orlov? Captain Morozova, economic crimes. You left a sandwich in my yard. Come and collect it. If I have to bring it to you, I'll bring people.`, stages: [
  { at: 'police', hour: 9.2, weather: 'cloudy', run: async m => { await m.enter('police', 'Go to the police station', Q => { m.into(Q, 'morozova', 0, 3.6, 0); }); await m.scene(`
morozova: Cheese and tomato. A professional would've had ham.
misha: Am I under arrest?
morozova: For a sandwich? You're under conversation.
morozova: I've been building a case against Gleb Savin for five years. I've had four witnesses. One changed her mind, one changed his country, and two of them changed into flowers.
misha: Then you knew that my brother was murdered.
morozova: I wrote it. In the first report. It came back from upstairs with a different ending.
misha: And you signed it.
morozova: I signed it. I've got a mortgage. Guess who bought it.
morozova: I'm not asking you to like me. On the twenty-fourth he's selling something in a restaurant. Wear this wire. Get me his voice and a price. Then I'll have a paper that nobody upstairs can rewrite, because it'll already be in the newspaper.
misha: You know Dasha.
morozova: I'm a subscriber.`); const q = await m.ask('Morozova wants you to wear a wire at the signing', ['Agree. Tell her about the key too', 'Agree, but say nothing about the key']); m.flags.toldCop = q === 0; await m.say(q ? `
misha: I'll wear it. That's all that I've got.
morozova: You lie like your sandwich. Very little ham. Fine. Keep it. I'd keep it too.` : `
misha: I've got the key to the book. Six numbers.
morozova: Don't tell me what they are. If I know it, then it's evidence, and if it's evidence, it'll disappear. Keep it in your head. It's the only safe in this city.`); m.free(); } },
  { at: 'police', run: async m => { await m.getIn(m.taxi(), 'Go back to the taxi'); const H = m.hunters(1, { k: 'sedan', gun: 0, quiet: 1, d: 60, lim: 22, catch: 0 }); m.bg(`
morozova: One thing more. There's a grey sedan behind you. He's from my department, and he isn't mine. Lose him politely. No bullets, he's got a pension.
misha: How many of you aren't yours?
morozova: I've stopped counting. It was bad for my skin.`, { phone: 1 }); await m.shake(H, 'Shake off the police tail', { t: 6, d: 150, min: 15 }); await m.go('home', 'Go home', { car: 1, r: 14 }); } } ] },

{ id: 'diver', name: 'Three Black Cars', ru: 'Три чёрные машины', ch: 'Act III · The Dispatcher', at: 'rival', pay: 20000, call: `
morozova: Orlov. The morning they pulled the car out, there were two people on the bank who could read. One of them was me. The other was the diver. He's been missing for a fortnight.
misha: Dead?
morozova: Kept. At a summer house near Vereya, thirty kilometres down a dirt road. Tonight they're moving him, from the customs depot. Three black jeeps, and he's in one of them. My people can't go near it. Yours can. I mean you.`, stages: [
  { at: 'rival', hour: 19.3, weather: 'clear', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); const w = m.W('rival'), c = [w.x + w.nx * 12, w.z + w.nz * 12], V = [], o = m.R() * 3 | 0; for (let i = 0; i < 3; i++) { const p = m.A.road(c[0] + (i - 1) * 42, c[1] + 10, { kerb: 1 }) || { x: c[0] + i * 7, z: c[1], yaw: 0 }, v = m.car('gwagon', p.x + i * .1, p.z, { exact: 1, yaw: p.yaw, paint: [.012, .012, .015], dirt: i === o ? 1 : 0, hp: .9 }); m.crew(v, ['male-adult-08'], { quiet: 1 }); v.noenter = 1; V.push(v); } const mud = V[o]; m.aboardIn(mud, 'stepan', 2); await m.say(`
morozova: Do you see them?
misha: Three of them. They're the same. The same car, the same windows, the same idiot at the wheel.
morozova: They're never the same. Look at them. He's come a long way down a bad road.
misha: And if I pick the wrong one?
morozova: Then the other two will be in Belarus by the morning.`, { phone: 1 }); for (const v of V) { v.ai = { k: 'flee', lim: 15 }; m.blip(v, '#cfcfcf'); } m.g.police.off = 1; let t = 0; const hp = V.map(v => v.hp); m.T.objective('One of the three came from the country. Find it, and ram it until it stops'); await m.until(dt => { t += dt; const d = V.map(v => Math.hypot(v.x - m.P.x, v.z - m.P.z)); for (let i = 0; i < 3; i++) { const v = V[i]; if (!v.ai) continue; if (d[i] > 11) v.hp = Math.max(v.hp, hp[i]); hp[i] = v.hp; v.ai.lim = (d[i] < 40 ? 22 : d[i] < 110 ? 15 : 8) * (1 - Math.min(.3, t / 600)); if (d[i] < 8 && m.P.veh && Math.hypot(m.P.veh.vx - v.vx, m.P.veh.vz - v.vz) > 3) v.hp -= dt * .06; if (v.hp < .34) { if (v === mud) return true; m.T.lost('A decoy. This one was washed this morning'); return false; } } if (d[o] > 620) m.T.lost('The jeep with the diver got away'); m.T.meter('The jeep next to you', (V[d.indexOf(Math.min(...d))].hp - .34) / .56); return false; }); m.T.meter(null); m.T.objective(null); mud.ai = null; await m.until(() => Math.hypot(mud.vx, mud.vz) < 2); for (const v of V) if (v !== mud) m.A.dropCar(v); const g = m.A.list.find(a => a.seat === mud && a.pass === 0); m.A.unseat(m.T.cast.stepan); if (g) { m.A.unseat(g); g.team = 'foe'; g.hp = 60; } m.cast('stepan').cmd = { k: 'cower' }; if (g) await m.brawl([g], 'Deal with the driver'); const s = m.T.cast.stepan; m.A.stand(s); await m.ride('stepan', 'Get in your taxi and pick up the diver'); m.g.police.off = 0; } },
  { at: 'rival', car: 1, run: async m => { m.aboard('stepan'); await m.drive('studio', 'Take the diver to Dasha\'s studio', `
stepan: How did you know which one?
misha: You were muddy.
stepan: Two weeks on potatoes and chess. The guard cheated. Who are you?
misha: Orlov.
stepan: ...Ah.
stepan: I've been diving for the city for twenty-two years. You learn not to remember. But I remember him, because I was angry.
misha: Angry with whom?
stepan: With everybody. They wrote that he was asleep. Listen to me. The belt was cut. Not torn. Cut, with a little knife, from the inside. The window was open. He'd opened it himself, by hand, it was an old car.
misha: He had a penknife. I gave it to him. He was nine.
stepan: He wasn't asleep, your brother. He was on his way out. He was a metre and a half from the car. It's the cold that does it, in October. It isn't anybody's fault, not being faster than October.
misha: ...
stepan: I'm sorry. People say that they want to know, and then they do.
misha: No. Go on. I'd thought that he... I'd thought that he didn't fight.
stepan: He fought. He fought very well.`, { r: 15 }); m.ditch('stepan'); await m.scene(`
stepan: I kept this. They told me to throw it back. I've got a drawer at home for the things that I was told to throw back.
misha: It's his watch.
stepan: It stopped at fourteen minutes past one.
misha: It was my father's. It never went right. Lyosha used to say that it was the only watch that gave you time to think.
stepan: Shall I say all of that into the lady's microphone?
misha: Would you?
stepan: I've been under the water for twenty-two years. I'd like to say something out loud.`); m.flags.watch = 1; m.leave('stepan', m.W('studio').x, m.W('studio').z); await m.wait(2); } } ] },

{ id: 'armored', name: 'Cash in Transit', ru: 'Инкассация', ch: 'Act III · The Dispatcher', at: 'studio', pay: 180000, call: `
dasha: Lang's paying in cash. Of course he is. It's going through the city this afternoon, in a van that says "Yoghurt". I'd like the signing to be a little awkward. Would you like that too?`, stages: [
  { at: 'studio', hour: 14.4, weather: 'clear', run: async m => { await m.enter('studio', 'Meet Dasha and Tamaz in the studio', Q => { m.into(Q, 'dasha', -.6, 3.4, 0); m.into(Q, 'tamaz', 1, 3.8, 0); }); await m.scene(`
dasha: The van leaves the bank at three. Two jeeps with it. Without that money there's no signing, there's only dinner.
tamaz: I've watched every film about this. We need a man who's good with computers, and a woman in a red dress.
misha: We've got a podcaster and a mechanic.
tamaz: That's what I said.
misha: Nobody dies. We stop the van, we take the bags, we go. I'm a taxi driver, not a bandit.
dasha: What's the difference?
misha: The bandit doesn't need a receipt.
tamaz: You take my big one. The Gelendwagen. A customer forgot to pay. It weighs as much as my first marriage.`); m.free(); } },
  { at: 'studio', run: async m => { const w = m.W('studio'), g = m.car('gwagon', w.x + w.nx * 12, w.z + w.nz * 12, { kerb: 1, paint: [.05, .1, .07], hp: 2.4 }); await m.getIn(g, 'Take Tamaz\'s jeep'); g.hp = 2.4; m.g.police.off = 1; m.failIf(() => g.hp < .1 && 'The jeep is finished'); const b = m.W('bank'); await m.go('bank', 'Drive to the bank', { car: 1, r: 40, fast: 1 }); const v = m.car('gazel', b.x + b.nx * 34, b.z + b.nz * 34, { kerb: 1, paint: [.9, .9, .92], hp: 1 }); m.crew(v, ['security-male-01'], { quiet: 1 }); const H = m.hunters(2, { k: 'suv', gun: 'pistol', d: 45, lim: 27, acc: 1.7 }); m.bg(`
dasha: There it is! "Yoghurt. Full of life."
tamaz: Hit it from the side, Misha! Like a door that you've forgotten the key to!
misha: Tamaz, get off the line!`, { phone: 1 }); await m.chase(v, 'Ram the yoghurt van until it stops', { lim: 21, hp: .95, meter: 'The van' }); m.flags.vanAt = [v.x, v.z]; m.g.police.off = 1; await m.use(v.x + 2.2, v.z + 1.6, 'Take the bags from the van', 'Take the money', { r: 4 }); await m.say(`misha: Eight bags. And there really is a yoghurt.`); m.heat(3, {}); await m.getIn(g.dead || g.hp < .1 ? m.taxi() : g, 'Back to the car!'); for (const h of H) if (h.ai) h.ai.catch = 1; } },
  { at: 'bank', car: 1, run: async m => { if (!m.g.police.stars) { m.g.police.off = 1; if (!m.g.player.veh) await m.getIn(m.taxi(), 'Get in your taxi'); m.heat(3, {}); } await m.escape('Lose the police'); } },
  { at: 'studio', car: 1, run: async m => { await m.go('garage', 'Hide the money at Tamaz\'s garage', { car: 1, r: 15 }); m.cast('tamaz', ...m.at('garage', 2.4, 1)); await m.out('Get out'); await m.scene(`
tamaz: How much is it?
misha: I don't know. A lot. It's not ours.
tamaz: No. It isn't ours. Can I sit on it?
misha: ...For five minutes.
tamaz: It's not even comfortable. All my life I thought that it would be comfortable.`); const q = await m.ask('Two hundred million roubles of Lang\'s money', ['Give it back to the people on the couriers\' list', 'Keep it as a bargaining chip']); m.flags.money = q ? 'chip' : 'people'; await m.say(q ? `
misha: We keep it. A man listens better when you're holding his wallet.
tamaz: You sound like Savin.
misha: ...I know.` : `
misha: Galina, the widow. The florist. Four's kid. Pavel's daughters. We'll start with them.
tamaz: In envelopes?
misha: Small ones. I know how to deliver an envelope.`); } } ] },

{ id: 'dinner', name: 'Dinner with Wolves', ru: 'Ужин с волками', ch: 'Act III · The Dispatcher', at: 'tsar', pay: 0, call: `
gleb: Mikhail. Tonight, at eight, at the Tsar. You'll drive me home afterwards. Come in, eat something. I'd like you to see what your brother nearly ruined.`, stages: [
  { at: 'tsar', hour: 20, weather: 'clear', run: async m => { let L; await m.enter('tsar', 'Enter the restaurant with the wire on', Q => { m.sitIn(Q, 'gleb', 'guest', { i: 0 }); m.sitIn(Q, 'buyer', 'guest', { i: 1 }); m.into(Q, 'rustam', 2.4, 4.4, 3); }); await m.scene(`
gleb: Mister Lang, you remember my driver.
buyer: The pilot.
gleb: He's also a pilot. In Russia everybody's also something.
buyer: My money didn't arrive.
gleb: And yet you did. I value that.
buyer: Somebody knew the time, and the route, and the yoghurt.
gleb: Yes. Somebody did.
rustam: The soup is good.`); let heat = 0; const Qs = [['Savin looks at you: "Mikhail, you know the roads. Who could do a thing like that?"', ['"Somebody who was in a hurry."', '"Anyone who listens to your radio."', '"I drive. I don\'t think."'], [0, 1, 0]], ['Lang leans over: "And the key? Show me that it opens."', ['Ask Savin the price, loudly', 'Drop your fork and check the wire', 'Say nothing'], [0, 1, 0]]]; for (const [q, a, bad] of Qs) { const r = await m.ask(q, a); heat += bad[r]; if (r === 0 && q.startsWith('Lang')) m.flags.price = 1; } m.flags.dinner = heat; await m.scene(`
gleb: Forty-one thousand lives, Mister Lang. Nine hundred million. It's cheaper than football.
buyer: Open it.
gleb: The key's a formality.
buyer: You don't have it.
gleb: ...No. But I know who does. Don't I, Mikhail? You've been to the police yard. You took a very small thing out of a very wet car.
misha: I missed my brother.
gleb: So do I. Rustam, be so kind.
rustam: ...The soup's getting cold.
gleb: Rustam.
buyer: So you invited me here to buy a locked box, from a man who lost my money. I think that I'll take the box, and leave the man.`); m.audio.shot('pistol', 0, m.P); m.free(); } },
  { at: 'tsar', run: async m => { m.P.has.pistol = 1; if (m.P.ammo.pistol[1] < 60) m.gun('pistol', 60); const c = m.at('tsar', 11, 0); m.bg(`rustam: Out! The back's blocked. Go out by the front, and don't stop.`); const r = m.cast('rustam', ...m.at('tsar', 3, 3)); r.team = 'ally'; r.hp = 400; if (!r.gun) m.A.arm(r, 'pistol'); m.arm('pistol'); const S = m.spots(c[0], c[1], 9, 9, 28); const L = m.foes(S.slice(0, 5), { gun: 'pistol', hp: 80, up: [.3, .3, .33, .9] }); m.alarm(L); await m.kill(L, 'Lang\'s men are outside. Fight your way out'); const M = m.foes(S.slice(5), { gun: 'ak', hp: 85, up: [.3, .3, .33, .9], acc: 1.5 }); m.alarm(M); await m.kill(M, 'They\'ve got rifles. Stay in cover'); await m.scene(`
misha: You could have shot me. In there. He told you to.
rustam: Twice.
misha: Why didn't you?
rustam: You gave me a towel.
rustam: He'll ask again. A third time. I've never refused a third time. When you see me next, don't speak to me, Misha. It'll be harder for both of us.
misha: Did he say anything? Lyosha?
rustam: He asked me what time it was. I told him. He said, "Then my brother's still working." And he smiled.`); m.leave('rustam'); await m.getIn(m.taxi(), 'Get out of here'); m.heat(3, {}); await m.escape('Lose the police'); m.audio.ring(); await m.wait(1); await m.say(`morozova: I've got it. Every word. "It's cheaper than football." I'm going to have it framed. Misha, hide your family. He knows.`, { phone: 1 }); } } ] },

{ id: 'mother', name: 'Line B', ru: 'Троллейбус «Б»', ch: 'Act III · The Dispatcher', at: 'mama', pay: 0, call: `
mama: Misha, there are some young men here. They're very rude, and one of them's stepped on the cat. They want me to say that I'm frightened. I'm not frightened. I'm annoyed.
misha: Mama! Where are they taking you?
mama: They've got a bus. A bus, Misha! They don't even know how to drive it.`, stages: [
  { at: 'mama', hour: 6.4, weather: 'fog', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); const w = m.W('mama'), v = m.car('bus', w.x + w.nx * 60 + 60, w.z + w.nz * 60, { hp: 1 }); m.crew(v, ['male-adult-20'], { quiet: 1 }); const k = m.W('store3'); v.ai = { k: 'to', x: k.x + k.nx * 14, z: k.z, lim: 17 }; m.bg(`
tamaz: I see them! A blue bus, going east! I'm behind with the Volga! She does forty!
misha: Don't lose them!
tamaz: Lose them? The grandmothers at the bus stop are trying to get on!`, { phone: 1 }); const b = m.blip(v, '#ff4d2e'); m.T.objective('Follow the bus. Don\'t shoot: Mama is inside'); let far = 0; const hp = v.hp; await m.until(dt => { const d = Math.hypot(v.x - m.P.x, v.z - m.P.z); far = d > 320 ? far + dt : 0; m.T.meter(d > 220 ? 'Too far' : 'Distance', d / 320, d > 220); if (far > 10) m.T.lost('You lost the bus'); if (v.hp < .35) m.T.lost('Mama was in that bus'); return Math.hypot(v.x - k.x, v.z - k.z) < 40 || m.T.t - m.t0 > 240; }); m.T.meter(null); m.unblip(b); m.T.objective(null); } },
  { at: 'store3', run: async m => { m.P.has.pistol = 1; if (m.P.ammo.pistol[1] < 60) m.gun('pistol', 60); if (!m.P.has.ak) m.gun('ak', 90); const t = m.cast('tamaz', m.P.x + 2, m.P.z + 1); t.team = 'ally'; t.hp = 500; m.A.arm(t, 'ak'); await m.out('Get out of the car'); m.bg(`
tamaz: I brought my hunting rifle.
misha: That isn't a hunting rifle, Tamaz.
tamaz: It depends what comes out of the forest.`); const c = m.at('store3', 10, 0), O = m.foes(m.spots(c[0], c[1], 5, 5, 20), { gun: 'pistol', hp: 80 }); m.alarm(O); await m.kill(O, 'Clear the yard'); let L; const Q = await m.enter('store3', 'Go in and find Mama', Q => { m.into(Q, 'mama', -3, 9.2, 0); L = [[2.4, 6.2], [-.6, 7.4], [3.4, 9.2]].map(([u, v]) => { const p = m.open(Q, u, v), [x, z] = m.g.rooms.at(Q, ...p); return m.foes([[x, z]], { gun: 'pistol', hp: 80, y: Q.y })[0]; }); }); m.keep(m.T.cast.mama, 'Mama was killed'); m.T.cast.mama.hp = 900; m.alarm(L); await m.kill(L, 'Free Mama'); await m.scene(`
mama: You're late.
misha: Mama, are you hurt?
mama: I've told them everything that I think of them. The bald one cried. He's got nobody at home either.
mama: And I've got something. The boy left his telephone on the table, and he had a call from a "Gleb A". He said, "After the twenty-fourth, no witnesses." I memorised it. I've got a good memory for stops.
misha: We're going home.
mama: No, not home. To Tamaz. And I'll drive. I know what you do to a gearbox.`); m.free(); } },
  { at: 'store3', run: async m => { const v = m.taxi(); m.cast('mama'); m.A.follow(m.T.cast.mama); m.keep(m.T.cast.mama, 'Mama was killed'); await m.getIn(v, 'Get Mama to the car'); await m.until(() => m.T.cast.mama.seat || (m.A.follow(m.T.cast.mama), 0)); const H = m.hunters(2, { gun: 'pistol', d: 90, lim: 27, acc: 1.9 }); m.bg(`
mama: Mirror, Misha. Signal.
misha: Mama, they're shooting!
mama: That's no reason not to signal!
mama: On the B line there was a man with an axe once. I said, "Your ticket, please." He had one.`); await m.shake(H, 'Get Mama away from them', { t: 6, d: 150, min: 25 }); await m.go('garage', 'Hide Mama at Tamaz\'s garage', { car: 1, r: 15 }); m.ditch('mama'); await m.say(`
mama: Misha. When you were seven, and Lyosha was four, you lost him in the metro. Do you remember? You didn't cry. You went round and round the whole Circle Line until you found him.
misha: He was eating ice cream with a policewoman.
mama: You're still going round. It's enough. Find the one that did it, and get off.`); m.leave('mama', m.W('garage').x, m.W('garage').z); } } ] },

{ id: 'poem', name: 'Night, Street, Streetlight', ru: 'Ночь, улица, фонарь', ch: 'Act III · The Dispatcher', at: 'home', pay: 0, call: `
rustam: He asked the third time.
misha: Where?
rustam: Where it was raining. Ustinsky Bridge. One o'clock. Bring whatever helps you.`, stages: [
  { at: 'home', hour: .7, weather: 'rain', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); await m.drive([1290, 620], 'Drive to the embankment by the bridge', `
misha: Lyosha, if you've got any advice, now's the time.
misha: You'd say, tell him a joke. You'd tell him the one about the taxi and the bear.
misha: I never understood the one about the bear.`, { r: 16 }); } },
  { at: [1290, 620], hour: 1, weather: 'rain', run: async m => { m.P.has.pistol = 1; if (m.P.ammo.pistol[1] < 72) m.gun('pistol', 72); const s = m.spots(m.P.x, m.P.z, 7, 12, 26), r = m.cast('rustam', s[0][0], s[0][1], 0, { hp: 420, acc: 1.1 }); await m.out('Get out and meet Rustam'); await m.go([r.x, r.z], 'Walk to Rustam', { r: 7, foot: 1 }); await m.scene(`
rustam: You came with the headlights on.
misha: I wanted you to see that it was me.
rustam: "You'll die, and start again from the beginning. It will repeat itself, as in the past. The icy ripple on the night canal. The drugstore, and the street, and the streetlight."
misha: Is that the end of it?
rustam: That's the end of it. He wrote it at thirty-two. I've been trying for years to find something hopeful in it. There's the streetlight.
rustam: Shoot well, Misha. Please don't make it long.`); r.team = 'foe'; r.hp0 = r.hp; m.A.arm(r, 'pistol'); m.blip(r, '#ff4d2e'); m.A.attack(r); m.arm('pistol'); const G = m.spots(m.P.x, m.P.z, 3, 18, 32); let called = 0; r.nokill = 1; m.T.objective('Beat Rustam. Use cover'); await m.until(() => { m.T.meter('Rustam', (r.hp - 90) / 330, 1); if (!called && r.hp < 260) { called = 1; m.bg(`rustam: Good. Again!`); const L = m.foes(G.slice(0, 2), { gun: 'pistol', hp: 60 }); m.alarm(L); } return r.hp < 95 || r.killed; }); m.T.meter(null); m.T.objective(null); for (const a of m.A.list.filter(a => a.team === 'foe' && a !== r)) m.A.remove(a); if (r.killed) { m.flags.rustam = 'dead'; await m.say(`misha: He could have hit me. Ten times. He wasn't even aiming.`); return; } r.team = 'npc'; m.A.disarm(r); m.A.stand(r); m.P.gun = null; await m.go([r.x, r.z], 'Go to Rustam', { r: 3, foot: 1 }); await m.scene(`
rustam: The third time. I've done what he asked. Now you.
misha: He asked you what time it was.
rustam: Yes.
misha: And he smiled.
rustam: I've thought about that every day.`); const q = await m.ask('Rustam killed your brother. He\'s on his knees in the rain', ['Shoot', 'Let him go']); m.flags.rustam = q ? 'spared' : 'dead'; if (q === 0) { m.audio.shot('pistol', 0, m.P); m.g.crowd.kill(r, m.P); await m.wait(3); await m.say(`
misha: It's one fourteen, Lyosha.
misha: I'm still working.`); } else { await m.scene(`
misha: Get up.
rustam: That isn't kind.
misha: No. It's not kind. You're going to remember him every day, for a very long time, and you'll tell somebody about it, out loud. In a room with a microphone.
rustam: And afterwards?
misha: Afterwards I'll drive you home. Six hundred and forty roubles.`); m.leave('rustam'); } } } ] },

{ id: 'truth', name: 'Say It Yourself', ru: 'Скажи сам', ch: 'Act III · The Dispatcher', at: 'garage', pay: 0, call: `
tamaz: I've dried out your brother's cassette. The last side. I haven't listened to it. I've made tea, and I've gone outside to look at a wall.`, stages: [
  { at: 'garage', hour: 4.6, weather: 'clear', run: async m => { const Q = await m.enter('garage', 'Listen to the last cassette', () => { }); const p = m.inR(Q, -1.4, 3.8); await m.use(p[0], p[1], 'Sit down with the cassette player', 'Press play', { r: 2 }); await m.say(`
lyosha: Side B. If you got this far, you've found the number. It's the kilometres, Misha! The kilometres! And it's the date! Do you know how long I had to drive in circles to get it to stop there? I drove round the Garden Ring nine times! And then I pulled the cable out, so that it'd stay.
lyosha: So. There are three things that you can do with it. You can give it back, and he'll make you rich, and you'll be the best-dressed bastard on the Ring. You can give it to the law, and maybe there'll be a trial, and maybe there'll be a fire in the archive. Or you can press Belsky's button, and nobody will ever know who to thank.
lyosha: I'm not telling you which. I'd press it. But I'm the one that bought a Volga.
lyosha: They've just called me. A delivery, on the bridge. It's a funny time for a delivery. If it goes wrong... Misha, you were right about the car. It's got no heater, and the seat's broken, and I've never loved anything so much in my life.
lyosha: And I wanted to tell you... No. I'll tell you myself.
misha: Tell me now.
lyosha: Oh, stop it. You know. You've always known. Call me in the morning.`); await m.wait(2); await m.say(`
misha: Good morning, Lyosha.`); m.free(); } },
  { at: 'garage', run: async m => { m.cast('tamaz', ...m.at('garage', 3, 1)); await m.go('garage', 'Go outside to Tamaz', { r: 4.5, stop: () => !m.g.rooms.inside && Math.hypot(m.P.x - m.T.cast.tamaz.x, m.P.z - m.T.cast.tamaz.z) < 3 }); await m.scene(`
tamaz: It's a good wall. I've been thinking of painting it.
misha: He drove round the Ring nine times.
tamaz: On my petrol! I wondered where it had gone!
misha: Savin's got three warehouses. All the paper originals are there. Even if the book opens, he can write it again from the paper.
tamaz: So?
misha: So first we burn the paper. And then I'll decide.
tamaz: Misha, I'm sixty-one years old. I've got a bad knee, and high blood pressure. What time do we start?`); m.leave('tamaz', m.W('garage').x, m.W('garage').z); } } ] },
];

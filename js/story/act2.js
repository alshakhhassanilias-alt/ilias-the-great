// Act II. Number Nine
export const ACT2 = [
{ id: 'collect', name: 'Collection Day', ru: 'День сбора', ch: 'Act II · Number Nine', at: 'garage', pay: 12000, call: `
vera: Three addresses today, Nine. They all owe money. Go and collect it.
misha: And if they haven't got it?
vera: They never have it.`, stages: [
  { at: 'garage', hour: 10, weather: 'clear', run: async m => { m.flags.mercy = 0; await m.getIn(m.taxi(), 'Get in your taxi'); await m.go('flowers', 'First debtor: the florist', { car: 1, r: 14 }); await m.enter('flowers', 'Go in and collect twenty thousand', Q => { m.into(Q, 'florist', 0, 3, 0); }); await m.scene(`
florist: Hi! We're open. Are you looking for something?
misha: I'm from Koltso.
florist: Oh. [sigh] You're new. The last one used to pay for me.
misha: He did what?
florist: He'd put in his own money. Then he'd take one tulip and go.
florist: I've got eight thousand. My fridge died on Sunday. If you take it, I can't fix it, and I lose everything in here.`); const q = await m.ask('She owes 20,000 and has 8,000', ['Take the 8,000', 'Pay the 20,000 yourself']); if (q) { m.money(-Math.min(20000, m.P.money)); m.flags.mercy++; await m.say(`
misha: You paid. All twenty. If anyone asks, you paid.
florist: What? Why would you do that?
misha: Just give me a tulip.`); } else { m.money(8000); await m.say(`
misha: I'll take the eight. I'm sorry.
florist: Yeah. Everybody's sorry.`); } m.free(); } },
  { at: 'flowers', car: 1, run: async m => { await m.go('tailor', 'Second debtor: the tailor', { car: 1, r: 14 }); await m.enter('tailor', 'Go in and collect', Q => { m.into(Q, 'tailor', 0, 3, 0); }); await m.scene(`
tailor: Come in, come in! Oh dear. Who sold you that jacket?
misha: I'm from Koltso. You owe sixty thousand.
tailor: I borrowed ten! For buttons! I've been paying for four years, and it's sixty! How is it sixty?
misha: I don't know.
tailor: No. Nobody ever knows. I asked your boss, he said it's compound.`); const q = await m.ask('The tailor borrowed ten thousand and has paid it back many times over', ['Press him: "Sixty thousand. Now."', 'Tell the Dispatcher that nobody was home']); if (q) { m.flags.mercy++; m.audio.ring(); await m.wait(1); await m.say(`misha: The tailor's not in.`, { phone: 1 }); await m.say(`
vera: His phone's in the shop, Nine. Right next to yours.
misha: He must have left it there.
vera: Okay. Not in. I'll write that down.`, { phone: 1 }); await m.say(`tailor: Thank you. Come back on Thursday, I'll fix that jacket. No charge. Please, it hurts me to look at it.`); } else { m.money(12000); await m.say(`
tailor: Here. Twelve. That was my rent.
misha: It's just a job.
tailor: That's what they all say. Get out of my shop.`); } m.free(); } },
  { at: 'tailor', car: 1, run: async m => { await m.go('widow', 'Third debtor: flat forty', { car: 1, r: 14 }); await m.enter('widow', 'Go up to flat forty', Q => { m.into(Q, 'widow', .3, 3.2, 0); }); await m.scene(`
widow: I know you. You were in the car that night. Downstairs, with the engine running.
misha: I was just the driver.
widow: My husband thought it was the doctor. That's why he opened the door.
misha: I didn't know. I swear, I didn't know.
widow: You looked up. I was at the window. I saw you look up.
widow: They've put the debt in my name now. I didn't know they could do that.
misha: How much is it?
widow: Does it matter?`); const q = await m.ask('She holds out an envelope with her savings', ['Take the envelope', 'Leave it on the table']); if (q) { m.flags.mercy++; await m.say(`
misha: Put that away. If anybody comes here, you call me. Not them. Me.
widow: What's your name?
misha: Misha.
widow: Okay, Misha.`); } else { m.money(15000); await m.say(`
misha: I'm sorry.
widow: Just go.`); } m.free(); await m.getIn(m.taxi(), 'Go back to the taxi'); m.audio.ring(); await m.wait(1.2); await m.say(`vera: That's all three. How are you?`, { phone: 1 }); await m.say(`
misha: Does the company want to know?
vera: No. I do.`, { phone: 1 }); } } ] },

{ id: 'doctor', name: 'Red Light, Green Light', ru: 'На красный', ch: 'Act II · Number Nine', at: 'cafe', pay: 15000, call: `
kostya: Misha! It's bad, it's really bad! I'm at the cafe with Seven, he's been stabbed! There's blood everywhere!`, stages: [
  { at: 'cafe', hour: 23, weather: 'rain', run: async m => { m.cast('kostya', ...m.at('cafe', 4, 1)); m.cast('seven', ...m.at('cafe', 4, 0), { }); m.A.play(m.T.cast.seven, 'm_limp' in m.g.chars.clips ? null : null); await m.go('cafe', 'Get to Kostya at the cafe, fast', { car: 1, r: 14 }); await m.ride('seven', 'Get Seven into the car'); await m.ride('kostya', 'Wait for Kostya'); } },
  { at: 'cafe', car: 1, run: async m => { m.aboard('seven', 'kostya'); let blood = 1, v = m.P.veh, hp = v.hp; m.task(dt => { if (!m.P.veh) return; blood -= dt / 260; if (v.hp < hp - .004) { blood -= (hp - v.hp) * .9; } hp = v.hp; m.T.meter('Seven\'s pulse', blood, blood < .4); if (blood <= 0) { m.T.lost('Seven didn\'t make it'); return false; } }); m.heat(1, {}); await m.drive('clinic', 'Get Seven to the night clinic. Don\'t hit anything', `
kostya: Keep him talking! You have to keep them talking, right?
misha: Hey! Seven! What's your real name?
seven: [groan] Seven.
kostya: Oh my God, he's brain-dead.
seven: [chuckle] I'm messing with you, kid. It's Pavel.
misha: Who did this to you, Pavel?
seven: Some guy. He owed less than I do. He's got two little girls and a kitchen knife. I'd have done the same.
kostya: Don't die, okay? Please don't die.
seven: How much do you owe, kid?
kostya: Three hundred and forty thousand.
seven: I owed two hundred. That was eleven years ago.
kostya: That's not funny.
seven: No.`, { r: 16 }); m.T.tasks = []; m.T.meter(null); const p = m.at('clinic', 2, .6); m.cast('doctor', ...p); m.ditch('seven'); m.ditch('kostya'); await m.scene(`
doctor: What happened to him?
misha: He fell.
doctor: On a knife. Three times. Right.
doctor: Do I write this down, or do you want to pay cash?
misha: Cash.
doctor: Then you were never here. Out of my way.`); m.money(-3000); m.leave('seven', m.W('clinic').x, m.W('clinic').z); m.leave('doctor', m.W('clinic').x, m.W('clinic').z); await m.scene(`
kostya: Eleven years, Misha. I'll be thirty.
misha: You won't be here for eleven years.
kostya: No. I won't. I've got a plan.
misha: Kostya, no. No plans.`); m.leave('kostya'); } } ] },

{ id: 'freight', name: 'Night Freight', ru: 'Ночной груз', ch: 'Act II · Number Nine', at: 'store1', pay: 40000, call: `
vera: You're driving a truck tonight. You'll be with Rustam. Be careful with him, Nine.`, stages: [
  { at: 'store1', hour: 1.2, weather: 'fog', run: async m => { m.cast('rustam', ...m.at('store1', 4, 1)); const w = m.W('store1'); await m.go('store1', 'Meet Rustam at the northern warehouse', { r: 5, foot: 1 }); await m.scene(`
rustam: You're late.
misha: By two minutes. What's in the truck?
rustam: Paper. Savin bought a dead bank. That's everybody who owed it money.
rustam: Some people on the road want it too. Can you shoot?
misha: In the army I worked in the kitchen.
rustam: [chuckle] Take this. Don't point it at me.`); m.gun('pistol', 60); await m.say(`rustam: Two to take it out. Right button to aim. Breathe.`); } },
  { at: 'store1', run: async m => { const w = m.W('store1'), v = m.car('truck', w.x + w.nx * 18, w.z + w.nz * 18, { kerb: 1, hp: 1 }); await m.getIn(v, 'Get in the lorry'); const r = m.cast('rustam'); r.gun || m.A.arm(r, 'pistol'); r.team = 'ally'; m.keep(r, 'Rustam was killed'); m.A.seat(r, v, 1); m.failIf(() => v.hp < .15 && 'The lorry was destroyed'); m.failIf(() => m.P.veh !== v && Math.hypot(v.x - m.P.x, v.z - m.P.z) > 120 && 'You abandoned the lorry'); m.bg(`
misha: You said I drove you once.
rustam: Yes.
misha: Where from?
rustam: Watch the road.`); await m.go([-650, -1950], 'Take the lorry to the customs depot', { car: 1, r: 60, fast: 1 }); const H = m.hunters(2, { k: 'suv', gun: 'pistol', d: 70, lim: 27, acc: 1.7, paint: [.3, .3, .32] }); m.bg(`
rustam: Two cars, coming up behind.
misha: What do I do?
rustam: You're in a truck. Use it.`); await m.shake(H, 'Shake off the hijackers: ram them, or let Rustam shoot', { t: 8, d: 130, min: 45 }); await m.drive('rival', 'Take the lorry to the customs depot', `
rustam: You kept your eyes open. Most people don't, the first time.
misha: I wanted to close them.
rustam: Good. Don't lose that.`, { r: 18 }); } },
  { at: 'rival', run: async m => { const r = m.cast('rustam', ...m.at('rival', 5, 2)); m.A.unseat(r); r.team = 'ally'; if (!r.gun) m.A.arm(r, 'pistol'); m.keep(r, 'Rustam was killed'); await m.out('Get out'); await m.say(`
rustam: It's too quiet. Where is everybody?
rustam: Get down!`); const c = m.at('rival', 9, 0), S = m.spots(c[0], c[1], 9, 14, 30); const L = m.foes(S.slice(0, 5), { gun: 'pistol', hp: 75 }); m.alarm(L); await m.kill(L, 'It\'s an ambush. Take cover and shoot back'); const M = m.foes(S.slice(5), { gun: 'pistol', hp: 85 }); m.alarm(M); m.bg(`rustam: More of them! On the left!`); await m.kill(M, 'Second group'); await m.scene(`
rustam: Is that your blood?
misha: No. I don't think so.
rustam: Go home. Wash. You'll sleep fine.
misha: I won't.
rustam: You will. That's what's going to scare you.`); m.leave('rustam'); } } ] },

{ id: 'orbita', name: 'Club Orbita', ru: 'Клуб «Орбита»', ch: 'Act II · Number Nine', at: 'club', pay: 25000, call: `
vera: There's a nightclub owner called Boris. He owes us eleven million, and he says he's already paid. Go and find out.`, stages: [
  { at: 'club', hour: 23.6, weather: 'clear', run: async m => { let g; await m.enter('club', 'Go into Club Orbita', Q => { m.into(Q, 'borya', 1.6, 5, 0); m.crowd(Q, 7); }); await m.scene(`
borya: Hey, hey! Welcome to Orbita! You want a table?
misha: I'm from Koltso.
borya: What? No, you're not. The Koltso guy was here an hour ago! I gave him two bags of cash!
misha: What guy?
borya: Leather coat, big ears! He gave me a receipt! Look, he signed it with a little heart!
misha: Boris. You got robbed.
borya: No. No, no, no. Wait, he's still here! He's at the bar!`); m.free(); } },
  { at: 'club', run: async m => { let L; const Q = await m.enter('club', 'Find the impostor in the club', Q => { m.into(Q, 'borya', 1.6, 5, 0); const s = [[-2.2, 6.4], [-.6, 7], [.9, 7.4]]; L = s.map(([u, v], i) => m.into(Q, 'x' + i, u, v, 0, { id: ['male-adult-02', 'male-adult-12', 'male-adult-20'][i], up: [.2, .13, .1, .95] })); }); await m.say(`
misha: Nice coat. Where's the money?
borya: That's him! That's the guy!`); for (const a of L) { a.team = 'foe'; a.hp = 60; } m.A.go(L[0], m.W('club').x + m.W('club').nx * 20, m.W('club').z + m.W('club').nz * 20, { run: 1 }); await m.brawl(L.slice(1), 'Fight his friends'); m.free(); } },
  { at: 'club', run: async m => { const w = m.W('club'), v = m.car('coupe', w.x + w.nx * 14, w.z + w.nz * 14, { kerb: 1, paint: [.7, .45, .02], hp: .9 }), a = m.A.add('male-adult-02', v.x, v.z, 0, { near: 1, up: [.2, .13, .1, .95] }); m.A.seat(a, v, 0); await m.getIn(m.taxi(), 'He\'s got a car. Get in yours'); m.bg(`
borya: Don't let him get away! My money's in there!
misha: Boris, get out of the way!`); await m.chase(v, 'Stop the yellow coupe: ram it until it gives up', { lim: 25, hp: .85 }); if (a.seat) m.A.unseat(a); await m.go([v.x, v.z], 'Take the bags', { r: 7, foot: 1 }); await m.say(`
misha: Give me the bags. Hey. Hey, are you crying?
misha: Come on, man. Don't cry. You signed it with a heart, what did you expect?`); m.flags.borya = await m.ask('Eleven million roubles in two sports bags', ['Return them to Koltso', 'Tell Koltso that one bag was already gone']); m.audio.ring(); await m.wait(1); if (m.flags.borya) { m.money(90000); await m.say(`misha: There was only one bag. He must have spent the other one.`, { phone: 1 }); await m.say(`
vera: He spent six million in an hour.
misha: It's an expensive club.
vera: I can only be this bad at maths so many times, Nine.`, { phone: 1 }); } else await m.say(`
vera: Both bags. Savin will be happy.
misha: And Boris?
vera: He's paid up. He's one of the lucky ones.`, { phone: 1 }); } } ] },

{ id: 'distance', name: 'A Safe Distance', ru: 'На расстоянии', ch: 'Act II · Number Nine', at: 'cafe', pay: 15000, call: `
vera: This one's quiet. Number Six keeps calling someone from a phone box. Savin wants to know who.
misha: You want me to spy on one of us.
vera: I don't want it. He does.`, stages: [
  { at: 'cafe', hour: 16.6, weather: 'cloudy', run: async m => { const s = m.at('cafe', 9, 3), b = m.W('bank'), path = m.trek(s[0], s[1], b.x, b.z, 8); m.cast('nina', s[0], s[1], 0); const a = m.T.cast.nina; m.A.face(a, null); await m.go([s[0], s[1]], 'Find Number Six near the cafe', { r: 15 }); await m.out('Get out of the car'); await m.say(`misha: That's her. Beige coat. Okay. Not too close.`); await m.overhear(a, path, 'Follow her and listen. When she turns round, stand still', `
nina: It's me. I've got four minutes.
arkady: You always say that.
nina: Did you take your pills?
arkady: Yes, I took my pills.
nina: All of them?
arkady: Most of them. [chuckle] I'm in Tula. I can see the gingerbread factory from here. I can smell it.
nina: Don't you dare.
arkady: It's our anniversary on Sunday.
nina: I know. Twenty-seven years.
arkady: I could drive through the night. I could be there by six.
nina: They check your mileage, Arkasha. You know they do.
arkady: Yeah. I know.
nina: Just stay on the line for a bit. You don't have to say anything.
nina: There's a man behind me. He's been looking at the same shop window for ages.
arkady: Nina, hang up.
nina: No. I don't think he's a bad one.`, {}); a.look = m.P; m.A.stand(a); await m.go([a.x, a.z], 'She\'s stopped. Go up to her', { r: 2.6, foot: 1 }); await m.scene(`
nina: You can come out. You're not very good at this.
misha: I'm sorry.
nina: I'm Six. My husband's Five. We borrowed money for a kitchen.
misha: And they split you up?
nina: Someone makes sure our shifts never match. Somebody sits at a desk and does that. For two years.
nina: So what are you going to tell them?`); const q = await m.ask('Nina is calling her husband, which isn\'t allowed', ['Tell the Dispatcher the truth', 'Tell the Dispatcher that she was calling the weather']); m.flags.six = q; m.audio.ring(); await m.wait(1.2); if (q) await m.say(`
misha: She's calling the weather line.
vera: For four minutes?
misha: She's worried about the weather.
vera: Okay. The weather. Thank you, Nine. Really.`, { phone: 1 }); else await m.say(`
misha: It's her husband. Number Five. They talk about his pills.
vera: Now I have to write that down.
misha: You asked me.
vera: I know I did. I was hoping you'd lie.`, { phone: 1 }); m.leave('nina'); await m.wait(1); await m.say(q ? `misha: Two years. Just so they can't have dinner together.` : `misha: I just told the truth. So why do I feel sick?`); } } ] },

{ id: 'locker', name: 'Locker 640', ru: 'Ячейка 640', ch: 'Act II · Number Nine', at: 'mama', pay: 0, call: `
mama: Misha, I was going through Lyosha's boots. There's a key in here. It's got a number on it.
misha: Don't touch anything. I'm coming.`, stages: [
  { at: 'mama', hour: 17, weather: 'rain', run: async m => { await m.enter('mama', 'Go to Mama\'s', Q => { m.sitIn(Q, 'mama'); }); await m.scene(`
mama: Here. Six forty. I think it's from the lockers at the station.
misha: Did you tell anyone?
mama: Who would I tell?
mama: He had these boots fixed in October, Misha. New soles. Why would you fix your boots if you were going to...
misha: You wouldn't, Mama. You wouldn't.`); m.free(); await m.getIn(m.taxi(), 'Get in the taxi'); await m.go('locker', 'Drive to the lockers at Kursky Station', { car: 1, r: 14 }); } },
  { at: 'locker', run: async m => { const Q = await m.enter('locker', 'Find locker 640', () => { }); const p = m.inR(Q, 1.6, 4); await m.use(p[0], p[1], 'Open locker 640', 'Use the key'); await m.scene(`
misha: A tape player. Where did he even find one of these?
lyosha: Testing, testing. Is it on? [laugh] It works! Okay. Hi, Misha. I hope it's you.
lyosha: So, I lied. It isn't deliveries. I'm a courier for Koltso. I borrowed money for Mama's surgery, and I didn't tell you, because you'd have sold the car.
lyosha: They've got a list of everyone who owes them. Forty-one thousand people, on one phone. There's no copy. If it goes, everybody's free.
lyosha: So I changed the code. [chuckle] They can't open it. They don't even know yet.
lyosha: If they find out, I'm in trouble. The woman on the phone tried to warn me. She's not as bad as she sounds. Anyway. Look after Mama. You're better at that than me.
misha: You idiot. You could have just told me.`); m.free(); } },
  { at: 'locker', run: async m => { m.audio.ring(); await m.wait(1.2); m.bg(`
vera: Nine. Two of Rustam's men just walked into the station. Leave the car, and walk out the other way.
misha: Why are you helping me?
vera: Walk. Don't run. They'll look at anyone who runs.`, { phone: 1 }); const w = m.W('locker'), S = m.spots(w.x + w.nx * 12, w.z + w.nz * 12, 4, 22, 45), L = S.map(([x, z], i) => { const a = m.A.add(['male-adult-08', 'male-adult-20', 'male-adult-12', 'male-adult-05'][i], x, z, m.R() * 6, { team: 'foe', near: 1, hp: 80, gun: 'pistol', up: [.12, .12, .14, .9] }); a.alert = 0; a.quiet = 1; a.gun.hide = 1; m.blip(a, '#ff4d2e'); const P2 = m.spots(x, z, 3, 8, 24); a.path = [[x, z], ...P2]; return a; }); const stop = m.sneak(L, { d: 15, cb: () => { m.bg(`misha: Damn it. They saw me!`); m.alarm(L); } }); const k = m.A.road(w.x - 190, w.z - 120) || { x: w.x - 150, z: w.z - 100 }; await m.go([k.x, k.z], 'Get away on foot without being noticed', { r: 6 }); stop(); for (const a of L) if (!a.killed) m.A.remove(a); await m.say(`
misha: I'm out. Hello?
misha: She hung up. She tried to warn Lyosha, and now she's warning me.`); } } ] },

{ id: 'books', name: 'The Second Life of Books', ru: 'Букинист', ch: 'Act II · Number Nine', at: 'books', pay: 0, call: `
tamaz: I asked around about that phone. There's a guy on the Arbat, sells old books. They call him the Professor. If anyone can open it, he can.`, stages: [
  { at: 'books', hour: 16, weather: 'cloudy', run: async m => { let L; await m.enter('books', 'Visit the Professor on the Arbat', Q => { m.into(Q, 'professor', .4, 3.4, 0); }); await m.scene(`
professor: We're closed. Oh. Did Tamaz send you?
misha: He said you could open this.
professor: Well, well. So it came back.
misha: You've seen it before?
professor: Your brother sat in that very chair. No, I can't open it. It takes a code, six digits. Three wrong guesses, and it wipes itself.
misha: He didn't tell you the code?
professor: He just laughed. He said it was somewhere everyone could see it. And that it was a bit bigger every day.
misha: Bigger every day? What does that mean?
professor: I've been thinking about it for months. Shh. Did you hear that?`); m.audio.knock(); const Q = m.g.rooms.cur; await m.say(`
professor: Police. At this hour, they're not the honest kind. There's a back door, behind Dostoevsky. Go, go!`); await m.warp([m.W('books').x - m.W('books').nx * 38, m.W('books').z - m.W('books').nz * 38], {}); m.free(); } },
  { at: 'books', run: async m => { m.heat(2, {}); m.bg(`misha: Behind Dostoevsky. Okay. Sure.`); await m.escape('Lose the police on foot or by car'); m.audio.ring(); await m.wait(1); await m.say(`
professor: Did you get away? They took my kettle, the pigs.
misha: Are you all right?
professor: Fine, fine. Listen, I remembered something. Your brother asked me what a car's worth after it's been in a river.
misha: What did you say?
professor: I said, that depends how long you leave it there.`, { phone: 1 }); } } ] },

{ id: 'cleaner', name: 'Nobody Looks at Cleaners', ru: 'Уборщик', ch: 'Act II · Number Nine', at: 'koltso', pay: 0, call: `
tamaz: I know a guy who cleans offices. Tonight he's cleaning Koltso. Only he's sick. So you're cleaning Koltso.
misha: Tamaz, no.
tamaz: There's a safe behind Savin's desk. He dusts it every week. Come on, nobody ever looks at a cleaner.`, stages: [
  { at: 'koltso', hour: 22.6, weather: 'rain', run: async m => { m.be('misha'); m.P.a.up = [.1, .17, .3, .96]; m.P.a.lo = [.1, .15, .26, .96]; m.P.gun = null; let g; const Q = await m.enter('koltso', 'Go in through the front door, like a cleaner', Q => { g = m.into(Q, 'guard', 1.4, 2.4, 3); }); await m.scene(`
guard: You're not Valera.
misha: He's sick. I'm filling in.
guard: What's your name?
misha: Um. Also Valera.
guard: [chuckle] Right. Floors first, then the boss's office. If he comes in, don't talk to him.`); const w = m.W('koltso'); m.A.go(g, w.x + w.nx * 3, w.z + w.nz * 3, { r: 1 }); let p = m.inR(Q, -2.4, 3); await m.use(p[0], p[1], 'Mop the floor', 'Mop', { r: 1.7 }); await m.wait(1); await m.say(`misha: Okay. Mopping. I can mop.`); p = m.inR(Q, 2.4, 5); await m.use(p[0], p[1], 'Mop by the window', 'Mop', { r: 1.7 }); await m.wait(.8); p = m.inR(Q, 1, Q.dp - .9); await m.use(p[0], p[1], 'Find the safe behind the desk', 'Look behind the panel', { r: 2 }); await m.dial(3, 'Listen to the lock, and stop on the click'); await m.say(`
misha: Got it. We're in.
misha: Files. They've all got numbers. Nine.
misha: Orlov, Alexei. Loan for surgery. Three hundred thousand. They told Mama four million!
misha: There's a photo of me. I'm asleep in the taxi. Who took this?
misha: Number Nine, closed. Ninth of October, ten past eleven at night.
misha: No, that's wrong. He called Dasha at one. He was alive at one. They'd already closed his file.`); m.audio.knock(); await m.wait(.8); m.flags.folder = 1; const gl = m.cast('gleb', w.x + w.nx * 1.5, w.z + w.nz * 1.5), ru = m.cast('rustam', w.x + w.nx * 2.6, w.z + w.nz * 2.6), e = m.inR(Q, .3, 3.2), f = m.inR(Q, -.8, 2); m.T.objective('Somebody\'s coming. Pick up the mop, and look at the floor'); gl.x = e[0]; gl.z = e[1]; gl.y = Q.y; ru.x = f[0]; ru.z = f[1]; ru.y = Q.y; m.A.face(gl, ru); m.A.face(ru, gl); await m.wait(1.6); m.T.objective(null); await m.scene(`
gleb: So I told him, if you want marble, go and work in a bank.
rustam: There's someone here.
gleb: It's the cleaner, Rustam. Relax. How's our new Nine doing?
rustam: He's good. He's quiet.
gleb: The last one was good too. Keep an eye on him.
gleb: You missed a bit. There, by the door.
gleb: You know, I used to do this. Mop and bucket. You'd be amazed what people say in front of you.
gleb: Good man. Turn the lights off when you go.`); await m.say(`
misha: He talked to me for a whole minute.
misha: He's got my photo in his safe, and he didn't even look at my face.`); m.free(); } },
  { at: 'koltso', run: async m => { m.be('misha'); m.P.a.up = [.1, .17, .3, .96]; m.P.a.lo = [.1, .15, .26, .96]; const w = m.W('koltso'); m.A.behind; const c = m.at('koltso', 8, 0), L = m.spots(c[0], c[1], 3, 4, 16).map(([x, z]) => { const a = m.A.add('security-male-01', x, z, m.R() * 6, { near: 1 }); a.path = [[x, z], ...m.spots(c[0], c[1], 2, 4, 20)]; return a; }); m.task(() => { if (m.P.v > 4.6 && L.some(a => Math.hypot(a.x - m.P.x, a.z - m.P.z) < 30)) { m.T.lost('Cleaners don\'t run'); return false; } }); m.task(dt => { for (const a of L) if (!a.cmd) { a.pw = (a.pw || 1) - dt; if (a.pw < 0) { a.pw = 3; a.pi = ((a.pi || 0) + 1) % a.path.length; m.A.go(a, ...a.path[a.pi]); } } }); m.bg(`guard: Night, Valera.`); const r = m.A.road(w.x + w.nz * 90, w.z - w.nx * 90) || { x: w.x + 80, z: w.z }; await m.go([r.x, r.z], 'Walk away with the folder. Don\'t run', { r: 6, foot: 1 }); m.audio.ring(); await m.wait(1.4); await m.say(`
vera: Nine. You're not working tonight. So why was your phone in Savin's office?
misha: Who stamps the files? Who puts the time on them?
vera: He does. Why?
misha: It says ten past eleven. When did you send my brother to that bridge?
vera: Five past one.
misha: So he was already dead to them. When you called him.
vera: Oh God. Don't. Please. Just go home.`, { phone: 1 }); } } ] },

{ id: 'race', name: 'Once Around', ru: 'Один круг', ch: 'Act II · Number Nine', at: 'kostya', pay: 60000, call: `
kostya: Misha! Remember my plan? Don't hang up! It's a race! First prize is three hundred and forty thousand! That's exactly what I owe!
misha: Kostya, I drive a taxi.
kostya: You're the best driver I know! Please. Please, please, please.`, stages: [
  { at: 'kostya', hour: 2.5, weather: 'wet', run: async m => { m.cast('kostya', ...m.at('kostya', 3, 1)); m.cast('racer', ...m.at('kostya', 5, -1)); await m.go('kostya', 'Meet Kostya', { r: 4.5, foot: 1 }); await m.scene(`
kostya: This is him! This is Misha!
racer: He came in a taxi. [laugh]
misha: Hi. What happens if we lose?
kostya: Um. I wash their cars. For a year. And they get the scooter.
misha: Kostya!
racer: Three quarters of the Ring. First one there wins. Take my spare, granddad, you're not racing in that.`); } },
  { at: 'kostya', run: async m => { const w = m.W('kostya'), s = m.A.road(w.x + 60, w.z - 200, { r: 400 }), v = m.car('coupe', s.x, s.z, { kerb: 1, paint: [.02, .12, .5] }); await m.getIn(v, 'Get in the blue coupe'); m.aboardIn(v, 'kostya'); v.hp = 1; m.failIf(() => v.hp < .12 && 'The car is finished'); const R = [['super', [.75, .02, .02], 27], ['mazda', [.8, .8, .82], 25], ['coupe', [.02, .02, .02], 26]].map(([k, p, lim], i) => { const q = m.A.road(s.x + (i - 1) * 9, s.z + 14 + i * 8) || s, c = m.car(k, q.x, q.z, { paint: p }); c.lim = lim; const d = m.A.add(['male-adult-09', 'male-adult-16', 'male-adult-20'][i], c.x, c.z, 0, { near: 1 }); m.A.seat(d, c, 0); m.blip(c, '#9fc3ff'); return c; }); for (const n of ['three', 'two', 'one']) { m.T.big(n === 'three' ? '3' : n === 'two' ? '2' : '1'); m.audio.ui(1); await m.wait(1); } m.T.big('GO'); m.audio.ui(2); m.bg(`
kostya: Go! Go, go, go!
misha: Put your belt on!
kostya: It's stuck! It's fine! Look out, on the right!
misha: I see him!
kostya: Oh my God, this is the best night of my life!`); await m.race(m.RING, R, 'Win the race. Follow the route on the map'); m.bg(`
kostya: [laugh] We won! We actually won! I'm free! Misha, I'm free!`); await m.stopped(); m.money(280000); await m.say(`
misha: Take it. All of it. Pay them first thing tomorrow, and get a receipt.
kostya: Nobody's ever... [sniff] Thank you. I mean it.
misha: Go home, Kostya.
kostya: I'm going to be so boring now. You'll see.`); m.ditch('kostya'); m.leave('kostya'); await m.wait(3); } } ] },

{ id: 'wet', name: 'A Man on the List', ru: 'Человек из списка', ch: 'Act II · Number Nine', at: 'bar', pay: 20000, call: `
vera: Rustam needs a driver tonight. Nine... no. It doesn't matter.
misha: What?
vera: Take a coat. It's raining.`, stages: [
  { at: 'bar', hour: 22.4, weather: 'rain', run: async m => { m.cast('rustam', ...m.at('bar', 4, 0)); await m.getIn(m.taxi(), 'Get in your taxi'); await m.ride('rustam', 'Pick up Rustam'); await m.drive('oldclub', 'Drive to Bar Yakor in the west', `
rustam: Bar Yakor. Take your time.
misha: Who's there?
rustam: A clerk. He copied some names, and he's trying to sell them.
misha: So what are you going to do?
rustam: Talk to him. Wait in the car. If anyone comes out, you follow them.`, { r: 14 }); const a = m.ditch('rustam'); m.leave('rustam', m.W('oldclub').x, m.W('oldclub').z); await m.wait(1.5); } },
  { at: 'oldclub', car: 1, run: async m => { await m.say(`misha: Here I am again. Engine running.`); const q = await m.ask('Rustam went in by the front. You\'ve got a minute', ['Go round the back and warn the clerk', 'Stay in the car']); m.flags.clerk = q === 0; if (q === 1) { await m.wait(3); m.audio.shot('pistol', 0, { x: m.W('oldclub').x, y: m.P.y, z: m.W('oldclub').z }); await m.wait(2); const r = m.cast('rustam', ...m.at('oldclub', 2, 0)); await m.ride('rustam', 'Pick Rustam up'); await m.say(`
rustam: Wrong man. The clerk's not here. The barman told me where he lives.
misha: I heard a shot.
rustam: Yes.`); return; } const p = m.at('oldclub', 3, 5), c = m.cast('tailorman', p[0], p[1], p[2], { id: 'male-adult-14', name: 'Clerk' }); await m.go([p[0], p[1]], 'Warn the clerk by the side wall', { r: 3, foot: 1, time: 45, late: 'Rustam found him first' }); m.bg(`
misha: Hey! You're the clerk, right? Don't go home. They're waiting for you. Get to a station, get on a train, any train!
misha: Go! Now!`); await m.wait(4); const v = m.taxi(); m.A.go(c, v.x + 2, v.z, { run: 1, r: 2 }); await m.getIn(v, 'Get him away from here'); m.A.unseat(c); m.A.seat(c, v, 2); const H = m.hunters(1, { k: 'gwagon', d: 60, gun: 'pistol', lim: 31 }); await m.shake(H, 'Lose Rustam\'s men', { t: 8, d: 140, min: 25 }); const a = m.ditch('tailorman'); m.leave('tailorman'); await m.say(`misha: Keep your head down! Don't call anyone!`); } },
  { at: 'oldclub', car: 1, run: async m => { m.audio.ring(); await m.wait(1.5); await m.say(m.flags.clerk ? `
rustam: He was gone. The back door was open.
misha: Maybe somebody warned him.
rustam: Maybe. I heard a car. It had a tick in the engine, like yours.
misha: Lots of old cars around.
rustam: That's true. I won't tell Savin. I'm just telling you that I know.` : `
vera: He got on a train. I thought you'd want to know.
misha: I don't know what you're talking about.
vera: No. Me neither. Goodnight, Nine.`, { phone: 1 }); await m.go('home', 'Drive home', { car: 1, r: 14 }); } } ] },

{ id: 'forty', name: 'Not Below Forty', ru: 'Не ниже сорока', ch: 'Act II · Number Nine', at: 'kostya', pay: 0, call: `
kostya: Misha, can you give me a ride? I've got a heavy bag. It's for a class.
misha: What class?
kostya: Nothing! Forget I said that!`, stages: [
  { at: 'kostya', hour: 13.4, weather: 'clear', run: async m => { m.cast('kostya', ...m.at('kostya', 3, 1)); await m.getIn(m.taxi(), 'Get in your taxi'); await m.ride('kostya', 'Pick up Kostya'); await m.say(`
kostya: Hi! Careful with the bag, there's sharp stuff in there.
misha: What's that beeping?
kostya: That's not me. I think it's under your seat.`); m.audio.ring(); await m.wait(1.4); await m.say(`
hijacker: Hello, driver. Remember us? You ran two of our cars off the road.
misha: Who is this?
hijacker: There's a bomb under your seat. Go over forty, and it's live. Drop back under forty, and it goes off.
misha: You're lying.
hijacker: Get out of the car and see.`, { phone: 1 }); } },
  { at: 'kostya', car: 1, run: async m => { m.aboard('kostya'); let armed = 0; const stop = m.quick(11.1, { s: 9 + 5 * Math.min(3, m.T.fails || 0), on: () => armed = 1, why: 'The taxi blew up' }); m.g.police.off = 1; m.bg(`
kostya: Drive! Just drive!
misha: I'm driving!
kostya: Oh my God, there's a box! It's got a light on it!`); m.T.objective('Get above forty, and stay there'); await m.until(() => armed); let done = 0; const t = m.bg(`
kostya: Okay. Okay. I've got pliers.
misha: Why do you have pliers?
kostya: Don't worry about it! Don't slow down!
misha: I'm not slowing down!
kostya: There's a red wire, a blue one, and a... what is that, purple?
misha: Which one is it?
kostya: How should I know? Hold it steady!
misha: Have you ever done this before?
kostya: No! Well, on a tooth!
misha: On a what?
kostya: Shh. I need to concentrate. It's just like a tooth. You go in slowly, you don't yank.
misha: There's a tram coming!
kostya: Don't tell me that! Okay. Got it. On three. One. Two...
kostya: [gasp] It's out! It's out, the light's off!
misha: Can I stop?
kostya: Yes! I think so! Maybe!`); t.then(() => done = 1, () => done = 1); const R = [[900, -1850], [1900, -1350], [2380, -600], [2400, 250], [2080, 1080], [950, 1880], [-250, 2130], [-1450, 1830], [-2140, 650], [-1950, -700], [-1000, -1750], [300, -2150]]; for (let i = 0; !done; i++) await m.go(R[i % R.length], 'Keep moving! Don\'t drop below forty', { car: 1, r: 34, fast: 1, stop: () => done }); stop(); m.T.objective('Stop the car. If you dare'); await m.until(() => Math.hypot(m.P.veh?.vx || 0, m.P.veh?.vz || 0) < .8); m.T.objective(null); await m.wait(2.2); await m.say(`misha: Here goes.`); m.audio.ui(2.4); await m.wait(.5); m.audio.ui(2.4); await m.say(`
misha: It's still beeping! Kostya, it's still beeping!
kostya: Wait, that's my phone.
misha: I'm going to kill you.
kostya: [laugh] We're alive! Misha, we're alive!`); } },
  { at: 'kostya', car: 1, run: async m => { m.aboard('kostya'); const p = m.A.behind(45) || m.A.road(m.P.x + 40, m.P.z), v = m.car('buhanka', p.x, p.z, { exact: 1, yaw: p.yaw, paint: [.42, .44, .42], hp: .9 }); const h = m.aboardIn(v, 'hijacker', 0); await m.say(`
kostya: Hey, that grey van's gone past us twice.
misha: Yeah. I see him. Hold on.`); await m.chase(v, 'Ram the grey van until it stops', { lim: 23, hp: .8, meter: 'The van' }); m.A.unseat(h); m.A.play(h, 'm_crouch_idle'); await m.go([v.x, v.z], 'Talk to the man from the van', { r: 6, foot: 1 }); await m.scene(`
hijacker: [cough] Okay! Okay! It was just business!
misha: Who told you about the truck? Who told you I was driving?
hijacker: One of yours! He called me! He's got a number on his wrist, he's always saying "with respect"! That's all I know!
misha: One of ours.
kostya: And get that tooth looked at. No, seriously. Top left. It's infected.`); await m.say(`
misha: So what's the bag for?
kostya: What bag?
misha: Kostya. It's full of dentist's tools.
kostya: [sigh] I want to be a dentist, okay? Go on, laugh.
misha: I'm not laughing. You just saved my life with a pair of pliers.
kostya: I did, didn't I?`); } } ] },

{ id: 'heli', name: 'View from Above', ru: 'Вид сверху', ch: 'Act II · Number Nine', at: 'garage', pay: 35000, call: `
tamaz: Are you scared of heights?
misha: Yes.
tamaz: Too bad. My cousin flies tourists around in a helicopter. He can't come in today, and guess who booked a flight? Savin.`, stages: [
  { at: 'garage', hour: 17.8, weather: 'clear', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); await m.go([96, -290], 'Drive to the helicopter near Red Square', { r: 30, car: 1 }); } },
  { at: [60, -300], run: async m => { const v = m.car('heli', 96, -330, { exact: 1, yaw: 0 }); const p = [v.x + 5, v.z + 5]; m.cast('gleb', p[0], p[1], 0); m.cast('buyer', p[0] + 1.6, p[1] + .4, 0); await m.go([v.x + 6, v.z + 9], 'Meet your passengers at the helicopter', { r: 5, foot: 1 }); await m.scene(`
gleb: Mikhail? What are you doing here?
misha: The pilot's getting married. I'm filling in.
gleb: You can fly?
misha: Sure.
gleb: Mr Lang, this is one of my best people. Mikhail, take us round the city.`); await m.getIn(v, 'Get in the helicopter'); m.A.seat(m.cast('gleb'), v, 2); m.A.seat(m.cast('buyer'), v, 3); m.failIf(() => v.hp < .1 && 'The helicopter crashed'); m.bg(`
misha: Space is up. Control is down. Okay. How hard can it be?
buyer: So how many names?
gleb: Forty-one thousand. You see those windows down there? One in ten of them pays me.
buyer: And they always pay?
gleb: Always. They've got families.
buyer: Fine. And the code? I'm not buying a phone I can't open.
gleb: You'll have it when we sign.
misha: He doesn't have it. He's selling it, and he can't even open it.`); await m.fly([[-1390, -210, 95], [-2100, 420, 150], [-820, 600, 110]], 'Fly the tour: go through the marked points'); m.bg(`
buyer: So when do we sign?
gleb: The twenty-fourth. Restaurant Tsar. Bring the money.`); await m.fly([[96, -310, 8]], 'Land on Red Square', 16); await m.until(() => Math.hypot(m.P.veh?.vx || 0, m.P.veh?.vz || 0) < 3 || !m.P.veh); m.ditch('gleb'); m.ditch('buyer'); await m.out('Get out'); await m.say(`
gleb: Not bad, Mikhail. Your brother would've talked the whole way.
misha: Yeah. He would have.`); m.leave('gleb'); m.leave('buyer'); } } ] },

{ id: 'embers', name: 'Day and Night', ru: 'Круглосуточно', ch: 'Act II · Number Nine', at: 'flowers', pay: 0, call: `
florist: Hello? Is this the guy with the tulip? There's smoke in here. I can't get the door open, there's something against it!
misha: Get down on the floor! Put something wet over your mouth! I'm coming!`, stages: [
  { at: 'flowers', hour: 3.8, weather: 'clear', run: async m => { let F, off; const Q = await m.enter('flowers', 'The shop is on fire. Get in', Q => { const f = m.into(Q, 'florist', 1.4, Q.dp - 1.4, 0); f.cmd = { k: 'cower' }; F = [[-1.6, 2.6], [1.5, 3.4], [-.8, Q.dp - 2]].map(([u, v]) => { const [x, z] = m.inR(Q, u, v); return [x, Q.y, z]; }); off = m.blaze(F, 1.1); Q.dim = .5; }); m.g.audio.noise?.(m.g.audio.fx, 1.2, 900, 200, .4); let air = 1; const s = dt => { const n = F.filter(p => !p.out).length; air -= dt * (.009 + .009 * n); m.T.meter('Air', air, air < .4); if (air <= 0) { m.T.lost('You couldn\'t breathe'); return false; } }; m.task(s); m.bg(`
misha: Where are you? Talk to me!
florist: [cough] Back here! By the fridge!`); let i = 0; for (const p of F) { await m.use(p[0], p[2], `Put the fires out: ${3 - i++} left`, 'Use the extinguisher', { r: 1.9 }); for (let k = 0; k < 14; k++) { p.s = 1.1 * (1 - k / 14); m.g.sprites.smoke(p[0], p[1] + .5, p[2], 3, .9, .6, 1.2, .8); await m.wait(.08); } p.out = 1; m.audio.whoosh?.(); } m.T.tasks = m.T.tasks.filter(q => q !== s); m.T.meter(null); off(); const a = m.T.cast.florist; m.A.stand(a); await m.go([a.x, a.z], 'Help the florist up', { r: 1.9 }); m.A.follow(a); await m.scene(`
florist: [cough] My flowers.
misha: Forget the flowers! Can you walk?`); m.free(); Q.dim = 1; } },
  { at: 'flowers', run: async m => { const p = m.at('flowers', 3.4, 1.2), a = m.cast('florist', ...p); await m.go('flowers', 'Go out into the air', { r: 5, stop: () => !m.g.rooms.inside && Math.hypot(m.P.x - a.x, m.P.z - a.z) < 5 }); await m.scene(m.flags.mercy > 0 ? `
florist: It was two men with a gas can. They said, tell your friend we can count.
misha: That's me. That's because I paid for you.
florist: Then thank you. I mean it. Nobody else ever did.` : `
florist: It was two men with a gas can. They said it's for only paying eight.
misha: I took that eight.
florist: Yeah. You did. But you're the one who came.`); m.audio.ring(); await m.wait(1.2); await m.say(`
vera: Nine, someone's sent two men out, and it wasn't me. Three addresses. The flower shop was first.
misha: Who's next?
vera: The tailor. They're nearly there.`, { phone: 1 }); m.leave('florist'); await m.getIn(m.taxi(), 'Get in your taxi'); await m.go('tailor', 'Get to the tailor before they do', { car: 1, r: 17, time: 320, late: 'The tailor\'s shop was already burning' }); } },
  { at: 'tailor', run: async m => { const s = m.spots(...m.at('tailor', 4, 0).slice(0, 2), 3, 1, 6), L = [m.cast('thug', ...s[0]), m.cast('thug2', ...s[1]), m.foes([s[2]])[0]]; const t = m.cast('tailor', ...m.at('tailor', 1.2, 0)); m.keep(t, 'The tailor was killed'); await m.out('Get out'); await m.say(`
tailor: No! Please! That's my whole life in there!
thug: Hold him. You, pour it.
misha: Put the can down.
thug: Oh look, it's the nice one. This is your fault, Nine.`); for (const a of L) { a.team = 'foe'; a.hp = 72; } await m.brawl(L, 'Fight the men with the petrol'); await m.scene(`
tailor: You came. It's four in the morning, and you came.
misha: Sleep somewhere else for a while, okay?
tailor: The flower lady, is she all right?
misha: She's fine. She's lost the shop.
tailor: Tell her I've got a back room. And a kettle.`); m.leave('tailor'); m.audio.ring(); await m.wait(1); await m.say(`
vera: The last address was flat forty. They've turned around. They're going home.
misha: Who ordered it?
vera: Savin. Himself.
misha: And you called me.
vera: I'm supposed to tell drivers about traffic. So I did.`, { phone: 1 }); } } ] },

{ id: 'fare', name: 'Trip 0640', ru: 'Поездка 0640', ch: 'Act II · Number Nine', at: 'home', pay: 0, call: `
misha: Six forty. The locker was six forty. Why do I know that number? It was a fare. I had a fare for six hundred and forty. When was that?`, stages: [
  { at: 'home', hour: 23, weather: 'rain', run: async m => { const Q = await m.enter('home', 'Go up to your flat', () => { }); const b = Q.bed ? m.inR(Q, ...Q.bed) : m.inR(Q, 0, 4); await m.use(b[0], b[1], 'Sit down and open the trip history', 'Open the app', { r: 1.9 }); await m.say(`
misha: Ninth of October. One forty in the morning. The embankment to Patriarch's Ponds. Six hundred and forty roubles.
misha: The embankment. By the bridge. Lyosha called Dasha at one.
misha: No. No, no. Who did I pick up?`); await m.black(async () => { m.free(); m.g.rooms.leave(); const w = m.W([1180, 700]); const r = m.A.road(1180, 700, { r: 500 }); m.P.place(r.x + 3, r.z, 0); m.hour(1.6); m.weather('rain'); }); m.T.big('Ninth of October', 'Eight months ago'); } },
  { at: [1180, 700], hour: 1.6, weather: 'rain', run: async m => { m.g.r.sepia = .35; const v = m.taxi(); await m.getIn(v, 'Get in the taxi'); const e = m.A.road(1290, 620, { r: 500, kerb: 1 }), s = m.spots(e.x, e.z, 1, 3, 7)[0]; const r = m.cast('rustam', s[0], s[1], 0, { up: [.1, .1, .12, .95], lo: [.08, .08, .09, .95] }); m.bg(`misha: One more and I'm going home. Who's out by the river in this?`); await m.go([e.x, e.z], 'Pick up the passenger on the embankment', { car: 1, r: 14 }); await m.ride('rustam', 'Stop next to the passenger'); await m.drive('belsky', 'Drive the passenger to Patriarch\'s Ponds', `
misha: Get in, you're soaked. There's a towel in the back.
rustam: Thank you.
misha: What's going on up there? I saw lights on the bridge.
rustam: A car went into the water.
misha: Oh God. Did they get him out?
rustam: No.
misha: That's awful. Somebody's going to get that phone call.
rustam: Yes.
misha: My brother drives like a maniac. I tell him every night.
rustam: Did you tell him tonight?
misha: No, I've been working. I'll call him in the morning.
rustam: You're a good driver. You don't ask a lot of questions.`); m.ditch('rustam'); await m.say(`rustam: Keep the change. And thanks for the towel.`); m.leave('rustam'); await m.wait(3); await m.black(async () => { m.g.r.sepia = 0; m.P.veh = null; m.P.a.seat = null; const w = m.W('home'); m.P.place(w.x + w.nx * 2, w.z + w.nz * 2, 0); m.hour(4.5); }); } },
  { at: 'home', hour: 4.5, weather: 'rain', run: async m => { m.g.r.sepia = 0; await m.wait(1); await m.say(`
misha: I gave him a towel.
misha: He'd just killed my brother, and I gave him a towel, and I drove him home.`); m.audio.ring(); await m.wait(2.5); await m.say(`
vera: Nine? You've been looking at that trip for an hour.
misha: You knew it was me.
vera: Not at first. Not until you picked up that phone.
misha: Why didn't you tell me?
vera: You'd have gone after him, and he'd have killed you too.
misha: Did you send Lyosha to that bridge?
vera: Go to sleep, Misha.
misha: You said my name.
vera: I know.`, { phone: 1 }); } } ] },

{ id: 'minutes', name: 'Twelve Minutes', ru: 'Двенадцать минут', ch: 'Act II · Number Nine', at: 'kostya', pay: 0, call: `
kostya: Misha, hey. Don't be mad. I went to pay them, and they said it's five hundred now. It went up overnight.
misha: Where are you?
kostya: So I took it back. And a bit extra. I'm in the warehouse, up north. I'm hiding behind some boxes. They're looking for me, Misha.
misha: Don't move. I'm coming.`, stages: [
  { at: 'kostya', hour: 5.2, weather: 'rain', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); m.bg(`
kostya: Are you close?
misha: Twelve minutes. Keep your voice down.
kostya: Can you talk to me? I'm kind of scared.
misha: Yeah. Yeah, of course. Tell me about dentist school.
kostya: It's six years. I looked it up. I'd be twenty-six.
misha: You'll be good at it.
kostya: You think so?
kostya: There's four of them now. They've got flashlights.
misha: Two minutes, Kostya. Shh. Don't talk.`, { phone: 1 }); await m.go('store1', 'Reach Kostya at the northern warehouse', { car: 1, r: 16, time: 130, late: 'You were too late' }); } },
  { at: 'store1', run: async m => { let L; m.P.has.pistol = 1; if (m.P.ammo.pistol[1] < 48) m.gun('pistol', 48); const c = m.at('store1', 10, 0), O = m.foes(m.spots(c[0], c[1], 3, 4, 12), { gun: 'pistol', hp: 75 }); m.alarm(O); await m.kill(O, 'Get through to the warehouse'); const Q = await m.enter('store1', 'Get inside', Q => { const k = m.into(Q, 'kostya', -3, 9, 1); m.A.play(k, 'm_sit_neutral'); m.A.sit(k, k.x, k.z, Q.y - .42, k.yaw, null, 1); L = [[2.5, 6], [-1, 7], [3, 9.4], [-3.5, 5]].map(([u, v]) => { const p = m.open(Q, u, v), [x, z] = m.g.rooms.at(Q, ...p); return m.foes([[x, z]], { gun: 'pistol', hp: 70, y: Q.y })[0]; }); }); m.alarm(L); await m.kill(L, 'Clear the warehouse'); const k = m.T.cast.kostya; await m.go([k.x, k.z], 'Go to Kostya', { r: 2.4 }); m.g.audio.sad?.(); await m.scene(`
kostya: [cough] You came.
misha: Let me see. Move your hand.
kostya: No, it's worse if I move it. I tried.
misha: Okay. Okay, I'm going to carry you. There's a clinic, it's ten minutes.
kostya: Misha. I'm not stupid.
kostya: The money's in my hat. Give it to Four's kid. The ugly one.
misha: You'll give it to him yourself.
kostya: She wrote back. The girl I told you about. Look, she sent me a... it's a little dog, and it's got a...
misha: Kostya?
misha: Kostya. Hey. Hey, come on. Kostya.`); m.free(); await m.wait(1); } },
  { at: 'store1', run: async m => { m.heat(3, { text: 'The police are coming. Get away' }); m.bg(`vera: Misha, get out of there. Six police cars. Take the alley behind the tram depot. Please.`, { phone: 1 }); await m.escape('Get away from the police'); m.audio.ring(); await m.wait(1); await m.say(`
vera: Is he...
misha: He was nineteen.
vera: [sniff] I told him to wear a hat.
misha: He was wearing it.`, { phone: 1 }); } } ] },

{ id: 'hat', name: 'The Hat', ru: 'Шапка', ch: 'Act II · Number Nine', at: 'four', pay: 0, call: `
misha: Five hundred and twelve thousand, in a wool hat. For Four's kid. Okay, Kostya. I'll take it there.`, stages: [
  { at: 'four', hour: 11.5, weather: 'cloudy', run: async m => { const c = m.at('four', 5, 0), s = m.spots(c[0], c[1], 2, 1, 5), L = [m.cast('thug', ...s[0]), m.cast('thug2', ...s[1])]; await m.go([c[0], c[1]], 'Two men are standing by the door. Talk to them', { r: 4.5, foot: 1 }); await m.scene(`
thug: Nobody goes up. The lady's got a decision to make.
misha: What decision?
thug: Who takes over her husband's debt. Her or the boy.
misha: Move.
thug2: Or what?
misha: I'm really not in the mood.`); for (const a of L) { a.team = 'foe'; a.hp = 70; } await m.brawl(L, 'Clear the way to the door'); } },
  { at: 'four', run: async m => { await m.enter('four', 'Go in and find the family', Q => { m.into(Q, 'olga', .2, 3.4, 0); }); await m.scene(`
olga: He's not here! I told you, I don't know where he is!
misha: I'm not one of them. I was. I'm Misha.`); await m.scene(m.flags.four ? `
olga: Misha? You're the one who said he had a motorbike?
misha: Is he okay?
olga: He's out in the country, planting potatoes. He hates it. [laugh] He's alive. He calls every Thursday.` : `
olga: You're the one who took the bag from him.
misha: Yes.
olga: They broke both his hands.
misha: I'm sorry. I think about it every day.
olga: Good.`); await m.scene(`
misha: This is for your son. It's from a friend of mine.
olga: It's a hat.
misha: Look inside.
olga: Oh my God. I can't take this. Whose is it?
misha: His name was Kostya. He saw a photo of your boy once.
olga: What did he say?
misha: He said he was... very special.
olga: He said he was ugly.
misha: Yeah. He did.
olga: [laugh] Everybody does. Can he keep the hat?
misha: He has to. That's the deal.`); m.free(); } },
  { at: 'cafe', run: async m => { await m.say(`misha: One more. There's a girl in his phone. Katya, with a little sun next to it.`); await m.enter('cafe', 'Go into the cafe where Katya works', Q => { m.into(Q, 'katya', .4, 3.2, 0); }); await m.scene(`
katya: Hi! Sit anywhere you like!
misha: Are you Katya? I'm a friend of Kostya's.
katya: Oh! You can tell him he's in trouble. He texts me at three in the morning, I send him a dog, and then nothing! For days!`); const q = await m.ask('She doesn\'t know', ['Tell her the truth', 'Say that he\'s gone away to study']); m.flags.katya = q ? 'lie' : 'truth'; await m.scene(q ? `
misha: He's gone away. He got into dental school.
katya: No way! He got in? [laugh] He got in!
misha: You knew about that?
katya: He told me the first night we talked. Tell him to call me, okay? When he's not busy.
misha: I'll tell him.` : `
misha: He died, Katya. On Tuesday. I'm so sorry.
katya: What? No. He just texted me.
misha: He was showing me what you sent him. The dog.
katya: With the toothbrush. It had a toothbrush. Because he told me he wanted to be... [sniff]
misha: You made him really happy.
katya: I only sent him a dog.`); m.free(); m.g.audio.sad?.(); await m.wait(3); await m.say(`misha: A toothbrush. That's what it was holding.`); } } ] },

{ id: 'wake', name: 'We Don\'t Clink', ru: 'Не чокаясь', ch: 'Act II · Number Nine', at: 'bar', pay: 0, call: `
tamaz: Come down to the bar. Your mother's here with enough food for forty. There's four of us. The boy didn't have anybody else.`, stages: [
  { at: 'bar', hour: 18, weather: 'rain', run: async m => { await m.enter('bar', 'Go to the wake for Kostya', Q => { m.into(Q, 'tamaz', -.9, 3.2, 0); m.into(Q, 'mama', .8, 3.5, 0); m.into(Q, 'dasha', 2.2, 4, 0); }); await m.scene(`
mama: What was his last name?
misha: I don't know. I never asked him.
mama: Then he's an Orlov. We've got room.
tamaz: He bought a scooter part from me once. He paid with a sandwich.
dasha: He wanted me to make his voice deeper on the recording.
tamaz: To Kostya.
misha: To Kostya.
mama: Misha. I've buried one son. I'm not going to tell you not to go. Just come back.
misha: I will, Mama.
dasha: They're signing on the twenty-fourth. After that, Lang has the list, and we'll never see it again.
misha: Then we need the Dispatcher. She sees everything. I have to find her.
tamaz: How do you find a voice on a phone?
misha: I'll ask her where she is.`); m.free(); m.audio.ring(); await m.wait(2); await m.say(`
vera: It was me. I sent him to the bridge.
misha: I know.
vera: They told me it was a delivery. I just read it out. Like all the others. He said, "For you, anything." He always said that.
misha: Where are you?
vera: I can't leave. There's locks on every door, and a camera.
misha: What's your name? Your real one.
vera: Vera.
misha: Okay, Vera. What can you hear, from where you are?
vera: A tram. The number three. And church bells, on the hour. That's all I can tell you.`, { phone: 1 }); } } ] },
];

// Act II. Number Nine
export const ACT2 = [
{ id: 'collect', name: 'Collection Day', ru: 'День сбора', ch: 'Act II · Number Nine', at: 'garage', pay: 12000, call: `
vera: Good morning, Nine. Three addresses today. Each of them owes. You bring back what they have, or you bring back a reason.
misha: What counts as a reason?
vera: I've been here for six years. Nobody's found one yet.`, stages: [
  { at: 'garage', hour: 10, weather: 'clear', run: async m => { m.flags.mercy = 0; await m.getIn(m.taxi(), 'Get in your taxi'); await m.go('flowers', 'First debtor: the florist', { car: 1, r: 14 }); await m.enter('flowers', 'Go in and collect twenty thousand', Q => { m.into(Q, 'florist', 0, 3, 0); }); await m.scene(`
florist: We're open! Are you buying or apologising?
misha: Collecting. I'm from Koltso.
florist: Ah. You're new. The last one used to whistle.
misha: What did he collect?
florist: Usually tulips. He'd pay for me himself, and then he'd take a tulip, so that there was a reason for the visit.
florist: I've got eight thousand. The refrigerator died on Sunday. If I give it to you, the roses die too.`); const q = await m.ask('She owes 20,000 and has 8,000', ['Take the 8,000', 'Pay the 20,000 yourself']); if (q) { m.money(-Math.min(20000, m.P.money)); m.flags.mercy++; await m.say(`
misha: You paid. In full. Remember that if anybody asks.
florist: And what do you take?
misha: ...A tulip.`); } else { m.money(8000); await m.say(`
misha: I'll take the eight. I'm sorry about the roses.
florist: No. You're sorry about yourself. It's a start.`); } m.free(); } },
  { at: 'flowers', car: 1, run: async m => { await m.go('tailor', 'Second debtor: the tailor', { car: 1, r: 14 }); await m.enter('tailor', 'Go in and collect', Q => { m.into(Q, 'tailor', 0, 3, 0); }); await m.scene(`
tailor: Koltso? Wonderful. Turn round. Arms out. Oh, this jacket. This jacket's a cry for help.
misha: You owe sixty thousand.
tailor: And you owe an apology to your shoulders. I made suits for ministers of fisheries!
misha: Sixty thousand.
tailor: I borrowed ten. Ten! For buttons! Four years I've been paying, and I still owe sixty. Explain this to me. I'm good with numbers, I measure people for a living.
misha: I can't explain it.
tailor: He couldn't either, your boss. He said that it's compound. A compound is a place with a fence, no?`); const q = await m.ask('The tailor borrowed ten thousand and has paid it back many times over', ['Press him: "Sixty thousand. Now."', 'Tell the Dispatcher that nobody was home']); if (q) { m.flags.mercy++; m.audio.ring(); await m.wait(1); await m.say(`misha: Dispatcher, the tailor isn't in.`, { phone: 1 }); await m.say(`
vera: His phone is in the shop, Nine. It's one metre away from yours.
misha: Then he forgot it.
vera: ...People are so forgetful. I'll write that down.`, { phone: 1 }); await m.say(`tailor: Come back on Thursday. I'll do something about those shoulders. For free. No, for ten thousand, compound.`); } else { m.money(12000); await m.say(`
tailor: Here's twelve. It was for the rent. Now I'll owe someone else, it'll make a nice change.
misha: It's only a job.
tailor: So is burying people, and they at least wear a good suit.`); } m.free(); } },
  { at: 'tailor', car: 1, run: async m => { await m.go('widow', 'Third debtor: flat forty', { car: 1, r: 14 }); await m.enter('widow', 'Go up to flat forty', Q => { m.into(Q, 'widow', .3, 3.2, 0); }); await m.scene(`
widow: You were here on that night. In the car, downstairs. With your engine running.
misha: I was only driving.
widow: My husband opened the door because he thought that it was the doctor.
misha: I didn't know.
widow: No. You sat there, and you wondered. I saw you look up. I turned the light off so that you wouldn't have to.
widow: They've written it over to me now. The debt. It turns out that you inherit those as well. Nobody mentions that at the wedding.
misha: How much?
widow: What does it matter? Does it change what you'll do?`); const q = await m.ask('She holds out an envelope with her savings', ['Take the envelope', 'Leave it on the table']); if (q) { m.flags.mercy++; await m.say(`
misha: Put it away. If anybody comes, call me. Not them. Me.
widow: What's your name?
misha: Misha.
widow: That's what he called him too. When he talked about his brother.`); } else { m.money(15000); await m.say(`
misha: I'm sorry.
widow: Everyone's sorry on the stairs.`); } m.free(); await m.getIn(m.taxi(), 'Go back to the taxi'); m.audio.ring(); await m.wait(1.2); await m.say(`vera: Three addresses. Thank you, Nine. How are you?`, { phone: 1 }); await m.say(`
misha: Is that a question from the company?
vera: No. It isn't on the form.`, { phone: 1 }); } } ] },

{ id: 'doctor', name: 'Red Light, Green Light', ru: 'На красный', ch: 'Act II · Number Nine', at: 'cafe', pay: 15000, call: `
kostya: Misha! Misha, it's bad. I'm at the cafe, with Seven. There's blood. There's so much blood, I've put my hat on it.`, stages: [
  { at: 'cafe', hour: 23, weather: 'rain', run: async m => { m.cast('kostya', ...m.at('cafe', 4, 1)); m.cast('seven', ...m.at('cafe', 4, 0), { }); m.A.play(m.T.cast.seven, 'm_limp' in m.g.chars.clips ? null : null); await m.go('cafe', 'Get to Kostya at the cafe, fast', { car: 1, r: 14 }); await m.ride('seven', 'Get Seven into the car'); await m.ride('kostya', 'Wait for Kostya'); } },
  { at: 'cafe', car: 1, run: async m => { m.aboard('seven', 'kostya'); let blood = 1, v = m.P.veh, hp = v.hp; m.task(dt => { if (!m.P.veh) return; blood -= dt / 260; if (v.hp < hp - .004) { blood -= (hp - v.hp) * .9; } hp = v.hp; m.T.meter('Seven\'s pulse', blood, blood < .4); if (blood <= 0) { m.T.lost('Seven didn\'t make it'); return false; } }); m.heat(1, {}); await m.drive('clinic', 'Get Seven to the night clinic. Don\'t hit anything', `
kostya: Keep talking to him! Doctors say that you've got to keep them talking!
misha: Seven! What's your real name?
seven: ...Seven.
kostya: He's gone. He's brain-dead.
seven: I'm kidding, child. It's Pavel.
misha: Who did this, Pavel?
seven: Nobody. A man who owed less than me. He had a kitchen knife and two daughters. I'd have done the same.
kostya: Don't die, all right? I've never had a colleague before. I had a manager, but he was a tablet.
seven: How much do you owe, boy?
kostya: Three hundred and forty.
seven: I came with two hundred. Eleven years ago.
kostya: ...That's not funny.
seven: No.`, { r: 16 }); m.T.tasks = []; m.T.meter(null); const p = m.at('clinic', 2, .6); m.cast('doctor', ...p); m.ditch('seven'); m.ditch('kostya'); await m.scene(`
doctor: What happened?
misha: He fell.
doctor: On a knife. Three times. It's an epidemic, this falling.
doctor: Do you want him in the computer, or do you want him alive?
misha: Alive.
doctor: Then it's cash, and I've never seen you.`); m.money(-3000); m.leave('seven', m.W('clinic').x, m.W('clinic').z); m.leave('doctor', m.W('clinic').x, m.W('clinic').z); await m.scene(`
kostya: Eleven years, Misha. I'll be thirty.
misha: You won't be here for eleven years.
kostya: No. No, I won't. I've got a plan. Don't make that face. It's a good plan.
misha: Kostya. No plans.`); m.leave('kostya'); } } ] },

{ id: 'freight', name: 'Night Freight', ru: 'Ночной груз', ch: 'Act II · Number Nine', at: 'store1', pay: 40000, call: `
vera: Tonight you're driving a lorry, Nine. Rustam will explain. If he quotes a poem, just nod.`, stages: [
  { at: 'store1', hour: 1.2, weather: 'fog', run: async m => { m.cast('rustam', ...m.at('store1', 4, 1)); const w = m.W('store1'); await m.go('store1', 'Meet Rustam at the northern warehouse', { r: 5, foot: 1 }); await m.scene(`
rustam: The lorry goes to the customs depot. The people at the depot aren't our friends, but they've been paid. The people on the road haven't been paid.
misha: What's in it?
rustam: Paper. Eleven tonnes of other people's signatures. Mister Savin bought a bank that died.
rustam: Can you shoot?
misha: I did my army service in a kitchen.
rustam: Then you know what a knife is for. Take this. The loud end points away from you.`); m.gun('pistol', 60); await m.say(`rustam: Key two, to take it out. Right button to aim. If you're nervous, breathe. If you're very nervous, breathe later.`); } },
  { at: 'store1', run: async m => { const w = m.W('store1'), v = m.car('truck', w.x + w.nx * 18, w.z + w.nz * 18, { kerb: 1, hp: 1 }); await m.getIn(v, 'Get in the lorry'); const r = m.cast('rustam'); r.gun || m.A.arm(r, 'pistol'); r.team = 'ally'; m.keep(r, 'Rustam was killed'); m.A.seat(r, v, 1); m.failIf(() => v.hp < .15 && 'The lorry was destroyed'); m.failIf(() => m.P.veh !== v && Math.hypot(v.x - m.P.x, v.z - m.P.z) > 120 && 'You abandoned the lorry'); m.bg(`
misha: You said that I drove you once.
rustam: Yes.
misha: Where to?
rustam: Home. I was wet.
misha: Where from?
rustam: Watch the road, Nine.`); await m.go([-650, -1950], 'Take the lorry to the customs depot', { car: 1, r: 60, fast: 1 }); const H = m.hunters(2, { k: 'suv', gun: 'pistol', d: 70, lim: 24, acc: 1.7, paint: [.3, .3, .32] }); m.bg(`
rustam: Two cars. They haven't been paid.
misha: What do I do?
rustam: Drive. You're heavy. Being heavy is an argument.`); await m.shake(H, 'Shake off the hijackers: ram them, or let Rustam shoot', { t: 6, d: 130, min: 45 }); await m.drive('rival', 'Take the lorry to the customs depot', `
rustam: You didn't close your eyes.
misha: I wanted to.
rustam: My father was a teacher of literature. He'd say, a brave man is a coward with an audience.
misha: What did he say about this job?
rustam: He died before he could mark it.`, { r: 18 }); } },
  { at: 'rival', run: async m => { const r = m.cast('rustam', ...m.at('rival', 5, 2)); m.A.unseat(r); r.team = 'ally'; if (!r.gun) m.A.arm(r, 'pistol'); m.keep(r, 'Rustam was killed'); await m.out('Get out'); await m.say(`
rustam: It's too quiet. Customs officers are never quiet. They're always eating.
rustam: Down!`); const c = m.at('rival', 9, 0), S = m.spots(c[0], c[1], 9, 14, 30); const L = m.foes(S.slice(0, 5), { gun: 'pistol', hp: 75 }); m.alarm(L); await m.kill(L, 'It\'s an ambush. Take cover and shoot back'); const M = m.foes(S.slice(5), { gun: 'pistol', hp: 85 }); m.alarm(M); m.bg(`rustam: More of them! On the left!`); await m.kill(M, 'Second group'); await m.scene(`
rustam: You're bleeding.
misha: It isn't mine.
rustam: The first time, people usually are sick. There's a bin.
misha: I'm fine.
rustam: No. But you'll drive home, and wash, and you'll sleep. That's the terrible part. How well you'll sleep.`); m.leave('rustam'); } } ] },

{ id: 'orbita', name: 'Club Orbita', ru: 'Клуб «Орбита»', ch: 'Act II · Number Nine', at: 'club', pay: 25000, call: `
vera: Nine. A gentleman called Boris owns a nightclub, and he owes us eleven million. He says he's paid it. Please find out why he's happy.`, stages: [
  { at: 'club', hour: 23.6, weather: 'clear', run: async m => { let g; await m.enter('club', 'Go into Club Orbita', Q => { m.into(Q, 'borya', 1.6, 5, 0); m.crowd(Q, 7); }); await m.scene(`
borya: Welcome to Orbita! We're the only club in Moscow with gravity! That's not a slogan, it's from the inspection.
misha: I'm from Koltso.
borya: No, you're not. The man from Koltso came an hour ago. Leather coat, very sad ears. I gave him everything! Two bags! He gave me a receipt!
misha: Show me.
borya: Look. It's signed. "Koltso." With a heart over the O.
misha: Boris, you've been robbed.
borya: By whom?
misha: By a man who draws hearts.
borya: He's still here! He's at the bar! He said that he deserves a cocktail!`); m.free(); } },
  { at: 'club', run: async m => { let L; const Q = await m.enter('club', 'Find the impostor in the club', Q => { m.into(Q, 'borya', 1.6, 5, 0); const s = [[-2.2, 6.4], [-.6, 7], [.9, 7.4]]; L = s.map(([u, v], i) => m.into(Q, 'x' + i, u, v, 0, { id: ['male-adult-02', 'male-adult-12', 'male-adult-20'][i], up: [.2, .13, .1, .95] })); }); await m.say(`
misha: Nice coat. Nice receipt.
borya: That's him! That's the ears!`); for (const a of L) { a.team = 'foe'; a.hp = 60; } m.A.go(L[0], m.W('club').x + m.W('club').nx * 20, m.W('club').z + m.W('club').nz * 20, { run: 1 }); await m.brawl(L.slice(1), 'Fight his friends'); m.free(); } },
  { at: 'club', run: async m => { const w = m.W('club'), v = m.car('coupe', w.x + w.nx * 14, w.z + w.nz * 14, { kerb: 1, paint: [.7, .45, .02], hp: .9 }), a = m.A.add('male-adult-02', v.x, v.z, 0, { near: 1, up: [.2, .13, .1, .95] }); m.A.seat(a, v, 0); await m.getIn(m.taxi(), 'He\'s got a car. Get in yours'); m.bg(`
borya: Bring back my bags! And the coat, I liked the coat!
misha: Get out of the road, Boris!`); await m.chase(v, 'Stop the yellow coupe: ram it until it gives up', { lim: 25, hp: .85 }); if (a.seat) m.A.unseat(a); await m.go([v.x, v.z], 'Take the bags', { r: 7, foot: 1 }); await m.say(`
misha: The bags.
misha: You signed it with a heart. Why?
misha: He's crying. Great. Now I'm the bad guy.`); m.flags.borya = await m.ask('Eleven million roubles in two sports bags', ['Return them to Koltso', 'Tell Koltso that one bag was already gone']); m.audio.ring(); await m.wait(1); if (m.flags.borya) { m.money(90000); await m.say(`misha: Dispatcher, there was only one bag left. He'd already spent the other.`, { phone: 1 }); await m.say(`
vera: Six million in one hour. He must have been very thirsty.
misha: It's an expensive club.
vera: Be careful, Nine. I can only be bad at arithmetic so many times.`, { phone: 1 }); } else await m.say(`
vera: Both bags. Mister Savin will be pleased.
misha: And Boris?
vera: Boris is square. It's a wonderful word, isn't it? For something that's a ring.`, { phone: 1 }); } } ] },

{ id: 'distance', name: 'A Safe Distance', ru: 'На расстоянии', ch: 'Act II · Number Nine', at: 'cafe', pay: 15000, call: `
vera: Nine, something quiet today. Number Six has been making calls from a phone box. Nobody's used a phone box since two thousand and nine. Mister Savin would like to know who she's calling.
misha: You want me to spy on one of ours.
vera: I want you to go for a walk. What you hear on it is up to you.`, stages: [
  { at: 'cafe', hour: 16.6, weather: 'cloudy', run: async m => { const s = m.at('cafe', 9, 3), b = m.W('bank'), path = m.trek(s[0], s[1], b.x, b.z, 8); m.cast('nina', s[0], s[1], 0); const a = m.T.cast.nina; m.A.face(a, null); await m.go([s[0], s[1]], 'Find Number Six near the cafe', { r: 15 }); await m.out('Get out of the car'); await m.say(`misha: Beige jacket. She walks like somebody who's counting the steps. All right. Not too near, not too far.`); await m.overhear(a, path, 'Follow her and listen. When she turns round, stand still', `
nina: It's me. I've got four minutes.
arkady: You always say four minutes.
nina: Because it always is four minutes. Did you take your pills?
arkady: Which ones? The round ones, or the ones that I take because of the round ones?
nina: Arkasha.
arkady: I took them. I'm in Tula. They've got a monument to gingerbread here.
nina: Did you buy any?
arkady: I'm not allowed to buy anything. I'm allowed to look at the monument.
nina: It's our anniversary on Sunday.
arkady: I know. Twenty-six years.
nina: Twenty-seven.
arkady: The last one doesn't count. We only saw each other twice, and once was through a windscreen.
nina: They think that if two people who owe money are in one room, they'll make a plan.
arkady: They're right. What's the plan?
nina: Eat something hot. That's the plan.
arkady: That's a good plan. I love you. How long have we got?
nina: A minute. Don't talk. Just stay on the line.
arkady: ...
nina: There's a man behind me. He's been looking at the same shop window for a very long time.
arkady: Is he handsome?
nina: He looks as if he's lost something, and he's too polite to ask.`, {}); a.look = m.P; m.A.stand(a); await m.go([a.x, a.z], 'She\'s stopped. Go up to her', { r: 2.6, foot: 1 }); await m.scene(`
nina: You can come closer. You'll catch a cold, listening from over there.
misha: I'm sorry.
nina: I know who you are. I'm Six. My husband's Five. It's one debt, for one kitchen, but they gave us two numbers.
nina: It was a very nice kitchen. We had it for a month.
misha: They keep you apart?
nina: He drives lorries, and I carry parcels. There's a timetable. Somebody sits down and makes a timetable, so that we don't meet. I think about that person sometimes. I wonder if there's someone at home.
nina: What will you tell them?`); const q = await m.ask('Nina is calling her husband, which isn\'t allowed', ['Tell the Dispatcher the truth', 'Tell the Dispatcher that she was calling the weather']); m.flags.six = q; m.audio.ring(); await m.wait(1.2); if (q) await m.say(`
misha: Dispatcher? She rings the weather forecast.
vera: For four minutes?
misha: It's changeable.
vera: Then I'll write down, weather. Thank you, Nine. I was hoping that it would be weather.`, { phone: 1 }); else await m.say(`
misha: It's her husband. Number Five. They talk about pills.
vera: ...I'll have to write that down.
misha: You asked.
vera: Yes. I did ask. I thought that you might have heard something else.`, { phone: 1 }); m.leave('nina'); await m.wait(1); await m.say(q ? `misha: A timetable, so that they don't meet. Somebody's sitting there with a ruler.` : `misha: I only told the truth. It's funny how that never helps.`); } } ] },

{ id: 'locker', name: 'Locker 640', ru: 'Ячейка 640', ch: 'Act II · Number Nine', at: 'mama', pay: 0, call: `
mama: Misha, I found a key. In Lyosha's winter boots. It's got a number on it, and it isn't ours. And I found eleven spoons, but those are ours.`, stages: [
  { at: 'mama', hour: 17, weather: 'rain', run: async m => { await m.enter('mama', 'Go to Mama\'s', Q => { m.sitIn(Q, 'mama'); }); await m.scene(`
mama: Six hundred and forty. Station lockers, at Kursky. We used to leave the suitcases there when we went to the sea.
misha: Did you tell anybody?
mama: I told the cat.
mama: He had the boots resoled in October. Who resoles boots, if he's planning to die?
misha: Nobody, Mama.
mama: That's what I told the police. They wrote down, boots.`); m.free(); await m.getIn(m.taxi(), 'Get in the taxi'); await m.go('locker', 'Drive to the lockers at Kursky Station', { car: 1, r: 14 }); } },
  { at: 'locker', run: async m => { const Q = await m.enter('locker', 'Find locker 640', () => { }); const p = m.inR(Q, 1.6, 4); await m.use(p[0], p[1], 'Open locker 640', 'Use the key'); await m.scene(`
misha: A cassette player. Who uses a cassette player? Lyosha does. Did.
lyosha: Testing. Testing. It works! Eleven hundred roubles, and it works. Hello, Misha. If it's you. If it's not you, then put it back, you animal.
lyosha: So. I'm a courier. Not logistics. I'm Number Nine, and I carry other people's fear about in envelopes. I took a loan for Mama's surgery. I didn't tell you, because you'd have sold the car. You'd have sold a kidney.
lyosha: There's a book, Misha. They keep it in a phone, not on a computer, because Savin thinks that computers are gossips. If that book burns, everybody's free. All forty-one thousand. There's only one copy.
lyosha: I've changed the key. They don't know it yet. They think that they can open it, and they can't. Ha!
lyosha: If they work it out, I'm in trouble. The woman on the line warned me. Yes, her. She isn't what you think. Trust... no. Decide for yourself. You were always better at people. I was better at jokes.
misha: You weren't better at jokes.`); m.free(); } },
  { at: 'locker', run: async m => { m.audio.ring(); await m.wait(1.2); m.bg(`
vera: Nine. Two men have just gone into the station. They're not ours to command, they're Rustam's own. Leave your car, and walk.
misha: Why are you telling me?
vera: Walk, please. Not run. People who run are interesting.`, { phone: 1 }); const w = m.W('locker'), S = m.spots(w.x + w.nx * 12, w.z + w.nz * 12, 4, 22, 45), L = S.map(([x, z], i) => { const a = m.A.add(['male-adult-08', 'male-adult-20', 'male-adult-12', 'male-adult-05'][i], x, z, m.R() * 6, { team: 'foe', near: 1, hp: 80, gun: 'pistol', up: [.12, .12, .14, .9] }); a.alert = 0; a.quiet = 1; a.gun.hide = 1; m.blip(a, '#ff4d2e'); const P2 = m.spots(x, z, 3, 8, 24); a.path = [[x, z], ...P2]; return a; }); const stop = m.sneak(L, { d: 15, cb: () => { m.bg(`misha: They've seen me!`); m.alarm(L); } }); const k = m.A.road(w.x - 190, w.z - 120) || { x: w.x - 150, z: w.z - 100 }; await m.go([k.x, k.z], 'Get away on foot without being noticed', { r: 6 }); stop(); for (const a of L) if (!a.killed) m.A.remove(a); await m.say(`
misha: I'm out. Dispatcher?
misha: She hung up. She warned Lyosha, and she's just warned me.`); } } ] },

{ id: 'books', name: 'The Second Life of Books', ru: 'Букинист', ch: 'Act II · Number Nine', at: 'books', pay: 0, call: `
tamaz: I asked around about your locked telephone. There's a man on the Arbat. He sells old books, and he opens new things. Everybody calls him the Professor. Don't mention chess, or you'll be there until Easter.`, stages: [
  { at: 'books', hour: 16, weather: 'cloudy', run: async m => { let L; await m.enter('books', 'Visit the Professor on the Arbat', Q => { m.into(Q, 'professor', .4, 3.4, 0); }); await m.scene(`
professor: We're closed. We're philosophically closed. Come in.
misha: Tamaz sent me.
professor: Tamaz owes me a carburettor and a bishop. Show me.
professor: Oh. Oh, this is a lovely thing. Do you know what it is? It's a ledger that's ashamed of itself. If you guess the key wrong three times, it eats everything.
misha: Can you open it?
professor: Nobody can open it. That's its charm. The key's a number. Six digits. Your brother sat in that chair and laughed for ten minutes. He said, the number's in plain sight, and it's moving.
misha: Moving?
professor: It was bigger every day, he said. I thought about it for three weeks. Age? Debt? The population of China?
misha: He told Dasha that I was right about the car.
professor: What does one say about a car? Do you hear that? That's a boot. Moscow has a special boot for doors.`); m.audio.knock(); const Q = m.g.rooms.cur; await m.say(`
professor: The police, how sweet. The honest ones would've come in the morning. These are the other ones. There's a second way out, behind Dostoevsky. It's always behind Dostoevsky.`); await m.warp([m.W('books').x - m.W('books').nx * 38, m.W('books').z - m.W('books').nz * 38], {}); m.free(); } },
  { at: 'books', run: async m => { m.heat(2, {}); m.bg(`misha: Behind Dostoevsky. Of course. You go in as a customer and come out as a character.`); await m.escape('Lose the police on foot or by car'); m.audio.ring(); await m.wait(1); await m.say(`
professor: Are you alive? Good. They took my kettle. Listen, I've remembered something. Your brother asked me what a car's worth, after a river.
misha: And what did you tell him?
professor: I said, the same as before, but with a story.`, { phone: 1 }); } } ] },

{ id: 'cleaner', name: 'Nobody Looks at Cleaners', ru: 'Уборщик', ch: 'Act II · Number Nine', at: 'koltso', pay: 0, call: `
tamaz: Misha, a man I know cleans offices. On the Ring, a big door, a very quiet lift. Tonight he's got toothache. I've given it to him, it cost me two bottles.
misha: Koltso.
tamaz: There's a safe behind the boss's desk. My friend dusts it. He says that it clicks like an old man's knee.`, stages: [
  { at: 'koltso', hour: 22.6, weather: 'rain', run: async m => { m.be('misha'); m.P.a.up = [.1, .17, .3, .96]; m.P.a.lo = [.1, .15, .26, .96]; m.P.gun = null; let g; const Q = await m.enter('koltso', 'Go in through the front door, like a cleaner', Q => { g = m.into(Q, 'guard', 1.4, 2.4, 3); }); await m.scene(`
guard: You're not Valera.
misha: Valera's got toothache.
guard: He's always got something. What are you called?
misha: ...Also Valera.
guard: Makes it easier. Do the floor, and then the boss's desk. Don't move the pen. And if he comes back, don't look at him. He doesn't like it when they look.`); const w = m.W('koltso'); m.A.go(g, w.x + w.nx * 3, w.z + w.nz * 3, { r: 1 }); let p = m.inR(Q, -2.4, 3); await m.use(p[0], p[1], 'Mop the floor', 'Mop', { r: 1.7 }); await m.wait(1); await m.say(`misha: Eight years of driving, and I'm better at this. Mama would be proud, and then she'd do it again herself.`); p = m.inR(Q, 2.4, 5); await m.use(p[0], p[1], 'Mop by the window', 'Mop', { r: 1.7 }); await m.wait(.8); p = m.inR(Q, 1, Q.dp - .9); await m.use(p[0], p[1], 'Find the safe behind the desk', 'Look behind the panel', { r: 2 }); await m.dial(3, 'Listen to the lock, and stop on the click'); await m.say(`
misha: There. Like an old man's knee.
misha: Folders. Numbers on the backs. One, two... Nine.
misha: Orlov, Alexei. A loan, for an operation. Three hundred thousand. Three hundred. They told Mama that it was four million.
misha: There's a photo of me. In the taxi, asleep, with my mouth open. On the back it says, "The brother. Better with people."
misha: And a stamp. Number Nine, closed. Ninth of October, eleven ten in the evening.
misha: He rang Dasha at one in the morning. He was alive at one in the morning. They'd already closed him.`); m.audio.knock(); await m.wait(.8); m.flags.folder = 1; const gl = m.cast('gleb', w.x + w.nx * 1.5, w.z + w.nz * 1.5), ru = m.cast('rustam', w.x + w.nx * 2.6, w.z + w.nz * 2.6), e = m.inR(Q, .3, 3.2), f = m.inR(Q, -.8, 2); m.T.objective('Somebody\'s coming. Pick up the mop, and look at the floor'); gl.x = e[0]; gl.z = e[1]; gl.y = Q.y; ru.x = f[0]; ru.z = f[1]; ru.y = Q.y; m.A.face(gl, ru); m.A.face(ru, gl); await m.wait(1.6); m.T.objective(null); await m.scene(`
gleb: ...No, Rustam, a bank is a person who's afraid of people. That's why it needs so much marble.
rustam: There's a cleaner.
gleb: There's always a cleaner. The new one, how's he getting on? Nine.
rustam: He drives well.
gleb: So did the last one.
rustam: He's quieter.
gleb: They're the ones to watch. You, my friend. You've missed a bit, by the door.
gleb: Do you know, I started like that. With a bucket. Nobody ever looked at me either. You can learn everything about a house, if nobody looks at you.
gleb: Good man. Lock up when you go.`); await m.say(`
misha: He talked to me for a whole minute.
misha: He's had my photograph in his safe for a year, and he didn't look up.`); m.free(); } },
  { at: 'koltso', run: async m => { m.be('misha'); m.P.a.up = [.1, .17, .3, .96]; m.P.a.lo = [.1, .15, .26, .96]; const w = m.W('koltso'); m.A.behind; const c = m.at('koltso', 8, 0), L = m.spots(c[0], c[1], 3, 4, 16).map(([x, z]) => { const a = m.A.add('security-male-01', x, z, m.R() * 6, { near: 1 }); a.path = [[x, z], ...m.spots(c[0], c[1], 2, 4, 20)]; return a; }); m.task(() => { if (m.P.v > 4.6 && L.some(a => Math.hypot(a.x - m.P.x, a.z - m.P.z) < 30)) { m.T.lost('Cleaners don\'t run'); return false; } }); m.task(dt => { for (const a of L) if (!a.cmd) { a.pw = (a.pw || 1) - dt; if (a.pw < 0) { a.pw = 3; a.pi = ((a.pi || 0) + 1) % a.path.length; m.A.go(a, ...a.path[a.pi]); } } }); m.bg(`guard: Night, Valera. Tell the other Valera to get it pulled out.`); const r = m.A.road(w.x + w.nz * 90, w.z - w.nx * 90) || { x: w.x + 80, z: w.z }; await m.go([r.x, r.z], 'Walk away with the folder. Don\'t run', { r: 6, foot: 1 }); m.audio.ring(); await m.wait(1.4); await m.say(`
vera: Nine, you're not on a job tonight. And yet your phone's been standing next to Mister Savin.
misha: I got lost.
vera: In his office.
misha: Who stamps the folders, Dispatcher? With the time on them?
vera: ...
vera: He does. By himself. He won't let anybody else touch the stamp.
misha: Eleven ten. When did you read out the address to my brother?
vera: At five past one.
misha: So when you said good evening to him, he was already a closed folder.
vera: Don't. Please. Go home, Nine.`, { phone: 1 }); } } ] },

{ id: 'race', name: 'Once Around', ru: 'Один круг', ch: 'Act II · Number Nine', at: 'kostya', pay: 60000, call: `
kostya: So you remember that I had a plan? It's a race. Don't hang up! Winner takes three hundred and forty thousand! Misha, that's the exact number! It's fate! Or it's marketing!`, stages: [
  { at: 'kostya', hour: 2.5, weather: 'wet', run: async m => { m.cast('kostya', ...m.at('kostya', 3, 1)); m.cast('racer', ...m.at('kostya', 5, -1)); await m.go('kostya', 'Meet Kostya', { r: 4.5, foot: 1 }); await m.scene(`
kostya: This is Misha. He's the best driver in Moscow. He drove an accountant through a fence.
racer: In a taxi?
misha: I'm not doing this.
racer: The old man's scared. It's normal. My dad's also scared of the third lane.
misha: What are the rules?
kostya: Ha! He asked about the rules! That's a yes!
racer: Three quarters of the Ring. No stopping, no cops, no crying. You can take my spare. It's better than what you came in.
misha: What does he get if we lose?
kostya: ...The scooter. And me, for a year. Washing cars. Please don't lose.`); } },
  { at: 'kostya', run: async m => { const w = m.W('kostya'), s = m.A.road(w.x + 60, w.z - 200, { r: 400 }), v = m.car('coupe', s.x, s.z, { kerb: 1, paint: [.02, .12, .5] }); await m.getIn(v, 'Get in the blue coupe'); m.aboardIn(v, 'kostya'); v.hp = 1; m.failIf(() => v.hp < .12 && 'The car is finished'); const R = [['super', [.75, .02, .02], 27], ['mazda', [.8, .8, .82], 25], ['coupe', [.02, .02, .02], 26]].map(([k, p, lim], i) => { const q = m.A.road(s.x + (i - 1) * 9, s.z + 14 + i * 8) || s, c = m.car(k, q.x, q.z, { paint: p }); c.lim = lim; const d = m.A.add(['male-adult-09', 'male-adult-16', 'male-adult-20'][i], c.x, c.z, 0, { near: 1 }); m.A.seat(d, c, 0); m.blip(c, '#9fc3ff'); return c; }); for (const n of ['three', 'two', 'one']) { m.T.big(n === 'three' ? '3' : n === 'two' ? '2' : '1'); m.audio.ui(1); await m.wait(1); } m.T.big('GO'); m.audio.ui(2); m.bg(`
kostya: Go, go, go! Why aren't you going? Oh, you're going!
misha: Put your belt on!
kostya: It's stuck!
misha: Then hold the belt!
kostya: I told a girl about this! She said, you're lying! I'm going to call her! No, it's three in the morning, I'll send her a sticker!
misha: Kostya, is there anything in your head that stays there?
kostya: The number. Three hundred and forty. That stays.`); await m.race(m.RING, R, 'Win the race. Follow the route on the map'); m.bg(`
kostya: We won! We won! I'm free! I'm going to buy bread! I don't even like bread!`); await m.stopped(); m.money(280000); await m.say(`
misha: Take all of it. Pay them tomorrow, in the morning, and get a receipt. A real one. No hearts.
kostya: Misha... nobody's ever... I'm going to be normal. I'm going to be so boring. You'll hate me.
misha: I can't wait.`); m.ditch('kostya'); m.leave('kostya'); await m.wait(3); } } ] },

{ id: 'wet', name: 'A Man on the List', ru: 'Человек из списка', ch: 'Act II · Number Nine', at: 'bar', pay: 20000, call: `
vera: Nine. Rustam needs a driver tonight. I'd... no. Take a raincoat.
misha: You wanted to say something.
vera: I wanted to say, take a raincoat.`, stages: [
  { at: 'bar', hour: 22.4, weather: 'rain', run: async m => { m.cast('rustam', ...m.at('bar', 4, 0)); await m.getIn(m.taxi(), 'Get in your taxi'); await m.ride('rustam', 'Pick up Rustam'); await m.drive('oldclub', 'Drive to Bar Yakor in the west', `
rustam: Do you read?
misha: Road signs.
rustam: "Night, street, and streetlight, drugstore. The purposeless, half-hearted light." Blok. They make children learn it. Then the children grow up and see that it was a map.
misha: Who are we visiting?
rustam: A clerk. From the notary's. He copied some names, and he wants to sell them. He's got till midnight to remember that he didn't.
misha: And if he doesn't remember?
rustam: Then he'll be easier to talk to. Wait here. If anybody comes out in a hurry, don't stop them. Follow them.`, { r: 14 }); const a = m.ditch('rustam'); m.leave('rustam', m.W('oldclub').x, m.W('oldclub').z); await m.wait(1.5); } },
  { at: 'oldclub', car: 1, run: async m => { await m.say(`misha: A clerk. A man with a pen. And I'm sitting here with the engine on. Again.`); const q = await m.ask('Rustam went in by the front. You\'ve got a minute', ['Go round the back and warn the clerk', 'Stay in the car']); m.flags.clerk = q === 0; if (q === 1) { await m.wait(3); m.audio.shot('pistol', 0, { x: m.W('oldclub').x, y: m.P.y, z: m.W('oldclub').z }); await m.wait(2); const r = m.cast('rustam', ...m.at('oldclub', 2, 0)); await m.ride('rustam', 'Pick Rustam up'); await m.say(`
rustam: He remembered. Too late, but he remembered.
misha: I heard.
rustam: Everybody hears. You're the first who says it.`); return; } const p = m.at('oldclub', 3, 5), c = m.cast('tailorman', p[0], p[1], p[2], { id: 'male-adult-14', name: 'Clerk' }); await m.go([p[0], p[1]], 'Warn the clerk by the side wall', { r: 3, foot: 1, time: 45, late: 'Rustam found him first' }); m.bg(`
misha: Hey! Are you the clerk? Don't go in. Don't go home. Go to a station, and pick the first train with a stupid name.
misha: Go! Go now!`); await m.wait(4); const v = m.taxi(); m.A.go(c, v.x + 2, v.z, { run: 1, r: 2 }); await m.getIn(v, 'Get him away from here'); m.A.unseat(c); m.A.seat(c, v, 2); const H = m.hunters(1, { k: 'gwagon', d: 60, gun: 'pistol', lim: 28 }); await m.shake(H, 'Lose Rustam\'s men', { t: 6, d: 140, min: 25 }); const a = m.ditch('tailorman'); m.leave('tailorman'); await m.say(`misha: Send no postcards!`); } },
  { at: 'oldclub', car: 1, run: async m => { m.audio.ring(); await m.wait(1.5); await m.say(m.flags.clerk ? `
rustam: He wasn't there. The back door was open. It was raining in.
misha: Maybe he'd remembered.
rustam: Maybe. Somebody drove him. I heard the engine. The left valve ticks a little.
misha: There are many old engines.
rustam: Yes. I'm not telling Mister Savin. I'm telling you that I'm not telling him. Good night, Nine.` : `
vera: I heard that you stayed in the car.
misha: That's my job.
vera: Yes. It was mine too.`, { phone: 1 }); await m.go('home', 'Drive home', { car: 1, r: 14 }); } } ] },

{ id: 'forty', name: 'Not Below Forty', ru: 'Не ниже сорока', ch: 'Act II · Number Nine', at: 'kostya', pay: 0, call: `
kostya: Misha, can you give me a lift? I've got a bag of tools, and it's heavy. It's for a thing. An educational thing.
misha: What are you studying?
kostya: Nothing! Why would I be studying? Who told you?`, stages: [
  { at: 'kostya', hour: 13.4, weather: 'clear', run: async m => { m.cast('kostya', ...m.at('kostya', 3, 1)); await m.getIn(m.taxi(), 'Get in your taxi'); await m.ride('kostya', 'Pick up Kostya'); await m.say(`
kostya: Hi! Mind the bag. There's something sharp in it, and something very sharp.
misha: What's that beeping?
kostya: It isn't me. I switched everything off. It's coming from under your seat.`); m.audio.ring(); await m.wait(1.4); await m.say(`
hijacker: Good afternoon, driver. This is the road speaking.
misha: Who?
hijacker: You took a lorry through us, in the fog, and you didn't pay. We lost two cars. So we've left you a little present. It's under the seat. It wakes up at forty kilometres an hour, and after that it doesn't like to go slower.
misha: You're joking.
hijacker: Try it. Oh, and don't get out. It's very attached to you.`, { phone: 1 }); } },
  { at: 'kostya', car: 1, run: async m => { m.aboard('kostya'); let armed = 0; const stop = m.quick(11.1, { s: 8, on: () => armed = 1, why: 'The taxi blew up' }); m.g.police.off = 1; m.bg(`
kostya: Drive! Drive, drive, drive!
misha: I'm driving!
kostya: There's a box! It's got a little light! It's quite a cheerful light!`); m.T.objective('Get above forty, and stay there'); await m.until(() => armed); let done = 0; const t = m.bg(`
kostya: I've got pliers! I've got two kinds of pliers!
misha: Why have you got pliers?
kostya: It's private! Don't slow down!
misha: I'm not slowing down!
kostya: All right. There's a red one, a blue one, and one that's sort of lilac.
misha: Which one is it?
kostya: In films it's always the red one. So they'd have changed it. Unless they've seen the same films.
misha: Kostya!
kostya: Shh. Open wide. Now, this is going to feel a little bit cold.
misha: Who are you talking to?
kostya: The bomb! It's nervous! You've got to talk to them, or they clench.
kostya: My teacher used to say, Kostya, you've got golden hands. And then she'd say, it's a pity about the rest.
misha: How many wires?
kostya: It isn't about the wires, it's about the root. If you leave a bit in, it gets infected. That's it. Breathe through your nose. Good girl.
misha: There's a tram!
kostya: Don't jog me! I can see it. It's right at the back. It's a wisdom one.
kostya: I'm going to pull on three. One. Two...
kostya: Ha! Look at that! It came out whole! Misha, look at the root on that!
misha: Can I stop?
kostya: Yes!
misha: Are you sure?
kostya: No!`); t.then(() => done = 1, () => done = 1); const R = [[900, -1850], [1900, -1350], [2380, -600], [2400, 250], [2080, 1080], [950, 1880], [-250, 2130], [-1450, 1830], [-2140, 650], [-1950, -700], [-1000, -1750], [300, -2150]]; for (let i = 0; !done; i++) await m.go(R[i % R.length], 'Keep moving! Don\'t drop below forty', { car: 1, r: 34, fast: 1, stop: () => done }); stop(); m.T.objective('Stop the car. If you dare'); await m.until(() => Math.hypot(m.P.veh?.vx || 0, m.P.veh?.vz || 0) < .8); m.T.objective(null); await m.wait(2.2); await m.say(`misha: ...`); m.audio.ui(2.4); await m.wait(.5); m.audio.ui(2.4); await m.say(`
misha: It's beeping. Kostya, it's beeping!
kostya: That's my phone. It's the bank.
misha: I'm going to kill you.
kostya: You can't, I'm your colleague.`); } },
  { at: 'kostya', car: 1, run: async m => { m.aboard('kostya'); const p = m.A.behind(45) || m.A.road(m.P.x + 40, m.P.z), v = m.car('buhanka', p.x, p.z, { exact: 1, yaw: p.yaw, paint: [.42, .44, .42], hp: .9 }); const h = m.aboardIn(v, 'hijacker', 0); await m.say(`
kostya: Misha, that grey van. It's been round us twice. There's a man in it, and he looks really disappointed.
misha: Put your belt on.
kostya: It's stuck. It's always stuck.`); await m.chase(v, 'Ram the grey van until it stops', { lim: 23, hp: .8, meter: 'The van' }); m.A.unseat(h); m.A.play(h, 'm_crouch_idle'); await m.go([v.x, v.z], 'Talk to the man from the van', { r: 6, foot: 1 }); await m.scene(`
hijacker: All right! All right! It's only business!
misha: Who told you about the lorry? The road, the night, who was driving?
hijacker: A man rang. One of yours. Lots of hair. Terribly polite. He says "with respect" after everything. He'd sell his mother, with respect.
misha: One of ours.
hijacker: He's got a number on his wrist, like you. That's all that I know. Can I have my van?
misha: No.
kostya: And you should see somebody about that tooth. The left one. I'm serious, it's going to hurt.`); await m.say(`
misha: What's the bag for, Kostya?
kostya: What bag?
misha: Golden hands. Open wide.
kostya: ...It's a hobby. Don't tell anybody. People laugh.
misha: I'm not laughing.
kostya: You are a bit.
misha: I'm alive. It looks the same.`); } } ] },

{ id: 'heli', name: 'View from Above', ru: 'Вид сверху', ch: 'Act II · Number Nine', at: 'garage', pay: 35000, call: `
tamaz: Misha, how's your fear of heights?
misha: Healthy.
tamaz: My cousin has a helicopter for tourists. He's got a wedding today, he's the groom, it was sudden. And a certain Mister Savin has booked a flight. Are you following me?`, stages: [
  { at: 'garage', hour: 17.8, weather: 'clear', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); await m.go([96, -290], 'Drive to the helicopter near Red Square', { r: 30, car: 1 }); } },
  { at: [60, -300], run: async m => { const v = m.car('heli', 96, -330, { exact: 1, yaw: 0 }); const p = [v.x + 5, v.z + 5]; m.cast('gleb', p[0], p[1], 0); m.cast('buyer', p[0] + 1.6, p[1] + .4, 0); await m.go([v.x + 6, v.z + 9], 'Meet your passengers at the helicopter', { r: 5, foot: 1 }); await m.scene(`
gleb: Mikhail! You fly as well?
misha: The pilot's getting married.
gleb: My condolences. This is Mister Lang. He buys things.
buyer: You told me that there'd be a professional.
gleb: He's better. He's motivated.`); await m.getIn(v, 'Get in the helicopter'); m.A.seat(m.cast('gleb'), v, 2); m.A.seat(m.cast('buyer'), v, 3); m.failIf(() => v.hp < .1 && 'The helicopter crashed'); m.bg(`
misha: Space goes up. Control goes down. That's what it says on the sticker. All right.
buyer: How many names?
gleb: Forty-one thousand and some. Every one with a flat, a car, a mother, or all three.
buyer: And they pay?
gleb: They get up for it in the morning. Look down there, Mister Lang. Every window with a light on after midnight is somebody counting. I don't own the buildings. I own the light.
buyer: And the key?
gleb: You'll have it at the signing.
misha: He hasn't got the key. He's selling something that he can't open.`); await m.fly([[-1390, -210, 95], [-2100, 420, 150], [-820, 600, 110]], 'Fly the tour: go through the marked points'); m.bg(`
buyer: When do we sign?
gleb: On the twenty-fourth. Restaurant Tsar. You bring the money, I'll bring the ring.
buyer: That sounds like a wedding.
gleb: It's exactly like a wedding. One of us will regret it.`); await m.fly([[96, -310, 8]], 'Land on Red Square', 16); await m.until(() => Math.hypot(m.P.veh?.vx || 0, m.P.veh?.vz || 0) < 3 || !m.P.veh); m.ditch('gleb'); m.ditch('buyer'); await m.out('Get out'); await m.say(`
gleb: Beautifully done. Your brother couldn't have done it. He'd have talked the whole time.
misha: Yes. He would.`); m.leave('gleb'); m.leave('buyer'); } } ] },

{ id: 'embers', name: 'Day and Night', ru: 'Круглосуточно', ch: 'Act II · Number Nine', at: 'flowers', pay: 0, call: `
florist: Hello? Is that the man with the tulip? I'm sorry, I didn't know who else... There's smoke. It's coming up through the roses. The door won't open, somebody's put something against the door.
misha: Get down on the floor. Put something wet on your face. I'm coming.`, stages: [
  { at: 'flowers', hour: 3.8, weather: 'clear', run: async m => { let F, off; const Q = await m.enter('flowers', 'The shop is on fire. Get in', Q => { const f = m.into(Q, 'florist', 1.4, Q.dp - 1.4, 0); f.cmd = { k: 'cower' }; F = [[-1.6, 2.6], [1.5, 3.4], [-.8, Q.dp - 2]].map(([u, v]) => { const [x, z] = m.inR(Q, u, v); return [x, Q.y, z]; }); off = m.blaze(F, 1.1); Q.dim = .5; }); m.g.audio.noise?.(m.g.audio.fx, 1.2, 900, 200, .4); let air = 1; const s = dt => { const n = F.filter(p => !p.out).length; air -= dt * (.009 + .009 * n); m.T.meter('Air', air, air < .4); if (air <= 0) { m.T.lost('You couldn\'t breathe'); return false; } }; m.task(s); m.bg(`
misha: Where are you? Say something!
florist: By the refrigerator! There's an extinguisher on the wall, it's red! Well, of course it's red!`); let i = 0; for (const p of F) { await m.use(p[0], p[2], `Put the fires out: ${3 - i++} left`, 'Use the extinguisher', { r: 1.9 }); for (let k = 0; k < 14; k++) { p.s = 1.1 * (1 - k / 14); m.g.sprites.smoke(p[0], p[1] + .5, p[2], 3, .9, .6, 1.2, .8); await m.wait(.08); } p.out = 1; m.audio.whoosh?.(); } m.T.tasks = m.T.tasks.filter(q => q !== s); m.T.meter(null); off(); const a = m.T.cast.florist; m.A.stand(a); await m.go([a.x, a.z], 'Help the florist up', { r: 1.9 }); m.A.follow(a); await m.scene(`
florist: Did you save the tulips?
misha: I saved you.
florist: That's kind. But I'd ordered the tulips for a wedding.`); m.free(); Q.dim = 1; } },
  { at: 'flowers', run: async m => { const p = m.at('flowers', 3.4, 1.2), a = m.cast('florist', ...p); await m.go('flowers', 'Go out into the air', { r: 5, stop: () => !m.g.rooms.inside && Math.hypot(m.P.x - a.x, m.P.z - a.z) < 5 }); await m.scene(m.flags.mercy > 0 ? `
florist: Two men, with a can. They weren't even hiding. One of them said, tell your friend that we can count.
misha: Your friend.
florist: Somebody paid for me, or was sorry for me, and it spoiled their arithmetic. It was worth it. Nobody's been sorry for me since the refrigerator.` : `
florist: Two men, with a can. They weren't even hiding. One of them said, that's for paying eight.
misha: I took that eight.
florist: Yes. I didn't call you because you're good. I called because you left a number. Perhaps that's how it starts.`); m.audio.ring(); await m.wait(1.2); await m.say(`
vera: Nine. There's a visit in the diary that I didn't put there. Two men, three addresses. The flower shop was the first.
misha: And the second?
vera: The tailor. Four minutes ago they were at the lights on Tverskaya.`, { phone: 1 }); m.leave('florist'); await m.getIn(m.taxi(), 'Get in your taxi'); await m.go('tailor', 'Get to the tailor before they do', { car: 1, r: 17, time: 320, late: 'The tailor\'s shop was already burning' }); } },
  { at: 'tailor', run: async m => { const s = m.spots(...m.at('tailor', 4, 0).slice(0, 2), 3, 1, 6), L = [m.cast('thug', ...s[0]), m.cast('thug2', ...s[1]), m.foes([s[2]])[0]]; const t = m.cast('tailor', ...m.at('tailor', 1.2, 0)); m.keep(t, 'The tailor was killed'); await m.out('Get out'); await m.say(`
tailor: Gentlemen! That can doesn't go with those trousers!
thug: Hold the old man. You, pour.
misha: Put it down.
thug: Look who it is. The one with the heart. He'll tell you himself, Nine. It's nothing personal, it's bookkeeping.`); for (const a of L) { a.team = 'foe'; a.hp = 72; } await m.brawl(L, 'Fight the men with the petrol'); await m.scene(`
tailor: You came at four in the morning, in that jacket.
misha: Lock the door. Sleep somewhere else for a while.
tailor: Sleep? Young man, my whole life's in there. Eleven hundred patterns. There are people walking about in this city who only exist because I took them in at the waist.
tailor: The florist, is she all right?
misha: She's asking about the tulips.
tailor: Then she's all right. Tell her that I've got a back room, and a kettle. We'll be bankrupt together, it's more elegant.`); m.leave('tailor'); m.audio.ring(); await m.wait(1); await m.say(`
vera: The third address was flat forty. They've turned round. They've gone home.
misha: Who ordered it?
vera: It was signed with a full stop. He always puts a full stop.
misha: And you rang me.
vera: I gave you some traffic information, Nine. I give it to all the drivers.`, { phone: 1 }); } } ] },

{ id: 'fare', name: 'Trip 0640', ru: 'Поездка 0640', ch: 'Act II · Number Nine', at: 'home', pay: 0, call: `
misha: Six hundred and forty. The locker was six forty. The fare for that wet man in autumn was six hundred and forty roubles. Lyosha, are you being funny? I keep every trip in the app. Let me look. Ninth of October.`, stages: [
  { at: 'home', hour: 23, weather: 'rain', run: async m => { const Q = await m.enter('home', 'Go up to your flat', () => { }); const b = Q.bed ? m.inR(Q, ...Q.bed) : m.inR(Q, 0, 4); await m.use(b[0], b[1], 'Sit down and open the trip history', 'Open the app', { r: 1.9 }); await m.say(`
misha: Ninth of October. One forty in the morning. Embankment to Patriarch's. Six hundred and forty roubles. Five stars.
misha: One forty. He sent the message to Dasha at one.
misha: No.`); await m.black(async () => { m.free(); m.g.rooms.leave(); const w = m.W([1180, 700]); const r = m.A.road(1180, 700, { r: 500 }); m.P.place(r.x + 3, r.z, 0); m.hour(1.6); m.weather('rain'); }); m.T.big('Ninth of October', 'Eight months ago'); } },
  { at: [1180, 700], hour: 1.6, weather: 'rain', run: async m => { m.g.r.sepia = .35; const v = m.taxi(); await m.getIn(v, 'Get in the taxi'); const e = m.A.road(1290, 620, { r: 500, kerb: 1 }), s = m.spots(e.x, e.z, 1, 3, 7)[0]; const r = m.cast('rustam', s[0], s[1], 0, { up: [.1, .1, .12, .95], lo: [.08, .08, .09, .95] }); m.bg(`misha: One more, and then home. Embankment. What's somebody doing on the embankment in this weather?`); await m.go([e.x, e.z], 'Pick up the passenger on the embankment', { car: 1, r: 14 }); await m.ride('rustam', 'Stop next to the passenger'); await m.drive('belsky', 'Drive the passenger to Patriarch\'s Ponds', `
misha: Good evening. Did you get caught in the rain?
rustam: Yes.
misha: There's a towel in the back. It's clean. It's nearly clean.
rustam: Thank you.
misha: Did something happen there, on the bridge? I saw lights.
rustam: An accident. A car went into the water.
misha: Oh, God. Did they get him out?
rustam: They were late.
misha: He'll have a family. They'll be asleep now, and they don't know yet.
rustam: ...No. They don't know.
misha: My brother drives like that. I keep telling him. I call him every night, and I tell him.
rustam: Did you call him tonight?
misha: No. I'm working. I'll call him in the morning.
rustam: You're a good driver. You didn't ask me anything.
misha: Everybody's entitled to be quiet. That's six hundred and forty.`); m.ditch('rustam'); await m.say(`rustam: Keep the towel dry. Good night.`); m.leave('rustam'); await m.wait(3); await m.black(async () => { m.g.r.sepia = 0; m.P.veh = null; m.P.a.seat = null; const w = m.W('home'); m.P.place(w.x + w.nx * 2, w.z + w.nz * 2, 0); m.hour(4.5); }); } },
  { at: 'home', hour: 4.5, weather: 'rain', run: async m => { m.g.r.sepia = 0; await m.wait(1); await m.say(`
misha: I gave him a towel.
misha: He killed my brother, and I gave him a towel, and I took him home.
misha: Five stars.`); m.audio.ring(); await m.wait(2.5); await m.say(`
vera: Nine? You've had the trip open for an hour. I can see it.
misha: You knew.
vera: I knew that a taxi was called. I didn't know whose, not until you picked up that phone and I ran the number.
misha: Why didn't you tell me?
vera: Because you'd have gone to him with a gun, and there'd be two of you.
misha: Did you send Lyosha to that bridge?
vera: ...Go to sleep, Misha.
misha: You've just used my name.
vera: Yes. That's an offence here.`, { phone: 1 }); } } ] },

{ id: 'minutes', name: 'Twelve Minutes', ru: 'Двенадцать минут', ch: 'Act II · Number Nine', at: 'kostya', pay: 0, call: `
kostya: Misha, hi, listen, funny thing. I went to pay. I had the whole amount, with a ribbon on it. They said it's five hundred now. It went up while I was in the lift.
misha: Where are you?
kostya: So I took it back. And I took some more. I'm in the warehouse, up north, behind the boxes. They're looking for me. Don't be angry.
misha: Stay there. Don't move. I'm coming.`, stages: [
  { at: 'kostya', hour: 5.2, weather: 'rain', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); m.bg(`
kostya: Are you driving?
misha: I'm driving.
kostya: Talk to me. It's boring behind boxes.
misha: What did you want to do? When you were free?
kostya: Don't laugh. A dentist.
misha: A dentist?
kostya: Everybody's scared of him, and then he helps you. It's like us, only backwards.
kostya: There are four of them now. One of them's eating my sandwich.
misha: Two minutes, Kostya. Don't talk.
kostya: You're the one who said... okay. Okay, I'm not talking.`, { phone: 1 }); await m.go('store1', 'Reach Kostya at the northern warehouse', { car: 1, r: 16, time: 130, late: 'You were too late' }); } },
  { at: 'store1', run: async m => { let L; m.P.has.pistol = 1; if (m.P.ammo.pistol[1] < 48) m.gun('pistol', 48); const c = m.at('store1', 10, 0), O = m.foes(m.spots(c[0], c[1], 3, 4, 12), { gun: 'pistol', hp: 75 }); m.alarm(O); await m.kill(O, 'Get through to the warehouse'); const Q = await m.enter('store1', 'Get inside', Q => { const k = m.into(Q, 'kostya', -3, 9, 1); m.A.play(k, 'm_sit_neutral'); m.A.sit(k, k.x, k.z, Q.y - .42, k.yaw, null, 1); L = [[2.5, 6], [-1, 7], [3, 9.4], [-3.5, 5]].map(([u, v]) => { const p = m.open(Q, u, v), [x, z] = m.g.rooms.at(Q, ...p); return m.foes([[x, z]], { gun: 'pistol', hp: 70, y: Q.y })[0]; }); }); m.alarm(L); await m.kill(L, 'Clear the warehouse'); const k = m.T.cast.kostya; await m.go([k.x, k.z], 'Go to Kostya', { r: 2.4 }); m.g.audio.sad?.(); await m.scene(`
kostya: You came. I counted. Eleven minutes and something.
misha: Let me see. Move your hand.
kostya: No. If I move it, it gets worse. I tried.
misha: There's a clinic, I'll carry you, it's ten minutes...
kostya: Misha. I'm not stupid. I only act like it, so that people don't expect anything.
kostya: I got it back. All of it. It's in the hat. Give it to the ugly kid. Four's kid.
misha: You'll give it to him yourself.
kostya: She replied. The girl. To the sticker. She sent a... look, it's a little dog with a...
misha: Kostya.
misha: Kostya. It's a good sticker.
misha: It's a very good sticker.`); m.free(); await m.wait(1); } },
  { at: 'store1', run: async m => { m.heat(3, { text: 'The police are coming. Get away' }); m.bg(`vera: Misha, get out of there. Six cars. Take the lane behind the tram depot. Please.`, { phone: 1 }); await m.escape('Get away from the police'); m.audio.ring(); await m.wait(1); await m.say(`
vera: Is he...
misha: He was nineteen.
vera: Twenty in March. He told me. He wasn't supposed to tell me.
misha: You told him to wear a hat.
vera: Yes.
misha: He was wearing it.`, { phone: 1 }); } } ] },

{ id: 'hat', name: 'The Hat', ru: 'Шапка', ch: 'Act II · Number Nine', at: 'four', pay: 0, call: `
misha: Five hundred and twelve thousand roubles, in a knitted hat. He counted it twice, and put a ribbon round it. Give it to the ugly kid, he said. All right, Kostya. First delivery that nobody's ordered.`, stages: [
  { at: 'four', hour: 11.5, weather: 'cloudy', run: async m => { const c = m.at('four', 5, 0), s = m.spots(c[0], c[1], 2, 1, 5), L = [m.cast('thug', ...s[0]), m.cast('thug2', ...s[1])]; await m.go([c[0], c[1]], 'Two men are standing by the door. Talk to them', { r: 4.5, foot: 1 }); await m.scene(`
thug: No visitors. The lady's thinking it over.
misha: Thinking what over?
thug: Whether her husband's debt goes to her or to the boy. It's a big decision. We're giving her space.
misha: Not today.
thug2: What's today?
misha: A funeral.`); for (const a of L) { a.team = 'foe'; a.hp = 70; } await m.brawl(L, 'Clear the way to the door'); } },
  { at: 'four', run: async m => { await m.enter('four', 'Go in and find the family', Q => { m.into(Q, 'olga', .2, 3.4, 0); }); await m.scene(`
olga: He isn't here. I've told you. I don't know where he is.
misha: I'm not from them. ...I was from them. I'm Misha.`); await m.scene(m.flags.four ? `
olga: Misha. With the motorbike?
misha: What motorbike?
olga: Slava told me. "There was a man who said that I'd got away on a motorbike. I've never sat on a motorbike in my life." He rings from Kaluga, on Thursdays. He's planting potatoes. He hates it. He's so happy.` : `
olga: Then you're the one who took the bag.
misha: Yes.
olga: They broke both his hands. He was a pianist's son, he had such nice hands. He's in hospital, he can hold a spoon now.
misha: I've thought about it every day.
olga: Good. Keep doing it.`); await m.scene(`
misha: This is for your son. It's from a friend.
olga: It's a hat.
misha: Look inside.
olga: ...I can't take this. Whose is it?
misha: His name was Kostya. He was nineteen. He only saw your boy once, in a photograph.
olga: And what did he say?
misha: He said that he was... a very striking child.
olga: He said that he was ugly.
misha: ...Yes.
olga: Everybody says so. He's got his father's ears. He'll grow into them. It'll take him about ten years.
olga: Can he keep the hat?
misha: He's got to. It gets cold.`); m.free(); } },
  { at: 'cafe', run: async m => { await m.say(`misha: There's one more. Her name's in his phone. Katya, and then a sun, and a pizza, and a question mark.`); await m.enter('cafe', 'Go into the cafe where Katya works', Q => { m.into(Q, 'katya', .4, 3.2, 0); }); await m.scene(`
katya: Good morning! We've got syrniki, and we've got everything else, but take the syrniki.
misha: Are you Katya?
katya: It says so here. Look, there's a badge.
misha: I'm a friend of Kostya's.
katya: Oh! The one with the hat! Tell him that he's an idiot. He writes to me at three in the morning that he's won a race and he's going to buy bread. I sent him a dog, and since then, nothing. Is that normal? Is he shy?`); const q = await m.ask('She doesn\'t know', ['Tell her the truth', 'Say that he\'s gone away to study']); m.flags.katya = q ? 'lie' : 'truth'; await m.scene(q ? `
misha: He's gone away. He got a place. To study.
katya: He got in? He really got in? To the dentists?
misha: ...You knew?
katya: He told me on the first evening. He said, don't laugh. That's why I sent him the dog with the toothbrush.
misha: A toothbrush.
katya: Tell him to write. When he's not busy. Tell him that I've got a tooth here, top left, and I'm keeping it for him.
misha: I'll tell him.` : `
misha: He died, Katya. On Tuesday. He'd got it in his hand. The phone. He was showing me what you'd sent.
katya: ...
katya: It was only a dog.
misha: He didn't get to the end. He said, it's a little dog with a...
katya: With a toothbrush. It's a little dog with a toothbrush. Because he told me that he was going to be a dentist, and I didn't laugh.
misha: Thank you.
katya: What for?
misha: For not laughing.`); m.free(); m.g.audio.sad?.(); await m.wait(3); await m.say(`misha: With a toothbrush. I knew that it was a good sticker.`); } } ] },

{ id: 'wake', name: 'We Don\'t Clink', ru: 'Не чокаясь', ch: 'Act II · Number Nine', at: 'bar', pay: 0, call: `
tamaz: Come to the bar. Your mother's here. She's brought food for forty people, and there are three of us. The boy had nobody, so he's got us.`, stages: [
  { at: 'bar', hour: 18, weather: 'rain', run: async m => { await m.enter('bar', 'Go to the wake for Kostya', Q => { m.into(Q, 'tamaz', -.9, 3.2, 0); m.into(Q, 'mama', .8, 3.5, 0); m.into(Q, 'dasha', 2.2, 4, 0); }); await m.scene(`
mama: What was his full name?
misha: Konstantin. I don't know his surname. I never asked.
mama: Then he'll be Orlov. We've got room.
tamaz: He came to me once for a scooter part. He paid with a sandwich. Half a sandwich.
dasha: I recorded him a month ago. He asked if I could make his voice lower.
mama: To Konstantin Orlov. Who was a fool, and warm.
tamaz: We don't clink.
misha: We don't clink.
mama: Now, Misha. You've got a face like your grandfather had before he went to the front. So I'll say this once. I've already got one son in the ground.
misha: I know, Mama.
mama: I'm not telling you not to go. I'm telling you to come back. There's a difference, and it's the whole of a mother's work.
dasha: The signing's on the twenty-fourth. After that the book belongs to Lang, and he's not a man with an office. He's got a hundred offices. We'll never find it again.
misha: Then we find the woman. She sees everything, she knows where the key would fit. I'm done with being called Nine.
tamaz: How do you find a voice?
misha: Like any passenger. You ask her where she is.`); m.free(); m.audio.ring(); await m.wait(2); await m.say(`
vera: I was the one who sent him to the bridge.
misha: I know.
vera: They told me that it was a delivery. I read it out like any other. "Good evening, Nine. Ustinsky Bridge." He said, "For you, anything." He always said that.
vera: I've replayed it. It's eleven seconds long.
misha: Where are you?
vera: I can't say. There are nine locks and a camera. But, Misha... I can hear the tram. Line three. And bells, on the hour. That's all that I'll say.`, { phone: 1 }); } } ] },
];

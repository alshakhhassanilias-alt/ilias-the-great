// Act IV. The Twelve: Savin closes every folder, and one taxi has to be faster
import { CAST } from './cast.js';
export const ACT4 = [
{ id: 'burn', name: 'Paper Burns', ru: 'Бумага горит', ch: 'Act IV · The Twelve', at: 'store1', pay: 0, call: `
tamaz: I'm in position! I'm wearing black! I look like a widow! Three warehouses, Misha, and at each of them there's a lorry full of paper. Shoot at the tank, and stand further away than you think.`, stages: [
  { at: 'store1', hour: 3.2, weather: 'clear', run: async m => m.burn('store1', 1, `
vera: Warehouse one. Two lorries. The guards have been told that there's a fire drill. I may have told them.`) },
  { at: 'store1', car: 1, run: async m => { await m.go('store2', 'Drive to the second warehouse', { car: 1, r: 60, fast: 1, time: 290, late: 'They moved the paper' }); } },
  { at: 'store2', run: async m => m.burn('store2', 2, `
tamaz: It's burning beautifully! There's somebody's fridge loan! There goes a wedding!`) },
  { at: 'store2', car: 1, run: async m => { await m.go('store3', 'Drive to the last warehouse', { car: 1, r: 60, fast: 1, time: 330, late: 'They moved the paper' }); } },
  { at: 'store3', run: async m => { await m.burn('store3', 3, `
gleb: Mikhail. It's half past four. I'm standing at the window, and I can see three lights. I told you once that I own the light.
misha: You own the electricity bill.
gleb: You're burning paper. I've still got the names. And I know which of them you love.
misha: Then come yourself. You've never once come yourself.`); m.heat(4, {}); await m.escape('Lose the police'); } } ] },

{ id: 'rollcall', name: 'Roll Call', ru: 'Перекличка', ch: 'Act IV · The Twelve', at: 'garage', pay: 0, call: `
vera: Nine. There are twelve folders on his desk, and he's stamping them himself. Closed. Closed. Closed. He's put tomorrow's date on them.
misha: All twelve?
vera: One of you burnt three warehouses. He doesn't know who else knew. So he isn't going to find out, he's going to tidy up.`, stages: [
  { at: 'garage', hour: 20.8, weather: 'cloudy', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); m.bg(`
vera: Three of them can't run. Zinaida Petrovna has got a hip. Pavel's in the hostel, with a fever. Vika's in her ninth month. The cars have already left, and they're all going to different addresses.
misha: Who's first?
vera: I don't know. I've got three clocks here, and one of you.`, { phone: 1 }); m.g.police.off = 1;
    const L = [['zina', 'zina', 'Zinaida Petrovna', 330], ['seven', 'hostel', 'Pavel', 540], ['vika', 'vika', 'Vika', 740]].map(([n, w, s, t]) => ({ n, w, s, t })), got = m.T.fails && m.T.memo?.id === 'rollcall' ? m.T.memo.got : (m.T.memo = { id: 'rollcall', got: [] }).got; for (const e of L) if (got.includes(e.n)) { e.ok = 1; m.aboard(e.n); } const clock = m.task(dt => { for (const e of L) if (!e.ok && !e.near) { e.t -= dt; if (e.t < 0) { m.T.lost(`They got to ${e.s} first`); return false; } } const o = L.filter(e => !e.ok && !e.near); m.T.meter(o.map(e => `${e.s} ${e.t / 60 | 0}:${String(e.t % 60 | 0).padStart(2, '0')}`).join('   '), Math.min(...o.map(e => e.t)) / 200, o.some(e => e.t < 60)); if (!o.length) { m.T.meter(null); return false; } });
    const K = L.map(e => { const p = m.at(e.w, 3.2, 1), w = m.W(e.w), r = m.A.road(w.x + w.nx * 3, w.z + w.nz * 3, { kerb: 1 }) || w; e.x = r.x; e.z = r.z; return e.ok ? null : m.mark(r.x, r.z, { r: 5, car: 1 }); });
    while (L.some(e => !e.ok)) { m.T.objective('Fetch all three, in any order, before Savin\'s men do'); let e; await m.until(() => { e = L.find(e => !e.ok && Math.hypot(e.x - m.P.x, e.z - m.P.z) < 15); return e && m.P.veh && Math.hypot(m.P.veh.vx, m.P.veh.vz) < 2.5; }); e.near = 1; m.unmark(K[L.indexOf(e)]); m.T.objective(null); const p = m.at(e.w, 1.6, .8); m.cast(e.n, ...p).hp = 500; m.keep(m.T.cast[e.n], `${e.s} was killed`);
      if (e.n === 'vika') { const F = m.foes(m.spots(p[0], p[1], 3, 5, 14), { hp: 65 }); m.bg(`
vika: I'm not getting in with you! Do you see this? This is a person! You can't put two of us in one jeep, there's a rule!
misha: Hey! She ordered a taxi!`); await m.brawl(F, 'Fight off the men at Vika\'s door'); }
      await m.ride(e.n, `Stop next to ${e.s}`); await m.say(e.n === 'zina' ? `
zina: You remembered.
misha: I said that I'd come.
zina: Everybody says it. I'd made a bet against you. It's the first time in my life that I'm happy to pay.` : e.n === 'seven' ? `
seven: There were two men in my room.
misha: Where are they now?
seven: In my room.
misha: I heard that you had a fever.
seven: I have. That's why there are still two.` : `
vika: Don't look at me like that. I'm not going to have it in your car. I've had this argument with it already.
misha: When are you due?
vika: On Tuesday.
misha: What's today?
vika: Tuesday.`); e.ok = 1; got.push(e.n); }
    m.T.meter(null); } },
  { at: 'vika', car: 1, run: async m => { m.aboard('zina', 'seven', 'vika'); await m.drive('garage2', 'Take everybody to Tamaz\'s other garage', `
vika: So which one are you?
seven: Seven.
vika: Eleven. We've spoken. You used to leave parcels in my pram.
seven: You told me that there was a baby in it.
vika: There was going to be.
zina: I'm Two. I've been carrying a doll about for three years. If I'd known that we were allowed to use real ones, I'd have been insulted.
misha: Did none of you know each other?
zina: They told us that the others would report us.
seven: They told us that about you.
vika: They told me that Nine was dead.
misha: He is. I'm the brother.
zina: ...Then we're all here on somebody else's account. Turn left, dear, he hasn't seen us.`, { r: 15 }); for (const n of ['zina', 'seven', 'vika']) m.ditch(n); const p = m.at('garage2', 3, -1); m.cast('tamaz', ...p); await m.scene(`
tamaz: Come in, come in! This is my other garage. The tax office doesn't know about it, and until today, neither did my wife.
zina: Is there any tea?
tamaz: There's tea, there's a stove, and there are eleven sofas out of eleven different cars.
misha: Tamaz. These are the ones who couldn't run. There are more.
vera: Nine, I've been ringing round. Five's on the road, Six is on her way to you. Ten is coming by himself. Eight's got no signal. Three isn't answering. His door's open, the television's on, and there's a bowl of soup on the table. It's still warm.
misha: And Twelve?
vera: ...I rang him too. I know. I rang him anyway.`); for (const n of ['zina', 'seven', 'vika', 'tamaz']) m.leave(n, m.W('garage2').x, m.W('garage2').z); } } ] },

{ id: 'brakes', name: 'No Brakes', ru: 'Без тормозов', ch: 'Act IV · The Twelve', at: 'garage2', pay: 0, call: `
nina: Misha? It's Nina. Number Six. It's about Arkasha. He's on the Garden Ring, in the lorry. He's been going round it for forty minutes.
misha: Why?
nina: Somebody's been at his brakes, in Tula. He didn't want to tell me. He said that he was enjoying the view.`, stages: [
  { at: 'garage2', hour: 23.4, weather: 'clear', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); const p = m.ringway([[809, 2267], [-45, 2324], [-1213, 1922], [-1735, 1601], [-2106, 1210], [-2220, 709], [-2264, 246]]), v = m.car('truck', p[0][0], p[0][1], { exact: 1, yaw: Math.atan2(p[2][1] - p[0][1], p[2][0] - p[0][0]), paint: [.16, .3, .5], dirt: .7, hp: 1 }); v.noenter = v.kin = 1; m.aboardIn(v, 'arkady', 0); v.ai = { k: 'path', p, lim: 13, calm: 1, cb: () => m.T.lost('Arkady went into the tunnel at Smolenskaya with no brakes') }; m.g.police.off = 1; const b = m.blip(v, '#e8b86a'); m.failIf(() => v.hp < .12 && 'The lorry was wrecked'); m.bg(`
arkady: Is that the taxi? Good evening. I don't want to be a nuisance.
misha: Where are you?
arkady: I've just passed the zoo again. I wave at them now.
misha: Have you tried the handbrake?
arkady: It came off. I've got it here, on the seat next to me.`, { phone: 1 }); m.T.objective('Catch up with the lorry'); await m.until(() => Math.hypot(v.x - m.P.x, v.z - m.P.z) < 28); m.bg(`
misha: I'm behind you! Listen! I'm going to get in front, and you're going to lean on me!
arkady: On your car? But it's so clean!
misha: It isn't my car, it's a taxi! Gently! And keep the wheel straight!`, { phone: 1 }); await m.lean(v, 'Get right in front of the lorry, and let it push against you', { line: [`
arkady: I can feel you! Hello!
misha: Don't let go of the wheel!`, `
arkady: Twenty-seven years, and I've never leaned on anybody like this.
misha: Tell her, not me!`, `
arkady: It's working! I can read the shop signs!`] }); m.unblip(b); m.g.police.off = 0; await m.wait(1); const a = m.T.cast.arkady; m.A.unseat(a); m.A.stand(a); await m.out('Get out'); await m.go([a.x, a.z], 'Go and see how he is', { r: 3, foot: 1 }); await m.scene(`
arkady: I've ruined your bumper.
misha: It's had worse.
arkady: Can I ask you something? You've been there, where you're taking me. Is she wearing the beige jacket?
misha: Yes.
arkady: Then I'd better comb my hair.`); await m.ride('arkady', 'Get back in your taxi and pick up Arkady'); } },
  { at: 'garage2', car: 1, run: async m => { m.aboard('arkady'); await m.drive('garage2', 'Take Arkady to his wife', m.flags.six !== 0 ? `
arkady: She told me about you. You said that she was ringing the weather forecast.
misha: It was all that I could think of.
arkady: I've been the weather ever since. She rings, and she says, what's it doing? And I say, brightening up.` : `
arkady: You're the one who told them that she rang me.
misha: Yes.
arkady: They took away the phone box. The whole phone box, with a crane. I'd never seen anybody take so much trouble over four minutes.
misha: I'm sorry.
arkady: You've just stopped eleven tonnes with your back bumper. I'd call that a letter of apology.`, { r: 15 }); m.ditch('arkady'); const w = m.W('garage2'), p = m.at('garage2', 4, 1.2); const a = m.cast('arkady', m.P.x + 1.6, m.P.z + 1.2), n = m.cast('nina', ...p); m.A.go(a, p[0] + w.nx * 1.1, p[1] + w.nz * 1.1, { r: .6, cb: () => m.A.face(a, n) }); m.A.face(n, a); await m.wait(2.6); await m.scene(`
nina: Hello.
arkady: Hello.
nina: You've got thinner.
arkady: It's the monument. You look at it all day, and it isn't food.
nina: How long have we got?
arkady: I don't know. Nobody's told me.
nina: ...Nobody's told me either.
arkady: What do people do?
nina: I think that they just stand there. Until one of them gets cold.`); await m.wait(2); await m.say(`misha: I went for a walk round the block. It was a very long block.`); m.leave('nina', w.x, w.z); m.leave('arkady', w.x, w.z); } } ] },

{ id: 'birth', name: 'Medium Speed', ru: 'Средняя скорость', ch: 'Act IV · The Twelve', at: 'garage2', pay: 0, call: `
vika: Taxi? It's Vika. I'm on the sofa from the Volga. I'd like to cancel what I said about not having it in your car.`, stages: [
  { at: 'garage2', hour: 3.4, weather: 'rain', run: async m => { m.cast('vika', ...m.at('garage2', 3, .6)); await m.getIn(m.taxi(), 'Get in your taxi'); await m.ride('vika', 'Help Vika into the car'); m.bg(`
vika: Go! Go! No, don't go! All right, go!
misha: Fast or slow?
vika: Yes!`); await m.wait(5); } },
  { at: 'garage2', car: 1, run: async m => { m.aboard('vika'); m.g.police.off = 1; const stop = m.smooth({ t: 480, why: 'It was too rough. Vika couldn\'t bear it' }); await m.drive('clinic', 'Get Vika to the clinic. Fast, but smoothly', `
vika: Talk to me! Say something normal!
misha: What did you do before?
vika: I was a croupier! No, that's a lie, I was a school librarian! Why do I always say croupier?
misha: Breathe. In through the nose.
vika: Who taught you that?
misha: A dentist.
vika: Do you know what I borrowed the money for? For this! For him! Three times at the clinic, four hundred thousand roubles! It's the most expensive passenger that you've ever had!
misha: And he hasn't even paid the starting fare.
vika: Don't make me laugh! Don't make me laugh! Ow!
misha: Hold on to the handle.
vika: I've pulled off the handle!
misha: It's all right. Everybody pulls off something in this car.
vika: What if he asks me? When he's big. What if he asks me what I did, all that year, with a bag under my coat?
misha: You'll say that you worked for the post.
vika: And if he asks about them? About the ones who stood at the door?
misha: You'll say that the taxi came.`, { r: 16, fast: 0 }); stop(); m.g.police.off = 0; m.ditch('vika'); m.cast('doctor', ...m.at('clinic', 3, -1)); await m.scene(`
doctor: You again. Who's been shot?
misha: Nobody!
doctor: Nobody? Then what's... Oh! Oh, how lovely! Nurse! A normal one!
vika: Is he always like this?
misha: I usually bring him worse.`); m.leave('vika', m.W('clinic').x, m.W('clinic').z); m.leave('doctor', m.W('clinic').x, m.W('clinic').z); await m.wait(1.5); } },
  { at: 'clinic', hour: 6.6, weather: 'fog', run: async m => { await m.enter('clinic', 'Go in and wait', Q => { m.into(Q, 'vika', 1.6, 4.2, 3); m.into(Q, 'doctor', -.4, 3.6, 0); }); await m.scene(`
doctor: Three kilos, four hundred grams. Furious. A very good colour.
misha: Is she all right?
vika: I'm here. I can hear you. I'm magnificent.
vika: He's asleep in there. He's got a little label on his wrist. I saw it, and I screamed at them to take it off. They thought that I'd gone mad.
misha: What was on it?
vika: Only his name. His weight. No number.
vika: Do you know how much he owes, Misha? Nothing. I counted it twice. There's one person in this city who doesn't owe anybody anything, and I made him.
misha: What's he called?
vika: Zinaida Petrovna said that if it was a boy, it had to be Konstantin. She said that she'd put money on it.
misha: ...
vika: Is it a bad name?
misha: No. No, it's a very good name. Buy him a hat.`); m.free(); } } ] },

{ id: 'mole', name: 'Who\'s Talking', ru: 'Кто говорит', ch: 'Act IV · The Twelve', at: 'garage2', pay: 0, call: `
vera: Nine, don't say anything, just listen. Two men went to the clinic this morning, with flowers. Vika had already left, by the kitchen. But they had the right ward, and they had the right name.
misha: Only we knew that.
vera: Yes. Somebody in the garage rang him last night. At twenty to ten, for one minute.`, stages: [
  { at: 'garage2', hour: 12, weather: 'cloudy', run: async m => { const N = ['zina', 'seven', 'nina', 'arkady', 'edik']; const Q = await m.enter('garage2', 'Go in, and talk to everybody', Q => { m.into(Q, 'zina', -2.4, 3, 1); m.into(Q, 'seven', -1.2, 4.6, 0); m.into(Q, 'nina', .5, 5.2, 0); m.into(Q, 'arkady', 1.4, 4.4, 0); m.into(Q, 'edik', 2.6, 2.8, 3); }); await m.say(`misha: One of them. All right. Ask them where they were at twenty to ten. And remember who's told you what, and how.`); const T = { zina: `
misha: Zinaida Petrovna, where were you at twenty to ten?
zina: At the table. I was playing cards with Pavel, from nine until ten. I've got his coat, his belt, and his opinion of my mother.
misha: Did you see anybody ring?
zina: I'm looking at my own sleeves these days, dear. But there was a light. Somebody had a light on, under a blanket. By the wall.`, seven: `
misha: Pavel. Last night, at twenty to ten.
seven: I was losing.
misha: The whole time?
seven: One doesn't leave a table where one's losing. It's how I know that I'm not cured of anything. She sat opposite me, and she never got up.`, nina: `
misha: Nina, did you ring anybody last night?
nina: Whom? He's here. There's nobody left for me to ring.
nina: We were on the back seat of the Moskvich. I looked at my watch at half past nine, and then I looked again, and it was eleven. I don't know where it went. It's the first time that I've ever lost any.`, arkady: `
misha: Arkady, where's your phone?
arkady: In the lorry, with the handbrake. I haven't missed either of them.
misha: And last night?
arkady: I was holding Nina's hand. Both of us have got two, so we took it in turns.`, edik: `
misha: We haven't met. You're Ten.
edik: Edik. With respect, it's an honour. With respect, we've all heard about you.
misha: Did you make a call last night, Edik?
edik: Me? With respect, my battery died at six. I was asleep by the wall, under the blanket. I slept like a baby. Ask anybody. With respect, I'd ask the old lady, she's got debts all over town.` }, seen = {}; while (Object.keys(seen).length < 5) { let who = 0; const H = N.filter(n => !seen[n]).map(n => { const a = m.T.cast[n], k = m.mark(a.x, a.z, { r: 1.1, route: 0 }), h = { ok: () => !who && Math.hypot(a.x - m.P.x, a.z - m.P.z) < 1.7, t: `Talk to ${CAST[n].name}`, f: () => who = n }; m.T.hints.push(h); return [h, k]; }); m.T.objective(`Talk to everybody: ${5 - H.length} of 5`); try { await m.until(() => who); } finally { for (const [h, k] of H) { m.T.hints = m.T.hints.filter(q => q !== h); m.unmark(k); } m.T.objective(null); } seen[who] = 1; await m.scene(T[who]); }
    const O = ['zina', 'seven', 'nina', 'edik'], q = await m.ask('Who rang Savin?', ['Zinaida Petrovna. She owes everybody', 'Pavel. He\'s killed for money', 'Nina. She\'s done secret calls before', 'Edik. The one with respect']), ok = O[q] === 'edik'; m.flags.mole = ok ? 'right' : 'wrong'; if (ok) { await m.scene(`
misha: Edik. Give me your phone.
edik: With respect, it's flat.
misha: It's charging. It's been charging under your blanket since last night. And a man in a grey van told me about you. Lots of hair, terribly polite. He'd sell his mother, with respect.
edik: ...He said that he'd close my folder. Just mine. One minute, one address. It isn't even a lie, an address.
seven: May I?
misha: No, Pavel.
edik: I've got a mother too! You think that you're the only ones who've got mothers?
zina: Sit down, you silly boy. Nobody's going to kill you. It's much worse than that. We're going to know you.`); const d = await m.ask('What do you do with Edik?', ['Make him ring Savin, and give the wrong address', 'Take his phone and let him go']); m.flags.decoy = d === 0; await m.scene(d === 0 ? `
edik: Gleb Arkadyevich? With respect. They're moving tonight. ...To the river port. The north one. ...Yes. ...Thank you. With respect.
edik: He said that I was a good boy.
misha: How does it feel?
edik: I've lied to him. My hands are shaking. ...With respect, I think that I liked it.` : `
misha: Go. Go to your mother.
edik: Just like that?
misha: Just like that. But not with respect.
zina: You're too soft, Misha.
misha: I know. I've got it in writing.`); if (d) m.leave('edik'); } else { await m.scene(`
misha: It was you.
edik: I knew it! With respect, I said so from the start!
arkady: Misha, no. No, you're wrong. Look at the face.
misha: ...I'm sorry. I'm sorry. I've been awake for two days.
seven: Where's the polite one?
nina: He was here. He was right here. The window's open.
zina: Well. That's an answer too. Better late than never, but not much better.`); m.drop('edik'); } m.free(); await m.wait(.6); await m.say(`misha: He knows this place. We can't spend another night here. Where do you put a dozen people that nobody's allowed to see?`); } } ] },

{ id: 'bus', name: 'Night Service', ru: 'Ночной рейс', ch: 'Act IV · The Twelve', at: 'garage2', pay: 0, call: `
mama: Misha, Tamaz tells me that you've got people living in car seats. That isn't hygienic. I've telephoned my old depot. Sergey's still on nights. He's leaving a bus by the gate, and he hasn't seen anything since nineteen ninety-six.
misha: Mama, I've never driven a bus.
mama: I know. That's why I'm coming.`, stages: [
  { at: 'garage2', hour: 1.4, weather: 'wet', run: async m => { const w = m.W('garage2'), v = m.car('bus', w.x + w.nx * 14, w.z + w.nz * 14, { kerb: 1, hp: 1 }); v.story = 1; m.T.bus = v; m.cast('mama', ...m.at('garage2', 4, 1.5)); await m.scene(`
mama: Stand up straight. You're public transport now.
misha: Is everybody in?
mama: Everybody's in, and everybody's got a ticket. I had an old roll in my handbag. Now. It's twelve metres long, it doesn't jump, and it doesn't forgive. You brake for the people, not for yourself.`); await m.getIn(v, 'Get in the bus'); for (const n of ['mama', 'zina', 'nina']) m.aboardIn(v, n, ['', 'mama', 'zina', 'nina'].indexOf(n)); m.failIf(() => v.hp < .14 && 'The bus broke down with everybody inside'); m.failIf(() => m.P.veh !== v && Math.hypot(v.x - m.P.x, v.z - m.P.z) > 30 && 'You left your passengers behind'); await m.drive('flowers', 'Stop at the flower shop. Two more passengers are waiting', `
mama: Dear passengers. This is the night service, line B. Please hold on to the rail, and to each other.
arkady: Does it stop at Tula?
nina: Sit down, Arkasha.
mama: Mirror, Misha. Signal. Good boy. When you were small, you used to sit behind my cabin and announce the stops. You announced them wrong, so that people would stay longer.`, { r: 17 }); await m.say(`
florist: Is this the one that isn't on the timetable?
tailor: Good evening. I've got eleven hundred patterns, and one kettle.
mama: The kettle goes free. The patterns need a ticket.
mama: Careful, the doors are closing. Next stop, somewhere safe.`); } },
  { at: 'flowers', car: 'bus', run: async m => { const v = m.T.bus = m.P.veh?.k === 'bus' ? m.P.veh : m.T.taxi; if (v === m.T.taxi) m.T.taxi = null; v.story = 1; for (const [i, n] of ['mama', 'zina', 'nina'].entries()) m.aboardIn(v, n, i + 1); m.failIf(() => v.hp < .14 && 'The bus broke down with everybody inside'); m.failIf(() => m.P.veh !== v && Math.hypot(v.x - m.P.x, v.z - m.P.z) > 30 && 'You left your passengers behind'); m.armour(v, .3); const n = m.flags.decoy ? 1 : m.flags.mole === 'right' ? 2 : 3; m.g.police.off = 1; const H = m.hunters(n, { gun: 'pistol', d: 95, lim: 21, acc: 1.9, crew: 1 }); await m.say(m.flags.decoy ? `
misha: There's only one car behind us. The others must be at the river port.
edik: With respect... you're welcome.` : `
seven: Cars behind us. Several.
mama: Are they passengers?
seven: No.
mama: Then they can't come in.`); await m.volley(H, 'Get rid of the cars. When one is close behind, give the word', { hint: 'Shout "Now!"', line: [`
misha: Now!
mama: Pickled cucumbers! Three litres! From ninety-eight!`, `
misha: Now!
zina: There goes the doll. Three years we'd been together.`, `
misha: Now!
arkady: That was the handbrake! I knew that I'd kept it for something!`, `
misha: Now!
tailor: Not the kettle! Oh, very well! The kettle!`, `
misha: Now!
seven: One moment. ...Done. It was only the tyre. I'm retired.`] }); m.g.police.off = 0; const sq = m.A.road(-2196, -60, { kerb: 1 }); await m.drive([sq.x, sq.z], 'Stop at Smolenskaya, on the Ring. The Professor is waiting there', `
mama: Dear passengers, we've lost a jar, a doll and a kettle. Nobody's got off.
zina: I haven't been on a trip since the trade union.
florist: Is it always like this, on line B?
mama: On Fridays it's worse.`, { r: 17 }); for (const n of ['mama', 'zina', 'nina']) m.ditch(n); await m.stopped(); await m.out('Get out of the bus'); const S = m.spots(m.P.x, m.P.z, 4, 2, 8); m.cast('professor', ...S[0]); m.cast('mama', ...S[1]); m.cast('zina', ...S[2]); m.cast('nina', ...S[3]); await m.scene(`
professor: Good Lord. It's a conference.
misha: You said that there's always a second way out, behind Dostoevsky. What's down there?
professor: A cellar. In thirty-seven it was full of poets. In forty-one it was full of children. Then it was full of potatoes, for a long time. It'll be glad of the company.
professor: How many are there?
mama: All of them that he could find.
professor: Then there are only two rules. Don't smoke near Tolstoy, and nobody touches the chessboard. I'm winning.
mama: Against whom?
professor: Against myself, madam. It's a very even match.
mama: ...Misha. You took the corner at Krymsky too wide. But nobody fell over. I'd have hired you.`); for (const n of ['professor', 'mama', 'zina', 'nina']) m.leave(n, m.W('books').x, m.W('books').z); } } ] },

{ id: 'roof', name: 'Eighth from the Top', ru: 'Восьмой сверху', ch: 'Act IV · The Twelve', at: 'garage', pay: 0, call: `
timur: Hello? Is that Nine? It's Timur. Eight. I'm sorry that I didn't answer, I had both hands full. I was washing windows on the New Arbat, and somebody's pulled up my rope.
misha: Where are you now?
timur: On the roof. They're on the stairs. I've put the door against the... against the door. Don't hurry. But could you hurry?`, stages: [
  { at: 'garage', hour: 17.4, weather: 'clear', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); m.bg(`
tamaz: The helicopter's free! My cousin's getting divorced! It was sudden!
misha: Can I borrow it?
tamaz: He says, take it. He says that he doesn't want to see anything that goes up and then comes down.`, { phone: 1 }); await m.go([96, -290], 'Drive to the helicopter near Red Square', { r: 30, car: 1, time: 260, late: 'They broke down the door on the roof' }); } },
  { at: [60, -300], run: async m => { const v = m.car('heli', 96, -330, { exact: 1, yaw: 3 }), X = -1886, Z = -228, w = m.g.world, Y = w.roofAt(X, Z); v.story = 1; const e = m.cast('timur', X + 2, Z + 2, 0, { y: Y }); e.y = Y; e.cmd = { k: 'cower' }; m.keep(e, 'Timur was killed'); await m.getIn(v, 'Get in the helicopter'); m.failIf(() => v.hp < .1 && 'The helicopter crashed'); m.g.police.off = 1; const tb = m.countdown(170, 'They broke through the door'); m.bg(`
timur: Is that you? With the noise?
misha: That's me! Space goes up, control goes down!
timur: Is that written somewhere?
misha: On the sticker!
timur: You're flying by a sticker?`, { phone: 1 }); await m.fly([[X, Z, Y - w.C.terr(X, Z) + 14]], 'Fly to the tower on the New Arbat. Timur is on the roof', 60); m.bg(`
timur: I can see your wheels! Keep it still! I've hung off worse things than you, but they didn't wobble!`, { phone: 1 }); await m.hover(X, Y + 4, Z, 5, 'Hover low over the roof until he can jump in'); tb(); m.A.stand(e); m.A.seat(e, v, 1); await m.wait(.3); m.g.police.off = 0; const F = m.foes([[X - 7, Z - 4], [X - 6, Z + 3]], { gun: 'pistol', hp: 60, y: Y, acc: 2.4 }); for (const a of F) a.y = Y; m.alarm(F); m.bg(`
timur: I'm in! I'm in! Go, they've come through the door!
misha: Hold on to something!
timur: I'm holding on to you!`); await m.wait(4); m.bg(`
timur: Do you know that I've been washing his windows for two years? Savin's. On the eighth floor. He's never seen me. I'm a metre and a half from his nose, with a sponge.
misha: What does he do, when he thinks that he's alone?
timur: He practises. He smiles at the glass. He says, "Good afternoon, my friend." Then he says it again, a bit warmer.
misha: ...That's the saddest thing that I've ever heard.
timur: And he's got two of everything. Two coats, two pens, two telephones. On Mondays a man comes in with a trolley, and he takes away a copy of every sheet of paper. I've seen it. I washed round it.
misha: A copy of what?
timur: Of everything. Of all of us. You didn't burn it, Nine. You burnt the first one.`); await m.fly([[96, -330, 6]], 'Land back on Red Square', 30); await m.until(() => Math.hypot(v.vx || 0, v.vz || 0) < 2 && v.y - w.ground(v.x, v.z, v.y + 1, true) < 2.2); for (const a of F) m.A.remove(a); await m.out('Get out'); m.A.unseat(e); await m.scene(`
misha: Two of everything.
timur: In a building with no sign on it, out past the third ring. It goes there by lorry, once a month. I can show you which windows.
misha: You're not afraid of heights at all?
timur: Up there? No. Up there nobody's ever asked me for anything. It's down here that I get dizzy.`); m.leave('timur'); } } ] },

{ id: 'yoghurt', name: 'Yoghurt', ru: 'Йогурт', ch: 'Act IV · The Twelve', at: 'rival', pay: 0, call: `
buyer: Good evening, Mister Orlov. It's Lang. You've got two hundred million of mine. I've got a man called Gennady.
misha: Three.
buyer: I beg your pardon?
misha: He's Number Three. What do you want?
buyer: I want my money. And I want you to come quickly. He's been talking since Thursday. He's telling my men about the customs tariff on frozen fish. One of them has asked for leave.`, stages: [
  { at: 'rival', hour: 22.4, weather: 'fog', run: async m => { const c = m.at('rival', 9, 0), S = m.spots(c[0], c[1], 4, 3, 9), real = m.flags.money === 'chip'; const b = m.cast('buyer', c[0], c[1], c[2]), ge = m.cast('gena', ...S[0]); m.keep(ge, 'Gennady was killed'); const F = S.slice(1).map(s => { const a = m.foes([s], { gun: 'pistol', hp: 75, ids: ['security-male-01'] })[0]; a.team = 'npc'; return a; }); await m.go([c[0], c[1]], 'Meet Lang at the customs depot', { r: 4.5, foot: 1 }); await m.scene(`
gena: ...whereas herring, and people don't know this, herring is under a completely different heading. Zero three zero three, five one.
buyer: Please. Take him.
gena: Good evening! Are you the taxi? I was just explaining about herring.
buyer: Two bags, Mister Orlov. As agreed.`); let paid = 0, bad = 0; if (real) { const q = await m.ask('The bags hold Lang\'s two hundred million. It\'s real', ['Give him the money. A man is worth more', 'Give him the other two bags, the ones with the yoghurt']); paid = !q; }
    if (!paid) { m.T.objective(null); await m.say(real ? `misha: Here. Two bags. It's all there.` : `
misha: Here. Two bags. It's all there.
misha: Every rouble. You can smell it from here.`); const B = [['Lang weighs a bag in his hand: "It\'s very cold"', ['"It spent the night in the van. In the refrigerator"', '"Is it? I hadn\'t noticed"'], 0], ['Lang reaches for the zip', ['"Don\'t open it!"', '"Open it. And count it, here, in the street, with the lights on"'], 1], ['Something in the bag goes "slop"', ['"That\'s the rain"', '"That\'s your two hundred million, settling down"'], 1]]; for (const [q, o, r] of B) { const a = await m.ask(q, o); bad += a === r ? 0 : 1; m.T.big('', a === r ? 'He believes you' : 'He looks at you a second too long'); await m.wait(1.4); } }
    m.flags.lang = paid ? 'paid' : 'yoghurt'; await m.scene(paid ? `
buyer: You're giving it back. All of it.
misha: You've got a man. I've got paper.
buyer: Do you know, I've done business in forty countries. I've never once been paid in full by somebody who could have run away.
buyer: So I'll give you something for the change. Savin still owes me a list. He's got a second copy of it, in a building without a sign. He's moving it on Thursday, on the Ring, after midnight. I'd be very sorry if anything held up the traffic.` : bad > 1 ? `
buyer: Mister Orlov. There's a strawberry on my shoe.` : `
buyer: Good. Thank you. You may keep the herring man.
gena: It isn't only herring!
misha: Come on, Gennady. Get in the car. Walk. Don't run. Talk about fish.`); m.A.follow(ge); const v = m.taxi(); if (paid) { m.leave('buyer', m.W('rival').x, m.W('rival').z); for (const a of F) m.unblip(m.T.blips.find(q => q.o === a)); await m.ride('gena', 'Get in your taxi and pick up Gennady'); return; }
    if (bad > 1) { for (const a of F) a.team = 'foe'; m.alarm(F); m.leave('buyer', m.W('rival').x, m.W('rival').z); if (!m.P.has.pistol) m.gun('pistol', 36); await m.kill(F, 'Fight your way out'); await m.ride('gena', 'Get in your taxi and pick up Gennady'); } else { await m.ride('gena', 'Get in your taxi and pick up Gennady'); m.bg(`
buyer: Mister Orlov! What is this? What IS this?
gena: Is he shouting about the yoghurt? That's heading zero four zero three.`); m.leave('buyer', m.W('rival').x, m.W('rival').z); for (const a of F) a.team = 'foe'; m.alarm(F); } } },
  { at: 'rival', car: 1, run: async m => { m.aboard('gena'); if (m.flags.lang !== 'paid') { const H = m.hunters(2, { gun: 'pistol', d: 75, lim: 29, acc: 1.6 }); m.bg(`
gena: Are those the same gentlemen? They were so attentive! One of them wept!
misha: Gennady, get your head down!
gena: Of course, technically, a head is heading zero five zero four.`); await m.shake(H, 'Lose Lang\'s men', { t: 6, d: 155, min: 25 }); } await m.drive('books', 'Take Gennady to the Professor\'s cellar', `
gena: I used to work at that depot, you know. Nineteen years. I know every number in the book.
misha: So how did you end up with a number of your own?
gena: I noticed something. A container of yoghurt that weighed too much. I told my boss. I told him for three hours. And in the end he said, Gennady, you've got a very interesting debt.
misha: You found Lang's money. You found it before anybody.
gena: I find everything. It's only that by the time I've finished telling people, they've gone.
misha: ...I'm still here.
gena: Yes. I noticed that as well. Shall I tell you about sprats?
misha: Is it a long way to go with sprats?
gena: It's as far as the Arbat.
misha: Then go on.`, { r: 15 }); m.ditch('gena'); m.cast('professor', ...m.at('books', 3, 1)); await m.scene(`
professor: Another one! What does this one do?
gena: Do you know what's interesting about chess? Under the tariff, it's a toy.
professor: ...
professor: Come in. Come in at once, and say that again to my face.`); m.leave('gena', m.W('books').x, m.W('books').z); m.leave('professor', m.W('books').x, m.W('books').z); await m.say(m.flags.lang === 'paid' ? `misha: Thursday, on the Ring, after midnight. All right, Mister Lang. I'd be sorry too.` : `misha: Everybody that's alive is in one cellar. I'll go home for ten minutes. I'll just get my jacket.`); } } ] },

{ id: 'taken', name: 'Room Without a Number', ru: 'Комната без номера', ch: 'Act IV · The Twelve', at: 'home', pay: 0, call: `
misha: Ten minutes. The jacket, the photo, and a clean shirt. I haven't slept in my own bed since the warehouses. I can hear it from here.`, stages: [
  { at: 'home', hour: 3.1, weather: 'cloudy', run: async m => { const Q = await m.enter('home', 'Go up to your flat', Q => { Q.dim = .25; m.into(Q, 'thug', -1.4, 4.4, 1); }); await m.wait(.5); await m.scene(`
thug: You need a new lock.
misha: I need a new everything. Who let you in?
thug: He's very hurt, you know. He keeps saying, I gave him tea.
misha: Tell him that it was too sweet.
thug: You can tell him yourself. No, wait. You can't. You'll be asleep.`); m.audio.impact?.(m.P, 'body', 1); m.g.shake = 1; await m.black(() => { m.free(); Q.dim = 1; }); } },
  { at: 'cellar', hour: 4.2, weather: 'clear', run: async m => { let Q; await m.black(async () => { Q = await m.room('cellar', { in: [0, 9, 0] }); Q.dim = .12; Q.locked = 1; m.P.gun = null; }); m.flags.kit = { ...m.P.has }; m.P.has.pistol = 0; m.P.has.ak = 0; await m.say(`
misha: ...Ow. All right. Hands, two. Feet, two. Head, one and a half.
misha: It's dark. It smells of paint. There's no phone, and there's no jacket either. I went back for the jacket.`); m.audio.ui(1.2); await m.wait(1); await m.say(`
vera: Attention. This is a test of the fire alarm. This is only a test.
misha: ...Dispatcher?
vera: Would the taxi driver in the cellar please not answer. There are microphones, but there are no speakers for you to shout into. This building is a branch office. I've still got the password for the announcements.
vera: I can see you on the camera. I can see all three of them too. I'm going to read out the safety rules. When I say go, you go. When I say stop, you don't even breathe. Do you understand? Don't nod. It's dark. I'm joking. I can see you nodding.`); const R0 = { go: [`vera: Passengers may proceed to the platform.`, `vera: Please walk. Do not run.`, `vera: The doors are opening. Mind the gap.`, `vera: Proceed calmly to the exit.`], stop: [`vera: Stand clear. Do not move.`, `vera: Please remain where you are.`, `vera: Attention. The train is not stopping here.`, `vera: Wait for the signal.`] }; let stop = m.dark({ ...R0, cb: () => m.T.lost('They heard you moving') }); const go = async (u, v, t, h) => { const p = m.g.rooms.at(Q, ...m.open(Q, u, v)); await m.use(p[0], p[1], t, h, { r: 1.7 }); }; await go(-3, Q.dp - 2, 'Feel along the wall for something sharp. Walk only when Vera says so', 'Cut the rope'); await go(3, 6, 'Find the fuse box', 'Pull out the fuse'); Q.dim = .03; m.audio.click?.(); await go(0, 2, 'Get to the door', 'Pick the lock'); Q.locked = 0; stop(); await m.say(`
vera: The first part of the test is over. There are two of them in the yard. The third one's asleep. He's got a photograph of a dog on his desk, so please don't wake him.
misha: Why are you doing this? If they trace it...
vera: Smoking is not permitted anywhere in the building. ...Because I read out an address once, Nine, and then I went home. I'm not going home until I've heard the door.`); m.free(); } },
  { at: 'cellar', run: async m => { const w = m.W('cellar'), c = m.at('cellar', 9, 0); m.P.gun = null; const L = m.spots(c[0], c[1], 3, 5, 18).map(([x, z]) => { const a = m.A.add('security-male-01', x, z, m.R() * 6, { near: 1, hp: 80 }); a.path = [[x, z], ...m.spots(c[0], c[1], 2, 5, 22)]; m.blip(a, '#5b8cff'); return a; }); let hot = 0; const stop = m.sneak(L, { d: 13, cb: () => { hot = 1; for (const a of L) { a.team = 'foe'; m.A.attack(a); } m.bg(`guard: He's out! The taxi driver's out!`); } }); m.bg(`vera: Would the owner of the yellow taxi please collect it. It's on the corner, and the keys are in it. They aren't very bright.`); const r = m.A.road(w.x - w.nz * 80 + w.nx * 10, w.z + w.nx * 80 + w.nz * 10, { kerb: 1 }) || { x: w.x + 60, z: w.z, yaw: 0 }; const old = m.T.taxi; if (old) { m.T.taxi = null; m.A.dropCar(old); } const v = m.T.taxi = m.A.car('sedan', r.x, r.z, r.yaw, { role: 'taxi', paint: [1, .72, .05], dirt: .3 }); v.mine = 1; await m.getIn(v, 'Slip past the guards to your taxi'); stop(); if (hot) { const H = m.hunters(2, { gun: 'pistol', d: 70, lim: 28 }); await m.shake(H, 'Lose them', { t: 5, d: 150, min: 15 }); } await m.go('books', 'Drive to the Professor\'s cellar', { car: 1, r: 16 }); m.T.kit(); m.audio.ring(); await m.wait(1); await m.say(`
vera: I heard the door.
misha: Which one?
vera: Yours. The taxi's got a very particular door.
misha: Thank you, Vera.
vera: ...You said my name.
misha: It's quicker than Dispatcher.
vera: Yes. It's quicker. Good night, Misha.`, { phone: 1 }); } } ] },

{ id: 'one', name: 'Number One', ru: 'Номер первый', ch: 'Act IV · The Twelve', at: 'safe', pay: 0, call: `
vera: There's one folder left, Misha. Number One. It's the oldest. It's so old that it was filled in by hand.
misha: Who is it?
vera: It says, "Alimov, Rustam. Debt, one funeral. Term, unlimited."`, stages: [
  { at: 'safe', hour: 15.6, weather: 'rain', run: async m => { const ok = m.flags.rustam === 'spared'; const Q = await m.enter('safe', ok ? 'Go to Rustam\'s flat' : 'Search the empty flat of Number One', Q => { if (ok) m.sitIn(Q, 'rustam'); }); if (ok) await m.scene(`
rustam: I thought that you'd come with a gun.
misha: I thought that you'd be gone.
rustam: Where to? I've never been anywhere that he didn't send me.
misha: You're Number One.
rustam: My father died in ninety-nine. I was nineteen. The funeral cost four hundred dollars. Savin paid. He said, don't thank me, my friend. Twenty-five years, and I still haven't worked out how much is left.
rustam: I kept something. I'm not good at writing. But every time, afterwards, I wrote down a name. I put them in tins, and I put the tins in places where I'd see them when I drove past. So that it wouldn't get easy.
misha: How many?
rustam: Three tins. I can't say where they are. I've tried. I can only say what they're next to.`); else { const p = m.inR(Q, 1.2, 4.2); await m.use(p[0], p[1], 'Look round the room', 'Look in the drawer', { r: 2 }); await m.say(`
misha: One chair. One cup. One plate. The bed's made like in a barracks. There's nobody that I should ring.
misha: And a notebook. "Father's funeral, four hundred dollars. Paid by G. A. S." That's the first page. Nineteen ninety-nine. He was nineteen.
misha: Then there's nothing for years. And then, "I can't say the names, so I've put them in tins. Three tins, where I'll see them when I drive past. So that it won't get easy."
misha: ...He was going to tell somebody. He only needed somebody to drive him.
misha: I did that. I closed that folder myself.`); } m.free(); } },
  { at: 'safe', run: async m => { const ok = m.flags.rustam === 'spared', v = m.taxi(); if (ok) { m.cast('rustam', ...m.at('safe', 3, 1)); } await m.getIn(v, 'Get in your taxi'); if (ok) await m.ride('rustam', 'Pick up Rustam'); m.g.police.off = 0; const T = [[[-30, -835], ok ? `
rustam: The first one. There are four horses there, and they've never got anywhere. They're on a roof. On some nights you can hear music.` : `misha: The first tin. "Four horses on a roof, and they've never got anywhere. On some nights you can hear music."`, ok ? `
rustam: There. Behind the third column. A tea tin, from Ceylon.
misha: Four names.
rustam: Two of them are alive. I let them go, and I told him that I hadn't. I never told anybody. It felt like stealing.` : `
misha: Behind the third column. A tea tin, from Ceylon. Four names. And next to two of them he's written, "Let go. Didn't say."
misha: You could have told me that. On the bridge. You just knelt there.`, 'where music and four horses are'], [[-760, 700], ok ? `
rustam: The second one. It was a church. Then it was a swimming pool. Then it was a church again. My father used to swim there, in the winter, with the steam.` : `misha: The second one. "It was a church, then it was a swimming pool, then it was a church again. Papa swam there in the winter."`, ok ? `
rustam: Under the lamp post. I used to come here on the ninth, every month. I didn't go in. I don't know if one's allowed.
misha: What did you do?
rustam: I read. There's a good bench.` : `
misha: Under the lamp post. Five names. And a page of Pushkin, folded very small. He was allowed to go in, wasn't he? Somebody should have told him.`, 'where a church was once a swimming pool'], [[1500, 700], ok ? `
rustam: The last one. A tower with a star on it, where one river runs into another. You can see the bridge from there.` : `misha: The last one. "The tower with the star, where one river runs into another. You can see the bridge from there."`, ok ? `
misha: This one's newer.
rustam: Yes.
misha: There's only one name in it.
rustam: I wrote it four times. My hand wasn't... I wanted it to be legible.
misha: "Alexei Orlov. Smiled. Asked me whether I was cold."
rustam: He did ask me that.
misha: ...That's him. That's exactly him.` : `
misha: This one's newer. There's only one name in it. "Alexei Orlov. Smiled. Asked me whether I was cold."
misha: ...
misha: That's him. That's exactly him.
misha: You wrote it down. I'll give you that. You wrote it down.`, 'where two rivers meet under a tower']];
    for (const [i, [p, clue, found, short]] of T.entries()) { const r = m.A.road(p[0], p[1], { kerb: 1, r: 200 }) || { x: p[0], z: p[1] }, s = m.spots(r.x, r.z, 1, 3, 12)[0] || [r.x, r.z]; await m.say(clue); m.T.objective(`Find the place ${short}. Tin ${i + 1} of 3`); let t = 0, k = null, d0 = 1e9, bt = 14; m.g.goal = null; await m.until(dt => { t += dt; bt -= dt; const d = Math.hypot(m.P.x - s[0], m.P.z - s[1]); if (ok && bt < 0 && d > 90) { bt = 15; m.bg(d < d0 - 30 ? `rustam: Yes. This way.` : d > d0 + 30 ? `rustam: No. It's further away now.` : `rustam: I'm not sure.`); d0 = d; } if (t > 100 && !k) { k = m.mark(s[0], s[1], { r: 3 }); m.g.ui.toast('The place is on your map now', ''); } return d < 48; }); if (k) m.unmark(k); m.T.objective(null); await m.use(s[0], s[1], 'It\'s somewhere here. Get out and look', 'Take the tin', { r: 2.4 }); await m.say(found); }
    m.flags.tins = 1; } },
  { at: 'studio', run: async m => { const ok = m.flags.rustam === 'spared'; const v = m.taxi(); await m.getIn(v, 'Get in your taxi'); if (ok) m.aboard('rustam'); await m.drive('studio', 'Take the three tins to Dasha', ok ? `
rustam: What will she do with them?
misha: Read them out.
rustam: With my name?
misha: That's up to you. She's got two microphones.
rustam: I've never spoken into one. What does one say?
misha: Good evening. After that it comes by itself.` : `misha: Ten names, in tea tins. Dasha will know what to do with them. She'll read them out, and she'll read his as well. He was Number One, after all. He'd been in longer than any of us.`, { r: 15 }); if (ok) m.ditch('rustam'); m.cast('dasha', ...m.at('studio', 3, 1)); await m.scene(ok ? `
dasha: Misha. Do you know who that is, standing behind you?
misha: He's brought you something.
rustam: Good evening.
dasha: ...
dasha: Good evening. Are these what I think they are?
rustam: They're names. I'd like them back when you've finished. No. No, I wouldn't.` : `
dasha: Tea?
misha: Look inside.
dasha: ...Whose handwriting is this?
misha: Number One's.
dasha: And where is he?
misha: I closed him.
dasha: I'll read it like it's written, then. Slowly. He pressed so hard, look. It's gone through the paper.`); m.leave('dasha', m.W('studio').x, m.W('studio').z); if (ok) m.leave('rustam', m.W('studio').x, m.W('studio').z); } } ] },

{ id: 'strike', name: 'Go Slow', ru: 'Тихий ход', ch: 'Act IV · The Twelve', at: 'koltso', pay: 0, call: `
tamaz: Misha! The second copy's going tonight, round the Ring, in a lorry, with an escort! I've told a few colleagues!
misha: How many is a few?
tamaz: Do you remember when the city wanted to ban yellow? More than that!`, stages: [
  { at: 'koltso', hour: 0.6, weather: 'clear', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); m.g.police.off = 1; const p = m.ringway([[-600, -1980], [300, -2150], [1500, -1700], [2350, -900]]), S = [0]; for (let i = 1; i < p.length; i++) S.push(S[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const at = d => { let i = S.findIndex(q => q >= d); if (i < 1) i = i < 0 ? p.length - 2 : 1; return [p[i][0], p[i][1], Math.atan2(p[Math.min(i + 1, p.length - 1)][1] - p[i - 1][1], p[Math.min(i + 1, p.length - 1)][0] - p[i - 1][0])]; }; await m.go([at(150)[0], at(150)[1]], 'Drive to the Garden Ring. The convoy comes past here', { car: 1, r: 20 }); const V = [['gwagon', 34], ['truck', 14], ['gwagon', 0]].map(([k, d]) => { const [x, z, yaw] = at(d); const v = m.car(k, x, z, { exact: 1, yaw, paint: k === 'truck' ? [.8, .8, .82] : [.02, .02, .025], hp: 1 }); m.crew(v, ['security-male-01'], { quiet: 1 }); v.noenter = 1; v.ai = { k: 'path', p, lim: 6.4, calm: 1, cb: () => { } }; return v; }), t = V[1]; m.T.convoy = V; const b = m.blip(t, '#ff9d2e'); m.bg(`
vera: All drivers, this is the Dispatcher. Not that dispatcher. The other one. There's a white lorry on the Garden Ring, and it's in a hurry. There are three places where it can turn off. I'd like there to be none.
misha: You're on the taxi frequency!
vera: I've wanted to say "all drivers" since I was seven.`, { phone: 1 }); const D = [700, 1270, 1830], Y = [`
driver: Car four one one. I'm across the first one. I've broken down. It's very sad.
driver2: Car zero seven. I've broken down as well! It's catching!`, `
driver: That's the second. There are six of us here. We're looking for a contact lens.`, `
driver2: Third turning's shut! There's forty of us! Somebody's brought a guitar!`]; for (let i = 0; i < 3; i++) { const [x, z, yaw] = at(D[i]), k = m.mark(x, z, { r: 7, car: 1 }); m.T.objective(`Get ahead of the convoy, and stop at the turning: ${i} of 3 closed`); await m.until(() => { let d = 1e9, q = 0; for (let j = 0; j < p.length; j++) { const e = Math.hypot(p[j][0] - t.x, p[j][1] - t.z); if (e < d) { d = e; q = S[j]; } } const left = D[i] - q; m.T.meter(`The convoy is ${Math.max(0, left) | 0} m from the turning`, left / 600, left < 180); if (left < 12) m.T.lost('The convoy turned off the Ring'); return m.P.veh && Math.hypot(m.P.x - x, m.P.z - z) < 11 && Math.hypot(m.P.veh.vx, m.P.veh.vz) < 3; }); m.unmark(k); m.T.meter(null); m.T.objective(null); const nx = -Math.sin(yaw), nz = Math.cos(yaw), o = 9; for (const e of [0, 1]) { const q = m.A.road(x + nx * (o + e * 6), z + nz * (o + e * 6), { kerb: 1 }); if (q && Math.hypot(q.x - m.P.x, q.z - m.P.z) > 6) { const c = m.car('sedan', q.x, q.z, { exact: 1, yaw: q.yaw, role: 'taxi', paint: [1, .72, .05] }); c.blink = 1; m.audio.horn(c, 1); } } m.bg(Y[i]); await m.wait(.5); }
    const [ex, ez, ey] = at(2350); for (const o of [-6, -2, 2, 6]) { const c = m.car('sedan', ex - Math.sin(ey) * o, ez + Math.cos(ey) * o, { exact: 1, yaw: ey + 1.4, role: 'taxi', paint: [1, .72, .05] }); m.audio.horn(c, 1); } await m.go([at(2325)[0], at(2325)[1]], 'Get to the roadblock before the convoy', { car: 1, r: 16 }); m.T.objective('Wait for the convoy'); await m.until(() => { const d = Math.hypot(t.x - ex, t.z - ez); for (const v of V) if (v.ai) v.ai.lim = Math.max(1.5, Math.min(17, (Math.hypot(v.x - ex, v.z - ez) - 24) * .3)); return d < 44; }); for (const v of V) v.ai = null; m.unblip(b); m.T.objective(null); await m.until(() => Math.hypot(t.vx, t.vz) < 1.2); } },
  { at: [1250, -1750], run: async m => { let t = m.g.fleet.list.includes(m.T.convoy?.[1]) ? m.T.convoy[1] : null; if (!t) { t = m.car('truck', m.P.x + 8, m.P.z + 8, { kerb: 1, paint: [.8, .8, .82] }); t.noenter = 1; } const c = [t.x, t.z]; await m.out('Get out'); const S = m.spots(c[0], c[1], 8, 4, 13); const G = m.foes(S.slice(0, 4), { hp: 80, ids: ['security-male-01'] }), a = m.cast('driver', ...S[4]), b = m.cast('driver2', ...S[5]), z = m.cast('tamaz', ...S[6]); for (const q of [a, b, z]) { q.team = 'ally'; q.hp = 600; } await m.say(`
guard: Move the cars! This is private property!
driver: Which? The lorry, or the road?
driver2: My clutch has gone.
driver: Mine too.
tamaz: Mine went in nineteen eighty-seven!`); for (const g of G) { g.team = 'foe'; m.A.attack(g); } await m.brawl(G, 'Fight the escort, side by side with the taxi drivers'); for (const q of [a, b, z]) { q.team = 'npc'; m.A.stand(q); } await m.go(c, 'Open the back of the lorry', { r: 5, foot: 1 }); m.audio.impact?.(m.P, 'metal', .8); await m.scene(`
tamaz: Mother of God. It's folders to the ceiling.
driver: That's my name. That's my name there, look. Eighty thousand, for a gearbox. I thought that I was the only one.
driver2: Here's mine. Here's my wife's. ...She never told me.
misha: Everybody thinks that they're the only one. That's how it works.`); const q = await m.ask('Eleven tonnes of names, and it\'s a windy night', ['Burn it, here on the Ring', 'Let everybody find their own folder']); m.flags.copy = q ? 'found' : 'burnt'; if (!q) { const F = m.spots(c[0], c[1], 3, 4, 8).map(p => [p[0], m.g.world.ground(p[0], p[1], 1e9), p[1]]), off = m.blaze(F, 1.8); await m.scene(`
tamaz: Has anybody got a light?
driver: I gave up smoking!
driver2: I didn't!
misha: Stand back. Further than you think.
driver: It's warm. Four years I've been cold because of that thing, and look at it, it's warm.`); await m.wait(3); off(); } else await m.scene(`
misha: Take your own. Then ring everybody that you see in there, and tell them where it is.
driver: Now? It's one in the morning.
misha: They're awake. People who owe money are always awake.
driver2: Hello? Mama? It's me. No, nothing's happened. Mama, listen. I'm standing on the Ring, and I've got you in my hand.`); m.audio.ring(); await m.wait(1); await m.say(`
vera: All drivers, this is the Dispatcher. Thank you. You may be repaired now.
driver: Car four one one. It's a miracle.
vera: Misha. Twelve folders were stamped closed. I've been through them. Ten of them are breathing.
misha: Kostya. And Lyosha.
vera: Yes. But the other ten were in one room last night, arguing about herring. I could hear them through the floor.
misha: He's got no paper left. He's got no copies. He's got one phone, and it's in my pocket.
vera: So what do we do?
misha: We tell everybody. Out loud.`, { phone: 1 }); m.g.police.off = 0; for (const n of ['driver', 'driver2', 'tamaz']) m.leave(n); } } ] },
];

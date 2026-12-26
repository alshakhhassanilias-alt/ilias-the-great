// Act IV. The Twelve: Savin closes every folder, and one taxi has to be faster
import { CAST } from './cast.js';
export const ACT4 = [
{ id: 'burn', name: 'Paper Burns', ru: 'Бумага горит', ch: 'Act IV · The Twelve', at: 'store1', pay: 0, call: `
tamaz: I'm ready! I'm all in black! Three warehouses, Misha, and there's trucks full of paper at every one. Shoot the gas tanks. And stand back!`, stages: [
  { at: 'store1', hour: 3.2, weather: 'clear', run: async m => m.burn('store1', 1, `
vera: That's the first one. Two trucks. I told the guards it was a fire drill, so be quick.`) },
  { at: 'store1', car: 1, run: async m => { await m.go('store2', 'Drive to the second warehouse', { car: 1, r: 60, fast: 1, time: 290, late: 'They moved the paper' }); } },
  { at: 'store2', run: async m => m.burn('store2', 2, `
tamaz: Look at that! Look at it burn! That's somebody's mortgage!`) },
  { at: 'store2', car: 1, run: async m => { await m.go('store3', 'Drive to the last warehouse', { car: 1, r: 60, fast: 1, time: 330, late: 'They moved the paper' }); } },
  { at: 'store3', run: async m => { await m.burn('store3', 3, `
gleb: Mikhail. It's half past four in the morning. I can see three fires from my window.
misha: You should get some sleep.
gleb: I've still got the names. And I know which of them you care about.
misha: Then come down here yourself. You never come yourself, do you?`); m.heat(4, {}); await m.escape('Lose the police'); } } ] },

{ id: 'rollcall', name: 'Roll Call', ru: 'Перекличка', ch: 'Act IV · The Twelve', at: 'garage', pay: 0, call: `
vera: Nine. He's got twelve files on his desk, and he's stamping them. Closed. With tomorrow's date.
misha: All twelve of us?
vera: He doesn't know who helped you. So he's getting rid of everybody.`, stages: [
  { at: 'garage', hour: 20.8, weather: 'cloudy', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); m.bg(`
vera: Three of them can't run. Zina's got her hip. Pavel's sick, he's in the hostel. Vika's nine months pregnant. The cars have already left.
misha: Who's first?
vera: I don't know, Misha. I can't tell. Just go!`, { phone: 1 }); m.g.police.off = 1;
    const L = [['zina', 'zina', 'Zinaida Petrovna', 330], ['seven', 'hostel', 'Pavel', 540], ['vika', 'vika', 'Vika', 740]].map(([n, w, s, t]) => ({ n, w, s, t })), got = m.T.fails && m.T.memo?.id === 'rollcall' ? m.T.memo.got : (m.T.memo = { id: 'rollcall', got: [] }).got; for (const e of L) if (got.includes(e.n)) { e.ok = 1; m.aboard(e.n); } const clock = m.task(dt => { for (const e of L) if (!e.ok && !e.near) { e.t -= dt; if (e.t < 0) { m.T.lost(`They got to ${e.s} first`); return false; } } const o = L.filter(e => !e.ok && !e.near); m.T.meter(o.map(e => `${e.s} ${e.t / 60 | 0}:${String(e.t % 60 | 0).padStart(2, '0')}`).join('   '), Math.min(...o.map(e => e.t)) / 200, o.some(e => e.t < 60)); if (!o.length) { m.T.meter(null); return false; } });
    const K = L.map(e => { const p = m.at(e.w, 3.2, 1), w = m.W(e.w), r = m.A.road(w.x + w.nx * 3, w.z + w.nz * 3, { kerb: 1 }) || w; e.x = r.x; e.z = r.z; return e.ok ? null : m.mark(r.x, r.z, { r: 5, car: 1 }); });
    while (L.some(e => !e.ok)) { m.T.objective('Fetch all three, in any order, before Savin\'s men do'); let e; await m.until(() => { e = L.find(e => !e.ok && Math.hypot(e.x - m.P.x, e.z - m.P.z) < 15); return e && m.P.veh && Math.hypot(m.P.veh.vx, m.P.veh.vz) < 2.5; }); e.near = 1; m.unmark(K[L.indexOf(e)]); m.T.objective(null); const p = m.at(e.w, 1.6, .8); m.cast(e.n, ...p).hp = 500; m.keep(m.T.cast[e.n], `${e.s} was killed`);
      if (e.n === 'vika') { const F = m.foes(m.spots(p[0], p[1], 3, 5, 14), { hp: 65 }); m.bg(`
vika: Get your hands off me! I'm pregnant, you moron!
misha: Hey! Leave her alone!`); await m.brawl(F, 'Fight off the men at Vika\'s door'); }
      await m.ride(e.n, `Stop next to ${e.s}`); await m.say(e.n === 'zina' ? `
zina: You remembered.
misha: I said I'd come.
zina: Everybody says that, dear. Help me with my bag.` : e.n === 'seven' ? `
seven: Two guys came to my room.
misha: Where are they now?
seven: In my room.
misha: I thought you had a fever.
seven: I do. [cough] I'm not at my best.` : `
vika: Don't look at me like that. I'm not having it in your car.
misha: When's it due?
vika: Tuesday.
misha: What's today?
vika: Tuesday.`); e.ok = 1; got.push(e.n); }
    m.T.meter(null); } },
  { at: 'vika', car: 1, run: async m => { m.aboard('zina', 'seven', 'vika'); await m.drive('garage2', 'Take everybody to Tamaz\'s other garage', `
vika: So who are you?
seven: Seven.
vika: Oh! I'm Eleven. You used to leave packages in my pram.
seven: You said there was a baby in it.
vika: [laugh] I said there'd be one soon!
zina: I'm Two, dears. Did you two really never meet?
seven: They told us you'd turn us in.
vika: They told me Nine was dead.
misha: He is. I'm his brother.
zina: I'm sorry, sweetheart. He was a lovely boy.`, { r: 15 }); const p = m.at('garage2', 3, -1); m.cast('tamaz', ...p); await m.out('Get out: Tamaz is waiting'); for (const n of ['zina', 'seven', 'vika']) m.ditch(n); await m.go([p[0], p[1]], 'Go to Tamaz', { r: 4, foot: 1 }); await m.scene(`
tamaz: Come in, come in! My other garage. Even my wife doesn't know about this one.
zina: Is there tea?
tamaz: There's tea, there's a heater, and there's eleven sofas.
vera: Nine, I've been calling the rest. Six is on her way. Five's driving. Ten's coming on his own. Eight isn't answering. And Three... his door's open, and his soup's still warm.
misha: And Twelve?
vera: I called him too. I know. I just called him anyway.`); for (const n of ['zina', 'seven', 'vika', 'tamaz']) m.leave(n, m.W('garage2').x, m.W('garage2').z); } } ] },

{ id: 'brakes', name: 'No Brakes', ru: 'Без тормозов', ch: 'Act IV · The Twelve', at: 'garage2', pay: 0, call: `
nina: Misha? It's Nina. It's my husband. He's in his truck on the Garden Ring, and he can't stop. Somebody cut his brakes.
misha: How long has he been driving?
nina: Forty minutes. He told me he was enjoying the view.`, stages: [
  { at: 'garage2', hour: 23.4, weather: 'clear', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); const p = m.ringway([[809, 2267], [-45, 2324], [-1213, 1922], [-1735, 1601], [-2106, 1210], [-2220, 709], [-2264, 246]]), v = m.car('truck', p[0][0], p[0][1], { exact: 1, yaw: Math.atan2(p[2][1] - p[0][1], p[2][0] - p[0][0]), paint: [.16, .3, .5], dirt: .7, hp: 1 }); v.noenter = v.kin = 1; m.aboardIn(v, 'arkady', 0); v.ai = { k: 'path', p, lim: 13, calm: 1, cb: () => m.T.lost('Arkady went into the tunnel at Smolenskaya with no brakes') }; m.g.police.off = 1; const b = m.blip(v, '#e8b86a'); m.failIf(() => v.hp < .12 && 'The lorry was wrecked'); m.bg(`
arkady: Hello? Is that the taxi? Sorry to bother you.
misha: Where are you now?
arkady: Just passed the zoo. Again.
misha: What about the handbrake?
arkady: Yeah, it came off. It's here on the seat.`, { phone: 1 }); m.T.objective('Catch up with the lorry'); await m.until(() => Math.hypot(v.x - m.P.x, v.z - m.P.z) < 28); m.bg(`
misha: I'm right behind you! I'm going to get in front, and you're going to run into me! Gently!
arkady: Into your car? Are you sure?
misha: No! Keep the wheel straight!`, { phone: 1 }); await m.lean(v, 'Get right in front of the lorry, and let it push against you', { line: [`
arkady: Okay! I'm touching you!
misha: Good! Hold it there!`, `
arkady: Is this working? I don't think this is working!
misha: Give it a second!`, `
arkady: It's slowing down! Oh, thank God, it's slowing down!`] }); m.unblip(b); m.g.police.off = 0; await m.wait(1); const a = m.T.cast.arkady; m.A.unseat(a); m.A.stand(a); await m.out('Get out'); await m.go([a.x, a.z], 'Go and see how he is', { r: 3, foot: 1 }); await m.scene(`
arkady: [sigh] I broke your bumper.
misha: I've got another one. Are you okay?
arkady: I'm fine. Is she there? Where we're going?
misha: She's there.
arkady: How's my hair?`); await m.ride('arkady', 'Get back in your taxi and pick up Arkady'); } },
  { at: 'garage2', car: 1, run: async m => { m.aboard('arkady'); await m.drive('garage2', 'Take Arkady to his wife', m.flags.six !== 0 ? `
arkady: You're the one who covered for her. The weather thing.
misha: It's the only thing I could think of.
arkady: She still does it. She calls me up and says, what's the weather like? [chuckle] And I say, it's getting better.` : `
arkady: You're the one who told them about us.
misha: Yes.
arkady: They took the phone box away. She didn't call for two months. I thought she was dead.
misha: I'm sorry.
arkady: Yeah. Well. You just stopped a truck for me. So.`, { r: 15 }); m.ditch('arkady'); const w = m.W('garage2'), p = m.at('garage2', 4, 1.2); const a = m.cast('arkady', m.P.x + 1.6, m.P.z + 1.2), n = m.cast('nina', ...p); m.A.go(a, p[0] + w.nx * 1.1, p[1] + w.nz * 1.1, { r: .6, cb: () => m.A.face(a, n) }); m.A.face(n, a); await m.wait(2.6); await m.scene(`
nina: Hi.
arkady: Hi.
nina: You've lost weight.
arkady: You told me to.
nina: [laugh] How long have we got?
arkady: I don't know. Nobody told me.
nina: Nobody told me either.`); await m.wait(2); await m.say(`misha: I'll, uh. I'll go check on the car.`); m.leave('nina', w.x, w.z); m.leave('arkady', w.x, w.z); } } ] },

{ id: 'birth', name: 'Medium Speed', ru: 'Средняя скорость', ch: 'Act IV · The Twelve', at: 'garage2', pay: 0, call: `
vika: Misha? It's Vika. So, you know how I said I wasn't having it in your car?`, stages: [
  { at: 'garage2', hour: 3.4, weather: 'rain', run: async m => { m.cast('vika', ...m.at('garage2', 3, .6)); await m.getIn(m.taxi(), 'Get in your taxi'); await m.ride('vika', 'Help Vika into the car'); m.bg(`
vika: Go! Go, go, go! Wait, slow down! No, go!
misha: Fast or slow?
vika: Yes!`); await m.wait(5); } },
  { at: 'garage2', car: 1, run: async m => { m.aboard('vika'); m.g.police.off = 1; const stop = m.smooth({ t: 480, why: 'It was too rough. Vika couldn\'t bear it' }); await m.drive('clinic', 'Get Vika to the clinic. Fast, but smoothly', `
vika: Talk to me! Say something! Anything!
misha: Um. What did you do before all this?
vika: I was a librarian! Ow, ow, ow!
misha: Breathe. In through your nose.
vika: I am breathing! Do you know why I borrowed the money? For him! For the treatment! Four hundred thousand!
misha: He'd better be cute, then.
vika: [laugh] Don't make me laugh! It hurts!
misha: Two minutes. Hold on to the handle.
vika: I broke the handle!
misha: That's okay. Everybody breaks that handle.
vika: What if he asks me one day? What I did all this year?
misha: Tell him you got him here.`, { r: 16, fast: 0 }); stop(); m.g.police.off = 0; m.ditch('vika'); m.cast('doctor', ...m.at('clinic', 3, -1)); await m.scene(`
doctor: You again? Who got shot?
misha: Nobody! She's having a baby!
doctor: A baby? Oh. Oh! Get a wheelchair! Finally, a normal one!`); m.leave('vika', m.W('clinic').x, m.W('clinic').z); m.leave('doctor', m.W('clinic').x, m.W('clinic').z); await m.wait(1.5); } },
  { at: 'clinic', hour: 6.6, weather: 'fog', run: async m => { await m.enter('clinic', 'Go in and wait', Q => { m.into(Q, 'vika', 1.6, 4.2, 3); m.into(Q, 'doctor', -.4, 3.6, 0); }); await m.scene(`
doctor: Three point four kilos. He's loud, he's healthy, he's perfect.
misha: Is she okay?
vika: I'm right here. I'm great. I'm so tired.
vika: They put a tag on his wrist, and I lost it. I screamed at them to take it off.
misha: What did it say?
vika: Just his name. Just his name and his weight. [sniff] He doesn't owe anybody anything, Misha.
misha: What are you going to call him?
vika: Zina says if it's a boy, he's Kostya. Is that okay? Is it a bad idea?
misha: No. No, it's a good name. Get him a hat.`); m.free(); } } ] },

{ id: 'mole', name: 'Who\'s Talking', ru: 'Кто говорит', ch: 'Act IV · The Twelve', at: 'garage2', pay: 0, call: `
vera: Don't talk, just listen. Two men went to the clinic this morning, looking for Vika. She'd already left. But they knew which room, and they knew her name.
misha: Nobody knew that. Only us.
vera: Somebody in that garage called Savin last night. At twenty to ten, for one minute.`, stages: [
  { at: 'garage2', hour: 12, weather: 'cloudy', run: async m => { const N = ['zina', 'seven', 'nina', 'arkady', 'edik']; const Q = await m.enter('garage2', 'Go in, and talk to everybody', Q => { m.into(Q, 'zina', -2.4, 3, 1); m.into(Q, 'seven', -1.2, 4.6, 0); m.into(Q, 'nina', .5, 5.2, 0); m.into(Q, 'arkady', 1.4, 4.4, 0); m.into(Q, 'edik', 2.6, 2.8, 3); }); await m.say(`misha: It's one of them. Okay. I'll ask them all where they were at twenty to ten.`); const T = { zina: `
misha: Zina. Where were you last night, at twenty to ten?
zina: Playing cards with Pavel. From nine until ten. I've got his coat now.
misha: Did you see anybody on the phone?
zina: Not exactly. But there was a light under a blanket. Over by the wall.`, seven: `
misha: Pavel. Twenty to ten, last night.
seven: I was losing my coat to Zina.
misha: The whole time?
seven: The whole time. She never got up.`, nina: `
misha: Nina, did you call anyone last night?
nina: Who would I call? He's here.
nina: We were on that old back seat, over there. We just talked. I looked up, and it was eleven.`, arkady: `
misha: Arkady. Where's your phone?
arkady: In the truck, with the handbrake.
misha: And last night?
arkady: I was with Nina. Ask her. Ask anybody, they were all making fun of us.`, edik: `
misha: We haven't met. You're Ten, right?
edik: Edik. With respect, it's an honour. We've all heard about you.
misha: Did you call anyone last night?
edik: Me? No, no. With respect, my battery died at six. I was asleep. Over there by the wall, under the blanket.` }, seen = {}; while (Object.keys(seen).length < 5) { let who = 0; const H = N.filter(n => !seen[n]).map(n => { const a = m.T.cast[n], k = m.mark(a.x, a.z, { r: 1.1, route: 0 }), h = { ok: () => !who && Math.hypot(a.x - m.P.x, a.z - m.P.z) < 1.7, t: `Talk to ${CAST[n].name}`, f: () => who = n }; m.T.hints.push(h); return [h, k]; }); m.T.objective(`Talk to everybody: ${5 - H.length} of 5`); try { await m.until(() => who); } finally { for (const [h, k] of H) { m.T.hints = m.T.hints.filter(q => q !== h); m.unmark(k); } m.T.objective(null); } seen[who] = 1; await m.scene(T[who]); }
    const O = ['zina', 'seven', 'nina', 'edik'], q = await m.ask('Who rang Savin?', ['Zinaida Petrovna. She owes everybody', 'Pavel. He\'s killed for money', 'Nina. She\'s done secret calls before', 'Edik. The one with respect']), ok = O[q] === 'edik'; m.flags.mole = ok ? 'right' : 'wrong'; if (ok) { await m.scene(`
misha: Edik. Give me your phone.
edik: With respect, it's dead.
misha: Then why was it lit up under your blanket? I met a guy in a grey van, you know. He told me who sold me out. Said he was always saying "with respect."
edik: [sigh] He said he'd close my file. Just mine. It was one address, that's all. One minute.
seven: Let me talk to him.
misha: No, Pavel.
edik: I've got a mother too! You think you're the only ones?
zina: Sit down, you stupid boy. Nobody's going to hurt you.`); const d = await m.ask('What do you do with Edik?', ['Make him ring Savin, and give the wrong address', 'Take his phone and let him go']); m.flags.decoy = d === 0; await m.scene(d === 0 ? `
edik: Mr Savin? With respect... they're moving tonight. The river port. The north one. Yes. Thank you.
edik: He said, "Good boy."
misha: How do you feel?
edik: Sick. My hands are shaking. I lied to him. I actually lied to him.` : `
misha: Go home, Edik.
edik: What? Just like that?
misha: Go home to your mother. And don't ever let me see you again.
zina: You're too soft, Misha.
misha: Yeah. I know.`); if (d) m.leave('edik'); } else { await m.scene(`
misha: It was you.
arkady: What? No! Misha, no! Why would I do that?
misha: [sigh] I'm sorry. I haven't slept in two days.
seven: Hey. Where's the polite one?
nina: He was right here. The window's open.
zina: Well. There's your answer.`); m.drop('edik'); } m.free(); await m.wait(.6); await m.say(`misha: He knows where we are. We can't stay here another night. Where am I going to put a dozen people?`); } } ] },

{ id: 'bus', name: 'Night Service', ru: 'Ночной рейс', ch: 'Act IV · The Twelve', at: 'garage2', pay: 0, call: `
mama: Misha, Tamaz says you've got people sleeping on car seats. I called my old depot. Sergey's leaving us a bus.
misha: Mama, I can't drive a bus.
mama: I know. That's why I'm coming.`, stages: [
  { at: 'garage2', hour: 1.4, weather: 'wet', run: async m => { const w = m.W('garage2'), v = m.car('bus', w.x + w.nx * 14, w.z + w.nz * 14, { kerb: 1, hp: 1 }); v.story = 1; m.T.bus = v; m.cast('mama', ...m.at('garage2', 4, 1.5)); await m.scene(`
mama: Is everybody on?
misha: Everybody's on.
mama: Okay. It's twelve metres long, so take the corners wide. And brake early. You've got old people standing up back there.`); await m.getIn(v, 'Get in the bus'); for (const n of ['mama', 'zina', 'nina']) m.aboardIn(v, n, ['', 'mama', 'zina', 'nina'].indexOf(n)); m.failIf(() => v.hp < .14 && 'The bus broke down with everybody inside'); m.failIf(() => m.P.veh !== v && Math.hypot(v.x - m.P.x, v.z - m.P.z) > 30 && 'You left your passengers behind'); await m.drive('flowers', 'Stop at the flower shop. Two more passengers are waiting', `
mama: Hold on to something, please, everybody! He's new at this!
arkady: Do you stop in Tula?
nina: Sit down, Arkasha.
mama: You used to sit behind me when you were little, and call out the stops. Do you remember?
misha: I called them out wrong.
mama: So people would stay on longer. [chuckle] I knew.`, { r: 17 }); await m.say(`
florist: Is this it? Is this the bus?
tailor: Good evening. I brought a kettle.
mama: Get in, get in, it's cold! Doors closing!`); } },
  { at: 'flowers', car: 'bus', run: async m => { const v = m.T.bus = m.P.veh?.k === 'bus' ? m.P.veh : m.T.taxi; if (v === m.T.taxi) m.T.taxi = null; v.story = 1; for (const [i, n] of ['mama', 'zina', 'nina'].entries()) m.aboardIn(v, n, i + 1); m.failIf(() => v.hp < .14 && 'The bus broke down with everybody inside'); m.failIf(() => m.P.veh !== v && Math.hypot(v.x - m.P.x, v.z - m.P.z) > 30 && 'You left your passengers behind'); m.armour(v, .3); const n = m.flags.decoy ? 1 : m.flags.mole === 'right' ? 2 : 3; m.g.police.off = 1; const H = m.hunters(n, { gun: 'pistol', d: 95, lim: 21, acc: 1.9, crew: 1 }); await m.say(m.flags.decoy ? `
misha: There's only one car behind us. The rest must have gone to the river port.
edik: With respect. You're welcome.` : `
seven: Cars behind us. More than one.
mama: Who are they?
seven: Nobody you want on your bus.
mama: Then throw something at them!`); await m.volley(H, 'Get rid of the cars. When one is close behind, give the word', { hint: 'Shout "Now!"', line: [`
misha: Now!
mama: There go my pickles!`, `
misha: Now!
zina: Bye bye, dolly!`, `
misha: Now!
arkady: Ha! That was my handbrake!`, `
misha: Now!
tailor: Not the kettle! Okay, the kettle!`, `
misha: Now!
seven: Hold on. One second. Got the tyre.`] }); m.g.police.off = 0; const sq = m.A.road(-2196, -60, { kerb: 1 }); await m.drive([sq.x, sq.z], 'Stop at Smolenskaya, on the Ring. The Professor is waiting there', `
mama: Is everybody all right back there?
zina: I haven't had this much fun in years!
florist: Is it always like this on the night bus?
mama: Fridays are worse.`, { r: 17 }); for (const n of ['mama', 'zina', 'nina']) m.ditch(n); await m.stopped(); await m.out('Get out of the bus'); const S = m.spots(m.P.x, m.P.z, 4, 2, 8); m.cast('professor', ...S[0]); m.cast('mama', ...S[1]); m.cast('zina', ...S[2]); m.cast('nina', ...S[3]); await m.scene(`
professor: Good Lord. How many of you are there?
misha: You said there's a way out behind Dostoevsky. What's down there?
professor: A cellar. A big one. People hid in there during the war. Bring them in, bring them in.
professor: Two rules. Nobody smokes near the books, and nobody touches my chess game.
mama: Who are you playing?
professor: Myself. I'm losing.
mama: You took that corner by the bridge too wide, Misha. But nobody fell over. I'd have hired you.`); for (const n of ['professor', 'mama', 'zina', 'nina']) m.leave(n, m.W('books').x, m.W('books').z); } } ] },

{ id: 'roof', name: 'Eighth from the Top', ru: 'Восьмой сверху', ch: 'Act IV · The Twelve', at: 'garage', pay: 0, call: `
timur: Hello? Is this Nine? It's Timur, I'm Eight. I was washing windows on the New Arbat, and somebody pulled my rope up. I'm on the roof.
misha: Are they up there with you?
timur: They're on the stairs. I blocked the door. Please hurry.`, stages: [
  { at: 'garage', hour: 17.4, weather: 'clear', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); m.bg(`
tamaz: The helicopter's free! Take it! My cousin says he doesn't want to know!`, { phone: 1 }); await m.go([96, -290], 'Drive to the helicopter near Red Square', { r: 30, car: 1, time: 260, late: 'They broke down the door on the roof' }); } },
  { at: [60, -300], run: async m => { const v = m.car('heli', 96, -330, { exact: 1, yaw: 3 }), X = -1886, Z = -228, w = m.g.world, Y = w.roofAt(X, Z); v.story = 1; const e = m.cast('timur', X + 2, Z + 2, 0, { y: Y }); e.y = Y; e.cmd = { k: 'cower' }; m.keep(e, 'Timur was killed'); await m.getIn(v, 'Get in the helicopter'); m.failIf(() => v.hp < .1 && 'The helicopter crashed'); m.g.police.off = 1; const tb = m.countdown(170, 'They broke through the door'); m.bg(`
timur: Is that you? That noise?
misha: That's me! I've only done this once!
timur: What do you mean, once?`, { phone: 1 }); await m.fly([[X, Z, Y - w.C.terr(X, Z) + 14]], 'Fly to the tower on the New Arbat. Timur is on the roof', 60); m.bg(`
timur: I can see you! Come lower! Hold it still!
misha: This is still!`, { phone: 1 }); await m.hover(X, Y + 4, Z, 5, 'Hover low over the roof until he can jump in'); tb(); m.A.stand(e); m.A.seat(e, v, 1); await m.wait(.3); m.g.police.off = 0; const F = m.foes([[X - 7, Z - 4], [X - 6, Z + 3]], { gun: 'pistol', hp: 60, y: Y, acc: 2.4 }); for (const a of F) a.y = Y; m.alarm(F); m.bg(`
timur: I'm in! I'm in! They're through the door, go!
misha: Hold on!`); await m.wait(4); m.bg(`
timur: You know I wash Savin's windows? Two years now. He's never once looked at me.
misha: What does he do in there?
timur: He practises smiling. In the glass. I'm not kidding.
misha: That's creepy.
timur: And he's got copies. Of everything. Every Monday a guy comes with a cart and takes them away. You burned the originals, Nine. Not the copies.`); await m.fly([[96, -330, 6]], 'Land back on Red Square', 30); await m.until(() => Math.hypot(v.vx || 0, v.vz || 0) < 2 && v.y - w.ground(v.x, v.z, v.y + 1, true) < 2.2); for (const a of F) m.A.remove(a); await m.out('Get out'); m.A.unseat(e); await m.scene(`
misha: Where do the copies go?
timur: Some building past the third ring. No sign on it. They take it there by truck, once a month. I can show you.
misha: You're really not scared of heights, are you?
timur: No. It's down here I don't like.`); m.leave('timur'); } } ] },

{ id: 'yoghurt', name: 'Yoghurt', ru: 'Йогурт', ch: 'Act IV · The Twelve', at: 'rival', pay: 0, call: `
buyer: Mr Orlov. This is Lang. You've got two hundred million of mine, and I've got a man called Gennady. He's one of yours.
misha: Is he okay?
buyer: He's fine. He won't stop talking. Bring my money, and please, hurry.`, stages: [
  { at: 'rival', hour: 22.4, weather: 'fog', run: async m => { const c = m.at('rival', 9, 0), S = m.spots(c[0], c[1], 4, 3, 9), real = m.flags.money === 'chip'; const b = m.cast('buyer', c[0], c[1], c[2]), ge = m.cast('gena', ...S[0]); m.keep(ge, 'Gennady was killed'); const F = S.slice(1).map(s => { const a = m.foes([s], { gun: 'pistol', hp: 75, ids: ['security-male-01'] })[0]; a.team = 'npc'; return a; }); await m.go([c[0], c[1]], 'Meet Lang at the customs depot', { r: 4.5, foot: 1 }); await m.scene(`
gena: So herring is a completely different category from sprats, and people don't realise that.
buyer: Take him. Please. My men are begging me.
gena: Oh, hello! Are you the taxi?
buyer: The money first.`); let paid = 0, bad = 0; if (real) { const q = await m.ask('The bags hold Lang\'s two hundred million. It\'s real', ['Give him the money. A man is worth more', 'Give him the other two bags, the ones with the yoghurt']); paid = !q; }
    if (!paid) { m.T.objective(null); await m.say(real ? `misha: Here. It's all there.` : `
misha: Here. Two bags. It's all there.
misha: Every last bit. You can smell it from here.`); const B = [['Lang weighs a bag in his hand: "It\'s very cold"', ['"It spent the night in the van. In the refrigerator"', '"Is it? I hadn\'t noticed"'], 0], ['Lang reaches for the zip', ['"Don\'t open it!"', '"Open it. And count it, here, in the street, with the lights on"'], 1], ['Something in the bag goes "slop"', ['"That\'s the rain"', '"That\'s your two hundred million, settling down"'], 1]]; for (const [q, o, r] of B) { const a = await m.ask(q, o); bad += a === r ? 0 : 1; m.T.big('', a === r ? 'He believes you' : 'He looks at you a second too long'); await m.wait(1.4); } }
    m.flags.lang = paid ? 'paid' : 'yoghurt'; await m.scene(paid ? `
buyer: You're giving it all back.
misha: You've got a man. I've got paper.
buyer: Nobody's ever paid me back in full before. Not when they could've run.
buyer: So here's something for free. Savin's moving the copies on Thursday, on the Garden Ring, after midnight. It would be a shame if there was traffic.` : bad > 1 ? `
buyer: Mr Orlov. Why is this bag dripping?` : `
buyer: Good. We're done. Take him away.
misha: Come on, Gennady. Get in the car. Don't run. Just walk.
gena: Did I ever finish telling you about the herring?
misha: Keep walking.`); m.A.follow(ge); const v = m.taxi(); if (paid) { m.leave('buyer', m.W('rival').x, m.W('rival').z); for (const a of F) m.unblip(m.T.blips.find(q => q.o === a)); await m.ride('gena', 'Get in your taxi and pick up Gennady'); return; }
    if (bad > 1) { for (const a of F) a.team = 'foe'; m.alarm(F); m.leave('buyer', m.W('rival').x, m.W('rival').z); if (!m.P.has.pistol) m.gun('pistol', 36); await m.kill(F, 'Fight your way out'); await m.ride('gena', 'Get in your taxi and pick up Gennady'); } else { await m.ride('gena', 'Get in your taxi and pick up Gennady'); m.bg(`
buyer: Orlov! What is this? Is this yoghurt?
gena: Is he shouting about the yoghurt? What's wrong with it?
misha: Get in the car!`); m.leave('buyer', m.W('rival').x, m.W('rival').z); for (const a of F) a.team = 'foe'; m.alarm(F); } } },
  { at: 'rival', car: 1, run: async m => { m.aboard('gena'); if (m.flags.lang !== 'paid') { const H = m.hunters(2, { gun: 'pistol', d: 75, lim: 32, acc: 1.6 }); m.bg(`
gena: Are those the same guys? They were so nice to me!
misha: Get your head down, Gennady!`); await m.shake(H, 'Lose Lang\'s men', { t: 8, d: 155, min: 25 }); } await m.drive('books', 'Take Gennady to the Professor\'s cellar', `
gena: I worked in customs, you know. Nineteen years.
misha: So how'd you end up with a number?
gena: I found a truck full of yoghurt that weighed too much. I told my boss about it. I told him for about three hours.
misha: And then?
gena: And then he said I had a debt. I'd never borrowed anything in my life!
misha: You found Lang's money. Before anyone.
gena: Did I? [chuckle] People don't usually listen that long.
misha: I'm listening.
gena: Really? Okay. So, sprats.`, { r: 15 }); m.ditch('gena'); m.cast('professor', ...m.at('books', 3, 1)); await m.scene(`
professor: Another one! What does this one do?
gena: Did you know chess sets are taxed as toys?
professor: They're what? Come in here and say that again.`); m.leave('gena', m.W('books').x, m.W('books').z); m.leave('professor', m.W('books').x, m.W('books').z); await m.say(m.flags.lang === 'paid' ? `misha: Thursday, on the Ring, after midnight. Thanks, Mr Lang.` : `misha: They're all in one place. They're all safe. I'll just run home and get my jacket.`); } } ] },

{ id: 'taken', name: 'Room Without a Number', ru: 'Комната без номера', ch: 'Act IV · The Twelve', at: 'home', pay: 0, call: `
misha: Ten minutes. A jacket, a clean shirt, and the photo. God, I miss my bed.`, stages: [
  { at: 'home', hour: 3.1, weather: 'cloudy', run: async m => { const Q = await m.enter('home', 'Go up to your flat', Q => { Q.dim = .25; m.into(Q, 'thug', -1.4, 4.4, 1); }); await m.wait(.5); await m.scene(`
thug: You need a better lock.
misha: How did you get in here?
thug: He's really upset with you, you know. He gave you tea.
misha: Tell him I didn't drink it.
thug: Tell him yourself. Goodnight, Nine.`); m.audio.impact?.(m.P, 'body', 1); m.g.shake = 1; await m.black(() => { m.free(); Q.dim = 1; }); } },
  { at: 'cellar', hour: 4.2, weather: 'clear', run: async m => { let Q; await m.black(async () => { Q = await m.room('cellar', { in: [0, 9, 0] }); Q.dim = .12; Q.locked = 1; m.P.gun = null; }); m.flags.kit = { ...m.P.has }; m.P.has.pistol = 0; m.P.has.ak = 0; await m.say(`
misha: [groan] Ow. My head. Where am I?
misha: No phone. No jacket. I went back for a jacket. I'm such an idiot.`); m.audio.ui(1.2); await m.wait(1); await m.say(`
vera: Attention. This is a test of the fire alarm. This is only a test.
misha: Vera?
vera: If there's a taxi driver in the basement, please don't answer. They've got microphones in there.
vera: I can see you on the cameras. I can see the guards too. When I say go, you go. When I say stop, don't move. Nod if you understand.
vera: Good. I can see you nodding.`); const R0 = { go: [`vera: Please go to the platform now.`, `vera: You may go. Please walk.`, `vera: Go through the open doors, please.`, `vera: Please go to the exit.`], stop: [`vera: Stop. Stand clear of the doors.`, `vera: Please stop where you are.`, `vera: Stop. This train is not in service.`, `vera: Please stop, and wait for the signal.`] }; let stop = m.dark({ ...R0, cb: () => m.T.lost('They heard you moving') }); const go = async (u, v, t, h) => { const p = m.g.rooms.at(Q, ...m.open(Q, u, v)); await m.use(p[0], p[1], t, h, { r: 1.7 }); }; await go(-3, Q.dp - 2, 'Feel along the wall for something sharp. Walk only when Vera says so', 'Cut the rope'); await go(3, 6, 'Find the fuse box', 'Pull out the fuse'); Q.dim = .03; m.audio.click?.(); await go(0, 2, 'Get to the door', 'Pick the lock'); Q.locked = 0; stop(); await m.say(`
vera: Two of them are out in the yard. The third one's asleep at his desk. Don't wake him.
misha: Vera, if they find out it was you...
vera: I sent somebody out once, and then I went home and slept. I'm not going home until you're out of that door.`); m.free(); } },
  { at: 'cellar', run: async m => { const w = m.W('cellar'), c = m.at('cellar', 9, 0); m.P.gun = null; const L = m.spots(c[0], c[1], 3, 5, 18).map(([x, z]) => { const a = m.A.add('security-male-01', x, z, m.R() * 6, { near: 1, hp: 80 }); a.path = [[x, z], ...m.spots(c[0], c[1], 2, 5, 22)]; m.blip(a, '#5b8cff'); return a; }); let hot = 0; const stop = m.sneak(L, { d: 13, cb: () => { hot = 1; for (const a of L) { a.team = 'foe'; m.A.attack(a); } m.bg(`guard: He's out! The taxi driver's out!`); } }); m.bg(`vera: Your taxi's on the corner, with the keys in it. Go!`); const r = m.A.road(w.x - w.nz * 80 + w.nx * 10, w.z + w.nx * 80 + w.nz * 10, { kerb: 1 }) || { x: w.x + 60, z: w.z, yaw: 0 }; const old = m.T.taxi; if (old) { m.T.taxi = null; m.A.dropCar(old); } const v = m.T.taxi = m.A.car('sedan', r.x, r.z, r.yaw, { role: 'taxi', paint: [1, .72, .05], dirt: .3 }); v.mine = 1; await m.getIn(v, 'Slip past the guards to your taxi'); stop(); if (hot) { const H = m.hunters(2, { gun: 'pistol', d: 70, lim: 31 }); await m.shake(H, 'Lose them', { t: 7, d: 150, min: 15 }); } await m.go('books', 'Drive to the Professor\'s cellar', { car: 1, r: 16 }); m.T.kit(); m.audio.ring(); await m.wait(1); await m.say(`
vera: I heard the car door. Is that you?
misha: It's me. I'm out.
vera: [sigh] Oh, thank God.
misha: Thank you, Vera.
vera: Go to sleep, Misha.`, { phone: 1 }); } } ] },

{ id: 'one', name: 'Number One', ru: 'Номер первый', ch: 'Act IV · The Twelve', at: 'safe', pay: 0, call: `
vera: There's one file left. Number One. It's so old it's in handwriting.
misha: Who is it?
vera: Alimov. Rustam Alimov. It says, "Debt, one funeral."`, stages: [
  { at: 'safe', hour: 15.6, weather: 'rain', run: async m => { const ok = m.flags.rustam === 'spared'; const Q = await m.enter('safe', ok ? 'Go to Rustam\'s flat' : 'Search the empty flat of Number One', Q => { if (ok) m.sitIn(Q, 'rustam'); }); if (ok) await m.scene(`
rustam: I thought you'd bring a gun.
misha: I thought you'd be gone.
rustam: Where would I go?
misha: You're Number One.
rustam: My father died when I was nineteen. I couldn't pay for the funeral. Savin paid. Four hundred dollars. That was twenty-five years ago.
misha: You're still paying off four hundred dollars?
rustam: I kept their names. All of them. I put them in tins, and hid them where I'd have to drive past. I never told anyone.
misha: Show me.`); else { const p = m.inR(Q, 1.2, 4.2); await m.use(p[0], p[1], 'Look round the room', 'Look in the drawer', { r: 2 }); await m.say(`
misha: One chair. One cup. One plate.
misha: A notebook. "Father's funeral, four hundred dollars." He was nineteen.
misha: "I can't say the names, so I put them in tins. Three tins, in places where I'll drive past them."
misha: He wanted to tell somebody. And I shot him.`); } m.free(); } },
  { at: 'safe', run: async m => { const ok = m.flags.rustam === 'spared', v = m.taxi(); if (ok) { m.cast('rustam', ...m.at('safe', 3, 1)); } await m.getIn(v, 'Get in your taxi'); if (ok) await m.ride('rustam', 'Pick up Rustam'); m.g.police.off = 0; const T = [[[-30, -835], ok ? `
rustam: The first one's by the theatre. There are four horses on the roof.` : `misha: The first tin. "Under the four horses. You can hear music at night."`, ok ? `
rustam: There. Behind the third column.
misha: Four names.
rustam: Two of them are alive. I let them go, and told him I hadn't.
misha: You never told anyone?
rustam: Who would I tell?` : `
misha: Behind the third column. There it is. Four names. And next to two of them, "Let go. Didn't tell him."
misha: You could have said something. On the bridge. You could have told me that.`, 'where music and four horses are'], [[-760, 700], ok ? `
rustam: The second one. It was a church, and then they made it a swimming pool, and now it's a church again. My father took me swimming there.` : `misha: The second one. "It was a church, then a pool, then a church again. Papa took me swimming there."`, ok ? `
rustam: Under the lamp post. I come here on the ninth, every month.
misha: Do you go in?
rustam: No. I sit on that bench.` : `
misha: Under the lamp post. Five names. And it says he sat on the bench here, every month. He never went in.`, 'where a church was once a swimming pool'], [[1500, 700], ok ? `
rustam: The last one. A tall tower with a star on it, where the two rivers meet. You can see the bridge from there.` : `misha: The last one. "The tower with the star, where the rivers meet. You can see the bridge."`, ok ? `
misha: This one's newer.
rustam: Yes.
misha: There's only one name in it.
rustam: Read it.
misha: "Alexei Orlov. He smiled. He asked me if I was cold."
misha: [sniff] Yeah. That's him. That's what he was like.` : `
misha: This one's newer. There's only one name. "Alexei Orlov. He smiled. He asked me if I was cold."
misha: [sniff] Yeah. That's him. That's what he was like.`, 'where two rivers meet under a tower']];
    for (const [i, [p, clue, found, short]] of T.entries()) { const r = m.A.road(p[0], p[1], { kerb: 1, r: 200 }) || { x: p[0], z: p[1] }, s = m.spots(r.x, r.z, 1, 3, 12)[0] || [r.x, r.z]; await m.say(clue); m.T.objective(`Find the place ${short}. Tin ${i + 1} of 3`); let t = 0, k = null, d0 = 1e9, bt = 14; m.g.goal = null; await m.until(dt => { t += dt; bt -= dt; const d = Math.hypot(m.P.x - s[0], m.P.z - s[1]); if (ok && bt < 0 && d > 90) { bt = 15; m.bg(d < d0 - 30 ? `rustam: Yes. This way.` : d > d0 + 30 ? `rustam: No. We're getting further away.` : `rustam: I'm not sure.`); d0 = d; } if (t > 100 && !k) { k = m.mark(s[0], s[1], { r: 3 }); m.g.ui.toast('The place is on your map now', ''); } return d < 48; }); if (k) m.unmark(k); m.T.objective(null); await m.use(s[0], s[1], 'It\'s somewhere here. Get out and look', 'Take the tin', { r: 2.4 }); await m.say(found); }
    m.flags.tins = 1; } },
  { at: 'studio', run: async m => { const ok = m.flags.rustam === 'spared'; const v = m.taxi(); await m.getIn(v, 'Get in your taxi'); if (ok) m.aboard('rustam'); await m.drive('studio', 'Take the three tins to Dasha', ok ? `
rustam: What's she going to do with them?
misha: Read them out. So people know.
rustam: With my name on it?
misha: That's up to you.
rustam: I've never talked into a microphone.
misha: Just say good evening. Then say what happened.` : `misha: Ten names. Dasha can read them out. And she can read his, too. He was in longer than any of us.`, { r: 15 }); if (ok) m.ditch('rustam'); m.cast('dasha', ...m.at('studio', 3, 1)); await m.scene(ok ? `
dasha: Misha. Do you know who that is behind you?
misha: He's got something for you.
rustam: Good evening.
dasha: What is this? Are these names?
rustam: All of them. I'd like to say them myself. If that's all right.` : `
dasha: Tea tins?
misha: Look inside.
dasha: Whose writing is this?
misha: Rustam's.
dasha: And where is he?
misha: He's dead. I killed him.
dasha: Okay. [sigh] Okay. I'll read them out, Misha. Every one.`); m.leave('dasha', m.W('studio').x, m.W('studio').z); if (ok) m.leave('rustam', m.W('studio').x, m.W('studio').z); } } ] },

{ id: 'strike', name: 'Go Slow', ru: 'Тихий ход', ch: 'Act IV · The Twelve', at: 'koltso', pay: 0, call: `
tamaz: The copies are going tonight! One truck, and a bunch of guards! So I called a few taxi drivers!
misha: How many is a few?
tamaz: All of them, I think!`, stages: [
  { at: 'koltso', hour: 0.6, weather: 'clear', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); m.g.police.off = 1; const p = m.ringway([[-600, -1980], [300, -2150], [1500, -1700], [2350, -900]]), S = [0]; for (let i = 1; i < p.length; i++) S.push(S[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const at = d => { let i = S.findIndex(q => q >= d); if (i < 1) i = i < 0 ? p.length - 2 : 1; return [p[i][0], p[i][1], Math.atan2(p[Math.min(i + 1, p.length - 1)][1] - p[i - 1][1], p[Math.min(i + 1, p.length - 1)][0] - p[i - 1][0])]; }; await m.go([at(150)[0], at(150)[1]], 'Drive to the Garden Ring. The convoy comes past here', { car: 1, r: 20 }); const V = [['gwagon', 34], ['truck', 14], ['gwagon', 0]].map(([k, d]) => { const [x, z, yaw] = at(d); const v = m.car(k, x, z, { exact: 1, yaw, paint: k === 'truck' ? [.8, .8, .82] : [.02, .02, .025], hp: 1 }); m.crew(v, ['security-male-01'], { quiet: 1 }); v.noenter = 1; v.ai = { k: 'path', p, lim: 6.4, calm: 1, cb: () => { } }; return v; }), t = V[1]; m.T.convoy = V; const b = m.blip(t, '#ff9d2e'); m.bg(`
vera: All drivers, this is the Dispatcher. There's a white truck on the Garden Ring. There's three places it can turn off. I need you to block them.
misha: You're on the taxi radio!
vera: I've always wanted to say "all drivers"!`, { phone: 1 }); const D = [700, 1270, 1830], Y = [`
driver: Four one one here. I'm parked across the first turn. Oops.
driver2: Zero seven, me too! My car just died!`, `
driver: Second one's blocked! There's six of us!`, `
driver2: Third one's shut! There's forty cars here! Somebody brought a guitar!`]; for (let i = 0; i < 3; i++) { const [x, z, yaw] = at(D[i]), k = m.mark(x, z, { r: 7, car: 1 }); m.T.objective(`Get ahead of the convoy, and stop at the turning: ${i} of 3 closed`); await m.until(() => { let d = 1e9, q = 0; for (let j = 0; j < p.length; j++) { const e = Math.hypot(p[j][0] - t.x, p[j][1] - t.z); if (e < d) { d = e; q = S[j]; } } const left = D[i] - q; m.T.meter(`The convoy is ${Math.max(0, left) | 0} m from the turning`, left / 600, left < 180); if (left < 12) m.T.lost('The convoy turned off the Ring'); return m.P.veh && Math.hypot(m.P.x - x, m.P.z - z) < 11 && Math.hypot(m.P.veh.vx, m.P.veh.vz) < 3; }); m.unmark(k); m.T.meter(null); m.T.objective(null); const nx = -Math.sin(yaw), nz = Math.cos(yaw), o = 9; for (const e of [0, 1]) { const q = m.A.road(x + nx * (o + e * 6), z + nz * (o + e * 6), { kerb: 1 }); if (q && Math.hypot(q.x - m.P.x, q.z - m.P.z) > 6) { const c = m.car('sedan', q.x, q.z, { exact: 1, yaw: q.yaw, role: 'taxi', paint: [1, .72, .05] }); c.blink = 1; m.audio.horn(c, 1); } } m.bg(Y[i]); await m.wait(.5); }
    const [ex, ez, ey] = at(2350); for (const o of [-6, -2, 2, 6]) { const c = m.car('sedan', ex - Math.sin(ey) * o, ez + Math.cos(ey) * o, { exact: 1, yaw: ey + 1.4, role: 'taxi', paint: [1, .72, .05] }); m.audio.horn(c, 1); } await m.go([at(2325)[0], at(2325)[1]], 'Get to the roadblock before the convoy', { car: 1, r: 16 }); m.T.objective('Wait for the convoy'); await m.until(() => { const d = Math.hypot(t.x - ex, t.z - ez); for (const v of V) if (v.ai) v.ai.lim = Math.max(1.5, Math.min(17, (Math.hypot(v.x - ex, v.z - ez) - 24) * .3)); return d < 44; }); for (const v of V) v.ai = null; m.unblip(b); m.T.objective(null); await m.until(() => Math.hypot(t.vx, t.vz) < 1.2); } },
  { at: [1250, -1750], run: async m => { let t = m.g.fleet.list.includes(m.T.convoy?.[1]) ? m.T.convoy[1] : null; if (!t) { t = m.car('truck', m.P.x + 8, m.P.z + 8, { kerb: 1, paint: [.8, .8, .82] }); t.noenter = 1; } const c = [t.x, t.z]; await m.out('Get out'); const S = m.spots(c[0], c[1], 8, 4, 13); const G = m.foes(S.slice(0, 4), { hp: 80, ids: ['security-male-01'] }), a = m.cast('driver', ...S[4]), b = m.cast('driver2', ...S[5]), z = m.cast('tamaz', ...S[6]); for (const q of [a, b, z]) { q.team = 'ally'; q.hp = 600; } await m.say(`
guard: Move those cars! Now!
driver: Can't, sorry! It broke down!
driver2: Mine too!
tamaz: Mine broke down in eighty-seven!`); for (const g of G) { g.team = 'foe'; m.A.attack(g); } await m.brawl(G, 'Fight the escort, side by side with the taxi drivers'); for (const q of [a, b, z]) { q.team = 'npc'; m.A.stand(q); } await m.go(c, 'Open the back of the lorry', { r: 5, foot: 1 }); m.audio.impact?.(m.P, 'metal', .8); await m.scene(`
tamaz: Oh my God. It's files, all the way up to the roof.
driver: Hey, that's my name. That's me! Eighty thousand, for a gearbox!
driver2: That's my wife. She never told me. She never said anything.
misha: Nobody ever does. That's how he gets away with it.`); const q = await m.ask('Eleven tonnes of names, and it\'s a windy night', ['Burn it, here on the Ring', 'Let everybody find their own folder']); m.flags.copy = q ? 'found' : 'burnt'; if (!q) { await m.scene(`
tamaz: Has anyone got a light?
driver2: Here!`, { hold: .5 }); /* the paper burns once somebody has lit it, and well away from them */ const far = p => Math.min(...[m.P, a, b, z].map(q => Math.hypot(q.x - p[0], q.z - p[1]))), F = [...m.spots(c[0], c[1], 8, 5, 14), ...m.spots(m.P.x, m.P.z, 8, 7, 13)].filter(p => far(p) > 6.5).sort((p, q) => far(p) - far(q)).slice(0, 3).map(p => [p[0], m.g.world.ground(p[0], p[1], 1e9), p[1]]), off = m.blaze(F, 1.1); await m.scene(`
misha: Everybody get back! Further than that!
driver: [laugh] Look at it go!`); await m.wait(3); off(); } else await m.scene(`
misha: Find your own. Then call anybody you know in there, and tell them.
driver: Now? It's one in the morning.
misha: They're awake. Trust me.
driver2: Mama? It's me. No, no, nothing's wrong. Mama, listen, it's over. I've got it in my hand.`); m.audio.ring(); await m.wait(1); await m.say(`
vera: All drivers, thank you. You can unblock the road now.
driver: Hey, look at that! It started!
vera: Misha, I checked. Twelve files, all stamped closed. Ten of those people are alive.
misha: Kostya and Lyosha.
vera: Yeah. But ten, Misha.
misha: So he's got no paper and no copies. All he's got is this phone, and I've got it.
vera: What do we do now?
misha: Now we tell everybody.`, { phone: 1 }); m.g.police.off = 0; for (const n of ['driver', 'driver2', 'tamaz']) m.leave(n); } } ] },
];

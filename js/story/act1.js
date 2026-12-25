// Act I. The Meter
export const ACT1 = [
{ id: 'night', name: 'Night Shift', ru: 'Ночная смена', ch: 'Act I · The Meter', at: 'home', pay: 900, call: `
tamaz: Misha, are you up?
misha: [groan] I am now.
tamaz: It's pouring. Everybody needs a cab. Come on, the car's downstairs, I fixed the noise.
misha: What was it?
tamaz: You don't want to know. Go to work.`, stages: [
  { at: 'home', hour: 21.2, weather: 'rain', run: async m => {
    if (!m.flags.open) { // the opening: the city, a voice, then the front door
      let said = 0; m.T.lock = 1; m.bg(`
misha: My brother drove off a bridge eight months ago. That's what the police say, anyway.
misha: He left debts. So I drive a taxi. Every night, round and round the Garden Ring.
misha: I'm Misha. This is the night it all went wrong.`).then(() => said = 1, () => said = 1);
      await m.view([-560, 150, 560], [-850, 175, 715], 9, .85, { to: [-700, 178, 420], stay: 1 }); await m.view([330, 172, -330], [150, 176, -190], 9, .85, { to: [60, 178, -40], stay: 1 }); await m.view([96, 157, -420], [250, 168, -160], 7, .85, { to: [150, 154, -250], stay: 1 }); await m.until(() => said || m.T.skip); await m.black(() => { m.g.cine = null; m.endScene(); }); m.flags.open = 1;
    }
    const v = m.taxi(); await m.getIn(v, 'Get in your taxi: walk up to it and press E'); m.bg(`
misha: Okay. Eight hours, then bed.`); const k = m.at('mama', 3, 2); m.cast('lida', ...k); await m.go('mama', 'Pick up your first passenger', { car: 1, r: 14 }); await m.ride('lida', 'Stop next to the passenger'); m.flags.lida = 1; } },
  { at: 'mama', car: 1, run: async m => { m.aboard('lida'); await m.drive('flowers', 'Drive the passenger to the flower shop', `
lida: Hi! Flower shop, please. Sorry, I'm soaking your seat.
misha: It's had worse. Belt, please.
lida: Do you know if they're open this late?
misha: They're always open. Somebody's always in trouble with his wife.
lida: [laugh] Not me. I'm breaking up with someone. Is it weird to bring flowers?
misha: A bit, yeah.
lida: Yeah. I thought so.
lida: Who's that in the photo? You two look alike.
misha: My brother.
lida: Older?
misha: He was, yeah.
lida: Oh. Oh God, I'm sorry.
misha: It's fine. We're nearly there.`); const a = m.ditch('lida'); m.bg(`lida: Thanks. Really. Get some sleep, okay?`); m.money(640); m.leave('lida'); await m.wait(2.5); } },
  { at: 'flowers', car: 1, run: async m => { const k = m.at('safe', 4, 0); m.cast('belsky', ...k); m.bg(`misha: Next one. Anton, no destination. Great. Those are always fun.`); await m.go('safe', 'Pick up the next passenger', { car: 1, r: 14 }); await m.ride('belsky', 'Stop next to the passenger'); await m.say(`
belsky: Go. Go, go, please, just drive!
misha: Drive where?
belsky: I don't care! Away from here!`); } },
  { at: 'safe', car: 1, run: async m => { m.aboard('belsky'); const H = m.hunters(1, { k: 'gwagon', d: 90, gun: 0, quiet: 1, lim: 25, catch: 0 }); m.bg(`
belsky: Behind us. The black jeep. You see it?
misha: Yeah. Friends of yours?
belsky: Don't stop. Whatever you do, don't stop!
misha: What did you do to them?
belsky: Nothing! I'm an accountant!`); await m.shake(H, 'Lose the black jeep', { t: 5, d: 130, min: 14 }); await m.say(`
misha: I think we lost them. You all right?
belsky: No. [sigh] No, I'm not. Just drop me at the bank. Please.`); } },
  { at: 'safe', car: 1, run: async m => { m.aboard('belsky'); await m.go('bank', 'Drop the passenger off near the bank', { car: 1, r: 14 }); await m.say(`
belsky: Listen. You never saw me. You didn't drive anyone tonight.
misha: Fine by me.
belsky: I'm serious. They'll ask you.
misha: Who will? Hey. Who's going to ask me?`); m.ditch('belsky'); m.leave('belsky'); m.money(5000); await m.wait(4); m.audio.ring(); await m.wait(1.2); await m.say(`
misha: Oh, come on. He left his phone.`); m.audio.ring(); await m.wait(2); const q = await m.ask('The phone under the seat keeps ringing', ['Answer it', 'Let it ring']); m.flags.answered = q === 0; if (q === 0) await m.say(`
vera: Nine. You're eleven minutes late.
misha: Sorry, wrong number. Someone left this phone in my cab.
vera: Did he.
misha: Hello?`, { phone: 1 }); else { await m.wait(2); await m.say(`
misha: Not my phone. Not my problem.`); m.audio.ring(); await m.wait(2); await m.say(`misha: Oh, you have got to be kidding me.`); } } } ] },

{ id: 'lost', name: 'Lost Property', ru: 'Бюро находок', ch: 'Act I · The Meter', at: 'home', pay: 3000, call: `
misha: All right, Anton. Let's get you your phone back before it drives me insane.`, stages: [
  { at: 'home', hour: 19.4, weather: 'clear', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); await m.drive('belsky', 'Drive to Belsky\'s flat near Patriarch\'s Ponds', `
misha: Patriarch's Ponds. Nice. How does an accountant afford Patriarch's Ponds?`); } },
  { at: 'belsky', run: async m => { let L; const Q = await m.enter('belsky', 'Go up to the flat and return the phone', Q => { L = [m.into(Q, 'thug', -1.5, 3.6, 1), m.into(Q, 'thug2', 1.4, 4.2, 3)]; }); await m.scene(`
misha: Hello? Anton? The door was open, I've got your...
thug: Who the hell are you?
misha: Nobody. I'm the taxi. He left his phone.
thug2: He was in your car. Where'd you take him?
misha: I don't remember.
thug: You don't remember.
misha: Look, guys, I drive forty people a night.
thug2: Hold him.`); for (const a of L) { a.team = 'foe'; a.hp = 60; } await m.brawl(L); m.free(); await m.say(`
misha: [groan] Ow. Okay. Okay. What the hell is going on?`); } },
  { at: 'belsky', run: async m => { const Q = await m.enter('belsky', 'Look around the flat'); const p = m.inR(Q, 2, 4.4); await m.use(p[0], p[1], 'Search the accountant\'s things', 'Search'); await m.say(`
misha: No passport. But his toothbrush is still here. He never came home.
misha: Every ninth of the month, the same word. Koltso.`); m.audio.ring(); await m.wait(1.5); await m.say(`
vera: You're in the flat, Nine.
misha: How do you know that?
vera: You're carrying our phone.
misha: Then come and get it. I don't want it.
vera: Did you hurt those two men?
misha: They started it.
vera: Good. There's an envelope in the letterbox downstairs. It has to cross the city in seven minutes. I'll pay fifteen thousand.
misha: And if I say no?
vera: The last Nine said no. Once.
misha: What does that mean? Hello? What does that mean?`, { phone: 1 }); m.free(); } } ] },

{ id: 'envelope', name: 'Small Envelope', ru: 'Маленький конверт', ch: 'Act I · The Meter', at: 'belsky', pay: 15000, call: `
misha: Fifteen thousand. That's three nights' work. I'll do it once and give her the phone back.`, stages: [
  { at: 'belsky', hour: 20.5, run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); await m.say(`misha: Seven minutes. On a Friday. She's out of her mind.`); await m.go('lawyer', 'Take the envelope to the notary near Lubyanka', { car: 1, time: 215, late: 'The envelope came too late', r: 13 }); } },
  { at: 'lawyer', run: async m => { const Q = await m.enter('lawyer', 'Hand over the envelope inside', Q => { m.into(Q, 'rustam', .4, 3.4, 0); }); await m.scene(`
rustam: Shut the door.
misha: I've got an envelope for someone.
rustam: For me. Put it there.
rustam: That was quick. The last guy always took the scenic route.
misha: What last guy?
rustam: He liked the river.
misha: Did he have a name?
rustam: You drove me once, you know. Last autumn. You didn't say a word the whole way.
misha: I don't remember you.
rustam: No. People don't. That's good for both of us. Go home.`); m.free(); } },
  { at: 'lawyer', car: 1, run: async m => { await m.getIn(m.taxi(), 'Get back to your taxi'); m.audio.ring(); await m.wait(1.5); m.bg(`
vera: Well done. The money's on your card.
misha: I never gave you my card number.
vera: No.
misha: Who was he? The one before me?
vera: I'll call you when I need you, Nine.`, { phone: 1 }); await m.go('home', 'Go home', { car: 1, r: 14 }); await m.say(`
misha: He liked the river. [sigh] Lyosha... that wasn't you. Tell me that wasn't you.`); } } ] },

{ id: 'cake', name: 'Mama\'s Cake', ru: 'Мамин торт', ch: 'Act I · The Meter', at: 'mama', pay: 0, call: `
mama: Misha, it's me.
misha: Hi, Mama. It's late. Is everything okay?
mama: I made honey cake. Come over.
misha: Now?
mama: Just come over, Misha.`, stages: [
  { at: 'mama', hour: 14, weather: 'clear', run: async m => { let Q = await m.enter('mama', 'Visit Mama', Q => { m.sitIn(Q, 'mama'); }); await m.scene(`
mama: You've lost weight. Sit down.
misha: Mama, what's going on? You sounded strange on the phone.
mama: Eat first.
misha: Mama.
mama: Some men came yesterday. They had a paper. They say Lyosha owed them four million.
misha: Four million? For what?
mama: I don't know. I told them my son is dead. They said the debt isn't.
misha: Did they touch you?
mama: No. They were very polite. They said they'd be back today.`); await m.wait(.6); m.audio.knock(); await m.say(`
misha: Go to the back room. Lock the door.`); m.free(); } },
  { at: 'mama', run: async m => { const s = m.spots(...m.at('mama', 6, 0).slice(0, 2), 3, 1, 5), L = [m.cast('thug', ...s[0]), m.cast('thug2', ...s[1]), m.foes([s[2]])[0]]; m.blip(L[0], '#ff4d2e'); await m.go('mama', 'Go outside and talk to them', { r: 4.5, stop: () => !m.g.rooms.inside && Math.hypot(m.P.x - L[0].x, m.P.z - L[0].z) < 6, foot: 1 }); await m.scene(`
thug: You must be the brother.
misha: She's sixty-eight years old. Leave her alone.
thug: Pay up and we will.
misha: She hasn't got four million. Nobody's got four million.
thug2: She's got a flat.
misha: What did you say?`); for (const a of L) { a.team = 'foe'; a.hp = 65; } await m.brawl(L, 'Get them away from Mama\'s door'); await m.say(`
misha: Who sent you? Hey! Who sent you?
thug: [cough] Koltso... it's Koltso, all right? You've got their phone, you idiot. You already work for them.`); } },
  { at: 'mama', run: async m => { await m.enter('mama', 'Go back to Mama', Q => { m.sitIn(Q, 'mama'); }); await m.scene(`
mama: Are they gone?
misha: Yeah. They're gone.
mama: Your hand's bleeding.
misha: It's nothing. Mama, listen, did Lyosha ever say who he worked for?
mama: Deliveries. That's all he'd say. He was so scared at the end, Misha. He thought I didn't see.
misha: Don't open the door to anyone. I'm going to sort it out.
mama: That's what he said.`); m.free(); } } ] },

{ id: 'volga', name: 'Twenty-Four', ru: 'Двадцать четвёртая', ch: 'Act I · The Meter', at: 'garage', pay: 8000, call: `
tamaz: Misha! I need a favour. A small one.
misha: How small?
tamaz: I bought a car. The seller's changed his mind. I haven't. Just come, I'll explain.`, stages: [
  { at: 'garage', hour: 11, weather: 'cloudy', run: async m => { await m.enter('garage', 'Meet Tamaz in the garage', Q => { m.into(Q, 'tamaz', .6, 3.6, 0); }); await m.scene(`
tamaz: A Volga! A seventy-eight! One owner!
misha: And the problem is?
tamaz: The old man sold it to me, fair and square. Then his son saw what they go for online.
misha: So give it back.
tamaz: I've wanted this car since I was twelve, Misha.
misha: [sigh] Where is it?
tamaz: You're a good boy. Drive it gently. And, uh, the son has some friends.
misha: Of course he does.`); m.free(); } },
  { at: 'garage', car: 1, run: async m => { const v = m.car('volga', m.W('pawn').x + 5, m.W('pawn').z, { kerb: 1, paint: [.55, .6, .58] }); m.g.actors.keepV = v; await m.go('pawn', 'Drive to the pawnshop yard where the Volga stands', { car: 1, r: 26 }); await m.getIn(v, 'Take the Volga'); } },
  { at: 'pawn', run: async m => { const g = m.g; let v = m.P.veh?.k === 'volga' ? m.P.veh : null; if (!v) { v = m.car('volga', m.W('pawn').x + 5, m.W('pawn').z, { kerb: 1, paint: [.55, .6, .58] }); await m.getIn(v, 'Take the Volga'); } v.hp = 1; const f = m.failIf(() => v.hp < .5 && 'You ruined Tamaz\'s Volga'); m.task(() => { if (!m.T.cur || m.P.veh !== v && v.dead) return false; m.T.meter('The lady\'s condition', (v.hp - .5) * 2, v.hp < .7); }); const H = m.hunters(2, { k: 'vaz07', d: 70, quiet: 1, gun: 0, lim: 24, hp: .7, paint: [.5, .06, .05] }); m.bg(`
tamaz: Have you got her? How does she sound?
misha: Like a tractor. Tamaz, there are two cars behind me.
tamaz: Don't let them touch her!
misha: I'll do my best!`, { phone: 1 }); m.bgShake = m.shake(H, 'Bring the Volga to Tamaz without wrecking it', { t: 5, d: 120, min: 40 }); m.bgShake.catch(() => { }); await m.go('garage', 'Bring the Volga to Tamaz without wrecking it', { car: 1, r: 14 }); m.unfail(f); m.T.meter(null); const good = v.hp > .82; m.flags.volga = good; m.cast('tamaz', ...m.at('garage', 2.4, 1)); await m.out('Get out and show Tamaz'); await m.scene(good ? `
tamaz: Look at that. Not a scratch! Misha, I could kiss you.
misha: Please don't.
tamaz: She's yours whenever you need her. I mean it. Nobody looks twice at an old Volga.` : `
tamaz: What happened to her? Misha! What did you do?
misha: They kept ramming me!
tamaz: [sigh] Okay. Okay. You're in one piece, that's what counts. I can fix her.
tamaz: Just... give me a minute alone with her.`); } } ] },

{ id: 'sixty', name: 'Sixty', ru: 'Шестьдесят', ch: 'Act I · The Meter', at: 'locker', pay: 18000, call: `
vera: Nine. There's a suitcase at Kursky Station. Take it to the bank. And don't get stopped by the police.
misha: What's in it?
vera: Just don't get stopped.`, stages: [
  { at: 'locker', hour: 18.8, weather: 'clear', run: async m => { const p = m.at('locker', 3, 1.4); await m.use(p[0], p[1], 'Pick up the suitcase by the lockers', 'Take the suitcase'); await m.say(`
misha: Why does it have air holes?
parrot: Good evening, Nine!
misha: [gasp] Jesus!
parrot: Who's a good boy?
misha: It's a parrot. They've got me smuggling a parrot.`); await m.getIn(m.taxi(), 'Get in your taxi'); } },
  { at: 'locker', car: 1, run: async m => { const w = m.A.behind(32) || m.A.road(m.P.x - 30, m.P.z), v = m.car('sedan', w.x, w.z, { exact: 1, yaw: w.yaw, role: 'police' }); m.crew(v, ['police-male-02'], { quiet: 1 }); v.noenter = 1; m.shadow(v, 17); m.blip(v, '#5b8cff'); await m.say(`
vera: There's a police car behind you. He's looking for someone to write up. Keep it under sixty.
misha: This thing won't shut up.
vera: Then don't let him hear it.`, { phone: 1 }); const stop = m.citizen({ why: 'The police stopped you, and the suitcase told them everything', bump: () => { } }); let whistled = 0; const talk = (async () => { await m.say(`
parrot: Officer! Officer!
misha: Shh! No, no, no. Quiet. Good bird.
parrot: Pay on Friday! Pay on Friday!
misha: Where'd they get you, huh?
parrot: Oh please, not the bird! Not the bird!
misha: They took you off somebody. Because she couldn't pay.`); await m.wait(1); m.audio.whistle?.(); await m.wait(5); await m.say(`
misha: Wait. What was that? Do that again.
misha: That's Lyosha's song. He whistled that all day long. Where did you hear that?
parrot: Misha's boring! Misha's boring!
misha: He sat right here. He had this same job. Oh, Lyosha.`); whistled = 1; })(); talk.catch(() => { }); await m.go('bank', 'Take the suitcase to the bank. Drive like a citizen', { car: 1, r: 15 }); m.T.objective(null); await m.until(() => whistled); stop(); v.ai = null; } },
  { at: 'bank', car: 1, run: async m => { await m.say(`misha: He's turned off. We're clear. All right, bird. They're going to sell you to some rich guy with a big house.`); const q = await m.ask('The parrot knew your brother. The auction is waiting for it', ['Hand the suitcase over', 'Say that it flew away, and take it to Tamaz']); m.flags.parrot = q; m.audio.ring(); await m.wait(1.2); if (!q) { await m.say(`
vera: The buyer's happy. Good work.
misha: It knew a song. My brother's song.
vera: I know, Nine.`, { phone: 1 }); return; } m.money(-18000); await m.say(`
misha: Bad news. It got out. Flew off.
vera: Out of a closed car.
misha: I had the window open.
vera: That's coming out of your pay. Is it still whistling?
misha: What? Yeah. It is.
vera: Good. Goodnight, Nine.`, { phone: 1 }); await m.warp('garage', { hour: 20.2, d: 3 }); m.cast('tamaz', ...m.at('garage', 3, 1.2)); await m.scene(`
tamaz: What is that?
misha: Can he stay here for a while?
parrot: Who owes money?
tamaz: [laugh] Everybody! Oh, I like him. Can he stay forever?
misha: He looks like a senator.
tamaz: Then that's his name. Come here, Senator.`); } } ] },

{ id: 'quiet', name: 'The Quiet Passenger', ru: 'Тихий пассажир', ch: 'Act I · The Meter', at: 'hostel', pay: 30000, call: `
vera: I need you as a driver tonight. One man, three stops. You wait in the car.
misha: Who is he?
vera: Thirty thousand. Don't ask him anything.`, stages: [
  { at: 'hostel', hour: 22, weather: 'fog', run: async m => { m.cast('seven', ...m.at('hostel', 4, 0)); await m.getIn(m.taxi(), 'Get in your taxi'); await m.ride('seven', 'Pick up the quiet passenger'); await m.say(`
misha: Evening.
misha: Okay. Not a talker.`); } },
  { at: 'hostel', car: 1, run: async m => { m.aboard('seven'); await m.drive('flowers', 'First appointment: the flower shop', `
misha: You mind if I put the radio on?
radio: Thick fog on the embankments tonight, so take it slow out there. We're with you until six.`, { r: 13 }); const a = m.ditch('seven'); const w = m.W('flowers'); m.A.go(a, w.x, w.z, { r: 1 }); await m.wait(7); await m.say(`misha: Flowers at eleven at night. Maybe he's got a date.`); m.A.go(a, m.P.x + 2, m.P.z, { r: 2 }); await m.wait(5); await m.ride('seven', 'Wait for the passenger'); await m.say(`misha: No flowers. Okay. Not a date.`); } },
  { at: 'flowers', car: 1, run: async m => { m.aboard('seven'); await m.drive('widow', 'Second appointment: flat forty', `
misha: You know, I had a guy propose in this car once. She said no. Longest ride of my life.
seven: Did he tip you?
misha: Uh, yeah. He did, actually.
seven: Good man.`, { r: 13 }); const a = m.ditch('seven'), w = m.W('widow'); m.A.go(a, w.x, w.z, { r: 1 }); await m.wait(6); await m.say(`
misha: A light just went on up there. Third floor. And off again.
misha: Don't think about it. Just drive.`); m.A.go(a, m.P.x + 2, m.P.z, { r: 2 }); await m.wait(5); await m.ride('seven', 'Wait for the passenger'); } },
  { at: 'widow', car: 1, run: async m => { m.aboard('seven'); await m.drive('store2', 'Third appointment: a warehouse in the south', `
seven: You got family?
misha: My mother.
seven: Then keep the engine running this time.`, { r: 13 }); const a = m.ditch('seven'), w = m.W('store2'); m.A.go(a, w.x, w.z, { r: 1 }); await m.wait(6); for (let i = 0; i < 4; i++) { m.audio.shot('pistol', 0, { x: w.x, y: m.P.y, z: w.z }); await m.wait(.35 + m.R() * .5); } await m.say(`misha: Oh no. No, no, no.`); a.x = w.x + w.nx; a.z = w.z + w.nz; m.A.go(a, m.P.x + 2, m.P.z, { r: 2, run: 1 }); await m.wait(2.5); await m.ride('seven', 'Get him in the car'); m.heat(2, { text: 'Get away from the police' }); m.bg(`
seven: Go! Go!
misha: What did you do in there?
seven: They were waiting for me! Drive!
misha: Are you bleeding? You're bleeding!`); await m.escape('Get away from the police'); } },
  { at: 'store2', car: 1, run: async m => { m.aboard('seven'); await m.drive('clinic', 'Take him to the night clinic', `
seven: [cough] You drive like him. The Nine before you.
misha: You knew him?
seven: Nice kid. Always whistling.
misha: What happened to him?
seven: He started writing things down.
seven: There's twelve of us. We all owe them. Nobody told you? You don't get hired, man. They buy you.`); m.ditch('seven'); m.leave('seven', m.W('clinic').x, m.W('clinic').z); await m.wait(3); await m.say(`
misha: Always whistling. That was him.
misha: My brother was Nine.`); } } ] },

{ id: 'twelve', name: 'Number Twelve', ru: 'Двенадцатый', ch: 'Act I · The Meter', at: 'kostya', pay: 20000, call: `
vera: Nine. Somebody stole from us. You'll go with Twelve. Don't let him talk you into anything.
misha: I want to ask you about the last Nine.
vera: I know you do. Not on this line.`, stages: [
  { at: 'kostya', hour: 15.5, weather: 'clear', run: async m => { m.cast('kostya', ...m.at('kostya', 3, 1)); await m.go('kostya', 'Meet Twelve', { r: 4, foot: 1 }); await m.scene(`
kostya: You're Nine, right? I'm Kostya. Oh, crap. I'm not supposed to say that. I'm Twelve.
misha: Misha.
kostya: You're not supposed to say it either! [laugh]
misha: How old are you?
kostya: Nineteen. I owe them for a phone and a scooter. Dumb, right?
misha: So who are we looking for?
kostya: A guy who sells sunglasses. He grabbed a bag off one of our couriers.`); } },
  { at: 'kostya', run: async m => { m.cast('kostya'); m.follow('kostya'); const w = m.at('studio', 5, 0), t = m.A.add('male-adult-12', w[0], w[1], 0, { near: 1, hp: 60 }); m.T.cast.thief = t; const s = m.taxi(); m.bg(`
kostya: Have you ever met her? The Dispatcher?
misha: No. You?
kostya: Nobody has. She told me to wear a hat once. When it was freezing. I thought that was kind of nice.`); await m.go('studio', 'Find the thief near Chistye Prudy', { r: 18, car: 0 }); await m.out('Get out: he\'s right there'); m.bg(`kostya: That's him! Hey! Hey, sunglasses!`); const far = m.spots(t.x, t.z, 6, 40, 90), p = [...far]; let i = 0; const run = () => { const q = p[i++ % p.length]; m.A.go(t, q[0], q[1], { run: 1, r: 2, cb: run }); }; run(); m.blip(t, '#ff4d2e'); m.T.objective('Catch him on foot: hold Shift to sprint'); let gone = 0; await m.until(dt => { const d = Math.hypot(t.x - m.P.x, t.z - m.P.z); gone = d > 90 ? gone + dt : 0; if (gone > 6) m.T.lost('The thief got away'); return d < 1.9 || t.rag || t.killed; }); m.T.objective(null); if (t.killed) { m.T.lost('You killed him'); await m.until(() => 0); } m.A.stand(t); m.A.play(t, 'm_crouch_idle' in m.g.chars.clips ? 'm_crouch_idle' : null); m.A.face(t, m.P); } },
  { at: 'studio', run: async m => { let t = m.T.cast.thief; if (!t || t.removed) { const w = m.at('studio', 5, 0); t = m.T.cast.thief = m.A.add('male-adult-12', w[0], w[1], 0, { near: 1 }); await m.go('studio', 'Talk to the thief', { r: 6, foot: 1 }); } const a = m.cast('kostya', t.x + 1.4, t.z + 1); m.T.cast.kostya = a; await m.say(`
misha: Give me the bag. Then we all go home.
kostya: Misha, wait. Look at his wrist. He's got a number.
kostya: He's Four. He's one of us. He's got a little boy, he showed me pictures. Ugliest baby I ever saw.
misha: He was going to run.
kostya: With their money. Yeah. They'll kill him, Misha.`); const q = await m.ask('The thief is a courier like you, trying to buy his way out', ['Take the bag back', 'Let him run with it']); m.flags.four = q; if (q === 0) await m.say(`
misha: Give it here. I'm sorry. I am.
kostya: You know what they're going to do to him.
misha: And what do they do to you if we come back with nothing?
kostya: [sigh] Yeah. I know.`); else { m.A.go(t, t.x + 60, t.z + 20, { run: 1 }); await m.say(`
misha: We didn't catch him. He had a motorbike.
kostya: What? No he didn't.
misha: Kostya.
kostya: Oh. Oh! Yeah, huge motorbike. Thanks, man.`); } m.money(q ? -5000 : 5000); } } ] },

{ id: 'cards', name: 'Twenty-One', ru: 'Двадцать одно', ch: 'Act I · The Meter', at: 'zina', pay: 6000, call: `
kostya: Hey, Misha. Um. Say someone lost his scooter at cards.
misha: Kostya.
kostya: To a grandma. She was like this tall! She gave me candy!`, stages: [
  { at: 'zina', hour: 21.5, weather: 'cloudy', run: async m => { let Q = await m.enter('zina', 'Find the card game', Q => { m.into(Q, 'zina', 0, 3.6, 0); m.into(Q, 'kostya', 1.8, 3, 3); }); await m.scene(`
kostya: That's her. Be careful.
zina: Oh, Kostya, you brought your father.
misha: I'm thirty-one.
zina: You look tired, dear. Sit down. I've got his scooter, his watch, and one of his shoes.
kostya: I only bet the left one.
misha: Give the kid his stuff back. Come on. He's nineteen.
zina: Win it back. Twenty-one, first to three. A jack is two, a queen is three, a king is four, an ace is eleven.`); const S = [`zina: Good for you. Again.`, `zina: Oh dear. Too bad.`, `zina: You're holding your breath, dear. I can hear it.`, `zina: Look at your cards, not at me.`, `zina: Ooh. Now this is a nice hand.`]; const r = await m.twentyone({ name: 'Zinaida Petrovna', round: async (i, win, a, b) => { if (a < 3 && b < 3) await m.say(S[i % S.length]); } }); m.flags.zina = r.caught ? 'caught' : r.me === 3 ? 'won' : 'lost'; await m.scene(r.caught ? `
misha: Hang on. Lift up your arm.
zina: Which one?
misha: The one with the ace in it.
zina: [laugh] Three years! Three years, and you're the first one to look.
zina: Take his things. Go on, take them. You've earned it.` : r.me === 3 ? `
zina: Well. You beat me. And I was cheating.
misha: You were cheating?
zina: Since the second hand. Look at my wrist, dear.` : `
zina: That's three. You lose.
misha: Yeah. Okay. Fair enough.
zina: No shouting? No table in the air? Take the boy's things. And look at my wrist.`); await m.scene(`
misha: Two. You're Number Two.
zina: And you're the new Nine.
misha: How did they get you?
zina: I signed for my grandson's flat. Now I carry their envelopes in a pram, with a doll on top. Nobody ever checks.
misha: Did you know my brother? The Nine before me?
zina: He danced with me once. Lovely boy.
zina: There are two men outside who lost to me yesterday. Would you walk me out?`); m.free(); } },
  { at: 'zina', run: async m => { const c = m.at('zina', 6, 0), s = m.spots(c[0], c[1], 3, 1.5, 6), L = [m.cast('thug', ...s[0]), m.cast('thug2', ...s[1]), m.foes([s[2]])[0]]; const z = m.cast('zina', ...m.at('zina', 1.6, 1)); m.A.face(z, m.P); m.keep(z, 'Zinaida Petrovna was hurt'); await m.wait(.6); await m.say(`
thug: There she is. Where's our money, you old witch?
zina: You lost it, boys. That's how cards work.
thug2: And who's this? Your son?
misha: Something like that.`); for (const a of L) { a.team = 'foe'; a.hp = 62; } await m.brawl(L, 'Fight them off. Protect Zinaida Petrovna'); await m.scene(`
zina: You're not a fighter, are you.
misha: [chuckle] Is it that obvious?
zina: You didn't run, though. Listen. When this all comes down, and it will, I can't run. Somebody would have to come and get me.
misha: Call me. I've got a taxi.
zina: I'll hold you to that.`); m.leave('zina'); await m.say(`
kostya: Misha? She's still got my shoe.`); } } ] },

{ id: 'tail', name: 'Two Cars Behind', ru: 'Через две машины', ch: 'Act I · The Meter', at: 'tsar', pay: 0, call: `
misha: That jeep that chased the accountant had restaurant plates. Tsar. If I wait there, it might take me to whoever's running this.`, stages: [
  { at: 'tsar', hour: 18.6, weather: 'cloudy', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); const w = m.W('tsar'), v = m.car('gwagon', w.x + w.nz * 48 + w.nx * 12, w.z - w.nx * 48 + w.nz * 12, { paint: [.02, .02, .025] }); m.crew(v, ['male-adult-08', 'rustam'], { quiet: 1 }); await m.say(`
misha: There it is. And that's the guy I gave the envelope to.
misha: Okay. Not too close.`); const k = m.W('koltso'); await m.tail(v, [k.x + k.nx * 6, k.z + k.nz * 6], 'Follow the jeep. Not too close, not too far', { lim: 12.5 }); m.T.jeep = v; } },
  { at: 'koltso', run: async m => { const w = m.W('koltso'), p = m.at('koltso', 3.2, .4); m.cast('gleb', p[0], p[1], p[2]); const r = m.cast('rustam', p[0] + w.nx * 1.6 + 1, p[1] + w.nz * 1.6, p[2] + 3.1); m.A.face(m.T.cast.gleb, r); m.A.face(r, m.T.cast.gleb); m.T.cast.gleb.talk = 'm_talk_neutral'; await m.out('Leave the car'); await m.photo(m.T.cast.gleb, 'Photograph the man Rustam is talking to. Stay out of sight', 45); await m.say(`misha: Got you. Now who are you?`); const d = m.cast('dasha', m.P.x - 1.6, m.P.z - 1.2); await m.scene(`
dasha: Your flash was on.
misha: What? Who are you?
dasha: I've been hiding behind that kiosk for four hours, and you walk up with a flash.
misha: Are you police?
dasha: Journalist. Dasha. Do you know who you just photographed?
misha: No.
dasha: Gleb Savin. He owns Koltso. He buys up debts, thousands of them, and then he owns the people.
misha: My brother worked for them.
dasha: What was his name?
misha: Orlov. Lyosha Orlov.
dasha: Oh. You're Misha.
dasha: We can't talk here. Cafe Double Line, tomorrow at noon.`); m.leave('dasha'); } } ] },

{ id: 'interview', name: 'The Interview', ru: 'Интервью', ch: 'Act I · The Meter', at: 'cafe', pay: 0, call: `
dasha: Hey, it's Dasha. I'm here. Corner table. Hurry up.`, stages: [
  { at: 'cafe', hour: 12.2, weather: 'clear', run: async m => { await m.enter('cafe', 'Meet Dasha in the cafe', Q => { m.sitIn(Q, 'dasha'); }); await m.scene(`
dasha: Sit down. Did anyone follow you?
misha: I don't think so. How do you know my brother?
dasha: He wrote to me in September. He had a list. Everybody Savin owns. Forty-one thousand people.
misha: Lyosha? He couldn't keep a shopping list.
dasha: He was going to bring it to me on the ninth. He never showed up. The next day I read about the car in the river.
misha: The police said he fell asleep.
dasha: He sent me a message that night. I think you should hear it.
lyosha: Dasha, it's me. I'm okay. I hid it where only an idiot would look, so, you know, Misha will find it. [chuckle]
lyosha: If something happens, tell my brother... no. No, forget it. I'll tell him myself.
misha: Play the end again.
lyosha: I'll tell him myself.
misha: [sniff] You idiot, Lyosha.
dasha: That phone, the one she calls you on. That's where the list is. You're carrying it.
misha: What?
dasha: Don't turn around. Two men just came in, and they're not here for coffee.`); m.free(); } },
  { at: 'cafe', run: async m => { m.cast('dasha'); m.follow('dasha'); m.keep(m.T.cast.dasha, 'Dasha was killed'); const v = m.taxi(); await m.getIn(v, 'Get Dasha to the car'); await m.until(() => m.T.cast.dasha.seat || (m.A.follow(m.T.cast.dasha), 0)); const H = m.hunters(2, { d: 60, gun: 'pistol', acc: 1.6, lim: 28 }); m.bg(`
dasha: Left! Go left!
misha: Get your head down!
dasha: Are they shooting at us? They're shooting at us!
misha: I noticed!`); await m.shake(H, 'Lose Savin\'s men', { t: 6, d: 150, min: 30 }); } },
  { at: 'cafe', car: 1, run: async m => { m.aboard('dasha'); await m.drive('studio', 'Take Dasha to her studio', `
dasha: [sigh] Okay. Okay, I think they're gone.
misha: Do you do this a lot?
dasha: No! I make a podcast!
dasha: They took my dad's flat. That's how I got into this. They'll take your mother's too.
misha: So what do you need?
dasha: The list is locked. There's a key somewhere. If we find it, we can publish it, and it's over. For everybody.
misha: You really think it's that easy?
dasha: No. But your brother did.`); m.ditch('dasha'); await m.say(`dasha: Keep working for them, Misha. Do the jobs. Listen to everything. And call me.`); m.leave('dasha', m.W('studio').x, m.W('studio').z); await m.wait(2); } } ] },

{ id: 'stars', name: 'Five Stars', ru: 'Пять звёзд', ch: 'Act I · The Meter', at: 'koltso', pay: 10000, call: `
vera: Nine. Mr Savin wants to meet you.
misha: What for?
vera: Put on a clean shirt.`, stages: [
  { at: 'koltso', hour: 19.8, weather: 'clear', run: async m => { const Q = await m.enter('koltso', 'Enter the Koltso office', Q => { const s = Q.spots.find(s => s.role === 'boss' && s.seat) || Q.spots.find(s => s.seat); m.sitIn(Q, 'gleb', s?.role); m.into(Q, 'rustam', 2.8, 4.6, 0); }); await m.scene(`
gleb: Mikhail. Come in, sit down. Do you want some tea?
misha: I'm fine standing.
gleb: You're angry about your mother. I would be too. Those men won't go there again, you have my word.
misha: What do you want?
gleb: Your brother signed for four million. Then he stole something from me. It's that phone in your pocket.
misha: So take it.
gleb: It's locked. Someone out there can open it. When they try, I want you to be the one they call.
gleb: Keep driving. Every job comes off the bill. A year from now you're free, and your mother keeps her home.
misha: And if I walk out?
gleb: Then you owe me four million, and I'm not your friend any more.`); const q = await m.ask('Savin offers to let you work the debt off', ['"I\'ll drive. That\'s all I\'ll do."', '"What happened to my brother?"']); m.flags.askedGleb = q; await m.scene(q ? `
misha: What happened to my brother?
gleb: He drove off a bridge. I'm sorry. I sent flowers.
misha: He never fell asleep at the wheel in his life.
rustam: It was raining.
gleb: Thank you, Rustam.
misha: Fine. I'll drive. For my mother.` : `
misha: I'll drive. That's it. That's all I do.
gleb: That's all I'm asking.
rustam: That's what I said, too.`); await m.scene(`
gleb: Good. Welcome aboard, Mikhail.`); m.free(); } },
  { at: 'koltso', car: 1, run: async m => { await m.getIn(m.taxi(), 'Go back to your taxi'); m.audio.ring(); await m.wait(1.4); await m.drive('bar', 'Drive to Tamaz\'s bar near Taganskaya', `
vera: You said yes.
misha: What choice did I have?
vera: None. Turn left at the lights, Nine. There's a crash on the right.
misha: Is that an order?
vera: No. I'm just trying to help.`, { r: 14 }); const Q = await m.enter('bar', 'Have a drink with Tamaz', Q => { m.into(Q, 'tamaz', -.6, 3, 0); }); await m.scene(`
tamaz: What happened? You look awful.
misha: I'm working for them, Tamaz. The people who killed Lyosha.
tamaz: You what?
misha: He left something in this phone. A list. I have to stay close until I can open it.
tamaz: Misha. That's how they got him.
misha: I know. Are you going to help me or not?
tamaz: [sigh] You know I will. Here. To Lyosha.
misha: To Lyosha.`); m.free(); } } ] },
];

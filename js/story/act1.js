// Act I. The Meter
export const ACT1 = [
{ id: 'night', name: 'Night Shift', ru: 'Ночная смена', ch: 'Act I · The Meter', at: 'home', pay: 900, call: `
tamaz: Misha! You sleeping? Don't sleep. It's raining, people hate walking, this is your moment.
misha: I slept three hours.
tamaz: Three! In my day we slept two and shared them. Your car is outside. I fixed the thing that was making the noise.
misha: What was it?
tamaz: The engine. Go, earn, we talk later.`, stages: [
  { at: 'home', hour: 21.2, weather: 'rain', run: async m => {
    if (!m.flags.open) { // the opening: the city, a voice, then the front door
      let said = 0; m.T.lock = 1; m.bg(`
misha: There's a road in Moscow that goes round in a circle. The Garden Ring. Fifteen and a half kilometres, no beginning, no end.
misha: My brother used to say that if you've driven round it once, you've seen everything. Then one night he was standing on a bridge, and somebody didn't stop.
misha: My name's Misha. I drive a taxi. People get in, people get out. And at six forty in the morning I go home.`).then(() => said = 1, () => said = 1);
      await m.view([-560, 150, 560], [-850, 175, 715], 9, .85, { to: [-700, 178, 420], stay: 1 }); await m.view([330, 172, -330], [150, 176, -190], 9, .85, { to: [60, 178, -40], stay: 1 }); await m.view([96, 157, -420], [250, 168, -160], 7, .85, { to: [150, 154, -250], stay: 1 }); await m.until(() => said || m.T.skip); await m.black(() => { m.g.cine = null; m.endScene(); }); m.flags.open = 1;
    }
    const v = m.taxi(); await m.getIn(v, 'Get in your taxi: walk up to it and press E'); m.bg(`
misha: Eight months. Eight months I've been driving nights to pay for a car I don't own and a brother I don't have.
misha: Come on, old girl. One more shift.`); const k = m.at('mama', 3, 2); m.cast('lida', ...k); await m.go('mama', 'Pick up your first passenger', { car: 1, r: 14 }); await m.ride('lida', 'Stop next to the passenger'); m.flags.lida = 1; } },
  { at: 'mama', car: 1, run: async m => { m.aboard('lida'); await m.drive('flowers', 'Drive the passenger to the flower shop', `
lida: Good evening! The flower shop, please, and can you go fast but also not at all fast? I get sick.
misha: So, medium.
lida: Medium is perfect. You're quiet. Are you sad or are you Russian?
misha: Both. Seat belt.
lida: I'm buying flowers for a man I'm leaving. Is that strange?
misha: How many flowers?
lida: Even number.
misha: Then he'll understand.
lida: You have a photo there, on the dashboard. He looks like you, only happy.
misha: My brother. Lyosha.
lida: What does he do?
misha: He used to be late for everything.
lida: Oh. I'm so sorry. I always do this. I open my mouth and there's a funeral in it.
misha: It's fine. Everyone asks. You're the first one who apologised.`); const a = m.ditch('lida'); m.bg(`lida: Five stars! And cheer up, medium man!`); m.money(640); m.leave('lida'); await m.wait(2.5); } },
  { at: 'flowers', car: 1, run: async m => { const k = m.at('safe', 4, 0); m.cast('belsky', ...k); m.bg(`misha: Next one. Name, Anton. Destination, not specified. Those are the ones who tip, or the ones who bleed on the seats.`); await m.go('safe', 'Pick up the next passenger', { car: 1, r: 14 }); await m.ride('belsky', 'Stop next to the passenger'); await m.say(`
belsky: Drive. Please. Drive now.
misha: Good evening to you too. Where?
belsky: Forward! Is that not a direction?`); } },
  { at: 'safe', car: 1, run: async m => { m.aboard('belsky'); const H = m.hunters(1, { k: 'gwagon', d: 90, gun: 0, quiet: 1, lim: 25, catch: 0 }); m.bg(`
belsky: Behind us. The black one. Do you see it?
misha: I see a lot of black ones. It's Moscow.
belsky: That one has been behind me since Tuesday! I am an accountant. Do you understand? I count. I do not run!
misha: Then hold on to something and count to a hundred.
belsky: I'll pay you triple. I'll pay you ten times!
misha: Pay me the first time, then we'll see.
belsky: They said it was logistics. Trucks! Pallets! Nobody told me that the pallets were people.
misha: What did you say?
belsky: Nothing. I said nothing. Turn, turn!`); await m.shake(H, 'Lose the black jeep', { t: 5, d: 130, min: 14 }); await m.say(`
misha: Gone. You can breathe.
belsky: Stop here. No, not here. There, by the wall, where it's dark.`); } },
  { at: 'safe', car: 1, run: async m => { m.aboard('belsky'); await m.go('bank', 'Drop the passenger off near the bank', { car: 1, r: 14 }); await m.say(`
belsky: Listen to me. If anybody asks, you drove nobody.
misha: I drive nobody all night. It's most of my work.
belsky: And if it rings, don't answer it. God help you, just don't answer.
misha: If what rings?`); m.ditch('belsky'); m.leave('belsky'); m.money(5000); await m.wait(4); m.audio.ring(); await m.wait(1.2); await m.say(`
misha: He left his phone. Of course he did.
misha: Unknown number. It's always the unknown numbers.`); m.audio.ring(); await m.wait(2); const q = await m.ask('The phone under the seat keeps ringing', ['Answer it', 'Let it ring']); m.flags.answered = q === 0; if (q === 0) await m.say(`
vera: Good evening, Nine. You are eleven minutes late.
misha: You've got the wrong number.
vera: No. I have the right number. I may have the wrong man. We'll see.`, { phone: 1 }); else { await m.wait(2); await m.say(`
misha: See? If you wait long enough, everything stops.`); m.audio.ring(); await m.wait(2); await m.say(`misha: Almost everything.`); } } } ] },

{ id: 'lost', name: 'Lost Property', ru: 'Бюро находок', ch: 'Act I · The Meter', at: 'home', pay: 3000, call: `
misha: All right, Anton the accountant. Your address is in the taxi app, you tipped five thousand, and your phone won't stop ringing. Let's give it back.`, stages: [
  { at: 'home', hour: 19.4, weather: 'clear', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); await m.drive('belsky', 'Drive to Belsky\'s flat near Patriarch\'s Ponds', `
misha: Patriarch's Ponds. An accountant who lives at Patriarch's. Either he counts very well or he counts for somebody.
misha: Lyosha always wanted to live there. He said the ducks looked rich.`); } },
  { at: 'belsky', run: async m => { let L; const Q = await m.enter('belsky', 'Go up to the flat and return the phone', Q => { L = [m.into(Q, 'thug', -1.5, 3.6, 1), m.into(Q, 'thug2', 1.4, 4.2, 3)]; }); await m.scene(`
misha: Anton? You left your... oh.
thug: Look at this. A visitor.
misha: Wrong flat. I'm looking for a normal one.
thug2: Where's the accountant?
misha: I'm a taxi driver. I deliver people. I don't keep them.
thug: He came out of your car last night. Yellow. Dented on the left.
misha: It's a very common dent.
thug2: He talks a lot, for a taxi driver.
thug: Then let's shorten him.`); for (const a of L) { a.team = 'foe'; a.hp = 60; } await m.brawl(L); m.free(); await m.say(`
misha: I'm thirty-one. I'm too old for this. I was too old for this at twenty.`); } },
  { at: 'belsky', run: async m => { const Q = await m.enter('belsky', 'Look around the flat'); const p = m.inR(Q, 2, 4.4); await m.use(p[0], p[1], 'Search the accountant\'s things', 'Search'); await m.say(`
misha: Passport, gone. Toothbrush, still here. So he left in a hurry, or he left in a car boot.
misha: Calendar. Every ninth of the month, one word. Koltso. The Ring.`); m.audio.ring(); await m.wait(1.5); await m.say(`
vera: Good evening, Nine. You are in the flat.
misha: How do you know where I am?
vera: You're carrying a telephone. It would be strange if I didn't.
misha: I'm not Nine. I don't know what Nine is. I want to give this thing back.
vera: To whom? The gentleman you drove is no longer accepting calls.
misha: Is he dead?
vera: He's absent. It's a different column.
vera: I have an envelope that must cross the city in seven minutes. The person who normally carries it is you. Fifteen thousand roubles.
misha: And if I throw the phone in the river?
vera: Then I'll be sorry. The last Nine and the river did not get on.
misha: What did you say?
vera: Seven minutes, Nine. It's in the letterbox downstairs. Drive carefully.`, { phone: 1 }); m.free(); } } ] },

{ id: 'envelope', name: 'Small Envelope', ru: 'Маленький конверт', ch: 'Act I · The Meter', at: 'belsky', pay: 15000, call: `
misha: Fifteen thousand for an envelope. That's three nights of drunks. I'll do it once. Everybody who ever did anything did it once.`, stages: [
  { at: 'belsky', hour: 20.5, run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); await m.say(`misha: Seven minutes, across the whole centre, on a Friday. She's either never been outside or she's got a sense of humour.`); await m.go('lawyer', 'Take the envelope to the notary near Lubyanka', { car: 1, time: 215, late: 'The envelope came too late', r: 13 }); } },
  { at: 'lawyer', run: async m => { const Q = await m.enter('lawyer', 'Hand over the envelope inside', Q => { m.into(Q, 'rustam', .4, 3.4, 0); }); await m.scene(`
rustam: Close the door. There's a draught.
misha: I've got an envelope.
rustam: Everybody has an envelope. On the table.
rustam: Three minutes thirty. The one before you took five. He liked to look at the river.
misha: Who was the one before me?
rustam: A number.
misha: Numbers don't look at rivers.
rustam: Most of them, no. That's why I remember.
rustam: You drove me once. Autumn. It was raining. You didn't ask me anything. I gave you five stars.
misha: I drive two hundred people a week.
rustam: Yes. And one of them was me. Think about that sometimes, when it's quiet.
misha: Are we done?
rustam: You're a polite man. Stay polite. It's the healthiest thing in this city.`); m.free(); } },
  { at: 'lawyer', car: 1, run: async m => { await m.getIn(m.taxi(), 'Get back to your taxi'); m.audio.ring(); await m.wait(1.5); m.bg(`
vera: Delivered. Thank you, Nine. The money is already on your card.
misha: I didn't give you my card.
vera: No, you didn't.
misha: Who was the last Nine?
vera: We don't discuss former employees. It upsets the current ones.
misha: What's your name?
vera: Dispatcher.
misha: That's not a name.
vera: Neither is Nine. Good night.`, { phone: 1 }); await m.go('home', 'Go home', { car: 1, r: 14 }); await m.say(`
misha: He liked to look at the river. Lyosha, what did you get into?`); } } ] },

{ id: 'cake', name: 'Mama\'s Cake', ru: 'Мамин торт', ch: 'Act I · The Meter', at: 'mama', pay: 0, call: `
mama: Mikhail. It's your mother. The one who gave birth to you.
misha: I know who you are, Mama.
mama: I wasn't sure. I'm making honey cake. Come before it gets offended.`, stages: [
  { at: 'mama', hour: 14, weather: 'clear', run: async m => { let Q = await m.enter('mama', 'Visit Mama', Q => { m.sitIn(Q, 'mama'); }); await m.scene(`
mama: You're thin. Are you eating, or are you smoking and calling it lunch?
misha: I'm eating.
mama: Thirty-one years I drove a trolleybus. I know the face of a man who's lying about his ticket.
misha: Mama, did Lyosha ever talk about his work? The last one?
mama: Logistics. He said logistics. I said, Lyoshenka, that's not a job, that's a cough.
mama: He was afraid at the end, Misha. He washed the dishes. He never washed the dishes.
misha: The police said that he fell asleep at the wheel.
mama: Your brother couldn't fall asleep in a bed.
mama: And then these people came. With a paper. Four million two hundred thousand. They say that a debt doesn't drown.
misha: Who came? When?
mama: Yesterday. And they said that they'd come today, so I made enough cake.`); await m.wait(.6); m.audio.knock(); await m.say(`
misha: Mama, go to the kitchen.
mama: This is the kitchen, Misha. It's one room.`); m.free(); } },
  { at: 'mama', run: async m => { const s = m.spots(...m.at('mama', 6, 0).slice(0, 2), 3, 1, 5), L = [m.cast('thug', ...s[0]), m.cast('thug2', ...s[1]), m.foes([s[2]])[0]]; m.blip(L[0], '#ff4d2e'); await m.go('mama', 'Go outside and talk to them', { r: 4.5, stop: () => !m.g.rooms.inside && Math.hypot(m.P.x - L[0].x, m.P.z - L[0].z) < 6, foot: 1 }); await m.scene(`
thug: Orlov. The other one. You look like him, only dry.
misha: Say that again.
thug: Four million two hundred. Plus interest. Plus the petrol. We come here every day, it isn't free.
misha: She's sixty-eight. She has a cat and a pension.
thug2: Then she has two things.
misha: Tell whoever sends you that you couldn't find the address.
thug: And what will be our reason?
misha: Head injuries.`); for (const a of L) { a.team = 'foe'; a.hp = 65; } await m.brawl(L, 'Get them away from Mama\'s door'); await m.say(`
misha: Who do you work for? Who!
thug: Koltso... it's Koltso. Everybody works for Koltso. You too, idiot. You just don't know which floor.`); } },
  { at: 'mama', run: async m => { await m.enter('mama', 'Go back to Mama', Q => { m.sitIn(Q, 'mama'); }); await m.scene(`
mama: Were they polite?
misha: At the end, yes.
mama: Good. Sit. Eat. Half of it is for Tamaz, he pretends that he's on a diet.
misha: Mama, if anyone comes, don't open.
mama: I worked line B, on the Garden Ring, at night, in the nineties. Let them be careful, not me.
mama: You know what I told Lyosha about the Ring? It's the only road where you can't get lost, and you can't arrive.`); m.free(); } } ] },

{ id: 'volga', name: 'Twenty-Four', ru: 'Двадцать четвёртая', ch: 'Act I · The Meter', at: 'garage', pay: 8000, call: `
tamaz: Misha, dear, light of my eyes. How do you feel about helping an old man?
misha: What did you do?
tamaz: I bought a car. The most beautiful car. The seller has changed his mind, but I haven't. Come.`, stages: [
  { at: 'garage', hour: 11, weather: 'cloudy', run: async m => { await m.enter('garage', 'Meet Tamaz in the garage', Q => { m.into(Q, 'tamaz', .6, 3.6, 0); }); await m.scene(`
tamaz: A Volga. Twenty-four. Nineteen seventy-eight, one owner, and he was afraid of her. I paid him. Then his son sees the price on the internet.
misha: So give it up.
tamaz: Give up? Misha, a man meets a car like this twice in his life. The first time he's too poor, and the second time he's too old. I'm standing right in between.
misha: What do you need?
tamaz: You drive her here. Gently! She's a lady. If you scratch her, I'll weep, and you've never seen me weep. It's very loud.
misha: And the son?
tamaz: The son has friends. That's why I need you, and not a tow truck.
misha: Mama sent half a cake.
tamaz: I'm on a diet. Where is it?`); m.free(); } },
  { at: 'garage', car: 1, run: async m => { const v = m.car('volga', m.W('pawn').x + 5, m.W('pawn').z, { kerb: 1, paint: [.55, .6, .58] }); m.g.actors.keepV = v; await m.go('pawn', 'Drive to the pawnshop yard where the Volga stands', { car: 1, r: 26 }); await m.getIn(v, 'Take the Volga'); } },
  { at: 'pawn', run: async m => { const g = m.g; let v = m.P.veh?.k === 'volga' ? m.P.veh : null; if (!v) { v = m.car('volga', m.W('pawn').x + 5, m.W('pawn').z, { kerb: 1, paint: [.55, .6, .58] }); await m.getIn(v, 'Take the Volga'); } v.hp = 1; const f = m.failIf(() => v.hp < .5 && 'You ruined Tamaz\'s Volga'); m.task(() => { if (!m.T.cur || m.P.veh !== v && v.dead) return false; m.T.meter('The lady\'s condition', (v.hp - .5) * 2, v.hp < .7); }); const H = m.hunters(2, { k: 'vaz07', d: 70, quiet: 1, gun: 0, lim: 24, hp: .7, paint: [.5, .06, .05] }); m.bg(`
tamaz: Misha? Are you in her? How does she smell?
misha: Like petrol and somebody's grandfather.
tamaz: That's the smell of civilisation! Talk to her. She likes to be talked to.
misha: Tamaz, there are two Ladas behind me, and I think they want to talk to her too.
tamaz: Those savages. Don't let them touch her! Touch them if you must, but with something else!`, { phone: 1 }); m.bgShake = m.shake(H, 'Bring the Volga to Tamaz without wrecking it', { t: 5, d: 120, min: 40 }); m.bgShake.catch(() => { }); await m.go('garage', 'Bring the Volga to Tamaz without wrecking it', { car: 1, r: 14 }); m.unfail(f); m.T.meter(null); const good = v.hp > .82; m.flags.volga = good; m.cast('tamaz', ...m.at('garage', 2.4, 1)); await m.out('Get out and show Tamaz'); await m.scene(good ? `
tamaz: Not a scratch. Not one! Misha, if I had a daughter, I'd apologise to her, because I'd still give the car to you.
misha: I just want my taxi to start in the morning.
tamaz: It will start. It'll start like a Swiss. And listen. When you need to disappear, she's yours. Nobody ever chased a Volga with bad intentions.` : `
tamaz: What is this? What is this here? And this?
misha: Character.
tamaz: I'll weep, Misha. Go outside, I'm going to weep.
misha: They were ramming me, Tamaz.
tamaz: I know. I know. She's alive, you're alive, it's a good day. When you need her, she's yours. After I hammer out the character.`); } } ] },

{ id: 'sixty', name: 'Sixty', ru: 'Шестьдесят', ch: 'Act I · The Meter', at: 'locker', pay: 18000, call: `
vera: Good evening, Nine. There's a suitcase waiting at Kursky Station. It goes to the auction, at the bank. There's one condition. You mustn't be stopped.
misha: What's in it?
vera: It's been declared as a musical instrument.`, stages: [
  { at: 'locker', hour: 18.8, weather: 'clear', run: async m => { const p = m.at('locker', 3, 1.4); await m.use(p[0], p[1], 'Pick up the suitcase by the lockers', 'Take the suitcase'); await m.say(`
misha: It's got holes in it. A violin with holes.
parrot: Good evening, Nine!
misha: ...
parrot: Good evening, Nine! Who's a good boy? Who owes money?
misha: The suitcase is talking. All right. All right, I've had worse passengers.`); await m.getIn(m.taxi(), 'Get in your taxi'); } },
  { at: 'locker', car: 1, run: async m => { const w = m.A.behind(32) || m.A.road(m.P.x - 30, m.P.z), v = m.car('sedan', w.x, w.z, { exact: 1, yaw: w.yaw, role: 'police' }); m.crew(v, ['police-male-02'], { quiet: 1 }); v.noenter = 1; m.shadow(v, 17); m.blip(v, '#5b8cff'); await m.say(`
vera: Nine. There's a police car behind you. He's bored, and he's three tickets short of his quota. Sixty kilometres an hour, no faster. Touch nothing. Hit nothing.
misha: I've got a suitcase that wants to know who owes money.
vera: Then I suggest that you drive very, very normally.`, { phone: 1 }); const stop = m.citizen({ why: 'The police stopped you, and the suitcase told them everything', bump: () => { } }); let whistled = 0; const talk = (async () => { await m.say(`
parrot: Officer! Officer!
misha: No. Quiet. Nice bird.
parrot: Nice bird! Four hundred thousand!
misha: Is that what you cost, or what you owe?
parrot: Bravo! Bravo! Encore! Pay on Friday!
misha: You belonged to a singer. They took a parrot away from an opera singer.
parrot: Pay on Friday! Pay on Friday! Oh, please, not the bird!
misha: ...Did she say that?
parrot: Not the bird! Not the bird!
misha: I drive people. That's all that I do. People, and now this.`); await m.wait(1); m.audio.whistle?.(); await m.wait(5); await m.say(`
misha: Stop. Do that again.
misha: Where did you learn that song? There's only one idiot in the world who whistles that song.
parrot: Misha's boring! Misha's boring! Buy a Volga!
misha: ...
misha: He sat here. In this seat, with you on his knees. And he talked about me.
parrot: Good evening, Nine!
misha: Yes. Good evening.`); whistled = 1; })(); talk.catch(() => { }); await m.go('bank', 'Take the suitcase to the bank. Drive like a citizen', { car: 1, r: 15 }); m.T.objective(null); await m.until(() => whistled); stop(); v.ai = null; } },
  { at: 'bank', car: 1, run: async m => { await m.say(`misha: He's gone. He got a call about somebody who drives badly. Well, bird. That's the auction. They'll sell you to a man with a big wall.`); const q = await m.ask('The parrot knew your brother. The auction is waiting for it', ['Hand the suitcase over', 'Say that it flew away, and take it to Tamaz']); m.flags.parrot = q; m.audio.ring(); await m.wait(1.2); if (!q) { await m.say(`
vera: The instrument has been received. It's in good voice.
misha: What happens to it?
vera: It'll be bought, I suppose. Most things are.
misha: It knew a song.
vera: I know which one, Nine.`, { phone: 1 }); return; } m.money(-18000); await m.say(`
misha: Dispatcher, the instrument flew out of the window.
vera: At sixty kilometres an hour.
misha: It was a very sudden instrument.
vera: It'll come out of your pay. ...Does it still whistle?
misha: Yes.
vera: Good. That's all. Good night, Nine.`, { phone: 1 }); await m.warp('garage', { hour: 20.2, d: 3 }); m.cast('tamaz', ...m.at('garage', 3, 1.2)); await m.scene(`
tamaz: What's this?
misha: A witness. Can he live here?
parrot: Who owes money?
tamaz: Everybody, my dear! Everybody! Misha, I love him. He understands the business.
tamaz: Has he got a name?
misha: He looks like a senator.
parrot: Pay on Friday!
tamaz: Senator it is.`); } } ] },

{ id: 'quiet', name: 'The Quiet Passenger', ru: 'Тихий пассажир', ch: 'Act I · The Meter', at: 'hostel', pay: 30000, call: `
vera: Good evening, Nine. I need a driver, not a courier. A gentleman has three appointments tonight. You'll wait in the car each time.
misha: What's he do, this gentleman?
vera: He keeps appointments. Thirty thousand. Don't talk to him. He isn't shy, he's just busy.`, stages: [
  { at: 'hostel', hour: 22, weather: 'fog', run: async m => { m.cast('seven', ...m.at('hostel', 4, 0)); await m.getIn(m.taxi(), 'Get in your taxi'); await m.ride('seven', 'Pick up the quiet passenger'); await m.say(`
misha: Evening.
misha: Right. Not shy, just busy.`); } },
  { at: 'hostel', car: 1, run: async m => { m.aboard('seven'); await m.drive('flowers', 'First appointment: the flower shop', `
misha: Do you mind if I put the radio on? No? I'll take that as a no to the question or a no to the radio.
radio: And in the city tonight, thick fog on the embankments. If you can stay at home, stay at home. If you can't, we're with you until six.`, { r: 13 }); const a = m.ditch('seven'); const w = m.W('flowers'); m.A.go(a, w.x, w.z, { r: 1 }); await m.wait(7); await m.say(`misha: Quarter to eleven, and a man goes to buy flowers. It could still be a love story.`); m.A.go(a, m.P.x + 2, m.P.z, { r: 2 }); await m.wait(5); await m.ride('seven', 'Wait for the passenger'); await m.say(`misha: No flowers. All right. Not a love story.`); } },
  { at: 'flowers', car: 1, run: async m => { m.aboard('seven'); await m.drive('widow', 'Second appointment: flat forty', `
misha: You know, in eight years I've had one birth, two fights and a wedding proposal in this car. She said no. He still paid.
seven: Did he tip?
misha: He speaks! Yes. He tipped.
seven: Then he was a good man.`, { r: 13 }); const a = m.ditch('seven'), w = m.W('widow'); m.A.go(a, w.x, w.z, { r: 1 }); await m.wait(6); await m.say(`
misha: Somebody's turned the light on. Third floor. And off again.
misha: You're only driving. You're only driving, Misha.`); m.A.go(a, m.P.x + 2, m.P.z, { r: 2 }); await m.wait(5); await m.ride('seven', 'Wait for the passenger'); } },
  { at: 'widow', car: 1, run: async m => { m.aboard('seven'); await m.drive('store2', 'Third appointment: a warehouse in the south', `
seven: Do you have family?
misha: A mother.
seven: Then keep the engine running at this one.`, { r: 13 }); const a = m.ditch('seven'), w = m.W('store2'); m.A.go(a, w.x, w.z, { r: 1 }); await m.wait(6); for (let i = 0; i < 4; i++) { m.audio.shot('pistol', 0, { x: w.x, y: m.P.y, z: w.z }); await m.wait(.35 + m.R() * .5); } await m.say(`misha: No, no, no, no.`); a.x = w.x + w.nx; a.z = w.z + w.nz; m.A.go(a, m.P.x + 2, m.P.z, { r: 2, run: 1 }); await m.wait(2.5); await m.ride('seven', 'Get him in the car'); m.heat(2, { text: 'Get away from the police' }); m.bg(`
seven: Drive.
misha: What did you do in there?
seven: I kept an appointment. Somebody else came too early. Drive!
misha: You're bleeding on my seat.
seven: Put it on the bill.`); await m.escape('Get away from the police'); } },
  { at: 'store2', car: 1, run: async m => { m.aboard('seven'); await m.drive('clinic', 'Take him to the night clinic', `
seven: You drive like someone I knew. He had your number.
misha: What number?
seven: Nine. Before you. Nice boy. He whistled.
misha: What happened to him?
seven: He started to write things down.
seven: I'm Seven. There are twelve of us. Nobody asked to be here. All of us owe. Didn't they tell you?
misha: Owe who?
seven: The Ring. You don't get hired, driver. You get bought.`); m.ditch('seven'); m.leave('seven', m.W('clinic').x, m.W('clinic').z); await m.wait(3); await m.say(`
misha: He whistled. He always whistled. The whole of childhood, that one stupid song.
misha: My brother was Nine.`); } } ] },

{ id: 'twelve', name: 'Number Twelve', ru: 'Двенадцатый', ch: 'Act I · The Meter', at: 'kostya', pay: 20000, call: `
vera: Good afternoon, Nine. A thief has taken something from us. You'll work with Twelve. Please don't let him talk you into anything.
misha: I have a question about the last Nine.
vera: I know that you do. Not on this line.`, stages: [
  { at: 'kostya', hour: 15.5, weather: 'clear', run: async m => { m.cast('kostya', ...m.at('kostya', 3, 1)); await m.go('kostya', 'Meet Twelve', { r: 4, foot: 1 }); await m.scene(`
kostya: You're Nine! You're the new Nine! I'm Kostya. I'm not supposed to say that. I'm Twelve. Forget Kostya.
misha: Misha.
kostya: You're not supposed to say that either! We're terrible at this. I love it.
misha: How old are you?
kostya: Nineteen. Twenty in March. I owe three hundred and forty thousand for a phone, a scooter and a girl.
misha: Which one's still working?
kostya: The phone. So, our guy nicked a bag from a courier. He sells sunglasses in the street like a genius. He runs fast, but he's got a stupid laugh, you can hear him.`); } },
  { at: 'kostya', run: async m => { m.cast('kostya'); m.follow('kostya'); const w = m.at('studio', 5, 0), t = m.A.add('male-adult-12', w[0], w[1], 0, { near: 1, hp: 60 }); m.T.cast.thief = t; const s = m.taxi(); m.bg(`
kostya: Shotgun! I mean the seat. I'm sitting in the front. Don't tell the Dispatcher that I said shotgun.
misha: Do you know who she is?
kostya: Nobody does. I think that she's a computer. She once told me to wear a hat, though. It was minus twenty. Computers don't say that.`); await m.go('studio', 'Find the thief near Chistye Prudy', { r: 18, car: 0 }); await m.out('Get out: he\'s right there'); m.bg(`kostya: That's him! Hey! Hey, sunglasses!`); const far = m.spots(t.x, t.z, 6, 40, 90), p = [...far]; let i = 0; const run = () => { const q = p[i++ % p.length]; m.A.go(t, q[0], q[1], { run: 1, r: 2, cb: run }); }; run(); m.blip(t, '#ff4d2e'); m.T.objective('Catch him on foot: hold Shift to sprint'); let gone = 0; await m.until(dt => { const d = Math.hypot(t.x - m.P.x, t.z - m.P.z); gone = d > 90 ? gone + dt : 0; if (gone > 6) m.T.lost('The thief got away'); return d < 1.9 || t.rag || t.killed; }); m.T.objective(null); if (t.killed) { m.T.lost('You killed him'); await m.until(() => 0); } m.A.stand(t); m.A.play(t, 'm_crouch_idle' in m.g.chars.clips ? 'm_crouch_idle' : null); m.A.face(t, m.P); } },
  { at: 'studio', run: async m => { let t = m.T.cast.thief; if (!t || t.removed) { const w = m.at('studio', 5, 0); t = m.T.cast.thief = m.A.add('male-adult-12', w[0], w[1], 0, { near: 1 }); await m.go('studio', 'Talk to the thief', { r: 6, foot: 1 }); } const a = m.cast('kostya', t.x + 1.4, t.z + 1); m.T.cast.kostya = a; await m.say(`
misha: Give me the bag, and we'll all go home.
kostya: Wait. Wait, Misha. Look at his wrist. The number.
kostya: He's Four. He's one of us. He was going to run, with the money. He's got a kid, he showed me a photo at the depot once.
misha: The kid's real?
kostya: The kid's ugly. You don't fake an ugly kid.`); const q = await m.ask('The thief is a courier like you, trying to buy his way out', ['Take the bag back', 'Let him run with it']); m.flags.four = q; if (q === 0) await m.say(`
misha: Give it here. I'm sorry. I'm really sorry.
kostya: You know what they'll do to him?
misha: I know what they'd do to you.
kostya: Yeah. That's how they get everybody, isn't it?`); else { m.A.go(t, t.x + 60, t.z + 20, { run: 1 }); await m.say(`
misha: We were too slow. He had a motorbike.
kostya: What motorbike?
misha: Kostya.
kostya: Oh! The motorbike. Red one. Very fast. Misha, you're all right, you know that?`); } m.money(q ? -5000 : 5000); } } ] },

{ id: 'cards', name: 'Twenty-One', ru: 'Двадцать одно', ch: 'Act I · The Meter', at: 'zina', pay: 6000, call: `
kostya: Misha, hypothetically. If somebody's scooter was won at cards by somebody's grandmother, could somebody else win it back?
misha: Kostya.
kostya: She's about this high! She gave me a sweet! I thought that it was charity!`, stages: [
  { at: 'zina', hour: 21.5, weather: 'cloudy', run: async m => { let Q = await m.enter('zina', 'Find the card game', Q => { m.into(Q, 'zina', 0, 3.6, 0); m.into(Q, 'kostya', 1.8, 3, 3); }); await m.scene(`
kostya: That's her. Don't look at her eyes.
zina: Is this your father, Kostenka?
misha: I'm thirty-one.
zina: Then you should sleep more. Sit down. I'm Zinaida Petrovna. I have his scooter, his watch, and his left shoe.
kostya: I only bet the left one!
misha: Give the boy his things back. He's an idiot, it isn't fair.
zina: Fair! What a lovely word. I taught mathematics for thirty years, and I never once met it in a problem.
zina: Twenty-one. The old rules. A jack is two, a queen is three, a king is four, an ace is eleven. First to three. If you win, the boy goes home with two shoes.`); const S = [`zina: Beginner's luck. It's the only kind that's honest.`, `zina: Don't be sad. Ten per cent of all people are unlucky, and the rest play against me.`, `zina: My late husband used to breathe like that when he had a bad hand. That's why he's late.`, `zina: Watch the cards, young man, not my face. My face retired in ninety-one.`, `zina: Oh, this is nice. It's so rarely nice.`]; const r = await m.twentyone({ name: 'Zinaida Petrovna', round: async (i, win, a, b) => { if (a < 3 && b < 3) await m.say(S[i % S.length]); } }); m.flags.zina = r.caught ? 'caught' : r.me === 3 ? 'won' : 'lost'; await m.scene(r.caught ? `
misha: Stop. Lift up your arm.
zina: Which one?
misha: The one with the ace of spades in it.
zina: ...Three years. Three years, and nobody's ever looked at my sleeves. They look at my grey hair, and they feel ashamed of themselves.
zina: Take the scooter. Take the shoe. You're the first person at this table with an education.` : r.me === 3 ? `
zina: Well, well. You've beaten me, and I was cheating.
misha: You were cheating?
zina: From the second hand. It's a matter of principle. Never lend money, never play honestly, and never sign anything on a Friday. I only ever broke one of them.
kostya: Which one?
zina: Look at my wrist, Kostenka.` : `
zina: That's three. Your shoes, please.
misha: Both?
zina: No, no. Keep them. And take the boy's. I've enjoyed it so much that I'll give you a discount for seniority. Mine.
misha: Why?
zina: Because you've lost like a decent person. Look at my wrist.`); await m.scene(`
misha: A two. You're Number Two.
zina: And you're the new Nine. I knew it when you came in. You looked at the door first, and at the money second.
zina: I signed for my grandson's flat. He lives in it. He sends a card at New Year. And I carry envelopes in a pram, with a doll on top. In four years nobody's searched it. Everybody says, what a quiet baby.
misha: Did you know the one before me?
zina: He owed me eleven thousand and a tango. He paid the tango.
zina: Two men lost to me yesterday, and they're waiting outside. They didn't lose like decent people. Be a good boy, and see me to the pram.`); m.free(); } },
  { at: 'zina', run: async m => { const c = m.at('zina', 6, 0), s = m.spots(c[0], c[1], 3, 1.5, 6), L = [m.cast('thug', ...s[0]), m.cast('thug2', ...s[1]), m.foes([s[2]])[0]]; const z = m.cast('zina', ...m.at('zina', 1.6, 1)); m.A.face(z, m.P); m.keep(z, 'Zinaida Petrovna was hurt'); await m.wait(.6); await m.say(`
thug: There she is. The old witch. She's got forty thousand of ours in that pram.
zina: Forty-two. You tipped.
thug2: And who are you? Her son?
misha: I'm the baby.`); for (const a of L) { a.team = 'foe'; a.hp = 62; } await m.brawl(L, 'Fight them off. Protect Zinaida Petrovna'); await m.scene(`
zina: Your left is slow. But you've got a good heart, and you don't stop. It's a rare combination, and it usually ends badly.
misha: So I've been told.
zina: Listen. If it ever comes to that, and it will, I'm not running. I've got a hip. Somebody will have to come and get me.
misha: I'm a taxi driver. It's what I do.
zina: I'll remember that you said so. I remember all the cards.`); m.leave('zina'); await m.say(`
kostya: Misha? She's kept the shoe.`); } } ] },

{ id: 'tail', name: 'Two Cars Behind', ru: 'Через две машины', ch: 'Act I · The Meter', at: 'tsar', pay: 0, call: `
misha: Think. The jeep that chased the accountant had restaurant plates on the dashboard. Tsar, on the Ring. If I wait there, it'll lead me to whoever owns the word Koltso.`, stages: [
  { at: 'tsar', hour: 18.6, weather: 'cloudy', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); const w = m.W('tsar'), v = m.car('gwagon', w.x + w.nz * 48 + w.nx * 12, w.z - w.nx * 48 + w.nz * 12, { paint: [.02, .02, .025] }); m.crew(v, ['male-adult-08', 'rustam'], { quiet: 1 }); await m.say(`
misha: There. The jeep. And Mister Five Stars in the passenger seat.
misha: Two cars behind. Don't stare. Everybody follows somebody in this town.`); const k = m.W('koltso'); await m.tail(v, [k.x + k.nx * 6, k.z + k.nz * 6], 'Follow the jeep. Not too close, not too far', { lim: 12.5 }); m.T.jeep = v; } },
  { at: 'koltso', run: async m => { const w = m.W('koltso'), p = m.at('koltso', 3.2, .4); m.cast('gleb', p[0], p[1], p[2]); const r = m.cast('rustam', p[0] + w.nx * 1.6 + 1, p[1] + w.nz * 1.6, p[2] + 3.1); m.A.face(m.T.cast.gleb, r); m.A.face(r, m.T.cast.gleb); m.T.cast.gleb.talk = 'm_talk_neutral'; await m.out('Leave the car'); await m.photo(m.T.cast.gleb, 'Photograph the man Rustam is talking to. Stay out of sight', 45); await m.say(`misha: Got you. Whoever you are, you've never had to look for a parking space in your life.`); const d = m.cast('dasha', m.P.x - 1.6, m.P.z - 1.2); await m.scene(`
dasha: Your flash was on.
misha: Who are you?
dasha: Somebody who's been standing behind that kiosk for four hours with her flash off. Dasha. You've just ruined my evening.
misha: You're with the police?
dasha: Worse. I make a podcast.
dasha: That's Gleb Savin. He buys other people's debts for kopecks, and he sells back their lives at full price. He's never been photographed talking to that other one. Until now. Congratulations.
misha: My brother worked for them.
dasha: What was his name?
misha: Orlov. Alexei Orlov.
dasha: ...Lyosha. You're Misha.
dasha: Not here. Cafe Double Line, tomorrow at noon. And take the stairs, not the lift. That's not a code, I'm just worried about you.`); m.leave('dasha'); } } ] },

{ id: 'interview', name: 'The Interview', ru: 'Интервью', ch: 'Act I · The Meter', at: 'cafe', pay: 0, call: `
dasha: It's noon. I'm at the corner table, and I've ordered for you, because you look like a man who orders nothing.`, stages: [
  { at: 'cafe', hour: 12.2, weather: 'clear', run: async m => { await m.enter('cafe', 'Meet Dasha in the cafe', Q => { m.sitIn(Q, 'dasha'); }); await m.scene(`
dasha: Sit. Eat the syrniki. They're the only honest thing in this district.
misha: You knew my brother.
dasha: He wrote to me in September. He said that he had the whole book. Every debt that Savin ever bought. Forty-one thousand names. Who owes, who paid, who was made to work it off.
misha: Lyosha could barely keep a shopping list.
dasha: Then he learned. He was supposed to bring it to me on the ninth. He never came. On the tenth I read about a car in the river.
misha: They told us that he fell asleep.
dasha: Misha, he sent me a voice message at one in the morning. I've never played it to anyone. I think that it's yours.
lyosha: Dasha, it's me. I'm fine, everything's fine, I've just... I've put it where only an idiot would look. So Misha will find it. If something happens, tell my brother that he was right about the car. And tell him... no. That's all. I'll tell him myself.
misha: Play the end again.
lyosha: I'll tell him myself.
misha: Idiot. You idiot, Lyosha.
dasha: What did he mean, about the car?
misha: I told him not to buy it. A Volga. He bought it anyway. He said it had a soul.
dasha: The phone that you've got. It's Belsky's, the accountant's?
misha: It rings, and a woman calls me Nine.
dasha: Then you're carrying the book, and they don't know it yet. Don't look round. There are two men by the door, and neither of them has ordered.`); m.free(); } },
  { at: 'cafe', run: async m => { m.cast('dasha'); m.follow('dasha'); m.keep(m.T.cast.dasha, 'Dasha was killed'); const v = m.taxi(); await m.getIn(v, 'Get Dasha to the car'); await m.until(() => m.T.cast.dasha.seat || (m.A.follow(m.T.cast.dasha), 0)); const H = m.hunters(2, { d: 60, gun: 'pistol', acc: 1.6, lim: 28 }); m.bg(`
dasha: Left! No, your left!
misha: I've only got the one!
dasha: They're shooting! In the middle of the day! That's so... that's actually a very good opening for the episode.
misha: Get your head down!
dasha: Lyosha said that you were the boring one!
misha: I am the boring one!`); await m.shake(H, 'Lose Savin\'s men', { t: 6, d: 150, min: 30 }); } },
  { at: 'cafe', car: 1, run: async m => { m.aboard('dasha'); await m.drive('studio', 'Take Dasha to her studio', `
dasha: So. What will you do?
misha: I drive people home. That's what I do.
dasha: They'll take your mother's flat. They took my father's. That's why I started. It wasn't journalism, it was manners.
misha: What do you need?
dasha: The book. The real one, with the key. Without a key it's only noise.
misha: And if I get it?
dasha: Then forty-one thousand people wake up, and nobody's waiting downstairs.
misha: You talk like Lyosha.
dasha: No. He talked like you. He quoted you all the time. It was very annoying.`); m.ditch('dasha'); await m.say(`dasha: Go and work for them, Misha. Be a good Nine. And listen to everything.`); m.leave('dasha', m.W('studio').x, m.W('studio').z); await m.wait(2); } } ] },

{ id: 'stars', name: 'Five Stars', ru: 'Пять звёзд', ch: 'Act I · The Meter', at: 'koltso', pay: 10000, call: `
vera: Nine. Mister Savin would like to see you. In person.
misha: What if I'm busy?
vera: Nobody has ever been busy. Wear something without a stripe.`, stages: [
  { at: 'koltso', hour: 19.8, weather: 'clear', run: async m => { const Q = await m.enter('koltso', 'Enter the Koltso office', Q => { const s = Q.spots.find(s => s.role === 'boss' && s.seat) || Q.spots.find(s => s.seat); m.sitIn(Q, 'gleb', s?.role); m.into(Q, 'rustam', 2.8, 4.6, 0); }); await m.scene(`
gleb: Mikhail Orlov. Sit down, please. Tea? Rustam makes it terribly, but with great feeling.
misha: I'll stand.
gleb: Your brother sat. It's all right, it isn't a test.
gleb: Do you know what I do? I read. Banks lend money to people whom they've never looked at. Then they get bored, and sell me the paper for three kopecks on the rouble. And I'm the first person who reads it.
misha: And then you send two men to a pensioner.
gleb: Yes. I heard that you sent them back. I liked that. A bank would have sent a letter.
gleb: Four million two hundred. Your brother signed it. He was charming, and he was a thief. I forgave the first and I couldn't forgive the second.
misha: What did he steal?
gleb: Something that rings. It's in your left pocket.
gleb: I could take it. Rustam would like me to take it. But a locked box is only furniture. Somebody will try to open it, and I would like that somebody to work for me.
gleb: So here's what I'm offering. You stay Nine. Every job comes off the bill. No interest. Nobody rings your mother's bell. In a year you're a free man with a very good knowledge of the streets.
misha: And if I say no?
gleb: Then you're a man who owes four million, and lives with that. Most people do. It's called a mortgage.`); const q = await m.ask('Savin offers to let you work the debt off', ['"I\'ll drive. That\'s all I\'ll do."', '"What happened to my brother?"']); m.flags.askedGleb = q; await m.scene(q ? `
misha: What happened to my brother?
gleb: He drove into a river, Mikhail. I sent flowers. An even number.
gleb: People in grief want an author. Sometimes there isn't one. Sometimes there's only weather.
rustam: It was raining.
gleb: Thank you, Rustam.
misha: I'll drive. For my mother.` : `
misha: I'll drive. That's all I'll do.
gleb: That's all that anybody does. Rustam also only drove, once.
rustam: I had a licence for buses.`); await m.scene(`
gleb: Welcome to the Ring. It's a good road. It always brings you back.`); m.free(); } },
  { at: 'koltso', car: 1, run: async m => { await m.getIn(m.taxi(), 'Go back to your taxi'); m.audio.ring(); await m.wait(1.4); await m.drive('bar', 'Drive to Tamaz\'s bar near Taganskaya', `
vera: You said yes.
misha: Did I have a choice?
vera: No. But you'd be surprised how many people don't notice.
vera: Nine... turn left at the lights. There's an accident on the right.
misha: Is that an order?
vera: It's traffic information.`, { r: 14 }); const Q = await m.enter('bar', 'Have a drink with Tamaz', Q => { m.into(Q, 'tamaz', -.6, 3, 0); }); await m.scene(`
tamaz: You've got the face of a man who's signed something.
misha: I'm going to work for the people who killed Lyosha.
tamaz: Ah. And I thought that it was marriage.
misha: He left something. A book, in this phone. I don't have the key. I need to be close to them until I find it.
tamaz: Close to them. Misha, a man who warms himself at a burning house is warm, yes. For a while.
misha: Will you help me?
tamaz: I changed your nappies.
misha: You did not.
tamaz: I was in the building! Drink. To Lyosha. We don't clink.
misha: We don't clink.`); m.free(); } } ] },
];

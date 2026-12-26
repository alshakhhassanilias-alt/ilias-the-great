// Ordinary days. The three before it all starts, and the quiet evenings in between: people eating, joking, falling asleep in the car.
import { dance } from './games.js';
const speed = P => P.veh ? Math.hypot(P.veh.vx, P.veh.vz) : 0;
// something to do with the car that a passenger wants to see; nobody loses for not managing it
const show = async (m, text, ok, s = 75) => { let t = 0, d = 0; m.T.objective(text); try { await m.wheels(dt => { if (m.P.veh) t += dt; if (ok(dt)) d = 1; return d || t > s; }); } finally { m.T.objective(null); m.T.meter(null); } return d; };
const PRO = 'Prologue · Green Light';
export const DAYS = [
{ id: 'monday', name: 'Monday, Ten A.M.', ru: 'Понедельник, десять утра', ch: PRO, at: 'home', pay: 0, stages: [
  { at: 'home', hour: 10.2, weather: 'clear', run: async m => {
    if (!m.flags.open) { // the opening: the city by day and a man who likes it
      let said = 0; m.T.lock = 1; m.bg(`
misha: There's thirteen million people in this city, and some nights I think I've driven all of them.
misha: I had a guy with a goat once. I had two judges who weren't talking to each other. I had a ballerina who slept the whole way home with her feet on the dashboard.
misha: I'm Misha. I drive a taxi. That's pretty much it.`).then(() => said = 1, () => said = 1);
      await m.view([-560, 150, 560], [-850, 175, 715], 9, .85, { to: [-700, 178, 420], stay: 1 }); await m.view([330, 172, -330], [150, 176, -190], 9, .85, { to: [60, 178, -40], stay: 1 }); await m.view([1672, 146, 1362], [1757, 133, 1270], 8, .85, { to: [1700, 139, 1322], stay: 1 }); await m.until(() => said || m.T.skip); await m.black(() => { m.g.cine = null; m.endScene(); }); m.flags.open = 1;
    }
    m.cast('tamaz', ...m.at('home', 3.4, 1.2)); m.taxi(); await m.scene(`
tamaz: There he is! Look at you. You look like an unmade bed.
misha: It's ten in the morning, Tamaz. I got in at six.
tamaz: I fixed the noise.
misha: You didn't. Really? What was it?
tamaz: A spoon.
misha: What do you mean, a spoon?
tamaz: There was a spoon in your engine, Misha! A soup spoon! I've been fixing cars for thirty years, I've never had a spoon!
misha: [chuckle] Can I have it back?
tamaz: No. It's a good spoon. Come on, get in, I want to hear her run. And you're buying lunch.`); await m.getIn(m.taxi(), 'Walk up to your taxi and press E'); m.toast('Driving', 'W and S: gas and brake. A and D: steer. Space: handbrake. Follow the yellow line on the small map'); await m.ride('tamaz', 'Let Tamaz get in'); } },
  { at: 'home', car: 1, run: async m => { m.aboard('tamaz'); await m.drive('bar', 'Drive to the bar near Taganskaya for lunch', `
tamaz: Do you hear that?
misha: I don't hear anything.
tamaz: Exactly! [laugh] That's art, that is.
misha: What do I owe you?
tamaz: For the spoon? Nothing. For the gearbox in March, eleven thousand.
misha: Friday.
tamaz: You said Friday in March.
misha: I didn't say which one.
tamaz: You know how your brother used to pay me? He'd come in, tell me one joke, and leave. For four years.
misha: Were they any good?
tamaz: They were terrible. [sigh] I'd give you the gearbox for one more.`, { r: 14 }); m.ditch('tamaz'); } },
  { at: 'bar', run: async m => { await m.enter('bar', 'Go in and have lunch with Tamaz', Q => { m.into(Q, 'tamaz', -.6, 3, 0); }); await m.scene(`
tamaz: Two dumplings, two beers. No, one beer. He's driving.
misha: So I get to watch.
tamaz: You get to watch. Listen, I've been thinking. The place next to my garage is empty. We knock the wall through. Two lifts instead of one. You and me.
misha: With what money?
tamaz: That's the second part of the plan.
misha: What's the second part?
tamaz: I haven't done the second part.
misha: What would we even call it?
tamaz: Tamaz and Son.
misha: I'm not your son.
tamaz: Tamaz and Not My Son. Even better! People would remember that!`); const q = await m.ask('Tamaz takes a coin out of his pocket. The loser pays for lunch', ['Heads', 'Tails']); m.audio.cash(); m.money(-700); await m.scene(q ? `
tamaz: Heads! You're paying.
misha: You always win with that coin. Show me the other side.
tamaz: No.
misha: Tamaz. Show me the other side.
tamaz: Lyosha gave me this coin. It's a lovely coin. Eat your dumplings.` : `
tamaz: It's on its edge. That doesn't count. You're paying.
misha: How is it on its edge?
tamaz: It fell in the sour cream. Lyosha gave me this coin, you know. It never did like to land.
misha: [chuckle] I bet it didn't.`); m.free(); } },
  { at: 'bar', run: async m => { await m.getIn(m.taxi(), 'Get back in the car'); m.cast('tamaz', ...m.at('bar', 3, 1)); await m.ride('tamaz', 'Let Tamaz get in'); m.bg(`
tamaz: Now show me what she can do. Go on. I didn't take a spoon out of her so she could crawl.`); let top = 0; const ok = await show(m, 'Show Tamaz what she can do: get above 80 km/h', () => { const u = speed(m.P); top = Math.max(top, u); m.T.meter(`${Math.round(u * 3.6)} km/h`, u / 22.3); return u > 22.3; }); await m.say(ok ? `
tamaz: [laugh] There she goes! You hear that? Not one spoon!
misha: You're holding on to the door.
tamaz: I'm checking the door!` : `
tamaz: All right, all right. There's traffic. I believe you.
misha: It's Monday. This is as fast as Moscow goes.`); await m.drive('garage', 'Take Tamaz back to his garage', `
tamaz: Have you been to see your mother?
misha: Sunday.
tamaz: She rang me, you know. She asked me if you're eating.
misha: What did you say?
tamaz: I said you eat like a horse. She said, "A thin horse?" I had to hang up.`, { r: 14 }); m.ditch('tamaz'); await m.say(`
tamaz: Go home and sleep. No. Go and work. No, wait, go and eat something.
misha: In that order?
tamaz: Any order! Go!`); m.leave('tamaz'); await m.wait(1.5); } } ] },

{ id: 'fares', name: 'Three Fares', ru: 'Три заказа', ch: PRO, at: 'locker', pay: 0, call: `
misha: Okay. App's on, tank's full, no spoons. Let's see who's out there.`, stages: [
  { at: 'locker', hour: 13.1, weather: 'clear', run: async m => { m.cast('arina', ...m.at('locker', 4, 1)); await m.getIn(m.taxi(), 'Get in your taxi'); await m.go('locker', 'First passenger: Arina, by the station', { car: 1, r: 14 }); await m.ride('arina', 'Stop next to the passenger'); await m.say(`
arina: Hi, hi, hi! Can we go fast? I've got a history exam at two, and I don't know anything.
misha: Nothing at all?
arina: I know Peter the Great was tall.
misha: Well, that's a start. Belt on.`); } },
  { at: 'locker', car: 1, run: async m => { m.aboard('arina'); m.bg(`
arina: Ask me something! Anything! Ask me what you'd ask me if you were a really mean old professor!`); const trip = m.go('lawyer', 'Get Arina to her exam before two o\'clock', { car: 1, r: 15, time: 260, late: 'The exam started without Arina' }); trip.catch(() => { }); await m.wait(7); const q = await m.ask('Ask Arina something about Moscow', ['"Who founded it?"', '"Who burned it down?"', '"What was here before the Garden Ring?"']); m.bg([`
arina: Oh! I know this! Yuri Dolgoruky! Eleven forty-seven! He's the guy on the horse!
misha: See? You're fine.
arina: I only know it because my first kiss was under the horse.
misha: Maybe don't write that down.`, `
arina: Which time?
misha: What do you mean, which time?
arina: The Poles, Napoleon, a candle in seventeen thirty-seven... Oh my God. I know so many fires!
misha: [laugh] You see? You're an expert.`, `
arina: Gardens?
misha: Yeah, but why's it round?
arina: Because... there was a wall! There was a wall, and they knocked it down, and people had to plant trees! That's why it's called that!
misha: I've been driving round it for eight years. Nobody ever told me that.
arina: [laugh] I'm teaching the driver!`][q]); await trip; await m.say(`
arina: Four minutes! We've got four minutes! You're the best! If I pass, I'm going to call you!
misha: You haven't got my number.
arina: It's on the door, silly!`); const a = m.ditch('arina'); m.money(480); m.leave('arina'); await m.wait(2); } },
  { at: 'lawyer', car: 1, run: async m => { m.cast('semyon', ...m.at('pawn', 4, 1)); m.bg(`misha: Next. "Semyon, one bucket." What does that mean, one bucket?`); await m.go('pawn', 'Second passenger: Semyon, one bucket', { car: 1, r: 14 }); await m.ride('semyon', 'Stop next to the passenger'); await m.say(`
semyon: Good afternoon. There are two of us.
misha: I only see one.
semyon: Valentin is in the bucket.
misha: Is that a fish?
semyon: He's a carp. I bought him for dinner on Thursday. But then we got talking.`); } },
  { at: 'pawn', car: 1, run: async m => { m.aboard('semyon'); const stop = m.smooth({ t: 400, why: 'The bucket tipped over. Valentin is on the floor', late: 'Valentin couldn\'t wait any longer' }); await m.drive([1290, 620], 'Take Semyon and the carp to the river. Don\'t spill the bucket', `
semyon: Gently on the corners, please. He's a nervous traveller.
misha: What do you two talk about?
semyon: Football, mostly. My wife didn't like football.
misha: Didn't?
semyon: Three years ago in April. It's very quiet, you know, a flat with one person in it. You start saying good morning to things.
misha: I say good morning to the car.
semyon: Does she answer?
misha: She used to. It turned out to be a spoon.
semyon: [laugh] Oh, that's good. Valentin, did you hear that?`, { r: 16 }); stop(); const a = m.ditch('semyon'); await m.out('Get out and help him with the bucket'); m.A.go(a, m.P.x + 1.6, m.P.z + .6, { r: 1.2 }); await m.wait(2.2); await m.scene(`
semyon: Well. Here we are, my friend. It's a big river. Don't talk to anybody with a hook.
misha: Do you want me to give you a minute?
semyon: No, no. It's nicer with company. There he goes! Did you see him go?
misha: I saw him.
semyon: Are you all right, young man?
misha: Yeah. I just... don't come down here much.
semyon: Lost somebody?
misha: My brother. By the bridge there.
semyon: Ah. [sigh] Then you say good morning to him, too. He'll hear it. What do I owe you?
misha: Nothing. Fish go free.`); m.leave('semyon'); await m.wait(1); } },
  { at: [1290, 620], run: async m => { m.cast('igor', ...m.at('clinic', 4, 1)); await m.getIn(m.taxi(), 'Get back in the taxi'); m.bg(`misha: One more, and then I'm going to bed. Igor. Two stops.`); await m.go('clinic', 'Third passenger: Igor', { car: 1, r: 14 }); await m.ride('igor', 'Stop next to the passenger'); await m.say(`
igor: Hello. Hi. Is it hot in here? I'm really hot.
misha: It's not hot.
igor: I'm going to propose to my girlfriend. In your car. In about ten minutes.
misha: In my car?
igor: We met in a taxi! It's romantic! Is it romantic?
misha: There's a sandwich under your seat. Give me a second.`); } },
  { at: 'clinic', car: 1, run: async m => { m.aboard('igor'); m.cast('nastya', ...m.at('vika', 4, 1)); await m.drive('vika', 'Pick up his girlfriend', `
igor: Can I practise on you?
misha: No.
igor: Nastya. From the first moment I saw you...
misha: Oh, we're doing it. Okay.
igor: ...I knew that you were a person.
misha: A person?
igor: I had a better word! It was a really good word! It's gone!
misha: Just tell her what you like about her.
igor: She laughs at films before the joke. Because she's already seen them. She always forgets she's seen them.
misha: Then say that. Say exactly that.`, { r: 14 }); await m.ride('nastya', 'Stop next to Nastya'); } },
  { at: 'vika', car: 1, run: async m => { m.aboard('igor', 'nastya'); await m.drive('flowers', 'Drive them to dinner, and keep your eyes on the road', `
nastya: Why are you so sweaty?
igor: I'm not. Nastya. You laugh at films before the joke.
nastya: What?
igor: And I want to be there. Every time. For all the jokes. Will you marry me?
nastya: Oh. Oh, Igor.
nastya: No.
igor: No?
nastya: I got the job. In Kazan. I leave on Friday. I was going to tell you at dinner.
igor: Right. Okay. Great. That's great. Congratulations.
nastya: How far is it to the restaurant?
misha: Fifteen minutes.
igor: Oh God.`, { r: 14 }); const q = await m.ask('Nobody has said anything for a very long time', ['Turn the radio on', '"There\'s a train to Kazan every night"', 'Say nothing. Drive']); await m.say([`
radio: ...and that was for everybody who's in love this afternoon! Here's another one!
misha: Sorry. Sorry. I'm turning it off.
nastya: [laugh] No, leave it. It's so bad it's good.
igor: She's laughing before the song's even started. You see? That's what I mean.`, `
misha: There's a night train, you know. To Kazan. Gets in at eight in the morning.
nastya: Is there?
misha: Every day. I take people to it all the time. They always come back looking tired and happy.
igor: I like trains.
nastya: [chuckle] You get sick on trains, Igor.
igor: I'd get sick for you.`, `
nastya: You're a very quiet driver.
misha: I'm not here. I'm part of the car.
igor: [sigh] Can I be part of the car?`][q]); m.flags.kazan = q === 1; m.ditch('igor'); m.ditch('nastya'); m.money(q === 1 ? 2400 : 1300); m.leave('igor'); m.leave('nastya'); await m.wait(1.4); await m.say(`
misha: He tipped me. She said no, and he tipped me.
misha: [sigh] I love this job.`); } } ] },

{ id: 'sunday', name: 'Sunday Soup', ru: 'Воскресный суп', ch: PRO, at: 'mama', pay: 0, call: `
mama: It's Sunday. The soup's getting cold.
misha: I'm five minutes away, Mama.
mama: You're in bed.
misha: I'm fifteen minutes away.
mama: Bring bread. Not the black one.`, stages: [
  { at: 'mama', hour: 13, weather: 'clear', run: async m => { await m.enter('mama', 'Have lunch at Mama\'s', Q => { m.sitIn(Q, 'mama'); }); await m.scene(`
mama: Take your shoes off. What's that?
misha: Bread.
mama: It's black.
misha: They only had black.
mama: They've had white in that shop since nineteen fifty-two. Sit. Eat. Who cut your hair?
misha: Nobody.
mama: I can see that.
misha: Mama, there's three plates.
mama: I know how many there are.
misha: [sigh] Okay.
mama: He's always late. If I don't put it out, he'll say we started without him.`); const Q = m.g.rooms.cur, p = m.inR(Q, ...m.open(Q, 1.2, 3.8)); await m.use(p[0], p[1], 'Change the light bulb in the hall for Mama', 'Change the bulb', { r: 1.7 }); m.audio.click?.(); await m.scene(`
mama: Is it done? You're so tall. Lyosha had to jump.
misha: He broke three of them jumping.
mama: Four. He hid one. [laugh] It was in the flour!
misha: How's the back?
mama: Thirty-one years on the trolleybus. My back's fine, it's the chairs that got worse. You know what I miss? Four in the morning. First bus out. The whole Ring, and nobody on it but me.
misha: I know that one. It's the best hour there is.
mama: That's because you're mine. Come on. Put your shoes back on. I want to go to the river.`); m.free(); } },
  { at: 'mama', run: async m => { m.cast('mama', ...m.at('mama', 2.6, 1)); m.follow('mama'); await m.getIn(m.taxi(), 'Get in your taxi with Mama'); await m.ride('mama', 'Wait for Mama'); await m.drive([1290, 620], 'Take Mama to the river', `
mama: You took that corner too wide.
misha: I've got a licence, Mama.
mama: So does your uncle. He drove into a bakery.
misha: How many times have you told me that?
mama: Until you take the corners properly. Slow in, fast out. Eleven tons, and I never spilled a pensioner.
misha: Do you want to drive?
mama: Yes.
misha: I was joking.
mama: I wasn't.`, { r: 16 }); m.ditch('mama'); } },
  { at: [1290, 620], run: async m => { const a = m.cast('mama', m.P.x + 2.4, m.P.z + 1, 0); await m.out('Get out and stand with Mama for a while'); await m.scene(`
mama: I brought him an apple. He never liked flowers.
misha: Eight months on Tuesday.
mama: They told me he fell asleep.
misha: I know what they told you.
mama: He couldn't fall asleep in his own bed! When he was a baby, I'd take him round the Ring in the trolleybus, all night. Eleven times round. And he'd still be looking out of the window.
misha: I remember. I was asleep on the back seat.
mama: You could always sleep anywhere. [chuckle]
misha: He was tired, Mama. He was working all the time. He never said what it was.
mama: You go round and round too, Misha. Every night. I don't want you to get stuck there.
misha: I'm not stuck.
mama: Eat the soup I gave you. It's in the bag. And ring me when you get in. I don't care what time it is.
misha: I'll ring you.
mama: He used to say that. "I'll ring you." [sniff] Come on, take me home. My programme's on at six.`); } },
  { at: [1290, 620], run: async m => { m.cast('mama', m.P.x + 2, m.P.z + 1, 0); await m.getIn(m.taxi(), 'Take Mama home'); await m.ride('mama', 'Wait for Mama'); await m.drive('mama', 'Take Mama home', `
mama: That was better. That corner. Slow in, fast out.
misha: Thank you.
mama: Don't let it go to your head.`, { r: 14 }); m.ditch('mama'); m.leave('mama', m.W('mama').x, m.W('mama').z); await m.wait(2); } } ] },

{ id: 'lesson', name: 'First Gear', ru: 'Первая передача', ch: 'Act I · The Meter', at: 'kostya', pay: 0, call: `
kostya: Misha, are you busy? It's not work. I want to ask you something, and you can't laugh.
misha: Okay.
kostya: You're already laughing! I can hear it! [sigh] Can you teach me to drive?`, stages: [
  { at: 'kostya', hour: 18.4, weather: 'clear', run: async m => { m.cast('kostya', ...m.at('kostya', 3, 1)); await m.getIn(m.taxi(), 'Get in your taxi'); await m.ride('kostya', 'Pick up Kostya'); await m.say(`
kostya: Okay. I brought a notebook.
misha: Hasn't your dad ever let you drive?
kostya: He left when I was four. He took the car. That's kind of all I know about him, he had a car.
misha: Right. Then watch my feet. First thing: going fast is easy. Anybody can do it.`); } },
  { at: 'kostya', car: 1, run: async m => { m.aboard('kostya'); const a = await show(m, 'Show Kostya: get up to 90 km/h', () => { const u = speed(m.P); m.T.meter(`${Math.round(u * 3.6)} km/h`, u / 25); return u > 25; }); await m.say(a ? `
kostya: Whoa! Whoa, okay! What do I write?
misha: Write, "Fast is easy. Stopping is the hard part."` : `
misha: Too many cars. Doesn't matter. Write this down: "Fast is easy. Stopping is the hard part."`); let hi = 0; await show(m, 'Now stop as hard as you can', () => { const u = speed(m.P); hi = Math.max(hi, u); if (hi < 9) m.T.meter('Get some speed first', hi / 9); else m.T.meter('Brake!', u / hi, 1); return hi > 9 && u < .6; }); await m.say(`
kostya: [gasp] My notebook's on the windscreen.
misha: That's lesson two. Everything in the car wants to keep going.
misha: And lesson three, you never do this with a passenger. Hold on to something.`); let y0 = null, y = 0; const turn = await show(m, 'Do a handbrake turn: get some speed, steer and hold Space', dt => { const v = m.P.veh; if (!v) return false; const u = speed(m.P); if (y0 !== null) { let d = v.yaw - y0; d = Math.atan2(Math.sin(d), Math.cos(d)); y = u > 2.5 ? y * Math.pow(.6, dt) + d : 0; } y0 = v.yaw; m.T.meter('Round she goes', Math.abs(y) / 1.7); return Math.abs(y) > 1.7; }); await m.say(turn ? `
kostya: [laugh] Again! Do it again!
misha: No. I've got four thousand kilometres on these tyres.
kostya: That's the coolest thing anybody's ever done for me.
misha: You need to get out more.` : `
misha: My knees are too old for this. Imagine I spun round. Imagine it was amazing.
kostya: [laugh] It was amazing. I'm writing down that it was amazing.`); } },
  { at: 'kostya', car: 1, run: async m => { m.aboard('kostya'); await m.drive('flowers', 'Drive down to the south side. Kostya wants ice cream', `
kostya: So if I pay it off, I'm getting a van. An ice cream van.
misha: Not a sports car?
kostya: Everybody hates a guy in a sports car. Nobody hates the ice cream guy. Think about it. When did you ever see somebody and go, "Oh no, ice cream"?
misha: You've thought about this a lot.
kostya: I've got the music picked out and everything.
misha: How much do you still owe them?
kostya: Three hundred and forty. Thousand. It was sixty when I signed.
misha: For a phone.
kostya: And a scooter! The scooter was really good!`, { r: 14 }); m.ditch('kostya'); await m.out('Get out and eat ice cream'); await m.scene(`
kostya: Can I tell you something? I lied to you.
misha: About what?
kostya: I do know how to drive. My uncle taught me. I just didn't have anybody to hang out with.
misha: You had me do a handbrake turn.
kostya: That bit was great, though.
misha: [chuckle] You're an idiot. Eat your ice cream.
kostya: Same time next week?
misha: Yeah. Same time next week.`); m.leave('kostya'); await m.wait(1.2); } } ] },

{ id: 'sea', name: 'Nobody\'s Been to the Sea', ru: 'Никто не был на море', ch: 'Act II · Number Nine', at: 'garage', pay: 0, call: `
tamaz: Misha! Garage, eight o'clock. No jobs, no phones. I've got a watermelon.
misha: What are we celebrating?
tamaz: I just told you. I've got a watermelon.`, stages: [
  { at: 'garage', hour: 20.3, weather: 'clear', run: async m => { const F = m.flags; await m.enter('garage', 'Go to Tamaz\'s garage. Leave work outside', Q => { m.into(Q, 'tamaz', .6, 3.6, 0); m.into(Q, 'kostya', -1.2, 3.8, 1); m.into(Q, 'dasha', 1.9, 4.4, 3); }); await m.scene(`
tamaz: Eleven kilos! Listen to that! You have to knock on it. If it sounds like a door, it's ready.
kostya: It sounds like my head.
tamaz: Then you're ready too. Sit down!
dasha: You're the one who did the handbrake turn. I've heard about it four times.
misha: Four?
dasha: It gets bigger. Tonight you jumped over a tram.
kostya: It was a small tram!`); if (F.parrot === 1) await m.say(`
parrot: Who owes money? Who owes money?
tamaz: Senator, not at the table!`); const q = await m.ask('The music is on. Kostya is already dancing, badly', ['Dance with him', 'Stay with the watermelon']); if (!q) { const K = m.cast('kostya'); m.A.play(K, 'm_dancing_silly'); const r = await dance(m, { n: 26, bpm: 104, name: 'Garage floor', song: 'polyubi', half: .08 }); m.A.play(K, null); await m.scene(r.k > .6 ? `
dasha: Wait. You can dance?
misha: Zina taught my brother. He taught me. In the kitchen, with a chair.
kostya: I want to be the chair!` : `
dasha: Oh no. Oh, that's terrible. [laugh] Don't stop!
misha: My knee went.
kostya: That's not your knee, that's all of you!`); } else await m.scene(`
tamaz: He's happy, look at him.
misha: He owes them three hundred and forty thousand.
tamaz: I know. And he's dancing. I don't know if he's stupid or if he's the only clever one here.`); await m.scene(`
dasha: Okay, question. Everybody has to answer. It's all gone. The debts, Savin, all of it. It's the next morning. What do you do first?
tamaz: Sleep. Then I knock that wall down. I've already bought the hammer.
kostya: The sea.
dasha: What about it?
kostya: I've never been. Is it really salty? Or is that just something people say?
misha: It's really salty.
kostya: The whole thing?
dasha: You've been, then?
misha: No. My mother used to say we'd go next summer.
tamaz: I've never been either.
dasha: You're from Georgia! You've got a sea!
tamaz: I was busy!
kostya: So nobody's been? Nobody here's ever been to the sea? [laugh] Okay! That's it! That's what we're doing! Misha's driving!
misha: It's fifteen hundred kilometres.
kostya: I'll bring sandwiches.
dasha: You didn't answer, Misha. What would you do?
misha: I don't know. I think I'd turn the green light off, and just drive somewhere. Without anybody telling me where.`); m.free(); } },
  { at: 'garage', run: async m => { m.cast('kostya', ...m.at('garage', 2.6, 1)); await m.getIn(m.taxi(), 'Drive Kostya home'); await m.ride('kostya', 'Wait for Kostya'); await m.drive('kostya', 'Drive Kostya home. Try not to wake him', `
kostya: Misha? Do you think fish know it's salty?
misha: I had one in here once. I should've asked.
kostya: [laugh] You're so weird.
kostya: Will you really drive us?
misha: Yeah. I'll drive.
misha: Kostya?
misha: Okay. Sleep.`, { r: 14 }); await m.say(`
misha: Hey. You're home.
kostya: Hm? Are we there?
misha: Not yet. Next time.`); m.ditch('kostya'); m.leave('kostya', m.W('kostya').x, m.W('kostya').z); await m.wait(2); } } ] },

{ id: 'dad', name: 'Dasha\'s Dad', ru: 'Папа Даши', ch: 'Act III · The Dispatcher', at: 'studio', pay: 0, call: `
dasha: Hey. Are you free for an hour? It's nothing dangerous. I promised my dad I'd bring somebody who can play chess.
misha: I can't play chess.
dasha: That's what he likes.`, stages: [
  { at: 'studio', hour: 17.2, weather: 'cloudy', run: async m => { m.cast('dasha', ...m.at('studio', 3, 1)); await m.getIn(m.taxi(), 'Get in your taxi'); await m.ride('dasha', 'Pick up Dasha'); await m.drive('hostel', 'Drive to the hostel where Dasha\'s father lives', `
dasha: He lives at the hostel. He won't take money from me, so don't say anything about the room.
misha: What happened to his flat?
dasha: He signed for his neighbour. He'd known him for thirty years. The neighbour moved to Cyprus.
misha: And Koltso bought the paper.
dasha: He taught maths for forty years, Misha. He read every page of that contract. It was right there on page nine, and he didn't see it. I think that's what hurts him.
misha: Is that why you started all this?
dasha: No. I started it because I was angry. I kept going because of him. It's not the same thing.`, { r: 14 }); m.ditch('dasha'); } },
  { at: 'hostel', run: async m => { await m.enter('hostel', 'Go in and meet Dasha\'s father', Q => { m.into(Q, 'lev', 0, 3.6, 0); m.into(Q, 'dasha', 1.5, 3.8, 3); }); await m.scene(`
lev: So this is the taxi driver. Sit, sit. White or black?
misha: Whichever one loses.
lev: [laugh] Honest! Dasha, he's honest! White, then. You start.
dasha: Dad, he's had a long week.
lev: So has the king.`); const q1 = await m.ask('Lev Borisovich waits. What do you move?', ['The pawn in front of the king', 'The horse', 'The one that looks like a tower']); await m.scene([`
lev: Good. That's what everybody plays. There's nothing wrong with what everybody plays.`, `
lev: It's a knight, but I like horse better. It's the only one that can jump out of trouble.`, `
lev: It can't move yet. It's stuck behind its own people. [chuckle] I know how it feels.`][q1]); const q2 = await m.ask('He has left his queen where you can take it', ['Take the queen', '"You left your queen there"']); m.flags.lev = q2; await m.scene(q2 ? `
misha: You left your queen there.
lev: Did I?
misha: You did it on purpose.
lev: I do it to everyone Dasha brings. The last one took it without a word. He's a lawyer now.
dasha: Dad!
lev: This one can come back.` : `
misha: Can I take that?
lev: You can. And now look what's behind it.
misha: Oh.
lev: That's how they got my flat. Somebody leaves you something lovely, and you don't look what's behind it. Mate in two.`); await m.scene(`
lev: Is she eating?
dasha: I'm standing right here.
misha: She eats standing up.
lev: Her mother did, too. Look after her, would you? No, she'd hate that. Just be around.
misha: I'm around.
lev: And when you take that man's king, don't be kind about it.`); m.free(); } },
  { at: 'hostel', run: async m => { m.cast('dasha', ...m.at('hostel', 2.6, 1)); await m.getIn(m.taxi(), 'Take Dasha back to the studio'); await m.ride('dasha', 'Wait for Dasha'); await m.drive('studio', 'Take Dasha back to the studio', `
dasha: He hasn't laughed like that since New Year.
misha: I lost in about nine moves.
dasha: Eleven. He was proud of you.
dasha: Can I ask you something? When you're driving somebody, and they're crying in the back. What do you do?
misha: I take the long way. I don't put it on the meter.
dasha: Take the long way, then.`, { r: 14 }); await m.say(`
dasha: Okay. I'm okay. Thanks for the ride, Misha.`); m.ditch('dasha'); m.leave('dasha', m.W('studio').x, m.W('studio').z); await m.wait(1.5); } } ] },

{ id: 'plates', name: 'Thirteen Plates', ru: 'Тринадцать тарелок', ch: 'Act IV · The Twelve', at: 'mama', pay: 0, call: `
mama: Tamaz tells me you've got ten people sleeping in a garage.
misha: He wasn't supposed to tell you that.
mama: What are they eating?
misha: Biscuits, I think.
mama: Biscuits. [sigh] Come and get me. Bring the big car.`, stages: [
  { at: 'mama', hour: 18.6, weather: 'clear', run: async m => { m.cast('mama', ...m.at('mama', 2.6, 1)); await m.getIn(m.taxi(), 'Get in your taxi'); await m.ride('mama', 'Pick up Mama and the pot'); await m.drive('garage2', 'Drive Mama to the second garage. The pot is on her lap', `
mama: Slow in, fast out. If you spill this, I've got a son for sale.
misha: How much did you make?
mama: Two hundred dumplings. I started when he rang.
misha: That was an hour ago.
mama: I had some in the freezer. I always have some in the freezer. You never know who's going to turn up.
misha: Mama, these people. Some of them have done things.
mama: Have they eaten?
misha: No.
mama: Then we'll start with that.`, { r: 14 }); m.ditch('mama'); } },
  { at: 'garage2', run: async m => { const Q = await m.enter('garage2', 'Carry the pot inside', Q => { m.into(Q, 'mama', 0, 3.2, 0); m.into(Q, 'zina', -2.4, 3, 1); m.into(Q, 'seven', -1.2, 4.6, 0); m.into(Q, 'nina', .5, 5.2, 0); m.into(Q, 'arkady', 1.4, 4.4, 0); m.into(Q, 'edik', 2.4, 3.2, 3); }); await m.scene(`
mama: Good evening. I'm Misha's mother. Hands.
seven: What?
mama: Show me your hands. That's what I thought. There's a tap over there. All of you.
zina: Oh, I like her.
seven: I haven't been told to wash my hands since I was nine.
mama: It shows.`); const L = { zina: `
zina: Your mother cheats at cards.
misha: She does not.
zina: She's just taken forty roubles off me, dear. I couldn't be happier.`, seven: `
seven: I had a mother. She made these with cabbage.
misha: Is she...
seven: No, she's alive. She thinks I'm in Norway. I send her postcards. I've got a guy.
misha: You could ring her.
seven: And say what? "I'm in a garage"?
misha: Say you're eating.`, nina: `
nina: Look at him. Eighteen months I only heard his voice. I forgot he hums when he eats.
arkady: I don't hum.
nina: He's humming.`, edik: `
edik: With respect, I'm not very hungry.
misha: You should eat something, Edik.
edik: It's just... she gave me the biggest plate. She doesn't even know me.
misha: That's just how she is.
edik: Yeah. [sniff] It's very good. With respect.` }; const N = { zina: 'Zinaida Petrovna', seven: 'Seven', nina: 'Nina', edik: 'Edik' }, seen = {}; while (Object.keys(seen).length < 4) { let who = 0; const H = Object.keys(N).filter(n => !seen[n]).map(n => { const a = m.T.cast[n], k = m.mark(a.x, a.z, { r: 1.1, route: 0 }), h = { ok: () => !who && Math.hypot(a.x - m.P.x, a.z - m.P.z) < 1.8, t: `Sit with ${N[n]}`, f: () => who = n }; m.T.hints.push(h); return [h, k]; }); m.T.objective(`Sit with everybody for a minute: ${4 - H.length} of 4`); try { await m.until(() => who); } finally { for (const [h, k] of H) { m.T.hints = m.T.hints.filter(q => q !== h); m.unmark(k); } m.T.objective(null); } seen[who] = 1; await m.scene(L[who]); } await m.scene(`
mama: Is that everybody? I put out thirteen.
misha: There's ten of us, Mama.
mama: I can count. One's for Lyosha. One's for the boy with the hat. And one's for whoever comes late.
seven: Somebody should say something.
zina: Then say something, dear.
seven: I've never eaten at a table with this many people and not been working.
seven: That's it. That's what I wanted to say.
mama: That was lovely. Now eat, it's getting cold.`); m.free(); } },
  { at: 'garage2', run: async m => { m.cast('mama', ...m.at('garage2', 2.6, 1)); await m.getIn(m.taxi(), 'Take Mama home'); await m.ride('mama', 'Wait for Mama'); await m.drive('mama', 'Take Mama home', `
mama: The thin one didn't eat. The one who says "with respect".
misha: Edik. He's shy.
mama: He's not shy. He's frightened. I had thirty-one years of looking at people in a mirror, Misha. That boy's frightened of something.
misha: They're all frightened, Mama.
mama: Not like that.`, { r: 14 }); m.ditch('mama'); m.leave('mama', m.W('mama').x, m.W('mama').z); await m.wait(1.5); } } ] },
];

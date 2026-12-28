// Strangers: short stories that have nothing to do with the ring. Somebody stands in a street and needs something small.
// after = the mission of the main story after which this person can be met. who = [character, metres from the door, sideways].
import { CAST } from './cast.js';
import { hyp } from '../nav.js';
import { thing, lose, listen, dance, board, snap, chimes } from './games.js';
const P = (name, id, voice, sp, col, o = {}) => ({ name, id, voice, sp, col, ...o });
export const FOLK = {
  valera: P('Valera', 'male-adult-08', 'am_santa:.35+am_fenrir:.65', .95, '#c8d0a0', { up: [.5, .12, .1, .6] }), rimma: P('Rimma Karlovna', 'female-adult-11', 'bf_lily:.7+bf_emma:.3', .88, '#d8c8e8', { pit: .95, up: [.3, .28, .4, .7] }), sonya: P('Sonya', 'female-adult-17', 'af_heart:.5+af_sky:.5', 1.06, '#a8e0c0'), nonna: P('Nonna', 'female-adult-05', 'af_nicole:.3+af_kore:.7', .9, '#f0d8a0', { up: [.24, .1, .16, .7] }),
  consult: P('The Consultant', 'business-male-02', 'bm_george:.35+bm_daniel:.65', .9, '#b0b8c8', { up: [.3, .31, .34, .85], lo: [.3, .31, .34, .85] }), bulb: P('A man with a problem', 'male-adult-16', 'am_echo:.6+am_liam:.4', 1, '#e0c0a0', { up: [.2, .3, .5, .6] }), wife: P('His wife', 'female-adult-08', 'af_nova:.6+af_kore:.4', 1.08, '#e8a0a0', { up: [.5, .2, .24, .6] }),
};
export const STRANGERS = [
{ id: 'tram', name: 'A Cat Called Tram', ru: 'Кот по имени Трамвай', ch: 'Strangers · Mama', at: 'mama', after: 'cake', who: ['mama', 3, 1], pay: 0, note: 'Mama is standing outside her door in her slippers', stages: [
  { at: 'mama', run: async m => { m.cast('mama', ...m.at('mama', 3, 1)); await m.scene(`
mama: He's gone, Misha.
misha: Who's gone?
mama: The cat! Tram! He went out on Tuesday, and he never came back.
misha: He's a cat, Mama. They do that.
mama: Not him. Here, take his food. Shake the box, and then listen. He always answers.
misha: And if he doesn't?
mama: Then shake it again. That's how I found you two.`); } },
  { at: 'mama', run: async m => { const p = m.T.yard1 ??= m.yard('mama', 46), q = m.T.yard2 ??= m.yard('mama', 84); let c = await listen(m, p, 'Find Tram: shake the box and listen'); await m.say(`
misha: There you are. Come here, you idiot. Mama's out in the street in her slippers.`); await m.black(async () => { lose(m.g, c); }); await m.say(`
misha: He was right here! He was right here!`); c = await listen(m, q, 'He\'s moved. Listen again'); await m.say(`
misha: Wait a second. You're not lost, are you? You're going somewhere.`); await m.black(async () => { lose(m.g, c); }); m.T.big('', 'He wants you to follow'); } },
  { at: 'mama', run: async m => { const s = m.A.road(m.W('mama').x + m.W('mama').nx * 120, m.W('mama').z + m.W('mama').nz * 120, { r: 300 }) || { x: m.W('mama').x, z: m.W('mama').z, yaw: 0 }, n = [-Math.sin(s.yaw), Math.cos(s.yaw)]; let b = null; for (const e of [5, 6.5, 8, -5, -6.5, -8]) { const x = s.x + n[0] * e, z = s.z + n[1] * e; if (m.g.world.surf(x, z) !== 1) { b = [x, z]; break; } } b ??= [s.x + n[0] * 5, s.z + n[1] * 5]; const c = await listen(m, b, 'Follow the voice to the road', { hint: 'Sit down next to him' }); await m.say(`
misha: A bus stop. You ran away to a bus stop?
misha: Hang on. This is where Mama used to finish. The last bus. Me and Lyosha used to wait right here.
misha: You came to meet her. She retired eight years ago, buddy.
misha: Come on. She's at home. I'll take you.`); lose(m.g, c); m.T.S.cats = [...new Set([...m.T.S.cats || [], 'tram'])]; await m.go('mama', 'Take Tram home', { r: 4 }); const [x, z, y] = m.at('mama', 3, 1); m.cast('mama', x, z, y); const e = thing(m.g, 'cat', x + .9, z + .3, { a: y }); m.audio.purr?.(e); await m.scene(`
mama: Where was he? Where were you, you bad boy?
misha: At the bus stop, Mama. Your old one.
mama: What? What time?
misha: About twenty to one.
mama: That's when I got off. He used to meet me there, every single night. I thought he just liked the heater.
mama: [sniff] Silly old cat. Go on, there's cake in your car.
misha: How did you get into my car?`); m.P.kits = (m.P.kits || 0) + 1; m.toast('Honey cake', 'It works like a first aid kit'); m.leave('mama', m.W('mama').x, m.W('mama').z); } } ] },

{ id: 'sober', name: 'The Sober Driver', ru: 'Трезвый водитель', ch: 'Strangers · Valera', at: 'bar', after: 'lost', who: ['valera', 4, 1.4], pay: 4000, note: 'A man in a very good coat is explaining something to a lamp post', stages: [
  { at: 'bar', run: async m => { m.cast('valera', ...m.at('bar', 4, 1.4)); await m.scene(`
valera: Are you a driver? You look like a driver.
misha: Where do you need to go?
valera: Home! In my own car! I've had a few.
misha: I can see that. Give me the keys.
valera: Here. No, that's a corkscrew. Here!
misha: Where do you live?
valera: I'll show you! I know this city like the back of my hand!`); const w = m.W('bar'), s = m.A.road(w.x + w.nx * 14, w.z + w.nz * 14, { kerb: 1 }), v = m.car('gwagon', s.x, s.z, { kerb: 1, paint: [.5, .42, .1] }); m.T.val = v; await m.getIn(v, 'Get into Valera\'s car'); await m.ride('valera', 'Stop beside him and let him find the door handle'); } },
  { at: 'bar', car: 'gwagon', run: async m => { m.aboard('valera'); const v = m.P.veh, hp = v.hp; let t = 9, pull = 0, dir = 1, n = 0; const G = ['valera: Left! Left! No, that was last year!', 'valera: Look, a duck!', 'valera: Mind the hedgehog!', 'valera: I\'ll help you. I\'ve got a licence. It\'s for a crane.'], sg = ['Left! Left!', 'A duck!', 'A hedgehog!', 'He\'s helping']; const wheel = dt => { if (m.P.veh !== v) return; if (pull > 0) { pull -= dt; v.w += dir * dt * (Math.abs(v.u) > 4 ? 2.1 : 0); m.T.meter('He\'s got the wheel! Steer against him', pull / .9, 1); if (pull <= 0) m.T.meter(null); return; } if (Math.abs(v.u) > 7 && (t -= dt) < 0) { t = 11 + m.R() * 7; pull = .9; dir = m.R() < .5 ? 1 : -1; m.T.big('', sg[n % 4]); if (n < 4) m.bg(G[n]); n++; } }; m.task(wheel); m.failIf(() => v.hp < .15 && 'There\'s not much left of Valera\'s car'); await m.drive('zina', 'Drive Valera home. He\'s sure of the address', `
valera: You know what the problem is? All the buildings look the same!
misha: They really don't.
valera: My friend got on a plane drunk once. He woke up in Petersburg, in some lady's flat!
misha: That's a movie.
valera: Is it? Oh. Then I don't know who told me that.`, { r: 14 }); await m.say(`
valera: Stop! This is it! Home!
misha: Valera, that's a pool hall.
valera: Is it? Huh.
misha: What can you see from your window?
valera: A tower! A huge one, with a star on top! It keeps me up at night!
misha: Okay. I think I know the place.`); await m.drive('sober', 'Take him to the flats near the tower at Kotelniki', `
valera: You're a good guy. I run a bank, you know.
misha: You run a bank?
valera: A little one. I lend people money, and then I can't sleep.
misha: So let some of them off.
valera: You can't just do that! Can you? Can you just do that?`, { r: 14 }); m.T.tasks = m.T.tasks.filter(f => f !== wheel); m.T.meter(null); const k = v.hp / hp, p = m.at('sober', 3, .8); m.cast('wife', ...p); m.ditch('valera'); await m.scene(`
wife: Oh, thank God. Where was he?
misha: Outside a bar. I'm just the driver.
wife: You brought him and the car. Nobody's ever brought both.
valera: Lena! I'm going to forgive everybody!
wife: That's nice, dear. Lift your foot. Other foot.`); if (k > .8) { m.money(5000); await m.say(`
wife: And not a scratch on it! Here, please, take this.`); } else await m.say(`
wife: What happened to the car? No. Don't tell me. He helped, didn't he?
misha: He helped a lot.`); m.leave('valera', m.W('sober').x, m.W('sober').z); m.leave('wife', m.W('sober').x, m.W('sober').z); } } ] },

{ id: 'thursday', name: 'Thursday', ru: 'Четверг', ch: 'Strangers · The Doctor', at: 'clinic', after: 'doctor', who: ['doctor', 3, 1], pay: 8000, note: 'The doctor from the night clinic is looking at an empty driver\'s seat', stages: [
  { at: 'clinic', hour: 22.6, run: async m => { m.cast('doctor', ...m.at('clinic', 3, 1)); await m.scene(`
doctor: You! Taxi guy! Can you drive an ambulance?
misha: What? What happened to your driver?
doctor: His wife's having a baby, and he fainted. I need somebody for one shift. Come on, please.
misha: I'm not a medic.
doctor: I'm the medic! You drive, and you lift what I tell you to lift!`); const w = m.W('clinic'), s = m.A.road(w.x + w.nx * 14, w.z + w.nz * 14, { kerb: 1 }), v = m.car('gazel', s.x, s.z, { kerb: 1, role: 'ambulance', paint: [1, 1, 1] }); m.aboardIn(v, 'doctor'); await m.getIn(v, 'Get into the ambulance'); m.T.amb = v; } },
  { at: 'clinic', car: 'gazel', run: async m => { m.aboard('doctor'); m.P.veh.role = 'ambulance'; m.P.veh.siren = 1; m.bg(`
doctor: Okay. Male, thirty-four. He's got a light bulb stuck in his mouth.
misha: How did he get a light bulb in his mouth?
doctor: He put it there. They all do. Somebody tells them it won't come out again, and they just have to try it.`); await m.go('hostel', 'First call: Hostel Dvor', { car: 1, r: 15, time: 260, late: 'Another crew took the call' }); m.P.veh.siren = 0; m.cast('bulb', ...m.at('hostel', 3, 0)); m.cast('wife', ...m.at('hostel', 3, 1.3)); m.ditch('doctor'); await m.out('Get out and help the doctor'); await m.scene(`
wife: I left him alone for one minute!
bulb: Mmmf.
doctor: Good evening. Does it hurt?
bulb: Mm-mm.
wife: That's the bathroom bulb! We need that!
doctor: One little injection, and it'll pop right out. Misha, don't even think about it.
misha: I wasn't going to!
doctor: The last driver tried it. The same night.`); m.drop('bulb'); m.drop('wife'); m.leave('doctor', m.P.veh?.x ?? m.P.x + 3, m.P.z); } },
  { at: 'hostel', car: 'gazel', run: async m => { m.aboard('doctor'); m.P.veh.role = 'ambulance'; m.P.veh.siren = 0; await m.drive('thu', 'Second call. No siren', `
doctor: No siren for this one.
misha: Isn't it urgent?
doctor: It's Thursday.
misha: What does that mean?
doctor: She's seventy-nine. She calls every Thursday, at a quarter past eleven. There's nothing wrong with her. We go anyway.`, { r: 14 }); m.ditch('doctor'); await m.enter('thu', 'Go in and wipe your feet', Q => { m.into(Q, 'rimma', .8, 3.4, 0); }); const Q = m.g.rooms.cur; m.into(Q, 'doctor', -1, 2.4, 2); await m.scene(`
rimma: You're late! I nearly got better!
doctor: Good evening, Rimma. Give me your arm.
rimma: Who's this one? Is he the new driver? Sit down, sit down. The tea's hot. Not that cup, that one's taken.
doctor: Your blood pressure's better than mine.`); const c = await m.ask('The radio in the ambulance is calling. There are four cups on the table', ['Sit down and drink the tea', 'Go back to the car']); await m.scene(c === 0 ? `
misha: This is good tea.
rimma: My husband worked on the ambulance. Thirty-one years. On Thursdays they'd all stop here, the whole crew, just for ten minutes.
misha: And then he died?
rimma: Yes. And the next Thursday, I'd put out four cups, without thinking. So I called, and I said I had a pain.
doctor: That was me. I'd only been working two weeks.
rimma: He was so skinny!
misha: So who's the other cup for?
rimma: For him, dear. He's always late.` : `
rimma: Always in a hurry, the new ones! Here, take some jam.
misha: Thank you. Who are all the cups for?
rimma: The crew. My husband was on the ambulance. Go on, go. Somebody out there's really sick.`); m.free(); m.flags.tea = c === 0 ? 1 : 0; m.leave('doctor', m.W('thu').x + m.W('thu').nx * 6, m.W('thu').z + m.W('thu').nz * 6); } },
  { at: 'thu', car: 'gazel', run: async m => { m.aboard('doctor'); m.P.veh.role = 'ambulance'; await m.drive('clinic', 'Take the ambulance back to the clinic', `
misha: How long have you been going there?
doctor: Nine years. Everybody goes. When someone quits, they tell the new guy. Thursday, quarter past eleven, don't take the first cup.
misha: What if she really gets sick?
doctor: Then there'll already be a doctor in the kitchen.
doctor: You drive well, you know. If you ever get tired of the taxi, call me.`, { r: 14 }); m.leave('doctor', m.W('clinic').x, m.W('clinic').z); await m.wait(1); await m.say(`misha: Quarter past eleven. Don't take the first cup.`); } } ] },

{ id: 'gravity', name: 'Gravity', ru: 'Притяжение', ch: 'Strangers · Borya', at: 'club', after: 'orbita', who: ['borya', 3, 1.2], pay: 6000, note: 'Borya is walking up and down in front of Orbita in one shoe', stages: [
  { at: 'club', hour: 23.2, run: async m => { m.cast('borya', ...m.at('club', 3, 1.2)); await m.scene(`
borya: You! Taxi guy! Can you dance?
misha: No.
borya: Perfect! I've got a dance contest in ten minutes, and the champion just fell down my stairs!
misha: Boris, I really can't dance.
borya: Nobody can! That's why they're drinking! Please, or I have to give everyone their money back!`); } },
  { at: 'club', run: async m => { await m.enter('club', 'Go down to the dance floor', Q => { m.into(Q, 'borya', 2, 3, 0); m.crowd(Q, 8); }); const Q = m.g.rooms.cur; Q.dim = .8; const [x, z] = m.inR(Q, 0, Math.min(3.4, Q.dp - 1.5)); m.P.place(x, z, m.P.yaw); m.P.y = Q.y; await m.say(`
borya: Ladies and gentlemen! He drives a taxi, he's never done this before, and he doesn't want to be here! Give it up for Misha!`); m.T.big('A S W D', 'Or the arrow keys: press as each arrow reaches the line'); await m.wait(1.8); let r; for (let i = 0; ; i++) { r = await dance(m, { n: 30 + i * 0, bpm: 108, name: 'The floor', song: 'laserpack', half: .08 }); if (r.k > .5 || i > 1) break; await m.say(`
borya: No! Stop, stop! What was that? Again! And bend your knees!`); } m.T.dk = r.k; await m.say(r.k > .85 ? `
borya: [sniff] I'm not crying. You're crying. That was beautiful!` : r.k > .5 ? `
borya: Okay! Okay, that was dancing! It was weird, but it was dancing!` : `
borya: I've seen a lot of people fall over in here. Never on the beat, though!`); const k = await m.ask('The second round. Borya kicks his other shoe under the bar', ['Dance against Borya', 'Leave while you\'re a legend']); if (k === 0) { await m.say(`
borya: Faster! He thinks it's over! It's me and you now, taxi boy!`); const a = m.cast('borya'); a.st = 'act'; m.A.play(a, 'm_dancing_silly'); const q = await dance(m, { n: 44, bpm: 128, half: .3, name: 'You against Borya', song: 'cyberbeats' }); m.A.play(a, null); m.T.dk = Math.max(m.T.dk, q.k); if (q.k > .8) { m.flags.dance = 1; await m.say(`
borya: [groan] Okay, stop! Stop! You win! My knee's gone!
misha: Are you all right?
borya: No! Your name's going on the wall! In lights!`); } else await m.say(`
borya: Ha! Forty-six years old, and I've still got it!`); } await m.scene(`
borya: You know, my dad was an engineer. He hated this place. He came down here once, and stood by the wall in his coat, for a whole hour.
misha: Did he say anything?
borya: No. But he tapped his foot. One time. [chuckle] I saw it.`); m.free(); Q.dim = 1; if (m.T.dk > .85) m.money(5000); } } ] },

{ id: 'post', name: 'Chess by Post', ru: 'Шахматы по переписке', ch: 'Strangers · The Professor', at: 'books', after: 'books', who: ['professor', 3, 1.2], pay: 5000, note: 'The Professor has a postcard and no stamp', stages: [
  { at: 'books', run: async m => { m.cast('professor', ...m.at('books', 3, 1.2)); await m.scene(`
professor: Misha, are you going south of the river? I need a postcard delivered.
misha: Haven't you heard of the post office?
professor: They've lost it twice. It's a chess move. I've been playing a man called Vetrov for twenty-two years, one move a week. I've never met him.
misha: Never?
professor: No. And I think I've finally got him. Look at this. White to move, mate in one. Do you see it?`); for (; ;) { board('6k1/5ppp/8/8/8/8/1r3PPP/4R1K1', 'White to move. Mate in one'); const q = await m.ask('What does the Professor write on the postcard?', ['Rook takes the second rank: Re2', 'Rook to the end: Re8', 'Pawn out of the way: h3']); if (q === 1) break; await m.say(q === 0 ? `professor: No, no. That's far too nice. Look again.` : `professor: That helps me, not him. Look again.`); } board(null); await m.scene(`
professor: Yes! Rook to e eight! His own pawns are in the way! He can't get out!
professor: Give it to him yourself. And tell me what his face does.`); await m.getIn(m.taxi(), 'Get in your taxi'); await m.drive('post', 'Take the postcard to Zamoskvorechye', `
misha: Twenty-two years. That's a thousand postcards, and he doesn't even know what the guy looks like.`, { r: 14 }); } },
  { at: 'post', run: async m => { await m.enter('post', 'Give Vetrov the postcard', Q => { m.into(Q, 'sonya', .6, 3.3, 0); }); await m.scene(`
sonya: Hi. Yes?
misha: I've got a postcard for Vetrov.
sonya: Oh. He sent a taxi? He's never done that. Give me that. Oh no. Oh, no, the rook! I forgot about the rook!
misha: You're not Vetrov.
sonya: I'm his granddaughter. Sonya. He died in April.
misha: I'm sorry. But the postcards...
sonya: I was going to write and tell him. I really was. And then I looked at the board, and there was a really good move. So I sent it. And then I just kept going.
sonya: Look, we've got a second game going. What would you do here?`); for (; ;) { board('6rk/6pp/8/6N1/8/8/6PP/3Q2K1', 'The new game. It\'s Sonya\'s move, she\'s white'); const q = await m.ask('Sonya has already set up the next game. She\'s biting her nails', ['Take the pawn: Nxh7', 'The queen goes hunting: Qh5', 'The knight jumps in: Nf7']); if (q === 2) break; await m.say(q === 0 ? `sonya: I thought that too. But then his king just takes it.` : `sonya: It looks good, but it doesn't work. I tried it.`); } board(null); await m.scene(`
sonya: The knight! Wait, his king can't move! That's mate!
misha: Is that good?
sonya: He's going to be so mad! [laugh]
sonya: Please don't tell him about Grandad. He'll be nice to me. I don't want him to be nice. I want him to keep playing.`); m.free(); await m.getIn(m.taxi(), 'Get in your taxi'); await m.go('books', 'Take the answer back to the Arbat', { car: 1, r: 14 }); } },
  { at: 'books', run: async m => { m.cast('professor', ...m.at('books', 3, 1.2)); await m.go('books', 'Give the Professor his answer', { r: 4.5, foot: 1 }); await m.say(`
professor: Well? What did his face do?`); const q = await m.ask('The Professor looks at the postcard for a long time', ['"He looks like a man who hates losing."', '"Vetrov died in April. It\'s his granddaughter."']); m.flags.post = q ? 'told' : 'kept'; await m.scene(q ? `
professor: Yes. I know.
misha: You know?
professor: In April the moves got bad. Then in June they got brave. Vetrov was never brave.
professor: I didn't say anything. I thought she'd stop.
misha: She said the same thing about you.
professor: [chuckle] Did she? What's her name?
misha: Sonya.
professor: Sonya. Well. Don't tell her I know.` : `
professor: You're a terrible liar, but thank you. Vetrov never gave up a single piece in his life. And since June, somebody's been throwing knights at me.
misha: So you know.
professor: I know somebody over there gets up in the morning and wants to beat me. That's enough. You didn't hear that from me.`); for (; ;) { board('6bn/5Prk/6pp/8/8/8/1B6/6K1', 'The Professor\'s next move. White has a pawn on f7'); const c = await m.ask('The pawn has reached the end of the board. What does it become?', ['A queen, of course', 'A knight', 'Take the bishop, and then a queen']); if (c === 1) break; await m.say(`professor: And then the king just walks away. What does he really need?`); } board(null); await m.scene(`
professor: A knight. Everybody always takes the queen. But it's the little knight.
professor: You're good at this. Why are you driving a taxi?
misha: Somebody's got to deliver the postcards.`); m.leave('professor', m.W('books').x, m.W('books').z); } } ] },

{ id: 'wedding', name: 'Both of Them in the Frame', ru: 'Оба в кадре', ch: 'Strangers · The Bride', at: 'cafe', after: 'sixty', who: ['bride', 3, .8], pay: 7000, note: 'A bride is sitting on the kerb with a camera round her neck', stages: [
  { at: 'cafe', hour: 11.5, weather: 'clear', run: async m => { m.cast('bride', ...m.at('cafe', 3, .8)); m.cast('cook', ...m.at('cafe', 3, 2)); await m.scene(`
bride: Excuse me! Can you take a photo of us?
misha: Um, sure. Don't you have a photographer?
bride: He ran off! With my cousin!
cook: And the ring!
bride: We've got the car till one, and three places to get to. My grandma's in Omsk, she won't believe it till she sees it. Please?
misha: Okay. What do I do?
bride: Wait till he looks normal, then press the button. You have to be fast.`); const v = m.taxi(); await m.getIn(v, 'Get in your taxi'); await m.ride('bride', 'Pick up the bride'); await m.ride('cook', 'And the groom'); } },
  ...[['Bolshoi', [-30, -870], 'First picture: the Bolshoi Theatre', `
bride: Left a bit. No, his left!
cook: Can we eat after this?
bride: Don't look over there, look at me!`, `
cook: I love you, and I need a sandwich.
bride: [laugh] That's my husband, everyone.`], ['Old bridge', [-820, 560], 'Second picture: the river, by the cathedral', `
bride: You're supposed to put a lock on the bridge, and throw away the key.
cook: I brought one! It's off the meat freezer at work.
bride: Oh my God. I love you.`, `
misha: Got it. That's a good one.
bride: He's laughing! He never laughs in photos!`]].map(([, p, text, a, b], i) => ({ at: i ? [-30, -870] : 'cafe', car: 1, run: async m => { m.aboard('bride', 'cook'); await m.go(p, text, { car: 1, r: 26 }); const L = m.spots(p[0], p[1], 1, 4, 20)[0], v = m.P.veh; m.ditch('bride'); m.ditch('cook'); await m.out('Get out with the camera'); m.cast('bride', L[0], L[1], 0); m.cast('cook', L[0] + .8, L[1], 0); const face = m.task(() => { for (const n of ['bride', 'cook']) { const q = m.T.cast[n]; if (q && !q.seat && !q.cmd) q.fy = Math.atan2(m.P.x - q.x, m.P.z - q.z); } }); m.bg(a); const bad = await snap(m, [m.T.cast.cook, m.T.cast.bride], text + '. Wait for the right face'); m.T.bad = (m.T.bad || 0) + bad; m.T.tasks = m.T.tasks.filter(f => f !== face); await m.say(b); await m.getIn(v, 'Back to the car'); await m.ride('bride', 'Wait for the bride'); await m.ride('cook', 'Wait for the groom'); } })),
  { at: [-820, 560], car: 1, run: async m => { m.aboard('bride', 'cook'); await m.drive('bar', 'Last place on the list: Ryumochnaya 24', `
misha: Why are we going to a bar?
bride: It's where we met. I came in on my wedding day, in a wedding dress, with a different guy. And I ordered soup.
cook: And she sent it back!
bride: It was cold!
cook: It was gazpacho!
bride: And he came out to yell at me, and he saw the dress, and he said, "Do you want something hot instead?"
misha: What about the other guy?
bride: He liked the gazpacho.`, { r: 14 }); const v = m.P.veh, p = m.at('bar', 3.2, 0); m.ditch('bride'); m.ditch('cook'); await m.out('Get out with the camera'); m.cast('bride', ...p); m.cast('cook', p[0] + .8, p[1], p[2]); await snap(m, [m.T.cast.cook, m.T.cast.bride], 'Last picture. Wait for the right face', { moods: [['He\'s chewing', 1.4], ['He\'s blinking', 1.2], ['Now!', .8, 1], ['He\'s found a cutlet', 2.4], ['Now!', .7, 1]], miss: n => { if (n === 1) m.bg('cook: It was a very small cutlet!'); } }); await m.scene(`
bride: Show me. Oh.
cook: What? Am I chewing?
bride: No. You're looking at me. In every single one, you're looking at me.
misha: I told him to look at the camera.
bride: [sniff] No, it's perfect. What do we owe you?
misha: Nothing. Go eat.
cook: You're eating too! Come on! Hot soup, I promise!`); void v; m.leave('bride', m.W('bar').x, m.W('bar').z); m.leave('cook', m.W('bar').x, m.W('bar').z); } } ] },

{ id: 'buttons', name: 'Buttons', ru: 'Пуговицы', ch: 'Strangers · The Tailor', at: 'tailor', after: 'embers', until: 'onair', who: ['tailor', 3, 1], pay: 3000, note: 'The tailor has something in his hand, and he keeps putting it back in his pocket', stages: [
  { at: 'tailor', hour: 15, run: async m => { m.cast('tailor', ...m.at('tailor', 3, 1)); await m.scene(`
tailor: Misha! Are you going past the flower shop?
misha: It's the other way.
tailor: So you're going past it. Give her this. It's a button. She lost one off her coat, second from the top.
misha: When did you see that?
tailor: During the fire.
misha: You were looking at her buttons during the fire?
tailor: Just give it to her! And tell her I hope she's sleeping. And don't add anything!`); await m.getIn(m.taxi(), 'Get in your taxi'); await m.go('flowers', 'Take the button to the flower shop', { car: 1, r: 14 }); } },
  { at: 'flowers', run: async m => { m.cast('florist', ...m.at('flowers', 3, 1)); await m.go('flowers', 'Give the florist the button', { r: 4.5, foot: 1 }); const q = await m.ask('What do you tell her?', ['Exactly what he said', '"He says that he can\'t stop thinking about your coat."', '"Here\'s a button."']); m.flags.but = [q]; await m.scene([`
misha: It's a button. For your coat. He says he hopes you're sleeping.
florist: He said that?
misha: Yeah. He told me not to add anything.`, `
misha: He says he can't stop thinking about your coat.
florist: About my coat?
misha: And who's in it.
florist: [laugh] He never said that. But thank you.`, `
misha: Here's a button.
florist: From who?
misha: The tailor. He noticed one was missing.
florist: Did he?`][q]); await m.scene(`
florist: Wait, wait. Give him these. And tell him I'm not sleeping. It still smells of smoke in here.
misha: Four carnations.
florist: It's all I've got left.`); const c = await m.ask('Four carnations. You bring an even number to a cemetery', ['Take one out', 'Say nothing, they\'re pretty']); m.flags.but = [q, c]; await m.say(c === 0 ? `
misha: Um. Take one out. Four's for a funeral.
florist: Oh God! [laugh] Thirty years I've been selling flowers! Thank you!` : `misha: They're nice. I'll take them to him.`); await m.getIn(m.taxi(), 'Get in your taxi'); await m.drive('tailor', 'Take the flowers to the tailor', `
misha: I've had a bleeding hitman in this car. I had a bomb under this seat. Why am I nervous about flowers?`, { r: 14 }); } },
  { at: 'tailor', run: async m => { const [q, c] = m.flags.but || [0, 0]; m.cast('tailor', ...m.at('tailor', 3, 1)); await m.go('tailor', 'Give the tailor the flowers', { r: 4.5, foot: 1 }); await m.scene(c === 0 ? `
tailor: Three carnations. She gave me three?
misha: She counted them twice.` : `
tailor: Four? Four carnations? Who died?
misha: Nobody! It's all she had left!
tailor: Okay. Okay. Then I'll put one in a different glass. There. Three.`); await m.scene(`
misha: She says she's not sleeping. The shop still smells of smoke.
tailor: I'm not sleeping either. I lie there, and I think about that coat.`); const a = await m.ask('He\'s taken off his glasses. He\'s put them on again', ['"I think that you should ask her. I\'ve got a car."', '"Shall I take her another button?"']); await m.scene(a === 0 ? `
tailor: Now? Me? I'm in a cardigan!
misha: You've got a whole shop full of suits.
tailor: Yes, but none of them are for this! Okay. Okay! Don't rush me! I'm coming!` : `
tailor: Another button! Yes! She's got five on that coat, that'll take me till March!
misha: How old are you?
tailor: Seventy-one. Oh. Yes, I see. Where's your car?`); await m.getIn(m.taxi(), 'Get in your taxi'); await m.ride('tailor', 'Wait for the tailor'); } },
  { at: 'tailor', car: 1, run: async m => { m.aboard('tailor'); await m.drive('flowers', 'Take the tailor to the flower shop', `
tailor: What do I say to her?
misha: What do you normally say to people?
tailor: "Lift your arms."
misha: Okay. Not that.
tailor: I was married for forty years. I've forgotten how you start.
misha: Just say something you noticed about her.
tailor: Her left shoulder's lower than the right one. It's from carrying the buckets. I'd like to carry the buckets for her.
misha: Say that. That's good.`, { r: 14 }); m.cast('florist', ...m.at('flowers', 3, 1)); m.ditch('tailor'); m.cast('tailor', ...m.at('flowers', 4.4, -.4)); await m.out('Get out and let him do the talking'); await m.scene(`
florist: You came.
tailor: I was just passing.
florist: It's three kilometres.
tailor: Your left shoulder's lower than the right.
florist: What?
tailor: It's the buckets. I thought I could carry them. If you want.
florist: [chuckle] The tap's in the back. Watch the step, it's burned.`); m.leave('florist', m.W('flowers').x, m.W('flowers').z); m.leave('tailor', m.W('flowers').x, m.W('flowers').z); await m.wait(1.5); await m.say(`misha: And that's my job. I drive people.`); m.flags.pair = 1; } } ] },

{ id: 'exact', name: 'The Exact Time', ru: 'Точное время', ch: 'Strangers · Nonna', at: 'exact', after: 'interview', who: ['nonna', 3, .8], pay: 5000, note: 'A woman with a very familiar voice is looking at three watches', stages: [
  { at: 'exact', hour: 23.75, run: async m => { m.cast('nonna', ...m.at('exact', 3, .8)); await m.scene(`
nonna: Good evening. The exact time is twenty-three hours, forty-five minutes.
misha: Wait. I know your voice.
nonna: Everybody does. I'm the lady on the phone. Dial one hundred for the time. I recorded it in nineteen eighty-seven.
misha: My brother used to call you when he couldn't sleep!
nonna: [laugh] So did half the country! I've said "midnight" to millions of people, and I've never been on Red Square to hear it. Can you get me there?
misha: We've got fifteen minutes.
nonna: Fourteen minutes, eight seconds.`); await m.getIn(m.taxi(), 'Get in your taxi'); await m.ride('nonna', 'Pick Nonna up at her door'); } },
  { at: 'exact', car: 1, run: async m => { m.aboard('nonna'); m.hour(23.8); const T0 = 235, stop = m.countdown(T0, 'Midnight came without her'); m.task(() => { m.g.r.hour = 24 - Math.max(0, .2 * (1 - (m.T.t - t0) / T0)); if (m.T.t - t0 > T0) return false; }); const t0 = m.T.t; const talk = m.bg(`
nonna: Eleven minutes. You're doing fine.
misha: Can you always tell?
nonna: Always. My husband used to wake me up and say, "What time is it, Nonna?" Just to show people.
nonna: It's a computer now. They took my voice, and they cut out all the breaths.
misha: Lyosha said that once. He said the time lady sounds sad today.
nonna: When was that?
misha: I don't know. Two thousand and five?
nonna: It was a recording, dear. But he's right, I had a cold, and my mother was sick. You're the first person who's ever told me that somebody heard it.`); await m.go([150, -640], 'Get her to Red Square before midnight', { car: 1, r: 26, fast: 0 }); m.ditch('nonna'); const a = m.T.cast.nonna; m.A.follow(a); await m.out('Get out and walk with her'); await m.go([96, -330], 'Walk onto the square, and be there when the clock strikes', { r: 13, foot: 1 }); await talk; m.T.objective('Wait for it'); stop(); const left = Math.max(3, Math.min(9, T0 - (m.T.t - t0))); await m.say(`nonna: Shh. Don't say anything. Five. Four. Three...`); m.hour(0.001); void left; chimes(m.g); m.T.town?.salute(96, -360, 26); await m.view([m.P.x - 6, m.P.y + 1.7, m.P.z + 9], [m.P.x, m.P.y + 14, m.P.z - 40], 6.5, .95, { at: [m.P.x, m.P.y + 34, m.P.z - 60] }); m.T.objective(null); await m.wait(5); await m.scene(`
nonna: The exact time is midnight.
misha: [chuckle] You took a breath first.
nonna: Of course I did. It's midnight.
nonna: And that clock's late, you know. A second and a half.
misha: Are you going to tell them?
nonna: No. I'm going to walk home, and I'm not going to look at the time once.`); m.S_ = 1; (m.T.S.codes ??= {})[100] = 1; m.leave('nonna'); } } ] },

{ id: 'consult', name: 'Never Talk to Strangers', ru: 'Никогда не разговаривайте с неизвестными', ch: 'Strangers · The Consultant', at: 'pond', after: 'stars', who: ['consult', 2, 0], evening: 1, pay: 0, note: 'It\'s an unusually warm evening at Patriarch\'s Ponds, and there\'s nobody about', stages: [
  { at: 'pond', hour: 19.6, weather: 'clear', run: async m => { m.cast('consult', ...m.at('pond', 2, 0)); const c = m.T.cast.consult, e = m.T.behemoth = thing(m.g, 'cat', c.x + 1.3, c.z + .2, { s: 1.75, t: .09, a: c.yaw, r: 1.6, far: 160 }); await m.scene(`
consult: Good evening. Is this your car? What a cheerful colour.
misha: Do you need a taxi?
consult: We do. The cat's with me. He'll behave.
misha: That's a really big cat.
consult: He's sensitive about it. Tell me, do you believe in anything?
misha: Seat belts.
consult: [laugh] Oh, I like you.`); lose(m.g, e); await m.getIn(m.taxi(), 'Get in your taxi'); await m.ride('consult', 'Pick him up by the pond'); } },
  { at: 'pond', car: 1, run: async m => { m.aboard('consult'); await m.drive([-1500, -197], 'He says straight on. He says you\'ll know when', `
consult: I haven't been here in about ninety years. The lamps are new.
misha: You look good for it.
consult: Thank you. Tell me, have the people changed?
misha: Not really. They're all broke, and nobody's got anywhere to live.
consult: [chuckle] That's exactly what I said the last time.
misha: Where's the cat?
consult: On the roof. He gets car sick. Mikhail, would you mind taking your hands off the wheel?
misha: How do you know my name?`, { r: 40, fast: 1 }); const v = m.P.veh; v.k = 'heli'; v.rot = 1; v.vy = 7; v.pitch = v.roll = 0; m.g.audio.engineOff(); m.audio.whoosh?.(); m.T.big('', 'Space goes up. C goes down. Don\'t think about it'); m.task(() => { if (m.P.veh === v && v.k === 'heli') { v.rot = 1; if (m.R() < m.T.dt * 30) m.g.sprites.emit({ kind: 0, x: v.x + (m.R() - .5) * 3, y: v.y + .1, z: v.z + (m.R() - .5) * 2, vx: 0, vy: -1.4, vz: 0, life: 1.4, s0: .06, s1: .02, r: 9, gg: 7, b: 2.4, drag: .5 }); } }); const fly = m.fly([[-1300, -60, 110], [-820, 640, 150], [96, -120, 120], [-30, -900, 120], [-1500, -1250, 90]], 'Fly along the lights', 60); m.bg(`
misha: We're flying. We're flying! What did you do to my car?
consult: Look down. It's prettier from up here. You can't hear them, you just see that somebody's left a light on.
misha: That's my mother's window!
consult: Your brother's all right, Mikhail. He's got a road, and a car, and nobody's calling him. He's whistling.
misha: Who are you?
consult: I'm only visiting. You can land now.`); await fly; await m.fly([[-1560, -1300, 3]], 'Land by the pond. Gently', 60); m.g.canvas.style.opacity = 0; await m.wait(.5); v.k = 'sedan'; v.vx = v.vy = v.vz = 0; v.pitch = v.roll = 0; const s = m.A.road(m.W('pond').x, m.W('pond').z, { r: 200, kerb: 1 }); if (s) { v.x = s.x; v.z = s.z; v.y = s.y ?? m.g.world.ground(s.x, s.z, 1e9); v.yaw = s.yaw; v.axes?.(); } m.drop('consult'); m.g.audio.engineOn(v); m.hour(19.6); await m.T.loaded(m.T.run); m.g.canvas.style.opacity = 1; } },
  { at: 'pond', car: 1, run: async m => { await m.wait(2); await m.say(`
misha: He's gone. It's twenty to eight. It was twenty to eight when he got in.
misha: There's a pile of money on the seat.`); m.money(33333); await m.wait(5); m.P.money = Math.max(0, m.P.money - 33333); m.toast('−33 333 ₽', 'The banknotes have turned into bottle labels'); await m.say(`
misha: Oh, come on. They're bottle labels. It's all bottle labels!
misha: There's a note. "The cat says sorry about the roof."`); m.flags.consult = 1; m.T.S.cats = [...new Set([...m.T.S.cats || [], 'hippo'])]; } } ] },

{ id: 'third', name: 'The Second Appointment', ru: 'Вторая встреча', ch: 'Strangers · Pavel', at: 'garage', after: 'onair', who: ['seven', 4, -1.6], pay: 0, note: 'Pavel is standing by your car in a clean shirt', stages: [
  { at: 'garage', hour: 18.2, weather: 'overcast', run: async m => { m.cast('seven', ...m.at('garage', 4, -1.6)); await m.scene(`
seven: Are you busy?
misha: No. What's up?
seven: I need you to drive me somewhere. Flat forty.
misha: Pavel. Why?
seven: You know why. You were in the car that night.
misha: Does she know you're coming?
seven: No. If I call first, she'll say no. And I'd be relieved.`); await m.getIn(m.taxi(), 'Get in your taxi'); await m.ride('seven', 'Pick Pavel up'); } },
  { at: 'garage', car: 1, run: async m => { m.aboard('seven'); await m.drive('widow', 'Drive Pavel to flat forty', `
seven: You had the radio on that night. There was fog.
misha: You remember that?
seven: I remember everything. The wallpaper. Two cups on the table. I just can't remember his face. I've tried, and I can't.
misha: He thought you were the doctor.
seven: He said, "Come in, she's in the kitchen. It's just a cough." He had slippers on.
misha: What are you going to say to her?
seven: I don't know. That. I guess I'll tell her that.`, { r: 14 }); const q = await m.ask('Pavel has got his hand on the door handle, and he isn\'t opening it', ['"I\'ll come up with you."', '"I\'ll wait. With the engine off."']); m.flags.third = q ? 'waited' : 'up'; m.ditch('seven'); const w = m.W('widow'); m.A.go(m.T.cast.seven, w.x, w.z, { r: 1 }); if (q) { await m.say(`
seven: You'll wait?
misha: I'll wait. With the engine off this time.
seven: Yeah. Good.`); m.drop('seven'); await m.view([w.x + w.nx * 14, m.P.y + 1.6, w.z + w.nz * 14], [w.x, m.P.y + 9, w.z], 7, .7, { at: [w.x, m.P.y + 10.5, w.z] }); await m.say(`
misha: Third floor. The light's on. Last time, it went off.
misha: It's still on.`); await m.wait(2); m.cast('seven', ...m.at('widow', 2, 0)); await m.scene(`
seven: She let me say it. All of it. She didn't say a word.
misha: And then?
seven: And then she said the bathroom tap's been dripping since the funeral. She said, come on Saturday, and bring a wrench.
misha: Did she forgive you?
seven: No. I didn't ask her to. I'm just going to fix the tap.`); } else { await m.enter('widow', 'Go up to flat forty with Pavel', Q => { m.into(Q, 'widow', .4, 3.6, 0); }); const Q = m.g.rooms.cur; m.into(Q, 'seven', -.7, 1.7, 2); await m.scene(`
widow: You. You're the driver. And who's... oh.
seven: Good evening. I'm the one who came up.
widow: I know who you are. I know your shoes. I've heard those shoes every night for a year.
seven: I'm not going to say sorry. It's not enough. I just wanted you to know he wasn't scared. He thought I was the doctor. He said, "She's in the kitchen, it's just a cough."
widow: He called the doctor? For me?
seven: Yes.
widow: He never told me that. I was so angry with him. I thought he'd opened the door to someone he owed money to. [sniff] It was for my cough.
misha: We should go.
widow: No. Sit down. Not there, that's his chair. No. Sit there. Somebody should.
widow: The bathroom tap's been dripping since the funeral. Can you fix a tap?
seven: I can learn.
widow: Saturday, then. I'm not going to talk to you. Just fix the tap.`); m.free(); } await m.wait(1); m.leave('seven'); await m.wait(1.5); await m.say(`
misha: A year ago I sat right here, and I told myself I was only the driver.`); } } ] },

{ id: 'league', name: 'The Night League', ru: 'Ночная лига', ch: 'Strangers · The Racer', at: 'kostya', after: 'race', who: ['racer', 5, -1], pay: 9000, repeat: 1, note: 'The Racer is sitting on the bonnet of the blue coupe, throwing the keys up and catching them', stages: [
  { at: 'kostya', hour: 2.2, run: async m => { const S = m.T.S, k = (S.league || 0) % 3; m.cast('racer', ...m.at('kostya', 5, -1)); await m.scene([`
racer: Hey, granddad! I told everyone a taxi beat me. They don't believe me.
misha: What do you want?
racer: A rematch! Three races. First one's the east side.
misha: What for?
racer: Because you brake in all the right places, and it's driving me crazy!`, `
racer: Race two. Out to the towers, round, and back. There's a nasty turn at the end. Everybody messes it up.
misha: My brother used to crash on that turn.
racer: Was he fast?
misha: He was late.`, `
racer: The big one. All of the east side, then the middle, down to the river. Nobody finishes this one in one piece.
misha: And if I win?
racer: I'll paint it on my car. "Beaten by a taxi." In gold. My dad's going to love that. He drives a taxi.
misha: Your dad's a taxi driver?
racer: Yeah. Don't tell him I race.`][k]); } },
  { at: 'kostya', run: async m => { const S = m.T.S, k = (S.league || 0) % 3, w = m.W('kostya'), s = m.A.road(w.x + 60, w.z - 200, { r: 400 }), v = m.car('coupe', s.x, s.z, { kerb: 1, paint: [.02, .12, .5] }); await m.getIn(v, 'Get in the blue coupe'); v.hp = 1; m.failIf(() => v.hp < .12 && 'The car is finished'); const R = [['super', [.75, .02, .02], 26 + k], ['mazda', [.8, .5, .05], 25 + k], ['coupe', [.6, .6, .65], 25 + k]].map(([c, p, lim], i) => { const q = m.A.road(s.x + (i - 1) * 9, s.z + 14 + i * 8) || s, o = m.car(c, q.x, q.z, { paint: p }); o.lim = lim; const d = i ? m.A.add(['', 'male-adult-20', 'male-adult-16'][i], o.x, o.z, 0, { near: 1 }) : m.cast('racer'); m.A.seat(d, o, 0); m.blip(o, '#9fc3ff'); return o; }); for (const n of ['3', '2', '1']) { m.T.big(n); m.audio.ui(1); await m.wait(1); } m.T.big('GO'); m.audio.ui(2); const p = await m.race([[[1500, -1700], [2350, -900], [2400, 300]], [[1500, -1700], [2350, -900], [1240, -700], [410, -960], [-700, -1330]], [[1500, -1700], [2350, -900], [2400, 300], [2050, 1100], [1540, 640], [640, -190]]][k], R, 'Race. Everybody drives for himself', {}); m.T.big(p === 1 ? 'First' : 'Place ' + p); if (p !== 1) { m.money(500); await m.say(`racer: You lost! [laugh] You braked in all the right places, and you still lost!\nmisha: Good race.\nracer: Same time tomorrow? I\'m here every night.`, { phone: 1 }); return; } S.league = (S.league || 0) + 1; m.money(3000 + k * 3000); await m.say([`
racer: How did you do that? There was a van in the way!
misha: He's there every night. He always goes left.`, `
racer: You slowed down! Before the turn! I saw your brake lights!
misha: Yep.
racer: And then you just disappeared!
misha: That's how you take a turn, kid.`, `
racer: Okay. Okay! In gold. On both doors.
racer: My dad's going to ask who beat me. What do I tell him?
misha: Tell him Misha.`][k], { phone: 1 }); } } ] },
];
Object.assign(CAST, FOLK); void hyp;

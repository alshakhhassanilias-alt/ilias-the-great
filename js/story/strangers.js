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
mama: Don't hug me, I'm listening. He's gone.
misha: Who's gone?
mama: Tram. The cat. He went out on Tuesday, and he hasn't come back to complain.
misha: Mama, why's a trolleybus driver's cat called Tram?
mama: Because he goes where he goes, and you can't steer him. Here, take the box. Shake it, and then shut up. He doesn't come to the box, but he answers it. He's got manners.
misha: And if he doesn't answer?
mama: Then shake it again. You were just as slow, and I found you every time.`); } },
  { at: 'mama', run: async m => { const p = m.T.yard1 ??= m.yard('mama', 46), q = m.T.yard2 ??= m.yard('mama', 84); let c = await listen(m, p, 'Find Tram: shake the box and listen'); await m.say(`
misha: There you are. Come here, you striped idiot. Mama's standing in the street in her slippers.`); await m.black(async () => { lose(m.g, c); }); await m.say(`
misha: He was here. He was right here. I've been robbed by a cat.`); c = await listen(m, q, 'He\'s moved. Listen again'); await m.say(`
misha: All right. You win. You're not lost, are you? You're going somewhere.`); await m.black(async () => { lose(m.g, c); }); m.T.big('', 'He wants you to follow'); } },
  { at: 'mama', run: async m => { const s = m.A.road(m.W('mama').x + m.W('mama').nx * 120, m.W('mama').z + m.W('mama').nz * 120, { r: 300 }) || { x: m.W('mama').x, z: m.W('mama').z, yaw: 0 }, n = [-Math.sin(s.yaw), Math.cos(s.yaw)]; let b = null; for (const e of [5, 6.5, 8, -5, -6.5, -8]) { const x = s.x + n[0] * e, z = s.z + n[1] * e; if (m.g.world.surf(x, z) !== 1) { b = [x, z]; break; } } b ??= [s.x + n[0] * 5, s.z + n[1] * 5]; const c = await listen(m, b, 'Follow the voice to the road', { hint: 'Sit down next to him' }); await m.say(`
misha: A bus stop. You ran away to a bus stop.
misha: Hold on. This is the old stop of line B. It's where she used to finish. Twenty to one, every night. Lyosha and I sat here with the blanket.
misha: You've come to meet her. She's been retired for eight years, and they've taken the wires down, and you still come to meet her.
misha: ...Come on. She's already home. I'll show you.`); lose(m.g, c); m.T.S.cats = [...new Set([...m.T.S.cats || [], 'tram'])]; await m.go('mama', 'Take Tram home', { r: 4 }); const [x, z, y] = m.at('mama', 3, 1); m.cast('mama', x, z, y); const e = thing(m.g, 'cat', x + .9, z + .3, { a: y }); m.audio.purr?.(e); await m.scene(`
mama: Look at him. As if he'd paid for the ticket.
misha: He was at the stop, Mama. The old one. Line B.
mama: ...At what time?
misha: Twenty to one.
mama: He used to sit on the bench. I'd open the front door, he'd look in, and see that it was me, and go home by himself. I thought that he did it for the heater.
mama: Somebody should tell him that the line's closed.
misha: I told him. He didn't believe me.
mama: Good. Don't you believe it either. I've put half a cake in your car, and don't ask how I got into your car.`); m.P.kits = (m.P.kits || 0) + 1; m.toast('Honey cake', 'It works like a first aid kit'); m.leave('mama', m.W('mama').x, m.W('mama').z); } } ] },

{ id: 'sober', name: 'The Sober Driver', ru: 'Трезвый водитель', ch: 'Strangers · Valera', at: 'bar', after: 'lost', who: ['valera', 4, 1.4], pay: 4000, note: 'A man in a very good coat is explaining something to a lamp post', stages: [
  { at: 'bar', run: async m => { m.cast('valera', ...m.at('bar', 4, 1.4)); await m.scene(`
valera: Are you a driver? You look like a driver. You've got sad hands.
misha: Where do you want to go?
valera: Home! In my own car! She doesn't like taxis. The car, I mean. My wife doesn't like anything.
misha: You want me to drive you home in your own car.
valera: Here are the keys. Those are the keys to the dacha. These are the keys. That's a corkscrew. Those!
misha: What's the address?
valera: I'll show you! I know this city like my own pocket! ...Whose coat is this?`); const w = m.W('bar'), s = m.A.road(w.x + w.nx * 14, w.z + w.nz * 14, { kerb: 1 }), v = m.car('gwagon', s.x, s.z, { kerb: 1, paint: [.5, .42, .1] }); m.T.val = v; await m.getIn(v, 'Get into Valera\'s car'); await m.ride('valera', 'Stop beside him and let him find the door handle'); } },
  { at: 'bar', car: 'gwagon', run: async m => { m.aboard('valera'); const v = m.P.veh, hp = v.hp; let t = 9, pull = 0, dir = 1, n = 0; const G = ['valera: Left! Left! No, that was last year!', 'valera: Look, a duck!', 'valera: Mind the hedgehog!', 'valera: I\'ll help you. I\'ve got a licence. It\'s for a crane.'], sg = ['Left! Left!', 'A duck!', 'A hedgehog!', 'He\'s helping']; const wheel = dt => { if (m.P.veh !== v) return; if (pull > 0) { pull -= dt; v.w += dir * dt * (Math.abs(v.u) > 4 ? 2.1 : 0); m.T.meter('He\'s got the wheel! Steer against him', pull / .9, 1); if (pull <= 0) m.T.meter(null); return; } if (Math.abs(v.u) > 7 && (t -= dt) < 0) { t = 11 + m.R() * 7; pull = .9; dir = m.R() < .5 ? 1 : -1; m.T.big('', sg[n % 4]); if (n < 4) m.bg(G[n]); n++; } }; m.task(wheel); m.failIf(() => v.hp < .15 && 'There\'s not much left of Valera\'s car'); await m.drive('zina', 'Drive Valera home. He\'s sure of the address', `
valera: Do you know what the trouble is with this city? All the houses are the same. And all the doors. And all the wallpaper!
misha: That was fifty years ago.
valera: Tell that to my neighbour! He went to a bathhouse on New Year's Eve, and in the morning he woke up in Petersburg, with a birch twig and somebody else's fiancee!
misha: That's a film.
valera: It's a film NOW. Then, it was Gennady.`, { r: 14 }); await m.say(`
valera: Stop! Here it is. My home. I'd know it anywhere.
misha: It says "Billiards".
valera: ...She's redecorated.
misha: Valera. Think. What can you see from your window?
valera: A chimney! No. A tower! A big one, with a star on it, like a cake that's going to war. And in the morning the sun comes up on the wrong side.
misha: Which side's the wrong side?
valera: Mine.`); await m.drive('sober', 'Take him to the flats near the tower at Kotelniki', `
valera: You're a good man. You listen. Nobody listens to me when I'm sober. I run a bank.
misha: Which bank?
valera: A small one. It fits into one room. I lend people money, and then I can't sleep. Do you know what I do then?
misha: You drink.
valera: I forgive them! At night. In my head. And in the morning there's a meeting.
misha: You could forgive them at the meeting.
valera: ...You're a dangerous driver.`, { r: 14 }); m.T.tasks = m.T.tasks.filter(f => f !== wheel); m.T.meter(null); const k = v.hp / hp, p = m.at('sober', 3, .8); m.cast('wife', ...p); m.ditch('valera'); await m.scene(`
wife: Where did you find him?
misha: He found me. I'm the sober driver.
wife: In eleven years nobody has ever brought back the car as well. Usually it's one or the other.
valera: Lena! This man says that I should forgive everybody!
wife: Start with the plumber. Come here, you treasure. Lift your foot. The other one. There are only two, Valera, you can do it.`); if (k > .8) { m.money(5000); await m.say(`
wife: There isn't a scratch on it. Here. And take the corkscrew, it's the third time that he's lost it at home.`); } else await m.say(`
wife: What's happened to the wing? No, don't tell me. He helped you.
misha: He's got a licence for a crane.
wife: It isn't even his.`); m.leave('valera', m.W('sober').x, m.W('sober').z); m.leave('wife', m.W('sober').x, m.W('sober').z); } } ] },

{ id: 'thursday', name: 'Thursday', ru: 'Четверг', ch: 'Strangers · The Doctor', at: 'clinic', after: 'doctor', who: ['doctor', 3, 1], pay: 8000, note: 'The doctor from the night clinic is looking at an empty driver\'s seat', stages: [
  { at: 'clinic', hour: 22.6, run: async m => { m.cast('doctor', ...m.at('clinic', 3, 1)); await m.scene(`
doctor: You. The one whose friends fall on knives. Can you drive something heavy?
misha: What's happened to your driver?
doctor: He's having a baby. That is, his wife is, but he's the one lying down. I need somebody for one shift. The siren's on F. Don't use it for coffee.
misha: I'm not a medic.
doctor: Neither was he. Lift where I say, don't faint, and if a grandmother offers you jam, take the jam. That's the whole course.`); const w = m.W('clinic'), s = m.A.road(w.x + w.nx * 14, w.z + w.nz * 14, { kerb: 1 }), v = m.car('gazel', s.x, s.z, { kerb: 1, role: 'ambulance', paint: [1, 1, 1] }); m.aboardIn(v, 'doctor'); await m.getIn(v, 'Get into the ambulance'); m.T.amb = v; } },
  { at: 'clinic', car: 'gazel', run: async m => { m.aboard('doctor'); m.P.veh.role = 'ambulance'; m.P.veh.siren = 1; m.bg(`
doctor: Male, thirty-four. The wife says that he can't speak and he's got a light bulb in his mouth.
misha: Why has he got a light bulb in his mouth?
doctor: Because somebody told him that you can put it in, but you can't take it out. Every week, Misha. Every single week. It's the only experiment that this nation repeats.`); await m.go('hostel', 'First call: Hostel Dvor', { car: 1, r: 15, time: 260, late: 'Another crew took the call' }); m.P.veh.siren = 0; m.cast('bulb', ...m.at('hostel', 3, 0)); m.cast('wife', ...m.at('hostel', 3, 1.3)); m.ditch('doctor'); await m.out('Get out and help the doctor'); await m.scene(`
wife: I turned my back for one minute!
bulb: Mmmf.
doctor: Good evening. Does it hurt?
bulb: Mm-mm.
doctor: Is it on?
wife: It's a forty-watt. We need it for the bathroom.
doctor: He'll get a small injection, and the jaw lets go. It'll take twenty minutes. Misha, don't look at him like that. You're going to ask whether it's true, aren't you?
misha: Ask what?
doctor: Whether you really can't get it out. Every driver asks. The last one went and tried it. That's why I had two patients that night.`); m.drop('bulb'); m.drop('wife'); m.leave('doctor', m.P.veh?.x ?? m.P.x + 3, m.P.z); } },
  { at: 'hostel', car: 'gazel', run: async m => { m.aboard('doctor'); m.P.veh.role = 'ambulance'; m.P.veh.siren = 0; await m.drive('thu', 'Second call. No siren', `
doctor: No siren for this one.
misha: Isn't it urgent?
doctor: It's Thursday.
misha: What does that mean?
doctor: Female, seventy-nine, pressure. Every Thursday, at a quarter past eleven. There's never anything wrong with it. The dispatcher sends whoever's nearest, and nobody writes it down.
misha: She's lonely.
doctor: No. Don't be sorry for her at the door, she can smell it. You'll see. Wipe your feet.`, { r: 14 }); m.ditch('doctor'); await m.enter('thu', 'Go in and wipe your feet', Q => { m.into(Q, 'rimma', .8, 3.4, 0); }); const Q = m.g.rooms.cur; m.into(Q, 'doctor', -1, 2.4, 2); await m.scene(`
rimma: You're four minutes late. I'd almost got better.
doctor: Good evening, Rimma Karlovna. Give me your arm.
rimma: This one's new. Is he the driver? He's got a driver's back. Sit down, driver, there's tea. It's the second cup from the left, the first one's taken.
misha: Who's it taken by?
doctor: A hundred and thirty over eighty. You'll bury us all.
rimma: I'd rather not. It's a lot of paperwork.`); const c = await m.ask('The radio in the ambulance is calling. There are four cups on the table', ['Sit down and drink the tea', 'Go back to the car']); await m.scene(c === 0 ? `
misha: It's good tea.
rimma: It's ordinary tea. It's the Thursday that makes it good.
rimma: My husband worked on the ambulance. Thirty-one years, nights. On Thursdays they'd drive past, and they'd stop for ten minutes, the whole crew. I had to have four cups ready, and I never knew whose shift it was. I never knew who'd be sitting here.
misha: And when he died?
rimma: The next Thursday I'd put out four cups. By habit. So I rang, and said that it was my pressure.
doctor: It was my second week. I came in, and the tea was poured.
rimma: You were so thin.
doctor: I've been coming for nine years. I've never once written "false call". I write "treated on the spot".
misha: Who's the first cup for?
rimma: He's late. He was always late. It's no reason to be rude to him.` : `
rimma: He's in a hurry. They're all in a hurry when they're new. Take some jam, driver. It's blackcurrant. It's for the road, not for you.
misha: Thank you. Whose are the four cups?
rimma: The crew's. My husband was on the ambulance. They used to stop here on Thursdays.
rimma: Go, go. Somebody really is ill. Only shut the door gently, he's a light sleeper.
misha: Who is?
doctor: Come on, Misha.`); m.free(); m.flags.tea = c === 0 ? 1 : 0; m.leave('doctor', m.W('thu').x + m.W('thu').nx * 6, m.W('thu').z + m.W('thu').nz * 6); } },
  { at: 'thu', car: 'gazel', run: async m => { m.aboard('doctor'); m.P.veh.role = 'ambulance'; await m.drive('clinic', 'Take the ambulance back to the clinic', `
misha: He's been dead for nine years.
doctor: Yes.
misha: And you've all just been going there.
doctor: Forty of us, perhaps. People leave, and they tell the next ones. "Thursday, a quarter past eleven, second cup from the left." It isn't in any manual.
misha: What will you do when she really is ill?
doctor: She'll be the only person in Moscow who's got a crew in her kitchen already.
doctor: You drive well. If the taxi doesn't work out, we've always got a vacancy. The money's terrible, and you get jam.`, { r: 14 }); m.leave('doctor', m.W('clinic').x, m.W('clinic').z); await m.wait(1); await m.say(`misha: Treated on the spot.`); } } ] },

{ id: 'gravity', name: 'Gravity', ru: 'Притяжение', ch: 'Strangers · Borya', at: 'club', after: 'orbita', who: ['borya', 3, 1.2], pay: 6000, note: 'Borya is walking up and down in front of Orbita in one shoe', stages: [
  { at: 'club', hour: 23.2, run: async m => { m.cast('borya', ...m.at('club', 3, 1.2)); await m.scene(`
borya: You! The man from the hearts! You've got legs! Show me your legs!
misha: Boris, are you all right?
borya: I've got a dance contest in ten minutes, a full hall, a journalist, and no contestant! The champion of Khimki has twisted his ankle! On my stairs! He says that he'll sue the stairs!
misha: I drive a taxi.
borya: So you've got rhythm in the right foot, and that's half of a person already! Listen. If nobody dances, I give the money back. I've never given money back. I don't know how it's done. Physically.
misha: And whom do I dance against?
borya: The jury. That is, me. I'm very strict, and I cry easily.`); } },
  { at: 'club', run: async m => { await m.enter('club', 'Go down to the dance floor', Q => { m.into(Q, 'borya', 2, 3, 0); m.crowd(Q, 8); }); const Q = m.g.rooms.cur; Q.dim = .8; const [x, z] = m.inR(Q, 0, Math.min(3.4, Q.dp - 1.5)); m.P.place(x, z, m.P.yaw); m.P.y = Q.y; await m.say(`
borya: Ladies and gentlemen! All the way from the driver's seat! Without preparation, without training, and without a choice! Misha!`); m.T.big('A S W D', 'Or the arrow keys: press as each arrow reaches the line'); await m.wait(1.8); let r; for (let i = 0; ; i++) { r = await dance(m, { n: 30 + i * 0, bpm: 108, name: 'The floor' }); if (r.k > .5 || i > 1) break; await m.say(`
borya: Stop! That wasn't a dance, that was an insurance claim! Once more! With the knees!`); } m.T.dk = r.k; await m.say(r.k > .85 ? `
borya: ...
borya: Eleven million I owed, and I didn't cry. Look at me now.` : r.k > .5 ? `
borya: That was dancing! It was a man having an argument with a lamp, but it was dancing!` : `
borya: I've seen many people fall over. I've never seen one do it on the beat.`); const k = await m.ask('The second round. Borya kicks his other shoe under the bar', ['Dance against Borya', 'Leave while you\'re a legend']); if (k === 0) { await m.say(`
borya: Faster, maestro! He thinks that he's finished! Nobody's finished! There's gravity here, and it's on my side!`); const a = m.cast('borya'); a.st = 'act'; m.A.play(a, 'm_dancing_silly'); const q = await dance(m, { n: 44, bpm: 128, half: .3, name: 'You against Borya' }); m.A.play(a, null); m.T.dk = Math.max(m.T.dk, q.k); if (q.k > .8) { m.flags.dance = 1; await m.say(`
borya: Enough! Enough! I surrender! My knee has gone to another club!
misha: Is that a yes?
borya: Your name goes on the wall! In lights! We've only got the letters from the old sign, so you'll be "Mishka Hall"!`); } else await m.say(`
borya: Ha! Forty-six years old, and in socks! Remember this, driver! Remember it on the stairs!`); } await m.scene(`
borya: Do you know why I opened this place? My father was an engineer. He built the centrifuge for the cosmonauts. He'd come home and say, Boryenka, they can take away anything except gravity. So I thought, all right. I'll charge for that.
misha: Did he ever see it?
borya: He came once. He stood by the wall in his raincoat for an hour. Then he tapped his foot. Once. I've been in business for nineteen years on that one tap.`); m.free(); Q.dim = 1; if (m.T.dk > .85) m.money(5000); } } ] },

{ id: 'post', name: 'Chess by Post', ru: 'Шахматы по переписке', ch: 'Strangers · The Professor', at: 'books', after: 'books', who: ['professor', 3, 1.2], pay: 5000, note: 'The Professor has a postcard and no stamp', stages: [
  { at: 'books', run: async m => { m.cast('professor', ...m.at('books', 3, 1.2)); await m.scene(`
professor: You know the way to Zamoskvorechye. And you've got a face that doesn't read other people's postcards.
misha: What's on the postcard?
professor: One move. I've been playing against a man called Vetrov for twenty-two years. We send each other one move a week. I've never met him. I don't even like him.
misha: And the post?
professor: The post has lost my rook twice. I've got a mate in one, Misha. I've waited for it since March. Look. White to move.`); for (; ;) { board('6k1/5ppp/8/8/8/8/1r3PPP/4R1K1', 'White to move. Mate in one'); const q = await m.ask('What does the Professor write on the postcard?', ['Rook takes the second rank: Re2', 'Rook to the end: Re8', 'Pawn out of the way: h3']); if (q === 1) break; await m.say(q === 0 ? `professor: A polite move. In twenty-two years I haven't been polite once.` : `professor: You're giving the king some air. The wrong king.`); } board(null); await m.scene(`
professor: Rook to e eight. The king's got three pawns in front of him, his own, and he suffocates behind them. It's not chess, it's a biography.
professor: Give it to him in person. And look at his face for me. I'd like to know what he looks like when he loses.`); await m.getIn(m.taxi(), 'Get in your taxi'); await m.drive('post', 'Take the postcard to Zamoskvorechye', `
misha: Twenty-two years, one move a week. That's a thousand postcards, and he doesn't know what the man looks like.
misha: Lyosha and I once didn't talk for a month, and we lived in the same room. We used the fridge. Magnets.`, { r: 14 }); } },
  { at: 'post', run: async m => { await m.enter('post', 'Give Vetrov the postcard', Q => { m.into(Q, 'sonya', .6, 3.3, 0); }); await m.scene(`
sonya: Yes?
misha: A postcard for Vetrov. From the Arbat.
sonya: ...He sent you by car? He never sends anybody.
misha: He says it's mate, and he'd like to know what Vetrov's face looks like.
sonya: Give it here. Oh. Oh, no. The rook. I saw the rook on Monday! I thought that he'd forgotten it!
misha: You're not Vetrov.
sonya: I'm his granddaughter. Sonya. Grandad died in April.
misha: It's the end of the year.
sonya: I know what month it is. The postcard came, and I was going to write back and say. And then I looked at the board. It was his move, and there was an awfully good one. So I just... sent it.`); for (; ;) { board('6rk/6pp/8/6N1/8/8/6PP/3Q2K1', 'The new game. It\'s Sonya\'s move, she\'s white'); const q = await m.ask('Sonya has already set up the next game. She\'s biting her nails', ['Take the pawn: Nxh7', 'The queen goes hunting: Qh5', 'The knight jumps in: Nf7']); if (q === 2) break; await m.say(q === 0 ? `sonya: That's what I thought too. He takes back with the king, and then Grandad turns in his grave.` : `sonya: It's pretty. Grandad used to say that a pretty move is one you'll be sorry for on Thursday.`); } board(null); await m.scene(`
sonya: Knight to f seven. And the king can't move, because his own people are standing round him. Wait, that's mate as well!
misha: It seems to be going round.
sonya: He'll be furious. He'll be so happy.
sonya: Please don't tell him. If he finds out, he'll be polite. He'll send me a book about grief. I don't want a book. I want him to be horrible to me on a postcard, once a week.`); m.free(); await m.getIn(m.taxi(), 'Get in your taxi'); await m.go('books', 'Take the answer back to the Arbat', { car: 1, r: 14 }); } },
  { at: 'books', run: async m => { m.cast('professor', ...m.at('books', 3, 1.2)); await m.go('books', 'Give the Professor his answer', { r: 4.5, foot: 1 }); await m.say(`
professor: Well? What does he look like?`); const q = await m.ask('The Professor looks at the postcard for a long time', ['"He looks like a man who hates losing."', '"Vetrov died in April. It\'s his granddaughter."']); m.flags.post = q ? 'told' : 'kept'; await m.scene(q ? `
professor: Yes. I know.
misha: You know?
professor: In April the moves got bad. They were his openings, but the hands were cold. And in June they got young. Vetrov never sacrificed anything in his life. He was an accountant. And suddenly there's a knight, flying about like a boy who's skipped school.
professor: I thought, if I write that I know, she'll be polite to me. I don't want anybody to be polite. I've got the whole of the Arbat for that.
misha: She said the same thing. Word for word.
professor: Did she? ...What's her name?
misha: Sonya.
professor: Then this one's for Sonya. No. No, write "Vetrov". She started it, let her finish.` : `
professor: You lie badly, and you do it kindly. Vetrov was an accountant. He never sacrificed so much as a pawn. And since June there's been a knight in this game that flies about like a boy who's skipped school.
misha: So you know.
professor: I know that somebody in Zamoskvorechye gets up in the morning and wants to beat me. At my age, that's all that I need to know. Don't tell her that you told me. You haven't told me.`); for (; ;) { board('6bn/5Prk/6pp/8/8/8/1B6/6K1', 'The Professor\'s next move. White has a pawn on f7'); const c = await m.ask('The pawn has reached the end of the board. What does it become?', ['A queen, of course', 'A knight', 'Take the bishop, and then a queen']); if (c === 1) break; await m.say(`professor: And the king sits there, and has a cup of tea. Look again. What does he really need?`); } board(null); await m.scene(`
professor: A knight. Of all the things that it could've been. Everybody wants to be a queen, and it's the little crooked one that he's got no answer to.
professor: You see it, don't you? You see it, and you drive a taxi.
misha: Somebody's got to take the postcards.`); m.leave('professor', m.W('books').x, m.W('books').z); } } ] },

{ id: 'wedding', name: 'Both of Them in the Frame', ru: 'Оба в кадре', ch: 'Strangers · The Bride', at: 'cafe', after: 'sixty', who: ['bride', 3, .8], pay: 7000, note: 'A bride is sitting on the kerb with a camera round her neck', stages: [
  { at: 'cafe', hour: 11.5, weather: 'clear', run: async m => { m.cast('bride', ...m.at('cafe', 3, .8)); m.cast('cook', ...m.at('cafe', 3, 2)); await m.scene(`
bride: Can you take a photograph?
misha: Of you?
bride: Of us. The photographer's run off. With the ring. And with my cousin.
cook: She was a nice cousin.
bride: We've got the car until one, three places on the list, and a grandmother in Omsk who'll only believe it if she sees it. Here. You look through this end.
misha: What do I do?
bride: You wait until he looks like a human being, and then you press. It doesn't happen often. You've got to be quick.
cook: I'm just hungry! I've been in a suit since six!`); const v = m.taxi(); await m.getIn(v, 'Get in your taxi'); await m.ride('bride', 'Pick up the bride'); await m.ride('cook', 'And the groom'); } },
  ...[['Bolshoi', [-30, -870], 'First picture: the Bolshoi Theatre', `
bride: Left a bit! No, his left!
cook: Is it true that they've got a chandelier that weighs two tons?
bride: Don't look at the chandelier. Look at me. Look at me as if I were the chandelier.`, `
cook: I love you, and I'd like a sandwich.
bride: Write that down, somebody. That's the vow.`], ['Old bridge', [-820, 560], 'Second picture: the river, by the cathedral', `
bride: Everybody hangs a lock on the bridge here, and throws the key into the water.
cook: I've brought our own. It's from the kitchen. It's the lock from the meat fridge.
bride: ...I'm marrying him. Do you see? This is what I'm marrying.`, `
misha: That's the one. That's a good one.
bride: He was laughing.
cook: I'd remembered the first groom's face.`]].map(([, p, text, a, b], i) => ({ at: i ? [-30, -870] : 'cafe', car: 1, run: async m => { m.aboard('bride', 'cook'); await m.go(p, text, { car: 1, r: 26 }); const L = m.spots(p[0], p[1], 1, 4, 20)[0], v = m.P.veh; m.ditch('bride'); m.ditch('cook'); await m.out('Get out with the camera'); m.cast('bride', L[0], L[1], 0); m.cast('cook', L[0] + .8, L[1], 0); const face = m.task(() => { for (const n of ['bride', 'cook']) { const q = m.T.cast[n]; if (q && !q.seat && !q.cmd) q.fy = Math.atan2(m.P.x - q.x, m.P.z - q.z); } }); m.bg(a); const bad = await snap(m, [m.T.cast.cook, m.T.cast.bride], text + '. Wait for the right face'); m.T.bad = (m.T.bad || 0) + bad; m.T.tasks = m.T.tasks.filter(f => f !== face); await m.say(b); await m.getIn(v, 'Back to the car'); await m.ride('bride', 'Wait for the bride'); await m.ride('cook', 'Wait for the groom'); } })),
  { at: [-820, 560], car: 1, run: async m => { m.aboard('bride', 'cook'); await m.drive('bar', 'Last place on the list: Ryumochnaya 24', `
misha: Why the bar?
bride: It's where he works. I came in on the wrong day, in the wrong dress, with the wrong man, and I ordered soup.
cook: She sent it back.
bride: It was cold!
cook: It was gazpacho!
bride: And he came out of the kitchen to shout at me. And he looked at the dress, and he looked at the man, and he said, "Would you like something hot?"
misha: And the man?
bride: He'd ordered the gazpacho.`, { r: 14 }); const v = m.P.veh, p = m.at('bar', 3.2, 0); m.ditch('bride'); m.ditch('cook'); await m.out('Get out with the camera'); m.cast('bride', ...p); m.cast('cook', p[0] + .8, p[1], p[2]); await snap(m, [m.T.cast.cook, m.T.cast.bride], 'Last picture. Wait for the right face', { moods: [['He\'s chewing', 1.4], ['He\'s blinking', 1.2], ['Now!', .8, 1], ['He\'s found a cutlet', 2.4], ['Now!', .7, 1]], miss: n => { if (n === 1) m.bg('cook: It was a very small cutlet!'); } }); await m.scene(`
bride: Show me. ...Oh.
cook: What? Am I chewing?
bride: No. You're looking at me. You're not even looking at the camera. In all three.
misha: I tried to tell him.
bride: Don't tell him. Grandma's going to need a chair. How much do we owe you?
misha: The fare. The pictures are from the taxi.
cook: Then you're having soup! It's hot! I swear, this time it's hot!`); void v; m.leave('bride', m.W('bar').x, m.W('bar').z); m.leave('cook', m.W('bar').x, m.W('bar').z); } } ] },

{ id: 'buttons', name: 'Buttons', ru: 'Пуговицы', ch: 'Strangers · The Tailor', at: 'tailor', after: 'embers', until: 'onair', who: ['tailor', 3, 1], pay: 3000, note: 'The tailor has something in his hand, and he keeps putting it back in his pocket', stages: [
  { at: 'tailor', hour: 15, run: async m => { m.cast('tailor', ...m.at('tailor', 3, 1)); await m.scene(`
tailor: You go past the flower shop.
misha: It's three kilometres in the other direction.
tailor: So you go past it. I'd like you to give her this. It's a button. She was missing one on her coat. The second from the top.
misha: You noticed that during a fire?
tailor: Young man, I notice it during funerals. Tell her... tell her that it's mother-of-pearl, that it isn't quite the same shade, and that I hope she's sleeping.
misha: Is that all?
tailor: That's an enormous amount! Don't add anything!`); await m.getIn(m.taxi(), 'Get in your taxi'); await m.go('flowers', 'Take the button to the flower shop', { car: 1, r: 14 }); } },
  { at: 'flowers', run: async m => { m.cast('florist', ...m.at('flowers', 3, 1)); await m.go('flowers', 'Give the florist the button', { r: 4.5, foot: 1 }); const q = await m.ask('What do you tell her?', ['Exactly what he said', '"He says that he can\'t stop thinking about your coat."', '"Here\'s a button."']); m.flags.but = [q]; await m.scene([`
misha: It's a button. It's mother-of-pearl, it isn't quite the same shade, and he hopes that you're sleeping.
florist: ...He said that? In that order?
misha: Word for word.`, `
misha: He says that he can't stop thinking about your coat.
florist: About my coat.
misha: And, in general, about what's in it.
florist: He never said that. He'd have fainted. But it's nice that somebody thinks he might.`, `
misha: Here's a button.
florist: From whom?
misha: From the tailor. He noticed.
florist: That's a whole letter, that is. You just don't know how to read.`][q]); await m.scene(`
florist: Wait. I can't let you go back with nothing. These are for him. And tell him that I am sleeping, only the shop smells of smoke, and I dream that I'm late.
misha: Four carnations.
florist: They're what's left.`); const c = await m.ask('Four carnations. You bring an even number to a cemetery', ['Take one out', 'Say nothing, they\'re pretty']); m.flags.but = [q, c]; await m.say(c === 0 ? `
misha: Three. An even number's for the cemetery.
florist: Oh, God! Oh, thank you! I've been in this business for thirty years, and my hands are shaking like a schoolgirl's!` : `misha: They're very nice. All four of them.`); await m.getIn(m.taxi(), 'Get in your taxi'); await m.drive('tailor', 'Take the flowers to the tailor', `
misha: I once carried a suitcase that could whistle. I've carried an accountant, a baby and a man called Seven. And the most dangerous thing I've ever had on this seat is a carnation.`, { r: 14 }); } },
  { at: 'tailor', run: async m => { const [q, c] = m.flags.but || [0, 0]; m.cast('tailor', ...m.at('tailor', 3, 1)); await m.go('tailor', 'Give the tailor the flowers', { r: 4.5, foot: 1 }); await m.scene(c === 0 ? `
tailor: Three. An odd number.
misha: She counted them twice.` : `
tailor: Four carnations. Four. Am I... has somebody died? Have I died?
misha: They're what was left. She's been working in smoke for a week. She'd give you the whole shop.
tailor: Four. Then I'll put one in a separate glass. There. Now it's three, and one's on duty.`); await m.scene(`
misha: She says that she is sleeping, only the shop smells of smoke, and she dreams that she's late.
tailor: Late for what?
misha: She didn't say.
tailor: I dream that I'm early. I come somewhere, and there are chairs, and nobody. ...Do you think that it's the same place?`); const a = await m.ask('He\'s taken off his glasses. He\'s put them on again', ['"I think that you should ask her. I\'ve got a car."', '"Shall I take her another button?"']); await m.scene(a === 0 ? `
tailor: Now? In this? I'm wearing a cardigan!
misha: You've got eleven hundred patterns in there.
tailor: And not one for this. All right. All right! Don't rush me! I'm coming!` : `
tailor: Another... yes! Excellent! We've got time! She's got five buttons on that coat, that's until March!
misha: You're seventy-one.
tailor: ...That was unkind. That was very well cut. Where's your car?`); await m.getIn(m.taxi(), 'Get in your taxi'); await m.ride('tailor', 'Wait for the tailor'); } },
  { at: 'tailor', car: 1, run: async m => { m.aboard('tailor'); await m.drive('flowers', 'Take the tailor to the flower shop', `
tailor: What do I say? I've never delivered without a fitting.
misha: What do you usually say?
tailor: "Lift your arms."
misha: Not that.
tailor: I was married for forty years. She used to say that I spoke in measurements. When she was dying she said, Senya, tell me something, and I told her what she weighed. She laughed so much that the nurse came.
misha: Then tell this one something she doesn't know.
tailor: She's got one shoulder that's lower than the other. The left. It's from the buckets. I'd like to carry the buckets.
misha: Say that.
tailor: That? That's not a compliment, that's an alteration.
misha: Say that, Semyon Lvovich.`, { r: 14 }); m.cast('florist', ...m.at('flowers', 3, 1)); m.ditch('tailor'); m.cast('tailor', ...m.at('flowers', 4.4, -.4)); await m.out('Get out and let him do the talking'); await m.scene(`
florist: You're here.
tailor: I was passing. It's three kilometres.
florist: I haven't got my coat on.
tailor: You've got one shoulder that's lower than the other.
florist: ...
tailor: It's from the buckets. I thought that I could... I've got two arms. They're the same length. I've checked.
florist: The tap's at the back. Mind the step, it's burnt.`); m.leave('florist', m.W('flowers').x, m.W('flowers').z); m.leave('tailor', m.W('flowers').x, m.W('flowers').z); await m.wait(1.5); await m.say(`misha: That's all that I do. I drive people.`); m.flags.pair = 1; } } ] },

{ id: 'exact', name: 'The Exact Time', ru: 'Точное время', ch: 'Strangers · Nonna', at: 'exact', after: 'interview', who: ['nonna', 3, .8], pay: 5000, note: 'A woman with a very familiar voice is looking at three watches', stages: [
  { at: 'exact', hour: 23.75, run: async m => { m.cast('nonna', ...m.at('exact', 3, .8)); await m.scene(`
nonna: Good evening. The exact time is twenty-three hours, forty-five minutes.
misha: ...I know you.
nonna: Everybody does. Dial one hundred. "The exact time is." I recorded it in nineteen eighty-seven. It took four days, and I had a cold.
misha: My brother used to ring you up when he couldn't sleep.
nonna: So did half the country. I've said "zero hours, zero minutes" about forty million times. And do you know something? I've never been on Red Square at midnight. I've always been at home, by the phone, in case there was a mistake.
misha: We've got fifteen minutes.
nonna: We've got fourteen minutes and eight seconds. Early doesn't count. Late doesn't count. I'd like to be exact, just once.`); await m.getIn(m.taxi(), 'Get in your taxi'); await m.ride('nonna', 'Pick Nonna up at her door'); } },
  { at: 'exact', car: 1, run: async m => { m.aboard('nonna'); m.hour(23.8); const T0 = 235, stop = m.countdown(T0, 'Midnight came without her'); m.task(() => { m.g.r.hour = 24 - Math.max(0, .2 * (1 - (m.T.t - t0) / T0)); if (m.T.t - t0 > T0) return false; }); const t0 = m.T.t; const talk = m.bg(`
nonna: Eleven minutes. You're driving at fifty-four kilometres an hour, and that's correct.
misha: Can you always tell?
nonna: I can't not. My husband used to say that it was like sleeping next to a metro station. I'd wake up and say, "Four seventeen." He'd say, "Thank you, Nonna."
nonna: They've replaced me now. It's a computer. It's got my voice, but it doesn't breathe in before the hours. I always breathed in. I thought, somebody's listening to this in the dark, so let them hear that there's a person.
misha: Lyosha said that. He said, the exact time lady's sad today.
nonna: When was that?
misha: Two thousand and five, perhaps. In the winter.
nonna: ...It was one recording, dear. I can't have been sad only today. But I'm glad that somebody checked.`); await m.go([150, -640], 'Get her to Red Square before midnight', { car: 1, r: 26, fast: 0 }); m.ditch('nonna'); const a = m.T.cast.nonna; m.A.follow(a); await m.out('Get out and walk with her'); await m.go([96, -330], 'Walk onto the square, and be there when the clock strikes', { r: 13, foot: 1 }); await talk; m.T.objective('Wait for it'); stop(); const left = Math.max(3, Math.min(9, T0 - (m.T.t - t0))); await m.say(`nonna: Don't say anything. ...Five. Four. Three.`); m.hour(0.001); void left; chimes(m.g); m.T.town?.salute(96, -360, 26); await m.view([m.P.x - 6, m.P.y + 1.7, m.P.z + 9], [m.P.x, m.P.y + 14, m.P.z - 40], 6.5, .95, { at: [m.P.x, m.P.y + 34, m.P.z - 60] }); m.T.objective(null); await m.wait(5); await m.scene(`
nonna: The exact time is zero hours, zero minutes.
misha: You breathed in.
nonna: Of course I did. It's midnight.
nonna: Thirty-seven years. And it's late. Did you hear? The clock's late. By a second and a half.
misha: Will you tell them?
nonna: No. Let them have it. I've had enough of being right. Now, dear, I'm going to do something that I've never done. I'm going to walk home, and I'm not going to look what time it is.`); m.S_ = 1; (m.T.S.codes ??= {})[100] = 1; m.leave('nonna'); } } ] },

{ id: 'consult', name: 'Never Talk to Strangers', ru: 'Никогда не разговаривайте с неизвестными', ch: 'Strangers · The Consultant', at: 'pond', after: 'stars', who: ['consult', 2, 0], evening: 1, pay: 0, note: 'It\'s an unusually warm evening at Patriarch\'s Ponds, and there\'s nobody about', stages: [
  { at: 'pond', hour: 19.6, weather: 'clear', run: async m => { m.cast('consult', ...m.at('pond', 2, 0)); const c = m.T.cast.consult, e = m.T.behemoth = thing(m.g, 'cat', c.x + 1.3, c.z + .2, { s: 1.75, t: .09, a: c.yaw, r: 1.6, far: 160 }); await m.scene(`
consult: May I sit down? You're already standing. It's very hospitable here.
misha: Do you need a taxi?
consult: Would you say that you exist?
misha: From eight to six, with a break.
consult: Charming. I'm a consultant. I'm in the city on business, once every ninety years or so. The cat's with me. He's paid for his own ticket.
misha: That's a very big cat.
consult: He's heard that before, and he's never got used to it. Please don't offer him any sunflower oil. The last time, there was an accident with a tram.
misha: There aren't any trams here.
consult: No. But you do look for the rails, don't you? Everybody looks.`); lose(m.g, e); await m.getIn(m.taxi(), 'Get in your taxi'); await m.ride('consult', 'Pick him up by the pond'); } },
  { at: 'pond', car: 1, run: async m => { m.aboard('consult'); await m.drive([-1500, -197], 'He says straight on. He says you\'ll know when', `
consult: I like taxis. A man sits behind you, and you can't see his face, and you tell him everything. It used to be a priest's job.
misha: I don't tell anybody anything.
consult: "He drives him home, because it's October." You haven't understood that yet. You will. It'll take you a year, and it'll be too late, and it won't matter that it's too late.
misha: What did you say?
consult: Nothing. I was talking to the cat.
misha: Where is the cat?
consult: On the roof. He gets sick in the back.
consult: Tell me, have the people of this city changed? In themselves, I mean. The lamps are new.
misha: They're ordinary. They love money, but they always did. The mortgages have spoiled them.
consult: Yes. That's just what I said the last time. It was about flats, then, too.
consult: Now. Would you mind taking your hands off the wheel?`, { r: 40, fast: 1 }); const v = m.P.veh; v.k = 'heli'; v.rot = 1; v.vy = 7; v.pitch = v.roll = 0; m.g.audio.engineOff(); m.audio.whoosh?.(); m.T.big('', 'Space goes up. C goes down. Don\'t think about it'); m.task(() => { if (m.P.veh === v && v.k === 'heli') { v.rot = 1; if (m.R() < m.T.dt * 30) m.g.sprites.emit({ kind: 0, x: v.x + (m.R() - .5) * 3, y: v.y + .1, z: v.z + (m.R() - .5) * 2, vx: 0, vy: -1.4, vz: 0, life: 1.4, s0: .06, s1: .02, r: 9, gg: 7, b: 2.4, drag: .5 }); } }); const fly = m.fly([[-1300, -60, 110], [-820, 640, 150], [96, -120, 120], [-30, -900, 120], [-1500, -1250, 90]], 'Fly along the lights', 60); m.bg(`
misha: We're flying. The taxi's flying. It hasn't even passed the inspection!
consult: Look down. That's what I come for. Up here you can't hear what they're saying. You can only see that they've left the light on for somebody.
misha: That's Mama's window. No, that's the other side.
consult: Every window's somebody's mother's, Mikhail. That's the trick with this town. It pretends to be made of stone.
consult: Your brother's all right. He isn't in the light, he didn't ask for that. He's got a road, and a car, and nobody's ringing him. He's whistling.
misha: ...Who are you?
consult: Part of a power that always means well, and always ends up paying for the taxi.`); await fly; await m.fly([[-1560, -1300, 3]], 'Land by the pond. Gently', 60); m.g.canvas.style.opacity = 0; await m.wait(.5); v.k = 'sedan'; v.vx = v.vy = v.vz = 0; v.pitch = v.roll = 0; const s = m.A.road(m.W('pond').x, m.W('pond').z, { r: 200, kerb: 1 }); if (s) { v.x = s.x; v.z = s.z; v.y = s.y ?? m.g.world.ground(s.x, s.z, 1e9); v.yaw = s.yaw; v.axes?.(); } m.drop('consult'); m.g.audio.engineOn(v); m.hour(19.6); await m.T.loaded(m.T.run); m.g.canvas.style.opacity = 1; } },
  { at: 'pond', car: 1, run: async m => { await m.wait(2); await m.say(`
misha: He's gone. It's twenty to eight. It was twenty to eight when he got in.
misha: There's money on the seat. It's a lot of money.`); m.money(33333); await m.wait(5); m.P.money = Math.max(0, m.P.money - 33333); m.toast('−33 333 ₽', 'The banknotes have turned into bottle labels'); await m.say(`
misha: They're labels. They're labels from mineral water. Of course they are.
misha: And there's a note. "The cat apologises for the roof."`); m.flags.consult = 1; m.T.S.cats = [...new Set([...m.T.S.cats || [], 'hippo'])]; } } ] },

{ id: 'third', name: 'The Second Appointment', ru: 'Вторая встреча', ch: 'Strangers · Pavel', at: 'garage', after: 'onair', who: ['seven', 4, -1.6], pay: 0, note: 'Pavel is standing by your car in a clean shirt', stages: [
  { at: 'garage', hour: 18.2, weather: 'overcast', run: async m => { m.cast('seven', ...m.at('garage', 4, -1.6)); await m.scene(`
seven: Are you busy?
misha: No.
seven: I need a driver. Not for an appointment. That is, yes. For an appointment.
misha: Where?
seven: Flat forty.
misha: ...Pavel.
seven: You were in the car. You know the way. I went up there for six minutes, a year ago, and I've been up there every night since.
misha: Does she know that you're coming?
seven: No. If I ring first, she can say no. Then I'd be glad, and I haven't come to be glad.`); await m.getIn(m.taxi(), 'Get in your taxi'); await m.ride('seven', 'Pick Pavel up'); } },
  { at: 'garage', car: 1, run: async m => { m.aboard('seven'); await m.drive('widow', 'Drive Pavel to flat forty', `
seven: You had the radio on that night. Fog on the embankments.
misha: You remember that?
seven: I remember everything about it, except for him. That's what's wrong with me. I know the wallpaper. I know that there were two cups. I don't know what his face was like. I've tried.
misha: He thought that you were the doctor.
seven: He said, "Come in, she's in the kitchen, it's only a cough." He'd got the door open already. He had slippers on.
misha: Why are you telling me?
seven: I'm practising.
misha: What do you want from her?
seven: Nothing. That's the point. It's the first time that I've gone to somebody's door and I don't want anything.
seven: Turn the radio off, would you? No. Leave it.`, { r: 14 }); const q = await m.ask('Pavel has got his hand on the door handle, and he isn\'t opening it', ['"I\'ll come up with you."', '"I\'ll wait. With the engine off."']); m.flags.third = q ? 'waited' : 'up'; m.ditch('seven'); const w = m.W('widow'); m.A.go(m.T.cast.seven, w.x, w.z, { r: 1 }); if (q) { await m.say(`
seven: With the engine off.
misha: Yes.
seven: Good. That's... yes.`); m.drop('seven'); await m.view([w.x + w.nx * 14, m.P.y + 1.6, w.z + w.nz * 14], [w.x, m.P.y + 9, w.z], 7, .7, { at: [w.x, m.P.y + 10.5, w.z] }); await m.say(`
misha: Third floor. The light's on. It was on that time as well, and then it went off.
misha: ...
misha: It's still on.`); await m.wait(2); m.cast('seven', ...m.at('widow', 2, 0)); await m.scene(`
seven: She made tea.
misha: She made you tea?
seven: No. She made tea. I was there. It's different.
seven: She said, sit on that chair. It was his chair. She let me say it all, right to the slippers. And then she said, the tap in the bathroom has been dripping since the funeral. Every night. She thought that it was a punishment, and it was a washer.
misha: Did she forgive you?
seven: I didn't ask. She said, come on Saturday, with a spanner. She won't speak to me. I can do the tap, and then there's the latch. I broke the latch.
misha: And after that?
seven: It's an old building.`); } else { await m.enter('widow', 'Go up to flat forty with Pavel', Q => { m.into(Q, 'widow', .4, 3.6, 0); }); const Q = m.g.rooms.cur; m.into(Q, 'seven', -.7, 1.7, 2); await m.scene(`
widow: You again. The driver. And you've brought...
seven: Good evening. I'm the one who came up.
widow: ...
widow: I know. I've been listening for those shoes for a year.
seven: I'm not going to say sorry. It's too short. I wanted you to know that he wasn't afraid. He thought that I was help. He said, come in, she's in the kitchen, it's only a cough. That was the last thing. He was looking after you.
widow: He never told me that he'd rung the doctor.
seven: No.
widow: I was angry with him. For a year. I thought that he'd opened the door to somebody whom he owed. I thought that there was a thing he hadn't told me. And it was a cough.
misha: Galina Sergeyevna, we'll go.
widow: You'll sit. Both of you. Not there, that's his. ...No. Sit there. Somebody should.
widow: The tap in the bathroom's been dripping since the funeral. Can you do taps?
seven: I can learn.
widow: Saturday, then. I won't talk to you. I might never talk to you. But it's got to be somebody's fault, that tap, and I'd like it to be yours.`); m.free(); } await m.wait(1); m.leave('seven'); await m.wait(1.5); await m.say(`
misha: I sat here a year ago and I told myself that I was only driving.
misha: Tonight I was only driving.`); } } ] },

{ id: 'league', name: 'The Night League', ru: 'Ночная лига', ch: 'Strangers · The Racer', at: 'kostya', after: 'race', who: ['racer', 5, -1], pay: 9000, repeat: 1, note: 'The Racer is sitting on the bonnet of the blue coupe, throwing the keys up and catching them', stages: [
  { at: 'kostya', hour: 2.2, run: async m => { const S = m.T.S, k = (S.league || 0) % 3; m.cast('racer', ...m.at('kostya', 5, -1)); await m.scene([`
racer: Granddad! I've told everybody that a taxi beat me. Do you know what they said? They said, which taxi? They think there's a whole category.
misha: What do you want?
racer: A league. Three races. East side, out and back, and the big one. You're the only one who brakes in the right place, it's disgusting to watch, and I'd like to learn it.
misha: You want lessons.
racer: I want to WIN. Lessons are what happens if I don't.`, `
racer: Out and back. You go to the towers, you go round, you come home. There's a turn at the end where you have to be slow, so everybody loses it there. Except you, probably. You were born slow.
misha: My brother used to say that.
racer: Was he fast?
misha: He was late. It looks the same.`, `
racer: The big one. The whole east side and then into the middle, right down to the river. Nobody's ever finished it with all four doors.
misha: And if I win?
racer: Then I'll put it on my car. "Beaten by a taxi." In gold. My dad's going to be so proud, he drives a taxi.
misha: Your dad's a taxi driver?
racer: Car four hundred and eleven. Don't tell him that I brake late.`][k]); } },
  { at: 'kostya', run: async m => { const S = m.T.S, k = (S.league || 0) % 3, w = m.W('kostya'), s = m.A.road(w.x + 60, w.z - 200, { r: 400 }), v = m.car('coupe', s.x, s.z, { kerb: 1, paint: [.02, .12, .5] }); await m.getIn(v, 'Get in the blue coupe'); v.hp = 1; m.failIf(() => v.hp < .12 && 'The car is finished'); const R = [['super', [.75, .02, .02], 26 + k], ['mazda', [.8, .5, .05], 25 + k], ['coupe', [.6, .6, .65], 25 + k]].map(([c, p, lim], i) => { const q = m.A.road(s.x + (i - 1) * 9, s.z + 14 + i * 8) || s, o = m.car(c, q.x, q.z, { paint: p }); o.lim = lim; const d = i ? m.A.add(['', 'male-adult-20', 'male-adult-16'][i], o.x, o.z, 0, { near: 1 }) : m.cast('racer'); m.A.seat(d, o, 0); m.blip(o, '#9fc3ff'); return o; }); for (const n of ['3', '2', '1']) { m.T.big(n); m.audio.ui(1); await m.wait(1); } m.T.big('GO'); m.audio.ui(2); const p = await m.race([[[1500, -1700], [2350, -900], [2400, 300]], [[1500, -1700], [2350, -900], [1240, -700], [410, -960], [-700, -1330]], [[1500, -1700], [2350, -900], [2400, 300], [2050, 1100], [1540, 640], [640, -190]]][k], R, 'Race. Everybody drives for himself', {}); m.T.big(p === 1 ? 'First' : 'Place ' + p); if (p !== 1) { m.money(500); await m.say(`racer: You braked in the right place. Everywhere. It was beautiful, and you lost.\nmisha: I had a passenger's cup of tea on the dashboard.\nracer: Without the tea next time. I'm here every night.`, { phone: 1 }); return; } S.league = (S.league || 0) + 1; m.money(3000 + k * 3000); await m.say([`
racer: How did you do that? There was a van! I counted on the van!
misha: I drive behind that van every night. He goes left.`, `
racer: You slowed down! Before the turn! I saw your lights!
misha: Yes.
racer: And then you were gone!
misha: Yes. That's the lesson.`, `
racer: All right. All right! In gold. On both doors.
racer: Dad's going to ask who it was. What should I tell him?
misha: Tell him, Nine. No. Tell him, Misha.`][k], { phone: 1 }); } } ] },
];
Object.assign(CAST, FOLK); void hyp;

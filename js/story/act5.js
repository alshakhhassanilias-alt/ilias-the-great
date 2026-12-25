// Act V. The Garden Ring, with three endings
import { FETCH } from './extra.js';
const out = f => !!f.end;
export const ACT5 = [
{ id: 'onair', name: 'On Air', ru: 'В эфире', ch: 'Act V · The Garden Ring', at: 'studio', pay: 0, call: `
dasha: I'm going live. Tonight. The recordings, Lyosha's voice, Morozova's tape. I need twenty minutes without anybody breaking down my door. Do you know anyone?`, stages: [
  { at: 'studio', hour: 21, weather: 'clear', run: async m => { await m.enter('studio', 'Go up to Dasha', Q => { m.sitIn(Q, 'dasha'); if (m.flags.rustam === 'spared') m.into(Q, 'rustam', 2.4, 4.6, 3); }); await m.scene(`
dasha: Sit down. Say something into this.
misha: What?
dasha: Your name. What you do.
misha: Mikhail Orlov. I drive a taxi.
dasha: It's perfect. You sound like a man who's about to be overcharged.`); if (m.flags.rustam === 'spared') await m.scene(`
rustam: I'm ready.
dasha: Is that who I think it is?
misha: He'd like to say something out loud.
rustam: My name is Rustam Alimov. On the ninth of October I was paid to do a thing on a bridge. I'd like to say his name first. Alexei Orlov. He was twenty-eight. He smiled.`); await m.scene(`
dasha: Three, two... Good evening. This is Dasha, and this is the last episode. Tonight I'll read you some names. If you hear your own, sit down.
dasha: Misha, there's a jeep outside. There are three jeeps outside.
misha: Keep reading.`); m.free(); } },
  { at: 'studio', run: async m => { m.P.has.ak = 1; if (m.P.ammo.ak[1] < 120) m.gun('ak', 120); m.P.kits = Math.max(m.P.kits || 0, 1); m.arm('ak'); const c = m.at('studio', 9, 0), S = [m.spots(c[0], c[1], 5, 14, 34), m.spots(c[0], c[1], 6, 16, 38), m.spots(c[0], c[1], 7, 16, 40)]; const t = m.cast('tamaz', ...m.at('studio', 3, 2)); t.team = 'ally'; t.hp = 700; if (!t.gun) m.A.arm(t, 'ak'); m.failIf(() => Math.hypot(m.P.x - c[0], m.P.z - c[1]) > 110 && 'You left Dasha alone'); await m.waves(3, S, { gun: 'pistol', hp: 80, text: 'Hold the street until the broadcast ends', line: [`
dasha: Aleksandra Pavlova. A hundred and ten thousand, for a wheelchair. Viktor Sokol. Sixty, for a coat and a funeral.`, `
dasha: There are two hundred thousand people listening. Someone from the electricity company says that they've taken our power line under their personal protection.
tamaz: Tell them that I love them!`, `
dasha: Konstantin. Nineteen years old. A phone, a scooter and a girl. We don't know his surname, so we've given him one. Orlov.`] }); await m.say(`
dasha: Alexei Orlov. A loan for his mother's surgery. He kept a copy. That was the entire crime.
dasha: That's all of them. That's everybody that I had time for. Good night. Turn your lights on.`); await m.wait(1.5); await m.say(`
tamaz: Misha. Look. Look at the windows.
misha: They're turning them on. The whole street.
misha: He owns the light, he said.`); } } ] },

{ id: 'laps', name: 'Nine Laps', ru: 'Девять кругов', ch: 'Act V · The Garden Ring', at: 'studio', pay: 0, call: `
tamaz: Misha, I've found something in the cassette player. I'd put it in the wrong way round. There's a bit before side A. It's only four minutes. It's mostly engine.`, stages: [
  { at: 'studio', hour: 23.9, weather: 'clear', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); await m.say(`
misha: The night of the ninth. He's driving. You can hear the seat.
misha: Let's go, then. I'll come with you.`); await m.black(async () => { const v = m.P.veh; m.P.veh = null; m.P.a.seat = null; m.audio.engineOff(); if (v) m.A.dropCar(v); m.T.taxi = null; m.P.place(2112, 1108, 0); }); } },
  { at: [2112, 1108], hour: 0.2, weather: 'clear', run: async m => { m.g.r.sepia = .35; m.be('lyosha'); m.g.police.off = 1; const p = m.ringway([[2110, 1158], [1740, 1592], [1349, 2015], [809, 2267], [-45, 2324], [-1213, 1922]]), v = m.car('volga', p[0][0], p[0][1], { exact: 1, yaw: Math.atan2(p[3][1] - p[0][1], p[3][0] - p[0][0]), paint: [.2, .24, .22], dirt: .2 }); v.story = 1; await m.getIn(v, 'Get in the Volga'); const ff = m.failIf(() => v.hp < .1 && 'Lyosha would never have done that to her'); let km = 9103.52, lx = v.x, lz = v.z, done = 0; const show = () => { const n = String(Math.floor(km * 10)).padStart(6, '0'); return n.slice(0, 5) + ' ' + n[5]; }; const f = () => { const d = Math.hypot(v.x - lx, v.z - lz); lx = v.x; lz = v.z; if (d < 12) km += d / 1000; const left = 9106.4 - km; m.T.meter(`Odometer ${show()}`, 1 - left / 2.9, left < .25); if (km >= 9106.5) { m.T.lost('It went past the number. Nine more laps, Lyosha'); return false; } return !done; }; m.task(f); m.mark(...p[p.length - 1], { r: 1, car: 1 }); m.T.objective('Drive round the Ring. Stop when the odometer says 09106 4'); const t = m.bg(`
lyosha: One, two. One, two. Is it on? The little light's on. All right, this is lap number nine, and I've eaten both sandwiches.
lyosha: Good evening, Dispatcher!
vera: You've passed the same camera eight times, Nine. Have you lost something?
lyosha: Three kilometres. I'll have them in a minute.
vera: I'm not going to ask.
lyosha: That's what I like about you. If you did ask, I'd tell you, and then you'd have to know it.
vera: ...Whistle something, would you? It's very quiet in here tonight.`); t.then(() => m.audio.whistle(), () => { }); m.bg_ = 1; const t2 = t.then(async () => { await m.wait(9); await m.say(`
lyosha: I'll tell you a joke, Dispatcher. A bear gets into a taxi.
vera: Is it long?
lyosha: The driver says, where to? And the bear says, I don't know, I've been asleep, what month is it? And the driver says, it's October. And the bear says, then once round, please, and home.
vera: ...
lyosha: My brother's never understood it either! He says, but who pays? He always says, but who pays?
vera: Who does?
lyosha: The driver does! That's the joke! He drives him home, because it's October!
vera: It isn't a joke, Nine. It's just nice.
lyosha: Yes. I've been thinking that too. I'm not going to tell him. I want to see if he gets there by himself.`); }); let told = 0; t2.then(() => told = 1, () => told = 1); await m.until(() => { const q = Math.floor(km * 10 + 1e-6); return q === 91064 && Math.hypot(v.vx, v.vz) < .8; }); done = 1; m.unfail(ff); m.T.objective(null); m.T.meter('Odometer 09106 4', 1); m.audio.click(); if (!told) await m.until(() => told); await m.say(`
lyosha: Ha! Ha, look at you! Oh, you beautiful old cow! Zero, nine, one, zero, six, four!
lyosha: Right. The cable comes out... there. Now you'll never be a day older.`); m.T.meter(null); m.audio.ring(); await m.wait(1.6); await m.say(`
vera: Nine. There's... one more. It's just come in. The Ustinsky bridge.
lyosha: At this hour?
vera: It isn't on my list. It's been written in by hand.
lyosha: Then it's somebody who can't sleep. I'll go. It's on my way home.
vera: Alyosha.
lyosha: You're not supposed to know that.
vera: No. ...Drive carefully.
lyosha: I always drive carefully! Ask my brother! No, don't ask my brother.`); await m.view([v.x - 9 * Math.cos(v.yaw), v.y + 2.2, v.z - 9 * Math.sin(v.yaw)], [v.x + 12 * Math.cos(v.yaw), v.y + 1, v.z + 12 * Math.sin(v.yaw)], 4.5, .8, { stay: 1 }); await m.black(async () => { m.endScene(); m.g.r.sepia = 0; m.be(null); m.P.veh = null; m.P.a.seat = null; m.audio.engineOff(); m.A.dropCar(v); const w = m.W('home'); m.P.place(w.x + w.nx * 2, w.z + w.nz * 2, 0); m.hour(4.6); }); } },
  { at: 'home', hour: 4.6, weather: 'fog', run: async m => { m.g.r.sepia = 0; m.be(null); await m.wait(1.5); await m.say(`
misha: He drives him home, because it's October.
misha: ...
misha: I got there, Lyosha. It took me a year, and I had to be told. But I got there.`); await m.wait(1.5); } } ] },

{ id: 'price', name: 'The Price', ru: 'Цена', ch: 'Act V · The Garden Ring', at: 'home', pay: 0, call: `
misha: Three missed calls. Savin. Morozova. Vera. And it's not even seven.`, stages: [
  { at: 'home', hour: 5.4, weather: 'fog', run: async m => { const Q = await m.enter('home', 'Go up to your flat and answer the calls', () => { }); const b = m.inR(Q, 0, 3.6); await m.use(b[0], b[1], 'Put the phone on the table', 'Answer the calls', { r: 2 }); await m.say(`
gleb: Mikhail. I listened to all of it. I thought that I'd be angry, and I found that I was tired. I'm sixty-four. I've got no sons. I've got an empire of paper, and somebody's burned the paper.
gleb: Bring me the book, and the number. I'll go to the seaside, and you'll sit in the chair. You'll be better than I was. You'd forgive people. You'd forgive them one at a time, and they'd love you for it. Think how much good you could do.`, { phone: 1 }); await m.say(`
morozova: Orlov. My resignation's in one pocket, and a warrant is in the other. If you bring me the book tonight, whole, with the key, I'll put him in a room with no windows. It'll take three years. People will still owe while it lasts. But there'll be a verdict, and your brother's name will be in it.`, { phone: 1 }); await m.say(m.flags.veraOut ? `
vera: Misha. Your mother's teaching me to make honey cake. I'm bad at it. I've never been so happy to be bad at something.
vera: I don't want to tell you what to do. I've told you what to do for a month. But if you press it, it has to be somewhere with a signal that he can't switch off. The mast at Lubyanka. And he'll come. He'll come himself.` : `
vera: Misha. I'm still here. They've taken away the chair, but they've forgotten the microphone.
vera: I don't want to tell you what to do. I've told you what to do for a month. But if you press it, it has to be somewhere with a signal that he can't switch off. The mast at Lubyanka. And he'll come. He'll come himself. And then nobody will be watching my door.`, { phone: 1 }); await m.say(`
misha: Forty-one thousand people, in my left pocket. It weighs a hundred and ninety grams.`); const q = await m.ask('What do you do with the book? This decides how the story ends', ['Press the button. Everybody goes free', 'Give it to Morozova. He goes on trial', 'Give it to Savin. Take the chair']); m.flags.end = ['zero', 'witness', 'seat'][q]; await m.say(['misha: Nobody will ever know who to thank. All right, Lyosha. Let\'s go for a drive.', 'misha: I want his name said out loud, in a room where everybody has to stand up.', 'misha: One at a time. I\'d forgive them one at a time.'][q]); m.free(); } } ] },

{ id: 'zero', name: 'Zero', ru: 'Обнуление', ch: 'Act V · The Garden Ring', at: 'home', when: f => f.end === 'zero', pay: 0, call: `
vera: Good morning, Nine. You have one appointment today.`, stages: [
  { at: 'home', hour: 5.8, weather: 'fog', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); const H = m.hunters(2, { gun: 'pistol', d: 110, lim: 28 }); m.bg(`
vera: They're behind you already. Two cars. Take the Ring, it's the widest.
misha: Dispatcher, what's my number today?
vera: You haven't got a number today.`, { phone: 1 }); await m.shake(H, 'Get rid of the escort', { t: 5, d: 140, min: 30 }); await m.go('lawyer', 'Drive to the mast at Lubyanka', { car: 1, r: 18 }); } },
  { at: 'lawyer', run: async m => { m.P.has.ak = 1; if (m.P.ammo.ak[1] < 120) m.gun('ak', 120); const w = m.at('lawyer', 5, 0); await m.use(w[0], w[1], 'Connect the phone to the mast', 'Enter the number', { r: 2.2 }); await m.say(`
misha: Zero, nine, one, zero, six, four.
misha: Hello, everybody.
vera: It's forty-one thousand records. It'll take three minutes. Don't let anybody touch it.`); let k = 0; const S = m.spots(w[0], w[1], 12, 14, 36), L = []; let n = 0, tm = 0; m.failIf(() => Math.hypot(m.P.x - w[0], m.P.z - w[1]) > 70 && 'You left the phone behind'); m.T.objective('Defend the phone while the debts are wiped'); m.bg(`
vera: Four thousand. The florist. The florist's free.
vera: Eleven thousand. The tailor. Sixty thousand roubles of buttons, gone.
vera: Nineteen. Galina Sergeyevna. Flat forty.
vera: Twenty-six. Oh. That's me. It's got my name, and then it's got a zero. It's such a round thing, a zero.
vera: Thirty-three. Captain E. Morozova. A mortgage.
vera: Forty thousand. Konstantin. I've left him till last. I wanted to see him go.`, { phone: 1, gap: 10 }); let away = null; await m.until(dt => { k += dt / 150; tm -= dt; m.T.meter('Debts wiped', k); const D = Math.hypot(m.P.x - w[0], m.P.z - w[1]); if (!away && D > 34) { away = m.mark(w[0], w[1], { r: 2 }); m.T.objective('Go back to the phone'); } else if (away && D < 24) { m.unmark(away); away = null; m.T.objective('Defend the phone while the debts are wiped'); } const live = L.filter(a => !a.killed).length; if (tm < 0 && live < 5 && n < 16) { tm = 9; const F = m.foes([S[n % S.length], S[(n + 5) % S.length]], { gun: n > 7 ? 'ak' : 'pistol', hp: 80, acc: 1.5 }); n += 2; m.alarm(F); L.push(...F); } return k >= 1; }); if (away) m.unmark(away); m.T.meter(null); m.T.objective(null); for (const a of L) if (!a.killed) m.A.letGo(a); await m.say(`
vera: It's done. Forty-one thousand and twelve. All zeros. Misha, the phone's empty. It's just a phone.
misha: What time is it?
vera: Six forty.`); } },
  { at: 'lawyer', car: 1, run: async m => { m.audio.ring(); await m.wait(1); await m.say(`
gleb: Do you know what you've done? They won't even thank you. By the autumn they'll have borrowed again.
misha: Probably. But not from you.
gleb: I'm behind you, Mikhail. I came myself.`, { phone: 1 }); const p = m.A.behind(70) || m.A.road(m.P.x + 80, m.P.z), v = m.car('super', p.x, p.z, { exact: 1, yaw: p.yaw, paint: [.45, .44, .4], hp: 1.4 }); m.aboardIn(v, 'gleb', 0); await m.anyCar('Get in a car'); await m.finale(v); } } ] },

{ id: 'witness', name: 'The Witness', ru: 'Свидетель', ch: 'Act V · The Garden Ring', at: 'home', when: f => f.end === 'witness', pay: 0, call: `
morozova: Come to me, and don't stop for anything. Not for lights, not for God. I'll have the door open.`, stages: [
  { at: 'home', hour: 5.8, weather: 'fog', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); const H = m.hunters(3, { gun: 'pistol', d: 90, lim: 30, acc: 1.5 }); m.bg(`
morozova: Where are you?
misha: On the Ring. I've got three cars behind me, and one ticking valve.
morozova: I've got eleven people here that I trust. Yesterday I had two. After that broadcast they came to me by themselves. One of them brought his mother.`, { phone: 1 }); await m.shake(H, 'Get rid of the escort', { t: 5, d: 150, min: 45 }); await m.go('police', 'Bring the book to Captain Morozova', { car: 1, r: 18 }); } },
  { at: 'police', run: async m => { m.P.has.ak = 1; if (m.P.ammo.ak[1] < 120) m.gun('ak', 120); const c = m.at('police', 9, 0), a = m.cast('morozova', ...m.at('police', 2.5, 2)); a.team = 'ally'; a.hp = 600; if (!a.gun) m.A.arm(a, 'pistol'); m.arm('ak'); m.bg(`morozova: They're going to storm a police station. In daylight. He really has lost his mind. Get behind something!`); await m.waves(3, [m.spots(c[0], c[1], 5, 14, 32), m.spots(c[0], c[1], 6, 14, 34), m.spots(c[0], c[1], 7, 16, 38)], { gun: 'pistol', hp: 85, text: 'Defend the police station' }); await m.scene(`
morozova: Give it to me. In front of the camera. Say what it is.
misha: It's a book. It belonged to my brother. The number's zero, nine, one, zero, six, four.
morozova: Received at six forty, by Captain Morozova. It's in the system. God help us, it's really in the system.
morozova: He's running. A grey car, on the Ring. I've got nobody who can catch him.
misha: Yes, you have.`); } },
  { at: 'police', car: 1, run: async m => { const p = m.A.behind(-60) || m.A.road(m.P.x + 120, m.P.z), q = m.A.road(m.P.x + 120, m.P.z + 40) || p, v = m.car('super', q.x, q.z, { exact: 1, yaw: q.yaw, paint: [.45, .44, .4], hp: 1.4 }); m.aboardIn(v, 'gleb', 0); await m.anyCar('Get in a car'); await m.finale(v); } } ] },

{ id: 'seat', name: 'The Chair', ru: 'Кресло', ch: 'Act V · The Garden Ring', at: 'home', when: f => f.end === 'seat', pay: 5000000, call: `
gleb: I knew that you'd come. Not because you're weak. Because you're tidy.`, stages: [
  { at: 'home', hour: 5.8, weather: 'fog', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); m.bg(`
dasha: Misha, where are you going? Misha, that's the wrong way.
misha: I'm going to fix it from the inside.
dasha: That's what he said. Savin. In his first interview, in ninety-eight. I've got the tape.`, { phone: 1 }); await m.go('pent', 'Drive to Savin\'s apartment', { car: 1, r: 16 }); } },
  { at: 'pent', run: async m => { const c = m.at('pent', 10, 0); m.P.has.ak = 1; if (m.P.ammo.ak[1] < 120) m.gun('ak', 120); m.bg(`gleb: Mister Lang has arrived before you. He wants his money, or my head. Show me what kind of heir I've got.`, { phone: 1 }); await m.waves(2, [m.spots(c[0], c[1], 5, 8, 26), m.spots(c[0], c[1], 7, 12, 34)], { gun: 'ak', hp: 85, up: [.3, .3, .33, .9], text: 'Clear Lang\'s men from the entrance', acc: 1.5 }); await m.enter('pent', 'Go up to Savin', Q => { m.into(Q, 'gleb', 0, 4, 0); }); await m.scene(`
gleb: Sit. No, there. It's yours.
misha: It's comfortable.
gleb: That's the trouble with it.
misha: Zero, nine, one, zero, six, four.
gleb: A date. He was sentimental. Look, Mikhail. All of them. Scroll down. Do you feel it?
misha: ...Yes.
gleb: Now somebody will ring, and you'll say good evening. Go on. It's easier than you think.`); m.audio.ring(); await m.wait(2); await m.say(`
vera: Good evening. This is the Dispatcher. Who am I speaking to?
misha: ...
misha: Tell the tailor that he can have until Thursday.
vera: Yes, sir.
vera: I thought that you were a different kind of driver.`, { phone: 1 }); m.free(); } } ] },

{ id: 'epilogue', name: 'Night Shift', ru: 'Ночная смена', ch: 'Epilogue', at: 'home', when: out, pay: 640, call: `
tamaz: Misha! You sleeping? Don't sleep! It's the first snow, everybody's falling over, this is your moment!`, stages: [
  { at: 'home', hour: 22, weather: 'snow', run: async m => { const E = m.flags.end; if (E === 'seat') { const v = m.car('gwagon', m.W('home').x + 6, m.W('home').z, { kerb: 1, paint: [.02, .02, .025] }); await m.getIn(v, 'Your car is waiting'); } else await m.getIn(m.taxi(), 'Get in your taxi'); if (E !== 'seat') { m.bg(m.flags.rustam === 'spared' ? `
radio: ...and the former guard Rustam Alimov, who testified for nine days, was sentenced this morning. Asked for a last word, he recited a poem. The judge asked him to say it again.` : `
radio: ...and on the Ring tonight, heavy snow. If you can stay at home, stay at home. If you can't, we're with you until six.`); m.cast('vera', ...m.at('books', 3, 0)); await m.go('books', 'A passenger is waiting on the Arbat', { car: 1, r: 14 }); await m.ride('vera', 'Stop next to the passenger'); await m.drive('mama', 'Drive the passenger to Taganskaya', `
misha: Good evening. Where to?
vera: You know where. She's made honey cake. I've made one too, but we'll hide it.
misha: How are the students?
vera: They don't use the subjunctive at all. It's a tragedy. I've got nineteen of them, and not one has got a number.
misha: Dasha's started a new season. It's about garages. Tamaz has done four episodes, and he's still on his first marriage.
vera: And the others? I only ever had their voices.
misha: Nina and Arkady have moved to Tula. They've got one telephone, and they never use it.
vera: And number Eleven? ...Vika. I'm learning to say Vika.
misha: He weighs nine kilos, and he's called Konstantin. Zinaida Petrovna won a thousand on it. She put it in his name.
vera: Good. It's good that somebody owes him.
misha: And you? Do you ever talk to them?
vera: On Tuesdays. They ring me. I'm not allowed to ring first, it's a rule. I made it.
vera: Do you miss it? The phone?
misha: No. ...Sometimes I look at the clock, and it's six forty.
vera: And what do you do?
misha: I call somebody.
vera: You're quiet tonight. Are you sad, or are you Russian?
misha: I'm working. Seat belt, please.`, { r: 14 }); m.ditch('vera'); await m.say(`
vera: Five stars, Nine.
misha: Misha.
vera: Misha.`); m.leave('vera', m.W('mama').x, m.W('mama').z); } else { m.bg(`
radio: ...no trace has been found of the podcaster known as Dasha. And on the Ring tonight, heavy snow.`); await m.go('koltso', 'Drive to your office', { car: 1, r: 14 }); await m.enter('koltso', 'Go up to your office', Q => { m.into(Q, 'thug', 2.6, 4.4, 3); }); await m.scene(`
thug: There's a new one downstairs, sir. He found a phone in his taxi. He won't stop asking questions about his sister.
misha: What's he like?
thug: Quiet. Polite. Drives well.
misha: Give him tea.
misha: ...And tell him that he can sit down. It isn't a test.`); if (m.flags.viktor) await m.scene(m.flags.viktor === 'empty' ? `
thug: And there's an old man at the door, sir. He hasn't got an envelope. He's looking for his brother.
misha: ...Give him the address at the seaside. And a car.
thug: Which car?
misha: One with somebody who talks.` : `
thug: And there's an old man at the door, sir, with an envelope. He says that it's the twentieth.
misha: ...Tell him that it's been paid.
thug: I did. He won't go. He's asking whether you've eaten.`); m.free(); } await m.wait(1.5); } } ] },
];

// the last chase, shared by two of the endings
export async function FINALE(m, v) {
  const zero = m.flags.end === 'zero'; m.bg(zero ? `
gleb: I built it from nothing, Mikhail! From one tow truck!
misha: I know. You should have kept the truck.
gleb: I'd have given it to you!
misha: That's what was wrong with it.` : `
gleb: Three years, Mikhail! They'll argue for three years, and I'll be home for tea!
misha: Then you'll have your tea, and they'll read out your name.
gleb: I'd have given it to you! All of it!
misha: You did. It's evidence now.`, { phone: 1 });
  await m.chase(v, 'Chase Savin round the Garden Ring and stop him', { lim: 29, hp: 1.3, d: 320 }); const g = m.cast('gleb'); m.A.unseat(g); g.team = 'npc'; g.hp = 999; m.A.stand(g); await m.go([g.x, g.z], 'Get out and walk to Savin', { r: 3, foot: 1 });
  if (zero) await m.scene(`
gleb: The Ring. You've got a sense of theatre.
misha: You chose the road. It always brings you back.
gleb: Are you going to shoot me?
misha: No. You're going to walk. Without a driver. It's a long way.
gleb: I've got nothing left. You've made me into a man with nothing.
misha: Then you're free. Everybody's free today.
gleb: And what does one do?
misha: Most people get up, and go to work.`).then(() => m.flags.viktor === 'empty' && FETCH(m, g)); else { m.cast('morozova', g.x + 2, g.z + 1.4); await m.scene(`
morozova: Gleb Arkadyevich Savin. Sit down, please. It isn't a test.
gleb: You signed that report, Captain. In October.
morozova: Yes. That'll be the first page. I'm starting with mine.
gleb: And you, Mikhail? What do you get out of it?
misha: A sentence with my brother's name in it.
morozova: Alexei Orlov. I'll read it out myself. Slowly.`); if (m.flags.viktor === 'empty') { m.cast('viktor', g.x - 1.6, g.z + 2.2); await m.scene(`
viktor: Captain. Can I come along with him?
morozova: Are you a relative?
viktor: I'm the driver.
gleb: ...Vitya. You haven't got the envelope.
viktor: No. I've brought you a coat.`); } }
  await m.wait(1); await m.say(`misha: It's six forty, Lyosha. I'm finished for today. I'm going home.`);
}

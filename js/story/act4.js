// Act IV. The Garden Ring, with three endings
const out = f => !!f.end;
export const ACT4 = [
{ id: 'burn', name: 'Paper Burns', ru: 'Бумага горит', ch: 'Act IV · The Garden Ring', at: 'store1', pay: 0, call: `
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

{ id: 'onair', name: 'On Air', ru: 'В эфире', ch: 'Act IV · The Garden Ring', at: 'studio', pay: 0, call: `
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

{ id: 'price', name: 'The Price', ru: 'Цена', ch: 'Act IV · The Garden Ring', at: 'home', pay: 0, call: `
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

{ id: 'zero', name: 'Zero', ru: 'Обнуление', ch: 'Act IV · The Garden Ring', at: 'home', when: f => f.end === 'zero', pay: 0, call: `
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
vera: Forty thousand. Konstantin. I've left him till last. I wanted to see him go.`, { phone: 1, gap: 10 }); await m.until(dt => { k += dt / 150; tm -= dt; m.T.meter('Debts wiped', k); const live = L.filter(a => !a.killed).length; if (tm < 0 && live < 5 && n < 16) { tm = 9; const F = m.foes([S[n % S.length], S[(n + 5) % S.length]], { gun: n > 7 ? 'ak' : 'pistol', hp: 80, acc: 1.5 }); n += 2; m.alarm(F); L.push(...F); } return k >= 1; }); m.T.meter(null); m.T.objective(null); for (const a of L) if (!a.killed) m.A.letGo(a); await m.say(`
vera: It's done. Forty-one thousand and twelve. All zeros. Misha, the phone's empty. It's just a phone.
misha: What time is it?
vera: Six forty.`); } },
  { at: 'lawyer', car: 1, run: async m => { m.audio.ring(); await m.wait(1); await m.say(`
gleb: Do you know what you've done? They won't even thank you. By the autumn they'll have borrowed again.
misha: Probably. But not from you.
gleb: I'm behind you, Mikhail. I came myself.`, { phone: 1 }); const p = m.A.behind(70) || m.A.road(m.P.x + 80, m.P.z), v = m.car('super', p.x, p.z, { exact: 1, yaw: p.yaw, paint: [.45, .44, .4], hp: 1.4 }); m.aboardIn(v, 'gleb', 0); await m.anyCar('Get in a car'); await m.finale(v); } } ] },

{ id: 'witness', name: 'The Witness', ru: 'Свидетель', ch: 'Act IV · The Garden Ring', at: 'home', when: f => f.end === 'witness', pay: 0, call: `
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

{ id: 'seat', name: 'The Chair', ru: 'Кресло', ch: 'Act IV · The Garden Ring', at: 'home', when: f => f.end === 'seat', pay: 5000000, call: `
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
misha: ...And tell him that he can sit down. It isn't a test.`); m.free(); } await m.wait(1.5); } } ] },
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
misha: Most people get up, and go to work.`); else { m.cast('morozova', g.x + 2, g.z + 1.4); await m.scene(`
morozova: Gleb Arkadyevich Savin. Sit down, please. It isn't a test.
gleb: You signed that report, Captain. In October.
morozova: Yes. That'll be the first page. I'm starting with mine.
gleb: And you, Mikhail? What do you get out of it?
misha: A sentence with my brother's name in it.
morozova: Alexei Orlov. I'll read it out myself. Slowly.`); }
  await m.wait(1); await m.say(`misha: It's six forty, Lyosha. I'm finished for today. I'm going home.`);
}

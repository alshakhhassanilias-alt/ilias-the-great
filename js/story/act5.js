// Act V. The Garden Ring, with three endings
import { FETCH } from './extra.js';
const out = f => !!f.end;
export const ACT5 = [
{ id: 'onair', name: 'On Air', ru: 'В эфире', ch: 'Act V · The Garden Ring', at: 'studio', pay: 0, call: `
dasha: I'm going live tonight. All of it. Lyosha's tape, Morozova's recording, the names. I just need twenty minutes, and nobody breaking my door down. Know anyone?`, stages: [
  { at: 'studio', hour: 21, weather: 'clear', run: async m => { await m.enter('studio', 'Go up to Dasha', Q => { m.sitIn(Q, 'dasha'); if (m.flags.rustam === 'spared') m.into(Q, 'rustam', 2.4, 4.6, 3); }); await m.scene(`
dasha: Sit. Say something into this.
misha: What do I say?
dasha: Your name, and what you do.
misha: Misha Orlov. I drive a taxi.
dasha: Perfect. Don't change anything.`); if (m.flags.rustam === 'spared') await m.scene(`
rustam: I'm ready.
dasha: Are you sure about this?
rustam: No.
rustam: My name is Rustam Alimov. On the ninth of October, I was paid to kill a man on a bridge. His name was Alexei Orlov. He was twenty-eight. I want to say his name first.`); await m.scene(`
dasha: Three, two... Good evening, everyone. This is Dasha. I'm going to read you some names. If you hear yours, you're not alone.
dasha: Misha, there's three jeeps outside.
misha: Keep reading. I've got this.`); m.free(); } },
  { at: 'studio', run: async m => { m.P.has.ak = 1; if (m.P.ammo.ak[1] < 120) m.gun('ak', 120); m.P.kits = Math.max(m.P.kits || 0, 1); m.arm('ak'); const c = m.at('studio', 9, 0), S = [m.spots(c[0], c[1], 5, 14, 34), m.spots(c[0], c[1], 6, 16, 38), m.spots(c[0], c[1], 7, 16, 40)]; const t = m.cast('tamaz', ...m.at('studio', 3, 2)); t.team = 'ally'; t.hp = 700; if (!t.gun) m.A.arm(t, 'ak'); m.failIf(() => Math.hypot(m.P.x - c[0], m.P.z - c[1]) > 110 && 'You left Dasha alone'); await m.waves(3, S, { gun: 'pistol', hp: 80, text: 'Hold the street until the broadcast ends', line: [`
dasha: Aleksandra Pavlova. A hundred and ten thousand, for a wheelchair. Viktor Sokol. Sixty thousand, for a funeral.`, `
dasha: Two hundred thousand people are listening right now. Two hundred thousand!
tamaz: Nobody's getting past me! Tell them hi from Tamaz!`, `
dasha: Kostya. Nineteen years old. A phone, a scooter, and a girl. We never found out his last name. So we gave him one. Kostya Orlov.`] }); await m.say(`
dasha: Alexei Orlov. He borrowed money for his mother's surgery. He tried to help everybody else on this list. They killed him for it.
dasha: That's everyone I had time for. If you're still up, turn a light on. Goodnight.`); await m.wait(1.5); await m.say(`
tamaz: Misha. Look at the windows.
misha: They're turning their lights on. The whole street.
misha: Lyosha, are you seeing this?`); } } ] },

{ id: 'laps', name: 'Nine Laps', ru: 'Девять кругов', ch: 'Act V · The Garden Ring', at: 'studio', pay: 0, call: `
tamaz: Hey. I found something else on that tape, right at the start. It's only four minutes. You should hear it on your own.`, stages: [
  { at: 'studio', hour: 23.9, weather: 'clear', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); await m.say(`
misha: The night of the ninth. He's driving. I can hear that broken seat.
misha: Okay. I'll ride with you.`); await m.black(async () => { const v = m.P.veh; m.P.veh = null; m.P.a.seat = null; m.audio.engineOff(); if (v) m.A.dropCar(v); m.T.taxi = null; m.P.place(2112, 1108, 0); }); } },
  { at: [2112, 1108], hour: 0.2, weather: 'clear', run: async m => { m.g.r.sepia = .35; m.be('lyosha'); m.g.police.off = 1; const p = m.ringway([[2110, 1158], [1740, 1592], [1349, 2015], [809, 2267], [-45, 2324], [-1213, 1922]]), v = m.car('volga', p[0][0], p[0][1], { exact: 1, yaw: Math.atan2(p[3][1] - p[0][1], p[3][0] - p[0][0]), paint: [.2, .24, .22], dirt: .2 }); v.story = 1; await m.getIn(v, 'Get in the Volga'); const ff = m.failIf(() => v.hp < .1 && 'Lyosha would never have done that to her'); let km = 9103.52, lx = v.x, lz = v.z, done = 0; const show = () => { const n = String(Math.floor(km * 10)).padStart(6, '0'); return n.slice(0, 5) + ' ' + n[5]; }; const f = () => { const d = Math.hypot(v.x - lx, v.z - lz); lx = v.x; lz = v.z; if (d < 12) km += d / 1000; const left = 9106.4 - km; m.T.meter(`Odometer ${show()}`, 1 - left / 2.9, left < .25); if (km >= 9106.5) { m.T.lost('It went past the number. Nine more laps, Lyosha'); return false; } return !done; }; m.task(f); m.mark(...p[p.length - 1], { r: 1, car: 1 }); m.T.needH = v; m.T.objective('Drive round the Ring. Stop when the odometer says 09106 4'); const t = m.bg(`
lyosha: One, two. Is it on? Okay. Lap nine, and I've eaten both sandwiches.
lyosha: Good evening, Dispatcher!
vera: You've driven past the same camera eight times, Nine. Are you lost?
lyosha: Nope. I just need three more kilometres.
vera: I'm not going to ask.
lyosha: Good. If I told you, you'd be in trouble too.
vera: It's quiet tonight. Whistle something.`); t.then(() => m.audio.whistle(), () => { }); m.bg_ = 1; const t2 = t.then(async () => { await m.wait(9); await m.say(`
lyosha: You want to hear a joke? A bear gets into a taxi.
vera: [chuckle] Okay.
lyosha: The driver says, where to? The bear says, I don't know, I've been asleep. What month is it? The driver says, October. So the bear says, oh no. Just take me home.
vera: And?
lyosha: And that's it! He takes him home!
vera: That's not a joke.
lyosha: That's what my brother says! He always goes, "But who pays?" [laugh]
vera: Who does?
lyosha: Nobody! That's the point! He just takes him home!
vera: That's not funny, Nine. It's nice, though.`); }); let told = 0; t2.then(() => told = 1, () => told = 1); await m.until(() => { const q = Math.floor(km * 10 + 1e-6); return q === 91064 && Math.hypot(v.vx, v.vz) < .8; }); done = 1; m.T.needH = null; m.unfail(ff); m.T.objective(null); m.T.meter('Odometer 09106 4', 1); m.audio.click(); if (!told) await m.until(() => told); await m.say(`
lyosha: Yes! Look at that! Zero nine, one zero, six four! Oh, you beautiful piece of junk!
lyosha: Now I just pull the cable out... there. Got it.`); m.T.meter(null); m.audio.ring(); await m.wait(1.6); await m.say(`
vera: Nine. There's one more. It just came in. Ustinsky Bridge.
lyosha: At one in the morning?
vera: It's not on my list. Somebody wrote it in by hand.
lyosha: It's fine. It's on my way home.
vera: Alyosha.
lyosha: Hey, you're not supposed to know my name.
vera: I know. Just be careful, okay?
lyosha: I'm always careful! Ask my brother! No, wait. Don't ask my brother.`); await m.view([v.x - 9 * Math.cos(v.yaw), v.y + 2.2, v.z - 9 * Math.sin(v.yaw)], [v.x + 12 * Math.cos(v.yaw), v.y + 1, v.z + 12 * Math.sin(v.yaw)], 4.5, .8, { stay: 1 }); await m.black(async () => { m.endScene(); m.g.r.sepia = 0; m.be(null); m.P.veh = null; m.P.a.seat = null; m.audio.engineOff(); m.A.dropCar(v); const w = m.W('home'); m.P.place(w.x + w.nx * 2, w.z + w.nz * 2, 0); m.hour(4.6); }); } },
  { at: 'home', hour: 4.6, weather: 'fog', run: async m => { m.g.r.sepia = 0; m.be(null); await m.wait(1.5); await m.say(`
misha: He just takes him home.
misha: [sniff] Okay. I get it, Lyosha. It took me a year. But I get it.`); await m.wait(1.5); } } ] },

{ id: 'price', name: 'The Price', ru: 'Цена', ch: 'Act V · The Garden Ring', at: 'home', pay: 0, call: `
misha: Three missed calls. Savin, Morozova, Vera. It's not even seven.`, stages: [
  { at: 'home', hour: 5.4, weather: 'fog', run: async m => { const Q = await m.enter('home', 'Go up to your flat and answer the calls', () => { }); const b = m.inR(Q, 0, 3.6); await m.use(b[0], b[1], 'Put the phone on the table', 'Answer the calls', { r: 2 }); await m.say(`
gleb: Mikhail. I listened to the whole thing. You burned my paper, you took my people. I'm not even angry. I'm sixty-four, and I'm tired.
gleb: So here's my last offer. Bring me the phone, and I'll retire. You take my chair. You could let people off, if you wanted to. One at a time. Think how much good you could do.`, { phone: 1 }); await m.say(`
morozova: Orlov, I've got a warrant. Bring me the phone and the code, and I'll put him in a cell tonight. The trial could take years, and people will still owe until it's over. But it'll be real, and it'll have your brother's name on it.`, { phone: 1 }); await m.say(m.flags.veraOut ? `
vera: Hi. Your mother's teaching me to bake. I'm terrible at it. [laugh] I love it.
vera: Listen, it's up to you. I won't tell you what to do. But if you press that button, you need a signal he can't cut off. The mast at Lubyanka. He'll come after you, Misha. He'll come himself.` : `
vera: Hi. I'm still in here. They took my chair away, but they forgot about the microphone.
vera: It's up to you. I won't tell you what to do. But if you press that button, you need a signal he can't cut off. The mast at Lubyanka. He'll come after you himself. And then nobody will be watching my door.`, { phone: 1 }); await m.say(`
misha: Forty-one thousand people, in my left pocket. Okay. Think.`); const q = await m.ask('What do you do with the book? This decides how the story ends', ['Press the button. Everybody goes free', 'Give it to Morozova. He goes on trial', 'Give it to Savin. Take the chair']); m.flags.end = ['zero', 'witness', 'seat'][q]; await m.say(['misha: Nobody will ever know who to thank. All right, Lyosha. Let\'s go for a drive.', 'misha: I want his name said out loud, in a room where everybody has to stand up.', 'misha: One at a time. I\'d forgive them one at a time.'][q]); m.free(); } } ] },

{ id: 'zero', name: 'Zero', ru: 'Обнуление', ch: 'Act V · The Garden Ring', at: 'home', when: f => f.end === 'zero', pay: 0, call: `
vera: Good morning, Nine. You've got one job today.`, stages: [
  { at: 'home', hour: 5.8, weather: 'fog', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); const H = m.hunters(2, { gun: 'pistol', d: 110, lim: 31 }); m.bg(`
vera: Two cars, right behind you. Stay on the Ring, you'll have more room.
misha: What's my number today, Dispatcher?
vera: You don't have one. Just drive, Misha.`, { phone: 1 }); await m.shake(H, 'Get rid of the escort', { t: 7, d: 140, min: 30 }); await m.go('lawyer', 'Drive to the mast at Lubyanka', { car: 1, r: 18 }); } },
  { at: 'lawyer', run: async m => { m.P.has.ak = 1; if (m.P.ammo.ak[1] < 120) m.gun('ak', 120); const w = m.at('lawyer', 5, 0); await m.use(w[0], w[1], 'Connect the phone to the mast', 'Enter the number', { r: 2.2 }); await m.say(`
misha: Zero nine. One zero. Six four.
misha: Here we go.
vera: It's wiping them. It needs three minutes. Don't let anyone near that phone.`); let k = 0; const S = m.spots(w[0], w[1], 12, 14, 36), L = []; let n = 0, tm = 0; m.failIf(() => Math.hypot(m.P.x - w[0], m.P.z - w[1]) > 70 && 'You left the phone behind'); m.T.objective('Defend the phone while the debts are wiped'); m.bg(`
vera: Four thousand! The florist's free!
vera: Eleven thousand. The tailor. All those buttons, gone!
vera: Nineteen. That's the widow, from flat forty.
vera: Twenty-six. Oh. That's me. [laugh] It says zero. Misha, it says zero!
vera: Thirty-three. Captain Morozova. Her mortgage.
vera: Forty thousand. Kostya. I left him till last.`, { phone: 1, gap: 10 }); let away = null; await m.until(dt => { k += dt / 150; tm -= dt; m.T.meter('Debts wiped', k); const D = Math.hypot(m.P.x - w[0], m.P.z - w[1]); if (!away && D > 34) { away = m.mark(w[0], w[1], { r: 2 }); m.T.objective('Go back to the phone'); } else if (away && D < 24) { m.unmark(away); away = null; m.T.objective('Defend the phone while the debts are wiped'); } const live = L.filter(a => !a.killed).length; if (tm < 0 && live < 5 && n < 16) { tm = 9; const F = m.foes([S[n % S.length], S[(n + 5) % S.length]], { gun: n > 7 ? 'ak' : 'pistol', hp: 80, acc: 1.5 }); n += 2; m.alarm(F); L.push(...F); } return k >= 1; }); if (away) m.unmark(away); m.T.meter(null); m.T.objective(null); for (const a of L) if (!a.killed) m.A.letGo(a); await m.say(`
vera: That's it. That's all of them. Everybody's at zero. Misha, you did it.
misha: What time is it?
vera: Six forty.`); } },
  { at: 'lawyer', car: 1, run: async m => { m.audio.ring(); await m.wait(1); await m.say(`
gleb: Do you know what you've done? They'll be in debt again by summer!
misha: Maybe. But not to you.
gleb: I'm right behind you, Mikhail. I came myself this time.`, { phone: 1 }); const p = m.A.behind(70) || m.A.road(m.P.x + 80, m.P.z), v = m.car('super', p.x, p.z, { exact: 1, yaw: p.yaw, paint: [.45, .44, .4], hp: 1.4 }); m.aboardIn(v, 'gleb', 0); await m.anyCar('Get in a car'); await m.finale(v); } } ] },

{ id: 'witness', name: 'The Witness', ru: 'Свидетель', ch: 'Act V · The Garden Ring', at: 'home', when: f => f.end === 'witness', pay: 0, call: `
morozova: Come straight to me. Don't stop for anything. I'll have the door open.`, stages: [
  { at: 'home', hour: 5.8, weather: 'fog', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); const H = m.hunters(3, { gun: 'pistol', d: 90, lim: 33, acc: 1.5 }); m.bg(`
morozova: Where are you?
misha: On the Ring! I've got three cars on me!
morozova: I've got eleven officers here. Yesterday I had two. They heard the broadcast, and they just turned up. Get here in one piece!`, { phone: 1 }); await m.shake(H, 'Get rid of the escort', { t: 7, d: 150, min: 45 }); await m.go('police', 'Bring the book to Captain Morozova', { car: 1, r: 18 }); } },
  { at: 'police', run: async m => { m.P.has.ak = 1; if (m.P.ammo.ak[1] < 120) m.gun('ak', 120); const c = m.at('police', 9, 0), a = m.cast('morozova', ...m.at('police', 2.5, 2)); a.team = 'ally'; a.hp = 600; if (!a.gun) m.A.arm(a, 'pistol'); m.arm('ak'); m.bg(`morozova: They're attacking a police station. In broad daylight! Get behind something!`); await m.waves(3, [m.spots(c[0], c[1], 5, 14, 32), m.spots(c[0], c[1], 6, 14, 34), m.spots(c[0], c[1], 7, 16, 38)], { gun: 'pistol', hp: 85, text: 'Defend the police station' }); await m.scene(`
morozova: Okay. In front of the camera. Tell me what this is.
misha: It's a list of everybody Savin owns. My brother died for it. The code's zero nine, one zero, six four.
morozova: Received, six forty a.m., Captain Morozova. It's in the system. My God, it's actually in the system.
morozova: He's running! Grey car, on the Ring! I've got nobody who can catch him!
misha: Yeah, you do.`); } },
  { at: 'police', car: 1, run: async m => { const p = m.A.behind(-60) || m.A.road(m.P.x + 120, m.P.z), q = m.A.road(m.P.x + 120, m.P.z + 40) || p, v = m.car('super', q.x, q.z, { exact: 1, yaw: q.yaw, paint: [.45, .44, .4], hp: 1.4 }); m.aboardIn(v, 'gleb', 0); await m.anyCar('Get in a car'); await m.finale(v); } } ] },

{ id: 'seat', name: 'The Chair', ru: 'Кресло', ch: 'Act V · The Garden Ring', at: 'home', when: f => f.end === 'seat', pay: 5000000, call: `
gleb: I knew you'd come. You're not greedy. You just want to fix things.`, stages: [
  { at: 'home', hour: 5.8, weather: 'fog', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); m.bg(`
dasha: Misha, where are you going? That's the wrong way.
misha: I can fix it from the inside.
dasha: That's what Savin said. In ninety-eight. I've got the tape. Misha, please. Turn round.`, { phone: 1 }); await m.go('pent', 'Drive to Savin\'s apartment', { car: 1, r: 16 }); } },
  { at: 'pent', run: async m => { const c = m.at('pent', 10, 0); m.P.has.ak = 1; if (m.P.ammo.ak[1] < 120) m.gun('ak', 120); m.bg(`gleb: Lang's here, with his men. He wants his money, or he wants me. Show me I picked the right man.`, { phone: 1 }); await m.waves(2, [m.spots(c[0], c[1], 5, 8, 26), m.spots(c[0], c[1], 7, 12, 34)], { gun: 'ak', hp: 85, up: [.3, .3, .33, .9], text: 'Clear Lang\'s men from the entrance', acc: 1.5 }); await m.enter('pent', 'Go up to Savin', Q => { m.into(Q, 'gleb', 0, 4, 0); }); await m.scene(`
gleb: Sit down. No, not there. That's your chair now.
misha: It's comfortable.
gleb: I know. That's the trouble with it.
misha: Zero nine, one zero, six four.
gleb: There they are. All of them. Scroll down. Do you feel that?
misha: Yeah.
gleb: The phone's going to ring now. Just say good evening. You'll see. It's easy.`); m.audio.ring(); await m.wait(2); await m.say(`
vera: Good evening. This is the Dispatcher. Who's this?
misha: It's me.
misha: Tell the tailor he's got until Thursday.
vera: Yes, sir.
vera: I thought you were different.`, { phone: 1 }); m.free(); } } ] },

{ id: 'epilogue', name: 'Night Shift', ru: 'Ночная смена', ch: 'Epilogue', at: 'home', when: out, pay: 640, call: `
tamaz: Misha! Are you up? It's snowing! Everybody needs a cab! Come on, come on!`, stages: [
  { at: 'home', hour: 22, weather: 'snow', run: async m => { const E = m.flags.end; if (E === 'seat') { const v = m.car('gwagon', m.W('home').x + 6, m.W('home').z, { kerb: 1, paint: [.02, .02, .025] }); await m.getIn(v, 'Your car is waiting'); } else await m.getIn(m.taxi(), 'Get in your taxi'); if (E !== 'seat') { m.bg(m.flags.rustam === 'spared' ? `
radio: Former guard Rustam Alimov was sentenced this morning, after nine days on the witness stand. He asked to read out ten names before they took him away. The judge let him finish.` : `
radio: Heavy snow on the Ring tonight, folks, so take it slow. We're with you until six.`); m.cast('vera', ...m.at('books', 3, 0)); await m.go('books', 'A passenger is waiting on the Arbat', { car: 1, r: 14 }); await m.ride('vera', 'Stop next to the passenger'); await m.drive('mama', 'Drive the passenger to Taganskaya', `
misha: Good evening. Where to?
vera: You know where. She made honey cake. I made one too, but we're not going to talk about it.
misha: [chuckle] How are your students?
vera: Terrible. I love them. Nineteen kids, and not one of them has a number.
misha: Tamaz is on Dasha's podcast now. He's done four episodes, and he's still on his first marriage.
vera: How's Vika?
misha: Tired. Kostya's got two teeth.
vera: [laugh] He'd like that. The other Kostya.
misha: Yeah. He would.
vera: Nina and Arkady sent me a photo. They bought a kitchen. Can you believe that?
misha: Did they borrow for it?
vera: I asked! They saved up!
misha: I'm taking a week off in June.
vera: You? What are you going to do?
misha: Drive to the sea. All of us. Tamaz has already bought the watermelon.
vera: It's December, Misha.
misha: I told him that. Kostya wanted to know if it's really salty. I said I'd drive.
vera: [sniff] I'll bring the sandwiches.
vera: Do you miss him?
misha: Every day. But I sleep now.
vera: You're quiet tonight. Are you sad?
misha: No. I'm just driving. Put your belt on.`, { r: 14 }); m.ditch('vera'); await m.say(`
vera: Five stars, Nine.
misha: Misha.
vera: [chuckle] Misha.`); m.leave('vera', m.W('mama').x, m.W('mama').z); } else { m.bg(`
radio: Police still have no leads on the missing podcaster known as Dasha. And it's heavy snow on the Ring tonight.`); await m.go('koltso', 'Drive to your office', { car: 1, r: 14 }); await m.enter('koltso', 'Go up to your office', Q => { m.into(Q, 'thug', 2.6, 4.4, 3); }); await m.scene(`
thug: There's a new guy downstairs, sir. He found a phone in his taxi. He keeps asking about his sister.
misha: What's he like?
thug: Quiet. Polite. He drives well.
misha: Give him some tea.
misha: Tell him he can sit down.`); if (m.flags.viktor) await m.scene(m.flags.viktor === 'empty' ? `
thug: And there's an old man at the door, sir. He's looking for his brother.
misha: Give him the address by the sea. And get him a car.
thug: Yes, sir.` : `
thug: And there's an old man at the door, sir, with an envelope. He says it's the twentieth.
misha: Tell him it's been paid.
thug: I did, sir. He won't leave. He wants to know if you've eaten.`); m.free(); } await m.wait(1.5); } } ] },
];

// the last chase, shared by two of the endings
export async function FINALE(m, v) {
  const zero = m.flags.end === 'zero'; m.bg(zero ? `
gleb: I built all of this from nothing, Mikhail! From one tow truck!
misha: You should've kept the truck!
gleb: I was going to give it to you!
misha: I never wanted it!` : `
gleb: They'll never convict me! I'll be home for dinner!
misha: Then eat quick!
gleb: I would've given it all to you!
misha: You did! It's evidence!`, { phone: 1 });
  await m.chase(v, 'Chase Savin round the Garden Ring and stop him', { lim: 29, hp: 1.3, d: 320 }); const g = m.cast('gleb'); m.A.unseat(g); g.team = 'npc'; g.hp = 999; m.A.stand(g); await m.go([g.x, g.z], 'Get out and walk to Savin', { r: 3, foot: 1 });
  if (zero) await m.scene(`
gleb: [cough] The Ring. Of course.
misha: Get out of the car.
gleb: Are you going to shoot me?
misha: No. You're going to walk home.
gleb: I've got nothing. You left me with nothing.
misha: Yeah. That's what it feels like.
gleb: So what do I do now?
misha: I don't know. Get a job.`).then(() => m.flags.viktor === 'empty' && FETCH(m, g)); else { m.cast('morozova', g.x + 2, g.z + 1.4); await m.scene(`
morozova: Gleb Savin. Sit down.
gleb: You signed that report, Captain. You said he fell asleep.
morozova: I did. That's page one. I'm starting with me.
gleb: And what do you get out of this, Mikhail?
misha: My brother's name, on the right piece of paper.
morozova: Alexei Orlov. I'll read it out myself.`); if (m.flags.viktor === 'empty') { m.cast('viktor', g.x - 1.6, g.z + 2.2); await m.scene(`
viktor: Captain. Can I go with him?
morozova: Are you family?
viktor: I'm his driver.
gleb: Vitya. You didn't bring the envelope.
viktor: No. I brought you a coat. It's cold out.`); } }
  await m.wait(1); await m.say(`misha: It's six forty, Lyosha. I'm done for today. I'm going home.`);
}

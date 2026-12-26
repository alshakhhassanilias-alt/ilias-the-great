// Two chapters that were added later: the night when Room 12 lies, and the man who was in debt before Number One
import { desk, tow } from './games.js';
const wrongWay = m => m.T.lost('You sent them to the right address');
export const SWITCH = { id: 'switch', name: 'Subjunctive', ru: 'Сослагательное наклонение', ch: 'Act IV · The Twelve', at: 'garage2', pay: 0, call: `
vera: Misha, Savin's got six cars out tonight. He's got all our names, but no addresses. So he's going to call Room 12 and ask.
misha: And what's Room 12 going to say?
vera: Depends who picks up.`, stages: [
  { at: 'garage2', hour: 21.4, weather: 'cloudy', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); await m.drive('dispatch', 'Drive to the building with Room 12', m.flags.veraOut ? `
misha: They've got someone else in your chair now.
vera: A boy. Igor. I called him this morning and told him he sounded sick. He went home.
misha: You're not going back in there, Vera.
vera: I don't have to. I'm in your mother's kitchen. But there's a grey box on the wall outside Room 12. If you switch one plug, his calls come to me.
misha: What if they know your voice?
vera: They've heard it every day for six years. Nobody's ever noticed.
misha: And then what do I do?
vera: Wait downstairs, with the engine running.` : `
vera: There's a recorder in a grey box, on the wall outside my room. It hears everything I say. Can you unplug it?
misha: And then what?
vera: Then I send his cars wherever I want.
misha: Come with me instead. I can be there in ten minutes.
vera: If nobody answers, they'll find everyone by morning.
misha: Okay. Then I'll be downstairs, with the engine running.
vera: If I say it's going to be a clear night, it means they've got me. Then you drive away.
misha: No.
vera: [sigh] I thought you'd say that.`, { r: 34, phone: 1 }); } },
  { at: 'dispatch', run: async m => { await m.out('Get out quietly'); const w = m.W('dispatch'), c = m.at('dispatch', 7, 0), S = m.spots(c[0], c[1], 3, 4, 15), L = S.map(([x, z]) => { const a = m.A.add('security-male-01', x, z, m.R() * 6, { team: 'foe', near: 1, hp: 70, gun: 'pistol' }); a.alert = 0; a.quiet = 1; a.gun.hide = 1; m.blip(a, '#ff4d2e'); a.path = [[x, z], ...m.spots(c[0], c[1], 2, 4, 17)]; return a; }); const stop = m.sneak(L, { d: 10, cb: () => { m.alarm(L); m.bg(`guard: It's the taxi driver! Call the boss!`); } }); const p = [w.x + w.nx * .9 - w.nz * 3, w.z + w.nz * .9 + w.nx * 3]; await m.use(p[0], p[1], 'Get to the grey box on the wall, without being seen', 'Open the box', { r: 2 }); m.audio.click(); await m.wait(.8); await m.say(m.flags.veraOut ? `
misha: Vera, there's about forty plugs in here.
vera: Third from the left. It's got nail polish on it. I got bored once.
misha: Okay. Out, and in.
vera: It's ringing! Turn the radio down, please, it's work!` : `
misha: There's about forty plugs in here.
vera: Third from the left. It's got nail polish on it. I got bored once.
misha: Got it. It's out.
vera: Okay. Go sit in the car. Here we go.`, { phone: 1 }); stop(); for (const a of L) if (!a.killed) m.A.remove(a); await m.wait(.5); } },
  { at: 'dispatch', run: async m => { // the switchboard: remember who is where, send the cars where nobody is, and keep the story straight
    const out = m.flags.veraOut; let Q; await m.black(async () => { if (m.P.veh) { m.P.veh = null; m.P.a.seat = null; m.audio.engineOff(); } Q = await m.room(out ? 'mama' : 'dispatch', { in: [0, 2, 0] }); Q.locked = 1; if (out) m.into(Q, 'mama', 1.4, 4.4, 3); }); const D = desk(m, Q); try { await m.say(out ? `
mama: Is that your work voice?
vera: Yes.
mama: It's very good. I'd do what it says.
vera: Good evening, this is the Dispatcher. Go ahead.` : `
vera: Okay. Sit up straight. Nobody's listening. Just the people who want us dead.
vera: Good evening, this is the Dispatcher. Go ahead.`); m.T.big('Room 12', 'Never say where they really are. Never say what he can check. And remember what you\'ve said');
      const Z = [
        [`thug: Car one. We're looking for the old guy with the books. Where's he sleeping?`, [['At the Lenin Library, in reading room three', 0, `
vera: The Lenin Library. Reading room three.
thug: It's closed at night.
vera: That's why nobody's found him.`], ['At warehouse one, on the northern side', 1, `
thug: Warehouse one burned down. I was there.
vera: Right. Sorry, one moment. Try the Lenin Library, reading room three.
thug: You're not very good at this, are you?`], ['Above the bookshop, on the Arbat', 2, `thug: The Arbat? We're two minutes away. Thanks, love.`]]],
        [`thug2: Car two. We need the florist and the tailor. Both of them.`, [['On the train to Kaliningrad, platform four', 0, `
vera: They're on the night train to Kaliningrad. Platform four.
thug2: What, together?
vera: One cabin.
thug2: [chuckle] Good for him.`], ['At the tailor\'s, near Tverskaya', 1, `
thug2: We burned that place. Nobody's there.
vera: You're right, sorry, that's the old list. They've got train tickets. Kaliningrad, platform four.`], ['At the flower shop. The light\'s on', 2, `thug2: They went back there? Unbelievable. We'll be there in ten.`]]],
        [`guard: Car three. Number Two, the old lady with the cards. Where is she?`, [['It\'s women\'s night at the Sandunov baths', 0, `
vera: She's at the Sandunov baths. It's women only tonight.
guard: So we can't go in?
vera: You'll have to wait outside.
guard: How long's she going to be?
vera: She's seventy-four. All night.`], ['She\'s at her card table, on Basmannaya', 1, `
guard: We've been sitting there since Monday. She's not there, and I lost my boots at cards.
vera: Sorry about your boots. Try the Sandunov baths. It's women only tonight.`], ['She\'s in a garage, on the southern part of the Ring', 2, `guard: Which garage? Oh wait, I know it. The one with the old Moskvich.`]]],
        [`thug: Car one. There's nobody in this library. Which room did you say?`, [['Reading room three', 0, `
vera: Three. Third floor, on the left.
thug: That's what I told him! I told him she said three!`], ['Reading room two', 1, `
thug: You said three.
vera: I said near three.
thug: No, you didn't.`], ['Reading room nine', 1, `
thug: You said three. I wrote it down.
vera: Then it's three. Sorry, it's been a long night.`]]],
        [out ? `
gleb: Good evening, Dispatcher. You're new.
vera: Yes, sir.
gleb: You sound just like the last one.` : `
gleb: Good evening, Dispatcher.
vera: Good evening, Mr Savin.
gleb: You sound different tonight.`, out ? [['They choose us by ear, Gleb Arkadyevich', 0, `
gleb: Do they? I suppose they do. I've never met any of you.
vera: No, sir. You haven't.`], ['I\'m her sister', 1, `
gleb: She doesn't have a sister. I've read her file.
vera: It was a joke, sir.
gleb: Don't make jokes.`], ['Perhaps you\'ve got only one kind of ear', 1, `
gleb: What did you say?
vera: I said it must be the line, sir.`]] : [['It\'s the damp, Gleb Arkadyevich. Four degrees', 0, `
gleb: Yes. I feel it too. It's my knees.
vera: You should get some rest, sir.`], ['I\'ve been thinking', 1, `
gleb: I don't pay you to think.
vera: No, sir.`], ['Do I? In what way?', 1, `
gleb: You don't usually ask me questions.
vera: No, sir. Sorry.`]], `
gleb: Read me the weather.
vera: Four degrees. Fog towards morning, heavy by the river.
gleb: My brother always listened to it. He'd sit there with his soup, and nobody could talk till it was over.
vera: Why?
gleb: He was a driver. He was listening for ice. Anyway. Carry on.`],
        [`thug2: Car two. Next one's the truck driver. Arkady something.`, [['In Tula, at his aunt\'s. A house with a green fence', 0, `
vera: He's in Tula, at his aunt's. It's a house with a green fence.
thug2: They've all got green fences in Tula!
vera: Then you'd better get started.`], ['On the Ring, in his lorry', 1, `
thug2: We've got his truck here in the yard. He's not in it.
vera: Oh. Then try his aunt's, in Tula. It's a house with a green fence.`], ['On the back seat of a Moskvich, holding hands', 2, `thug2: A Moskvich? I only know one garage with a Moskvich!`]]],
        [`guard: Car three. Car two says they're meeting some train. Which train?`, [['Kaliningrad, platform four', 0, `
vera: Kaliningrad. Platform four.
guard: Got it. He bought them chocolates, the idiot.`], ['Kaliningrad, platform six', 1, `
guard: He told me four.
vera: Yes, four. It leaves at six. Sorry.`], ['Riga, platform four', 1, `
guard: He said Kaliningrad.
vera: It stops in Riga.
guard: Does it?
vera: It does tonight.`]]],
        [`thug: Car one. We need the taxi driver's mother. The one who drove a trolleybus.`, [['At a sanatorium in Kislovodsk, for three weeks', 0, `
vera: She's away. Kislovodsk. It's a health spa, for her knees.` + (out ? `
mama: Oh, I've always wanted to go there!
vera: Shh!
thug: Who's that?
vera: The radio.` : `
thug: My mum went there. With the mud baths?
vera: With the mud baths.`)], ['She died at Easter', 1, (out ? `
mama: Did she?
vera: Shh!` : '') + `
thug: No she didn't. She called into a radio show on Sunday. She was yelling about bus lanes.
vera: Oh. Then she's better. She's in Kislovodsk. The health spa.`], ['At home, on Taganskaya. She\'s got a cat', 2, `thug: Taganskaya. Okay. We'll be nice. We'll bring a cake.`]]],
        [`
gleb: Six cars, and six empty rooms. Where would you send them, Dispatcher? If you were me?`, [['To the Garden Ring. He always comes back to it', 0, `
vera: He's a taxi driver, sir. He always ends up back on the Ring. I'd put all six cars on it, nice and slow, and check every taxi.
gleb: There are thirty thousand taxis.
vera: Yes, sir. It might take a while.
gleb: Which way round?
vera: Clockwise.
gleb: Hm. All right. Do it.`], ['Home, Gleb Arkadyevich. It\'s late', 1, `
gleb: Home? Whose side are you on?
vera: Yours, sir. Then the Garden Ring. All six, clockwise.`], ['To the garages. I\'d look into every one', 2, `gleb: Yes. So would I. Every garage, one by one.`]]],
      ]; let s = 0; for (const [q, L, more] of Z) { D.next(); m.audio.ring(); await m.wait(1.1); await m.say(q, { phone: 1 }); const O = [0, 1, 2].map(i => [m.R(), i]).sort((a, b) => a[0] - b[0]).map(q => q[1]); m.T.right = O.indexOf(0); const late = D.clock(15), a = L[O[await m.ask('What does Room 12 say?', O.map(i => L[i][0]))]], slow = late(); m.T.right = undefined; if (slow) { s += .25; await m.say(`thug: Hello? Are you asleep over there?`, { phone: 1 }); } await m.say(a[2], { phone: 1 }); if (a[1] === 2) { await m.wait(.6); await m.say(`vera: No. No, wait, that's the old address! Car one? Car one!`); wrongWay(m); await m.wait(9); } if (a[1] === 1) s += .36; m.T.meter('Suspicion', s, s > .6); if (s >= 1) { await m.say(`gleb: Put the phone down, Dispatcher, and stay where you are. Someone's coming up to see you.`, { phone: 1 }); m.T.lost('Savin stopped believing Room 12'); await m.wait(9); } if (more) await m.say(more, { phone: 1 }); await m.wait(.5); }
      await m.say(`
vera: All cars, this is the Dispatcher. Go to the Garden Ring. Clockwise, thirty kilometres an hour. Keep going until I tell you to stop.
vera: [chuckle] I'm not going to tell them to stop.` + (out ? `
mama: Vera. Eat something.` : '')); } finally { D.end(); m.T.meter(null); } m.flags.lines = 1; await m.black(async () => { m.free(); Q.locked = 0; m.drop('mama'); const w = m.W('dispatch'); m.P.place(w.x + w.nx * 5, w.z + w.nz * 5, Math.atan2(w.nx, w.nz)); }); } },
  { at: 'dispatch', run: async m => { m.g.police.off = 1; const p = m.ringway([[-2264, 246], [-2150, -700], [-1900, -1200], [-1500, -1620]]); let i0 = 0, bd = 1e9; const w = m.W('dispatch'); p.forEach((q, i) => { const d = Math.hypot(q[0] - w.x, q[1] - w.z); if (d < bd) { bd = d; i0 = i; } }); const V = [], back = D => { let i = i0; while (i > 0) { const q = p[i], r = p[i - 1], L = Math.hypot(q[0] - r[0], q[1] - r[1]); if (L >= D) { const k = D / L; return [q[0] + (r[0] - q[0]) * k, q[1] + (r[1] - q[1]) * k, i]; } D -= L; i--; } return [...p[0], 1]; }; for (let k = 0; k < 6; k++) { const q = back(22 + k * 13), i = q[2] - 1, r = p[i + 1], v = m.car('gwagon', q[0], q[1], { exact: 1, yaw: Math.atan2(r[1] - q[1], r[0] - q[0]), paint: [.02, .02, .025] }); v.nohit = 1; v.ai = { k: 'path', p: p.slice(i + 1), lim: 7.5 }; m.crew(v, ['male-adult-08']); V.push(v); } const e = p[i0], n = p[Math.min(p.length - 1, i0 + 2)], h = Math.atan2(n[1] - e[1], n[0] - e[0]), y = m.g.world.ground(e[0], e[1], 1e9), at = [e[0] - Math.cos(h) * 16, y + 1, e[1] - Math.sin(h) * 16]; m.wait(8).then(() => m.say(m.flags.veraOut ? `
misha: They just went past me. Six of them, really slow. One of them's eating a sandwich.
vera: [laugh] They've got gas for seven hours. I checked.
misha: How do you feel?
vera: My hands are shaking. Your mother says I'm a very good liar.
misha: From her, that's a compliment.` : `
misha: They just went past me. Six of them, really slow. One of them's eating a sandwich.
vera: [laugh] They've got gas for seven hours. I checked.
misha: I'm still downstairs, you know.
vera: I know. I can hear your engine.
misha: How do you feel?
vera: Like I want to go to Kislovodsk.`, { phone: 1 })).then(() => V.said = 1, () => V.said = 1); const eye = [[9, 7, 1.5], [9, -7, 1.5], [14, 6, 1.7], [14, -6, 1.7], [5, 9, 1.6], [5, -9, 1.6], [16, 0, 3.4], [10, 0, 4.5]].map(([f, r, u]) => [e[0] + Math.cos(h) * f - Math.sin(h) * r, y + u, e[1] + Math.sin(h) * f + Math.cos(h) * r]), see = (p, q) => { const d = q.map((c, i) => c - p[i]), L = Math.hypot(...d); return m.g.world.ray(...p, d[0] / L, d[1] / L, d[2] / L, L) >= L - .5 && !m.T.byCar(p, q) && !m.T.byCar(q, p); }, end = [e[0] + Math.cos(h) * 14, y + 1, e[1] + Math.sin(h) * 14]; await m.view(eye.find(p => see(p, at) && see(p, end)) || eye[7], at, 14, .75, { at: end }); await m.until(() => V.said); for (const v of V) m.A.dropCar(v); m.g.police.off = 0; await m.say(`misha: Seven hours. That gets us to morning. Then I've got to find somewhere to hide everyone.`); } } ] };

export const FIRST = { id: 'first', name: 'First Customer', ru: 'Первый должник', ch: 'Act V · The Garden Ring', at: 'home', pay: 0, call: `
vera: Misha, there's a page before page one. I thought it was a mistake. It says, "Savin, Viktor. One engine, four hundred dollars. August, nineteen ninety-eight."
misha: Savin?
vera: Not our Savin. It's his brother. And he's still paying.`, stages: [
  { at: 'home', hour: 14.2, weather: 'cloudy', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); await m.drive([2478, -190], 'Drive to the garages behind Kursky station', `
misha: He's got a brother. He sat there pouring tea and talking about my family, and he never said a word about his.
misha: You'd know what to say to this guy, Lyosha. You'd just walk in and ask for a wrench.`, { r: 15 }); await m.out('Get out'); } },
  { at: 'viktor', run: async m => { m.cast('viktor', ...m.at('viktor', 3, 1)); await m.scene(`
viktor: If it's about the noise, it's the engine. If it's about the money, I pay on the twentieth.
misha: How long have you been paying him?
viktor: Since ninety-eight.
misha: And how much is left?
viktor: I never asked. He's my brother.
misha: You look like him.
viktor: He looks like me. I'm older. What do you want?
misha: I had a brother too. Yours had him killed.
viktor: Oh God. [sigh] Oh God.
viktor: Can you tow? There's a jeep broken down at the station, it's his people, and my back's finished. Drive for me. I'm going to see him after.`); const s = m.A.road(m.W('viktor').x + 10, m.W('viktor').z - 14, { kerb: 1 }), v = m.T.loaf = m.car('buhanka', s.x, s.z, { kerb: 1, paint: [.16, .24, .2], dirt: .55 }); await m.getIn(v, 'Get in the van'); m.aboardIn(v, 'viktor', 1); } },
  { at: 'viktor', car: 'buhanka', run: async m => { m.aboard('viktor'); m.T.loaf = m.P.veh; const s = m.A.road(2560, -560, { kerb: 1, r: 300 }), j = m.car('gwagon', s.x, s.z, { exact: 1, yaw: s.yaw, paint: [.02, .02, .025], dirt: .2 }); m.T.dead = j; j.noenter = 1; m.aboardIn(j, 'jeep', 0); m.aboardIn(j, 'jeep2', 1); await m.drive([s.x - Math.cos(s.yaw) * 4 + 0, s.z - Math.sin(s.yaw) * 4], 'Find the jeep that has broken down', `
viktor: He was a teacher, you know. Maths. In ninety-eight they paid him in butter. A whole month's pay, one pack of butter.
misha: And you?
viktor: I had a tow truck, and the engine died. He had four hundred dollars sewn into his coat. He gave me all of it. He said, let's just write it down, so we don't fight about it.
misha: And then what?
viktor: I was three days late.`, { r: 16 }); await m.say(`
jeep: Finally! We've been here an hour! Who's that driving?
viktor: My nephew. He's shy.
jeep: Hey! Shy guy!
viktor: Leave him alone. Where to?
jeep: The notary's, on the Boulevard. The boss is there. And be careful, it's not our jeep!`); await tow(m, m.P.veh, j, 'lawyer', 'Tow the jeep to the notary. Gently: the rope is older than you', [`
jeep2: Did you see the picture? That taxi driver? There's a million on him.
viktor: What does he look like?
jeep: I don't know. Like anybody. Thirty, tired, needs a haircut.
viktor: That's half the city.
jeep2: That's what I said!`, `
viktor: He came round on the fourth day, with that piece of paper. He was so polite. And he took the truck.
misha: He took your truck?
viktor: He couldn't even drive. He went round the corner in first gear. And all I could think was, he's going to be cold in that coat.`, `
viktor: He told me later, that was the night he worked it out. If you're polite, and you write it down, people pay.
misha: So you were the first one.
viktor: Somebody had to be.`]); await m.say(`
jeep: Nice driving, shy guy! What do we owe you?
viktor: Nothing. I'm going up there anyway.
jeep2: If he ever wants a job, tell him to call us!`); m.T.gents = [m.T.cast.jeep, m.T.cast.jeep2]; m.leave('jeep', m.W('lawyer').x, m.W('lawyer').z); m.leave('jeep2', m.W('lawyer').x, m.W('lawyer').z); } },
  { at: 'lawyer', run: async m => { let Q; const p = m.at('lawyer', 4, -1); if (!m.T.loaf || m.T.loaf.dead || !m.g.fleet.list.includes(m.T.loaf)) { const s = m.A.road(m.P.x, m.P.z, { kerb: 1 }); m.T.loaf = m.car('buhanka', s.x, s.z, { kerb: 1, paint: [.16, .24, .2], dirt: .55 }); } if (m.T.cast.viktor?.seat) m.ditch('viktor'); await m.out('Get out'); m.cast('viktor', ...p); await m.scene(`
viktor: I'll go up alone. He doesn't like people seeing me.
misha: Leave your phone on. In your pocket.
viktor: Why?
misha: I want to hear what he's like. When it's his own brother.`); m.A.go(m.T.cast.viktor, m.W('lawyer').x, m.W('lawyer').z); await m.wait(1.8); await m.black(async () => { { const L = m.T.loaf, w = m.W('lawyer'), k = L && m.A.road(w.x - w.nz * 16, w.z + w.nx * 16, { kerb: 1 }); if (k) { L.x = k.x; L.z = k.z; L.y = m.g.world.ground(k.x, k.z, 1e9); L.yaw = k.yaw; L.vx = L.vz = 0; L.first = 1; } } Q = await m.room('lawyer', { in: [-1.6, 1.2, 0] }); Q.quiet = 1; Q.locked = 1; for (const a of m.T.gents || []) if (a && !a.removed) m.A.remove(a); m.A.remove(m.T.cast.viktor); delete m.T.cast.viktor; m.sitIn(Q, 'gleb', 'staff'); m.into(Q, 'viktor', .4, Math.min(3.2, Q.dp - 2), 2); }); const g = m.T.cast.gleb, v = m.T.cast.viktor; m.A.face(v, g); await m.scene(`
gleb: You're late.
viktor: I was towing your guys.
gleb: Did they pay you?
viktor: No.
gleb: They should have. Sit down.
viktor: I'm all right standing. Here. It's all there.
gleb: Put it on the table. Have you eaten?
viktor: I had soup.
gleb: You always have soup.
viktor: I heard those names, Gleb. On the radio.
gleb: Nobody made them sign.
viktor: No. I signed, too.
gleb: That was different.
viktor: Was it? Same time next month?
gleb: I don't know if there'll be a next month, Vitya.
viktor: Then I'll come early.`, { away: 1, stay: 1 }); await m.black(async () => { m.endScene(); m.free(); Q.locked = 0; m.drop('gleb'); m.drop('viktor'); const w = m.W('lawyer'); m.P.place(w.x + w.nx * 5, w.z + w.nz * 5, Math.atan2(-w.nx, -w.nz)); }); } },
  { at: 'lawyer', run: async m => { m.cast('viktor', ...m.at('lawyer', 3, 0)); await m.scene(`
viktor: Did you hear all that?
misha: Yeah. Viktor, I've seen your page. There's a note on it, in his handwriting. It says, "He doesn't have to pay this back."
viktor: I know. I saw it on his desk, twenty years ago.
misha: You knew? You knew you didn't owe him anything?
viktor: He's got a guard on the door. If I don't bring an envelope, how do I get in?
misha: And he just takes it?
viktor: He takes it, and he asks me if I've eaten. If he said it was paid, he'd have to ask me why I came.`); const q = await m.ask('What do you say to him?', ['"Go without the envelope. Once. While he\'s still there."', '"Keep the envelope. It\'s the only door that you\'ve got."']); m.flags.viktor = q ? 'envelope' : 'empty'; await m.scene(q ? `
misha: Then keep paying. Some people don't even get that.
viktor: It's not a lot. For one cup of tea a month.
viktor: What about yours? What was he like?
misha: Loud. He whistled all the time. I was always telling him to shut up.
viktor: You'd pay to hear it now.
misha: Every month.` : `
misha: Mine called me that night, and I didn't see it. I was working. I'd give anything for five more minutes with him.
viktor: And what would I even say?
misha: I don't know. Say hi.
viktor: [chuckle] He still can't drive, you know. All those cars. If it goes wrong for him, he'll be standing in the road like a little kid.
misha: It's going to go wrong for him, Viktor. Soon.
viktor: Yeah. I know.`); m.leave('viktor'); await m.wait(1.2); await m.say(`misha: One engine. Four hundred dollars. And then forty-one thousand people.`); } } ] };

// what became of the choice, at the end of the last chase
export const FETCH = async (m, g) => { const s = m.A.behind?.(-40) || m.A.road(g.x + 30, g.z, { r: 200 }); if (!s) return; const v = m.car('buhanka', s.x, s.z, { exact: 1, yaw: s.yaw, paint: [.16, .24, .2], dirt: .55 }); m.aboardIn(v, 'viktor', 0); const t = m.spots(g.x, g.z, 1, 2, 4)[0] || [g.x + 2, g.z]; await m.wait(.4); await m.black(async () => { const r = m.A.road(g.x, g.z, { r: 60 }) || s; m.A.unseat(m.T.cast.viktor); v.x = r.x - Math.cos(r.yaw) * 7; v.z = r.z - Math.sin(r.yaw) * 7; v.yaw = r.yaw; v.y = m.g.world.ground(v.x, v.z, 1e9); v.vx = v.vz = 0; v.first = 1; const a = m.T.cast.viktor; a.x = t[0]; a.z = t[1]; a.team = 'npc'; m.A.stand(a); m.A.face(a, g); m.A.face(g, a); }); await m.scene(`
viktor: Gleb.
gleb: Vitya? It's not the twentieth.
viktor: No.
gleb: You didn't bring the envelope.
viktor: I brought the van. The heater works on one side.
gleb: What do I owe you?
viktor: Just get in, Gleb. You'll freeze.`); await m.wait(.6); await m.say(`misha: He just takes him home. You were right, Lyosha.`); };

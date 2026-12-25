// Two chapters that were added later: the night when Room 12 lies, and the man who was in debt before Number One
import { desk, tow } from './games.js';
const wrongWay = m => m.T.lost('You sent them to the right address');
export const SWITCH = { id: 'switch', name: 'Subjunctive', ru: 'Сослагательное наклонение', ch: 'Act IV · The Twelve', at: 'garage2', pay: 0, call: `
vera: Misha, Savin's sending out six cars tonight. He's got all twelve names, and he hasn't got one address. So he's going to ring Room 12, and ask.
misha: And what will Room 12 say?
vera: That depends on who's sitting in it.`, stages: [
  { at: 'garage2', hour: 21.4, weather: 'cloudy', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); await m.drive('dispatch', 'Drive to the building with Room 12', m.flags.veraOut ? `
misha: They've put somebody else in your chair.
vera: A boy. Igor. He reads out the weather as if it were his fault. I rang him this morning, and I told him that he had a cold.
misha: Had he?
vera: He has now. He's very suggestible.
misha: You got out of there, Vera. You're not going back in.
vera: No. I'm at your mother's kitchen table, with a telephone and a slice of cake. But there's a grey box on the wall outside Room 12. If somebody pulled out one plug and put in another, it would ring here.
misha: And if they know your voice?
vera: They've listened to it for six years. Nobody's ever asked whose it was.
misha: What do I do afterwards?
vera: You wait downstairs, with the engine running. It's what people do.
misha: That's my line.
vera: I know. I've been saving it.` : `
vera: There's a recorder in a grey box on the wall outside. It listens to everything that I say. I'd like to be alone tonight. Could you pull out the plug?
misha: And then?
vera: Then I'll read out some addresses. I've read them out for six years. It'd be nice to choose them for once.
misha: You could come down instead. I'd be at the door in ten minutes.
vera: And who'd answer? They'd find twelve people before the tea got cold.
misha: Then I'll wait downstairs. With the engine running.
vera: You promised me that once. You said that you were saying it like a taxi.
misha: I'm still saying it like a taxi.
vera: If something goes wrong, you'll hear it in the forecast. If I say that it's going to be a clear night, drive away.
misha: No.
vera: No. I thought not.`, { r: 34, phone: 1 }); } },
  { at: 'dispatch', run: async m => { await m.out('Get out quietly'); const w = m.W('dispatch'), c = m.at('dispatch', 7, 0), S = m.spots(c[0], c[1], 3, 4, 15), L = S.map(([x, z]) => { const a = m.A.add('security-male-01', x, z, m.R() * 6, { team: 'foe', near: 1, hp: 70, gun: 'pistol' }); a.alert = 0; a.quiet = 1; a.gun.hide = 1; m.blip(a, '#ff4d2e'); a.path = [[x, z], ...m.spots(c[0], c[1], 2, 4, 17)]; return a; }); const stop = m.sneak(L, { d: 10, cb: () => { m.alarm(L); m.bg(`guard: It's the taxi driver! Tell the boss!`); } }); const p = [w.x + w.nx * .9 - w.nz * 3, w.z + w.nz * .9 + w.nx * 3]; await m.use(p[0], p[1], 'Get to the grey box on the wall, without being seen', 'Open the box', { r: 2 }); m.audio.click(); await m.wait(.8); await m.say(m.flags.veraOut ? `
misha: There are forty plugs in here.
vera: The third from the left. It's got nail varnish on it. That was me, in my second year.
misha: Out. And in.
vera: ...It's ringing. Mama, could you turn down the radio? It's work.` : `
misha: There are forty plugs in here.
vera: The third from the left. It's got nail varnish on it. That was me, in my second year.
misha: It's out.
vera: ...How quiet it is. Sit in the car, Misha. Good evening, everybody.`, { phone: 1 }); stop(); for (const a of L) if (!a.killed) m.A.remove(a); await m.wait(.5); } },
  { at: 'dispatch', run: async m => { // the switchboard: remember who is where, send the cars where nobody is, and keep the story straight
    const out = m.flags.veraOut; let Q; await m.black(async () => { if (m.P.veh) { m.P.veh = null; m.P.a.seat = null; m.audio.engineOff(); } Q = await m.room(out ? 'mama' : 'dispatch', { in: [0, 2, 0] }); Q.locked = 1; if (out) m.into(Q, 'mama', 1.4, 4.4, 3); }); const D = desk(m, Q); try { await m.say(out ? `
mama: Is that your office voice?
vera: Yes.
mama: It's very good. I'd get on that bus.
vera: Good evening. This is the Dispatcher. It's four degrees, and there are six of you on the road. Who's first?` : `
vera: Three spoons of sugar. Straight back. And nobody's listening, except for the people who are.
vera: Good evening. This is the Dispatcher. It's four degrees, and there are six of you on the road. Who's first?`); m.T.big('Room 12', 'Never say where they really are. Never say what he can check. And remember what you\'ve said');
      const Z = [
        [`thug: Car one. We're looking for the old man with the books. Where does he sleep?`, [['At the Lenin Library, in reading room three', 0, `
vera: Reading room three. He's got a ticket for every night until June.
thug: It's closed at night.
vera: That's why nobody's found him.`], ['At warehouse one, on the northern side', 1, `
thug: Warehouse one burned down. I was in it.
vera: Then he won't be there. One moment, please. Try the Lenin Library, reading room three.
thug: You're not very good at this.`], ['Above the bookshop, on the Arbat', 2, `thug: The Arbat? We're two minutes away. Thank you, love.`]]],
        [`thug2: Car two. We want the florist. And the tailor as well, if they're cheaper together.`, [['On the train to Kaliningrad, platform four', 0, `
vera: The night train to Kaliningrad. Platform four.
thug2: Both of them?
vera: One compartment. I'd rather not say any more.
thug2: Oh. Oh! Well, good for him.`], ['At the tailor\'s, near Tverskaya', 1, `
thug2: We've been there. With a can. Nobody's slept there since.
vera: You're right, I'm looking at the old list. They've got tickets to Kaliningrad. Platform four.`], ['At the flower shop. The light\'s on', 2, `thug2: Again? They went back? People are so stupid. We'll be there in ten minutes.`]]],
        [`guard: Car three. Number Six, the old lady with the cards. What does she do at night?`, [['It\'s women\'s night at the Sandunov baths', 0, `
vera: She's at the Sandunov baths. It's women's night.
guard: So we can't go in.
vera: I'd wait outside. With flowers.
guard: How long does she stay?
vera: She's seventy-nine. Until morning.`], ['She\'s at her card table, on Basmannaya', 1, `
guard: We've been sitting at that table since Monday. She isn't there, and I've lost my boots.
vera: I'm sorry about your boots. She's at the Sandunov baths tonight. It's women's night.`], ['She\'s in a garage, on the southern part of the Ring', 2, `guard: Which garage? Oh, I know it. It's the one with the Moskvich.`]]],
        [`thug: Car one. There's nobody here but a caretaker and a bust of Lenin. Which room did you say?`, [['Reading room three', 0, `
vera: Three. Third floor, on the left.
thug: That's what I told him! I told him, she said three!`], ['Reading room two', 1, `
thug: You said three.
vera: I said that it was near three.
thug: You didn't.`], ['Reading room nine', 1, `
thug: You said three. I wrote it on my hand.
vera: Then your hand's right, and I'm tired.`]]],
        [out ? `
gleb: Good evening, Dispatcher. You're new.
vera: Yes, Gleb Arkadyevich.
gleb: You sound exactly like the last one.` : `
gleb: Good evening, Dispatcher.
vera: Good evening, Gleb Arkadyevich.
gleb: You sound different tonight.`, out ? [['They choose us by ear, Gleb Arkadyevich', 0, `
gleb: Do they? I suppose that they do. I've never seen one of you.
vera: No. You haven't.`], ['I\'m her sister', 1, `
gleb: She hasn't got a sister. I've read her folder.
vera: ...It was a joke, Gleb Arkadyevich.
gleb: Don't make any more.`], ['Perhaps you\'ve got only one kind of ear', 1, `
gleb: What did you say?
vera: I said, it must be the line.`]] : [['It\'s the damp, Gleb Arkadyevich. Four degrees', 0, `
gleb: Yes. I feel it too. In the knees.
vera: Shall I put you down for a warmer day?`], ['I\'ve been thinking', 1, `
gleb: That isn't one of your duties.
vera: No. I'll stop.`], ['Do I? In what way?', 1, `
gleb: Usually you don't ask questions.
vera: No, Gleb Arkadyevich.`]], `
gleb: Read me the forecast.
vera: Four degrees. Fog towards morning. Visibility on the embankments, a hundred metres.
gleb: My brother never missed it. He'd sit there with his soup, and nobody was allowed to speak until they'd got to Vladivostok.
vera: What was he listening for?
gleb: Ice. He drove. ...Carry on.`],
        [`thug2: Car two. Next one. The lorry driver with no brakes. Arkady something.`, [['In Tula, at his aunt\'s. A house with a green fence', 0, `
vera: He's gone to Tula, to his aunt. It's a house with a green fence.
thug2: They're all green in Tula!
vera: Yes. I should start at the southern end.`], ['On the Ring, in his lorry', 1, `
thug2: We've got the lorry. It's in our yard. It hasn't got any brakes.
vera: Then he can't be in it. How clever of you. Try his aunt, in Tula.`], ['On the back seat of a Moskvich, holding hands', 2, `thug2: A Moskvich? There's only one garage in this city that would have a Moskvich!`]]],
        [`guard: Car three. Car two's gone very quiet. He says that he's sending somebody to meet a train. Which train?`, [['Kaliningrad, platform four', 0, `
vera: Kaliningrad. Platform four.
guard: He's bought them chocolates. He won't admit it.`], ['Kaliningrad, platform six', 1, `
guard: He's got four here.
vera: Four, yes. Six is the time.`], ['Riga, platform four', 1, `
guard: He said Kaliningrad.
vera: It stops at Riga.
guard: Does it?
vera: Tonight it does.`]]],
        [`thug: Car one. This one's easy. The taxi driver's mother. She used to drive a trolleybus.`, [['At a sanatorium in Kislovodsk, for three weeks', 0, `
vera: She's in Kislovodsk, at the sanatorium. Three weeks. It's for her joints.` + (out ? `
mama: Kislovodsk! I've wanted to go there since seventy-eight!
vera: Ssh.
thug: Who's that?
vera: It's the radio.` : `
thug: My mum went there. With the mud?
vera: With the mud.`)], ['She died at Easter', 1, (out ? `
mama: Did she?
vera: Ssh.` : '') + `
thug: She rang a radio station on Sunday. I heard her. She was shouting about bus lanes.
vera: ...Then she's feeling better. Kislovodsk. The sanatorium.`], ['At home, on Taganskaya. She\'s got a cat', 2, `thug: Taganskaya. We'll be polite. We'll bring a cake.`]]],
        [`
gleb: Dispatcher. Six cars, and six empty rooms. If you were me, where would you send them?`, [['To the Garden Ring. He always comes back to it', 0, `
vera: He's a taxi driver, Gleb Arkadyevich. Sooner or later he drives round the Ring. I'd put all six of them on it, one behind the other. Slowly, so that they could look into every taxi.
gleb: There are thirty thousand taxis.
vera: Yes. It would take a while.
gleb: Which way round?
vera: Clockwise.
gleb: ...You use the subjunctive a great deal.
vera: It's a mood, Gleb Arkadyevich. It passes.`], ['Home, Gleb Arkadyevich. It\'s late', 1, `
gleb: Home. Whose side are you on, Dispatcher?
vera: I'm on the line. Then the Garden Ring. All six, clockwise.`], ['To the garages. I\'d look into every one', 2, `gleb: Yes. So would I. One by one, from the south.`]]],
      ]; let s = 0; for (const [q, L, more] of Z) { D.next(); m.audio.ring(); await m.wait(1.1); await m.say(q, { phone: 1 }); const O = [0, 1, 2].map(i => [m.R(), i]).sort((a, b) => a[0] - b[0]).map(q => q[1]); m.T.good = O.indexOf(0); const late = D.clock(15), a = L[O[await m.ask('What does Room 12 say?', O.map(i => L[i][0]))]], slow = late(); m.T.good = undefined; if (slow) { s += .25; await m.say(`thug: Hello? Are you asleep there?`, { phone: 1 }); } await m.say(a[2], { phone: 1 }); if (a[1] === 2) { await m.wait(.6); await m.say(`vera: No. No, wait. That's the old address. Car? ...Car?`); wrongWay(m); await m.wait(9); } if (a[1] === 1) s += .36; m.T.meter('Suspicion', s, s > .6); if (s >= 1) { await m.say(`gleb: Dispatcher. Put down the receiver, please, and stay where you are. Somebody's coming up to see you.`, { phone: 1 }); m.T.lost('Savin stopped believing Room 12'); await m.wait(9); } if (more) await m.say(more, { phone: 1 }); await m.wait(.5); }
      await m.say(`
vera: All cars, this is the Dispatcher. The Garden Ring. Clockwise, one behind the other, thirty kilometres an hour. Until further notice.
vera: ...There isn't going to be any further notice.` + (out ? `
mama: Vera. Eat something.` : '')); } finally { D.end(); m.T.meter(null); } m.flags.lines = 1; await m.black(async () => { m.free(); Q.locked = 0; m.drop('mama'); const w = m.W('dispatch'); m.P.place(w.x + w.nx * 5, w.z + w.nz * 5, Math.atan2(w.nx, w.nz)); }); } },
  { at: 'dispatch', run: async m => { m.g.police.off = 1; const p = m.ringway([[-2264, 246], [-2150, -700], [-1900, -1200], [-1500, -1620]]); let i0 = 0, bd = 1e9; const w = m.W('dispatch'); p.forEach((q, i) => { const d = Math.hypot(q[0] - w.x, q[1] - w.z); if (d < bd) { bd = d; i0 = i; } }); const V = [], back = D => { let i = i0; while (i > 0) { const q = p[i], r = p[i - 1], L = Math.hypot(q[0] - r[0], q[1] - r[1]); if (L >= D) { const k = D / L; return [q[0] + (r[0] - q[0]) * k, q[1] + (r[1] - q[1]) * k, i]; } D -= L; i--; } return [...p[0], 1]; }; for (let k = 0; k < 6; k++) { const q = back(22 + k * 13), i = q[2] - 1, r = p[i + 1], v = m.car('gwagon', q[0], q[1], { exact: 1, yaw: Math.atan2(r[1] - q[1], r[0] - q[0]), paint: [.02, .02, .025] }); v.nohit = 1; v.ai = { k: 'path', p: p.slice(i + 1), lim: 7.5 }; m.crew(v, ['male-adult-08']); V.push(v); } const e = p[i0], n = p[Math.min(p.length - 1, i0 + 2)], h = Math.atan2(n[1] - e[1], n[0] - e[0]), y = m.g.world.ground(e[0], e[1], 1e9), at = [e[0] - Math.cos(h) * 16, y + 1, e[1] - Math.sin(h) * 16]; m.wait(8).then(() => m.say(m.flags.veraOut ? `
misha: They've just gone past. Six of them, very slowly. The third one's eating.
vera: They've got petrol for seven hours. I counted.
misha: How was it?
vera: Your mother says that I've got a lovely voice for lying.
misha: From her that's a medal.
vera: I've read out addresses for six years, Misha. Tonight I read out some where nobody lives. I felt so sorry for the empty rooms.` : `
misha: They've just gone past. Six of them, very slowly. The third one's eating.
vera: They've got petrol for seven hours. I counted.
misha: I'm downstairs.
vera: I know. I can hear the valve.
misha: How was it?
vera: I've read out addresses for six years. Tonight was the first time that I'd have liked to live at one of them.
misha: Which one?
vera: Kislovodsk. With the mud.`, { phone: 1 })).then(() => V.said = 1, () => V.said = 1); const eye = [[9, 7, 1.5], [9, -7, 1.5], [14, 6, 1.7], [14, -6, 1.7], [5, 9, 1.6], [5, -9, 1.6], [16, 0, 3.4], [10, 0, 4.5]].map(([f, r, u]) => [e[0] + Math.cos(h) * f - Math.sin(h) * r, y + u, e[1] + Math.sin(h) * f + Math.cos(h) * r]), see = (p, q) => { const d = q.map((c, i) => c - p[i]), L = Math.hypot(...d); return m.g.world.ray(...p, d[0] / L, d[1] / L, d[2] / L, L) >= L - .5 && !m.T.byCar(p, q) && !m.T.byCar(q, p); }, end = [e[0] + Math.cos(h) * 14, y + 1, e[1] + Math.sin(h) * 14]; await m.view(eye.find(p => see(p, at) && see(p, end)) || eye[7], at, 14, .75, { at: end }); await m.until(() => V.said); for (const v of V) m.A.dropCar(v); m.g.police.off = 0; await m.say(`misha: Seven hours. That's until morning. Then we need a place for a dozen people that isn't in anybody's list.`); } } ] };

export const FIRST = { id: 'first', name: 'First Customer', ru: 'Первый должник', ch: 'Act V · The Garden Ring', at: 'home', pay: 0, call: `
vera: Misha, there's a page before page one. I'd taken it for a mistake. It says, "Zero. Savin, V. A. One engine, four hundred dollars. August, nineteen ninety-eight. Monthly, by hand."
misha: Savin?
vera: Not ours. Ours is G. A. There are two of them.
vera: And there's a note at the bottom, in ink. "Not to be returned."`, stages: [
  { at: 'home', hour: 14.2, weather: 'cloudy', run: async m => { await m.getIn(m.taxi(), 'Get in your taxi'); await m.drive([2478, -190], 'Drive to the garages behind Kursky station', `
misha: Everybody in that book's got a number. Somebody had to be the first.
misha: He's got a brother, Lyosha. He gave me tea, and he talked about everybody's family except his own.
misha: You'd have known what to say. You'd have gone in and asked for a spanner.`, { r: 15 }); await m.out('Get out'); } },
  { at: 'viktor', run: async m => { m.cast('viktor', ...m.at('viktor', 3, 1)); await m.scene(`
viktor: If it's about the noise, it's the engine. If it's about the money, it's the twentieth. I'm going this evening.
misha: Which money?
viktor: My money. Every month, on the twentieth. I haven't missed one since nineteen ninety-eight.
misha: How much do you still owe him?
viktor: I don't know. I've never asked. One doesn't ask one's brother.
misha: ...You've got his face.
viktor: He's got mine. I'm seven years older. What do you want?
misha: I had a brother too.
viktor: Had.
misha: Yours sent for him.
viktor: ...
viktor: Can you drive with something behind you?
misha: I've driven a bus with my mother in it.
viktor: Then get in the loaf. There's a big black jeep dead at the station, and they've rung me three times. My back's no good any more. You drive, and I'll do the hook.`); const s = m.A.road(m.W('viktor').x + 10, m.W('viktor').z - 14, { kerb: 1 }), v = m.T.loaf = m.car('buhanka', s.x, s.z, { kerb: 1, paint: [.16, .24, .2], dirt: .55 }); await m.getIn(v, 'Get in the van'); m.aboardIn(v, 'viktor', 1); } },
  { at: 'viktor', car: 'buhanka', run: async m => { m.aboard('viktor'); m.T.loaf = m.P.veh; const s = m.A.road(2560, -560, { kerb: 1, r: 300 }), j = m.car('gwagon', s.x, s.z, { exact: 1, yaw: s.yaw, paint: [.02, .02, .025], dirt: .2 }); m.T.dead = j; j.noenter = 1; m.aboardIn(j, 'jeep', 0); m.aboardIn(j, 'jeep2', 1); await m.drive([s.x - Math.cos(s.yaw) * 4 + 0, s.z - Math.sin(s.yaw) * 4], 'Find the jeep that has broken down', `
viktor: He was thirty-seven when it all fell down. Ninety-eight. He taught arithmetic, and one morning his whole salary was one packet of butter.
viktor: I had a tow truck. Everybody was stuck that year, so I had work. Then the engine went. He'd got four hundred dollars, sewn into a coat. He said, take it. But let's write it down, Vitya. So that we stay brothers.
misha: And?
viktor: And I was three days late.`, { r: 16 }); await m.say(`
jeep: At last! We've been standing here for an hour! Who's that at the wheel?
viktor: My nephew. He's shy.
jeep: Has he got a face?
viktor: Not a good one. That's why he's shy. Where to?
jeep: To the notary, on the Boulevard. The boss is there today. And carefully, it isn't ours!`); await tow(m, m.P.veh, j, 'lawyer', 'Tow the jeep to the notary. Gently: the rope is older than you', [`
jeep2: Have you seen this one? The taxi driver? There's a million on him.
viktor: Misha, wasn't it? What does he look like?
jeep: Like nobody. That's the trouble. Thirty, a jacket with stripes, tired.
viktor: That's half of the city.
jeep2: That's what I said!`, `
viktor: He came on the fourth day, with the paper. He was so polite. He said, it's nothing personal, Vitya, it's so that there's order. And he took the truck.
misha: He took your truck.
viktor: He drove it himself. He couldn't drive, he'd never learnt. He went round the corner in first gear, and I stood there. And do you know what I thought? I thought, he'll need a warmer coat.`, `
viktor: He told me later that he'd sat in it all night. He'd never owned anything before. He said that he'd understood something. That people pay. If you're polite, and you write it down, they pay.
misha: So you're where he learnt it.
viktor: Everybody learns on somebody.`]); await m.say(`
jeep: Not bad, nephew! What do we owe you?
viktor: Nothing. I'm going up there anyway.
jeep2: Shy, but he drives well. If he ever wants a job, we've got a chair free.`); m.T.gents = [m.T.cast.jeep, m.T.cast.jeep2]; m.leave('jeep', m.W('lawyer').x, m.W('lawyer').z); m.leave('jeep2', m.W('lawyer').x, m.W('lawyer').z); } },
  { at: 'lawyer', run: async m => { let Q; const p = m.at('lawyer', 4, -1); if (!m.T.loaf || m.T.loaf.dead || !m.g.fleet.list.includes(m.T.loaf)) { const s = m.A.road(m.P.x, m.P.z, { kerb: 1 }); m.T.loaf = m.car('buhanka', s.x, s.z, { kerb: 1, paint: [.16, .24, .2], dirt: .55 }); } if (m.T.cast.viktor?.seat) m.ditch('viktor'); await m.out('Get out'); m.cast('viktor', ...p); await m.scene(`
viktor: I'll go up alone. He doesn't like it when people see.
misha: Leave your phone switched on. In your pocket.
viktor: Why?
misha: Because I never heard mine say anything at the end. Somebody else had to tell me.
viktor: ...It's an old one. You'll hear my heart more than us.`); m.A.go(m.T.cast.viktor, m.W('lawyer').x, m.W('lawyer').z); await m.wait(1.8); await m.black(async () => { { const L = m.T.loaf, w = m.W('lawyer'), k = L && m.A.road(w.x - w.nz * 16, w.z + w.nx * 16, { kerb: 1 }); if (k) { L.x = k.x; L.z = k.z; L.y = m.g.world.ground(k.x, k.z, 1e9); L.yaw = k.yaw; L.vx = L.vz = 0; L.first = 1; } } Q = await m.room('lawyer', { in: [-1.6, 1.2, 0] }); Q.quiet = 1; Q.locked = 1; for (const a of m.T.gents || []) if (a && !a.removed) m.A.remove(a); m.A.remove(m.T.cast.viktor); delete m.T.cast.viktor; m.sitIn(Q, 'gleb', 'staff'); m.into(Q, 'viktor', .4, Math.min(3.2, Q.dp - 2), 2); }); const g = m.T.cast.gleb, v = m.T.cast.viktor; m.A.face(v, g); await m.scene(`
gleb: You're late.
viktor: I was towing your people.
gleb: Did they pay?
viktor: No.
gleb: They should have paid. ...Sit down.
viktor: I'll stand. Here.
gleb: Put it on the table. Have you eaten?
viktor: I've had soup.
gleb: You always have soup.
viktor: I heard you on the radio. Not you. The names.
gleb: Well?
viktor: There were a lot of them. You were always good at sums.
gleb: Nobody made them sign, Vitya.
viktor: No.
gleb: You signed.
viktor: I'd have signed anything. You were cold.
gleb: ...
viktor: Same time next month?
gleb: I don't know whether there'll be a next month.
viktor: Then I'll come on the nineteenth.`, { away: 1, stay: 1 }); await m.black(async () => { m.endScene(); m.free(); Q.locked = 0; m.drop('gleb'); m.drop('viktor'); const w = m.W('lawyer'); m.P.place(w.x + w.nx * 5, w.z + w.nz * 5, Math.atan2(-w.nx, -w.nz)); }); } },
  { at: 'lawyer', run: async m => { m.cast('viktor', ...m.at('lawyer', 3, 0)); await m.scene(`
viktor: Did you hear it?
misha: I heard it.
viktor: He's got thin.
misha: Viktor Arkadyevich, I've seen your page. It's got a note on it. In his handwriting. "Not to be returned."
viktor: ...
viktor: I know. It was lying on his table, in two thousand and three. He'd gone to put the kettle on.
misha: You've known for twenty years that you don't owe him anything?
viktor: He's got a door downstairs, and a man at the door. Who'd let me in, without the envelope?
misha: And he takes it.
viktor: He takes it, and he asks whether I've eaten. If he told me that it was paid, he'd have to ask me why I'd come.`); const q = await m.ask('What do you say to him?', ['"Go without the envelope. Once. While he\'s still there."', '"Keep the envelope. It\'s the only door that you\'ve got."']); m.flags.viktor = q ? 'envelope' : 'empty'; await m.scene(q ? `
misha: Then keep paying. I've met people who had less than that.
viktor: Yes. It isn't dear, for a cup of tea a month.
viktor: What did yours owe you?
misha: Nothing. He used to whistle, and I used to tell him to stop.
viktor: ...You'd pay for that.
misha: Every month. By hand.` : `
misha: Mine rang me at twenty to seven in the morning, and I didn't pick up. I was asleep. I'd give you anything that you like for one stupid visit without a reason.
viktor: And what would I say to him?
misha: I don't know. Good evening. After that it comes by itself.
viktor: ...
viktor: He still can't drive, you know. All those cars, and he's never learnt. If it ever goes wrong for him, he'll be standing in the road like a boy.
misha: It's going to go wrong for him, Viktor Arkadyevich. Very soon.
viktor: Yes. I listen to the forecast.`); m.leave('viktor'); await m.wait(1.2); await m.say(`misha: One engine. Four hundred dollars. And forty-one thousand people after that.`); } } ] };

// what became of the choice, at the end of the last chase
export const FETCH = async (m, g) => { const s = m.A.behind?.(-40) || m.A.road(g.x + 30, g.z, { r: 200 }); if (!s) return; const v = m.car('buhanka', s.x, s.z, { exact: 1, yaw: s.yaw, paint: [.16, .24, .2], dirt: .55 }); m.aboardIn(v, 'viktor', 0); const t = m.spots(g.x, g.z, 1, 2, 4)[0] || [g.x + 2, g.z]; await m.wait(.4); await m.black(async () => { const r = m.A.road(g.x, g.z, { r: 60 }) || s; m.A.unseat(m.T.cast.viktor); v.x = r.x - Math.cos(r.yaw) * 7; v.z = r.z - Math.sin(r.yaw) * 7; v.yaw = r.yaw; v.y = m.g.world.ground(v.x, v.z, 1e9); v.vx = v.vz = 0; v.first = 1; const a = m.T.cast.viktor; a.x = t[0]; a.z = t[1]; a.team = 'npc'; m.A.stand(a); m.A.face(a, g); m.A.face(g, a); }); await m.scene(`
viktor: Gleb.
gleb: ...Vitya. It isn't the twentieth.
viktor: No.
gleb: You haven't got the envelope.
viktor: No. I've got the loaf. The heater works on one side.
gleb: What do I owe you?
viktor: Get in, Gleb. You'll catch cold.`); await m.wait(.6); await m.say(`misha: The driver does, Lyosha. You were right. The driver pays.`); };

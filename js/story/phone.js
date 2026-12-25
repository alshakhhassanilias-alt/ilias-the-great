// Everything that comes out of a telephone or a cassette player: friends to ring, secret numbers, payphones that ring by
// themselves, Lyosha's tapes, the news. Plus the cats of Moscow and small meetings in the street.
import { CAST } from './cast.js';
const P = (name, id, voice, sp, col = '#d0d0c8', o = {}) => ({ name, id, voice, sp, col, ...o });
export const VOICES = {
  baker: P('An old man', 'male-adult-13', 'bm_lewis:.4+bm_george:.6', .86), numbers: P('A voice', 'business-female-04', 'af_kore:.9+bf_alice:.1', .82), seller: P('A salesman', 'male-adult-02', 'am_puck:.5+am_fenrir:.5', 1.18), above: P('Somebody', 'male-adult-11', 'am_adam:.5+bm_daniel:.5', .95), operator: P('The operator', 'female-adult-05', 'af_bella:.4+bf_isabella:.6', 1),
  tourist: P('A lost tourist', 'male-adult-17', 'bm_fable:.6+am_liam:.4', 1.02, '#a8d0e8'), robbed: P('A woman without a bag', 'female-adult-07', 'af_nova:.5+af_aoede:.5', 1.12, '#f0b8a8'), stuck: P('A driver with a problem', 'male-adult-12', 'am_santa:.5+am_onyx:.5', .98, '#c8d0a8'),
};
Object.assign(CAST, VOICES);
// ---------- people to ring: the last entry that fits is said first, then the older ones, then the "nothing new" line ----------
// n = the mission that has to be finished; no = not once this one is
export const CALLS = [
{ id: 'calls', who: 'mama', name: 'Mama', small: 'Line B, retired', L: [
  ['cake', `
mama: Are you driving?
misha: I'm standing.
mama: Then why are you ringing? People ring when they're bored. Eat something.`],
  ['quiet', `
mama: Your voice is lower than it was yesterday.
misha: I'm tired, Mama.
mama: Tired's higher. Lower is something else. I'm not asking. I'm just telling you that I heard.`],
  ['stars', `
mama: I've been to the cemetery. I washed the stone. Somebody had been there before me.
misha: Who?
mama: They'd left a tulip. One. Yellow. He hated flowers, he said that they looked at him. But I was glad.`],
  ['distance', `
mama: Do you know what I dreamt? I'm driving the B, and it's snowing, and you're both on the back seat with the blanket. And I can't stop, because the stops are all on the other side.
misha: And how does it end?
mama: It's a ring, Misha. It doesn't end. You two just fell asleep.`],
  ['wake', `
mama: I found his school report. "Aleksei is a capable boy who prevents others from working."
misha: That's going on the stone.
mama: I've already asked. They charge by the letter.`],
  ['truth', `
mama: You told me, or you didn't tell me. I'm not going to say which, because then you'll start explaining. But I sleep now. Come on Sunday.
misha: I'll come on Sunday.`],
  ['onair', `
mama: I heard you on the radio! "I drive a taxi." You could've said it with more pride! The neighbours were here!
misha: Mama, there were three jeeps outside.
mama: And you sounded hoarse. I told the neighbours that it was the microphone.`],
  ['epilogue', `
mama: So. It's over.
misha: It's over, Mama.
mama: Good. Now you can fix my balcony.`],
  [0, `mama: Nothing's changed since you last rang. I'm alive, the cat's alive, the tap isn't. Drive carefully.`]] },
{ id: 'calls', who: 'tamaz', name: 'Tamaz', small: 'Garage. Toasts', L: [
  ['envelope', `
tamaz: My dear! What do you want, a carburettor or some advice? The carburettor's more expensive!
misha: Just checking that you're there.
tamaz: Where would I be? I'm a garage! I don't move, I've got wheels leaning on me!`],
  ['volga', `
tamaz: She's asleep. I put a blanket on her bonnet last night. My wife asked who the blanket was for. I said, for a lady of sixty-four.
misha: And your wife?
tamaz: She sent a second blanket.`],
  ['sixty', `
tamaz: Your Senator has learned a new word.
misha: Which one?
tamaz: I can't say it, there's a customer here. It's what I said when the jack slipped. He says it with feeling, Misha! He's better than me!`, S => S.flags.parrot],
  ['freight', `
tamaz: I'd like to propose a small toast. By telephone.
misha: I'm driving.
tamaz: Then a very small one. To brakes! Because everybody drinks to the engine, and nobody thanks the thing that brought him home.`],
  ['hat', `
tamaz: A man came by in a clean car. Nobody has a clean car in November. He asked whether I knew you.
misha: And what did you say?
tamaz: I said, know him? He owes me money! It's the best way to protect a friend. Nobody ever suspects that you love a man who owes you money.`],
  ['truth', `
tamaz: You're quiet.
misha: I'm thinking.
tamaz: It's a bridge, Misha. It was a bridge before him, and it'll be a bridge after us. Come here. I'll cook. We'll be quiet in the same room, it's cheaper.`],
  ['rollcall', `
tamaz: I've got eleven people in here! One's cooking, one's cheating at cards, and one's having a baby! It's the best that this garage has ever been!`],
  ['epilogue', `
tamaz: So, neighbour. What do we drink to when it's all finished?
misha: I don't know.
tamaz: To Tuesday! To an ordinary Tuesday, with a flat tyre! May you have a hundred of them!`],
  [0, `tamaz: I'm under a car! If it's urgent, shout! If it isn't, come and eat!`]] },
{ id: 'calls', who: 'vera', name: S => S.done.includes('voice') ? 'Vera' : 'The Dispatcher', small: 'Traffic information', L: [
  ['envelope', `
vera: Nine. You don't ring us. We ring you.
misha: I only wanted to know whether it works in both directions.
vera: ...It does. Don't do it again. Good night.`],
  ['twelve', `
vera: Is something wrong, Nine?
misha: No. How are you?
vera: ...
vera: Nobody's asked that on this line before. I'll have to look up what one says.`],
  ['tail', `
misha: What can you see from your window?
vera: There isn't a window, Nine. There's a map. You're the small yellow one.
misha: And what am I doing?
vera: You're standing still, and you're asking questions.`],
  ['distance', `
vera: "One's well", "one's fine", "one can't complain". I've looked it up. I didn't like any of them.
misha: What's the honest one?
vera: One's awake.`],
  ['fare', `
vera: There's black ice on the Yauza embankment, a lorry across two lanes at Dobryninskaya, and a man in a yellow car who hasn't eaten since noon.
misha: How do you know that?
vera: You always turn off at the cheburek stand at seven. Today you didn't.`],
  ['voice', `
vera: Hello, Misha. It's strange to say it in this order.
misha: What are you doing?
vera: I'm looking out of a window. I'd forgotten how badly organised everything is. A woman's just crossed on the red, and nothing happened.`],
  ['one', `
vera: I still say the street names in my sleep. My sister told me.
misha: Which ones?
vera: Yours, mostly.`],
  ['epilogue', `
vera: Good evening. Where are you?
misha: On the Ring.
vera: Which part?
misha: The good one.
vera: Then once round, please. And home.`],
  [0, `vera: The road's clear, Misha. For once. I'd use it.`]] },
{ id: 'calls', who: 'kostya', name: 'Kostya', small: 'Courier. Has a plan', no: 'minutes', L: [
  ['doctor', `
kostya: Misha! Perfect! Quick question! If a scooter's under water, is that covered?
misha: By whom?
kostya: That's what I'm asking!`],
  ['race', `
kostya: I can't talk! I'm inventing an app! It tells you when you're about to do something stupid!
misha: How does it know?
kostya: It rings you! ...Wait. Did you just invent my app?`],
  [0, `kostya: I'm on a delivery! It's sushi! It's a very sad sushi! I'll ring you back!`]] },
{ id: 'calls', who: 'kostya', name: 'Kostya', small: 'Voicemail', after: 'minutes', vm: 1, L: [
  [0, `
kostya: Hi! This is Kostya! I can't answer, because I'm rich, or because I'm asleep. Leave a message after the... Mum, how do you make it do the beep? ...Is it still recor
misha: ...
misha: It's me. I just wanted to hear the beep.`]] },
{ id: 'calls', who: 'lyosha', name: 'Lyosha', small: 'Last seen a year ago', vm: 1, L: [
  ['epilogue', `
operator: The number you have dialled has been given to a new subscriber.
misha: ...
misha: Good. Let somebody have it. It's a good number.`],
  [0, `
operator: The number you have dialled is switched off, or outside the network area.
misha: I know. I know it is.`]] },
{ id: 'calls', who: 'dasha', name: 'Dasha', small: 'Podcast. Lawsuits', L: [
  ['interview', `
dasha: Don't say anything interesting! The line's probably tapped! Say something boring!
misha: I drive a taxi.
dasha: Perfect. They'll be asleep in a minute.`],
  ['locker', `
dasha: I've been sued again. It's my fourth. I'm thinking of getting them framed.
misha: Are you scared?
dasha: All the time. It's like the traffic here. You just leave the house earlier.`],
  ['hat', `
dasha: Did you know that he's got a school named after him? Savin. In a town I've never heard of. They're good at chemistry.
misha: And what does that prove?
dasha: That it's going to be complicated. I hate it when they're good at chemistry.`],
  ['onair', `
dasha: Two hundred and eleven thousand people, Misha. And one of them wrote, "Please speak more slowly, I'm looking for my mother's name."
misha: Did you find it?
dasha: Page three hundred. I read it to her twice.`],
  [0, `dasha: I'm editing! You breathe very loudly, did you know that? You breathe like a man who's parking!`]] },
{ id: 'calls', who: 'zina', name: 'Zinaida Petrovna', small: 'Six. Don\'t play', after: 'cards', L: [
  ['cards', `
zina: Do you want to win your money back, dear?
misha: No.
zina: That's what they all say, just before. All right. I'll wait. I'm seventy-four, I've nothing on.`],
  ['rollcall', `
zina: I've taught the big one to play Durak. Pavel. He holds the cards as if they were evidence.
misha: Do you let him win?
zina: I let him think. It's crueller.`],
  [0, `zina: If you've rung to borrow, I haven't got any. If you've rung to play, I've got plenty.`]] },
{ id: 'calls', who: 'professor', name: 'The Professor', small: 'Old books, new things', after: 'books', L: [
  ['books', `
professor: Tell me something. If a book's been read by nobody, is it new?
misha: I suppose so.
professor: Then I've got eleven thousand new books. I've been advertising this place all wrong.`],
  ['odometer', `
professor: Zero, nine, one, zero, six, four. I should've guessed. I sat there for three weeks thinking about the population of China, and it was a birthday present.`],
  [0, `professor: I'm in check. Ring me in a week.`]] },
{ id: 'calls', who: 'borya', name: 'Borya', small: 'Orbita. Gravity', after: 'orbita', L: [
  ['orbita', `
borya: Tonight it's foam night! And tomorrow it's the day of the plumber! Nobody planned it like that!`],
  ['heli', `
borya: I've been thinking of a revolving floor. The engineer says that it's possible. The barman says that he'll leave. What do you say?
misha: I say that people are already falling over.
borya: Exactly! And they'd fall over in different places!`],
  [0, `borya: I can't hear you! There's a woman dancing on the thing that you hear with!`]] },
];
// ---------- numbers to dial: written on walls, said on payphones, or guessed by somebody who knows the city ----------
export const HOURS = `
nonna: Zero hours.
nonna: One hour.
nonna: Two hours.
nonna: Three hours.
nonna: Four hours.
nonna: Five hours.
nonna: Six hours.
nonna: Seven hours.
nonna: Eight hours.
nonna: Nine hours.
nonna: Ten hours.
nonna: Eleven hours.
nonna: Twelve hours.
nonna: Thirteen hours.
nonna: Fourteen hours.
nonna: Fifteen hours.
nonna: Sixteen hours.
nonna: Seventeen hours.
nonna: Eighteen hours.
nonna: Nineteen hours.
nonna: Twenty hours.
nonna: Twenty-one hours.
nonna: Twenty-two hours.
nonna: Twenty-three hours.`.trim().split('\n');
export const MINUTES = `
nonna: Zero minutes.
nonna: Five minutes.
nonna: Ten minutes.
nonna: Fifteen minutes.
nonna: Twenty minutes.
nonna: Twenty-five minutes.
nonna: Thirty minutes.
nonna: Thirty-five minutes.
nonna: Forty minutes.
nonna: Forty-five minutes.
nonna: Fifty minutes.
nonna: Fifty-five minutes.`.trim().split('\n');
export const CODES = {
  100: ['The exact time', `nonna: Good evening. The exact time is...`],
  112: ['Emergency services', `
operator: Emergency services. What's happened?
misha: I'm just looking for somebody to talk to.
operator: That's not an emergency, sir. That's Moscow. Next, please.`],
  640: ['Twenty to seven', `
operator: You have reached the balance enquiry line. Your brother's account contains six hundred and forty roubles.
misha: Who is this?
operator: It also contains one message. It says, "Buy her a coffee as well."`],
  '091064': ['The birthday', `
lyosha: If you're hearing this, you've guessed the number, and if you've guessed the number, you're Misha, because nobody else would sit there and try his own mother's Volga. Go outside. Look at the road. Now say, "It's a beautiful car, Lyosha." I'll wait.
misha: ...
misha: It's a beautiful car, Lyosha.`],
  24: ['Reka 24', `
tamaz: A Volga? For you? At this hour? It's already standing outside, my dear! I felt it!`],
  1812: ['A bad year for guests', `
baker: The French are asking where the food is. Tell them that we've burnt it. Tell them that it's going to snow.`],
  1961: ['Off we go', `
operator: Attention. Key to start. Ignition. Preliminary. Intermediate. Main. Lift-off!
misha: Off we go.`],
  1147: ['Come to me, brother', `
operator: Happy birthday, Moscow. You are eight hundred and seventy-something years old, and you look terrible. There'll be fireworks.`],
  1935: ['The doors are closing', `
operator: Careful. The doors are closing. The next station is... wherever you like.`],
  1703: ['Wrong city', `
operator: This is Moscow. You want Saint Petersburg. They're seven hundred kilometres to the north-west, and they say "kerb" differently there.`],
  333: ['Line B', `
mama: Ladies and gentlemen, this is the last one. It goes round once more, and then home. Hold on to something. Hold on to each other.`],
};
export const ALIAS = { '0333': 333, '03:33': 333, '24': 24, 911: 112, '01': 112, '02': 112, '03': 112 };
// ---------- the Senator, at Tamaz's ----------
export const BIRD = [
{ id: 'bird', t: `
parrot: Good evening, Nine! Shut the door, there's a draught!` },
{ id: 'bird', t: `
parrot: It's a carburettor! It's always a carburettor!` },
{ id: 'bird', t: `
parrot: Who took the ten-millimetre spanner? Who took it? Who took it?` },
{ id: 'bird', t: `
parrot: To friendship! To mothers! To the Volga! To the Volga!` },
{ id: 'bird', t: `
parrot: Pay on Friday! No! Never pay! Never pay on Friday!` },
{ id: 'bird', t: `
parrot: The jack's slipping! The jack's slipping! Oh, may your mother-in-law move in!` },
{ id: 'bird', t: `
parrot: Bravo! Encore! She's a lady! Don't scratch the lady!` },
];
// ---------- payphones ----------
export const PAY = [
{ id: 'payphones', t: `
baker: Hello? Is that the bakery?
misha: No. It's a payphone.
baker: What a pity. I ring every Friday. It was the bakery until nineteen eighty-three. They used to keep a black loaf for me.
misha: There's a bank here now.
baker: Do they do bread?` },
{ id: 'payphones', t: `
numbers: Attention. Mikhail, Dmitri, Zhenya, Boris. One. Eight. One. Two.
misha: Who are you?
numbers: One. Eight. One. Two. Dress warmly.`, code: 1812 },
{ id: 'payphones', t: `
seller: Congratulations! You're the thousandth person to pick up this telephone! Would you be interested in a bridge?
misha: Which bridge?
seller: The Crimean! It's very well kept! One owner! He only drove over it on Sundays!
misha: I'm a taxi driver.
seller: ...Then you'll know the other one that I've got. Dial one, nine, six, one, and say that Yura sent you.`, code: 1961 },
{ id: 'payphones', t: `
driver: Brother, listen. I'm in the cab, so I'll be quick. Are you ever on the Ring at half past three?
misha: Every night.
driver: Then at three thirty-three, look in the mirror. She goes round without any lights. The old B. They took the wires down, and nobody told her.
misha: You're tired, four hundred and eleven.
driver: Dial it, if you don't believe me. Three, three, three. Only don't get in. Wave. She likes it when you wave.`, code: 333 },
{ id: 'payphones', t: `
vera: ...
misha: Hello?
vera: Oh. I didn't think that anybody would pick up.
misha: Dispatcher?
vera: This isn't about work. I ring this one sometimes, at night. It's on a corner. If nobody answers, you can hear the street.
misha: Shall I put it down again?
vera: No. Hold it out for a moment. ...Thank you, Nine. That was a trolleybus stop. I'd know it anywhere.` },
{ id: 'payphones', t: `
above: Don't turn round.
misha: Who's this?
above: You won't see anybody. I'm above you, and a bit behind. About three metres. I've been there the whole time.
misha: What do you want?
above: Nothing. I just think that you could brake a little earlier. And eat something. And when it's over, once round, for no reason. All right? Go on. I've got you.` },
{ id: 'payphones', t: `
operator: Is that Mikhail Orlov? We've got a call for you, reverse charges. It's from two thousand and four.
misha: From whom?
operator: He says that he's nine, and that you've locked him out on the balcony, and it's cold, and he's going to tell Mama.
misha: ...I'll accept the charges.
operator: He's hung up, sir. He says that it's all right, he's climbed over to the neighbours. They've got television.` },
{ id: 'payphones', t: `
numbers: Eleven forty-seven. It's a year, and it's also a telephone number. In this city everything's also something else.
misha: And what happens if I ring it?
numbers: What always happens on birthdays. A great deal of noise, and somebody cries.`, code: 1147 },
];
// ---------- Lyosha's tapes: a tour of the city for somebody who only ever drives through it ----------
export const TAPES = [
{ id: 'tapes', p: [96, -310], n: 'Red Square', t: `
lyosha: Tape one! Red Square. You've driven round it four thousand times, and you've been on it twice, and once was at school, when you were sick. It isn't called red because it's red, by the way. It meant "beautiful". They've been telling us the wrong thing the whole time.` },
{ id: 'tapes', p: [-30, -870], n: 'The Bolshoi', t: `
lyosha: This is where Mama met Dad. By the fountain. She says that he was forty minutes late, and he says that he was there all the time, but on the other side of the fountain. They walked round it, both of them, the same way. For forty minutes.` },
{ id: 'tapes', p: [640, -190], n: 'Zaryadye', t: `
lyosha: They've built a bridge here that doesn't go anywhere. It goes out over the river, has a look, changes its mind and comes back. Everyone laughs at it. I think that it's the most honest bridge in Moscow.` },
{ id: 'tapes', p: [-820, 640], n: 'The cathedral', t: `
lyosha: When Mama was young, this was a swimming pool. An open one. In the winter, too. She says that you swam in the steam, and it was snowing on your head, and you couldn't see who was next to you, so everybody was polite.` },
{ id: 'tapes', p: [-1620, -1330], n: 'Patriarch\'s Ponds', t: `
lyosha: "Ponds." There's one. I've counted. There used to be three, and they kept the name, in case the others come back. I like that. When I'm rich, I'm going to live here and feed the ducks something decent.` },
{ id: 'tapes', p: [-1660, 110], n: 'Old Arbat', t: `
lyosha: I played here once! With Vitya's guitar! I earned forty roubles and a tangerine. You drove past, Misha. You did, I saw the car! I played louder, and you turned the radio up.
misha: ...I thought that it was somebody who couldn't play.` },
{ id: 'tapes', p: [-850, -1530], n: 'Pushkin Square', t: `
lyosha: Everyone in Moscow's waited here for somebody. By Pushkin. He looks down, and you can see what he's thinking: she isn't coming, brother. And then she comes. Not always. But he's been wrong often enough to keep standing there.` },
{ id: 'tapes', p: [-406, 800], n: 'The House on the Embankment', t: `
lyosha: Look at the plaques on this house. There are so many that the wall's gone deaf. They were given flats here, with a telephone and a view, and then they were given a knock at the door. It's the same with a loan, really. First comes the view.` },
{ id: 'tapes', p: [-1600, 1700], n: 'Park Kultury', t: `
lyosha: You taught me to skate here. You said, "Don't look at your feet." I said, "Where should I look, then?" And you said, "At me." And you let go, and you skated backwards, the whole way round. I've never told you that I could already do it.` },
{ id: 'tapes', p: [56, -2130], n: 'The circus', t: `
lyosha: That's Nikulin, the clown. He's made of bronze, and he's got a car. And if you sit in the car, he looks as if he's going to say something. I've sat there for an hour. He's got excellent timing.` },
{ id: 'tapes', p: [2560, -712], n: 'Kursky Station', t: `
lyosha: You know the smell here? Chicken, coal and somebody else's holiday. We never went. Mama always said, next summer. So I used to come here and see the trains off. I waved. They wave back, Misha! They think that they know you!` },
{ id: 'tapes', p: [-2190, -1090], n: 'The Planetarium', t: `
lyosha: They say here that the light from some of the stars is still coming, and the star's been gone for ages. The whole class was sad. I thought, that's pretty good going. You're not there any more, and somebody's finding his way home by you.` },
{ id: 'tapes', p: [2020, 1100], n: 'Taganka', t: `
lyosha: The Ring's nineteen kilometres. No, listen! Fifteen point six! I measured it. With the Volga. It takes eleven minutes at night, and an hour and a half on a Friday. It's the same road. It just depends on who else needs it.` },
{ id: 'tapes', p: [1540, 640], n: 'The tower at Kotelniki', t: `
lyosha: Seven of these, and every one's got a star on top, and inside there are people who can't get the lift repaired. I love this city. It puts on a coat with gold buttons, and it's wearing slippers.` },
{ id: 'tapes', p: [410, -960], n: 'Lubyanka', t: `
lyosha: This is the most frightening building in the country, and opposite's the biggest toy shop. Whoever thought of that? I got my first car in there. It was red, one wheel fell off, and you glued it on back to front. It only ever went left. I've still got it.` },
];
export const TAPE_END = { id: 'tapes', t: `
lyosha: That's all of them. Fifteen. If you've got all fifteen, then you've been to every one of them on foot, because you can't hear the whistle from the car. Do you see? Do you see what I did?
lyosha: You've been driving round this city for eight years, and you've never got out. I thought, what do you give to a man like that for his birthday? So. That's your present. It was only ever a trick to get you out of the car.
lyosha: There's a second part to it. It's in Tamaz's garage, under a sheet. It's white, and it's ridiculous. Happy birthday, Misha. Don't say that it burns too much petrol.
misha: ...
misha: It does burn too much petrol.
misha: Thank you, Lyosha.` };
// ---------- the cats of Moscow ----------
export const CATS = [
  [96, -262, 'Kremlin', 'He guards the wall. Nobody asked him to'], [226, -170, 'Nine Domes', 'He\'s only got one, but it\'s soft'], [-30, -860, 'Prima', 'She never comes to rehearsals'], [430, -940, 'Major', 'He knows everything, and he says nothing'],
  [-850, -1490, 'Verse', 'He\'s waiting for somebody too'], [-1660, 80, 'Busker', 'He\'ll sing for a sausage. Please don\'t give him one'], [-1590, -1330, 'Annushka', 'She\'s already spilled it'], [-440, 830, 'Tenant', 'Flat 137. No plaque yet'],
  [-1580, 1650, 'Skate', 'He\'s got no brakes'], [80, -2100, 'Clown', 'He falls off things on purpose'], [1500, 660, 'High-Rise', 'He refuses to take the stairs'], [2010, 1060, 'Transfer', 'He changes here for the Circle Line'],
];
// ---------- the news on the phone: what the city makes of it ----------
export const NEWS = {
  night: ['Taxi app apologises again', 'A fault gave every passenger five stars last night. "It was the happiest night in our history," says the company.'], lost: ['Accountant is missing, his parrot-green sofa isn\'t', 'Neighbours at Patriarch\'s Ponds heard "furniture, and then an opinion".'], cake: ['Two men fall down the stairs of a five-storey building. Twice', 'The building has no lift. The men have no comment.'], volga: ['The Reka 24 turns sixty', 'Owners say that it still starts first time, if you ask politely.'],
  sixty: ['Opera singer appeals for stolen parrot', '"He knows my whole repertoire, and all of my creditors."'], quiet: ['Fog on the embankments', 'Drivers are asked to stay at home. One man has been found at a warehouse. The police call it an accident at work.'], cards: ['Pensioner barred from ninth casino', '"She was very charming about it," says the ninth casino.'], tail: ['Koltso named employer of the year', 'The jury praised its "very low staff turnover".'], interview: ['Shooting near a cafe on Tverskaya', 'Nobody was hurt. The syrniki have been taken as evidence.'],
  stars: ['Savin opens a playground', 'The founder of Koltso gave the city eleven swings and a short speech about responsibility.'], collect: ['Why are we borrowing more?', 'Four people in ten owe a month\'s wages or more. The other six are lying, says an expert.'], doctor: ['Night clinic reports an epidemic of falls', 'The knife was already on the floor, every single patient insists.'], freight: ['Traffic: a lorry on the wrong side', 'Of everything.'], orbita: ['Nightclub robbed by a man with beautiful handwriting', 'The receipt had a heart on it.'], distance: ['Weather: cold, and further apart', 'The two banks of the river are the same distance as yesterday, it only feels like more.'],
  locker: ['Something ticks at Kursky Station', 'It turned out to be a clock. The bomb squad had it repaired.'], books: ['Bookstall burns on the Arbat', 'Firemen saved the second volume of everything.'], cleaner: ['Hotel guest leaves without his mirror', 'And without his carpet, his curtains and a large stain.'], race: ['Taxi seen at 180 km/h', 'The Taxi Drivers\' Union: "That\'s impossible. We\'ve all tried."'], wet: ['Shots on the embankment', 'The fish are being questioned.'], forty: ['Seventh fire this month', 'Insurance companies are beginning to believe in arson.'], heli: ['Helicopter lands where it isn\'t allowed to', 'It was polite about it.'],
  embers: ['Flower shop burns, florist is alive', '"I\'d ordered the tulips for a wedding," she says.'], minutes: ['Courier, 19, dies at a warehouse', 'The company calls it an accident at work. It can\'t say which work.'], wake: ['Who was Konstantin?', 'A drawing of a scooter has appeared on a wall. Nobody\'s painting over it.'], hat: ['The most honest hat in Moscow', 'It was found on a bench with two hundred thousand roubles in it. The owner says that it\'s a bit less than he remembers.'],
  voice: ['Telephone exchange fault', 'For eleven minutes last night, half of the couriers in Moscow had nobody to tell them where to go. Several of them went home.'], captain: ['Drawer opens in police archive', 'By itself, says a captain, and she isn\'t smiling.'], armored: ['Cash van arrives lighter', 'The guards remember nothing, except that somebody told them to fasten their seat belts.'], truth: ['Bridge closed for one hour', 'Somebody had left a pair of shoes on the railing. They\'d been polished.'], burn: ['Lorries burn at Koltso warehouse', 'The company calls it "a planned reduction".'],
  rollcall: ['Couriers disappear', 'Twelve parcels are late. For the first time in ten years, nobody\'s ringing about it.'], brakes: ['Lorry stopped by a taxi', 'Witnesses say that it leaned on him, "like a drunk friend".'], birth: ['Girl born at the night clinic', 'Three kilos four hundred. She\'s already had more visitors than the mayor.'], mole: ['The best restaurants for a secret', 'Number one is still a garage.'], switch: ['Koltso\'s cars spend a night in the wrong places', 'Eleven vehicles visited a swimming pool, a cemetery and a children\'s theatre. "We were given an address," says a driver.'], bus: ['Yellow bus causes chaos', 'Passengers threw their shopping at a jeep. The jeep has filed a complaint about a watermelon.'], roof: ['Man seen on roof', 'He was enjoying the view, say the people who were shooting at him.'], yoghurt: ['Yoghurt recall', 'Some of the pots contain documents.'],
  one: ['An old man finally sleeps', 'Neighbours heard nothing for a whole night, and rang the police.'], strike: ['Taxis stop. All of them', 'For the first time since 1905 you could hear the clock on the Spassky Tower from the Ring.'], onair: ['"If you hear your own name, sit down"', 'At eleven last night the windows were lit up along the whole Garden Ring.'], laps: ['A Volga is dancing on its own on the Ring', 'It\'s only a rumour, but eleven taxi drivers have sworn to it.'], first: ['Mechanic pays off his debt after 26 years', 'It was a tow truck. He\'s asked for a receipt. He\'d like to frame it.'],
  zero: ['Forty-one thousand people owe nothing', 'Nobody knows who did it. Somebody\'s writing "Thank you" on the pillars of the bridges, in different handwriting.'], witness: ['State versus Savin', 'The witness is a taxi driver. Asked for his profession, he said, "I listen."'], seat: ['Koltso has a new head', 'There\'ll be no changes, says the company. The new man takes the stairs.'],
  tram: ['Cat found', 'The notice has been taken down. Somebody\'s drawn a trolleybus on the back of it.'], gravity: ['Taxi driver wins dance contest', 'The jury wept. The jury was one man.'], wedding: ['The best wedding picture of the year', 'The groom has a crumb on his chin.'], exact: ['The clock on the Spassky Tower was late', 'By a second and a half. An anonymous caller informed us, and apologised.'], consult: ['Taxi over Moscow', 'Forty people rang us. All of them had been sitting at Patriarch\'s Ponds, and all of them had been drinking apricot juice.'], league: ['"Beaten by a taxi"', 'It\'s written in gold letters on a blue coupe. The owner\'s father is very proud.'],
};
// ---------- small meetings in the street ----------
export const MEET = {
  tourist: { id: 'meetings', a: `
tourist: Excuse me! I'm looking for the underground river! It says in my guidebook that it's under this street!
misha: The Neglinka. It is under this street.
tourist: And how do I see it?
misha: You don't. That's what makes it underground.
tourist: I came nine thousand kilometres.
misha: Get in. I'll show you something that's on top.`, b: `
tourist: It's enormous! It looks like a dessert! Who lives there?
misha: Nobody. It's a cathedral.
tourist: In my city that would've been a car park. Thank you! Five stars! Do people still do stars?` },
  robbed: { id: 'meetings', a: `robbed: My bag! He's got my bag! Stop him! It's got my whole life in it, and a yoghurt!`, b: `
robbed: You ran! Nobody runs! Here, take this, please. And have the yoghurt. I insist.`, c: `robbed: Never mind. At least you ran. Most people take out their phones.` },
  stuck: { id: 'meetings', a: `
stuck: Brother! Give me a push! She won't start, and I've got a cake in here, and it's a cake with cream!
misha: What's wrong with it?
stuck: The cake? Nothing! ...Ah, the car. Everything!`, b: `
stuck: She's alive! She's alive! God bless your bumper! What do I owe you?
misha: Nothing.
stuck: Then you owe me a birthday! Come to any of them!` },
};

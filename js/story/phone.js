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
{ id: 'calls', who: 'arina', name: 'Arina', small: 'History, second year', after: 'lost', L: [
  ['lost', `
arina: I passed! I passed! He asked me about the fires!
misha: He did not.
arina: He did! I talked for eleven minutes! He had to stop me!`],
  ['books', `
arina: I'm working in a bookshop now. Well, near one. Well, I'm carrying boxes.
misha: That counts.
arina: I tell everybody about the ring and the trees. I say a taxi driver taught me.
misha: You taught me!
arina: Yeah, but it's a better story this way.`]] },
{ id: 'calls', who: 'igor', name: 'Igor', small: 'Proposed in your car', after: 'cake', L: [
  ['cake', `
igor: It's Igor. From the taxi. I'm on a train.
misha: To Kazan?
igor: I've been sick twice. She's meeting me at the station! [laugh] What do I say?
misha: The jokes, Igor. Tell her about the jokes.`],
  ['wet', `
igor: She said yes. In a supermarket! I wasn't even asking! I'd just picked up a melon!
misha: Congratulations.
igor: You're invited. Do you do weddings? Like, as the car?`]] },
{ id: 'calls', who: 'mama', name: 'Mama', small: 'Line B, retired', L: [
  ['sunday', `
mama: Did you eat the soup?
misha: I ate the soup.
mama: What was in it?
misha: Potatoes?
mama: You didn't eat the soup.`],
  ['cake', `
mama: Are you driving?
misha: No, I'm parked.
mama: Then why are you calling? Are you hungry?`],
  ['quiet', `
mama: What's wrong with your voice?
misha: I'm just tired, Mama.
mama: That's not tired. I know what tired sounds like. You don't have to tell me.`],
  ['stars', `
mama: I went to the cemetery today. Somebody had been there before me.
misha: Who?
mama: I don't know. They left one yellow tulip. He hated flowers. [chuckle] But it was nice.`],
  ['distance', `
mama: I had that dream again. I'm driving the bus, it's snowing, and you're both asleep in the back.
misha: What happens?
mama: Nothing. I just keep driving. It's a good dream.`],
  ['wake', `
mama: I found his school report. "Aleksei is a bright boy who stops everyone else from working."
misha: [laugh] That sounds about right.
mama: I'm keeping it on the fridge.`],
  ['truth', `
mama: You found out who did it. Don't tell me. I can hear it in your voice.
misha: Mama...
mama: Just come over on Sunday.`],
  ['onair', `
mama: I heard you on the radio! The neighbours were all here!
misha: Was it okay?
mama: You sounded like you had a cold. Are you wearing a scarf?`],
  ['epilogue', `
mama: So it's over?
misha: It's over, Mama.
mama: Good. Can you fix my balcony now?`],
  [0, `mama: I'm fine, the cat's fine. Drive safe, okay?`]] },
{ id: 'calls', who: 'tamaz', name: 'Tamaz', small: 'Garage. Toasts', L: [
  ['monday', `
tamaz: I showed the spoon to a customer today. He didn't believe me!
misha: Nobody's going to believe you.
tamaz: I've put it in a frame, Misha. It's on the wall.`],
  ['envelope', `
tamaz: Misha! What did you break?
misha: Nothing! I just called to say hi.
tamaz: You? To say hi? Are you dying?`],
  ['volga', `
tamaz: She's asleep. I put a blanket over her last night.
misha: Your wife?
tamaz: The Volga! My wife's got her own blanket.`],
  ['sixty', `
tamaz: That bird of yours learned a new word.
misha: What word?
tamaz: I can't say it, I've got a customer here. I may have dropped a jack on my foot.`, S => S.flags.parrot],
  ['freight', `
tamaz: Hey, did you check your brakes this week?
misha: I'm driving, Tamaz.
tamaz: So that's a no. Bring it in tomorrow.`],
  ['hat', `
tamaz: Some guy came by today, asking if I knew you.
misha: What did you say?
tamaz: I said you owe me money, and if he finds you, I want half. He left.`],
  ['truth', `
tamaz: You're quiet.
misha: I'm at the bridge.
tamaz: Get away from there. Come here. I'll make some food. We don't have to talk.`],
  ['rollcall', `
tamaz: I've got eleven people in here! One's cooking, one's cheating at cards, and one's having a baby! I love it!`],
  ['epilogue', `
tamaz: So, what are you going to do now that it's over?
misha: Sleep. For about a week.
tamaz: [laugh] And then come by and fix that bumper. It's embarrassing.`],
  [0, `tamaz: I'm under a car! If it's urgent, shout! If not, come and eat!`]] },
{ id: 'calls', who: 'vera', name: S => S.done.includes('voice') ? 'Vera' : 'The Dispatcher', small: 'Traffic information', L: [
  ['envelope', `
vera: Nine. You don't call us. We call you.
misha: I just wanted to see if it worked.
vera: It works. Don't do it again.`],
  ['twelve', `
vera: What's wrong, Nine?
misha: Nothing. How are you?
vera: What?
vera: Um. Nobody's ever asked me that on this line.`],
  ['tail', `
misha: What can you see from there?
vera: A map. You're the little yellow dot.
misha: And what am I doing?
vera: Parking badly.`],
  ['distance', `
vera: You asked me how I was. I've been thinking about it.
misha: And?
vera: I'm tired. I think I'm really tired.`],
  ['fare', `
vera: There's ice on the embankment, a truck stuck at Dobryninskaya, and you haven't eaten since noon.
misha: How do you know that?
vera: You always stop at that pie stand at seven. You didn't today.`],
  ['voice', `
vera: Hi, Misha.
misha: What are you doing?
vera: Looking out of a window. A lady just crossed on red, and nobody even honked. It's amazing out here.`],
  ['one', `
vera: Your mother says I talk in my sleep. I say street names.
misha: Which ones?
vera: All of them. In order.`],
  ['epilogue', `
vera: Hi. Where are you?
misha: On the Ring.
vera: Come home when you're done. There's soup.`],
  [0, `vera: The road's clear, for once. Enjoy it.`]] },
{ id: 'calls', who: 'kostya', name: 'Kostya', small: 'Courier. Has a plan', no: 'minutes', L: [
  ['lesson', `
kostya: I drew the van! It's blue! Do you want to see it?
misha: We're on the phone, Kostya.
kostya: Right. Okay. It's blue, though.`],
  ['sea', `
kostya: I looked it up. It's three and a half percent.
misha: What is?
kostya: The salt! In the sea! That's so much salt, Misha!`],
  ['doctor', `
kostya: Misha! Quick question! If a scooter falls in the river, does insurance cover that?
misha: Kostya, what did you do?
kostya: Nothing! It's for a friend!`],
  ['race', `
kostya: I'm inventing an app! It tells you when you're about to do something stupid!
misha: So it's me, calling you.
kostya: [laugh] Oh my God. It is.`],
  [0, `kostya: Can't talk, I'm on a delivery! It's sushi, and I think I sat on it! Bye!`]] },
{ id: 'calls', who: 'kostya', name: 'Kostya', small: 'Voicemail', after: 'minutes', vm: 1, L: [
  [0, `
kostya: Hi, it's Kostya! I can't talk right now, so leave a message after the beep! [chuckle] Wait, how do you make it do the...
misha: Hey. It's me. I just wanted to hear your voice.`]] },
{ id: 'calls', who: 'lyosha', name: 'Lyosha', small: 'Last seen a year ago', vm: 1, L: [
  ['epilogue', `
operator: The number you have dialled now belongs to a new customer.
misha: Okay. Good. I hope they like it.`],
  [0, `
operator: The number you have dialled is switched off, or out of range.
misha: Yeah. I know.`]] },
{ id: 'calls', who: 'dasha', name: 'Dasha', small: 'Podcast. Lawsuits', L: [
  ['interview', `
dasha: Is this a safe line?
misha: I don't think so.
dasha: Okay. Then, um. Nice weather!`],
  ['locker', `
dasha: I got sued again. That's four times now.
misha: Are you scared?
dasha: All the time. I just do it anyway. You?`],
  ['hat', `
dasha: Did you know Savin paid for a school? A real one. With a pool.
misha: So?
dasha: So I hate it when bad people do nice things. It messes up my script.`],
  ['onair', `
dasha: Two hundred thousand people, Misha. One of them wrote, "Please slow down, I'm listening for my mum's name."
misha: Was she on there?
dasha: Page three hundred. I read it twice.`],
  [0, `dasha: I'm editing you right now. You breathe so loud, did you know that?`]] },
{ id: 'calls', who: 'zina', name: 'Zinaida Petrovna', small: 'Six. Don\'t play', after: 'cards', L: [
  ['cards', `
zina: Do you want to win your money back, dear?
misha: No, Zina.
zina: Good boy. You'd lose.`],
  ['rollcall', `
zina: I taught Pavel how to play Durak. He's awful.
misha: Do you let him win?
zina: Of course not.`],
  [0, `zina: Are you calling to play, or to borrow? I only do one of those.`]] },
{ id: 'calls', who: 'professor', name: 'The Professor', small: 'Old books, new things', after: 'books', L: [
  ['books', `
professor: I found a book in here that nobody's opened since nineteen thirty.
misha: Is it any good?
professor: No. I see why.`],
  ['odometer', `
professor: Zero nine, one zero, six four! The mileage! I thought about it for three weeks, and it was the mileage!`],
  [0, `professor: Can't talk. I'm about to beat myself.`]] },
{ id: 'calls', who: 'borya', name: 'Borya', small: 'Orbita. Gravity', after: 'orbita', L: [
  ['orbita', `
borya: Misha! It's foam night! Come down! Bring a towel!`],
  ['heli', `
borya: What do you think about a dance floor that spins?
misha: People already fall over, Boris.
borya: Yeah, but this way it's on purpose!`],
  [0, `borya: What? I can't hear you! There's somebody dancing on my phone!`]] },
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
misha: Nothing. Sorry. Wrong number.
operator: Okay, sir. Have a good night.`],
  640: ['Twenty to seven', `
operator: You've reached the balance line. This account contains six hundred and forty roubles.
misha: Whose account? Who is this?
operator: There's one message. It says, "Buy her a coffee as well."`],
  '091064': ['The birthday', `
lyosha: If you're hearing this, you guessed the number. So it's you, Misha. [laugh] Okay. Go outside. Look at the road. Now say, "It's a beautiful car, Lyosha." I'll wait.
misha: [sigh] It's a beautiful car, Lyosha.`],
  24: ['Reka 24', `
tamaz: You want the Volga? At this hour? It's already outside! I had a feeling!`],
  1812: ['A bad year for guests', `
baker: The French are here, and they want dinner! Tell them we burned it! Tell them it's about to snow!`],
  1961: ['Off we go', `
operator: Key to start. Ignition. Preliminary. Intermediate. Main. Lift-off!
misha: Off we go.`],
  1147: ['Come to me, brother', `
operator: Happy birthday, Moscow! You're almost nine hundred years old, and you look terrible! There'll be fireworks!`],
  1935: ['The doors are closing', `
operator: Careful, the doors are closing. Next station, wherever you like.`],
  1703: ['Wrong city', `
operator: This is Moscow, sir. You want Saint Petersburg. It's seven hundred kilometres that way.`],
  333: ['Line B', `
mama: Ladies and gentlemen, this is the last bus. Once more around, and then we all go home. Hold on, please.`],
};
export const ALIAS = { '0333': 333, '03:33': 333, '24': 24, 911: 112, '01': 112, '02': 112, '03': 112 };
// ---------- the Senator, at Tamaz's ----------
export const BIRD = [
{ id: 'bird', t: `
parrot: Good evening, Nine! Shut the door!` },
{ id: 'bird', t: `
parrot: It's the carburettor! It's always the carburettor!` },
{ id: 'bird', t: `
parrot: Who took my wrench? Who took it? Who took it?` },
{ id: 'bird', t: `
parrot: Cheers! Cheers! To the Volga!` },
{ id: 'bird', t: `
parrot: Pay on Friday! Never pay! Never pay!` },
{ id: 'bird', t: `
parrot: My foot! My foot! Ow, my foot!` },
{ id: 'bird', t: `
parrot: Bravo! Don't scratch the lady!` },
];
// ---------- payphones ----------
export const PAY = [
{ id: 'payphones', t: `
baker: Hello? Is this the bakery?
misha: No, it's a payphone.
baker: Oh, that's a shame. I call every Friday. They used to keep a loaf for me.
misha: I think it's a bank now.
baker: Do they do bread?` },
{ id: 'payphones', t: `
numbers: Attention. Mikhail, Dmitri, Zhenya, Boris. One. Eight. One. Two.
misha: Who is this?
numbers: One. Eight. One. Two. Dress warm.`, code: 1812 },
{ id: 'payphones', t: `
seller: Congratulations! You're our thousandth caller! Can I interest you in a bridge?
misha: You called me. This is a payphone.
seller: Okay, okay. You're smart. Try this one. Dial one, nine, six, one. Tell them Yura sent you.`, code: 1961 },
{ id: 'payphones', t: `
driver: Hey, I'm in the cab, so I'll be quick. Are you ever on the Ring at half past three in the morning?
misha: Every night.
driver: Then watch your mirror at three thirty-three. There's an old trolleybus, no lights on. They took the wires down twenty years ago.
misha: You need some sleep, man.
driver: Yeah? Dial it. Three, three, three. Just don't get in.`, code: 333 },
{ id: 'payphones', t: `
vera: Hello?
misha: Hello?
vera: Oh. I didn't think anyone would pick up.
misha: Dispatcher?
vera: This isn't work. I call this one sometimes. If nobody answers, I can hear the street.
misha: Do you want me to hang up?
vera: No. Just hold it out for a second. That's a bus stop. Thank you, Nine.` },
{ id: 'payphones', t: `
above: Don't turn around.
misha: Who is this?
above: You won't see me. I'm right behind you, about three metres up. I've been here the whole time.
misha: What do you want?
above: Nothing. You're doing okay. Just brake a little earlier. Go on, I've got you.` },
{ id: 'payphones', t: `
operator: Is this Mikhail Orlov? I've got a call for you, from two thousand and four.
misha: From when?
operator: He says he's nine, you locked him out on the balcony, and he's telling Mama.
misha: Put him through. Please. Put him through.
operator: Sorry, sir. He hung up. He says it's okay, he climbed over to the neighbours.` },
{ id: 'payphones', t: `
numbers: Eleven forty-seven. It's a year. It's also a phone number.
misha: What happens if I call it?
numbers: Same as any birthday. Lots of noise, and somebody cries.`, code: 1147 },
];
// ---------- Lyosha's tapes: a tour of the city for somebody who only ever drives through it ----------
export const TAPES = [
{ id: 'tapes', p: [96, -310], n: 'Red Square', t: `
lyosha: Tape one! Red Square! You've driven past it a thousand times, and I bet you've been on it twice. And once you threw up. [laugh] School trip, remember?` },
{ id: 'tapes', p: [-30, -870], n: 'The Bolshoi', t: `
lyosha: This is where Mama met Dad. She says he was forty minutes late. He says he was here the whole time, on the other side of the fountain. They walked round it for forty minutes, the same way. [laugh]` },
{ id: 'tapes', p: [640, -190], n: 'Zaryadye', t: `
lyosha: So this is a bridge that doesn't go anywhere. It goes out over the river, turns around, and comes back. Who built this? I love it.` },
{ id: 'tapes', p: [-820, 640], n: 'The cathedral', t: `
lyosha: When Mama was a kid, there was a swimming pool here. Outside! In the winter! She says you'd be swimming, with snow on your head.` },
{ id: 'tapes', p: [-1620, -1330], n: 'Patriarch\'s Ponds', t: `
lyosha: Patriarch's Ponds. There's only one pond. I checked. When I'm rich I'm going to live right here, and feed these ducks some proper food.` },
{ id: 'tapes', p: [-1660, 110], n: 'Old Arbat', t: `
lyosha: I played here once! With Vitya's guitar! I made forty roubles. And you drove past me! I saw your car!
misha: That was you? I turned the radio up.` },
{ id: 'tapes', p: [-850, -1530], n: 'Pushkin Square', t: `
lyosha: Everybody in Moscow's waited for somebody here. Under Pushkin. I waited two hours once. She never came. But the guy next to me shared his fries, so.` },
{ id: 'tapes', p: [-406, 800], n: 'The House on the Embankment', t: `
lyosha: See all those plaques on the wall? Famous people lived here. The state gave them nice flats, with a view. And then one night, somebody knocked. [sigh] It's kind of how I feel about my loan.` },
{ id: 'tapes', p: [-1600, 1700], n: 'Park Kultury', t: `
lyosha: You taught me to skate here. You said, "Don't look at your feet, look at me." And you skated backwards the whole way round. I never told you this, but I already knew how. I just liked it.` },
{ id: 'tapes', p: [56, -2130], n: 'The circus', t: `
lyosha: That's Nikulin, the clown. There's a car next to him, and you can sit in it. I sat there for an hour once. It was a bad day. It helped, actually.` },
{ id: 'tapes', p: [2560, -712], n: 'Kursky Station', t: `
lyosha: I used to come here and wave at the trains. Mama always said we'd go to the sea next summer. We never went. But people wave back, you know? They think they know you.` },
{ id: 'tapes', p: [-2190, -1090], n: 'The Planetarium', t: `
lyosha: They told us at school that some of those stars are already gone. You're just seeing the light. All the other kids got sad. I thought it was pretty cool.` },
{ id: 'tapes', p: [2020, 1100], n: 'Taganka', t: `
lyosha: The Garden Ring's fifteen point six kilometres. I measured it! Eleven minutes at night. An hour and a half on a Friday.` },
{ id: 'tapes', p: [1540, 640], n: 'The tower at Kotelniki', t: `
lyosha: There's seven of these towers, and in every one the elevator's broken. [chuckle] I love this city. I really do.` },
{ id: 'tapes', p: [410, -960], n: 'Lubyanka', t: `
lyosha: Scariest building in the country, right there. And across the street, the biggest toy shop. You bought me a car in there, a red one. The wheel fell off, and you glued it on backwards. It only turned left. I've still got it.` },
];
export const TAPE_END = { id: 'tapes', t: `
lyosha: That's all of them! Fifteen! You had to walk to every one, because you can't hear them from the car. [laugh] You see what I did?
lyosha: You've been driving round this city for eight years, and you never get out. So that's your birthday present. I got you out of the car.
lyosha: There's something else, too. It's in Tamaz's garage, under a sheet. Happy birthday, Misha. And don't say it uses too much gas.
misha: [sniff] It does use too much gas.
misha: Thank you, Lyosha.` };
// ---------- the cats of Moscow ----------
export const CATS = [
  [96, -262, 'Kremlin', 'He guards the wall. Nobody asked him to'], [226, -170, 'Nine Domes', 'He\'s only got one, but it\'s soft'], [-30, -860, 'Prima', 'She never comes to rehearsals'], [430, -940, 'Major', 'He knows everything, and he says nothing'],
  [-850, -1490, 'Verse', 'He\'s waiting for somebody too'], [-1660, 80, 'Busker', 'He\'ll sing for a sausage. Please don\'t give him one'], [-1590, -1330, 'Annushka', 'She\'s already spilled it'], [-440, 830, 'Tenant', 'Flat 137. No plaque yet'],
  [-1580, 1650, 'Skate', 'He\'s got no brakes'], [80, -2100, 'Clown', 'He falls off things on purpose'], [1500, 660, 'High-Rise', 'He refuses to take the stairs'], [2010, 1060, 'Transfer', 'He changes here for the Circle Line'],
];
// ---------- the news on the phone: what the city makes of it ----------
export const NEWS = {
  monday: ['Warmest Monday of the year', 'Nobody did any work. Nobody noticed.'], fares: ['Carp seen under the bridge', 'It\'s the size of a small dog and it seems to know where it\'s going, anglers say.'], sunday: ['Light bulbs last longer', 'If nobody jumps at them, a study has found.'], lesson: ['Ice cream vans are back', 'The city has allowed music until nine.'], sea: ['Trains to the south sell out', 'Half of Moscow is going to the sea. The other half is talking about it.'], dad: ['Teacher, 71, beats eleven at once', 'The chess took place in the hall of a hostel. The twelfth player had gone to get his glasses.'], plates: ['Smell of dumplings in an industrial area', 'Residents ask whoever it is to carry on.'],
  night: ['Taxi app apologises again', 'A fault gave every passenger five stars last night. "It was the happiest night in our history," says the company.'], lost: ['Accountant is missing, his parrot-green sofa isn\'t', 'Neighbours at Patriarch\'s Ponds heard "furniture, and then an opinion".'], cake: ['Two men fall down the stairs of a five-storey building. Twice', 'The building has no lift. The men have no comment.'], volga: ['The Reka 24 turns sixty', 'Owners say that it still starts first time, if you ask politely.'],
  sixty: ['Opera singer appeals for stolen parrot', '"He knows my whole repertoire, and all of my creditors."'], quiet: ['Fog on the embankments', 'Drivers are asked to stay at home. One man has been found at a warehouse. The police call it an accident at work.'], cards: ['Pensioner barred from ninth casino', '"She was very charming about it," says the ninth casino.'], tail: ['Koltso named employer of the year', 'The jury praised its "very low staff turnover".'], interview: ['Shooting near a cafe on Tverskaya', 'Nobody was hurt. The syrniki have been taken as evidence.'],
  stars: ['Savin opens a playground', 'The founder of Koltso gave the city eleven swings and a short speech about responsibility.'], collect: ['Why are we borrowing more?', 'Four people in ten owe a month\'s wages or more. The other six are lying, says an expert.'], doctor: ['Night clinic reports an epidemic of falls', 'The knife was already on the floor, every single patient insists.'], freight: ['Traffic: a lorry on the wrong side', 'Of everything.'], orbita: ['Nightclub robbed by a man with beautiful handwriting', 'The receipt had a heart on it.'], distance: ['Weather: cold, and further apart', 'The two banks of the river are the same distance as yesterday, it only feels like more.'],
  locker: ['Something ticks at Kursky Station', 'It turned out to be a clock. The bomb squad had it repaired.'], books: ['Bookstall burns on the Arbat', 'Firemen saved the second volume of everything.'], cleaner: ['Hotel guest leaves without his mirror', 'And without his carpet, his curtains and a large stain.'], race: ['Taxi seen at 180 km/h', 'The Taxi Drivers\' Union: "That\'s impossible. We\'ve all tried."'], wet: ['Shots on the embankment', 'The fish are being questioned.'], forty: ['Seventh fire this month', 'Insurance companies are beginning to believe in arson.'], heli: ['Helicopter lands where it isn\'t allowed to', 'It was polite about it.'],
  embers: ['Flower shop burns, florist is alive', '"I\'d ordered the tulips for a wedding," she says.'], minutes: ['Courier, 19, dies at a warehouse', 'The company calls it an accident at work. It can\'t say which work.'], wake: ['Who was Konstantin?', 'A drawing of a scooter has appeared on a wall. Nobody\'s painting over it.'], hat: ['The most honest hat in Moscow', 'It was found on a bench with two hundred thousand roubles in it. The owner says that it\'s a bit less than he remembers.'],
  voice: ['Telephone exchange fault', 'For eleven minutes last night, half of the couriers in Moscow had nobody to tell them where to go. Several of them went home.'], captain: ['Drawer opens in police archive', 'By itself, says a captain, and she isn\'t smiling.'], armored: ['Cash van arrives lighter', 'The guards remember nothing, except that somebody told them to fasten their seat belts.'], truth: ['Bridge closed for one hour', 'Somebody had left a pair of shoes on the railing. They\'d been polished.'], burn: ['Lorries burn at Koltso warehouse', 'The company calls it "a planned reduction".'],
  rollcall: ['Couriers disappear', 'Twelve parcels are late. For the first time in ten years, nobody\'s ringing about it.'], brakes: ['Lorry stopped by a taxi', 'Witnesses say that it leaned on him, "like a drunk friend".'], birth: ['Boy born at the night clinic', 'Three kilos four hundred. He\'s already had more visitors than the mayor.'], mole: ['The best restaurants for a secret', 'Number one is still a garage.'], switch: ['Koltso\'s cars spend a night in the wrong places', 'Eleven vehicles visited a swimming pool, a cemetery and a children\'s theatre. "We were given an address," says a driver.'], bus: ['Yellow bus causes chaos', 'Passengers threw their shopping at a jeep. The jeep has filed a complaint about a watermelon.'], roof: ['Man seen on roof', 'He was enjoying the view, say the people who were shooting at him.'], yoghurt: ['Yoghurt recall', 'Some of the pots contain documents.'],
  one: ['An old man finally sleeps', 'Neighbours heard nothing for a whole night, and rang the police.'], strike: ['Taxis stop. All of them', 'For the first time since 1905 you could hear the clock on the Spassky Tower from the Ring.'], onair: ['"If you hear your own name, sit down"', 'At eleven last night the windows were lit up along the whole Garden Ring.'], laps: ['A Volga is dancing on its own on the Ring', 'It\'s only a rumour, but eleven taxi drivers have sworn to it.'], first: ['Mechanic pays off his debt after 26 years', 'It was a tow truck. He\'s asked for a receipt. He\'d like to frame it.'],
  zero: ['Forty-one thousand people owe nothing', 'Nobody knows who did it. Somebody\'s writing "Thank you" on the pillars of the bridges, in different handwriting.'], witness: ['State versus Savin', 'The witness is a taxi driver. Asked for his profession, he said, "I listen."'], seat: ['Koltso has a new head', 'There\'ll be no changes, says the company. The new man takes the stairs.'],
  tram: ['Cat found', 'The notice has been taken down. Somebody\'s drawn a trolleybus on the back of it.'], gravity: ['Taxi driver wins dance contest', 'The jury wept. The jury was one man.'], wedding: ['The best wedding picture of the year', 'The groom has a crumb on his chin.'], exact: ['The clock on the Spassky Tower was late', 'By a second and a half. An anonymous caller informed us, and apologised.'], consult: ['Taxi over Moscow', 'Forty people rang us. All of them had been sitting at Patriarch\'s Ponds, and all of them had been drinking apricot juice.'], league: ['"Beaten by a taxi"', 'It\'s written in gold letters on a blue coupe. The owner\'s father is very proud.'],
};
// ---------- small meetings in the street ----------
export const MEET = {
  tourist: { id: 'meetings', a: `
tourist: Excuse me! I'm looking for the underground river! My guidebook says it's right here!
misha: It is. It's under the street.
tourist: So how do I see it?
misha: You don't. It's underground.
tourist: I flew nine hours for this!
misha: [chuckle] Get in. I'll show you something better.`, b: `
tourist: Oh wow. It looks like a cake! Thank you! This is so much better than a river!` },
  robbed: { id: 'meetings', a: `robbed: Hey! He took my bag! Stop him! Somebody stop him!`, b: `
robbed: Oh my God, thank you! Nobody ever helps! Here, take this. Please, take it.`, c: `robbed: It's okay. You tried. Everybody else just stood there filming.` },
  stuck: { id: 'meetings', a: `
stuck: Hey! Can you give me a push? It won't start, and I'm really late!
misha: Sure. Put it in neutral.`, b: `
stuck: Yes! It's running! Thank you, man! What do I owe you?
misha: Nothing. Go!` },
};

// what the player does gets into the paper too: [deed, how often, headline, text]
export const PAPER = [
  ['crash', 5, 'Bumper found on the Garden Ring', 'And another. Police ask the owner of either to come forward.'],
  ['crash', 20, 'Panel beaters report best week in ten years', '"It\'s always the same yellow paint," says one. "I\'d like to thank whoever it is."'],
  ['crash', 60, 'City to raise insurance for everybody', 'Officials will not say whose fault it is. They say only that he drives a taxi.'],
  ['dead', 1, 'Driver sought after death on crossing', 'Witnesses describe a car that did not stop. Flowers have been left at the kerb.'],
  ['dead', 8, '"Stay on the pavement": city warns walkers', 'Police say the deaths of the past days may be connected.'],
  ['chase', 1, 'Police lose car in centre of Moscow', '"It was in front of us," an officer explains, "and then it wasn\'t."'],
  ['chase', 5, 'Fifth chase ends without an arrest', 'The traffic police have asked for faster cars. The ministry has offered them a leaflet.'],
  ['busted', 1, 'Taxi driver held, then released', 'He is said to have given the duty officer a lift home.'],
  ['rides', 5, 'Five stars and a conversation', 'Passengers write to us about a driver who remembers their names. We are looking for him.'],
  ['rides', 15, 'Our readers\' favourite taxi driver', 'Forty-one letters, one cake and a proposal of marriage have arrived at our office. He has not collected them.'],
  ['clean', 3, 'A quiet week on the roads', 'Nobody can explain it.'],
];

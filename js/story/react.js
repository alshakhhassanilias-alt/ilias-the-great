// What people in the car say about the way you drive, and what friends say later about what you did.
// crash, person (you hit somebody), fast, path (on the pavement), cops, red (through a red light), good (a while of careful driving)
const T = `
tamaz crash|My bumper! Misha, my bumper!|I just painted that!|That's coming out of your lunch.|She felt that. I felt that.
tamaz person|Misha! You hit a man!|Oh my God. Oh my God. Keep going? Stop? What do we do?|What are you doing?! That was a person!
tamaz fast|She can do it. I'm not sure I can.|If something rattles, I don't want to know.|Slow down! I've got a wife! I like her!
tamaz path|This is the pavement! The pavement, Misha!|There's no road here! There's a bench!
tamaz cops|Police! Act normal! No, not that normal!|I haven't paid my insurance. I'm just saying.
tamaz red|That was red.|In Tbilisi we call that dark green.
tamaz good|You see? She likes it when you're gentle.|Listen to that engine. Beautiful.
mama crash|Mikhail!|Thirty-one years and not one scratch. And you?|I'm not saying anything.
mama person|Misha! Stop the car! You hit somebody!|Oh God. Misha, what have you done?
mama fast|Is somebody chasing us? No? Then slow down.|I'd like to get there, Misha. In one piece.
mama path|People walk here, Misha.|I raised you better than this pavement.
mama cops|Pull over. Say sorry. Tell them your mother's in the car.|What did you do? Don't tell me.
mama red|That was red. I saw it. You saw it.|What does red mean, Misha?
mama good|That's nice. That's how you do it.|You see? Nobody spilled anything.
kostya crash|Whoa! Did we mean to do that?|I bit my tongue!|Okay! Okay, I'm awake!|Is that bad? That sounded bad.
kostya person|Oh no. Oh no, oh no. Is he getting up?|Misha! That was a guy! That was a whole guy!
kostya fast|Faster! No, wait. Slower. No, faster!|This is so much better than a scooter!
kostya path|Are we allowed to do this?|I do this on my scooter all the time!
kostya cops|Are they for us? Oh man, they're for us.|Go, go, go, go, go!
kostya red|Was that one red? I think that was red.|I closed my eyes. Did we make it?
kostya good|You're really smooth, you know that?
dasha crash|Ow! Seat belts exist for a reason, I guess.|I'm fine. I'm fine! Watch the road!|Do you drive everyone like this?
dasha person|Misha! You just hit someone!|Oh my God. We have to stop. We have to call somebody!
dasha fast|I'd like to live long enough to publish this!|Are we late, or are you showing off?
dasha path|That's a pavement! There are people on it!|Great. Now I'm an accessory.
dasha cops|Police. Of course. Perfect.|If they ask, I'm a passenger.
dasha red|That was red!|I'm going to pretend I didn't see that.
dasha good|This is nice, actually. I'd forgotten you can just drive.
vera crash|I heard that on the radio once. It's a lot worse in person.|Ah! Is it always like this?
vera person|Misha, no! Somebody's down! Back there!|Oh no. Oh no, Misha.
vera fast|On the map you were just a dot. A slow little dot.|Should we be going this fast?
vera path|This isn't on the map! This isn't a road!
vera cops|There's a car behind us. And one on the left. Sorry. Old habit.
vera red|That light was red, Nine.|You know I used to write those down?
vera good|I like this. I like just looking out.
belsky crash|I'm going to die in a taxi!|I'm insured! I'm very insured!
belsky person|You hit somebody! You hit somebody!|I didn't see that. I'm not even here.
belsky fast|Faster! No! Not that fast!
belsky path|What are you doing?!
belsky cops|No police! Please, no police!
belsky red|Yes! Good! Ignore them all!
lida crash|Oh! Okay. Wow. Are you all right?|Is this your first day?
lida person|Oh my God! Stop! You hit someone!
lida fast|I'm not in that much of a hurry!
lida path|Um, I think the road's over there.
lida cops|Are those for you?
lida red|Wasn't that red?
lida good|You're a good driver. My dad drives like he's angry at the road.
seven crash|I've had worse.|Careful. I'm full of holes.
seven person|He'll live. Probably.|That's not your job. That's mine.
seven fast|I'm not in a hurry.
seven path|Subtle.
seven cops|Don't stop.|I've got a gun, no papers, and a fever. Don't stop.
seven good|You drive like nobody's watching. That's good.
rustam crash|Look at the road.|Again?
rustam person|Leave him.|Don't look back. It doesn't help.
rustam fast|There's no hurry. He isn't going anywhere.
rustam path|You're drawing attention.
rustam cops|Lose them. Quietly.
rustam red|Hm.
rustam good|You're calm tonight. Good.
zina crash|My hip!|Do that again, dear, and I'm taking the wheel.
zina person|Well, that one's folded.|Misha! That was a person, dear!
zina fast|Ooh! I haven't gone this fast since nineteen seventy-one!
zina path|There's a perfectly good road, dear.
zina cops|Don't worry. I'll cry. I'm very good at it.
zina red|A red one. We'll pretend it was a heart.
zina good|You've got nice hands. For driving. You'd be terrible at cards.
vika crash|Hey! There's two of us in here!|Watch it! I'm shaped like a balloon!
vika person|You hit somebody! Misha!
vika fast|If I have this baby at a hundred kilometres an hour, I'm naming it after you!
vika path|Not the kerb! Not the kerb!
vika cops|Tell them I'm in labour! I'll scream!
vika good|He likes it when you drive like this. He's stopped kicking.
semyon crash|Hold on, Valentin!|We're all right. We're all right, aren't we?
semyon person|Good heavens! You've knocked somebody over!
semyon fast|We've got all afternoon, you know.
semyon path|I don't think this is the way.
semyon red|My wife used to drive like that. Lovely woman.
semyon good|He's gone to sleep. You've got a gift.
arina crash|Ah! I just forgot the whole nineteenth century!|My notes!
arina person|Oh my God! You hit someone! Stop!
arina fast|Yes! Yes, this is what I'm talking about!
arina path|Is this a shortcut? Please say it's a shortcut!
arina cops|I can't be arrested! I've got an exam!
arina red|That was red! I didn't see anything! Go!
igor crash|The ring! I dropped the ring!|Is that a sign? That's a bad sign.
igor person|You hit somebody! Today of all days!
igor fast|I feel sick.
igor path|Oh God. Oh God.
nastya crash|Ow! Igor, are you okay?
nastya person|Stop! You hit somebody!
nastya fast|Could you slow down, please?
misha crash|Oh, come on!|Great. Tamaz is going to kill me.|That was my fault. That was... mostly my fault.|Sorry! Sorry.|Ah, not the door.
misha person|Oh no. No, no, no.|Where did he come from?!|Oh God. Please get up.|What did I do?
misha fast|Okay. Okay, that's fast enough.|Come on, girl. Come on.
misha path|Sorry! Coming through! Sorry!|This is not the road. I know it's not the road.
misha cops|Oh, not now.|Okay. Think. Side streets.|I'm just a taxi! Go and chase somebody else!
misha red|That was orange.|Nobody saw that.
misha good|There we go. Just me and the road.
`;
export const REACT = {}; for (const l of T.trim().split('\n')) { const [h, ...L] = l.split('|'), [w, k] = h.split(' '); (REACT[w] ??= {})[k] = L; }
// passengers of ordinary taxi rides, in three temperaments
const MOOD = {
  cross: { crash: ['That\'s it. I\'m not paying for this.', 'Do you even have a licence?'], person: ['Stop the car! You hit somebody!'], fast: ['Slow down! Right now!'], path: ['Get off the pavement!'], cops: ['Wonderful. The police.'], red: ['That was a red light!'] },
  timid: { crash: ['Oh my God. Oh my God.', 'Could you... could you please not do that?'], person: ['You hit someone! Let me out! Please!'], fast: ['I\'m going to close my eyes now.'], path: ['Is this safe? This isn\'t safe!'], cops: ['Are they after us? I didn\'t do anything!'], red: ['It was red. It was definitely red.'] },
  jolly: { crash: ['Whoa! [laugh] Do that again!', 'Best taxi ride of my life!'], person: ['Dude! You hit a guy!'], fast: ['Yes! Go on! Faster!'], path: ['Off road! I love it!'], cops: ['[laugh] Are we in a car chase?'], red: ['Red\'s just a colour, right?'] },
};
const WHO = { student: 'timid', bride: 'jolly', chess: 'cross', nurse: 'cross', actor: 'jolly', programmer: 'timid', granny: 'cross', builder: 'jolly', spy: 'cross', singer: 'timid', cook: 'jolly', poet: 'timid', boy: 'timid', judge: 'cross', groom: 'jolly', diver2: 'jolly', twin: 'jolly', widower: 'timid', teacher: 'cross', magician: 'jolly', mover: 'cross', linguist: 'timid', night: 'cross', runner: 'jolly' };
for (const w in WHO) REACT[w] = MOOD[WHO[w]];
// ---------- what friends say about it later. what = the deed, n = how often it takes, who, not before / not after a mission ----------
export const DEEDS = [
{ id: 'deeds', what: 'dead', n: 1, who: 'mama', no: 'epilogue', t: `
mama: Misha, they said on the news that a taxi killed somebody today.
misha: Did they?
mama: A yellow one. I turned it off. I told Galya there's thousands of yellow ones.
misha: Mama...
mama: There's thousands of them, Misha. Isn't there?` },
{ id: 'deeds', what: 'dead', n: 6, who: 'tamaz', no: 'epilogue', t: `
tamaz: I washed your car while you were asleep.
misha: You didn't have to do that.
tamaz: It wasn't mud, Misha.
tamaz: I'm not asking. But if it happens again, I'm going to ask.` },
{ id: 'deeds', what: 'dead', n: 14, who: 'kostya', after: 'twelve', no: 'minutes', t: `
kostya: People are saying stuff about you. At the depot.
misha: What stuff?
kostya: That you're scarier than Seven. I told them you bought me ice cream.` },
{ id: 'deeds', what: 'dead', n: 18, who: 'vera', after: 'minutes', t: `
vera: I used to keep count of the ones Savin sent people after.
misha: Why are you telling me that?
vera: Because I've started counting yours. And I don't like the number.` },
{ id: 'deeds', what: 'crash', n: 14, who: 'tamaz', t: `
tamaz: I've got your bumper here.
misha: Which one?
tamaz: All of them! I've got five of them! I could build a bench!` },
{ id: 'deeds', what: 'crash', n: 45, who: 'tamaz', t: `
tamaz: The man who sells me headlights sent me a fruit basket.
misha: That's nice.
tamaz: It's because of you, Misha! He's buying a boat!` },
{ id: 'deeds', what: 'chase', n: 1, who: 'kostya', after: 'twelve', no: 'minutes', t: `
kostya: Was that you? On the Ring? With all the police cars?
misha: No.
kostya: It had your number on it!
misha: Then why are you asking?
kostya: Because it was so cool!` },
{ id: 'deeds', what: 'chase', n: 2, who: 'mama', no: 'epilogue', t: `
mama: A policeman came by. A very polite one. He asked if I know where you were yesterday.
misha: What did you tell him?
mama: That you were here, eating. Were you eating, Misha?` },
{ id: 'deeds', what: 'busted', n: 1, who: 'tamaz', t: `
tamaz: I got a call from the police station.
misha: Oh no.
tamaz: They wanted to know if I'd come and get you. I said, "Can you keep him till Thursday?"` },
{ id: 'deeds', what: 'rides', n: 5, who: 'mama', t: `
mama: The woman from the third floor was in your taxi. She said you were very polite.
misha: What did she really say?
mama: That you need a haircut.` },
{ id: 'deeds', what: 'clean', n: 3, who: 'tamaz', t: `
tamaz: I looked at your car today. There's nothing wrong with it.
misha: So?
tamaz: So I'm worried! Are you ill? Are you even driving it?` },
];

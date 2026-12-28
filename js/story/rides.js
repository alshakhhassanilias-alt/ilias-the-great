// Taxi shifts: passengers who are not part of the plot. who = [character, voice]
const P = (n, id, voice, sp, col = '#d8d0c0') => ({ name: n, id, voice, sp, col });
export const RIDERS = {
  student: P('Student', 'male-adult-04', 'am_puck:.8+am_echo:.2', 1.12), bride: P('Bride', 'female-party-02', 'af_bella:.5+af_nova:.5', 1.08), chess: P('Chess player', 'male-adult-13', 'bm_fable:.5+bm_lewis:.5', .93), nurse: P('Nurse', 'female-adult-05', 'af_nicole:.7+af_heart:.3', .97),
  actor: P('Actor', 'business-male-01', 'bm_george:.5+bm_fable:.5', .98), programmer: P('Programmer', 'male-adult-11', 'am_liam:.5+am_adam:.5', 1.05), granny: P('Pensioner', 'female-adult-02', 'bf_isabella:.6+bf_emma:.4', .9), builder: P('Builder', 'construction-male-08', 'am_fenrir:.7+am_onyx:.3', 1), spy: P('Man in a hurry', 'business-male-02', 'bm_daniel:.8+bm_fable:.2', 1), singer: P('Singer', 'female-adult-11', 'af_nova:.4+af_kore:.6', 1), cook: P('Cook', 'male-adult-06', 'am_echo:.6+am_puck:.4', 1.05), poet: P('Poet', 'female-adult-14', 'bf_lily:.5+bf_alice:.5', .95),
  boy: P('Boy with a cage', 'male-adult-17', 'am_puck:.6+af_sky:.4', 1.1), judge: P('Judge', 'business-female-04', 'bf_emma:.7+af_kore:.3', .95), groom: P('Best man', 'male-adult-09', 'am_echo:.4+am_puck:.6', 1.12), diver2: P('Window cleaner', 'construction-male-08', 'am_liam:.6+am_echo:.4', 1.02), twin: P('Twin', 'female-adult-08', 'af_nova:.6+af_sky:.4', 1.06), widower: P('Man with a cake', 'male-adult-02', 'bm_lewis:.7+am_santa:.3', .9),
  teacher: P('Geography teacher', 'female-adult-14', 'bf_alice:.6+bf_lily:.4', .96), magician: P('Magician', 'business-male-02', 'bm_fable:.8+am_puck:.2', 1.02), mover: P('Man with a sofa', 'male-adult-05', 'am_fenrir:.5+am_adam:.5', 1), linguist: P('Interpreter', 'business-female-02', 'af_aoede:.6+af_nicole:.4', 1.04), night: P('Night guard', 'security-male-01', 'am_onyx:.6+am_santa:.4', .92), runner: P('Marathon runner', 'male-adult-11', 'am_michael:.6+am_puck:.4', 1.08)
};
export const RIDES = [
  ['student', 'locker', 'books', `
student: Can you go slow? I've got an exam at nine, and I'm not ready.
misha: What's the exam?
student: Ethics.
misha: And you want me to make you late on purpose.
student: [groan] Okay, fine. Drive normal.`],
  ['bride', 'cafe', 'bar', `
bride: Don't ask about the dress.
misha: I wasn't going to.
bride: I'm not running away, okay? I'm just marrying somebody else.
misha: Does he know?
bride: He will in about ten minutes.`],
  ['chess', 'books', 'flowers', `
chess: Why did you take the Ring?
misha: There's a jam on the boulevard.
chess: Hm. I'd have gone by the river.
misha: Do you want to drive?
chess: I don't have a licence.`],
  ['nurse', 'clinic', 'kostya', `
nurse: Just drive, please. I've been on my feet for twenty hours.
misha: Should I turn the radio off?
nurse: No, leave it. I like it when somebody's just talking about the weather.
misha: Rough night?
nurse: One born, one died. So, normal.`],
  ['actor', 'club', 'cafe', `
actor: You don't recognise me, do you?
misha: Should I?
actor: I'm on TV! The detective show! I was the dead guy in episode four!
misha: Oh yeah. You were good. Really still.
actor: Thank you! Nobody notices that! It's hard!`],
  ['programmer', 'studio', 'hostel', `
programmer: I work on this app, you know. The one you're using.
misha: So it's you. It always says I've arrived when I haven't.
programmer: Yeah, that's on purpose. It gets people down the stairs.
misha: I sat outside for eleven minutes last night because of that.
programmer: I'm giving you five stars.`],
  ['granny', 'mama', 'clinic', `
granny: Drive nicely, dear, I've got a melon on my lap.
misha: Is it for somebody in hospital?
granny: It's for my doctor. He's so thin!
misha: Isn't he meant to be looking after you?
granny: Well, somebody has to look after him! Watch that bump!`],
  ['builder', 'store2', 'home', `
builder: See that building? I built that. That one, too.
misha: Do you live in one of them?
builder: [laugh] On my pay? I live in a trailer.
misha: Which one's the best?
builder: The one with the crooked balcony. I was in love that week. Couldn't see straight.`],
  ['spy', 'lawyer', 'locker', `
spy: Go round the block again, please.
misha: Is somebody following you?
spy: No. That's what's bothering me.
misha: What did you do for work?
spy: I just retired. I can't tell you from what.`],
  ['singer', 'tsar', 'club', `
singer: Do you mind if I warm up my voice?
misha: Go ahead.
singer: Actually, no. I'm too nervous. What if I forget the words?
misha: Do people notice?
singer: No. I just go "la la la" and point the mic at them.`],
  ['cook', 'bar', 'store3', `
cook: Do I smell of dill?
misha: A little bit, yeah.
cook: Fourteen hours! My wife makes me sleep on the couch when we do the dill soup!
misha: Is it good, at least?
cook: It's amazing. I hate it.`],
  ['poet', 'widow', 'bank', `
poet: What rhymes with overdraft?
misha: I don't know. Daft?
poet: Oh, that's good. That's really good. Can I use that?
misha: Sure.
poet: I'll put your name in the book. Nobody buys them, but still.`],
  ['boy', 'studio', 'tsar', `
boy: Can you drive really quietly? I've got an owl in here.
misha: You've got a what?
boy: An owl! She was on the tram, all by herself. I'm taking her to the bird people at the Kremlin.
misha: Does she bite?
boy: Yeah. A lot.`, 'gentle'],
  ['judge', 'police', 'pent', `
judge: Are you always this quiet, or is it because I'm a judge?
misha: I didn't know you were a judge.
judge: Oh. Well, now you do.
misha: I wasn't speeding.
judge: You were, a bit. It's fine. I'm off duty.`],
  ['groom', 'tailor', 'cafe', `
groom: Faster! I've got the rings! I'm the best man, and I've got the rings!
misha: How late are we?
groom: They already said yes! They're just standing there!
misha: Hold on.
groom: Oh no. I dropped one. Don't brake! I dropped it! Okay, brake! Got it! It was in my shoe!`, 'quick'],
  ['diver2', 'bank', 'bar', `
diver2: Do you mind if I lie down back here? I've been hanging off a building since six.
misha: You wash windows?
diver2: Forty-first floor. There's a girl on thirty-six. We've been waving at each other for two years.
misha: Have you talked to her?
diver2: She wrote something on the glass today. It was backwards! I couldn't read it!`],
  ['twin', 'hostel', 'clinic', `
twin: Have I been in your car before?
misha: I don't think so.
twin: Then that was my sister. We're twins. Was she crying?
misha: Yeah. A bit.
twin: Our dad's in hospital. We take turns, so she can sleep. He thinks we don't know that he knows.`],
  ['widower', 'sober', 'widow', `
widower: Take the corners slowly, please. I made a cake.
misha: Is it somebody's birthday?
widower: No. It's for a lady on the second floor. I've been wanting to talk to her for four years.
misha: What happened?
widower: I had to learn how to make a cake.`, 'gentle'],
  ['teacher', 'books', 'four', `
teacher: Do you know where this river starts?
misha: No idea.
teacher: In a swamp. It's this wide. You can step over it. I take my class there every June.
misha: Do they like it?
teacher: They complain the whole way. And then they jump over it about a hundred times.`],
  ['magician', 'club', 'zina', `
magician: Pick a card.
misha: I'm driving.
magician: Okay, then think of one. Got it? Now look in your glove box.
misha: There's a queen of spades in my glove box!
magician: Was that your card?
misha: No.
magician: [sigh] No. It never is.`],
  ['mover', 'store2', 'kostya', `
mover: I sold my sofa today. I'm going to visit it.
misha: You're visiting your sofa?
mover: Eleven years, man! My wife said it's me or the sofa.
misha: So you picked your wife.
mover: Yeah. I mean, it's early days.`],
  ['linguist', 'lawyer', 'exact', `
linguist: Sorry, can we not talk? I've been talking for two people all day.
misha: Sure.
linguist: I'm an interpreter. It was a divorce. He'd say something horrible, and I had to say it to her, too.
misha: That sounds awful.
linguist: At the end she said she'd miss him. And he said, tell her I know. And I had to say that, too.`],
  ['night', 'store3', 'mama', `
night: I'm a night guard at a warehouse. It's empty. There's nothing in it.
misha: So what are you guarding?
night: The door, they said.
misha: And how's the door?
night: Really good, actually.`],
  ['runner', 'thu', 'flowers', `
runner: Go, go! I'm running a marathon!
misha: You're in a taxi.
runner: Just for the middle bit! Nobody watches the middle bit!
misha: That's cheating.
runner: Oh no. That's my wife, with the water. Drive! Drive!`, 'quick'],
];

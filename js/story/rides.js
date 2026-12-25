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
student: Can you go slowly? I've got an exam at nine, and if I'm late enough, it doesn't count.
misha: What's the subject?
student: Ethics.
misha: And you want me to help you skip it.
student: See? You've passed.`],
  ['bride', 'cafe', 'bar', `
bride: Don't ask about the dress.
misha: I wasn't going to.
bride: Everybody asks. I'm not running away. I'm running to. It's a different groom.
misha: Does he know?
bride: He's a cook. He's got a break until ten.`],
  ['chess', 'books', 'flowers', `
chess: You took the Ring. Interesting. I'd have sacrificed the boulevard.
misha: There's a traffic jam on the boulevard.
chess: There's always a jam. The question's who benefits from it.
misha: Do you play all the time?
chess: No. When I sleep, I only analyse.`],
  ['nurse', 'clinic', 'kostya', `
nurse: Just drive. I've been standing for twenty hours.
misha: Would you like me to turn off the radio?
nurse: No, leave it. Someone was born tonight, and someone else wasn't saved. I like it when somebody talks about the weather.
misha: Rain till morning. Then clear.
nurse: Thank you. That's exactly what I needed.`],
  ['actor', 'club', 'cafe', `
actor: Do you recognise me?
misha: Should I?
actor: I was the corpse in episode four. Everybody said that I had presence.
misha: You looked very dead.
actor: You saw it? Say it again. Say it slower.`],
  ['programmer', 'studio', 'hostel', `
programmer: I wrote part of the app that you're using.
misha: The part that says I've arrived when I haven't?
programmer: That's a feature. It makes people come downstairs.
misha: I've waited for eleven minutes under that feature.
programmer: I'm giving you five stars. Please don't tell anyone where I live.`],
  ['granny', 'mama', 'clinic', `
granny: Young man, I've got a melon with me. Drive as if it were a baby.
misha: Is it for the hospital?
granny: It's for the doctor. My blood pressure's fine. I'm worried about his.
misha: He's a lucky man.
granny: He's thin. He's a thin, thin doctor. Mind the bump! Mind the melon!`],
  ['builder', 'store2', 'home', `
builder: You see that building? I built it. And that one. And that one, but don't lean on it.
misha: Which one do you live in?
builder: None. I live in a wagon. I've got a view of all of them.
misha: And if you could choose?
builder: That one there, with the crooked balcony. That's my balcony. I was in love.`],
  ['spy', 'lawyer', 'locker', `
spy: Go round the block twice, please.
misha: Is somebody following you?
spy: No. That's what worries me. Somebody always used to.
misha: Did you retire?
spy: On Monday. Nobody's opened my letters since. It's very lonely.`],
  ['singer', 'tsar', 'club', `
singer: Do you mind if I warm up my voice?
misha: Go ahead.
singer: On second thoughts, no. If you like it, you'll cry, and if you don't, I will.
misha: What do you sing?
singer: Songs about taxi drivers. They always leave in the third verse.`],
  ['cook', 'bar', 'store3', `
cook: Smell my hands.
misha: I'd rather not.
cook: Dill! Fourteen hours, and it's still dill! My wife says that I'm a salad.
misha: There are worse things to come home as.
cook: You've got a good heart. I'm leaving you a cutlet. Don't thank me, it's from yesterday.`],
  ['poet', 'widow', 'bank', `
poet: What rhymes with "overdraft"?
misha: Giraffed.
poet: That isn't a word.
misha: It isn't my overdraft.
poet: I'm going to use it. I'll send you a copy. Nobody'll read it, but you'll be in it.`],
  ['boy', 'studio', 'tsar', `
boy: Could you drive really, really smoothly? There's an owl in here. She's just gone to sleep.
misha: It's the middle of the day.
boy: That's what I mean.
misha: Where did you get an owl?
boy: She was on the tram. She'd gone past her stop. I'm taking her to the Kremlin, there are falcons there, they'll know what to do.`, 'gentle'],
  ['judge', 'police', 'pent', `
judge: Drive as you normally would. Pretend that I'm not a judge.
misha: You weren't one until you said so.
judge: Thirty years. People tell me the truth only when I've got a hammer.
misha: I've got a meter. It works the same way.
judge: And does anyone ever appeal?
misha: Every Friday, after midnight.`],
  ['groom', 'tailor', 'cafe', `
groom: Faster! I've got the rings! I've got the rings, and he hasn't got the rings!
misha: How late are we?
groom: They've already said yes! They're standing there with their hands out!
misha: Hold on to something.
groom: Not to the rings! I've dropped a ring! Don't brake! Yes, brake! I've got it! It was in my shoe!`, 'quick'],
  ['diver2', 'bank', 'bar', `
diver2: Do you mind if I sit on the floor? I've been on the forty-first storey since six. Seats feel like showing off.
misha: What do you see up there?
diver2: People, not working. They look so busy when the door opens.
misha: Do they ever wave?
diver2: One. On thirty-six. We've been waving for two years. Today she'd written something on the glass.
misha: What?
diver2: It was the wrong way round! I've got to look it up in a mirror!`],
  ['twin', 'hostel', 'clinic', `
twin: Have I been in your car before?
misha: I don't think so.
twin: Good. Then it was my sister. Was she crying?
misha: I can't tell you about other passengers.
twin: You've got a kind face. I'm going to pretend that I'm her for an hour, so that she can sleep.
misha: At the hospital?
twin: Our dad's there. He knows perfectly well. He's never said a word.`],
  ['widower', 'sober', 'widow', `
widower: Slowly round the corners, please. It's a honey cake. I made it myself.
misha: Is it a birthday?
widower: It's a Tuesday. She lives on the second floor. I've been meaning to go up for four years.
misha: What stopped you?
widower: I couldn't bake.`, 'gentle'],
  ['teacher', 'books', 'four', `
teacher: Do you know where the Moskva rises?
misha: Somewhere to the left?
teacher: In a bog, near Starkovo. It's about as wide as a trouser leg. Nobody believes me until I take them there.
misha: You take them?
teacher: Every June, the whole class. They step across it, one after the other. And then they come home, and they stand on the bridge, and for the first time in their lives they're quiet.`],
  ['magician', 'club', 'zina', `
magician: Pick a card.
misha: I'm driving.
magician: Of course. Then think of one. ...Have you got it?
misha: Yes.
magician: It's in your glove compartment.
misha: ...There's a queen of spades in my glove compartment.
magician: Was that the one?
misha: No.
magician: No. It never is. But everybody looks.`],
  ['mover', 'store2', 'kostya', `
mover: I've sold the sofa, but the buyer's vanished. So I'm visiting it.
misha: You're visiting a sofa?
mover: I left it at a friend's. Eleven years, we had. You can't just put that on the internet.
misha: Would you take it back?
mover: My wife said, it's me or the sofa.
misha: And?
mover: I'm still thinking about it. That's why I'm in a taxi.`],
  ['linguist', 'lawyer', 'exact', `
linguist: Please don't say anything. I've been speaking for two people since eight o'clock.
misha: ...
linguist: They were getting divorced. He'd say something terrible, and I'd have to say it too. In a nice voice.
misha: ...
linguist: At the end she said something, and I couldn't translate it. There isn't a word. It's when you're angry that you're going to miss someone.
misha: Mama calls it Sunday.
linguist: ...I'm going to write that down.`],
  ['night', 'store3', 'mama', `
night: I guard an empty warehouse. Do you know what the worst thing is?
misha: The cold?
night: The echo. I cough, and somebody coughs.
misha: What did they keep there?
night: Paper. It burned down, or they took it away, nobody tells me anything. I asked, what am I guarding? They said, the door.
misha: And is the door all right?
night: It's a very good door.`],
  ['runner', 'thu', 'flowers', `
runner: As fast as you can! I'm running a marathon!
misha: You're in a taxi.
runner: Only for the middle part! Nobody looks at the middle part!
misha: Isn't that cheating?
runner: It's logistics! Wait. Is that my wife? With the water? Get down! No, you can't get down, you're driving! Go! Go!`, 'quick'],
];

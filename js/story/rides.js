// Taxi shifts: passengers who are not part of the plot. who = [character, voice]
const P = (n, id, voice, sp, col = '#d8d0c0') => ({ name: n, id, voice, sp, col });
export const RIDERS = {
  student: P('Student', 'male-adult-04', 'am_puck:.8+am_echo:.2', 1.12), bride: P('Bride', 'female-party-02', 'af_bella:.5+af_nova:.5', 1.08), chess: P('Chess player', 'male-adult-13', 'bm_fable:.5+bm_lewis:.5', .93), nurse: P('Nurse', 'female-adult-05', 'af_nicole:.7+af_heart:.3', .97),
  actor: P('Actor', 'business-male-01', 'bm_george:.5+bm_fable:.5', .98), programmer: P('Programmer', 'male-adult-11', 'am_liam:.5+am_adam:.5', 1.05), granny: P('Pensioner', 'female-adult-02', 'bf_isabella:.6+bf_emma:.4', .9), builder: P('Builder', 'construction-male-08', 'am_fenrir:.7+am_onyx:.3', 1), spy: P('Man in a hurry', 'business-male-02', 'bm_daniel:.8+bm_fable:.2', 1), singer: P('Singer', 'female-adult-11', 'af_nova:.4+af_kore:.6', 1), cook: P('Cook', 'male-adult-06', 'am_echo:.6+am_puck:.4', 1.05), poet: P('Poet', 'female-adult-14', 'bf_lily:.5+bf_alice:.5', .95),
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
];

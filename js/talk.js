// What Muscovites say, and when. The lines themselves are in streettalk.js: each one is a real person's recording. Conditions: n night, d day,
// r rain, s snow, t the player drives a taxi, c the player is in a car, g has a gun out, w is wanted, x drives a wreck, b is bleeding;
// M and F: the voice is a man's or a woman's.
import { LINES, HEARD } from './streettalk.js';
// what is going on around the player right now; the crowd keeps this up to date
export const NOW = { f: '' };
const seen = new Map();
// a line that fits the moment and hasn't been heard for the longest time. Everybody keeps to voices close to the one they first spoke with.
export const say = (k, a) => {
  const L = LINES[k] || LINES.hello; let b = null, bs = -1e9; const sex = a && a.f !== undefined ? a.f ? 'M' : 'F' : '';
  for (const l of L) { const c = l[2] || ''; if (sex && c.includes(sex)) continue; const need = c.replace(/[MF]/g, ''); if (need && ![...need].every(q => NOW.f.includes(q))) continue; const t = seen.get(l[3]) || 0, far = a?.vp !== undefined && l[4] ? Math.abs(l[4] - a.vp) : 0, s = Math.random() * .8 - (t ? 6 / (1 + (seen.size - t) / 6) + 1 : 0) - Math.min(2.5, Math.max(0, far - 1.5) * .35) + (need ? .5 : 0); if (s > bs) { bs = s; b = l; } }
  b ??= L[0]; if (a && a.vp === undefined && b[4]) a.vp = b[4]; seen.delete(b[3]); seen.set(b[3], 0); let i = 1; for (const q of seen.keys()) seen.set(q, i++); return b;
};
// conversations about the player's own story: [conditions, the mission after which people talk about it, lines…]. No recording of these can
// exist, so they are the only made voices in the street, and each is heard once
export const CHATS = [
  ['', 'flowers', ['Видела, цветочный на набережной опять открыли?', 'Did you see the flower shop\'s open again?'], ['Тот, что сгорел?', 'The one that burned down?'], ['Тюльпанов полно.', 'It\'s full of tulips.']],
  ['', 'night', ['Пассажиру вчера все пять звёзд поставили. Всем!', 'Everybody got five stars last night. Everybody!'], ['Сбой?', 'A glitch?'], ['А приятно.', 'Felt nice, though.']],
  ['', 'cake', ['К соседке приходили. По долгам.', 'Some men came to my neighbour\'s. About a debt.'], ['И что?', 'And?'], ['Её сын их выгнал. Таксист.', 'Her son threw them out. A taxi driver.']],
  ['', 'collect', ['Мне из «Кольца» опять звонили.', 'Koltso rang me again.'], ['Много должен?', 'Do you owe a lot?'], ['Уже не знаю. Растёт.', 'I don\'t know any more. It keeps growing.']],
  ['', 'minutes', ['Мальчика на складе убили. Девятнадцать лет.', 'A boy was killed at that warehouse. Nineteen.'], ['Несчастный случай, говорят.', 'They say it was an accident.'], ['Говорят.', 'That\'s what they say.']],
  ['', 'rollcall', ['Курьер не приехал.', 'My courier never came.'], ['И мой.', 'Mine neither.'], ['Как будто все исчезли.', 'It\'s like they\'ve all vanished.']],
  ['', 'onair', ['Ты слушал? Вчера, подкаст?', 'Did you listen? The podcast, last night?'], ['Всю ночь.', 'All night.'], ['Там моя фамилия. В списке.', 'My name\'s on it. On the list.']],
  ['', 'zero', ['Мне пришло сообщение: долг ноль.', 'I got a message. It says my debt is zero.'], ['Мошенники.', 'It\'s a scam.'], ['Я проверила. Ноль.', 'I checked. Zero.']],
  ['', 'witness', ['Савина судят. По телевизору.', 'Savin\'s on trial. It\'s on TV.'], ['Дожили.', 'I never thought I\'d see the day.'], ['Сядь. Посмотрим вместе.', 'Sit down. Let\'s watch it.']],
  // what the player has done, as the street tells it: [conditions, deed:how often, lines…]
  ['', 'crash:6', ['Видел такси? Без бампера ехало.', 'Did you see that taxi? It had no bumper.'], ['Главное, счётчик работает.', 'As long as the meter works.']],
  ['', 'crash:25', ['У нас во дворе уже третья машина мятая.', 'That\'s the third dented car in our yard.'], ['Говорят, один и тот же таксист.', 'They say it\'s the same taxi driver every time.'], ['И кто ему права дал?', 'Who gave him a licence?']],
  ['', 'dead:2', ['Не переходи здесь. Тут человека сбили.', 'Don\'t cross here. Somebody was run over.'], ['Когда?', 'When?'], ['На днях. Цветы лежат.', 'The other day. There are flowers.']],
  ['', 'dead:10', ['Мама просит меня не гулять вечером.', 'Mum\'s asked me not to go out at night.'], ['Из-за этого, на машине?', 'Because of that driver?'], ['Его так и не нашли.', 'They still haven\'t found him.']],
  ['', 'chase:1', ['Слышала сирены вчера?', 'Did you hear the sirens yesterday?'], ['Полгорода слышало.', 'Half the city heard them.'], ['Ушёл, говорят.', 'They say he got away.']],
  ['', 'chase:5', ['Опять от полиции кто-то ушёл.', 'Somebody\'s got away from the police again.'], ['Я уже за него болею.', 'I\'m starting to root for him.']],
  ['', 'busted:1', ['Таксиста нашего забирали.', 'They arrested our taxi driver.'], ['За что?', 'What for?'], ['Отпустили. Значит, ни за что.', 'They let him go. So, nothing.']],
  ['', 'rides:5', ['Вчера таксист попался, представляешь, слушал.', 'I had a taxi driver yesterday who actually listened.'], ['Всю дорогу?', 'The whole way?'], ['Я ему такое рассказала!', 'You wouldn\'t believe what I told him!']],
  ['', 'rides:15', ['Есть один таксист, Миша. Все его хвалят.', 'There\'s a taxi driver, Misha. Everybody likes him.'], ['И меня возил!', 'He\'s driven me too!']]
];
let told = []; const once = new Set();
// who can say it: the sex of the first and of the second speaker, where the Russian gives it away
export const SEX = { 'Видел такси? Без бампера ехало.': '.M', 'Слышала сирены вчера?': '.F', 'Вчера таксист попался, представляешь, слушал.': 'F.', 'Видела, цветочный на набережной опять открыли?': '.F', 'Ты слушал? Вчера, подкаст?': '.M', 'Мне пришло сообщение: долг ноль.': 'F.' };
const fits = (l, a, b) => { const q = SEX[l[0][0]]; return !q || !a || (q[0] === '.' || (q[0] === 'F') === !!a.f) && (q[1] === '.' || (q[1] === 'F') === !!(b || a).f); };
const pair = (x, a, b) => !a || (x[0] === '.' || (x[0] === 'F') === !!a.f) && (x[1] === '.' || (x[1] === 'F') === !!(b || a).f);
// somebody's conversation: a list of lines, each [Russian, English, who speaks (0 or 1), clip, pitch, seconds]; null when these two have none
export const chatter = (done, a, b) => {
  if (Math.random() < .14) { const L = CHATS.filter(c => (!c[0] || NOW.f.includes(c[0])) && (c[1].includes(':') ? (NOW.deeds?.[c[1].split(':')[0]] || 0) >= +c[1].split(':')[1] : done?.includes(c[1])) && !once.has(c[2][0]) && fits(c.slice(2), a, b)); if (L.length) { const c = L[Math.random() * L.length | 0]; once.add(c[2][0]); return c.slice(2).map((l, i) => [l[0], l[1], i % 2]); } }
  let F = HEARD.filter(c => pair(c[0], a, b)); if (!F.length) return null; const fresh = F.filter(c => !told.includes(c[1][3])); if (fresh.length) F = fresh; const c = F[Math.random() * F.length | 0]; told.push(c[1][3]); if (told.length > 60) told = told.slice(-45); return c.slice(1);
};

// how something is said: [-1 furious or crushed .. 1 laughing], read from the words themselves
export function tone(t) {
  const n = (t.match(/!/g) || []).length, low = t.toLowerCase(), joy = /\[(laugh|chuckle)\]/.test(t), sad = /\[(sigh|sniff|groan)\]|\b(sorry|died|dead|funeral|miss (him|her|you)|alone|afraid|scared|never came|cancer|hospital|buried)\b/.test(low), bad = /\b(idiot|shut up|get out|liar|lied|kill(ed)?|threat|damn|hell|bastard|stupid|crazy|enough|how dare|traitor|hands off|don't you)\b/.test(low), kind = /\b(thank|thanks|good|great|love|happy|beautiful|welcome|proud|friend|congratulations|well done|nice|brother|lucky)\b/.test(low);
  const m = joy ? 1 : bad && (n || /\bi'll\b/.test(low)) ? -1 : sad ? -.75 : bad ? -.6 : kind ? .6 : n > 1 ? -.35 : /(\.\.\.|…)/.test(t) ? -.3 : .08; return { m, n, joy, sad, bad, low };
}

// The whole arsenal, one line per weapon: what it does, what it eats, how it sounds and where the hands go.
// Damage falls from full at `near` metres to `min` of it at `far`. Spread is half the cone in radians: [aimed, from the hip].
// Places on the model in metres, x along the barrel and y up: g grip, f front hand, b butt (what has one is held in the shoulder), m muzzle, e ejection port, rk rake of the grip.
// cl: class, cal: which pocket the rounds come from (one pocket per class), snd: [recording, speed], sil: how far a silenced shot is heard, av: how much more it does to a car,
// shell: loaded one by one, pmp: worked by hand after each shot, bolt: the same with a bolt, spin: seconds before the barrels are up to speed, one: may be fired from a car window, w: slows you down
const PI = { cl: 'pistol', cal: 'pistol', rate: .15, spread: [.0045, .016], bloom: .007, auto: 0, kick: .017, side: .006, push: .035, near: 22, far: 90, min: .45, rng: 160, rel: 1.55, fov: .76, rk: .22, one: 1, fl: .8, snd: ['pistol', 1] };
const SM = { cl: 'smg', cal: 'kedr', spread: [.0085, .024], bloom: .0032, auto: 1, kick: .0068, side: .0055, push: .022, near: 20, far: 80, min: .4, rng: 150, rel: 1.75, fov: .76, rk: .28, fl: .75, snd: ['kedr', 1] };
const SH = { cl: 'shot', cal: 'pump', pel: 9, spread: [.03, .042], bloom: 0, auto: 0, kick: .055, side: .012, push: .075, near: 9, far: 42, min: .16, rng: 70, fov: .8, rk: .3, fl: 1.5, snd: ['pump', 1] };
const RI = { cl: 'rifle', cal: 'ak', spread: [.0052, .022], bloom: .0038, auto: 1, kick: .0098, side: .006, push: .036, near: 45, far: 170, min: .55, rng: 280, rel: 2.05, fov: .72, rk: .3, fl: 1.1, snd: ['ak', 1] };
const SN = { cl: 'sniper', cal: 'svd', spread: [.0006, .04], bloom: .006, auto: 0, kick: .034, side: .008, push: .06, near: 300, far: 600, min: .7, rng: 620, rel: 2.35, fov: .68, scope: .17, rk: .5, fl: 1.35, snd: ['svd', 1] };
const MG = { cl: 'heavy', cal: 'mg', spread: [.009, .03], bloom: .0016, auto: 1, kick: .0085, side: .0075, push: .04, near: 60, far: 220, min: .6, rng: 320, rel: 3.6, fov: .78, rk: .3, fl: 1.2, av: 1.2, w: .8, snd: ['mg', 1] };
const LA = { cl: 'heavy', auto: 0, bloom: 0, side: .01, near: 1e3, far: 2e3, min: 1, rng: 300, fov: .74, fl: 1.6, dmg: 0 };
const ME = { cl: 'melee', cal: 'none', mag: 1, max: 0, dmg: 0, fov: .78, melee: 1, auto: 0, m: [0, 0], e: [0, 0], rk: 0 }, TH = { cl: 'throw', mag: 1, rate: .55, fov: .84, throw: 1, auto: 0, dmg: 0, m: [0, 0], e: [0, 0], rk: 0 };
export const GUNS = {
  // 1: in the hand. d damage, r reach, t seconds a swing takes, k: cut, crush or stab, two: held in both hands, ko: how often it floors them, g: where the fist closes, fp: the edge is on the upper side
  knife: { ...ME, n: 'Нож', en: 'Hunting knife', d: 38, r: 1.35, t: .4, k: 'stab', ko: .1, g: [-.085, .032] }, baton: { ...ME, n: 'Дубинка', en: 'Police baton', d: 24, r: 1.55, t: .44, k: 'crush', ko: .5, g: [-.2, .02] },
  crowbar: { ...ME, n: 'Монтировка', en: 'Crowbar', d: 34, r: 1.65, t: .54, k: 'crush', ko: .45, g: [-.27, .2], av: 2 }, bat: { ...ME, n: 'Бита', en: 'Baseball bat', d: 40, r: 1.75, t: .6, k: 'crush', ko: .65, two: .1, g: [-.33, .028], av: 1.5 },
  machete: { ...ME, n: 'Мачете', en: 'Machete', d: 48, r: 1.65, t: .5, k: 'cut', ko: .2, g: [-.235, .05] }, katana: { ...ME, n: 'Катана', en: 'Katana', d: 72, r: 1.9, t: .5, k: 'cut', ko: .25, two: .11, fp: 1, g: [-.33, .036] },
  axe: { ...ME, n: 'Топор', en: 'Fire axe', d: 80, r: 1.8, t: .74, k: 'cut', ko: .55, two: .2, g: [-.33, .205], av: 3 }, shovel: { ...ME, n: 'Лопата', en: 'Shovel', d: 46, r: 1.95, t: .7, k: 'crush', ko: .7, two: .3, g: [-.33, .1], av: 1.5 },
  sledge: { ...ME, n: 'Кувалда', en: 'Sledgehammer', d: 100, r: 1.85, t: .95, k: 'crush', ko: 1, two: .28, g: [-.36, .085], av: 9, w: .9 },
  // 2: handguns
  pistol: { ...PI, n: 'ПМ-9', en: 'Pistol', dmg: 34, mag: 12, max: 240, g: [-.06, .085], m: [.1, .128], e: [.0, .135], rk: .28 },
  tt: { ...PI, n: 'ТТ', en: 'Tokarev TT', dmg: 42, rate: .19, mag: 8, max: 240, kick: .022, near: 30, far: 110, g: [-.062, .078], m: [.098, .114], e: [0, .125], rk: .16, snd: ['pistol', 1.1] },
  nagant: { ...PI, n: 'Наган', en: 'Nagant revolver', dmg: 55, rate: .34, mag: 7, max: 240, rel: .42, shell: 1, kick: .03, spread: [.003, .02], near: 30, far: 110, g: [-.083, .07], m: [.118, .11], rk: .5, e: null, snd: ['deag', 1.25] },
  aps: { ...PI, n: 'АПС', en: 'Stechkin auto pistol', dmg: 24, rate: .08, mag: 20, max: 240, auto: 1, bloom: .006, kick: .012, side: .009, g: [-.075, .083], m: [.113, .133], e: [0, .14], snd: ['kedr', 1.12] },
  apb: { ...PI, n: 'АПБ', en: 'Silenced Stechkin', dmg: 30, rate: .1, mag: 20, max: 240, auto: 1, kick: .007, side: .004, sil: 9, one: 0, fl: .2, g: [.0, .165], f: [.13, .19], b: [-.36, .13], m: [.39, .225], e: [.06, .24], rk: .12, snd: ['sil', 1] },
  deagle: { ...PI, n: 'Desert Eagle', en: 'Desert Eagle', dmg: 78, rate: .3, mag: 7, max: 240, kick: .05, side: .012, push: .06, bloom: .014, near: 35, far: 130, av: 2, fl: 1.3, g: [-.078, .085], m: [.137, .128], e: [-.02, .145], rk: .2, snd: ['deag', 1] },
  taser: { ...PI, n: 'Шокер', en: 'Taser', cal: 'taser', dmg: 2, rate: .9, mag: 1, max: 12, rel: 1.3, kick: .004, rng: 11, zap: 6, sil: 7, fl: 0, one: 0, g: [-.065, .075], m: [.095, .102], e: null, rk: .16, snd: ['zap', 1] },
  flare: { ...PI, n: 'СПШ', en: 'Flare gun', cal: 'flare', dmg: 0, rate: .6, mag: 1, max: 16, rel: 1.7, kick: .03, sil: 30, shoot: 'flare', fl: 1.2, g: [-.075, .083], m: [.12, .133], e: null, rk: .35, snd: ['thump', 1.7] },
  // 3: submachine guns
  kedr: { ...SM, n: 'Кедр', en: 'Kedr', dmg: 23, rate: .068, mag: 30, max: 480, one: 1, g: [.02, .08], f: [.125, .07], b: [-.265, .1], m: [.27, .146], e: [.06, .15], rk: .2 },
  uzi: { ...SM, n: 'Узи', en: 'Uzi', dmg: 22, rate: .085, mag: 32, max: 480, one: 1, spread: [.011, .026], g: [-.055, .125], f: [.075, .14], m: [.235, .172], e: [0, .2], rk: .05, snd: ['m12', 1.04] },
  mp5: { ...SM, n: 'MP5', en: 'MP5', dmg: 25, rate: .075, mag: 30, max: 480, spread: [.0058, .02], bloom: .0025, kick: .0052, near: 26, far: 100, g: [-.012, .125], f: [.225, .2], b: [-.33, .18], m: [.34, .22], e: [.08, .245], rk: .32, snd: ['m12', 1.14] },
  bizon: { ...SM, n: 'Бизон', en: 'Bizon', dmg: 23, rate: .085, mag: 64, max: 480, rel: 2.3, bloom: .0026, g: [-.085, .06], f: [.17, .095], b: [-.33, .09], m: [.34, .143], e: [.03, .16], snd: ['kedr', .92] },
  ppsh: { ...SM, n: 'ППШ', en: 'PPSh', dmg: 22, rate: .058, mag: 71, max: 480, rel: 2.7, spread: [.0105, .028], kick: .0055, g: [-.145, .095], f: [.04, .135], b: [-.41, .07], m: [.42, .158], e: [0, .18], rk: .7, snd: ['ppsh', 1] },
  p90: { ...SM, n: 'P90', en: 'P90', dmg: 24, rate: .064, mag: 50, max: 480, rel: 2.3, spread: [.0065, .021], near: 28, far: 110, g: [-.02, .055], f: [.085, .05], b: [-.32, .085], m: [.33, .104], e: [-.1, .03], snd: ['m12', 1.26] },
  vector: { ...SM, n: 'Vector', en: 'Vector', dmg: 24, rate: .05, mag: 33, max: 480, kick: .0036, side: .0035, bloom: .002, spread: [.0072, .02], g: [-.085, .185], f: [.2, .19], b: [-.35, .2], m: [.36, .247], e: [.06, .27], snd: ['kedr', 1.2] },
  // 4: shotguns
  pump: { ...SH, n: 'ТОЗ-194', en: 'Pump shotgun', dmg: 15, rate: .82, mag: 7, max: 120, rel: .52, shell: 1, pmp: 1, g: [-.235, .12], f: [.2, .135], b: [-.525, .08], m: [.53, .172], e: [-.05, .165], rk: .72 },
  sawn: { ...SH, n: 'Обрез', en: 'Sawn-off', dmg: 15, pel: 12, rate: .24, mag: 2, max: 120, rel: 1.75, spread: [.06, .075], near: 5, far: 24, min: .08, rng: 45, kick: .08, side: .02, push: .1, one: 1, g: [-.165, .072], f: [.075, .052], m: [.26, .085], e: null, rk: .6, snd: ['pump', .9] },
  spas: { ...SH, n: 'SPAS-12', en: 'SPAS-12', dmg: 13, rate: .32, mag: 8, max: 120, rel: .5, shell: 1, kick: .048, spread: [.034, .046], g: [-.38, .095], f: [.1, .155], b: [-.64, .13], m: [.42, .185], e: [-.15, .2], rk: .25, snd: ['pump', 1.07] },
  saiga: { ...SH, n: 'Сайга-12', en: 'Saiga-12', dmg: 12, rate: .26, mag: 8, max: 120, rel: 2.1, kick: .042, spread: [.036, .05], g: [-.17, .115], f: [.2, .17], b: [-.46, .14], m: [.475, .19], e: [-.02, .23], rk: .2, snd: ['pump', 1.13] },
  aa12: { ...SH, n: 'AA-12', en: 'AA-12 automatic', dmg: 10, pel: 8, rate: .2, mag: 20, max: 120, rel: 2.9, auto: 1, kick: .022, side: .01, spread: [.042, .056], w: .9, g: [-.2, .095], f: [.14, .19], b: [-.47, .18], m: [.485, .21], e: [0, .25], rk: .25, snd: ['pump', .84] },
  // 5: rifles
  ak: { ...RI, n: 'АКМ', en: 'AKM', dmg: 38, rate: .1, mag: 30, max: 480, g: [-.165, .14], f: [.14, .2], b: [-.435, .19], m: [.44, .218], e: [-.03, .23] },
  aksu: { ...RI, n: 'АКС-74У', en: 'AKS-74U', dmg: 30, rate: .086, mag: 30, max: 480, spread: [.0085, .026], bloom: .0042, kick: .0085, near: 30, far: 120, g: [-.135, .125], f: [.17, .205], b: [-.355, .165], m: [.362, .222], e: [-.02, .25], rk: .2, fl: 1.4, snd: ['ak', 1.16] },
  sks: { ...RI, n: 'СКС', en: 'SKS', dmg: 56, rate: .2, mag: 10, max: 480, auto: 0, spread: [.0028, .024], kick: .02, bloom: .007, near: 90, far: 260, min: .7, rng: 380, rel: 2, fov: .62, g: [-.21, .098], f: [.1, .125], b: [-.5, .06], m: [.51, .136], e: [0, .16], rk: .7, snd: ['sks', 1] },
  val: { ...RI, n: 'АС «Вал»', en: 'AS Val, silenced', dmg: 36, rate: .07, mag: 20, max: 480, spread: [.0055, .021], kick: .0062, near: 40, far: 140, sil: 12, fl: .15, g: [-.145, .105], f: [.15, .165], b: [-.42, .11], m: [.435, .19], e: [-.03, .195], rk: .12, snd: ['silr', 1] },
  ak12: { ...RI, n: 'АК-12', en: 'AK-12', dmg: 35, rate: .086, mag: 30, max: 480, spread: [.0036, .019], bloom: .0028, kick: .0076, g: [-.2, .135], f: [.18, .19], b: [-.46, .17], m: [.468, .205], e: [-.03, .235], rk: .25, snd: ['ak', 1.08] },
  m4: { ...RI, n: 'M4A1', en: 'M4A1', dmg: 33, rate: .075, mag: 30, max: 480, spread: [.0034, .019], bloom: .003, kick: .0072, rel: 1.9, fov: .66, g: [-.135, .135], f: [.2, .2], b: [-.41, .19], m: [.42, .232], e: [0, .245], rk: .4, snd: ['sks', 1.16] },
  scar: { ...RI, n: 'SCAR-H', en: 'SCAR-H', dmg: 47, rate: .105, mag: 20, max: 480, spread: [.0034, .021], bloom: .0045, kick: .0125, near: 70, far: 220, min: .65, rng: 340, g: [-.225, .095], f: [.1, .145], b: [-.47, .1], m: [.485, .14], e: [-.08, .19], rk: .45, snd: ['tikka', 1.12] },
  famas: { ...RI, n: 'FAMAS', en: 'FAMAS', dmg: 32, rate: .06, mag: 25, max: 480, spread: [.0046, .02], bloom: .0036, kick: .0082, rel: 2.2, g: [-.105, .12], f: [.07, .175], b: [-.41, .2], m: [.42, .17], e: [-.2, .22], snd: ['sks', 1.26] },
  // 6: long range
  mosin: { ...SN, n: 'Мосинка', en: 'Mosin rifle', dmg: 130, rate: 1.25, mag: 5, max: 90, rel: 2.6, bolt: 1, scope: 0, fov: .5, spread: [.0009, .035], kick: .05, g: [-.27, .098], f: [.08, .115], b: [-.6, .06], m: [.61, .145], e: [-.12, .16], rk: .7, snd: ['tikka', 1] },
  svd: { ...SN, n: 'СВД', en: 'SVD Dragunov', dmg: 96, rate: .42, mag: 10, max: 90, g: [-.33, .06], f: [.08, .125], b: [-.61, .07], m: [.61, .13], e: [-.12, .15], rk: .6 },
  vss: { ...SN, n: 'ВСС «Винторез»', en: 'VSS, silenced', dmg: 62, rate: .16, mag: 10, max: 90, scope: .24, kick: .016, near: 120, far: 300, sil: 12, fl: .15, g: [-.125, .075], f: [.16, .115], b: [-.43, .06], m: [.445, .122], e: [0, .145], rk: .45, snd: ['silr', .92] },
  awp: { ...SN, n: 'AWP', en: 'AWP', dmg: 210, rate: 1.4, mag: 5, max: 90, rel: 2.7, bolt: 1, scope: .12, spread: [.0003, .05], kick: .06, w: .9, g: [-.345, .08], f: [0, .11], b: [-.585, .07], m: [.6, .13], e: [-.2, .15], rk: .45, snd: ['tikka', .84] },
  barrett: { ...SN, n: 'Barrett M82', en: 'Barrett M82 .50', dmg: 260, rate: .62, mag: 10, max: 90, rel: 3.1, scope: .12, spread: [.0005, .07], kick: .085, push: .1, av: 1.5, w: .8, fl: 2, g: [-.2, .07], f: [.02, .145], b: [-.58, .13], m: [.625, .17], e: [-.2, .19], rk: .35, snd: ['big', 1] },
  // 7: heavy
  rpk: { ...MG, n: 'РПК', en: 'RPK', dmg: 38, rate: .1, mag: 75, max: 600, spread: [.0065, .025], rel: 2.8, w: .92, g: [-.275, .185], f: [.1, .255], b: [-.51, .2], m: [.52, .27], e: [-.08, .3], snd: ['ak', .94] },
  dp: { ...MG, n: 'ДП-27', en: 'DP-27', dmg: 48, rate: .108, mag: 47, max: 600, spread: [.007, .03], kick: .0105, g: [-.36, .1], f: [.12, .115], b: [-.61, .07], m: [.63, .143], e: [-.1, .1], rk: .6, snd: ['mg', .92] },
  pkm: { ...MG, n: 'ПКМ', en: 'PKM', dmg: 45, rate: .085, mag: 100, max: 600, g: [-.268, .085], f: [.1, .13], b: [-.56, .11], m: [.58, .156], e: [-.05, .18], rk: .15, snd: ['mg', 1.02] },
  minigun: { ...MG, n: 'Миниган', en: 'Minigun', dmg: 30, rate: .036, mag: 200, max: 600, spread: [.02, .028], kick: .003, side: .004, push: .012, rel: 4.5, spin: .75, hip: 1, w: .6, av: .8, fov: .86, g: [-.415, .19], f: [-.2, .168], b: [-.6, .2], m: [.46, .085], e: [-.2, .02], rk: .05, snd: ['mini', 1] },
  m79: { ...LA, n: 'M79', en: 'Grenade launcher', cal: 'gl', rate: .5, mag: 1, max: 24, rel: 1.6, spread: [.004, .02], kick: .05, push: .08, shoot: 'nade', g: [-.1, .058], f: [.15, .075], b: [-.345, .085], m: [.365, .1], e: null, rk: .7, snd: ['thump', 1] },
  rpg: { ...LA, n: 'РПГ-7', en: 'RPG-7', cal: 'rpg', rate: .9, mag: 1, max: 12, rel: 2.6, spread: [.003, .02], kick: .045, push: .07, shoot: 'rocket', w: .82, sho: 1, g: [.285, .05], f: [.133, .065], b: [.02, .085], m: [.47, .153], e: null, rk: .05, snd: ['launch', 1] },
  // 8: thrown. fuse in seconds, hit: goes off on contact, v how hard it is thrown
  f1: { ...TH, n: 'Ф-1', en: 'Frag grenade', cal: 'f1', max: 12, fuse: 3.4, v: 17, g: [0, .05] }, molotov: { ...TH, n: 'Молотов', en: 'Molotov cocktail', cal: 'molotov', max: 12, hit: 1, v: 15, g: [0, .1] },
  smoke: { ...TH, n: 'Дымовая', en: 'Smoke grenade', cal: 'smoke', max: 12, fuse: 1.6, v: 16, g: [0, .06] }, flash: { ...TH, n: 'Заря-2', en: 'Flashbang', cal: 'flash', max: 12, fuse: 1.7, v: 17, g: [0, .06] },
  c4: { ...TH, n: 'Взрывчатка', en: 'Remote charge', cal: 'c4', max: 10, stick: 1, v: 9, g: [0, .037] },
};
for (const k in GUNS) { const G = GUNS[k]; G.id = k; G.full = G.en.toLowerCase().includes(G.n.toLowerCase()) ? G.en : `${G.en} ${G.n}`; if (G.one === 0) delete G.one; }
export const SLOTS = [['melee', 'By hand'], ['pistol', 'Handguns'], ['smg', 'Submachine guns'], ['shot', 'Shotguns'], ['rifle', 'Rifles'], ['sniper', 'Long range'], ['heavy', 'Heavy'], ['throw', 'Thrown']].map(([c, n]) => ({ c, n, l: Object.keys(GUNS).filter(k => GUNS[k].cl === c) }));
SLOTS.forEach((s, i) => s.l.forEach(k => { GUNS[k].slot = i; })); SLOTS[0].l.unshift(null); // bare hands
export const ORDER = Object.keys(GUNS), CAL = { pistol: 'pistol rounds', kedr: 'submachine gun rounds', pump: 'shells', ak: 'rifle rounds', svd: 'sniper rounds', mg: 'machine gun rounds', gl: 'grenades', rpg: 'rockets', flare: 'flares', taser: 'cartridges', f1: 'grenades', molotov: 'bottles', smoke: 'smoke grenades', flash: 'flashbangs', c4: 'charges' };
export const LOADED = Object.keys(GUNS).filter(k => !GUNS[k].melee);
// What is carried: a.pistol = [rounds in the weapon, rounds in the pocket]. The pocket is shared by everything that eats the same rounds, however it is written to.
export function pockets(full) {
  const pool = {}, A = {}; for (const k of LOADED) { const G = GUNS[k], c = G.cal; pool[c] ??= full ? G.max : 0; const a = [G.throw ? 0 : G.mag]; Object.defineProperty(a, 1, { get: () => pool[c], set: v => { pool[c] = v; }, enumerable: true }); A[k] = a; }
  Object.defineProperty(A, 'pool', { value: pool }); return A;
}
// put back what a save or a checkpoint remembers, whichever version wrote it
export function refill(A, S) { for (const c in A.pool) A.pool[c] = 0; for (const k of LOADED) A[k][0] = GUNS[k].throw ? 0 : GUNS[k].mag; for (const k in S || {}) if (A[k] && S[k]) { A[k][0] = Math.max(0, Math.min(GUNS[k].mag, +S[k][0] || 0)); A.pool[GUNS[k].cal] = Math.max(A.pool[GUNS[k].cal], +S[k][1] || 0); } }
// what the guns of others do: short bursts, wider than the player's, and tiring. The numbers belong to the class, so a new gun changes the sound and the look of a fight but not how hard it is.
const FC = {
  pistol: { dmg: 8, burst: [1, 3], cd: [.6, 1.2], gap: .28, sp: .03, rng: 38, drop: 14 }, smg: { dmg: 5, burst: [4, 8], cd: [1, 1.8], gap: .08, sp: .042, rng: 36, drop: 30 }, shot: { dmg: 4.2, burst: [1, 1], cd: [1.3, 2.1], gap: .9, sp: .034, pel: 7, rng: 22, drop: 8 },
  rifle: { dmg: 7, burst: [3, 6], cd: [.9, 1.7], gap: .11, sp: .036, rng: 60, drop: 30 }, sniper: { dmg: 26, burst: [1, 1], cd: [2.4, 3.6], gap: 1, sp: .012, rng: 120, drop: 6 }, heavy: { dmg: 6, burst: [8, 14], cd: [1.4, 2.4], gap: .1, sp: .05, rng: 70, drop: 60 },
};
export const FOE = {}; for (const k in GUNS) { const f = FC[GUNS[k].cl]; if (f && !GUNS[k].shoot && !GUNS[k].zap) FOE[k] = f; }
// Who carries what. The same place in the same crew always gets the same gun, so a replayed fight looks as you remember it.
export const KIT = { pistol: ['pistol', 'tt', 'pistol', 'nagant', 'aps', 'pistol'], smg: ['kedr', 'uzi', 'bizon', 'kedr', 'ppsh', 'mp5'], shot: ['pump', 'sawn', 'saiga', 'pump'], rifle: ['ak', 'aksu', 'ak', 'sks', 'ak12', 'ak', 'm4'], sniper: ['svd', 'mosin'], heavy: ['rpk', 'pkm'] };
export const like = (k, i) => { const L = KIT[GUNS[k]?.cl]; return L ? L[(i % L.length + L.length) % L.length] : k; };

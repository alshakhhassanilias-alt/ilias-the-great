import { GUNS, ORDER } from './guns.js';
// What you can buy inside, by kind of room: [name, price in roubles, what it does, effect]
const heal = n => g => { const P = g.player; P.hp = Math.min(100, P.hp + n); g.ui.toast('Health restored'); }, stam = (n, d) => g => { const P = g.player; P.st = 100; P.hp = Math.min(100, P.hp + n); if (d) P.drunk = Math.min(1, (P.drunk || 0) + d); };
const look = (up, lo) => g => { const a = g.player.a; if (up) a.up = up; if (lo) a.lo = lo; g.player.look = [a.up, a.lo]; g.ui.toast('That suits you'); }, ammo = (k, n) => g => { const m = g.player.ammo[k], M = GUNS[k].max; if (m[1] >= M) { g.ui.toast('You cannot carry more'); return false; } m[1] = Math.min(M, m[1] + n); g.ui.toast(`+${n} rounds`, GUNS[k].en); }, piece = (k, n) => g => { const P = g.player; if (P.has) P.has[k] = 1; P.ammo[k][1] = Math.min(GUNS[k].max, P.ammo[k][1] + n); g.ui.toast(`${GUNS[k].en} ${GUNS[k].n}`, `Yours now: key ${ORDER.indexOf(k) + 2}`); };
const kit = g => { const P = g.player; P.kits = (P.kits || 0) + 1; g.ui.toast('First aid kit', 'It is used when you are badly hurt'); };
export const SHOP = {
  cafe: [['Black coffee', 250, 'Full stamina', stam(5)], ['Syrniki with jam', 420, 'Restores 40 health', heal(40)], ['Business lunch', 650, 'Full health', heal(100)]],
  rest: [['Borscht and black bread', 780, 'Restores 60 health', heal(60)], ['Beef stroganoff', 1450, 'Full health', heal(100)], ['A glass of Saperavi', 700, 'Warms the soul, blurs the edges', stam(10, .35)]],
  bar: [['Pint of lager', 380, 'A little courage', stam(5, .25)], ['Shot of vodka', 300, 'A little too much courage', stam(5, .45)], ['Fried croutons with garlic', 340, 'Restores 25 health', heal(25)]],
  club: [['Water', 400, 'The honest price of water in a club', stam(10)], ['House cocktail', 1200, 'Blue. Nobody knows why', stam(5, .5)]],
  food: [['Milk and a bun', 160, 'Restores 25 health', heal(25)], ['Ready meal', 340, 'Restores 50 health', heal(50)], ['Energy drink', 120, 'Full stamina', stam(0)]],
  bakery: [['Cabbage pirozhok', 90, 'Restores 20 health', heal(20)], ['Honey cake', 320, 'Restores 45 health', heal(45)]],
  pharm: [['Plasters and painkillers', 380, 'Restores 60 health', heal(60)], ['First aid kit', 1200, 'Carried with you, used in an emergency', kit]],
  clothes: [['Black jacket', 4900, 'Harder to remember', look([.13, .13, .14, 1], null)], ['Olive jacket', 4900, 'Practical', look([.3, .34, .2, 1], null)], ['Navy jacket', 5400, 'Almost respectable', look([.1, .16, .34, 1], null)], ['Your old red one', 0, 'It has been through a lot', look([1, 1, 1, 0], null)], ['Grey trousers', 2600, 'Office grade', look(null, [.5, .5, .52, .9])], ['Dark trousers', 2600, 'Night grade', look(null, [.16, .16, .18, .9])]],
  beauty: [['Haircut', 1200, 'You feel like a new person, the police less sure', g => { if (g.police.stars && g.police.stars < 3) g.police.clear(); g.ui.toast('Fresh', 'One or two stars forget your face'); }]],
  hotel: [['Room for the night', 3900, 'Sleep until morning and save', g => { g.ui.shopClose(); g.sleep(); }]],
  shop: [['Torch and gloves', 600, 'Pistol rounds are hidden in the box', ammo('pistol', 24)], ['Hunting counter: ТОЗ-194', 28000, 'A pump shotgun and 21 shells', piece('pump', 21)], ['Box of buckshot', 900, '14 shotgun shells', ammo('pump', 14)], ['Work boots', 2200, 'Full stamina, always tied', stam(0)]],
  gift: [['Matryoshka', 900, 'Your mother would like it', g => { g.player.gifts = (g.player.gifts || 0) + 1; g.ui.toast('Wrapped'); }]],
  flowers: [['Odd number of roses', 1300, 'Even numbers are for funerals', g => { g.player.flowers = 1; g.ui.toast('Seven roses'); }], ['Even number of carnations', 700, 'You know why', g => { g.player.flowers = 2; g.ui.toast('Six carnations'); }]],
  books: [['The Master and Margarita', 640, 'A cat, a tram, a bench ten minutes from here', g => g.ui.toast('Never talk to strangers')], ['Crime and Punishment', 560, 'Useful in your line of work', g => g.ui.toast('It was the axe')]],
  wine: [['Georgian red', 1100, 'Warms the soul', stam(10, .3)]],
  pickup: [['Parcel without a return address', 3500, 'Rifle rounds, by the weight', ammo('ak', 60)], ['Small heavy parcel', 1500, 'Pistol rounds', ammo('pistol', 36)], ['Gym bag, paid in advance', 36000, 'A Kedr submachine gun and 90 rounds', piece('kedr', 90)], ['Tin that rattles', 1900, 'Submachine gun rounds', ammo('kedr', 60)], ['Long case, no questions', 84000, 'An SVD with its scope and 20 rounds', piece('svd', 20)], ['Match-grade parcel', 2600, 'Sniper rounds', ammo('svd', 10)]],
  bank: [['Look at your balance', 0, 'It has not improved', g => g.ui.toast(Math.round(g.player.money).toLocaleString('ru-RU') + ' ₽', 'And a polite letter about your brother\'s loan')]],
};

/**
 * The words of the people in people.ts: what happens to a baker, a mechanic, a nurse, a farmer, a student, a bus driver
 * and a retired teacher while you govern. Each `beat` is one moment of one life:
 *
 *   when    what must be true, in the country (prices, jobs, laws, war) or in the person's life (`has`, `not`)
 *   why     the cause, shown as a small label next to the line; leave it out when it is nobody's doing but life's
 *   up      what it does to the person's mood
 *   sets    what is different about the person from now on ("closed", "away"); `ends` takes it back
 *
 * One or two short sentences, in the present, about something one could see. No opinions about the government: what
 * happens is the opinion. A beat with `again` can come back after that many weeks, the others happen once in a life.
 */
import type { Person, Role } from './people';
import { upperFirst } from './log';

/** What a beat can look at: the state of the country as this person meets it, and the words for him or her. */
export interface L {
  p: Person; n: string; he: string; He: string; him: string; his: string; His: string; age: number;
  /** the town, the capital, the child */
  at: string; cap: string; kid: string; son: string; khe: string; Khe: string; khim: string; khis: string; kage: number;
  /** per cent: prices in a year, people without work, growth in a year, and what they were half a year ago */
  infl: number; un: number; grow: number; inflWas: number; unWas: number;
  stab: number; tech: number; infra: number; dark: number; hungry: number; trade: number;
  war: boolean; warYears: number; foe: string; mob: number; hurt: number; plague: boolean;
  /** the home town: under a foreign flag, whose, near the enemy */
  lost: boolean; under: string; front: boolean;
  /** the player's own levers: points of VAT, income tax and public services more than half a year or a year ago */
  vat: number; tax: number; care: number; /** army share of GDP, per cent */ arms: number;
  /** a country next door that is at war with somebody else; an ally */
  near: string; ally: string;
  /** a pact of other countries against yours (league.ts), and whether it has closed its markets */
  pact: string; shut: boolean;
  /** what the laws have made of the country, and how many of them clash (charter.ts) */
  way: (id: 'market' | 'care' | 'hand' | 'free' | 'wall' | 'door') => boolean; clash: number;
  /** the neighbour that has lately become this, by name (homelaws.ts) */
  next: (id: 'market' | 'care' | 'hand' | 'free' | 'wall' | 'door') => string;
  /** weeks since a law came into force (0..78), or -1 */
  law: (id: string) => number;
  season: 'spring' | 'summer' | 'autumn' | 'winter'; has: (flag: string) => boolean;
}
export interface Beat { id: string; who: Role | Role[] | 'any'; w?: number; when: (x: L) => boolean; why?: (x: L) => string; up?: number; sets?: string; ends?: string; again?: number; text: ((x: L) => string)[] }

const fresh = (x: L, id: string) => { const w = x.law(id); return w >= 3 && w <= 60; };
const prices = (x: L) => `Prices +${x.infl}% in a year`;
const jobs = (x: L) => `${x.un}% without work`;
const law = (name: string) => () => `Your law: ${name}`;
const war = (x: L) => (x.foe ? `The war with ${x.foe}` : 'The war');
const out = (x: L) => x.has('away') || x.has('army');
const home = (x: L) => !out(x) && !x.lost;

const GROWN: Role[] = ['baker', 'worker', 'nurse', 'farmer', 'driver', 'teacher'], PARENT: Role[] = ['baker', 'worker', 'nurse', 'farmer', 'driver'];

export const BEATS: Beat[] = [
  // ---------------------------------------------------------------- a pact against the country
  { id: 'pact_w', who: 'worker', w: 6, when: (x) => home(x) && x.shut && !x.has('out'), why: (x) => `${x.pact} shut its markets`, up: -8, again: 90, text: [(x) => `A customer from one of the pact’s countries came to say goodbye. He has bought from ${x.n}’s hall for nineteen years. He shook hands with everybody, and then he went round again.`, (x) => `The late shift is gone. ${x.n} has swept the hall four times this week, and it was clean before the first.`] },
  { id: 'pact_b', who: ['baker', 'farmer'], w: 5, when: (x) => home(x) && x.shut && !x.has('closed'), why: (x) => `${x.pact} shut its markets`, up: -5, again: 100, text: [(x) => `The spare part for ${x.n}’s machine is lying in a customs house, four hundred kilometres away, on the wrong side. ${x.He} has mended the old one with a spoon.`] },
  { id: 'pact_t', who: ['teacher', 'student'], w: 4, when: (x) => home(x) && !!x.pact && !x.shut && !x.war, why: (x) => `${x.pact} is getting bigger`, up: -3, again: 130, text: [(x) => `At the school they have tried out the siren. ${x.n} counted: it took six minutes until everybody was in the cellar, and somebody had forgotten the key.`, (x) => `On the map in the school hall somebody has coloured the countries of the pact red, in pencil. ${x.n} was asked to rub it out, and has not got round to it.`] },
  // ---------------------------------------------------------------- what the laws have made of the country
  { id: 'k_market', who: ['worker', 'driver', 'nurse'], w: 4, when: (x) => home(x) && x.way('market'), why: () => 'Your laws leave it to the market', up: -4, again: 170, text: [
    (x) => `${x.n} has a second job now, on Saturdays, and meets the neighbour there. They have lived next to each other for ten years, and this is where they get to talk.`] },
  { id: 'k_baker', who: 'baker', w: 5, when: (x) => home(x) && x.way('market') && !x.has('closed'), why: () => 'Your laws leave it to the market', up: 7, again: 170, text: [
    (x) => `${x.n} keeps the shop open until midnight. At eleven the best customers come: people who have just closed a shop.`] },
  { id: 'k_care', who: ['worker', 'driver', 'baker', 'farmer'], w: 5, when: (x) => home(x) && x.way('care'), why: () => 'Your laws look after people', up: 9, again: 170, text: [
    (x) => `A letter from the state has come for ${x.n}, and stands behind the clock for three days. Then ${x.he} opens it. They have paid out too little, it says, and they are sorry.`] },
  { id: 'k_hand', who: ['teacher', 'student', 'driver'], w: 5, when: (x) => home(x) && x.way('hand'), why: () => 'One hand decides in your country', up: -6, again: 170, text: [
    (x) => `${x.n} tells the joke about the minister and the parrot, and leaves out the minister. Everybody laughs. Then they all look at the door.`] },
  { id: 'k_free', who: ['teacher', 'student', 'farmer', 'baker'], w: 5, when: (x) => home(x) && x.way('free'), why: () => 'Many hands decide in your country', up: 7, again: 170, text: [
    (x) => `The town hall in ${x.at} has asked everybody whether the fountain should stay. ${x.n} has never thought about the fountain before, and now cannot stop.`] },
  { id: 'k_wall', who: ['farmer', 'driver', 'teacher', 'worker'], w: 5, when: (x) => home(x) && x.way('wall') && !x.war, why: () => 'Your country has become a fortress', up: -2, again: 170, text: [
    (x) => `The holiday by the sea abroad needs four stamps now. ${x.n} gets three of them. The family goes to the lake, and it rains, and in the end it is rather nice.`] },
  { id: 'k_door', who: ['nurse', 'baker', 'worker', 'driver'], w: 5, when: (x) => home(x) && x.way('door'), why: () => 'Your laws keep the door open', up: 4, again: 170, text: [
    (x) => `The new colleague comes from very far away, and says little. On Friday there is a pot on the table with a note: “Hot.” ${x.n} takes a large spoonful. It was not about the temperature.`] },
  { id: 'n_wall', who: ['driver', 'worker', 'baker'], w: 6, when: (x) => home(x) && !!x.next('wall') && !x.war, why: (x) => `${upperFirst(x.next('wall'))} has become a fortress`, up: -4, again: 260, text: [
    (x) => `There is a queue at the border to ${x.next('wall')}, and ${x.n} has stood in it for six hours. In front stands a van full of ice cream. In the end everybody in the queue gets one.`] },
  { id: 'n_door', who: ['student', 'nurse', 'teacher', 'farmer'], w: 6, when: (x) => home(x) && !!x.next('door') && !x.war, why: (x) => `${upperFirst(x.next('door'))} has opened its doors`, up: 5, again: 260, text: [
    (x) => `${x.n} drives over to ${x.next('door')} on Saturday, because one can now. There is nothing special to do there. It is a very good Saturday.`] },
  { id: 'n_hand', who: ['teacher', 'student', 'driver'], w: 6, when: (x) => home(x) && !!x.next('hand') && !x.war, why: (x) => `One hand decides in ${x.next('hand')} now`, up: -5, again: 260, text: [
    (x) => `A cousin in ${x.next('hand')} still rings every Sunday. Since spring the cousin talks only about the weather. ${x.n} has learned to listen to how it is said.`] },
  { id: 'n_care', who: ['worker', 'nurse', 'driver'], w: 5, when: (x) => home(x) && !!x.next('care') && !x.war, why: (x) => `${upperFirst(x.next('care'))} looks after its people now`, up: -3, again: 260, text: [
    (x) => `${x.n} has met somebody from ${x.next('care')} who broke a leg, and paid nothing. They compared legs, and then bills. ${x.n} still thinks about it.`] },
  { id: 'k_clash', who: ['teacher', 'nurse', 'farmer', 'driver'], w: 4, when: (x) => home(x) && x.clash >= 2, why: (x) => `${x.clash} clashes between your laws`, up: -6, again: 120, text: [
    (x) => `${x.n} needs a certificate for the form, and the form for the certificate. The two offices are opposite each other. Through the windows the officials have begun to wave.`] },
  // ---------------------------------------------------------------- the baker
  { id: 'b_dear', who: 'baker', w: 5, when: (x) => home(x) && x.infl >= 7 && !x.has('closed'), why: prices, up: -10, sets: 'dear', again: 130, text: [
    (x) => `${x.n} writes a new price on the board, for the third time this year. A customer of thirty years asks for half a loaf, and says that she was never a big eater.`,
    (x) => `${x.n} makes the rolls a little smaller instead of dearer. Nobody says anything. Everybody weighs one in the hand.`] },
  { id: 'b_shut', who: 'baker', w: 9, when: (x) => home(x) && x.infl >= 12 && x.has('dear') && !x.has('closed'), why: prices, up: -25, sets: 'closed', text: [
    (x) => `The flour costs more than the bread. ${x.n} turns the sign in the door to “Closed” and leaves it there. By evening somebody has written on the shutter: “We miss the poppy seeds.”`] },
  { id: 'b_open', who: 'baker', w: 9, when: (x) => home(x) && x.has('closed') && x.infl < 8, why: (x) => `Prices only +${x.infl}% now`, up: 28, ends: 'closed', text: [
    (x) => `The shutter goes up again. The first tray burns, because ${x.n} is out in the street, shaking hands.`] },
  { id: 'b_boy', who: 'baker', w: 3, when: (x) => home(x) && !x.has('closed') && x.infl < 6 && x.grow >= 1.5 && !x.has('helper'), why: (x) => `The country grew by ${x.grow}%`, up: 9, sets: 'helper', text: [
    (x) => `${x.n} takes on an apprentice. He is strong, he is late, and he eats more than he sells.`,
    (x) => `${x.n} takes on an apprentice, a girl of seventeen. On the third day she moves the ovens, and she is right.`] },
  { id: 'b_two', who: 'baker', w: 3, when: (x) => home(x) && x.has('helper') && !x.has('closed') && !x.has('second') && x.grow >= 1.5 && x.infl < 6, why: (x) => `The country grew by ${x.grow}%`, up: 14, sets: 'second', text: [
    (x) => `A second shop opens, next to the station in ${x.at}. The apprentice runs it, in a clean apron, as if there had never been another one.`] },
  { id: 'b_wage', who: 'baker', w: 4, when: (x) => home(x) && !x.has('closed') && fresh(x, 'min_wage'), why: law('minimum wage'), up: -2, text: [
    (x) => `${x.n} pays the two helpers more now, and has put up the price of the rolls. Next to the new price stands your name.`] },
  { id: 'b_cold', who: 'baker', w: 5, when: (x) => home(x) && !x.has('closed') && x.dark >= 4, why: () => 'Not enough power', up: -9, again: 110, text: [
    (x) => `The oven goes out at three in the morning, with four hundred loaves in it. ${x.n} sits on a flour sack in the dark and waits for the electricity.`] },
  { id: 'b_line', who: 'baker', w: 6, when: (x) => home(x) && !x.has('closed') && x.hungry >= 4, why: () => 'Not enough food', up: -12, again: 110, text: [
    (x) => `The queue outside the bakery reaches as far as the bridge. ${x.n} has begun to count heads, and to stop at two hundred.`] },
  { id: 'b_army', who: 'baker', w: 4, when: (x) => home(x) && !x.has('closed') && x.war, why: war, up: -3, text: [
    (x) => `At night the ovens in ${x.at} bake for the army now: two thousand loaves, all square. ${x.n} puts a raisin into some of them, without telling anybody.`] },
  { id: 'b_tax', who: 'baker', w: 3, when: (x) => home(x) && !x.has('closed') && fresh(x, 'flat_tax'), why: law('flat tax'), up: 7, text: [
    (x) => `For the first time ${x.n} fills in the tax form alone, at the counter, between two customers. It has flour on it.`] },

  // ---------------------------------------------------------------- the mechanic
  { id: 'w_half', who: 'worker', w: 4, when: (x) => home(x) && !x.has('out') && x.un > x.unWas + 0.6, why: jobs, up: -8, again: 150, text: [
    (x) => `The night shift is stopped. ${x.n} still wakes up at half past three, makes a sandwich, and eats it in the kitchen.`] },
  { id: 'w_out', who: 'worker', w: 7, when: (x) => home(x) && !x.has('out') && (x.un >= 10 || x.un > x.unWas + 1.5 || x.grow <= -2), why: (x) => (x.grow <= -2 ? `The country shrank by ${-x.grow}%` : jobs(x)), up: -24, sets: 'out', again: 200, text: [
    (x) => `The letter comes on a Friday. ${x.n} empties the locker after nineteen years: a cup, a calendar, and the good screwdriver, which was never the company’s.`,
    (x) => `The gate of the works in ${x.at} has a chain on it. ${x.n} goes there every morning for a week, with the others, to look at the chain.`] },
  { id: 'w_seek', who: 'worker', w: 3, when: (x) => home(x) && x.has('out') && x.un >= 6, why: jobs, up: -6, again: 60, text: [
    (x) => `${x.n} has sent off forty-one applications. One has been answered. It was a very friendly no.`,
    (x) => `${x.n} repairs the neighbours’ washing machines for soup, and once for a bicycle.`] },
  { id: 'w_back', who: 'worker', w: 8, when: (x) => home(x) && x.has('out') && (x.un < 7 || x.un < x.unWas - 0.4), why: (x) => (x.un < x.unWas - 0.4 ? 'There is work again' : `Only ${jobs(x)}`), up: 28, ends: 'out', again: 100, text: [
    (x) => `${x.n} starts on Monday, at a firm that makes lifts. The clothes for Monday have been lying on the chair since Saturday noon.`,
    (x) => `Somebody rings from the railway workshops: can ${x.he} start tomorrow? ${x.n} says that ${x.he} will have to look at the calendar. Then ${x.he} laughs so much that ${x.he} drops the telephone.`] },
  { id: 'w_boss', who: 'worker', w: 3, when: (x) => home(x) && !x.has('out') && !x.has('foreman') && x.grow >= 2, why: (x) => `The country grew by ${x.grow}%`, up: 12, sets: 'foreman', text: [
    (x) => `${x.n} is made foreman. ${x.He} gets a white helmet, and scratches it on purpose so that it does not look new.`] },
  { id: 'w_robot', who: 'worker', w: 2, when: (x) => home(x) && !x.has('out') && x.tech >= 45, why: () => 'New technology', up: -3, text: [
    (x) => `They have put a robot next to ${x.n}’s place. It never talks and it never stops. The men have given it a name and a football scarf.`] },
  { id: 'w_yard', who: 'worker', w: 4, when: (x) => home(x) && !x.has('out') && x.trade >= 8, why: () => 'Sanctions', up: -7, text: [
    (x) => `Six hundred crates stand in the yard of the works, packed and painted, for customers who may not buy them. ${x.n} walks past them every day. The rain has begun to take off the addresses.`] },
  { id: 'w_state', who: 'worker', w: 3, when: (x) => home(x) && fresh(x, 'privatise'), why: law('state companies sold'), up: -4, text: [
    (x) => `The works in ${x.at} have been sold. The new owner shakes everybody’s hand, and asks ${x.n} what ${x.he} is for.`] },
  { id: 'w_wage', who: 'worker', w: 3, when: (x) => home(x) && !x.has('out') && fresh(x, 'min_wage'), why: law('minimum wage'), up: 12, text: [
    (x) => `There is more on the pay slip this month. ${x.n} reads it twice, and then buys the whole shift a melon.`] },
  { id: 'w_tanks', who: 'worker', w: 4, when: (x) => home(x) && x.war && !x.has('out') && x.warYears >= 0.4, why: war, up: -4, text: [
    (x) => `The works used to make tractors. ${x.n} still says “tractor” when a tank leaves the hall, and nobody corrects ${x.him}.`] },

  // ---------------------------------------------------------------- the nurse
  { id: 'n_free', who: 'nurse', w: 6, when: (x) => home(x) && fresh(x, 'healthcare'), why: law('free healthcare'), up: 16, text: [
    (x) => `It is the first week in which nobody at the desk asks who will pay. An old man brings ${x.n} a cough that he has had for six years.`] },
  { id: 'n_price', who: 'nurse', w: 2, when: (x) => home(x) && x.law('healthcare') < 0, why: () => 'No law on healthcare', up: -5, again: 210, text: [
    (x) => `A woman gets up in the waiting room and goes home before her X-ray, because she has asked what it costs. ${x.n} keeps her number, 47, in a pocket.`,
    (x) => `${x.n} has been taking plasters home in the lunch box. They are for the family downstairs, who do not go to hospitals.`] },
  { id: 'n_wave', who: 'nurse', w: 9, when: (x) => home(x) && x.plague && !x.has('ward'), why: () => 'The epidemic', up: -14, sets: 'ward', text: [
    (x) => `${x.n} has not been home for nine nights. ${x.He} sleeps in the linen room${x.has('kiddead') ? '.' : `, and ${x.kid} waves from the car park.`}`] },
  { id: 'n_over', who: 'nurse', w: 9, when: (x) => home(x) && !x.plague && x.has('ward'), why: () => 'The epidemic is over', up: 18, ends: 'ward', text: [
    (x) => `The last ward with tape on the door opens its windows. ${x.n} sleeps for fourteen hours, and wakes up with ${x.his} shoes on.`] },
  { id: 'n_buses', who: 'nurse', w: 8, when: (x) => home(x) && x.war && x.hurt > 0, why: war, up: -15, again: 90, text: [
    (x) => `The hospital in ${x.at} has stopped counting the wounded, and counts the buses. Last night there were seven. ${x.n} writes their mothers’ telephone numbers on ${x.his} arm.`,
    (x) => `A boy with a bandage over his eyes asks ${x.n} whether it is snowing. It is not. ${x.He} says yes, a little.`] },
  { id: 'n_stone', who: 'nurse', w: 5, when: (x) => home(x) && x.stab < 38, why: () => 'Unrest', up: -7, again: 160, text: [
    (x) => `A policeman and the student who threw the stone lie in beds next to each other. ${x.n} has given them one newspaper, to share.`] },
  { id: 'n_visa', who: 'nurse', w: 4, when: (x) => home(x) && fresh(x, 'migration'), why: law('labour migration'), up: 8, text: [
    (x) => `Three new nurses have come from very far away. They are quick, they are homesick, and for the first time in years ${x.n} goes home on time.`] },
  { id: 'n_lift', who: 'nurse', w: 2, when: (x) => home(x) && x.grow >= 1.5 && x.stab >= 50, why: (x) => `The country grew by ${x.grow}%`, up: 7, text: [
    (x) => `After eleven years the hospital in ${x.at} has a new lift. People who are not ill come in to ride in it.`] },
  { id: 'n_dark', who: 'nurse', w: 6, when: (x) => home(x) && x.dark >= 4, why: () => 'Not enough power', up: -11, again: 110, text: [
    (x) => `The power fails during an operation. ${x.n} holds a torch for forty minutes, and afterwards cannot open ${x.his} hand.`] },
  { id: 'n_head', who: 'nurse', w: 2, when: (x) => home(x) && x.age >= 41 && !x.has('head'), up: 11, sets: 'head', text: [
    (x) => `${x.n} is head nurse now. ${x.He} gets an office with a window, and uses it to dry umbrellas.`] },

  // ---------------------------------------------------------------- the farmer
  { id: 'f_good', who: 'farmer', w: 2, when: (x) => home(x) && x.season === 'autumn', up: 10, again: 150, text: [
    (x) => `It is the best harvest in years. ${x.n} complains about the price, the weather and the tractor, and whistles the whole time.`,
    (x) => `The barn is full. ${x.n} stands in it for a while in the evening with the light off, and listens to it creak.`] },
  { id: 'f_dry', who: 'farmer', w: 2, when: (x) => home(x) && x.season === 'summer', up: -10, again: 170, text: [
    (x) => `It has not rained at ${x.at} for nine weeks. ${x.n} walks to the end of the field and back, and does not water the flowers at the house any more.`] },
  { id: 'f_aid', who: 'farmer', w: 5, when: (x) => home(x) && fresh(x, 'farm_aid'), why: law('farm support'), up: 14, text: [
    (x) => `The credit has been approved. ${x.n} buys a second-hand tractor, green, and drives it home the long way, through the village.`] },
  { id: 'f_cheap', who: 'farmer', w: 5, when: (x) => home(x) && fresh(x, 'free_trade'), why: law('free trade'), up: -13, sets: 'cheap', text: [
    (x) => `Grain from overseas now costs less in ${x.at} than the sacks ${x.n} puts ${x.his} own in. ${x.He} reads the label on a foreign one for a long time.`] },
  { id: 'f_wind', who: 'farmer', w: 5, when: (x) => home(x) && fresh(x, 'green_deal'), why: law('green deal'), up: 6, text: [
    (x) => `There is a wind turbine on ${x.n}’s upper field. The rent is more than the barley ever brought in. The dog still barks at it.`] },
  { id: 'f_road', who: 'farmer', w: 3, when: (x) => home(x) && x.infra >= 55 && !x.has('road'), why: () => 'Better roads', up: 9, sets: 'road', text: [
    (x) => `The road to the farm has been tarred. For the first time all the eggs arrive in one piece, and so does the postman.`] },
  { id: 'f_mud', who: 'farmer', w: 2, when: (x) => home(x) && x.infra < 45 && !x.has('road'), why: () => 'Bad roads', up: -5, again: 200, text: [
    (x) => `The milk lorry has been stuck in the mud below the farm since Tuesday. ${x.n} has been feeding the driver, who would like to stay.`] },
  { id: 'f_guns', who: 'farmer', w: 9, when: (x) => home(x) && x.war && x.front, why: war, up: -18, text: [
    (x) => `There are trenches across ${x.n}’s wheat, and very young soldiers in them. ${x.He} brings them soup in milk cans, and asks them to keep off the south corner, where the larks are.`] },
  { id: 'f_split', who: 'farmer', w: 3, when: (x) => home(x) && x.has('cheap') && !x.has('cheese'), up: 12, sets: 'cheese', text: [
    (x) => `${x.n} has given up grain, and makes cheese. The first forty wheels could have been used as tyres. The forty-first wins a prize in ${x.cap}.`] },

  // ---------------------------------------------------------------- the student
  { id: 's_exam', who: 'student', w: 6, when: (x) => home(x) && x.age >= 18 && x.age <= 30 && !x.has('uni') && !x.has('grown'), up: 12, sets: 'uni', text: [
    (x) => `${x.n} gets into the university, to build bridges. ${x.His} grandmother asks whether there are not enough of them already.`,
    (x) => `${x.n} gets into the university in ${x.cap}, to study medicine. ${x.He} faints in the first lecture, and goes to the second one.`] },
  { id: 's_paper', who: 'student', w: 6, when: (x) => home(x) && x.age < 28 && fresh(x, 'press_law'), why: law('media control'), up: -14, sets: 'angry', text: [
    (x) => `The students’ newspaper has been given an official who reads it first. ${x.n} prints the next number on the back of concert posters.`] },
  { id: 's_stop', who: 'student', w: 5, when: (x) => home(x) && x.age < 28 && fresh(x, 'police'), why: law('police powers'), up: -11, sets: 'angry', text: [
    (x) => `${x.n} is held for six hours, because of a badge on ${x.his} coat. It says “Save the frogs”. They let ${x.him} go, and keep the badge.`] },
  { id: 's_march', who: 'student', w: 5, when: (x) => home(x) && x.age < 28 && (x.stab < 42 || x.has('angry')) && !x.has('grown'), why: (x) => (x.stab < 42 ? 'Unrest' : 'What you decided'), up: 3, sets: 'march', text: [
    (x) => `${x.n} is standing in the front row in ${x.cap}, with a cardboard sign. On the front it says what ${x.he} wants. On the back it says “Hello Mum”.`] },
  { id: 's_done', who: 'student', w: 7, when: (x) => home(x) && x.has('uni') && !x.has('grown') && x.age >= 23 && x.un < 9, why: (x) => `Only ${jobs(x)}`, up: 17, sets: 'grown', text: [
    (x) => `${x.n} has finished, and has a job, and a key to an office. ${x.He} goes in on Sunday, only to try the key.`] },
  { id: 's_gone', who: 'student', w: 7, when: (x) => home(x) && x.has('uni') && !x.has('grown') && x.age >= 23 && (x.un >= 9 || x.stab < 42 || p0(x)), why: (x) => (x.un >= 9 ? jobs(x) : x.stab < 42 ? 'Unrest' : 'What you decided'), up: -12, sets: 'away', text: [
    (x) => `${x.n} goes abroad, with one suitcase and a jar of ${x.his} mother’s plums. ${x.He} says that it is only for a year.`] },
  { id: 's_letter', who: 'student', w: 2, when: (x) => x.has('away') && !x.has('grown'), up: 2, again: 90, text: [
    (x) => `${x.n} writes home that the bread over there is terrible, and that ${x.he} has been promoted. ${x.His} mother reads out only the part about the bread.`,
    (x) => `On the telephone ${x.n} searches for a word, and finds only the foreign one. At both ends nobody says anything for a moment.`] },
  { id: 's_home', who: 'student', w: 6, when: (x) => x.has('away') && !x.has('grown') && !x.war && x.un < 8 && x.stab >= 50, why: () => 'Work and quiet at home', up: 24, sets: 'grown', ends: 'away', text: [
    (x) => `${x.n} is back. At the airport in ${x.cap} ${x.he} says that ${x.he} is only here on a visit. ${x.He} has brought the bicycle, and the lamp, and all the books.`] },
  { id: 's_lab', who: 'student', w: 5, when: (x) => home(x) && x.age < 34 && fresh(x, 'tech_fund'), why: law('technology fund'), up: 13, sets: 'grown', text: [
    (x) => `${x.n} has a place in one of the new laboratories. ${x.He} explains to ${x.his} father for an hour what ${x.he} does there. “So, a kind of clock,” says ${x.his} father.`] },
  { id: 's_call', who: 'student', w: 8, when: (x) => home(x) && x.age < 27 && (fresh(x, 'conscription') || x.mob >= 1), why: (x) => (x.mob >= 1 ? 'You called up the army' : 'Your law: conscription'), up: -14, sets: 'army', text: [
    (x) => `${x.n} has to go to the army. The barber asks how ${x.he} would like ${x.his} hair, and everybody in the queue laughs, except ${x.n}.`] },
  { id: 's_free', who: 'student', w: 7, when: (x) => x.has('army') && !x.war && x.mob === 0, up: 18, ends: 'army', text: [
    (x) => `${x.n} is out of the army. ${x.He} can now sleep standing up, sew on buttons, and eat anything.`] },
  { id: 's_trench', who: 'student', w: 6, when: (x) => x.has('army') && x.war, why: war, up: -16, text: [
    (x) => `A card comes from ${x.n}, with a stamp from the field post. It says that the food is good and that ${x.he} is nowhere near it. The corner is burnt.`] },

  // ---------------------------------------------------------------- the bus driver
  { id: 'd_line', who: 'driver', w: 3, when: (x) => home(x) && x.infra >= 50, why: () => 'Better roads', up: 8, text: [
    (x) => `${x.n} has a new line, over the new bridge. ${x.He} drives slowly in the middle, so that everybody can look.`] },
  { id: 'd_hole', who: 'driver', w: 3, when: (x) => home(x) && x.infra < 50, why: () => 'Bad roads', up: -6, again: 150, text: [
    (x) => `There is a hole in the road to ${x.at} that has been there so long that ${x.n} announces it: “Next stop, the hole.”`] },
  { id: 'd_fuel', who: 'driver', w: 5, when: (x) => home(x) && x.infl >= 7, why: prices, up: -8, again: 150, text: [
    (x) => `A ticket costs more than the coffee at the end of the line now. ${x.n} has stopped looking when somebody gets in at the back.`] },
  { id: 'd_quiet', who: 'driver', w: 5, when: (x) => home(x) && fresh(x, 'green_deal'), why: law('green deal'), up: 7, text: [
    (x) => `The new bus is electric, and makes no sound at all. ${x.n} hums, so that people hear it coming.`] },
  { id: 'd_empty', who: 'driver', w: 4, when: (x) => home(x) && x.un >= 9, why: jobs, up: -9, again: 170, text: [
    (x) => `The first bus in the morning used to be full. ${x.n} knows who is missing, and by now ${x.he} also knows why.`] },
  { id: 'd_troops', who: 'driver', w: 6, when: (x) => home(x) && x.war, why: war, up: -9, text: [
    (x) => `${x.n}’s bus takes soldiers to the station now. They sing on the way there. ${x.He} has asked for a different line on the way back.`] },
  { id: 'd_baby', who: 'driver', w: 2, when: home, up: 13, text: [
    (x) => `A child is born on line 6, between the market and the hospital. ${x.n} parks across two lanes and blocks the town for an hour. They name the girl after the bus.`] },

  // ---------------------------------------------------------------- the retired teacher
  { id: 't_red', who: 'teacher', w: 3, when: home, up: 5, again: 180, text: [
    (x) => `${x.n} has sent you your last speech back, corrected in red ink. There were nine mistakes. Under it stands: “Better than last time.”`,
    (x) => `${x.n} sends you a cutting with your speech in it. Two words are underlined, and in the margin stands a single question mark.`] },
  { id: 't_pension', who: 'teacher', w: 5, when: (x) => home(x) && x.infl >= 6, why: prices, up: -12, again: 130, text: [
    (x) => `${x.n}’s pension used to last until the twenty-eighth. Now it is the nineteenth. ${x.He} has sold the piano, and kept the stool.`] },
  { id: 't_work', who: 'teacher', w: 5, when: (x) => home(x) && fresh(x, 'pension_age'), why: law('later retirement'), up: -5, text: [
    (x) => `${x.n}’s neighbour has to work for two more years, on roofs. ${x.n} has begun to teach him book-keeping, on Thursdays, at the kitchen table.`] },
  { id: 't_war', who: 'teacher', w: 6, when: (x) => home(x) && x.war, why: war, up: -14, text: [
    (x) => `${x.n} takes the old class photographs down from the wall and looks up who is thirty now. Then ${x.he} hangs them back, in a different order.`] },
  { id: 't_censor', who: 'teacher', w: 5, when: (x) => home(x) && fresh(x, 'press_law'), why: law('media control'), up: -9, text: [
    (x) => `${x.n} has cancelled the newspaper, after fifty-one years. ${x.He} says that ${x.he} can make up the weather alone.`] },
  { id: 't_chess', who: 'teacher', w: 2, when: home, up: 8, text: [
    (x) => `In the park in ${x.at} ${x.n} plays chess against a boy of nine who does not speak. On Sunday he says his first word. It is “Check.”`] },
  { id: 't_end', who: 'teacher', w: 3, when: (x) => x.age >= 79, up: 0, sets: 'dead', text: [
    (x) => `${x.n} has died, at ${x.age}, in the armchair, with a red pencil in ${x.his} hand. Four hundred former pupils come to the funeral, and stand in alphabetical order.`] },

  // ---------------------------------------------------------------- what became of your answers (peoplecards.ts)
  { id: 'c_van', who: 'baker', w: 5, when: (x) => home(x) && x.has('van') && !x.has('closed') && x.infl < 9, up: 15, text: [
    (x) => `The bakery van has become famous. People come to ${x.at} by train for the poppy-seed rolls, eat them on the platform, and take the next train back.`] },
  { id: 'c_carrot', who: 'student', w: 5, when: (x) => home(x) && x.has('artist'), up: 12, text: [
    (x) => `Two other ministries have asked ${x.n} for a vegetable. ${x.He} has told them that one has to earn it.`] },
  { id: 'c_inspect', who: 'nurse', w: 5, when: (x) => home(x) && x.has('inspector'), up: 8, text: [
    (x) => `${x.n} has closed an operating theatre in ${x.cap}, because of a mouse. The professor asked whether ${x.he} knew who he was. ${x.n} asked whether the mouse did.`] },
  { id: 'c_private', who: 'nurse', w: 5, when: (x) => home(x) && x.has('private'), up: 2, text: [
    (x) => `At the private clinic there are orchids, and nobody shouts. ${x.n} earns twice as much, and takes the bus past the old hospital, although it is a detour.`] },
  { id: 'c_bus', who: 'driver', w: 5, when: (x) => home(x) && x.has('ownbus'), up: 13, text: [
    (x) => `${x.n}’s bus has four passengers now, and a second goat. ${x.He} is thinking of growing.`] },
  { id: 'c_teach', who: 'teacher', w: 5, when: (x) => home(x) && x.has('teaching'), up: 10, text: [
    (x) => `One of ${x.n}’s eleven pupils has won the spelling prize of the whole country. The word was “inauguration”. ${x.n} says that it was too easy.`] },
  { id: 'c_pardon', who: 'any', w: 5, when: (x) => home(x) && x.has('pardon') && !x.has('kiddead') && !x.has('kidarmy'), up: 10, text: [
    (x) => `${x.kid} has learned to repair clocks, and says that ${x.khe} likes things that go on by themselves. ${x.n} has eleven clocks on the wall now, and they do not agree.`] },
  { id: 'c_mp', who: 'student', w: 5, when: (x) => home(x) && x.has('mp'), up: 6, text: [
    (x) => `${x.n} has given ${x.his} first interview as a member of parliament. The reporter asked about power. ${x.n} asked whether anybody knew how to turn off the heating in the office.`] },

  // ---------------------------------------------------------------- everybody: the big things
  { id: 'a_flag', who: 'any', w: 30, when: (x) => x.lost && !x.has('occupied') && !out(x), why: (x) => `${x.under} holds ${x.at}`, up: -35, sets: 'occupied', text: [
    (x) => `There is another flag on the town hall in ${x.at}. ${x.n} has taken the street sign down in the night, and hidden it in the cellar.`,
    (x) => `Soldiers of ${x.under} are asking for papers in ${x.at}. ${x.n} has begun to walk to work through the gardens.`] },
  { id: 'a_under', who: 'any', w: 3, when: (x) => x.lost && x.has('occupied'), why: (x) => `${x.under} holds ${x.at}`, up: -8, again: 70, text: [
    (x) => `A letter from ${x.n} takes seven weeks, and somebody has cut two lines out of it. The rest is about the weather. It is a great deal about the weather.`,
    (x) => `In ${x.at} the clocks have been set to the time of ${x.under}. ${x.n} is an hour late for everything now, on principle.`,
    (x) => `The street of ${x.n} in ${x.at} has been renamed after a general of ${x.under}. The postman, who is local, cannot find it any more.`,
    (x) => `${x.n} has learned eleven words of the language of ${x.under}. Nine of them mean no.`,
    (x) => `At the market of ${x.at} one can only pay with foreign money now. ${x.n} has sewn the old notes into a cushion, and sits on it.`] },
  { id: 'a_freed', who: 'any', w: 30, when: (x) => !x.lost && x.has('occupied'), why: () => 'The town is yours again', up: 45, ends: 'occupied', text: [
    (x) => `Your soldiers are in ${x.at}. ${x.n} comes up from the cellar with the old street sign under ${x.his} arm, and asks whether anybody has four screws.`] },
  { id: 'a_kidgo', who: ['baker', 'worker', 'nurse', 'farmer', 'driver'], w: 9, when: (x) => home(x) && !x.has('kidarmy') && !x.has('kiddead') && x.kage >= 18 && x.kage <= 32 && (x.mob >= 1 || (x.war && x.hurt > 0) || fresh(x, 'conscription')), why: (x) => (x.war ? war(x) : x.mob >= 1 ? 'You called up the army' : 'Your law: conscription'), up: -16, sets: 'kidarmy', text: [
    (x) => `${x.n} takes ${x.kid} to the train. ${x.Khe} is ${x.kage}, and has a rucksack that is too big. They talk about football until the doors close.`,
    (x) => `The call-up letter for ${x.kid} lies on the kitchen table for two days before ${x.n} says that ${x.he} has seen it.`] },
  { id: 'a_kiddead', who: 'any', w: 5, when: (x) => x.has('kidarmy') && x.war && x.hurt > 1 && x.warYears >= 0.3, why: war, up: -60, sets: 'kiddead', ends: 'kidarmy', text: [
    (x) => `Two officers get out of a car in front of ${x.n}’s house. ${x.n} sees them from the window, and does not open the door for a long time. ${x.kid} was ${x.kage}.`] },
  { id: 'a_kidback', who: 'any', w: 12, when: (x) => x.has('kidarmy') && !x.war && x.mob === 0, why: () => 'Peace', up: 32, ends: 'kidarmy', text: [
    (x) => `${x.kid} is home. ${x.Khe} has slept for two days, on the floor, because the bed was too soft. ${x.n} sits in the next room and does not turn on the radio.`] },
  { id: 'a_grave', who: 'any', w: 4, when: (x) => x.has('kiddead') && !x.lost, up: -2, again: 104, text: [
    (x) => `It is ${x.kid}’s birthday. ${x.n} lays the table for one more, and then sits down and eats.`] },
  { id: 'a_war', who: 'any', w: 5, when: (x) => home(x) && x.war && x.warYears < 0.35, why: war, up: -12, again: 200, text: [
    (x) => `${x.n} hears about the war on the radio, with wet hands. ${x.He} turns it off, turns it on again, and goes to fill the bath with water, as ${x.his} grandmother did.`,
    (x) => `There is no more flour, salt or batteries in the shops of ${x.at}. ${x.n} has bought eleven candles and a kite. ${x.He} cannot explain the kite.`] },
  { id: 'a_peace', who: 'any', w: 8, when: (x) => home(x) && !x.war && x.has('waswar'), why: () => 'Peace', up: 16, ends: 'waswar', again: 100, text: [
    (x) => `On the evening of the peace ${x.n} takes the tape off the windows. It leaves a cross on the glass that no soap will take away.`,
    (x) => `In ${x.at} every car sounds its horn, for an hour and out of time. ${x.n} stands at the door in slippers, with the whole street.`,
    (x) => `${x.n} drinks the last of the water that was put aside in the bath, out of a wine glass. It tastes of soap, and of peace.`,
    (x) => `The street lamps are lit again in ${x.at}. ${x.n} had forgotten how ugly the square is, and walks round it twice.`] },
  { id: 'a_unrest', who: ['baker', 'worker', 'driver'], w: 4, when: (x) => home(x) && x.stab < 35, why: () => 'Unrest', up: -9, again: 160, text: [
    (x) => `Somebody has thrown a bench through a window two doors away. ${x.n} sweeps up the glass, although it is not ${x.his} window.`] },
  { id: 'a_calm', who: 'any', w: 1.6, when: (x) => home(x) && x.stab >= 68 && x.infl < 5 && !x.war, why: () => 'Quiet years', up: 7, again: 200, text: [
    (x) => `${x.n} has left the key in the front door all night, and noticed it only in the morning. Nobody else had noticed.`,
    (x) => `${x.n} cannot remember the name of the interior minister. ${x.He} says that this must be a good sign.`,
    (x) => `The local paper of ${x.at} has a cat in a tree on its front page. ${x.n} reads it to the end. The cat is well.`,
    (x) => `The policeman of ${x.at} has asked ${x.n} to teach him how to knit. He says that the evenings are long.`,
    (x) => `At the town meeting in ${x.at} there is only one item, a bench. It takes three hours. ${x.n} votes for green.`,
    (x) => `A foreign camera team has come to ${x.at} to film how people live here. They ask ${x.n} to do something. ${x.He} peels an apple.`] },

  // ---------------------------------------------------------------- everybody: your own levers, your laws, the neighbours
  { id: 'v_vat', who: GROWN, w: 7, when: (x) => home(x) && x.vat >= 1.5, why: (x) => `You raised VAT by ${Math.round(x.vat)} points`, up: -9, again: 60, text: [
    (x) => `${x.n} puts the coffee back on the shelf, then takes it again, then puts it back. The cashier waits. The cashier has seen this all week.`,
    (x) => `${x.n} keeps the shopping lists now. On the last one “butter” has been crossed out, and written again, very small.`] },
  { id: 'v_vatdown', who: GROWN, w: 6, when: (x) => home(x) && x.vat <= -1.5, why: () => 'You lowered VAT', up: 8, again: 60, text: [
    (x) => `There is something left on the twenty-ninth. ${x.n} does not trust it, and counts the coins on the kitchen table a second time.`] },
  { id: 'v_tax', who: GROWN, w: 6, when: (x) => home(x) && x.tax >= 1.5, why: () => 'You raised income tax', up: -7, again: 60, text: [
    (x) => `${x.n} compares the pay slip with last year’s. ${x.He} holds both against the window, one on top of the other, to see where it has gone.`] },
  { id: 'v_care', who: ['nurse', 'teacher', 'driver', 'student'], w: 6, when: (x) => home(x) && x.care <= -1, why: () => 'You cut public services', up: -11, again: 60, text: [
    (x) => `The library in ${x.at} is open on Wednesdays now, from two to four. ${x.n} sits in there from two to four.`,
    (x) => `The office where one gets help has a machine that gives out numbers. ${x.n} has number 311. On the wall it says 87, and it is a quarter to five.`] },
  { id: 'v_careup', who: ['nurse', 'teacher', 'driver', 'student', 'worker'], w: 5, when: (x) => home(x) && x.care >= 1, why: () => 'You spend more on public services', up: 11, again: 60, text: [
    (x) => `The swimming pool in ${x.at} has water in it again. ${x.n} goes on the first day, together with the whole town, and there are so many people in it that nobody can swim a stroke.`] },
  { id: 'v_near', who: 'any', w: 6, when: (x) => home(x) && !x.war && !!x.near && !x.has('guest'), why: (x) => `War in ${x.near}`, up: 2, sets: 'guest', text: [
    (x) => `A woman and two children from ${x.near} are sleeping in ${x.n}’s living room. The smaller one hides bread behind the sofa. ${x.n} finds it, and puts it back.`,
    (x) => `Somebody from ${x.near} has moved in on ${x.n}’s floor, and says good morning in three languages, to be on the safe side.`] },
  { id: 'v_guesthome', who: 'any', w: 5, when: (x) => home(x) && x.has('guest') && !x.near, why: () => 'Peace next door', up: 7, ends: 'guest', text: [
    (x) => `The guests have gone home. In ${x.n}’s kitchen they have left a tablecloth, a word that nobody else understands, and a great deal of paprika.`] },
  { id: 'v_wealth', who: GROWN, w: 4, when: (x) => home(x) && fresh(x, 'wealth_tax'), why: law('wealth tax'), up: 5, text: [
    (x) => `The big white villa above ${x.at} is for sale. ${x.n} goes to look at it on Sunday, with the family, and tells the agent that the bathroom is too small.`] },
  { id: 'v_graft', who: GROWN, w: 4, when: (x) => home(x) && fresh(x, 'anti_graft'), why: law('anti-corruption agency'), up: 10, text: [
    (x) => `For the first time ${x.n} gets a stamp at the town hall without an envelope. The clerk looks as surprised as ${x.he} does.`] },
  { id: 'v_wall', who: ['farmer', 'driver', 'teacher'], w: 4, when: (x) => home(x) && fresh(x, 'border_wall'), why: law('fortified border'), up: -4, text: [
    (x) => `A fence runs past ${x.at} now, with lamps on it. A cat goes through it twice a day. ${x.n} has never found out in which country it lives.`] },
  { id: 'v_auto', who: ['farmer', 'driver', 'teacher', 'baker'], w: 4, when: (x) => home(x) && (fresh(x, 'autonomy') || fresh(x, 'federal')), why: law('power to the regions'), up: 7, text: [
    (x) => `${x.at} has a parliament of its own, above the savings bank. ${x.n} goes to listen, and is asked to join the committee for benches.`] },
  { id: 'v_aid', who: ['student', 'nurse', 'teacher', 'driver'], w: 3, when: (x) => home(x) && fresh(x, 'foreign_aid'), why: law('foreign aid'), up: 5, text: [
    (x) => `${x.n} sees a well on television, very far away, with your flag painted on the pump. The flag is upside down. The water is not.`] },
  { id: 'v_term', who: ['teacher', 'student'], w: 4, when: (x) => home(x) && fresh(x, 'term_limits'), why: law('term limits'), up: 8, text: [
    (x) => `${x.n} has worked out on which day you will have to go, and has marked it in the calendar. ${x.He} says that it is nothing personal. The same colour marks the dentist.`] },
  { id: 'v_nat', who: ['worker', 'driver', 'baker'], w: 4, when: (x) => home(x) && fresh(x, 'nationalise'), why: law('energy in state hands'), up: 3, text: [
    (x) => `The electricity bill has a coat of arms on it now. ${x.n} finds that it looks more expensive, reads it, and finds that it is not.`] },
  { id: 'v_crown', who: GROWN, w: 4, when: (x) => home(x) && fresh(x, 'crown'), why: law('a crown'), up: 3, text: [
    (x) => `The new monarch visits ${x.at}, and shakes ${x.n}’s hand. ${x.He} does not wash it until dinner. “A warm hand,” ${x.he} says. “Smaller than on the stamp.”`] },
  { id: 'v_bank', who: ['baker', 'farmer'], w: 3, when: (x) => home(x) && fresh(x, 'central_bank'), why: law('independent central bank'), up: 4, text: [
    (x) => `The man from the bank explains to ${x.n} that nobody in the government can change the interest any more. ${x.n} asks whether the same could be done with the weather.`] },
  { id: 'v_arms', who: ['worker', 'driver'], w: 2, when: (x) => home(x) && !x.war && x.arms >= 3.5, why: (x) => `The army costs ${x.arms}% of GDP`, up: -3, again: 150, text: [
    (x) => `Tanks are being taken to an exercise through ${x.at}. ${x.n} waits at the crossing for fifty minutes, and counts them, as other people count wagons.`] },
  { id: 'v_ally', who: ['baker', 'driver', 'teacher', 'student'], w: 2, when: (x) => home(x) && !x.war && !!x.ally && !x.has('visitor'), why: (x) => `Your alliance with ${x.ally}`, up: 6, sets: 'visitor', text: [
    (x) => `A football team from ${x.ally} is visiting ${x.at}. They lose by seven goals, and ${x.n} has to teach them the song that is sung afterwards.`,
    (x) => `A street in ${x.at} is named after a city in ${x.ally} now. Nobody can pronounce it. ${x.n} has moved into it, on paper, by accident.`,
    (x) => `Soldiers from ${x.ally} are on exercise near ${x.at}, and have lost their way. ${x.n} draws them a map, on the back of a receipt. It is still being used.`] },
  { id: 'v_cheaper', who: GROWN, w: 5, when: (x) => home(x) && x.inflWas >= x.infl + 2.5 && x.infl < 9, why: (x) => `Prices +${x.infl}%, after ${Math.round(x.inflWas)}%`, up: 10, again: 70, text: [
    (x) => `For the third month the same number stands on the price of the milk. ${x.n} photographs it.`] },
  { id: 'v_jobsup', who: ['driver', 'baker', 'teacher', 'nurse'], w: 4, when: (x) => home(x) && x.un <= x.unWas - 0.8, why: () => 'More people have work', up: 8, again: 70, text: [
    (x) => `There is a sign in every second window in ${x.at}: help wanted. ${x.n} is offered a job at the hairdresser’s, while ${x.his} hair is being cut.`,
    (x) => `The benches at the station of ${x.at}, where the men used to sit in the mornings, are empty. Somebody has put flower pots on them.`] },
  { id: 'v_rich', who: ['driver', 'teacher', 'farmer', 'nurse'], w: 2.5, when: (x) => home(x) && x.grow >= 2, why: (x) => `The country grew by ${x.grow}%`, up: 6, again: 110, text: [
    (x) => `There are cranes in ${x.at}, four of them. ${x.n} has nothing against them, but would like to know what they are looking at.`,
    (x) => `A shop in ${x.at} sells nothing but cheese, from eleven countries. ${x.n} goes in out of curiosity, and comes out with something that has to live on the balcony.`,
    (x) => `The cinema in ${x.at} has opened again, after nine years. ${x.n} sees the same film three times, because of the seats.`,
    (x) => `There is a waiting list for the kindergarten in ${x.at}, a waiting list for bicycles, and since Monday a queue for the waiting lists. ${x.n} finds that this is what it looks like when things go well.`,
    (x) => `${x.n} has thrown away a pair of shoes that could still have been mended. In the night ${x.he} gets up and fetches them back in.`,
    (x) => `The station of ${x.at} has been given a clock with four faces. They all show the same time. ${x.n} has checked.`] },
  { id: 'v_poor', who: ['driver', 'teacher', 'farmer', 'nurse', 'baker'], w: 4, when: (x) => home(x) && x.grow <= -1, why: (x) => `The country shrank by ${-x.grow}%`, up: -8, again: 80, text: [
    (x) => `Three shops in a row are empty in ${x.at}. In the third window hangs a notice: “Back soon.” It has turned yellow.`,
    (x) => `${x.n} meets a man at the pawnbroker’s who used to be ${x.his} bank manager. They both look at the clocks.`,
    (x) => `The buses in ${x.at} have advertisements for bus advertisements on them. ${x.n} says that this is how one knows.`,
    (x) => `In ${x.at} people have begun to say “still”. Still at work, still here, still the old car. ${x.n} has caught ${x.p.f ? 'herself' : 'himself'} at it.`] },
  { id: 'v_flat', who: ['driver', 'worker', 'nurse'], w: 1.6, when: (x) => home(x) && x.grow === 0 && !x.war, why: () => 'No growth', up: -4, again: 150, text: [
    (x) => `${x.n} gets the same as last year, and the year before. ${x.He} says that it is restful, in a way, like a clock that has stopped.`] },
  { id: 'v_net', who: ['farmer', 'driver', 'teacher', 'baker'], w: 2, when: (x) => home(x) && x.tech >= 55 && !x.has('net'), why: () => 'New technology', up: 5, sets: 'net', text: [
    (x) => `A drone brings the post to ${x.at} now. ${x.n} has made it a landing place out of a tray, and puts a biscuit on it, out of habit.`] },
  { id: 'v_vote', who: ['teacher', 'worker', 'driver'], w: 2, when: (x) => home(x) && x.stab >= 55 && x.p.mood < 45, why: () => 'What people say about you', up: 1, again: 200, text: [
    (x) => `Your photograph hangs in the station of ${x.at}. ${x.n} has not drawn a moustache on it. ${x.He} has only corrected the one that was already there.`] },

  // ---------------------------------------------------------------- everybody: life itself (each told once in a game)
  { id: 'l_dog', who: GROWN, w: 1.6, when: home, up: 8, sets: 'dog', text: [
    (x) => `A dog has followed ${x.n} home. ${x.He} has told it that it can stay for one night. It has been told this every evening since.`] },
  { id: 'l_dogold', who: 'any', w: 1, when: (x) => home(x) && x.has('dog'), up: -6, ends: 'dog', text: [
    (x) => `The dog has died. ${x.n} still opens the door a little wider than ${x.he} needs to.`] },
  { id: 'l_wed', who: PARENT, w: 2.4, when: (x) => home(x) && !x.has('kiddead') && !x.has('kidarmy') && x.kage >= 23, up: 17, sets: 'kidwed', again: 1, text: [
    (x) => `${x.kid} gets married. ${x.n} has practised a speech for three weeks, stands up, says “Well”, and sits down again. Everybody claps.`,
    (x) => `${x.kid} got married on Tuesday, in jeans, and rang home afterwards. ${x.n} is angry for one evening. Then ${x.he} buys a very large frame.`] },
  { id: 'l_grand', who: PARENT, w: 3, when: (x) => home(x) && x.has('kidwed') && !x.has('kiddead') && x.kage >= 24, up: 19, sets: 'grand', again: 1, text: [
    (x) => `${x.n} has a grandchild. ${x.He} shows the photograph to the postman, to the other postman, and to a man who only wanted to know the way.`,
    (x) => `${x.kid} has twins. ${x.n} has been given a list of what grandparents are not to say, and has already said four of them.`] },
  { id: 'l_school', who: PARENT, w: 2, when: (x) => home(x) && !x.has('kiddead') && x.kage >= 11 && x.kage <= 17, up: 6, again: 60, text: [
    (x) => `${x.kid} has the leading part in the school play. It is a tree, but it is on the stage from the beginning to the end.`,
    (x) => `${x.kid} wants to be an astronaut, and has shaved off ${x.khis} hair to save weight. ${x.n} signs the letter from the school.`,
    (x) => `${x.kid} has been in love since Monday. ${x.Khe} has told nobody, except ${x.n}, the neighbours and the baker.`,
    (x) => `${x.kid} has written an essay about “My hero”. ${x.n} reads it with some hope. It is about the caretaker.`] },
  { id: 'l_leave', who: PARENT, w: 3, when: (x) => home(x) && !x.has('kiddead') && !x.has('kidarmy') && x.kage >= 19 && x.kage <= 24, up: -4, again: 1, text: [
    (x) => `${x.kid} has moved out. ${x.n} still cooks for one more, and has begun to feed the neighbour.`,
    (x) => `${x.kid} studies in ${x.cap}, and comes home on Fridays, with a bag of washing. ${x.n} has never been so fond of washing.`] },
  { id: 'l_ill', who: GROWN, w: 1.2, when: (x) => home(x) && x.age >= 38 && !x.has('ill'), up: -14, sets: 'ill', again: 1, text: [
    (x) => `The doctor draws ${x.n} a little picture of the heart, and puts a cross on it. ${x.n} asks whether ${x.he} may keep the drawing.`,
    (x) => `${x.n} has fallen from a ladder, with a lamp in ${x.his} hand. The lamp is all right.`] },
  { id: 'l_well', who: 'any', w: 6, when: (x) => home(x) && x.has('ill'), up: 14, ends: 'ill', again: 1, text: [
    (x) => `${x.n} may climb stairs again. ${x.He} goes up to the tower in ${x.at}, two hundred and six steps, and has to be asked to come down.`,
    (x) => `${x.n} puts the crutches in the cellar, next to the ones from last time.`] },
  { id: 'l_wall', who: GROWN, w: 1.2, when: (x) => home(x) && !x.has('feud'), up: -4, sets: 'feud', text: [
    (x) => `${x.n} and the neighbour are not speaking any more, because of a pear tree. The pears fall on both sides.`] },
  { id: 'l_wallend', who: 'any', w: 2, when: (x) => home(x) && x.has('feud'), up: 9, ends: 'feud', text: [
    (x) => `There is a bowl of pears outside ${x.n}’s door this morning, with no note. In the evening ${x.he} puts the empty bowl back, with plums in it.`] },
  { id: 'l_song', who: GROWN, w: 1.3, when: home, up: 7, sets: 'choir', text: [
    (x) => `${x.n} has joined the choir in ${x.at}. ${x.He} has been asked to sing a little less loudly, and to come every week.`] },
  { id: 'l_song2', who: GROWN, w: 1.5, when: (x) => home(x) && x.has('choir'), up: 9, ends: 'choir', text: [
    (x) => `The choir of ${x.at} has come second in the national competition. ${x.n} was allowed to turn the pages.`] },
  { id: 'l_sea', who: GROWN, w: 1.3, when: (x) => home(x) && x.season === 'summer' && !x.war && x.age < 70 && !x.has('out') && !x.has('closed'), up: 9, text: [
    (x) => `${x.n} goes on holiday for the first time in six years, and sends you a postcard. It has a donkey on it. There is no message, only the donkey.`] },
  { id: 'l_snow', who: ['baker', 'nurse', 'teacher', 'driver'], w: 1.2, when: (x) => home(x) && x.season === 'winter', up: 5, text: [
    (x) => `${x.n} finds a letter behind the cupboard, forty years old and never sent. ${x.He} knows both of them. One of them lives round the corner.`] },
  { id: 'l_lotto', who: GROWN, w: 1, when: home, up: 6, text: [
    (x) => `${x.n} has four numbers right in the lottery. It is enough for a pair of shoes, and for talking about the fifth number until the spring.`] },
  { id: 'l_key', who: GROWN, w: 1, when: home, up: 3, text: [
    (x) => `A parcel arrives at ${x.n}’s door for a woman who died in 1987. ${x.He} looks for the family for two months, and finds a cousin, who cries on the telephone. It is a hat.`] },
  { id: 'l_swim', who: ['worker', 'nurse', 'driver'], w: 1, when: (x) => home(x) && x.season === 'summer', up: 15, text: [
    (x) => `${x.n} pulls a child out of the river at ${x.at}. The mother wants to know the name of the rescuer. ${x.n} is already on the bus, and wet.`] },
  { id: 'l_bees', who: ['farmer', 'teacher', 'worker'], w: 1, when: (x) => home(x) && x.season !== 'winter', up: 6, sets: 'bees', text: [
    (x) => `${x.n} keeps bees now. ${x.He} has read that they recognise faces, and takes ${x.his} hat off to them.`] },
  { id: 'l_honey', who: 'any', w: 1.6, when: (x) => home(x) && x.has('bees'), up: 6, ends: 'bees', text: [
    (x) => `You receive a jar of honey, with a label written by hand: “From ${x.n} and 40,000 others.”`] },
  { id: 'l_band', who: ['student', 'driver', 'worker'], w: 1.2, when: (x) => home(x) && x.age < 45, up: 8, text: [
    (x) => `${x.n} plays the trumpet in a band called “The Interest Rates”. They have three songs, and eleven people who come to hear them.`] },
  { id: 'l_love', who: 'student', w: 2, when: (x) => home(x) && x.age >= 19, up: 14, sets: 'pair', text: [
    (x) => `${x.n} has met somebody, in the queue for a passport. They were number 40 and number 41. By number 60 it was settled.`] },
  { id: 'l_pairend', who: 'student', w: 1.6, when: (x) => x.has('pair') && !x.has('baby'), up: -16, ends: 'pair', text: [
    (x) => `Number 41 has moved out, and taken the good pan. ${x.n} eats bread for a week, and listens to one song.`] },
  { id: 'l_baby', who: 'student', w: 2, when: (x) => home(x) && x.has('pair') && x.age >= 25, up: 18, sets: 'baby', text: [
    (x) => `${x.n} has a daughter. She weighs as much as four bags of flour, and has already been shown to you, in a letter with eleven photographs.`] },
  { id: 'l_room', who: 'student', w: 2, when: (x) => home(x) && x.has('uni') && !x.has('grown'), up: 3, text: [
    (x) => `${x.n} shares a kitchen with six others. Somebody has been labelling the eggs, with names. The names are not those of the six.`] },
  { id: 'l_job', who: 'student', w: 2, when: (x) => home(x) && x.has('uni') && !x.has('grown'), up: 1, text: [
    (x) => `${x.n} sells ice cream in the evenings, dressed as a penguin. ${x.He} has met two of ${x.his} professors that way, and one of them bought nothing.`] },
  { id: 'l_fail', who: 'student', w: 2, when: (x) => home(x) && x.has('uni') && !x.has('grown'), up: -8, text: [
    (x) => `${x.n} has failed statistics, for the second time. ${x.He} works out how likely that was, and gets that wrong as well.`] },
  { id: 'l_quiz', who: 'teacher', w: 2, when: home, up: 9, text: [
    (x) => `${x.n} has won a quiz on television, against two professors and a judge. The last question was about you. ${x.He} got it right, and sighed.`] },
  { id: 'l_class', who: 'teacher', w: 2, when: home, up: 7, text: [
    (x) => `A former pupil stops ${x.n} in the street. He is sixty, and a surgeon. He still takes his hands out of his pockets.`] },
  { id: 'l_eyes', who: 'teacher', w: 2, when: home, up: -7, text: [
    (x) => `${x.n} needs a magnifying glass for the newspaper now. ${x.He} says that the news has not improved by being larger.`] },
  { id: 'l_cake', who: 'baker', w: 2, when: (x) => home(x) && !x.has('closed'), up: 7, text: [
    (x) => `Somebody has ordered a cake in the shape of a tax office. ${x.n} works on it for two days, and does not ask what is going to be done to it.`] },
  { id: 'l_thief', who: 'baker', w: 2, when: (x) => home(x) && !x.has('closed'), up: 2, text: [
    (x) => `Every morning one roll is missing. ${x.n} has found out who it is. Since then there has been an extra one on the tray, near the door.`] },
  { id: 'l_night', who: 'nurse', w: 2, when: home, up: 6, text: [
    (x) => `An old sailor on ward four cannot sleep. ${x.n} reads him the timetable of the ferries. He is gone by the third harbour, and snores until morning.`] },
  { id: 'l_ring', who: 'nurse', w: 2, when: home, up: 6, text: [
    (x) => `A patient has asked ${x.n} to marry him. He is ninety-one, and says that he will not wait for ever.`] },
  { id: 'l_calf', who: 'farmer', w: 2, when: (x) => home(x) && x.season === 'spring', up: 8, text: [
    (x) => `A calf is born at half past two at night, the wrong way round. ${x.n} sits in the straw until it stands. Nobody will ever hear of it, except you, now.`] },
  { id: 'l_scare', who: 'farmer', w: 2, when: (x) => home(x) && x.season !== 'winter', up: 4, text: [
    (x) => `${x.n}’s scarecrow wears an old suit of yours, bought at a charity sale. The birds sit on it. ${x.n} says that this need not mean anything.`] },
  { id: 'l_lost', who: 'driver', w: 2, when: home, up: 5, text: [
    (x) => `Left on ${x.n}’s bus this month: nine umbrellas, a tuba, and a wedding ring. The ring was fetched after an hour, by a man who kissed ${x.him}.`] },
  { id: 'l_snowbus', who: 'driver', w: 2, when: (x) => home(x) && x.season === 'winter', up: 6, text: [
    (x) => `${x.n}’s bus is stuck in the snow all night, with fourteen people in it. By morning they have elected a chairman, and nobody wants to get off.`] },
  { id: 'l_tool', who: 'worker', w: 2, when: home, up: 7, text: [
    (x) => `${x.n} has built a machine in the garage that peels potatoes. It also throws them. The kitchen has been painted again.`] },
  { id: 'l_match', who: ['worker', 'driver'], w: 2, when: home, up: 5, text: [
    (x) => `The football team of the ${x.p.role === 'driver' ? 'bus depot' : 'works'} has won a match for the first time since 2009. ${x.n} was in goal, and does not know how it happened either.`] },
];
/** a graduate who has seen too much of you to stay */
function p0(x: L) { return x.has('march') && x.p.mood < 40; }

const JOB: Record<Role, { title: string; place: string }> = {
  baker: { title: 'baker', place: 'in the bakery' }, worker: { title: 'mechanic', place: 'at the works' }, nurse: { title: 'nurse', place: 'in the hospital' }, farmer: { title: 'farmer', place: 'on the farm' },
  student: { title: 'student', place: 'in a students’ room' }, driver: { title: 'bus driver', place: 'on the bus' }, teacher: { title: 'retired teacher', place: 'at the kitchen table' },
};
/** Where you meet them. */
export function placeOfWork(p: Person): string {
  const h = (f: string) => p.flags.includes(f);
  return p.role === 'baker' && h('van') ? 'at the bakery van' : (p.role === 'worker' && h('out')) || (p.role === 'student' && (h('grown') || !h('uni'))) ? 'at home' : JOB[p.role].place;
}
/** What this person is right now, in two or three words. */
export function jobOf(p: Person): string {
  const h = (f: string) => p.flags.includes(f);
  if (h('dead')) return JOB[p.role].title;
  if (h('army')) return 'soldier';
  if (p.role === 'baker') return h('closed') ? 'baker without a shop' : h('van') ? 'baker with a van' : h('second') ? 'baker with two shops' : 'baker';
  if (p.role === 'worker') return h('out') ? 'mechanic out of work' : h('foreman') ? 'foreman' : 'mechanic';
  if (p.role === 'nurse') return h('inspector') ? 'hospital inspector' : h('private') ? 'nurse in a private clinic' : h('head') ? 'head nurse' : 'nurse';
  if (p.role === 'farmer') return h('cheese') ? 'cheesemaker' : 'farmer';
  if (p.role === 'student') return h('away') ? 'abroad' : h('mp') ? 'member of parliament' : h('grown') ? (h('lab') ? 'researcher' : h('medicine') ? 'doctor' : h('bridges') ? 'engineer' : 'at work') : h('uni') ? 'student' : 'school leaver';
  if (p.role === 'teacher' && h('teaching')) return 'teacher again';
  if (p.role === 'driver' && h('ownbus')) return 'owner of one bus';
  return JOB[p.role].title;
}
/** Where you sit when you go to see them. Two for each. */
export const SCENES: Record<Role, ((x: L) => string)[]> = {
  baker: [(x) => (x.has('van') ? `${x.n} makes room for you in the van. You sit on a flour sack, and hold the change.` : x.has('closed') ? `${x.n} unlocks the empty shop for you. It still smells of bread.` : `${x.n} puts you behind the counter, because there is no other chair, and two customers order rolls from you.`), (x) => `You come at four in the morning, because that is when ${x.n} has time. It is very warm, and there is flour on your sleeve.`, (x) => `${x.n} lets you plait a loaf. You are given it to take home afterwards, because it cannot be sold.`],
  worker: [(x) => (x.has('out') ? `${x.n} opens the door in a good shirt. There is a pile of applications on the table.` : `You sit on two crates behind the hall, and ${x.n} shares ${x.his} lunch with you. It is mostly onions.`), (x) => `${x.n} has cleaned the garage for your visit. A radio lies on the bench in ninety pieces, and one of them ends up in your hand.`, (x) => `The machines are too loud for talking, so ${x.n} writes on a piece of cardboard, and you write back. You keep the cardboard.`],
  nurse: [(x) => `${x.n} has eleven minutes. You drink the coffee from the machine, standing up, and somebody asks you for a blanket.`, (x) => `${x.n} takes you up to the roof of the hospital, where the nurses smoke. From here you can see all of ${x.at}.`, (x) => `You are given a white coat, so as not to frighten anybody. A man in the corridor shows you his knee.`],
  farmer: [(x) => `${x.n} does not stop working because of you. You carry a bucket. It is heavier than it looks.`, (x) => `There is soup, there is a dog under the table, and ${x.n} has put on a tie for you, and forgotten to take off the boots.`, (x) => `${x.n} shows you the whole farm, every gate of it. At the last one ${x.he} leans on the wood, and only then begins to talk.`],
  student: [(x) => (x.has('away') ? `${x.n} can only be reached by telephone. In the background somebody is laughing in another language.` : `You sit on a bed, because the chair has books on it. ${x.n} makes tea in a measuring jug.`), (x) => `${x.n} had not believed that you would really come, and has forgotten all the questions. Then they come back, one after the other.`, (x) => `${x.n} meets you on the stairs, because inside somebody is asleep. You both whisper. It makes everything sound more important.`],
  driver: [(x) => `You ride the whole of line 6, in the front seat, and back. ${x.n} talks without taking ${x.his} eyes off the road.`, (x) => `The depot is empty at noon. ${x.n} lets you sit at the wheel, and shows you which button opens the doors.`, (x) => `At the end of the line there is a hut with a stove. ${x.n} has eight minutes, and two cups.`],
  teacher: [(x) => `${x.n} has laid out biscuits, and your last three speeches. There is a red pencil next to them.`, (x) => `${x.n} asks you to sit up straight. You are, after all, on television. Then there is cake.`, (x) => `${x.n} plays chess with you while you talk. You lose in nineteen moves, and are told why.`],
};

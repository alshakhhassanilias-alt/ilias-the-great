/**
 * What a law in another country would mean for you (homelaws.ts, homecards.ts). `on`: they pass it, `off`: they scrap it.
 * The effects are the ones you really feel, and only for a vote you have been told about. `also` is what it changes in
 * their own army, in the same words for passing it (first) and scrapping it (second).
 * (Data only: the cards read it while the modules are still loading.) {n} {N}: the country, {l}: who leads it.
 */
import type { Fx } from './sitkit';

interface Word { on: [string, Fx]; off: [string, Fx]; also?: [string, string] }
export const ABROAD: Record<string, Word> = {
  min_wage: {
    on: ['For years your shoe factories have lost against one fact: in {n} people sew for less. If this passes, they will sew for a fifth more. Your factories have already ordered leather.', { jobs: -0.1, bus: 2 }],
    off: ['{N} is about to pay its lowest wages less again. Your shoe makers have looked at the price of a pair, and then at each other.', { jobs: 0.1, lab: -2 }] },
  healthcare: {
    on: ['Half of the night nurses in your hospitals come from {n}. If care becomes free there, their own hospitals will need them, and pay them. Some have already asked about trains.', { stab: -0.5, lab: -2 }],
    off: ['{N} wants to close its free clinics. Nine hundred of its nurses have written to your hospitals this week, and your hospitals have empty wards.', { stab: 0.5, lab: 2 }] },
  pension_age: {
    on: ['In {n} people are to work until they are older, and the state will have money again. A first list of what to spend it on has reached your embassy. Your companies are on it.', { bus: 2 }],
    off: ['{N} wants to send its people home two years earlier, and to borrow the money for it. Some of it would be borrowed from your banks.', { bus: -2 }] },
  flat_tax: {
    on: ['One low tax for everybody, from the first of the month. Four of your largest companies have suddenly discovered how beautiful {n} is.', { invest: -0.1 }],
    off: ['If {n} gives up its low tax, eleven company headquarters will stand in the wrong country. Your finance ministry has printed a brochure.', { invest: 0.1 }] },
  wealth_tax: {
    on: ['The rich of {n} are to pay more, and the rich of {n} have aeroplanes. Two of them landed in your capital on Sunday, to look at houses.', { invest: 0.1, lab: -1 }],
    off: ['{N} wants to leave its rich alone again. Your own rich have noticed, and mention it at every dinner.', { bus: -2 }] },
  privatise: {
    on: ['The telephones, the railways and the airline of {n} are for sale. Your companies would like to buy. So would people you do not trust.', { bus: 3 }],
    off: ['{N} wants its telephones and its railways back from the people it sold them to. Some of those people are yours.', { bus: -3 }] },
  nationalise: {
    on: ['The power stations of {n} are to belong to the state, and two of them belong to a company of yours. It has been offered a price, and a deadline.', { bus: -3 }],
    off: ['{N} wants to sell its power stations. Your energy companies have sent people there with tape measures.', { bus: 3 }] },
  tech_fund: {
    on: ['{N} wants to put the savings of a generation into chips and machines that think. Its embassy has begun to invite your best students to dinner.', { tech: -0.2 }],
    off: ['{N} wants to stop paying for its laboratories. Two hundred people there know how to make very small things, and do not know where they will work in spring.', { tech: 0.2 }] },
  farm_aid: {
    on: ['If {n} pays its farmers for every sack, their wheat will cost less in your shops than your own. Your farmers have tractors, and they know the way to the capital.', { reg: -3 }],
    off: ['{N} wants to stop paying its farmers for every sack. In your villages people have read the news twice, and then opened a bottle.', { reg: 3 }] },
  green_deal: {
    on: ['{N} wants to close its coal plants. On days without wind it will have to buy its power somewhere, and your power stations have sent a price list.', { bus: 2, lib: 1 }],
    off: ['{N} wants to light its old coal plants again. It has promised that the smoke will stay on its own side.', { lib: -2, stab: -0.5 }] },
  conscription: {
    on: ['If this passes, everybody in {n} who turns eighteen will learn to shoot. {N} says that it has nobody in particular in mind.', { stab: -0.5, mil: 2 }],
    off: ['{N} wants to send its recruits home for good. Your general staff has asked for the text twice, because it could not believe it.', { stab: 0.5 }],
    also: ['It can call up a quarter more people', 'It can call up a fifth fewer people'] },
  police: {
    on: ['In {n} the police will be able to hold people without saying why. Your citizens travel there too. Last week it was a student with a camera.', { lib: -2 }],
    off: ['{N} wants to give everybody it arrests a lawyer. Forty of your citizens are in its prisons, and would get one as well.', { lib: 2 }] },
  war_powers: {
    on: ['Until now a war needed the parliament of {n}, and three weeks of speeches. If this passes, it needs one signature. {l} has a pen.', { stab: -0.5, mil: 2 }],
    off: ['{N} wants its parliament to be asked before a war. You have heard debates there. They would give you weeks.', { stab: 0.5 }],
    also: ['It attacks 5% harder, and starts a war more easily', 'It attacks 5% less hard, and starts a war less easily'] },
  border_wall: {
    on: ['{N} wants a wall along its frontier, with cameras on it. Nobody has told your embassy who it is meant for.', { bus: -2, nat: 1 }],
    off: ['{N} wants to take its fences down. Your lorry drivers have stood in front of them for years, and know every post by name.', { bus: 2 }],
    also: ['It is 6% harder to attack', 'It is 6% easier to attack'] },
  press_law: {
    on: ['Every newspaper in {n} will need a licence, and yours will too. Your correspondent there has sent three reports tonight, in case they are the last.', { lib: -2 }],
    off: ['{N} wants to stop licensing its newspapers. Your correspondent there may have the old desk back, and most of the notes.', { lib: 2 }] },
  anti_graft: {
    on: ['For years your companies have paid a man in {n}, so that their lorries may leave. If this passes, the man will need a lawyer, and the lorries will simply leave.', { bus: 3 }],
    off: ['{N} wants to close the agency that hunts bribes. A man there has already rung your companies, and asked after their lorries.', { bus: -3 }] },
  autonomy: {
    on: ['The regions of {n} are to have parliaments of their own. In one of your regions people have watched this on television, and were very quiet afterwards.', { reg: -2, lib: 1 }],
    off: ['{N} wants to take the parliaments away from its regions. In yours, people have cut the report out of the newspaper.', { reg: 2, stab: -0.5 }] },
  migration: {
    on: ['{N} wants to give a visa to every doctor, engineer and builder who asks. On Monday there was a queue outside its embassy in your capital. You knew some of them.', { bus: -2, tech: -0.1 }],
    off: ['{N} wants to stop its visas. Engineers who had packed for {n} are looking at the map again, and you are on it.', { bus: 2, tech: 0.1 }] },
  free_trade: {
    on: ['No more duties, on anything, from anybody. Your exporters read the draft standing up.', { bus: 3, jobs: -0.1 }],
    off: ['{N} wants its customs officers back. Your exporters have asked how long a cheese can wait.', { bus: -3, jobs: 0.1 }],
    also: ['It signs trade deals more easily', 'It signs trade deals less easily'] },
  foreign_aid: {
    on: ['{N} wants to give money to half of the world. There will be a flag on every sack of flour, and people remember who brought the flour.', { rep: -1 }],
    off: ['{N} wants to stop its aid. In eleven countries there are clinics that will need a new friend by June.', { rep: 1 }] },
  federal: {
    on: ['{N} wants to become a country of states, each with a government of its own. Your ambassador has asked for six more cars. Your companies have found out that one can ask twice.', { bus: 1 }],
    off: ['{N} wants to rule everything from its capital again. One telephone call could then change anything, and your companies do not know who picks up.', { bus: -1 }] },
  central_bank: {
    on: ['{N} wants a bank that no politician may ring. Its money would be worth the same on Friday as on Monday, and your exporters could sign for five years.', { bus: 2 }],
    off: ['{N} wants to give the printing press back to its ministers. Your banks hold a good deal of its money, and have begun to count it.', { bus: -2, infl: 0.1 }] },
  term_limits: {
    on: ['Two terms, and then home. {l} would have to do the sum as well. Whoever you deal with there, you would know until when.', { lib: 1 }],
    off: ['Nobody in {n} would have to leave office any more, however long they have been in it. “This is not about me,” says {l}.', { lib: -2 }] },
  presidential: {
    on: ['{l} wants to decide alone what has needed a parliament until now. Your calls there will be short. So will the answers.', { lib: -1 }],
    off: ['{N} wants a parliament that has to be asked. Everything there will take longer, the good things and the bad ones.', { lib: 1 }] },
  crown: {
    on: ['{N} wants a monarch who rules over nothing at all. Your magazines have cleared eleven pages.', { nat: 1 }],
    off: ['{N} wants to send its crown home. Your own nationalists find it terrible, and have said so with a candle in the window.', { nat: -1 }] },
  clerics: {
    on: ['In {n} a council of clerics will read every law before it becomes one. They have read one of yours as well, and underlined a good deal.', { lib: -2 }],
    off: ['{N} wants to send its council of clerics home. On the first evening people danced on a roof there, and nobody came.', { lib: 2 }] },
};

/** The order in which saves count the laws (`l` in a card's data): only add at the end. */
export const ORDER: string[] = Object.keys(ABROAD);
/** Meddling in a vote: capital, share of GDP, how far it moves the vote, and how often it comes out. */
export const MEDDLE_PC = 5, MEDDLE_COST = 0.0002, MEDDLE_PUSH = 0.2, MEDDLE_CAUGHT = 0.25;

/** What a law is called in a sentence about another country: "votes on a border wall", "may scrap its border wall". */
export const NAMED: Record<string, [string, string]> = {
  min_wage: ['a higher minimum wage', 'its higher minimum wage'], healthcare: ['free healthcare', 'free healthcare'], pension_age: ['a later pension', 'the later pension'], flat_tax: ['a flat tax', 'its flat tax'], wealth_tax: ['a wealth tax', 'its wealth tax'],
  privatise: ['the sale of its state companies', 'the sale of its state companies'], nationalise: ['state control of energy', 'state control of energy'], tech_fund: ['a technology fund', 'its technology fund'], farm_aid: ['support for its farmers', 'the support for its farmers'],
  green_deal: ['a green deal', 'its green deal'], conscription: ['conscription', 'conscription'], police: ['wider powers for its police', 'the wide powers of its police'], war_powers: ['war without parliament', 'war without parliament'], border_wall: ['a border wall', 'its border wall'],
  press_law: ['licences for newspapers', 'licences for newspapers'], anti_graft: ['an anti-corruption agency', 'its anti-corruption agency'], autonomy: ['regional parliaments', 'its regional parliaments'], migration: ['open labour migration', 'open labour migration'],
  free_trade: ['free trade', 'free trade'], foreign_aid: ['foreign aid', 'its foreign aid'], federal: ['a federal constitution', 'its federal constitution'], central_bank: ['an independent central bank', 'the independence of its central bank'],
  term_limits: ['term limits', 'its term limits'], presidential: ['a presidential system', 'its presidential system'], crown: ['a crown', 'its crown'], clerics: ['a council of guardians', 'its council of guardians'],
};

/** The laws of 2021, for countries people know something about (roughly what is in force there). The rest follows from the kind of state. */
export const LAWS_2021: Record<string, string> = {
  'United States of America': 'central_bank term_limits federal presidential tech_fund privatise', Canada: 'healthcare federal central_bank free_trade migration foreign_aid', Mexico: 'term_limits free_trade federal presidential farm_aid',
  'United Kingdom': 'healthcare crown central_bank privatise min_wage foreign_aid', France: 'healthcare presidential farm_aid min_wage nationalise foreign_aid', Germany: 'healthcare federal foreign_aid green_deal migration central_bank',
  Italy: 'healthcare autonomy farm_aid pension_age anti_graft', Spain: 'healthcare autonomy crown min_wage farm_aid', Portugal: 'healthcare min_wage migration farm_aid', Netherlands: 'healthcare crown free_trade foreign_aid pension_age', Belgium: 'healthcare federal crown min_wage',
  Austria: 'healthcare federal conscription min_wage', Switzerland: 'federal conscription central_bank flat_tax tech_fund', Sweden: 'healthcare conscription foreign_aid crown green_deal', Norway: 'healthcare conscription foreign_aid crown nationalise', Denmark: 'healthcare conscription foreign_aid green_deal crown', Finland: 'healthcare conscription anti_graft tech_fund',
  Iceland: 'healthcare anti_graft free_trade', Ireland: 'free_trade flat_tax migration tech_fund', Poland: 'farm_aid min_wage border_wall free_trade', Czechia: 'healthcare free_trade central_bank anti_graft', Slovakia: 'flat_tax healthcare free_trade', Hungary: 'flat_tax border_wall press_law farm_aid', Romania: 'flat_tax anti_graft free_trade', Bulgaria: 'flat_tax free_trade farm_aid',
  Greece: 'conscription pension_age healthcare border_wall', Croatia: 'healthcare free_trade farm_aid', Slovenia: 'healthcare min_wage free_trade', Estonia: 'flat_tax conscription tech_fund free_trade', Latvia: 'free_trade border_wall anti_graft', Lithuania: 'conscription free_trade border_wall', Serbia: 'presidential farm_aid nationalise', Ukraine: 'conscription anti_graft presidential farm_aid', Moldova: 'anti_graft farm_aid free_trade',
  Belarus: 'conscription police press_law presidential nationalise', Russia: 'conscription police press_law presidential war_powers flat_tax', China: 'police press_law presidential nationalise tech_fund', 'North Korea': 'conscription police press_law presidential war_powers border_wall nationalise', Taiwan: 'conscription healthcare tech_fund free_trade', 'South Korea': 'conscription tech_fund healthcare free_trade', Japan: 'healthcare crown tech_fund farm_aid central_bank', Mongolia: 'conscription free_trade',
  India: 'federal border_wall farm_aid tech_fund', Pakistan: 'war_powers federal police', Bangladesh: 'police free_trade farm_aid', Indonesia: 'autonomy farm_aid nationalise', Vietnam: 'conscription police press_law free_trade', Singapore: 'conscription free_trade flat_tax press_law tech_fund', Thailand: 'conscription crown healthcare war_powers', Malaysia: 'federal crown free_trade', Philippines: 'presidential term_limits police migration', Myanmar: 'police press_law war_powers', Cambodia: 'police press_law crown',
  Turkey: 'conscription presidential press_law border_wall', Israel: 'conscription border_wall tech_fund healthcare', Iran: 'clerics conscription police press_law nationalise', Iraq: 'federal nationalise farm_aid', 'Saudi Arabia': 'police press_law nationalise clerics', 'United Arab Emirates': 'conscription police flat_tax migration nationalise', Qatar: 'conscription press_law migration nationalise', Kuwait: 'conscription nationalise migration', Egypt: 'conscription police press_law presidential farm_aid', Syria: 'conscription police press_law war_powers', Jordan: 'police farm_aid free_trade', Lebanon: 'privatise free_trade', Yemen: 'war_powers clerics', Afghanistan: 'clerics press_law police',
  Algeria: 'conscription nationalise police farm_aid', Morocco: 'conscription police farm_aid free_trade', Tunisia: 'conscription anti_graft free_trade', Libya: 'war_powers nationalise', Nigeria: 'federal nationalise farm_aid', 'South Africa': 'min_wage healthcare term_limits anti_graft', Ethiopia: 'federal nationalise war_powers', Kenya: 'term_limits autonomy free_trade', Ghana: 'term_limits healthcare free_trade', Rwanda: 'police press_law healthcare tech_fund', Eritrea: 'conscription press_law police nationalise', Senegal: 'term_limits free_trade farm_aid',
  Brazil: 'conscription federal healthcare farm_aid min_wage', Argentina: 'federal min_wage nationalise healthcare', Chile: 'term_limits free_trade privatise central_bank', Colombia: 'term_limits free_trade central_bank conscription', Peru: 'term_limits free_trade central_bank', Venezuela: 'federal nationalise press_law police presidential', Cuba: 'healthcare nationalise press_law police conscription', Bolivia: 'nationalise autonomy farm_aid', Uruguay: 'healthcare term_limits free_trade min_wage', 'Costa Rica': 'healthcare term_limits green_deal free_trade', 'El Salvador': 'police war_powers presidential', Nicaragua: 'police press_law presidential',
  Australia: 'healthcare federal free_trade min_wage border_wall', 'New Zealand': 'healthcare free_trade anti_graft min_wage', Kazakhstan: 'conscription press_law presidential tech_fund', Uzbekistan: 'conscription police press_law presidential', Turkmenistan: 'conscription police press_law presidential nationalise', Tajikistan: 'conscription police press_law presidential', Azerbaijan: 'conscription police press_law presidential nationalise', Armenia: 'conscription anti_graft free_trade', Georgia: 'conscription free_trade flat_tax', Kyrgyzstan: 'conscription presidential',
};

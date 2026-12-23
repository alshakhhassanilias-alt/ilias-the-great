/* THE LEDGER — simulation engine.
   Pure: no React, no storage, no clock. Everything it changes lives on the
   world object you pass in, so it runs the same on a phone and headless. */

const START_YEAR = 1900;

/* ---------- name pools (8 regions) ---------- */
const POOLS = {
  latin: {
    first: ["Diego","Mateo","Rafael","Bruno","Tadeo","Gabriel","Lucas","Enzo","Nicolas","Santiago","Emiliano","Joaquin","Alvaro","Marcos","Sergio","Andres","Felipe","Renato","Cesar","Hernan","Pablo","Facundo","Gustavo","Valerio","Leandro"],
    last: ["Silva","Costa","Herrera","Rodriguez","Fernandez","Almeida","Torres","Cabrera","Vidal","Munoz","Moreno","Castillo","Rojas","Vargas","Mendoza","Delgado","Navarro","Rios","Campos","Duarte","Salazar","Pereira","Sosa","Quintero","Ibarra"],
  },
  anglo: {
    first: ["Jack","Harry","Tom","James","Oliver","George","Charlie","Leo","Noah","Ethan","Callum","Owen","Rhys","Declan","Liam","Connor","Mason","Alfie","Reece","Kieran","Cody","Brandon","Tyler","Dylan","Aidan"],
    last: ["Smith","Taylor","Walker","Wright","Turner","Hughes","Baker","Foster","Clarke","Reid","Murray","Doyle","Griffiths","Kennedy","Burns","Fleming","Barnes","Dawson","Pearce","Whitfield","Holloway","Gallagher","O'Brien","McAllister","Ferguson"],
  },
  nordic: {
    first: ["Lukas","Finn","Jonas","Elias","Felix","Niklas","Erik","Tobias","Sven","Anders","Magnus","Henrik","Kasper","Emil","Viktor","Oskar","Mikkel","Johan","Axel","Lars","Matthias","Stefan","Florian","Jannik","Till"],
    last: ["Muller","Schmidt","Bergstrom","Larsen","Andersen","Weber","Hansen","Fischer","Nilsson","Berg","Lindgren","Dahl","Holm","Nygaard","Sorensen","Krause","Wagner","Hoffmann","Keller","Brandt","Eskildsen","Johansson","Lund","Vogel","Richter"],
  },
  slavic: {
    first: ["Ivan","Petr","Marek","Milan","Dragan","Igor","Andrei","Viktor","Pavel","Stefan","Nikola","Luka","Matej","Tomas","Jakub","Aleksandar","Dmitri","Bogdan","Zoran","Mirko","Vladislav","Radek","Dusan","Artem","Yuri"],
    last: ["Kovac","Novak","Sokolov","Horvat","Dvorak","Petrov","Kowalski","Nowak","Volkov","Zima","Jovanovic","Petrovic","Kuznetsov","Popov","Svoboda","Zorec","Babic","Zielinski","Marek","Ivanov","Simic","Kral","Urban","Blazek","Stanic"],
  },
  mena: {
    first: ["Amir","Tariq","Omar","Youssef","Karim","Sami","Rashid","Faisal","Hamza","Zayd","Nabil","Bilal","Idriss","Mehdi","Sofiane","Walid","Anwar","Jamal","Khalid","Mustafa","Riyad","Ayoub","Ismail","Adel","Hakim"],
    last: ["Haddad","Nasser","Khalil","Farouk","Aziz","Saleh","Mansour","Qureshi","Rahman","Idris","Benali","Bouazza","Cherif","Meziane","Hamdi","Zerhouni","Taleb","Amrani","Bakri","Sabri","Fahmi","Ghazi","Najjar","Othmani","Kaddour"],
  },
  eastasia: {
    first: ["Kai","Yuki","Ren","Haruto","Sora","Minjun","Jinho","Wei","Jian","Takumi","Daichi","Kenta","Riku","Sung","Hyun","Cheng","Feng","Akira","Shota","Yuto","Joon","Tae","Ming","Hao","Kazuki"],
    last: ["Tanaka","Nakamura","Suzuki","Watanabe","Kim","Park","Wang","Chen","Li","Sato","Takahashi","Yamamoto","Lee","Choi","Zhang","Liu","Kobayashi","Kato","Jung","Kang","Huang","Zhao","Ito","Yoshida","Mori"],
  },
  southasia: {
    first: ["Arjun","Rahul","Vikram","Sanjay","Imran","Asif","Rakesh","Dinesh","Kiran","Farhan","Nadeem","Ashan","Chamara","Tenzin","Suraj","Anil","Zubair","Tariq","Ravi","Nabin","Prakash","Salman","Kabir","Rohan","Dev"],
    last: ["Sharma","Patel","Khan","Singh","Fernando","Perera","Rahman","Hossain","Gurung","Thapa","Ahmed","Chowdhury","Jayasuriya","Mehta","Reddy","Kumar","Das","Malik","Iqbal","Bashir","Silva","Dorji","Rana","Verma","Kapoor"],
  },
  africa: {
    first: ["Kwame","Kofi","Amara","Idris","Themba","Sipho","Chidi","Emeka","Ade","Junior","Moussa","Seydou","Ousmane","Mamadou","Abdoulaye","Didier","Samuel","Blessing","Tendai","Kagiso","Baraka","Juma","Farai","Zola","Obi"],
    last: ["Mensah","Okafor","Diallo","Toure","Mbeki","Nwosu","Achebe","Boateng","Osei","Kamara","Keita","Traore","Cisse","Ndiaye","Sow","Ekang","Mwangi","Otieno","Dlamini","Moyo","Banda","Chukwu","Adeyemi","Sesay","Nkosi"],
  },
};

/* ---------- nations: flag, name, tier, region ---------- */
const N = (flag,name,tier,region)=>({flag,name,tier,region});
const SEED = [
  N("🏴󠁧󠁢󠁥󠁮󠁧󠁿","England",1,"anglo"),N("🏴󠁧󠁢󠁳󠁣󠁴󠁿","Scotland",1,"anglo"),N("🇦🇹","Austria",1,"nordic"),N("🇭🇺","Hungary",1,"slavic"),
  N("🇨🇭","Switzerland",1,"nordic"),N("🇩🇰","Denmark",1,"nordic"),N("🇩🇪","Germany",1,"nordic"),N("🇳🇱","Netherlands",1,"nordic"),
  N("🇧🇪","Belgium",1,"nordic"),N("🇸🇪","Sweden",1,"nordic"),N("🇫🇷","France",1,"nordic"),N("🇺🇾","Uruguay",1,"latin"),
  N("🇦🇷","Argentina",1,"latin"),N("🇨🇿","Czechia",1,"slavic"),N("🇮🇹","Italy",1,"latin"),
  N("🇧🇷","Brazil",2,"latin"),N("🇪🇸","Spain",2,"latin"),N("🇵🇹","Portugal",2,"latin"),N("NI","N. Ireland",2,"anglo"),
  N("🏴󠁧󠁢󠁷󠁬󠁳󠁿","Wales",2,"anglo"),N("🇮🇪","Ireland",2,"anglo"),N("🇳🇴","Norway",2,"nordic"),N("🇵🇱","Poland",2,"slavic"),
  N("🇷🇴","Romania",2,"slavic"),N("🇷🇸","Serbia",2,"slavic"),N("🇭🇷","Croatia",2,"slavic"),N("🇬🇷","Greece",2,"slavic"),
  N("🇹🇷","Turkey",2,"mena"),N("🇷🇺","Russia",2,"slavic"),N("🇺🇦","Ukraine",2,"slavic"),N("🇧🇬","Bulgaria",2,"slavic"),
  N("🇸🇰","Slovakia",2,"slavic"),N("🇸🇮","Slovenia",2,"slavic"),N("🇫🇮","Finland",2,"nordic"),N("🇨🇱","Chile",2,"latin"),
  N("🇵🇪","Peru",2,"latin"),N("🇲🇽","Mexico",2,"latin"),N("🇨🇴","Colombia",2,"latin"),N("🇵🇾","Paraguay",2,"latin"),
  N("🇪🇨","Ecuador",3,"latin"),N("🇻🇪","Venezuela",3,"latin"),N("🇧🇴","Bolivia",3,"latin"),N("🇺🇸","USA",3,"anglo"),
  N("🇨🇦","Canada",3,"anglo"),N("🇪🇬","Egypt",3,"mena"),N("🇲🇦","Morocco",3,"mena"),N("🇩🇿","Algeria",3,"mena"),
  N("🇹🇳","Tunisia",3,"mena"),N("🇱🇺","Luxembourg",3,"nordic"),N("🇮🇸","Iceland",3,"nordic"),N("🇱🇹","Lithuania",3,"slavic"),
  N("🇱🇻","Latvia",3,"slavic"),N("🇪🇪","Estonia",3,"nordic"),N("🇧🇾","Belarus",3,"slavic"),N("🇲🇩","Moldova",3,"slavic"),
  N("🇦🇱","Albania",3,"slavic"),N("🇲🇰","N. Macedonia",3,"slavic"),N("🇧🇦","Bosnia",3,"slavic"),N("🇲🇪","Montenegro",3,"slavic"),
  N("🇽🇰","Kosovo",3,"slavic"),N("🇨🇾","Cyprus",3,"slavic"),N("🇲🇹","Malta",3,"latin"),N("🇬🇪","Georgia",3,"slavic"),
  N("🇦🇲","Armenia",3,"slavic"),N("🇦🇿","Azerbaijan",3,"mena"),N("🇰🇿","Kazakhstan",3,"slavic"),
  N("🇯🇵","Japan",4,"eastasia"),N("🇰🇷","South Korea",4,"eastasia"),N("🇨🇳","China",4,"eastasia"),N("🇮🇷","Iran",4,"mena"),
  N("🇮🇶","Iraq",4,"mena"),N("🇸🇦","Saudi Arabia",4,"mena"),N("🇶🇦","Qatar",4,"mena"),N("🇦🇪","UAE",4,"mena"),
  N("🇴🇲","Oman",4,"mena"),N("🇾🇪","Yemen",4,"mena"),N("🇯🇴","Jordan",4,"mena"),N("🇱🇧","Lebanon",4,"mena"),
  N("🇸🇾","Syria",4,"mena"),N("🇮🇱","Israel",4,"mena"),N("🇮🇳","India",4,"southasia"),N("🇵🇰","Pakistan",4,"southasia"),
  N("🇧🇩","Bangladesh",4,"southasia"),N("🇱🇰","Sri Lanka",4,"southasia"),N("🇳🇵","Nepal",4,"southasia"),N("🇦🇫","Afghanistan",4,"southasia"),
  N("🇺🇿","Uzbekistan",4,"slavic"),N("🇹🇲","Turkmenistan",4,"mena"),N("🇰🇬","Kyrgyzstan",4,"eastasia"),N("🇹🇯","Tajikistan",4,"mena"),
  N("🇹🇭","Thailand",4,"eastasia"),N("🇻🇳","Vietnam",4,"eastasia"),N("🇲🇾","Malaysia",4,"eastasia"),N("🇮🇩","Indonesia",4,"eastasia"),
  N("🇵🇭","Philippines",4,"eastasia"),N("🇸🇬","Singapore",4,"eastasia"),N("🇲🇲","Myanmar",4,"eastasia"),N("🇰🇭","Cambodia",4,"eastasia"),
  N("🇱🇦","Laos",4,"eastasia"),N("🇲🇳","Mongolia",4,"eastasia"),N("🇰🇵","North Korea",4,"eastasia"),N("🇹🇼","Taiwan",4,"eastasia"),
  N("🇭🇰","Hong Kong",4,"eastasia"),N("🇦🇺","Australia",4,"anglo"),N("🇳🇿","New Zealand",4,"anglo"),N("🇫🇯","Fiji",4,"anglo"),
  N("🇳🇬","Nigeria",4,"africa"),N("🇬🇭","Ghana",4,"africa"),N("🇸🇳","Senegal",4,"africa"),N("🇨🇮","Ivory Coast",4,"africa"),
  N("🇨🇲","Cameroon",4,"africa"),N("🇿🇦","South Africa",4,"africa"),N("🇰🇪","Kenya",4,"africa"),N("🇪🇹","Ethiopia",4,"africa"),
  N("🇸🇩","Sudan",4,"africa"),N("🇱🇾","Libya",4,"mena"),N("🇲🇱","Mali",4,"africa"),N("🇧🇫","Burkina Faso",4,"africa"),
  N("🇬🇳","Guinea",4,"africa"),N("🇸🇱","Sierra Leone",5,"africa"),N("🇱🇷","Liberia",5,"africa"),N("🇹🇬","Togo",5,"africa"),
  N("🇧🇯","Benin",5,"africa"),N("🇳🇪","Niger",5,"africa"),N("🇹🇩","Chad",5,"africa"),N("🇨🇫","C. Africa",5,"africa"),
  N("🇬🇦","Gabon",5,"africa"),N("🇨🇬","Congo",5,"africa"),N("🇨🇩","DR Congo",4,"africa"),N("🇦🇴","Angola",5,"africa"),
  N("🇿🇲","Zambia",5,"africa"),N("🇿🇼","Zimbabwe",5,"africa"),N("🇲🇿","Mozambique",5,"africa"),N("🇲🇼","Malawi",5,"africa"),
  N("🇹🇿","Tanzania",5,"africa"),N("🇺🇬","Uganda",5,"africa"),N("🇷🇼","Rwanda",5,"africa"),N("🇧🇮","Burundi",5,"africa"),
  N("🇸🇴","Somalia",5,"africa"),N("🇩🇯","Djibouti",5,"africa"),N("🇪🇷","Eritrea",5,"africa"),N("🇬🇲","Gambia",5,"africa"),
  N("🇬🇼","Guinea-Bissau",5,"africa"),N("🇨🇻","Cape Verde",5,"africa"),N("🇸🇹","São Tomé",5,"africa"),N("🇬🇶","Eq. Guinea",5,"africa"),
  N("🇲🇷","Mauritania",5,"mena"),N("🇲🇬","Madagascar",5,"africa"),N("🇲🇺","Mauritius",5,"africa"),N("🇰🇲","Comoros",5,"africa"),
  N("🇸🇿","Eswatini",5,"africa"),N("🇱🇸","Lesotho",5,"africa"),N("🇧🇼","Botswana",5,"africa"),N("🇳🇦","Namibia",5,"africa"),
  N("🇨🇷","Costa Rica",4,"latin"),N("🇵🇦","Panama",4,"latin"),N("🇭🇳","Honduras",4,"latin"),N("🇬🇹","Guatemala",4,"latin"),
  N("🇸🇻","El Salvador",4,"latin"),N("🇳🇮","Nicaragua",5,"latin"),N("🇧🇿","Belize",5,"latin"),N("🇯🇲","Jamaica",4,"anglo"),
  N("🇹🇹","Trinidad",4,"anglo"),N("🇭🇹","Haiti",5,"latin"),N("🇩🇴","Dominican Rep.",5,"latin"),N("🇨🇺","Cuba",4,"latin"),
  N("🇬🇾","Guyana",5,"anglo"),N("🇸🇷","Suriname",5,"latin"),N("🇧🇸","Bahamas",5,"anglo"),N("🇧🇧","Barbados",5,"anglo"),
  N("🇦🇩","Andorra",5,"latin"),N("🇸🇲","San Marino",5,"latin"),N("🇱🇮","Liechtenstein",5,"nordic"),N("🇲🇨","Monaco",5,"latin"),
  N("🇫🇴","Faroe Islands",5,"nordic"),N("🇬🇮","Gibraltar",5,"anglo"),N("🇻🇦","Vatican",5,"latin"),N("🇬🇱","Greenland",5,"nordic"),
  N("🇵🇬","Papua N.G.",5,"anglo"),N("🇸🇧","Solomon Is.",5,"anglo"),N("🇻🇺","Vanuatu",5,"anglo"),N("🇼🇸","Samoa",5,"anglo"),
  N("🇹🇴","Tonga",5,"anglo"),N("🇰🇮","Kiribati",5,"anglo"),N("🇲🇻","Maldives",5,"southasia"),N("🇧🇹","Bhutan",5,"southasia"),
  N("🇧🇳","Brunei",5,"eastasia"),N("🇹🇱","Timor-Leste",5,"eastasia"),N("🇧🇭","Bahrain",4,"mena"),N("🇰🇼","Kuwait",4,"mena"),
  N("🇵🇸","Palestine",4,"mena"),N("🇸🇸","S. Sudan",5,"africa"),
];


/* ---------- confederations ---------- */
const CONFED_OF = {};
const CONFEDS = {
  UEFA:{name:"Europe", cup:"European Championship"},
  CONMEBOL:{name:"S. America", cup:"Copa América"},
  CONCACAF:{name:"N. America", cup:"Gold Cup"},
  CAF:{name:"Africa", cup:"Africa Cup"},
  AFC:{name:"Asia", cup:"Asian Cup"},
  OFC:{name:"Oceania", cup:"Oceania Cup"},
};
(function(){
  const E="🏴󠁧󠁢󠁥󠁮󠁧󠁿 🏴󠁧󠁢󠁳󠁣󠁴󠁿 🇦🇹 🇭🇺 🇨🇭 🇩🇰 🇩🇪 🇳🇱 🇧🇪 🇸🇪 🇫🇷 🇨🇿 🇮🇹 🇪🇸 🇵🇹 NI 🏴󠁧󠁢󠁷󠁬󠁳󠁿 🇮🇪 🇳🇴 🇵🇱 🇷🇴 🇷🇸 🇭🇷 🇬🇷 🇹🇷 🇷🇺 🇺🇦 🇧🇬 🇸🇰 🇸🇮 🇫🇮 🇱🇺 🇮🇸 🇱🇹 🇱🇻 🇪🇪 🇧🇾 🇲🇩 🇦🇱 🇲🇰 🇧🇦 🇲🇪 🇽🇰 🇨🇾 🇲🇹 🇬🇪 🇦🇲 🇦🇿 🇰🇿 🇦🇩 🇸🇲 🇱🇮 🇲🇨 🇫🇴 🇬🇮 🇻🇦 🇬🇱".split(" ");
  const S="🇺🇾 🇦🇷 🇧🇷 🇨🇱 🇵🇪 🇨🇴 🇵🇾 🇪🇨 🇻🇪 🇧🇴 🇬🇾 🇸🇷".split(" ");
  const NC="🇲🇽 🇺🇸 🇨🇦 🇨🇷 🇵🇦 🇭🇳 🇬🇹 🇸🇻 🇳🇮 🇧🇿 🇯🇲 🇹🇹 🇭🇹 🇩🇴 🇨🇺 🇧🇸 🇧🇧".split(" ");
  const AF="🇪🇬 🇲🇦 🇩🇿 🇹🇳 🇳🇬 🇬🇭 🇸🇳 🇨🇮 🇨🇲 🇿🇦 🇰🇪 🇪🇹 🇸🇩 🇱🇾 🇲🇱 🇧🇫 🇬🇳 🇸🇱 🇱🇷 🇹🇬 🇧🇯 🇳🇪 🇹🇩 🇨🇫 🇬🇦 🇨🇬 🇨🇩 🇦🇴 🇿🇲 🇿🇼 🇲🇿 🇲🇼 🇹🇿 🇺🇬 🇷🇼 🇧🇮 🇸🇴 🇩🇯 🇪🇷 🇬🇲 🇬🇼 🇨🇻 🇸🇹 🇬🇶 🇲🇷 🇲🇬 🇲🇺 🇰🇲 🇸🇿 🇱🇸 🇧🇼 🇳🇦 🇸🇸".split(" ");
  const AS="🇯🇵 🇰🇷 🇨🇳 🇮🇷 🇮🇶 🇸🇦 🇶🇦 🇦🇪 🇴🇲 🇾🇪 🇯🇴 🇱🇧 🇸🇾 🇮🇱 🇮🇳 🇵🇰 🇧🇩 🇱🇰 🇳🇵 🇦🇫 🇺🇿 🇹🇲 🇰🇬 🇹🇯 🇹🇭 🇻🇳 🇲🇾 🇮🇩 🇵🇭 🇸🇬 🇲🇲 🇰🇭 🇱🇦 🇲🇳 🇰🇵 🇹🇼 🇭🇰 🇲🇻 🇧🇹 🇧🇳 🇹🇱 🇧🇭 🇰🇼 🇵🇸".split(" ");
  const OC="🇦🇺 🇳🇿 🇫🇯 🇵🇬 🇸🇧 🇻🇺 🇼🇸 🇹🇴 🇰🇮".split(" ");
  E.forEach(f=>CONFED_OF[f]="UEFA"); S.forEach(f=>CONFED_OF[f]="CONMEBOL"); NC.forEach(f=>CONFED_OF[f]="CONCACAF");
  AF.forEach(f=>CONFED_OF[f]="CAF"); AS.forEach(f=>CONFED_OF[f]="AFC"); OC.forEach(f=>CONFED_OF[f]="OFC");
})();

const TIER_BASE = {1:1560, 2:1450, 3:1370, 4:1300, 5:1220};

/* ---------- rng ---------- */
function seededRandom(seed){
  let s = seed % 2147483647; if (s<=0) s += 2147483646;
  const next = function(){ s = (s*16807)%2147483647; return (s-1)/2147483646; };
  next.state = () => s; // seededRandom(next.state()) carries on exactly where this stream stopped
  return next;
}
function hashStr(str){ let h=0; for(const c of str) h=(h*31+c.charCodeAt(0))%1000000007; return h; }

/* ---------- players ---------- */
const POSITIONS = ["GK","DF","DF","DF","DF","MF","MF","MF","MF","FW","FW",
                   "GK","DF","DF","MF","MF","FW","FW"]; // 18-man squad shape

function makePlayer(world, nation, rng, year, opts={}){
  const pool = POOLS[nation.region] || POOLS.anglo;
  const fi = Math.floor(rng()*pool.first.length);
  const li = Math.floor(rng()*pool.last.length);
  const pos = opts.pos || POSITIONS[Math.floor(rng()*POSITIONS.length)];
  const age = opts.age != null ? opts.age : 17 + Math.floor(rng()*3); // regens come in young
  // Talent centered on nation quality; hidden gems break the ceiling
  const base = (nation.rating - 1150) / 6; // ~12-75 scale contribution
  let talent = Math.max(40, Math.min(96, base + (rng()*18-9)));
  let gem = false;
  if (rng() < (nation.tier >= 4 ? 0.018 : 0.008)) { // small nations breed legends slightly MORE often
    talent = Math.min(99, talent + 18 + rng()*10);
    gem = true;
  }
  return {
    id: world.nextPlayerId++,
    name: pool.first[fi] + " " + pool.last[li],
    flag: nation.flag, pos, age,
    talent: Math.round(talent),      // peak potential
    current: 0,                       // computed each season from age curve
    gem,
    caps: 0, goals: 0, titles: 0, seasons: 0, poty:0, totx:0, contTitles:0, injured:null,
    debut: year, retired: null,
  };
}

function ageCurve(age){
  // 0..1 multiplier peaking ~27
  if (age <= 20) return 0.72 + (age-17)*0.05;
  if (age <= 27) return 0.87 + (age-20)*0.02;
  if (age <= 30) return 1.0 - (age-27)*0.02;
  return Math.max(0.55, 0.94 - (age-30)*0.06);
}
function playerCurrent(p){ return Math.round(p.talent * ageCurve(p.age)); }
function legacyScore(p){
  return Math.round((p.goals||0)*3 + (p.titles||0)*30 + (p.poty||0)*20 + (p.totx||0)*6 + (p.contTitles||0)*8 + (p.caps||0)*0.15);
}

function bestXI(squad){
  // 1 GK, 4 DF, 4 MF, 2 FW by current rating
  const line = {GK:[], DF:[], MF:[], FW:[]};
  for (const p of squad) if (!p.injured) line[p.pos].push(p);
  const top = (pos, k) => line[pos].sort((a,b)=>b.current-a.current).slice(0,k);
  const xi = [...top("GK",1), ...top("DF",4), ...top("MF",4), ...top("FW",2)];
  return xi.length >= 8 ? xi : squad.slice(0,11); // safety
}
function squadStrength(squad){
  const xi = bestXI(squad);
  const avg = xi.reduce((a,p)=>a+p.current,0)/xi.length;
  return 1150 + avg*6; // map back to rating scale
}

/* ---------- world ---------- */
function makeManager(nation, rng, year){
  const pool = POOLS[nation.region] || POOLS.anglo;
  return { name: pool.first[Math.floor(rng()*pool.first.length)]+" "+pool.last[Math.floor(rng()*pool.last.length)],
           since: year, titles: 0, contTitles: 0, noQF: 0 };
}

function randomWorldSeed(){ return (Date.now() ^ Math.floor(Math.random()*1e9)) % 2147483647; }

/* Same seed, same universe: pass one to replay a history. */
function createWorld(worldSeed = randomWorldSeed()){
  const nations = {};
  const ids = { nextPlayerId: 1 };
  const rng = seededRandom(worldSeed);
  const salt = Math.floor(rng()*100000);
  SEED.forEach(sn => {
    const h = hashStr(sn.name) + salt;
    const base = TIER_BASE[sn.tier] + ((h%41)-20);
    const nation = {
      flag:sn.flag, name:sn.name, tier:sn.tier, region:sn.region,
      rating:base, baseAnchor:base, momentum:0,
      genOffset:h%60, genPeriod:24+(h%18), devSeed:h,
      titles:0, finals:0, podiums:0, lastTitle:null,
      contTitles:0, fatigue:0, suspendedIds:[], finalLossStreak:0, koStreak:0, lastGoldenGen:0, yearsAtNo1:0,
      bigWin:null, badLoss:null,
      manager:null,
      squad: [], history: [],
    };
    // initial squad with spread of ages
    for (let i=0;i<18;i++){
      nation.squad.push(makePlayer(ids, nation, rng, START_YEAR, {age: 17+Math.floor(rng()*14), pos: POSITIONS[i]}));
    }
    nation.squad.forEach(p=>p.current=playerCurrent(p));
    nation.manager = makeManager(nation, rng, START_YEAR);
    nations[sn.flag]=nation;
  });
  return { nations, worldSeed, nextPlayerId:ids.nextPlayerId, year:START_YEAR-1, results:[], lastTournament:null,
           goldenBoots:[], legends:[], chronicle:[], finalsHistory:[], archive:[], pending:null, potyHistory:[],
           continental:{}, h2h:{}, hof:[], managerLegends:[], hostHistory:[], greatFinals:[],
           curses:{}, storyNotes:[], genReviews:[], rankHistory:[], officialRank:[], gloveHistory:[], bypHistory:[], frontPages:[],
           records:{biggestUpset:null, highestScoring:null, biggestFinalMargin:null, bootRecord:null, longestDroughtEnded:null},
           rngSeed: worldSeed ^ 1337 };
}

/* ---------- match with scorers ---------- */
function poisson(lambda, rng){
  const L = Math.exp(-lambda); let k=0,p=1;
  do{k++; p*=rng();}while(p>L);
  return k-1;
}
function pickScorer(xi, rng){
  // FW heavily weighted, MF medium, DF rare
  const w = xi.map(p => p.pos==="FW" ? p.current*3.2 : p.pos==="MF" ? p.current*1.4 : p.pos==="DF" ? p.current*0.35 : 0.05);
  const tot = w.reduce((a,b)=>a+b,0);
  let r = rng()*tot;
  for(let i=0;i<xi.length;i++){ r -= w[i]; if(r<=0) return xi[i]; }
  return xi[xi.length-1];
}
function effStrength(n, year, rng){
  const wave = Math.sin((year+n.genOffset)/n.genPeriod*Math.PI*2)*60;
  const squadR = squadStrength(n.squad);
  const blended = n.rating*0.70 + squadR*0.30;
  return blended + n.momentum*50 + wave + (rng()-0.5)*90;
}
function playMatch(A, B, year, rng, knockout, ctx){
  ctx = ctx || {};
  let ea = effStrength(A,year,rng), eb = effStrength(B,year,rng);
  if (ctx.host === A.flag) ea += 30;
  if (ctx.host === B.flag) eb += 30;
  ea -= (A.fatigue||0); eb -= (B.fatigue||0);
  const diff = ea-eb;
  let xgA = 1.35*Math.pow(10,diff/600), xgB = 1.35*Math.pow(10,-diff/600);
  if(ctx.override && ctx.override.tactic && ctx.override.tactic!=="balanced"){
    const atk = ctx.override.tactic==="attack";
    const mineA = ctx.override.flag===A.flag;
    if(mineA){ xgA*= atk?1.14:0.85; xgB*= atk?1.10:0.80; }
    else if(ctx.override.flag===B.flag){ xgB*= atk?1.14:0.85; xgA*= atk?1.10:0.80; }
  }
  let ga = poisson(Math.min(xgA,5.5),rng), gb = poisson(Math.min(xgB,5.5),rng);
  let pens = null, pensDetail = null;
  if (knockout && ga===gb){
    if (rng()<0.30){ if (rng()<0.5+diff/1200) ga++; else gb++; }
    else {
      // real shootout: 5 takers each (best FW/MF), then sudden death
      const takersOf = xi => [...xi].sort((p,q)=>{
        const w = p2 => (p2.pos==="FW"?2:p2.pos==="MF"?1.2:0.8)*p2.current;
        return w(q)-w(p);
      });
      const tA = takersOf(bestXI(A.squad)), tB = takersOf(bestXI(B.squad));
      let sA=0,sB=0; const kicks=[]; let i=0;
      const conv = p => rng() < Math.min(0.93, 0.70 + (p.current-55)*0.004);
      while(true){
        const round = Math.floor(i/2);
        const isA = i%2===0;
        const taker = (isA?tA:tB)[round % (isA?tA.length:tB.length)];
        const scored = conv(taker);
        if(scored){ if(isA)sA++; else sB++; taker.penScores=(taker.penScores||0)+1; kicks.push({name:taker.name,id:taker.id,side:isA?"A":"B",miss:false,round:round+1}); }
        else { taker.penMisses=(taker.penMisses||0)+1; kicks.push({name:taker.name,id:taker.id,side:isA?"A":"B",miss:true,round:round+1}); }
        i++;
        const kicksTakenA=Math.ceil(i/2), kicksTakenB=Math.floor(i/2);
        if(round<5){
          const remA=5-kicksTakenA, remB=5-kicksTakenB;
          if(sA>sB+remB){pens="A";break;}
          if(sB>sA+remA){pens="B";break;}
          if(kicksTakenA===5&&kicksTakenB===5&&sA!==sB){pens=sA>sB?"A":"B";break;}
        } else if(i%2===0 && sA!==sB){ pens=sA>sB?"A":"B"; break; }
        if(i>30){ pens = sA>=sB?"A":"B"; break; }
      }
      const loserSide = pens==="A"?"B":"A";
      const loserMisses = kicks.filter(k=>k.side===loserSide&&k.miss);
      const decisive = loserMisses.length ? loserMisses[loserMisses.length-1] : null;
      pensDetail = {sA,sB,kicks,decisive: decisive?{name:decisive.name, id:decisive.id, flag:(loserSide==="A"?A:B).flag}:null};
    }
  }
  // scorers
  const suspA = new Set(A.suspendedIds||[]); const suspB = new Set(B.suspendedIds||[]);
  const useOverride = (n, susp) => {
    if(ctx.override && ctx.override.flag===n.flag && Array.isArray(ctx.override.xiIds)){
      const chosen = n.squad.filter(p=>ctx.override.xiIds.includes(p.id) && !susp.has(p.id) && !p.injured);
      if(chosen.length>=8) return chosen.slice(0,11);
    }
    return null;
  };
  const xiA = useOverride(A,suspA) || bestXI(A.squad.filter(p=>!suspA.has(p.id)));
  const xiB = useOverride(B,suspB) || bestXI(B.squad.filter(p=>!suspB.has(p.id)));
  A.suspendedIds = []; B.suspendedIds = [];
  if(ctx.override && ctx.override.tactic){
    const t = ctx.override.tactic;
    const mult = t==="attack" ? [1.12,1.10] : t==="defend" ? [0.86,0.82] : [1,1];
    if(ctx.override.flag===A.flag){ /* applied below via xg scale */ }
  }
  const scorersA = [], scorersB = [];
  for(let i=0;i<ga;i++){
    if(rng()<0.035 && xiB.length){ const og=xiB.filter(p=>p.pos==="DF")[0]||xiB[0]; scorersA.push({name:og.name+" (og)", id:og.id, min:1+Math.floor(rng()*90), og:true}); }
    else { const p=pickScorer(xiA,rng); p.goals++; scorersA.push({name:p.name, id:p.id, min: 1+Math.floor(rng()*90)}); }
  }
  for(let i=0;i<gb;i++){
    if(rng()<0.035 && xiA.length){ const og=xiA.filter(p=>p.pos==="DF")[0]||xiA[0]; scorersB.push({name:og.name+" (og)", id:og.id, min:1+Math.floor(rng()*90), og:true}); }
    else { const p=pickScorer(xiB,rng); p.goals++; scorersB.push({name:p.name, id:p.id, min: 1+Math.floor(rng()*90)}); }
  }
  scorersA.sort((a,b)=>a.min-b.min); scorersB.sort((a,b)=>a.min-b.min);
  xiA.forEach(p=>p.caps++); xiB.forEach(p=>p.caps++);
  // match stats
  const possA = Math.max(28, Math.min(72, Math.round(50 + diff/9 + (rng()-0.5)*10)));
  const shA = Math.max(ga, Math.round(xgA*3.2 + rng()*4));
  const shB = Math.max(gb, Math.round(xgB*3.2 + rng()*4));
  const stats = {
    possA, possB: 100-possA,
    shA, shB,
    sotA: Math.max(ga, Math.round(shA*(0.35+rng()*0.2))),
    sotB: Math.max(gb, Math.round(shB*(0.35+rng()*0.2))),
    corA: Math.round(shA*0.55 + rng()*3), corB: Math.round(shB*0.55 + rng()*3),
    foulA: 8+Math.floor(rng()*10), foulB: 8+Math.floor(rng()*10),
    ycA: Math.floor(rng()*4), ycB: Math.floor(rng()*4),
    rcA: rng()<0.045?1:0, rcB: rng()<0.045?1:0,
  };
  let redA=null, redB=null;
  if(stats.rcA && xiA.length){ const p=xiA[Math.floor(rng()*xiA.length)]; A.suspendedIds.push(p.id); redA={name:p.name, min:20+Math.floor(rng()*70)}; }
  if(stats.rcB && xiB.length){ const p=xiB[Math.floor(rng()*xiB.length)]; B.suspendedIds.push(p.id); redB={name:p.name, min:20+Math.floor(rng()*70)}; }
  /* full head-to-head ledger */
  if(ctx.world){
    const W=ctx.world; const key = A.flag < B.flag ? A.flag+"|"+B.flag : B.flag+"|"+A.flag;
    const flip = !(A.flag < B.flag);
    if(!W.h2h[key]) W.h2h[key]={w1:0,w2:0,d:0,g1:0,g2:0,m:0,ko:0};
    const H=W.h2h[key]; H.m++;
    const gFirst = flip?gb:ga, gSecond = flip?ga:gb;
    H.g1+=gFirst; H.g2+=gSecond;
    const winA = ga>gb || (pens==="A");
    const winB = gb>ga || (pens==="B");
    if(pens===null && ga===gb) H.d++;
    else if((winA&&!flip)||(winB&&flip)) H.w1++;
    else H.w2++;
    if(knockout) H.ko++;
  }
  /* per-nation biggest win / worst loss */
  const margin = ga-gb;
  const rec = (n, forG, agG, opp) => {
    const mg = forG-agG;
    if(mg>0 && (!n.bigWin || mg>n.bigWin.mg)) n.bigWin={mg,forG,agG,opp,year};
    if(mg<0 && (!n.badLoss || mg<n.badLoss.mg)) n.badLoss={mg,forG,agG,opp,year};
  };
  rec(A,ga,gb,B.flag); rec(B,gb,ga,A.flag);
  if(ctx.world){
    const W=ctx.world;
    const bump = (n,lost)=>{
      if(lost){ n.unbeatenRun=0; }
      else { n.unbeatenRun=(n.unbeatenRun||0)+1;
        if(!W.records.longestUnbeaten || n.unbeatenRun>W.records.longestUnbeaten.len)
          W.records.longestUnbeaten={flag:n.flag,len:n.unbeatenRun,year};
      }
    };
    const aLost = gb>ga || pens==="B"; const bLost = ga>gb || pens==="A";
    bump(A,aLost); bump(B,bLost);
  }
  const hatA = scorersA.filter(s=>!s.og).reduce((acc,s)=>{acc[s.id]=(acc[s.id]||0)+1;return acc;},{});
  const hatB = scorersB.filter(s=>!s.og).reduce((acc,s)=>{acc[s.id]=(acc[s.id]||0)+1;return acc;},{});
  const hattrick = Object.entries(hatA).find(([id,c])=>c>=3) ? scorersA.find(s=>hatA[s.id]>=3).name :
                   Object.entries(hatB).find(([id,c])=>c>=3) ? scorersB.find(s=>hatB[s.id]>=3).name : null;
  if(ctx.world){
    const W=ctx.world;
    const consider = (counts, scorers, xi, flag) => Object.entries(counts).forEach(([id,c])=>{
      if(c>=2){
        const s = scorers.find(x=>String(x.id)===String(id));
        if(!W.records.mostGoalsOneMatch || c>W.records.mostGoalsOneMatch.n)
          W.records.mostGoalsOneMatch = {name:s.name, flag, n:c, year, vs: flag===A.flag?B.flag:A.flag};
        if(c>=3){
          const mins = scorers.filter(x=>String(x.id)===String(id)).map(x=>x.min).sort((a,b)=>a-b);
          if(!W.records.fastestHat || mins[2]<W.records.fastestHat.min)
            W.records.fastestHat = {name:s.name, flag, min:mins[2], year};
        }
      }
    });
    consider(hatA, scorersA, xiA, A.flag); consider(hatB, scorersB, xiB, B.flag);
    const yng = (scorers, xi, flag) => scorers.filter(s=>!s.og).forEach(s=>{
      const p = xi.find(x=>x.id===s.id);
      if(p && (!W.records.youngestScorer || p.age<W.records.youngestScorer.age))
        W.records.youngestScorer = {name:p.name, flag, age:p.age, year};
    });
    yng(scorersA,xiA,A.flag); yng(scorersB,xiB,B.flag);
  }
  return { ga, gb, pens, pensDetail, scorersA, scorersB, stats, redA, redB, hattrick };
}

/* ---------- tournament: phase-based ---------- */
const KO_PHASES = ["R32","R16","QF","SF","3rd Place","Final"];
const QUAL_SLOTS = { UEFA:21, CAF:13, AFC:12, CONCACAF:8, CONMEBOL:7, OFC:2 }; // 63 + host = 64

function roundRobinFixtures(flags){
  // circle method, any even team count; returns [round][matchIdx] = [a,b]
  const t=[...flags]; const G=t.length; const rounds=[];
  for(let r=0;r<G-1;r++){
    const rest=t.slice(1);
    const rot=rest.slice(rest.length-(r%rest.length)).concat(rest.slice(0,rest.length-(r%rest.length)));
    const arr=[t[0],...rot];
    const ms=[];
    for(let i=0;i<G/2;i++) ms.push([arr[i],arr[G-1-i]]);
    rounds.push(ms);
  }
  return rounds;
}

/* light qualifier match: real engine strengths, no player stats, feeds full H2H */
function playQualMatch(world, A, B, year, rng){
  let ea = effStrength(A,year,rng), eb = effStrength(B,year,rng);
  const diff = ea-eb;
  const xa=1.35*Math.pow(10,diff/600), xb=1.35*Math.pow(10,-diff/600);
  const ga=poisson(Math.min(xa,5.5),rng), gb=poisson(Math.min(xb,5.5),rng);
  const key = A.flag < B.flag ? A.flag+"|"+B.flag : B.flag+"|"+A.flag;
  const flip = !(A.flag < B.flag);
  if(!world.h2h[key]) world.h2h[key]={w1:0,w2:0,d:0,g1:0,g2:0,m:0,ko:0};
  const H=world.h2h[key]; H.m++;
  H.g1+=flip?gb:ga; H.g2+=flip?ga:gb;
  if(ga===gb) H.d++;
  else if((ga>gb&&!flip)||(gb>ga&&flip)) H.w1++;
  else H.w2++;
  return {ga,gb};
}

function runQualification(world, year, rng, host){
  const qualified=[host];
  const notes=[];
  const tables={};
  Object.keys(QUAL_SLOTS).forEach(cf=>{
    const members = Object.values(world.nations).filter(n=>CONFED_OF[n.flag]===cf && n.flag!==host);
    const slots = QUAL_SLOTS[cf];
    const pts={}; const gd={};
    members.forEach(m=>{pts[m.flag]=0; gd[m.flag]=0;});
    // 6 qualifier matches each vs random confed opponents
    members.forEach(m=>{
      for(let k=0;k<5;k++){ // each nation initiates 5 → ~10 involvements avg
        const opp = members[Math.floor(rng()*members.length)];
        if(opp.flag===m.flag) continue;
        const r = playQualMatch(world, m, opp, year, rng);
        gd[m.flag]+=r.ga-r.gb; gd[opp.flag]+=r.gb-r.ga;
        if(r.ga>r.gb) pts[m.flag]+=3;
        else if(r.gb>r.ga) pts[opp.flag]+=3;
        else { pts[m.flag]++; pts[opp.flag]++; }
      }
    });
    const table = members.map(m=>({flag:m.flag, mp:pts[m.flag], p:pts[m.flag]+ (world.nations[m.flag].rating-1300)/28, gd:gd[m.flag]}))
      .sort((a,b)=>b.p-a.p || b.gd-a.gd);
    const through = table.slice(0,slots).map(x=>x.flag);
    qualified.push(...through);
    tables[cf] = table.map((x,i)=>({flag:x.flag, mp:x.mp, gd:x.gd, through:i<slots}));
    // notable misses: official top-20 nations that failed
    const rankPos={}; world.officialRank.forEach(r=>rankPos[r.flag]=r.pos);
    table.slice(slots).forEach(x=>{
      const rp=rankPos[x.flag];
      if(rp && rp<=20){
        notes.push({flag:x.flag, rank:rp});
        if(rp<=10) world.chronicle.push({year, icon:"🚫", text:"DISASTER — "+world.nations[x.flag].name+" (ranked #"+rp+") FAIL TO QUALIFY", weight:3});
        else world.chronicle.push({year, icon:"🚫", text:world.nations[x.flag].name+" (ranked #"+rp+") miss the finals", weight:1});
        const n=world.nations[x.flag]; n.momentum=Math.max(-1,n.momentum-0.08);
      }
    });
  });
  return {qualified, notes, tables};
}

function playKnockout(world, flags, year, rng, tagEvents){
  // pad with byes to power of 2, seed by rating
  const sorted = flags.map(f=>world.nations[f]).sort((a,b)=>b.rating-a.rating).map(n=>n.flag);
  let size=2; while(size<sorted.length) size*=2;
  const seeds=[...sorted]; while(seeds.length<size) seeds.push(null);
  // standard bracket pairing 1vN, 2vN-1...
  let pairs=[]; for(let i=0;i<size/2;i++) pairs.push([seeds[i], seeds[size-1-i]]);
  const rounds=[];
  while(pairs.length>=1){
    const played=pairs.map(([fa,fb])=>{
      if(!fb) return {a:fa,b:null,ga:0,gb:0,winner:fa,bye:true};
      if(!fa) return {a:fb,b:null,ga:0,gb:0,winner:fb,bye:true};
      const m=playMatch(world.nations[fa],world.nations[fb],year,rng,true,{world});
      let winner = m.ga>m.gb?fa:m.gb>m.ga?fb:(m.pens==="A"?fa:fb);
      const rec = {a:fa,b:fb,ga:m.ga,gb:m.gb,pens:m.pens,winner,scorersA:m.scorersA,scorersB:m.scorersB,stats:m.stats};
      if(tagEvents) tagEvents(rec);
      return rec;
    });
    rounds.push(played);
    if(played.length===1) break;
    const next=[];
    for(let i=0;i<played.length;i+=2) next.push([played[i].winner, played[i+1]?played[i+1].winner:null]);
    pairs=next;
  }
  const finalM = rounds[rounds.length-1][0];
  const winner = finalM.winner;
  const runnerUp = finalM.a===winner?finalM.b:finalM.a;
  return {winner, runnerUp, rounds};
}

function runContinentalCups(world, year, rng){
  const events=[];
  Object.keys(CONFEDS).forEach(cf=>{
    const members = Object.values(world.nations).filter(n=>CONFED_OF[n.flag]===cf).map(n=>n.flag);
    if(members.length<4) return;
    const res = playKnockout(world, members, year, rng, null);
    if(!world.continental[cf]) world.continental[cf]=[];
    world.continental[cf].push({year, winner:res.winner, runnerUp:res.runnerUp});
    const N=world.nations[res.winner];
    N.contTitles++; N.momentum=Math.min(1,N.momentum+0.12); N.rating+=5;
    if(N.manager) N.manager.contTitles++;
    bestXI(N.squad).forEach(p=>p.contTitles++);
    world.chronicle.push({year, icon:"🌍", text:N.name+" crowned champions of "+CONFEDS[cf].name+" ("+CONFEDS[cf].cup+")", weight:1});
    events.push({type:"continental", confed:cf, cup:CONFEDS[cf].cup, winner:res.winner, runnerUp:res.runnerUp});
  });
  return events;
}

function trackGoals(tGoals, scorers, flag){
  scorers.forEach(s=>{
    if(!tGoals[s.id]) tGoals[s.id]={name:s.name, flag, goals:0};
    tGoals[s.id].goals++;
  });
}

function beginTournament(world){
  if (world.pending) return null;
  const year = world.year + 1;
  const rng = seededRandom(world.rngSeed + year*7919);
  world.rngSeed = Math.floor(rng()*2147483647);
  const all = Object.values(world.nations);
  all.forEach(n=>{ n.suspendedIds=[]; n.squad.forEach(p=>{p.current=playerCurrent(p); p.injured=null;}); });

  /* host first (auto-qualifies), then continental cups, then qualification */
  const hostPool = all.filter(n=>n.rating>1370).sort((a,b)=>b.rating-a.rating).slice(0,60);
  const host = hostPool[Math.floor(rng()*hostPool.length)].flag;
  world.hostHistory.push({year, host});

  let preEvents = [];
  if (year % 4 === 0) preEvents = runContinentalCups(world, year, rng);
  preEvents.push({type:"host", flag:host});

  const Q = runQualification(world, year, rng, host);
  preEvents.push({type:"qualDone", count:Q.qualified.length, misses:Q.notes});

  /* pre-tournament injuries: stars can be ruled out */
  all.forEach(n=>{
    const xi = bestXI(n.squad);
    if(xi.length && rng()<0.03){
      const star = xi.sort((a,b)=>b.current-a.current)[0];
      star.injured = year;
      if(n.rating>1450 || star.gem) preEvents.push({type:"injury", flag:n.flag, name:star.name});
    }
  });

  const tGoals = {};

  const ranked = Q.qualified.map(f=>world.nations[f]).sort((a,b)=>b.rating-a.rating);
  const groups = Array.from({length:16},()=>[]);
  ranked.forEach((n,i)=>{
    const row=Math.floor(i/16);
    const idx=row%2===0 ? i%16 : 15-(i%16);
    groups[idx].push(n.flag);
  });

  const events = [...preEvents];
  const groupTables = groups.map((g,gi)=>{
    const table={};
    g.forEach(f=>{table[f]={flag:f,P:0,W:0,D:0,L:0,GF:0,GA:0,Pts:0};});
    return {group:String.fromCharCode(65+gi), flags:g, table, matches:[]};
  });

  const perGroupFixtures = groupTables.map(gt=>roundRobinFixtures(gt.flags));
  const nRounds = perGroupFixtures[0].length;
  for(let r=0;r<nRounds;r++){
    events.push({type:"matchday", n:r+1});
    perGroupFixtures.map(f=>f[r]).forEach((ms,gi)=>{
      const gt=groupTables[gi];
      ms.forEach(([fa,fb])=>{
        const A=world.nations[fa],B=world.nations[fb];
        const m=playMatch(A,B,year,rng,false,{world,host});
        trackGoals(tGoals,m.scorersA,fa); trackGoals(tGoals,m.scorersB,fb);
        gt.matches.push({a:fa,b:fb,...m});
        const ta=gt.table[fa],tb=gt.table[fb];
        ta.P++;tb.P++;ta.GF+=m.ga;ta.GA+=m.gb;tb.GF+=m.gb;tb.GA+=m.ga;
        if(m.ga>m.gb){ta.W++;tb.L++;ta.Pts+=3;}
        else if(m.gb>m.ga){tb.W++;ta.L++;tb.Pts+=3;}
        else{ta.D++;tb.D++;ta.Pts++;tb.Pts++;}
        events.push({type:"group", group:gt.group, a:fa,b:fb,ga:m.ga,gb:m.gb,
                     upset: (world.nations[fb].rating-world.nations[fa].rating>120&&m.ga>m.gb)||(world.nations[fa].rating-world.nations[fb].rating>120&&m.gb>m.ga)});
      });
    });
  }
  events.push({type:"groupsDone"});

  const finishedGroups = groupTables.map(gt=>({
    group:gt.group,
    standings:Object.values(gt.table).sort((a,b)=>b.Pts-a.Pts||(b.GF-b.GA)-(a.GF-a.GA)||b.GF-a.GF),
    matches:gt.matches,
  }));

  const qualifiers = finishedGroups.map(gt=>gt.standings.slice(0,2).map(s=>s.flag));
  let r32=[];
  for(let g=0;g<16;g+=2){
    const A=qualifiers[g],B=qualifiers[g+1];
    r32.push([A[0],B[1]],[B[0],A[1]]);
  }

  world.pending = { year, rng, tGoals, groupTables:finishedGroups, host, qualified:Q.qualified, qualMisses:Q.notes, qualTables:Q.tables,
                    rounds:[], phase:0, pairs:r32, semiLosers:null, finalPair:null };
  return { year, events };
}

function playNextRound(world, userChoices){
  const P = world.pending;
  if (!P) return null;
  const year = P.year, rng = P.rng;
  const roundName = KO_PHASES[P.phase];
  const events = [{type:"roundStart", name:roundName==="Final"?"FINAL":roundName}];
  let pairs;
  if (roundName==="3rd Place") pairs = [P.semiLosers];
  else if (roundName==="Final") pairs = [P.finalPair];
  else pairs = P.pairs;

  const played = pairs.map(([fa,fb])=>{
    const A=world.nations[fa],B=world.nations[fb];
    const ov = (userChoices && (userChoices.flag===fa || userChoices.flag===fb)) ? userChoices : null;
    const m=playMatch(A,B,year,rng,true,{world,host:P.host,override:ov});
    trackGoals(P.tGoals,m.scorersA,fa); trackGoals(P.tGoals,m.scorersB,fb);
    let winner,loser;
    if(m.ga>m.gb){winner=fa;loser=fb;}
    else if(m.gb>m.ga){winner=fb;loser=fa;}
    else{winner=m.pens==="A"?fa:fb; loser=winner===fa?fb:fa;}
    const rec={a:fa,b:fb,ga:m.ga,gb:m.gb,pens:m.pens,pensDetail:m.pensDetail,winner,loser,scorersA:m.scorersA,scorersB:m.scorersB,stats:m.stats,redA:m.redA,redB:m.redB};
    events.push({type:"ko", round:roundName==="Final"?"FINAL":roundName, ...rec,
                 upset: world.nations[loser].rating - world.nations[winner].rating > 100});
    if(m.pensDetail) events.push({type:"note", text:"🥅 Shootout "+m.pensDetail.sA+"–"+m.pensDetail.sB+(m.pensDetail.decisive?" — 💔 "+m.pensDetail.decisive.name+" misses the decisive kick":"")});
    if(m.pensDetail && m.pensDetail.decisive && ["SF","3rd Place","Final"].includes(roundName)){
      const ln = world.nations[m.pensDetail.decisive.flag];
      const dp = ln.squad.find(p=>p.id===m.pensDetail.decisive.id);
      if(dp) dp.lastDecisiveMiss = year;
      if(roundName==="Final") world.chronicle.push({year, icon:"💔", text:m.pensDetail.decisive.name+"'s decisive miss costs "+ln.name+" the title", weight:3});
    }
    if(m.hattrick) events.push({type:"note", text:"⚽⚽⚽ Hat-trick: "+m.hattrick});
    if(m.redA) events.push({type:"note", text:"🟥 "+m.redA.name+" sent off — suspended for the next match"});
    if(m.redB) events.push({type:"note", text:"🟥 "+m.redB.name+" sent off — suspended for the next match"});
    return rec;
  });
  P.rounds.push({name:roundName, matches:played});

  if (roundName==="SF"){
    P.semiLosers = played.map(p=>p.loser);
    P.finalPair = [played[0].winner, played[1].winner];
  } else if (!["3rd Place","Final"].includes(roundName)){
    const next=[];
    for(let i=0;i<played.length;i+=2){
      if(played[i+1]) next.push([played[i].winner, played[i+1].winner]);
    }
    P.pairs = next;
  }

  P.phase++;
  let done = false;
  if (roundName==="Final"){
    finalizeTournament(world, played[0]);
    events.push({type:"champion", flag:played[0].winner});
    done = true;
  }
  return { roundName, events, done, nextRound: done?null:KO_PHASES[world.pending?world.pending.phase:0] };
}

function finalizeTournament(world, finalMatch){
  const P = world.pending;
  const year = P.year;
  const all = Object.values(world.nations);
  const rounds = P.rounds;
  const finishedGroups = P.groupTables;
  const champion = finalMatch.winner;
  const runnerUp = finalMatch.loser;
  const thirdMatch = rounds.find(r=>r.name==="3rd Place").matches[0];
  const third = thirdMatch.winner;
  const boot = Object.values(P.tGoals).sort((a,b)=>b.goals-a.goals)[0] || null;

  const fieldAvg=all.reduce((a,n)=>a+n.rating,0)/all.length;
  const fieldMax=Math.max(...all.map(n=>n.rating));
  [[champion,1.0,3],[runnerUp,0.5,1.5],[third,0.25,0.6]].forEach(([flag,rw,mg])=>{
    const n=world.nations[flag];
    const expected=1/(1+Math.pow(10,(fieldAvg-n.rating)/400));
    let delta=14*(rw-expected);
    const excess=Math.max(0,n.rating-fieldAvg);
    delta*=Math.max(0.08,1-excess/180);
    n.rating+=delta;
    n.momentum=Math.max(-1,Math.min(1,n.momentum+mg*0.06));
  });
  all.forEach(n=>{
    if(n.flag!==champion&&n.flag!==runnerUp&&n.flag!==third) n.momentum*=0.90;
    else n.momentum*=0.93;
    n.rating+=(n.baseAnchor-n.rating)*0.007;
    n.baseAnchor+=(n.rating-n.baseAnchor)*0.012;
    const gap=fieldMax-n.baseAnchor;
    n.baseAnchor+=gap*(0.006+(n.devSeed%10)*0.0012);
    const ex=n.baseAnchor-(fieldAvg+60);
    if(ex>0) n.baseAnchor-=ex*0.010;
  });

  /* ---- chronicle + records (reads pre-increment state) ---- */
  const C = (icon, text, weight) => world.chronicle.push({year, icon, text, weight: weight||1});
  const champN = world.nations[champion], ruN = world.nations[runnerUp];
  const prevTitleYear = champN.lastTitle;
  if (champN.titles === 0) C("🏆", champN.name+" win their FIRST EVER title", 3);
  else if (prevTitleYear && year - prevTitleYear >= 20) {
    C("⏳", champN.name+" end a "+(year-prevTitleYear)+"-year title drought", 3);
    const rec = world.records.longestDroughtEnded;
    if(!rec || year-prevTitleYear > rec.gap) world.records.longestDroughtEnded = {gap: year-prevTitleYear, flag: champion, year};
  }
  const prevChamp = world.results.length ? world.results[world.results.length-1].first : null;
  if (prevChamp === champion) C("👑", champN.name+" go BACK-TO-BACK", 2);
  const last5 = world.results.slice(-4).filter(r=>r.first===champion).length;
  if (last5 >= 2 && prevChamp !== champion) C("⚡", champN.name+" claim another title — a dynasty forms", 2);
  if (ruN.finals === 0) C("🌟", ruN.name+" reach their first ever final", 2);

  let shock = null;
  P.rounds.forEach(rd=>rd.matches.forEach(m=>{
    const gap = world.nations[m.loser].rating - world.nations[m.winner].rating;
    if(gap > 100 && (!shock || gap > shock.gap)) shock = {gap: Math.round(gap), winner:m.winner, loser:m.loser, round:rd.name, ga:m.ga, gb:m.gb};
  }));
  if (shock && (shock.gap > 300 || (shock.gap > 180 && shock.round!=="R64" && shock.round!=="R32"))) {
    C("🚨", world.nations[shock.winner].name+" stun "+world.nations[shock.loser].name+" in the "+shock.round, 2);
  }
  if (shock) {
    const rec = world.records.biggestUpset;
    if(!rec || shock.gap > rec.gap) world.records.biggestUpset = {...shock, year};
  }
  let hs = null;
  const scanMatch = (m) => { const tot=m.ga+m.gb; if(!hs || tot>hs.tot) hs={tot, a:m.a,b:m.b,ga:m.ga,gb:m.gb}; };
  finishedGroups.forEach(g=>g.matches.forEach(scanMatch));
  rounds.forEach(r=>r.matches.forEach(scanMatch));
  if (hs && hs.tot >= 13) C("🎪", "Goal festival: "+world.nations[hs.a].name+" "+hs.ga+"–"+hs.gb+" "+world.nations[hs.b].name, 1);
  const rechs = world.records.highestScoring;
  if (hs && (!rechs || hs.tot > rechs.tot)) world.records.highestScoring = {...hs, year};
  const fmMargin = Math.abs(finalMatch.ga - finalMatch.gb);
  const recfm = world.records.biggestFinalMargin;
  if (!recfm || fmMargin > recfm.margin) world.records.biggestFinalMargin = {margin:fmMargin, a:finalMatch.a, b:finalMatch.b, ga:finalMatch.ga, gb:finalMatch.gb, year};
  if (boot) {
    const recb = world.records.bootRecord;
    if (!recb || boot.goals > recb.goals) {
      if (recb) C("👟", boot.name+" scores "+boot.goals+" — a new single-tournament record", 2);
      world.records.bootRecord = {name:boot.name, flag:boot.flag, goals:boot.goals, year};
    }
  }
  if ((year - 1899) % 25 === 0) {
    const windowResults = world.results.slice(-24).concat([{first:champion}]);
    const cnt = {};
    windowResults.forEach(r=>cnt[r.first]=(cnt[r.first]||0)+1);
    const topGen = Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0];
    C("📜", "A generation closes. Most titles "+(year-24)+"–"+year+": "+world.nations[topGen[0]].name+" ("+topGen[1]+")", 3);
  }
  world.finalsHistory.push({year, winner:champion, loser:runnerUp, ga:finalMatch.ga, gb:finalMatch.gb, pens:finalMatch.pens});

  world.nations[champion].titles++; world.nations[champion].podiums++;
  world.nations[champion].finals++; world.nations[champion].lastTitle=year;
  world.nations[runnerUp].podiums++; world.nations[runnerUp].finals++;
  world.nations[third].podiums++;
  bestXI(world.nations[champion].squad).forEach(p=>p.titles++);

  /* aging + retirement + regens */
  all.forEach(n=>{
    n.squad.forEach(p=>{ p.age++; p.seasons++; });
    const retiring = n.squad.filter(p=> p.age > 33 + (p.talent>88?2:0) || (p.age>31 && playerCurrent(p)<48));
    retiring.forEach(p=>{
      p.retired=year;
      const legacy = legacyScore(p);
      if(p.goals>=15 || p.titles>0 || p.talent>=90 || legacy>=80){
        const L = {name:p.name, flag:p.flag, pos:p.pos, goals:p.goals, caps:p.caps, titles:p.titles, poty:p.poty||0, totx:p.totx||0, contTitles:p.contTitles||0, talent:p.talent, gem:p.gem, debut:p.debut, retired:year, legacy, log:p.log||[]};
        world.legends.push(L);
        if(world.legends.length>400) world.legends.sort((a,b)=>b.legacy-a.legacy).splice(400);
        if(legacy>=235 && ((p.titles||0)>0 || (p.poty||0)>0)){ world.hof.push({...L, inducted:year}); world.chronicle.push({year, icon:"🎖", text:p.name+" ("+world.nations[p.flag].name+") inducted into the Hall of Fame", weight:2}); }
      }
    });
    n.squad = n.squad.filter(p=>!p.retired);
    const rngN = seededRandom(n.devSeed + year);
    while(n.squad.length<18){
      const need = (() => {
        const c={GK:0,DF:0,MF:0,FW:0};
        n.squad.forEach(p=>c[p.pos]++);
        if(c.GK<2) return "GK";
        if(c.DF<6) return "DF";
        if(c.MF<6) return "MF";
        return "FW";
      })();
      n.squad.push(makePlayer(world, n, rngN, year, {pos:need}));
    }
    n.squad.forEach(p=>p.current=playerCurrent(p));
  });

  /* Team + Player of the Tournament: from the four semifinalists' squads,
     scored by tournament goals (heavily) + current rating */
  const sfMatches = rounds.find(r=>r.name==="SF").matches;
  const semifinalists = [...new Set(sfMatches.flatMap(m=>[m.a,m.b]))];
  const candidates = semifinalists.flatMap(f=>bestXI(world.nations[f].squad).map(p=>({
    p, flag:f, tGoals:(P.tGoals[p.id]?P.tGoals[p.id].goals:0)
  })));
  const scoreOf = c => c.tGoals*14 + c.p.current + (c.flag===champion?18:0);
  const pickPos = (pos,k) => candidates.filter(c=>c.p.pos===pos).sort((a,b)=>scoreOf(b)-scoreOf(a)).slice(0,k);
  const totXI = [...pickPos("GK",1),...pickPos("DF",4),...pickPos("MF",4),...pickPos("FW",2)]
    .map(c=>({name:c.p.name, flag:c.flag, pos:c.p.pos, goals:c.tGoals}));
  const potCand = candidates.sort((a,b)=>scoreOf(b)-scoreOf(a))[0];
  const playerOfTournament = potCand ? {name:potCand.p.name, flag:potCand.flag, goals:potCand.tGoals} : null;
  if (playerOfTournament) world.potyHistory.push({year, ...playerOfTournament});
  if (potCand) potCand.p.poty = (potCand.p.poty||0)+1;
  totXI.forEach(x=>{ const nn=world.nations[x.flag]; const pl=nn.squad.find(p=>p.name===x.name); if(pl) pl.totx=(pl.totx||0)+1; });

  /* tournament fatigue: semifinalists carry tired legs into next season */
  all.forEach(n=>{ n.fatigue = Math.max(0,(n.fatigue||0)*0.4); });
  semifinalists.forEach(f=>{ world.nations[f].fatigue = 14; });

  /* managers: glory or the sack */
  const qfNations = new Set(rounds.find(r=>r.name==="QF").matches.flatMap(m=>[m.a,m.b]));
  all.forEach(n=>{
    if(!n.manager) return;
    if(n.flag===champion){ n.manager.titles++; n.manager.noQF=0; }
    else if(qfNations.has(n.flag)) n.manager.noQF=0;
    else if(n.rating>1485){
      n.manager.noQF++;
      if(n.manager.noQF>=4){
        if(n.manager.titles>0||n.manager.contTitles>0) world.managerLegends.push({...n.manager, flag:n.flag, sacked:year});
        world.chronicle.push({year, icon:"🪑", text:n.name+" sack "+n.manager.name+" after "+n.manager.noQF+" years without a quarter-final", weight:1});
        n.manager = makeManager(n, seededRandom(n.devSeed+year*13), year);
      }
    }
  });

  /* host storyline */
  const hostFlag = P.host;
  if(hostFlag===champion) C("🏟", world.nations[hostFlag].name+" are CHAMPIONS ON HOME SOIL", 3);
  else if(hostFlag===runnerUp||hostFlag===third) C("🏟", "Hosts "+world.nations[hostFlag].name+" reach the podium on home soil", 2);

  /* ---- curses & storylines ---- */
  all.forEach(n=>{
    if(n.flag===runnerUp){
      n.finalLossStreak=(n.finalLossStreak||0)+1;
      if(n.finalLossStreak===3){
        world.curses[n.flag]={type:"finals",since:year,count:3};
        C("🃏", "THE CURSE: "+n.name+" lose a THIRD consecutive final", 3);
      } else if(n.finalLossStreak>3 && world.curses[n.flag]){
        world.curses[n.flag].count=n.finalLossStreak;
        C("🃏", n.name+"'s final curse deepens — "+n.finalLossStreak+" straight defeats", 2);
      }
    } else if(n.flag===champion){
      if(world.curses[n.flag]){
        C("⛓️", "CURSE BROKEN — "+n.name+" are champions after "+world.curses[n.flag].count+" final defeats", 3);
        delete world.curses[n.flag];
      }
      n.finalLossStreak=0;
    }
  });
  /* redemption: decisive pen misser wins the title later */
  bestXI(champN.squad).forEach(p=>{
    if(p.lastDecisiveMiss && p.lastDecisiveMiss < year){
      C("🕊", "REDEMPTION: "+p.name+" — from decisive miss in "+p.lastDecisiveMiss+" to champion of the world", 3);
      p.lastDecisiveMiss = null;
    }
  });
  /* golden generation flag for smaller nations */
  all.forEach(n=>{
    const ss = squadStrength(n.squad);
    if(n.squadBaseline==null){ n.squadBaseline = ss; }
    else {
      if(n.tier>=3 && year - (n.lastGoldenGen||0) > 15 && ss > n.squadBaseline + 19 && year > 1908){
        n.lastGoldenGen = year;
        C("✨", "A GOLDEN GENERATION rises in "+n.name+" — finest crop of players in their history", 2);
      }
      n.squadBaseline = n.squadBaseline*0.97 + ss*0.03;
    }
  });
  /* KO streaks */
  const koSet = new Set(rounds.find(r=>r.name==="QF").matches.flatMap(m=>[m.a,m.b]));
  all.forEach(n=>{
    if(koSet.has(n.flag)) n.koStreak=(n.koStreak||0)+1; else n.koStreak=0;
    if(!world.records.maxKoStreak || n.koStreak>world.records.maxKoStreak.len) world.records.maxKoStreak={flag:n.flag,len:n.koStreak,year,stage:"QF"};
  });
  const titleStreak = world.results.length && world.results[world.results.length-1].first===champion ?
    (world.results.slice().reverse().findIndex(r=>r.first!==champion)===-1 ? world.results.length+1 : world.results.slice().reverse().findIndex(r=>r.first!==champion)+1) : 1;
  if(!world.records.maxTitleStreak || titleStreak>world.records.maxTitleStreak.len) world.records.maxTitleStreak={flag:champion,len:titleStreak,year};

  /* ---- official world ranking (results-based, lags true form) ---- */
  const stagePts = {};
  const grant = (flags, pts) => flags.forEach(f=>{ stagePts[f]=Math.max(stagePts[f]||0, pts); });
  finishedGroups.forEach(g=>g.standings.forEach(s=>grant([s.flag], 3)));          // reached the finals
  const R = nm => { const rd=rounds.find(r=>r.name===nm); return rd?rd.matches.flatMap(m=>[m.a,m.b]):[]; };
  grant(R("R64"), 5); grant(R("R32"), 8);
  grant(R("R16"), 14);
  grant(R("QF"), 22);
  grant(R("SF"), 35);
  grant([third], 50); grant([runnerUp], 70); grant([champion], 100);
  world.rankHistory.push(stagePts);
  if(world.rankHistory.length>8) world.rankHistory.shift();
  const agg = {};
  world.rankHistory.forEach((h,i)=>{
    const w8 = 0.6 + (i/(world.rankHistory.length))*0.4; // recent editions weigh more
    Object.entries(h).forEach(([f,p])=>{ agg[f]=(agg[f]||0)+p*w8; });
  });
  const prevRank = {}; world.officialRank.forEach((r,i)=>prevRank[r.flag]=i+1);
  world.officialRank = Object.entries(agg).map(([flag,pts])=>({flag,pts:Math.round(pts)}))
    .sort((a,b)=>b.pts-a.pts)
    .map((r,i)=>({...r, pos:i+1, move: prevRank[r.flag] ? prevRank[r.flag]-(i+1) : 0}));
  if(world.officialRank.length){ const n1=world.nations[world.officialRank[0].flag]; n1.yearsAtNo1=(n1.yearsAtNo1||0)+1;
    if(!world.records.mostYearsNo1 || n1.yearsAtNo1>world.records.mostYearsNo1.years) world.records.mostYearsNo1={flag:n1.flag,years:n1.yearsAtNo1};
  }

  /* ---- Golden Glove + Best Young Player ---- */
  const glove = totXI.find(x=>x.pos==="GK") || null;
  if(glove) world.gloveHistory.push({year, name:glove.name, flag:glove.flag});
  const youngCands = semifinalists.flatMap(f=>bestXI(world.nations[f].squad).filter(p=>p.age<=21).map(p=>({p,flag:f,tg:(P.tGoals[p.id]?P.tGoals[p.id].goals:0)})));
  const byp = youngCands.sort((a,b)=>(b.tg*12+b.p.current)-(a.tg*12+a.p.current))[0]||null;
  if(byp) world.bypHistory.push({year, name:byp.p.name, flag:byp.flag, age:byp.p.age, goals:byp.tg});

  /* ---- generation review every 25 years ---- */
  if ((year - 1899) % 25 === 0) {
    const start = year-24, genNo = Math.floor((year-1900)/25)+1;
    const win = world.results.filter(r=>r.year>=start).concat([{year, first:champion, second:runnerUp, third}]);
    const pts={};
    win.forEach(r=>{ pts[r.first]=(pts[r.first]||0)+3; if(r.second)pts[r.second]=(pts[r.second]||0)+1.5; if(r.third)pts[r.third]=(pts[r.third]||0)+0.75; });
    const big10 = Object.entries(pts).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([f])=>f);
    const potyWin = world.potyHistory.filter(p=>p.year>=start);
    const potyCnt={}; potyWin.forEach(p=>{const k=p.name+"|"+p.flag; potyCnt[k]=(potyCnt[k]||0)+1;});
    const bestP = Object.entries(potyCnt).sort((a,b)=>b[1]-a[1])[0];
    const defFinal = world.greatFinals.filter(f=>f.year>=start).sort((a,b)=>b.drama-a.drama)[0]||null;
    world.genReviews.push({genNo, start, end:year, big10,
      bestPlayer: bestP?{name:bestP[0].split("|")[0], flag:bestP[0].split("|")[1], awards:bestP[1]}:null,
      definingFinal: defFinal,
      topNation: big10[0]});
  }

  /* greatest finals ledger: drama score */
  const drama = (finalMatch.pens?3.5:0) + (finalMatch.ga+finalMatch.gb)*0.8 +
                Math.max(0,(world.nations[runnerUp].rating-world.nations[champion].rating))/50 +
                (Math.abs(finalMatch.ga-finalMatch.gb)===1?1:0);
  world.greatFinals.push({year, a:finalMatch.a, b:finalMatch.b, ga:finalMatch.ga, gb:finalMatch.gb, pens:finalMatch.pens, winner:champion, drama:Math.round(drama*10)/10});
  world.greatFinals.sort((x,y)=>y.drama-x.drama);
  if(world.greatFinals.length>25) world.greatFinals.splice(25);

  /* rating history for sparklines */
  if (year % 5 === 0) all.forEach(n=>{ n.history.push({year, r:Math.round(n.rating)}); if(n.history.length>60) n.history.shift(); });

  /* career logs: a line per tournament for every XI player */
  const stageOf = {};
  P.rounds.forEach(rd=>rd.matches.forEach(m=>{ stageOf[m.loser]=rd.name; }));
  stageOf[champion]="CHAMPION"; stageOf[runnerUp]="Final"; stageOf[third]="3rd";
  const fourth = thirdMatch.a===third?thirdMatch.b:thirdMatch.a; stageOf[fourth]="4th";
  all.forEach(n=>{
    const reached = stageOf[n.flag] || "Groups";
    bestXI(n.squad).forEach(p=>{
      if(!p.log) p.log=[];
      p.log.push({y:year, g:(P.tGoals[p.id]?P.tGoals[p.id].goals:0), s:reached});
      if(p.log.length>25) p.log.shift();
    });
  });

  world.results.push({year, first:champion, second:runnerUp, third,
                      boot: boot?{name:boot.name, flag:boot.flag, goals:boot.goals}:null});
  if(boot) world.goldenBoots.push({year, ...boot});

  /* ---- permanent archive: every knockout match + every group table, forever.
         Full group match lists kept for the most recent 12 tournaments. ---- */
  world.archive.push({
    year, champion, runnerUp, third, qualified:P.qualified||null, qualMisses:P.qualMisses||[], qualTables:P.qualTables||null,
    boot: boot?{name:boot.name, flag:boot.flag, goals:boot.goals}:null,
    teamOfTournament: totXI, playerOfTournament, host: P.host,
    goldenGlove: glove?{name:glove.name,flag:glove.flag}:null,
    bestYoung: byp?{name:byp.p.name,flag:byp.flag,age:byp.p.age,goals:byp.tg}:null,
    rounds,                                       // all KO matches w/ scorers + stats — forever
    groupStandings: finishedGroups.map(g=>({group:g.group, standings:g.standings})),
    groupMatches: finishedGroups.map(g=>({group:g.group, matches:g.matches})),
  });
  world.archive.forEach((a,i)=>{
    if (world.archive.length - i > 8 && a.groupMatches) delete a.groupMatches;
  });

  /* ---- front page: the year in 5 lines ---- */
  const yearNews = world.chronicle.filter(c=>c.year===year);
  const fpLines = [];
  const champStory = yearNews.find(c=>["🏆","⏳","👑","⛓️","🏟"].includes(c.icon));
  fpLines.push(champStory ? champStory.icon+" "+champStory.text
                          : "🏆 "+world.nations[champion].name+" conquer the world, beating "+world.nations[runnerUp].name+" "+Math.max(finalMatch.ga,finalMatch.gb)+"–"+Math.min(finalMatch.ga,finalMatch.gb)+(finalMatch.pens?" on penalties":"")+" in the final");
  if(boot) fpLines.push("👟 "+boot.name+" takes the Golden Boot with "+boot.goals+" goals");
  yearNews.filter(c=>c!==champStory && c.weight>=2).slice(0,3).forEach(c=>fpLines.push(c.icon+" "+c.text));
  if(fpLines.length<4){ const minor=yearNews.filter(c=>c.weight===1)[0]; if(minor) fpLines.push(minor.icon+" "+minor.text); }
  world.frontPages.push({year, lines:fpLines});
  if(world.frontPages.length>250) world.frontPages.shift();
  if (world.chronicle.length > 600) world.chronicle.splice(0, world.chronicle.length-600);

  world.lastTournament={year, groupTables:finishedGroups, rounds, champion, runnerUp, third, boot, host:P.host};
  world.year=year;
  world.pending=null;
}

function runFullTournament(world){
  beginTournament(world);
  let out;
  do { out = playNextRound(world); } while(out && !out.done);
  return world.lastTournament;
}

export { START_YEAR, SEED, POOLS, CONFEDS, CONFED_OF, KO_PHASES, seededRandom,
         bestXI, squadStrength, legacyScore, createWorld, playMatch,
         beginTournament, playNextRound, runFullTournament };

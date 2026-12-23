import React from "react";

/* THE LEDGER II — living football universe */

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
  return function(){ s = (s*16807)%2147483647; return (s-1)/2147483646; };
}
function hashStr(str){ let h=0; for(const c of str) h=(h*31+c.charCodeAt(0))%1000000007; return h; }

/* ---------- players ---------- */
const POSITIONS = ["GK","DF","DF","DF","DF","MF","MF","MF","MF","FW","FW",
                   "GK","DF","DF","MF","MF","FW","FW"]; // 18-man squad shape
let PLAYER_ID = 1;

function makePlayer(nation, rng, year, opts={}){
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
    id: PLAYER_ID++,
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
  const by = pos => squad.filter(p=>p.pos===pos && !p.injured).sort((a,b)=>b.current-a.current);
  const xi = [...by("GK").slice(0,1), ...by("DF").slice(0,4), ...by("MF").slice(0,4), ...by("FW").slice(0,2)];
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

function createWorld(){
  PLAYER_ID = 1;
  const nations = {};
  const worldSeed = (Date.now() ^ Math.floor(Math.random()*1e9)) % 2147483647;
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
      nation.squad.push(makePlayer(nation, rng, START_YEAR, {age: 17+Math.floor(rng()*14), pos: POSITIONS[i]}));
    }
    nation.squad.forEach(p=>p.current=playerCurrent(p));
    nation.manager = makeManager(nation, rng, START_YEAR);
    nations[sn.flag]=nation;
  });
  return { nations, worldSeed, year:START_YEAR-1, results:[], lastTournament:null,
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
  const trackGoals = (scorers, flag) => scorers.forEach(s=>{
    if(!tGoals[s.id]) tGoals[s.id]={name:s.name, flag, goals:0};
    tGoals[s.id].goals++;
  });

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
        trackGoals(m.scorersA,fa); trackGoals(m.scorersB,fb);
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

  world.pending = { year, rng, tGoals, trackGoals, groupTables:finishedGroups, host, qualified:Q.qualified, qualMisses:Q.notes, qualTables:Q.tables,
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
    P.trackGoals(m.scorersA,fa); P.trackGoals(m.scorersB,fb);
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
      n.squad.push(makePlayer(n, rngN, year, {pos:need}));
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
  saveWorld(world);
}

/* ---------- persistence (chunked; archive per decade) ---------- */
let _saveChain = Promise.resolve(true);
function saveWorld(world){
  // serialize saves: rapid tournament loops must never interleave writes,
  // or a stale save can clobber a newer archive chunk
  _saveChain = _saveChain.then(()=>_doSave(world)).catch(()=>false);
  return _saveChain;
}
async function storageProbe(){
  if (typeof window === "undefined" || !window.storage) return false;
  try {
    await window.storage.set("ledger-probe", "ok");
    const r = await window.storage.get("ledger-probe");
    return !!(r && r.value === "ok");
  } catch(e){ return false; }
}
async function _doSave(world){
  if (typeof window === "undefined" || !window.storage) return false;
  try {
    const core = {...world};
    delete core.pending; delete core.archive; delete core.lastTournament;
    // strip manager fns? plain objects only — squads/managers are plain data
    await window.storage.set("ledger-core", JSON.stringify(core));
    const byDecade = {};
    world.archive.forEach(a=>{ const d=Math.floor(a.year/10)*10; (byDecade[d]=byDecade[d]||[]).push(a); });
    const lastDecade = Math.max(...Object.keys(byDecade).map(Number));
    for (const d of Object.keys(byDecade)){
      const chunk = byDecade[d].map(a=> Number(d)===lastDecade ? a : (({groupMatches, ...rest})=>rest)(a));
      await window.storage.set("ledger-arch-"+d, JSON.stringify(chunk));
    }
    return true;
  } catch(e){ console.error("save failed", e); return false; }
}

function hydrateWorld(world, archive){
  world.pending = null; world.lastTournament = null;
  world.archive = archive || [];
  world.frontPages = world.frontPages || [];
  world.curses = world.curses || {}; world.h2h = world.h2h || {};
  /* CRITICAL: restore the player-id counter past every existing id,
     otherwise regens collide with loaded players and corrupt goal attribution */
  let maxId = 0;
  Object.values(world.nations).forEach(n=>n.squad.forEach(p=>{ if(p.id>maxId) maxId=p.id; }));
  (world.legends||[]).forEach(l=>{ if(l.id&&l.id>maxId) maxId=l.id; });
  PLAYER_ID = maxId + 1;
  world.archive.sort((a,b)=>a.year-b.year);
  if(world.archive.length){
    const a = world.archive[world.archive.length-1];
    world.lastTournament = {year:a.year, groupTables:(a.groupMatches||[]).map((gm,i)=>({group:gm.group, standings:a.groupStandings[i].standings, matches:gm.matches})), rounds:a.rounds, champion:a.champion, runnerUp:a.runnerUp, third:a.third, boot:a.boot, host:a.host};
    if(!a.groupMatches) world.lastTournament.groupTables = a.groupStandings.map(g=>({group:g.group, standings:g.standings, matches:[]}));
  }
  return world;
}

function exportWorldFile(world){
  const core = {...world};
  delete core.pending; delete core.archive; delete core.lastTournament;
  /* Two independent leaks, both fixed here:
     (1) H2H stores full detail for every pair that's EVER met, including hundreds of
         qualifier one-offs. Only real rivalries (3+ knockout meetings) keep full ledgers;
         everything else compresses to a bare match count.
     (2) Archive keeps full knockout-match-and-scorer detail for every tournament ever
         played. Only the most recent window keeps that detail; older years compress to
         a result-and-awards summary — everything the world-level chronicle/GOAT/HOF/
         records systems need, since none of those read from archive detail at runtime. */
  core.h2h = {};
  Object.entries(world.h2h).forEach(([k,v])=>{
    core.h2h[k] = v.ko>=3 ? v : {m:v.m, ko:v.ko, thin:true};
  });

  const FULL_DETAIL_WINDOW = 6;
  const cutoffIdx = Math.max(0, world.archive.length - FULL_DETAIL_WINDOW);
  const archive = world.archive.map((a,i)=>{
    if (i >= cutoffIdx) { const {groupMatches, ...rest} = a; return rest; }
    return { year:a.year, champion:a.champion, runnerUp:a.runnerUp, third:a.third, boot:a.boot,
             host:a.host, playerOfTournament:a.playerOfTournament, goldenGlove:a.goldenGlove,
             bestYoung:a.bestYoung, summarized:true };
  });
  return JSON.stringify({ledgerSave:1, core, archive});
}

function importWorldFile(text){
  const data = JSON.parse(text);
  if(!data || data.ledgerSave!==1 || !data.core || !data.core.nations) throw new Error("not a Ledger save file");
  return hydrateWorld(data.core, data.archive||[]);
}

async function loadWorld(){
  if (typeof window === "undefined" || !window.storage) return null;
  try {
    const coreRes = await window.storage.get("ledger-core");
    if(!coreRes) return null;
    const world = JSON.parse(coreRes.value);
    const archive=[];
    const list = await window.storage.list("ledger-arch-");
    if(list && list.keys){
      for(const k of list.keys.sort()){
        try { const r = await window.storage.get(k); archive.push(...JSON.parse(r.value)); } catch(e){}
      }
    }
    return hydrateWorld(world, archive);
  } catch(e){ console.error("load failed", e); return null; }
}

async function storageProbeRetry(){
  for(const delay of [0, 600, 1500, 3000]){
    if(delay) await new Promise(r=>setTimeout(r,delay));
    if(await storageProbe()) return true;
  }
  return false;
}

async function resetSave(){
  if (typeof window === "undefined" || !window.storage) return;
  try {
    await window.storage.delete("ledger-core").catch(()=>{});
    const list = await window.storage.list("ledger-arch-");
    if(list && list.keys) for(const k of list.keys) await window.storage.delete(k).catch(()=>{});
  } catch(e){}
}

function runFullTournament(world){
  beginTournament(world);
  let out;
  do { out = playNextRound(world); } while(out && !out.done);
  return world.lastTournament;
}
const runTournament = runFullTournament; // back-compat


/* ============================================================ UI */
const bg="#12100d", card="#1c1813", card2="#282218", bord="#3d3426",
      gold="#e3bc4f", silver="#c0c0c0", bronze="#c98a52",
      ink="#f4ecd9", dim="#a99a82", accent="#e0604f", green="#6aa87a";

export default function App(){
  const worldRef = React.useRef(null);
  const [booted, setBooted] = React.useState(false);
  const [storageOk,setStorageOk] = React.useState(null);
  const fileRef = React.useRef(null);
  const [toast,setToast] = React.useState(null);
  const [dlLink,setDlLink] = React.useState(null); // {href, filename} — visible tappable link fallback
  const flash = m => { setToast(m); setTimeout(()=>setToast(null), 4500); };

  /* Real file download via a data: URI anchor — this is a DIFFERENT browser code path
     from Blob object-URLs (which this sandbox blocks) and from the clipboard (unreliable
     at this size on mobile). iOS Safari honors a tapped data: anchor as a genuine
     "Download" / "Save to Files" action. No copy, no paste, no textarea. */
  const bytesToBase64 = (bytes)=>{
    let s=""; const chunk=0x8000;
    for(let i=0;i<bytes.length;i+=chunk) s+=String.fromCharCode.apply(null, bytes.subarray(i,i+chunk));
    return btoa(s);
  };
  // Native browser compression — no library, works everywhere CompressionStream exists
  // (all modern mobile Safari/Chrome). Falls back to uncompressed if the API is missing.
  const gzipText = async (text)=>{
    if (typeof CompressionStream === "undefined") return null;
    const enc = new TextEncoder().encode(text);
    const cs = new CompressionStream("gzip");
    const writer = cs.writable.getWriter();
    writer.write(enc); writer.close();
    const chunks=[]; const reader = cs.readable.getReader();
    while(true){ const {done,value} = await reader.read(); if(done) break; chunks.push(value); }
    const total = chunks.reduce((a,c)=>a+c.length,0);
    const out = new Uint8Array(total); let off=0;
    chunks.forEach(c=>{ out.set(c,off); off+=c.length; });
    return out;
  };
  const gunzipBytes = async (bytes)=>{
    const ds = new DecompressionStream("gzip");
    const writer = ds.writable.getWriter();
    writer.write(bytes); writer.close();
    const chunks=[]; const reader = ds.readable.getReader();
    while(true){ const {done,value} = await reader.read(); if(done) break; chunks.push(value); }
    const total = chunks.reduce((a,c)=>a+c.length,0);
    const out = new Uint8Array(total); let off=0;
    chunks.forEach(c=>{ out.set(c,off); off+=c.length; });
    return new TextDecoder().decode(out);
  };
  const shipFile = async (filename, text, mime, {compress}={})=>{
    let href, actualName=filename;
    const gz = compress ? await gzipText(text) : null;
    if(gz){
      href = "data:application/gzip;base64,"+bytesToBase64(gz);
      actualName = filename+".gz";
    } else {
      href = "data:"+mime+";base64,"+btoa(unescape(encodeURIComponent(text)));
    }
    const a=document.createElement("a");
    a.href=href; a.download=actualName; a.rel="noopener";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    // some mobile browsers ignore the programmatic click silently — surface a real
    // tappable link too, so there's always a manual fallback that definitely works
    setDlLink({href, filename:actualName});
    flash(gz ? "If nothing opened, tap the download link below" : "Compression unavailable — saved uncompressed. If nothing opened, tap the link below");
  };

  const applyImport = (text)=>{
    try {
      const w2 = importWorldFile(text);
      worldRef.current = w2;
      setFeed([]); setArchiveYear(null); setCeremony(null); setTakeover(null);
      saveWorld(w2).then(ok=>{ if(ok) setSavedAt(w2.year); });
      flash("Universe restored — welcome back to "+w2.year);
      rr();
    } catch(e){ window.alert("That file isn't a Ledger universe save."); }
  };
  const doExportSave = async ()=> { await shipFile("ledger-universe-"+world.year+".json", exportWorldFile(world), "application/json", {compress:true}); };
  const doImportSave = (ev)=>{
    const f = ev.target.files && ev.target.files[0];
    if(!f) return;
    const reader = new FileReader();
    if(f.name.endsWith(".gz")){
      reader.onload = async ()=>{
        try{
          const text = await gunzipBytes(new Uint8Array(reader.result));
          applyImport(text);
        }catch(e){ window.alert("Couldn't read that compressed save — the file may be incomplete or from an incompatible browser."); }
      };
      reader.readAsArrayBuffer(f);
    } else {
      reader.onload = ()=> applyImport(reader.result);
      reader.readAsText(f);
    }
    ev.target.value = "";
  };
  React.useEffect(()=>{
    (async ()=>{
      const ok = await storageProbeRetry();
      setStorageOk(ok);
      const loaded = ok ? await loadWorld() : null;
      worldRef.current = loaded || createWorld();
      setBooted(true);
    })();
  },[]);
  const world = worldRef.current;

  const [,force] = React.useState(0);
  const rr = React.useCallback(()=>force(x=>x+1),[]);
  const [tab,setTab] = React.useState(0);
  const [feed,setFeed] = React.useState([]);
  const [feedFilter,setFeedFilter] = React.useState("all");
  const [animating,setAnimating] = React.useState(false);
  const [speed,setSpeed] = React.useState(1);
  const speedRef = React.useRef(1);
  const [viewGroup,setViewGroup] = React.useState(0);
  const [profile,setProfile] = React.useState(null);
  const [selPlayer,setSelPlayer] = React.useState(null);
  const [openMatch,setOpenMatch] = React.useState(null);
  const [favs,setFavs] = React.useState([]);
  const [query,setQuery] = React.useState("");
  const [h2hA,setH2hA] = React.useState(null);
  const [h2hB,setH2hB] = React.useState(null);
  const [archiveYear,setArchiveYear] = React.useState(null);
  const [takeover,setTakeover] = React.useState(null);         // flag while managing
  const [pickXi,setPickXi] = React.useState([]);               // selected player ids
  const [tactic,setTactic] = React.useState("balanced");
  const [ceremony,setCeremony] = React.useState(null);          // year to show ceremony for
  const [cmpA,setCmpA] = React.useState(null);
  const [cmpB,setCmpB] = React.useState(null);
  const [showTakePicker,setShowTakePicker] = React.useState(false);
  const [replayOpen,setReplayOpen] = React.useState(null);
  const [savedAt,setSavedAt] = React.useState(null);
  const [simUntilOpen,setSimUntilOpen] = React.useState(false);
  const [suType,setSuType] = React.useState("title");
  const [suFlag,setSuFlag] = React.useState(null);
  const [suResult,setSuResult] = React.useState(null);
  const [qualConf,setQualConf] = React.useState("UEFA");
  const [archQualOpen,setArchQualOpen] = React.useState(false);
  const animRef = React.useRef(null);
  const feedFilterRef = React.useRef("all");
  const favsRef = React.useRef([]);
  React.useEffect(()=>{ favsRef.current = favs; },[favs]);

  if(!booted || !world) return <div style={{minHeight:"100vh",background:bg,color:dim,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"Georgia,serif"}}>restoring the universe…</div>;

  const name = f => world.nations[f]?.name || f;
  const fl = f => f==="NI" ? "🏴" : f;
  const isFav = f => favs.includes(f);
  const toggleFav = f => setFavs(v => v.includes(f) ? v.filter(x=>x!==f) : [...v,f]);

  const P = world.pending;
  const nextRoundName = P ? KO_PHASES[P.phase] : null;

  const stopAnim = ()=>{ if(animRef.current){ clearTimeout(animRef.current); animRef.current=null; } setAnimating(false); };

  const passesFilter = (e, filter) => {
    if(filter==="all") return true;
    if(filter==="ko") return e.type!=="group";
    if(filter==="fav"){
      if(e.type==="group"||e.type==="ko") return favsRef.current.includes(e.a)||favsRef.current.includes(e.b);
      return true;
    }
    return true;
  };

  const animateEvents = (ev, onDone)=>{
    setAnimating(true);
    let i=0;
    const step = ()=>{
      if(i>=ev.length){ setAnimating(false); animRef.current=null; rr(); if(onDone) onDone(); return; }
      const filter = feedFilterRef.current;
      let batch=[], e=ev[i];
      while(i<ev.length){
        e=ev[i]; i++;
        if(passesFilter(e,filter)) batch.push(e);
        if(e.type!=="group") break;
        if(batch.length>=6) break;
        if(batch.length>0 && ev[i] && ev[i].type!=="group") break;
        if(batch.length===0) continue;
      }
      if(batch.length){
        setFeed(f=>{
          const nf=[...f,...batch];
          return nf.length>80 ? nf.slice(nf.length-80) : nf;
        });
      }
      const last=batch[batch.length-1]||e;
      const base = !batch.length ? 5 :
        last.type==="group" ? 130 : last.type==="matchday" ? 650 :
        last.type==="groupsDone" ? 1200 :
        last.type==="roundStart" ? 1100 : last.type==="champion" ? 500 :
        (last.round==="FINAL") ? 2000 : (last.round==="SF"||last.round==="3rd Place") ? 1600 :
        last.round==="QF" ? 1200 : 850;
      animRef.current = setTimeout(step, base/speedRef.current);
    };
    step();
  };

  const startTournament = ()=>{
    if(animating || P) return;
    const b = beginTournament(world);
    setFeed([{type:"open", year:b.year}]);
    setTab(0);
    animateEvents(b.events);
  };
  const myNextMatch = (P && takeover) ? (()=>{
    const rn = KO_PHASES[P.phase];
    const pairs = rn==="3rd Place"?[P.semiLosers]:rn==="Final"?[P.finalPair]:P.pairs;
    const pr = pairs.find(p=>p && (p[0]===takeover||p[1]===takeover));
    return pr ? {round:rn, opp: pr[0]===takeover?pr[1]:pr[0]} : null;
  })() : null;

  const playRoundLive = (choices)=>{
    if(animating || !P) return;
    const r = playNextRound(world, choices||null);
    setPickXi([]);
    setTab(0);
    animateEvents(r.events, ()=>{
      if(r.done){ setCeremony(world.year); setTakeover(null); saveWorld(world).then(ok=>{ if(ok) setSavedAt(world.year); else setStorageOk(false); }); }
    });
  };
  const confirmMyRound = ()=>{
    if(!myNextMatch) { playRoundLive(); return; }
    playRoundLive({flag:takeover, xiIds:pickXi.length>=8?pickXi:null, tactic});
  };
  const autoFinish = ()=>{
    if(animating || !P) return;
    let r; do { r = playNextRound(world); } while(r && !r.done);
    setFeed(f=>[...f,{type:"champion",flag:world.lastTournament.champion}]);
    setCeremony(world.year); setTakeover(null);
    saveWorld(world).then(ok=>{ if(ok) setSavedAt(world.year); else setStorageOk(false); });
    rr();
  };
  const goatNo1 = ()=>{
    let best=null;
    nations.forEach(nn=>nn.squad.forEach(p=>{ const L=legacyScore(p); if(!best||L>best.legacy) best={name:p.name,legacy:L}; }));
    world.legends.forEach(l=>{ if(!best||l.legacy>best.legacy) best={name:l.name,legacy:l.legacy}; });
    return best?best.name:null;
  };
  const runSimUntil = ()=>{
    if(animating||P) return;
    const startYear = world.year;
    const goatBefore = suType==="goat" ? goatNo1() : null;
    let hit=null;
    for(let k=0;k<150 && !hit;k++){
      runFullTournament(world);
      const y=world.year;
      const res=world.results[world.results.length-1];
      if(suType==="title" && suFlag && res.first===suFlag) hit={y, text:name(suFlag)+" ARE CHAMPIONS"};
      else if(suType==="final" && suFlag && (res.first===suFlag||res.second===suFlag)) hit={y, text:name(suFlag)+" reach the final"};
      else if(suType==="qualify" && suFlag){ const a=world.archive[world.archive.length-1]; if(a.qualified&&a.qualified.includes(suFlag)) hit={y, text:name(suFlag)+" qualify for the finals"}; }
      else if(suType==="curse" && world.chronicle.some(c=>c.year===y&&c.icon==="⛓️")) hit={y, text:"a curse is broken"};
      else if(suType==="golden" && world.chronicle.some(c=>c.year===y&&c.icon==="✨")) hit={y, text:"a golden generation rises"};
      else if(suType==="goat"){ const nowG=goatNo1(); if(nowG!==goatBefore) hit={y, text:"a NEW GOAT: "+nowG}; }
    }
    setSimUntilOpen(false);
    setSuResult(hit ? {...hit, from:startYear} : {y:world.year, from:startYear, text:"nothing in 150 years — the universe resists"});
    setFeed([]);
    saveWorld(world).then(ok=>{ if(ok) setSavedAt(world.year); else setStorageOk(false); });
    if(hit) setCeremony(hit.y);
    rr();
  };

  const instantN = (n)=>{
    if(animating) return;
    if(world.pending){ let r; do{ r=playNextRound(world);}while(r&&!r.done); }
    for(let k=0;k<n;k++) runFullTournament(world);
    setFeed([]);
    saveWorld(world).then(ok=>{ if(ok) setSavedAt(world.year); else setStorageOk(false); });
    rr();
  };

  const T = world.lastTournament;
  const nations = Object.values(world.nations);
  const allTime = [...nations].filter(n=>n.podiums>0).sort((a,b)=>b.titles-a.titles||b.podiums-a.podiums);
  const power = [...nations].sort((a,b)=>(b.rating+b.momentum*50)-(a.rating+a.momentum*50));
  const reigning = world.results.length ? world.results[world.results.length-1].first : null;

  const q = query.trim().toLowerCase();
  const nationHits = q ? nations.filter(n=>n.name.toLowerCase().includes(q)).slice(0,6) : [];
  const playerHits = q ? [
      ...nations.flatMap(n=>n.squad.filter(p=>p.name.toLowerCase().includes(q)).map(p=>({p,flag:n.flag,active:true}))),
      ...world.legends.filter(l=>l.name.toLowerCase().includes(q)).map(l=>({p:l,flag:l.flag,active:false})),
    ].slice(0,6) : [];

  const activeScorers = nations.flatMap(n=>n.squad.map(p=>({name:p.name,flag:n.flag,goals:p.goals,caps:p.caps,titles:p.titles,active:true,p})));
  const legendScorers = world.legends.map(l=>({...l, active:false}));
  const allScorers = [...activeScorers,...legendScorers].sort((a,b)=>b.goals-a.goals).slice(0,50);

  const TabBtn=({i,label})=>(
    <button onClick={()=>{setTab(i); setSelPlayer(null); setOpenMatch(null); if(i!==8) setProfile(null);}} style={{
      padding:"0.38rem 0.7rem",flexShrink:0,background:tab===i?card2:"transparent",
      border:`1px solid ${tab===i?gold:bord}`,borderRadius:6,
      color:tab===i?gold:dim,fontSize:"0.7rem",cursor:"pointer",fontFamily:"Georgia,serif"}}>{label}</button>
  );

  const traj = p => p.age<=26 ? "📈" : p.age<=29 ? "•" : "📉";

  const QualTable = ({rows}) => (
    <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8}}>
      <div style={{display:"grid",gridTemplateColumns:"26px minmax(0,1fr) 42px 44px",fontSize:"0.62rem",color:dim,padding:"0.3rem 0.7rem",borderBottom:`1px solid ${bord}`}}>
        <span>#</span><span>Nation</span><span>Pts</span><span>GD</span>
      </div>
      {rows.map((r,i)=>(
        <div key={r.flag} style={{display:"grid",gridTemplateColumns:"26px minmax(0,1fr) 42px 44px",fontSize:"0.73rem",padding:"0.24rem 0.7rem",borderBottom:`1px solid ${bord}`,color:r.through?ink:dim,borderLeft:r.through?`2px solid ${gold}`:`2px solid transparent`}}>
          <span>{i+1}</span>
          <span style={{minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}><NationLink f={r.flag} dimmed={!r.through}/>{isFav(r.flag)?" ⭐":""}</span>
          <span style={{fontWeight:r.through?"bold":"normal"}}>{r.mp}</span>
          <span>{r.gd>0?"+":""}{r.gd}</span>
        </div>
      ))}
      <div style={{padding:"0.35rem 0.7rem",fontSize:"0.58rem",color:dim,fontStyle:"italic"}}>table order includes the seeding coefficient — points alone don't decide borderline places</div>
    </div>
  );

  const NationLink=({f,children,dimmed})=>(
    <span onClick={(e)=>{e.stopPropagation(); setProfile(f); setTab(8);}} style={{cursor:"pointer",color:dimmed?dim:undefined}}>
      {children || <>{fl(f)} {name(f)}</>}
    </span>
  );

  const StatBar=({label,a,b,pct})=>{
    const total=(a+b)||1;
    const wA = pct? a : Math.round(a/total*100);
    return (
      <div style={{marginBottom:"0.45rem"}}>
        <div style={{display:"flex",justifyContent:"space-between",fontSize:"0.72rem",color:ink,marginBottom:2}}>
          <span>{a}{pct?"%":""}</span><span style={{color:dim,fontSize:"0.62rem",letterSpacing:"0.08em"}}>{label}</span><span>{b}{pct?"%":""}</span>
        </div>
        <div style={{display:"flex",height:5,borderRadius:3,overflow:"hidden",background:card2}}>
          <div style={{width:wA+"%",background:gold}}/>
          <div style={{flex:1,background:"#5a4a33"}}/>
        </div>
      </div>
    );
  };

  const buildTimeline = (m)=>{
    const ev=[];
    (m.scorersA||[]).forEach(s=>ev.push({min:s.min, side:"A", text:"⚽ "+s.name+(s.og?"":""), goal:true}));
    (m.scorersB||[]).forEach(s=>ev.push({min:s.min, side:"B", text:"⚽ "+s.name+(s.og?"":""), goal:true}));
    if(m.redA) ev.push({min:m.redA.min, side:"A", text:"🟥 "+m.redA.name});
    if(m.redB) ev.push({min:m.redB.min, side:"B", text:"🟥 "+m.redB.name});
    ev.sort((a,b)=>a.min-b.min);
    return ev;
  };

  const ReplayTicker=({m,id})=>{
    const tl = buildTimeline(m);
    return (
      <div style={{padding:"0.5rem 0.8rem",borderTop:`1px dashed ${bord}`}}>
        <div style={{color:gold,fontSize:"0.64rem",letterSpacing:"0.15em",marginBottom:5,textAlign:"center"}}>MATCH REPLAY</div>
        {tl.length===0 && <div style={{color:dim,fontSize:"0.68rem",textAlign:"center"}}>a quiet ninety minutes</div>}
        {tl.map((e,i)=>(
          <div key={i} style={{display:"flex",fontSize:"0.7rem",color:ink,padding:"0.12rem 0"}}>
            <span style={{color:accent,minWidth:34}}>{e.min}′</span>
            <span style={{flex:1,textAlign:e.side==="A"?"left":"right"}}>{e.text}</span>
          </div>
        ))}
        {m.pensDetail && m.pensDetail.kicks && (
          <div style={{marginTop:6,borderTop:`1px dashed ${bord}`,paddingTop:5}}>
            <div style={{color:gold,fontSize:"0.62rem",letterSpacing:"0.12em",marginBottom:4,textAlign:"center"}}>SHOOTOUT · {m.pensDetail.sA}–{m.pensDetail.sB}</div>
            {m.pensDetail.kicks.map((k,i)=>(
              <div key={i} style={{display:"flex",fontSize:"0.68rem",color:k.miss?accent:dim,padding:"0.08rem 0"}}>
                <span style={{minWidth:30,color:dim}}>{k.round}</span>
                <span style={{flex:1,textAlign:k.side==="A"?"left":"right"}}>{k.miss?"✗":"✓"} {k.name}{m.pensDetail.decisive&&m.pensDetail.decisive.name===k.name&&k.miss?" 💔":""}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const MatchDetail=({m})=>(
    <div style={{padding:"0.6rem 0.9rem",background:card2,borderBottom:`1px solid ${bord}`}}>
      <div style={{display:"flex",gap:16,marginBottom:"0.6rem"}}>
        <div style={{flex:1,textAlign:"right",fontSize:"0.7rem",color:ink}}>
          {(m.scorersA||[]).map((s,i)=><div key={i}>⚽ {s.name} {s.min}\u2032</div>)}
          {(m.scorersA||[]).length===0 && <div style={{color:dim}}>—</div>}
        </div>
        <div style={{flex:1,fontSize:"0.7rem",color:ink}}>
          {(m.scorersB||[]).map((s,i)=><div key={i}>⚽ {s.name} {s.min}\u2032</div>)}
          {(m.scorersB||[]).length===0 && <div style={{color:dim}}>—</div>}
        </div>
      </div>
      {m.stats && (
        <div style={{maxWidth:420,margin:"0 auto"}}>
          <StatBar label="POSSESSION" a={m.stats.possA} b={m.stats.possB} pct/>
          <StatBar label="SHOTS" a={m.stats.shA} b={m.stats.shB}/>
          <StatBar label="ON TARGET" a={m.stats.sotA} b={m.stats.sotB}/>
          <StatBar label="CORNERS" a={m.stats.corA} b={m.stats.corB}/>
          <StatBar label="FOULS" a={m.stats.foulA} b={m.stats.foulB}/>
          <StatBar label="YELLOW CARDS" a={m.stats.ycA} b={m.stats.ycB}/>
        </div>
      )}
      {m.pensDetail ? (
        <div style={{textAlign:"center",fontSize:"0.7rem",color:accent,marginTop:4}}>
          🥅 Shootout: {m.pensDetail.sA}–{m.pensDetail.sB}
          {m.pensDetail.decisive && <div style={{color:accent,marginTop:2}}>💔 {m.pensDetail.decisive.name} missed the decisive kick</div>}
        </div>
      ) : m.pens ? <div style={{textAlign:"center",fontSize:"0.68rem",color:accent,marginTop:4}}>decided on penalties</div> : null}
      <ReplayTicker m={m}/>
    </div>
  );

  const MatchRow=({m,knockout,id})=>(
    <div>
      <div onClick={()=>setOpenMatch(openMatch===id?null:id)} style={{display:"flex",alignItems:"center",gap:8,padding:"0.34rem 0.6rem",fontSize:"0.78rem",borderBottom:`1px solid ${bord}`,cursor:"pointer",background:(isFav(m.a)||isFav(m.b))?"#241d13":"transparent"}}>
        <span style={{flex:1,textAlign:"right",color:knockout&&m.winner===m.a?gold:ink}}><NationLink f={m.a}/></span>
        <span style={{fontWeight:"bold",color:accent,minWidth:56,textAlign:"center",fontSize:"0.85rem"}}>{m.ga}–{m.gb}{m.pens?" (p)":""}</span>
        <span style={{flex:1,color:knockout&&m.winner===m.b?gold:ink}}><NationLink f={m.b}/></span>
      </div>
      {openMatch===id && <MatchDetail m={m}/>}
    </div>
  );

  const PlayerCard=({p, flag})=>(
    <div style={{background:card,border:`1px solid ${gold}`,borderRadius:8,padding:"0.9rem",marginBottom:"0.9rem"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline"}}>
        <div style={{fontSize:"1rem",color:gold}}>{p.name} {p.gem?"💎":""}</div>
        <button onClick={()=>setSelPlayer(null)} style={{background:"none",border:"none",color:dim,cursor:"pointer"}}>✕</button>
      </div>
      <div style={{fontSize:"0.72rem",color:dim,marginBottom:"0.5rem"}}>
        <NationLink f={flag}/> · {p.pos||"?"} · {p.retired?`retired ${p.retired}`:`age ${p.age} · ${p.age<=20?"🌱 developing":p.age<=26?"📈 rising toward peak (~27)":p.age<=29?"⭐ at his peak":p.age<=32?"📉 declining":"🕰 final seasons"}`}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8,fontSize:"0.78rem",color:ink}}>
        <div><div style={{color:dim,fontSize:"0.6rem"}}>RATING</div>{p.retired?("peak "+p.talent):((p.current||"—")+" / "+p.talent)}</div>
        <div><div style={{color:dim,fontSize:"0.6rem"}}>GOALS</div>{p.goals}</div>
        <div><div style={{color:dim,fontSize:"0.6rem"}}>CAPS</div>{p.caps}</div>
        <div><div style={{color:dim,fontSize:"0.6rem"}}>TITLES</div>{p.titles}</div>
      </div>
      {p.gem && <div style={{marginTop:"0.5rem",fontSize:"0.66rem",color:green,fontStyle:"italic"}}>Hidden gem — a talent far beyond this nation's usual production line.</div>}
      {p.log && p.log.length>0 && (
        <div style={{marginTop:"0.7rem",borderTop:`1px solid ${bord}`,paddingTop:"0.5rem"}}>
          <div style={{color:dim,fontSize:"0.6rem",letterSpacing:"0.1em",marginBottom:4}}>CAREER · tournament by tournament</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(112px,1fr))",gap:3}}>
            {[...p.log].reverse().map((l,i)=>(
              <div key={i} style={{fontSize:"0.64rem",color:l.s==="CHAMPION"?gold:ink}}>
                <span style={{color:accent}}>{l.y}</span> {l.s}{l.g>0?<span style={{color:dim}}> · {l.g}⚽</span>:null}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const FeedLine=({e})=>{
    if(e.type==="open") return <div style={{color:gold,fontSize:"0.95rem",padding:"0.5rem 0",letterSpacing:"0.15em",textAlign:"center"}}>— TOURNAMENT {e.year} —</div>;
    if(e.type==="matchday") return <div style={{color:dim,fontSize:"0.68rem",padding:"0.35rem 0 0.1rem",letterSpacing:"0.1em"}}>Matchday {e.n} of 11</div>;
    if(e.type==="groupsDone"){
      const gts = world.pending ? world.pending.groupTables : (world.lastTournament?world.lastTournament.groupTables:null);
      const fates = [];
      if(gts && favs.length){
        gts.forEach(g=>g.standings.forEach((s,i)=>{
          if(favs.includes(s.flag)) fates.push({flag:s.flag, group:g.group, pos:i+1, through:i<4});
        }));
      }
      return <div style={{color:gold,fontSize:"0.85rem",padding:"0.6rem 0",textAlign:"center",letterSpacing:"0.1em"}}>— GROUPS COMPLETE · THE BRACKET IS SET —
        {fates.map(ft=>(<div key={ft.flag} style={{fontSize:"0.68rem",marginTop:3,color:ft.through?green:accent,letterSpacing:0}}>⭐ {fl(ft.flag)} {name(ft.flag)} {ft.through?`qualify as ${ft.group}${ft.pos}`:`ELIMINATED (${ft.group}${ft.pos})`}</div>))}
        <div style={{color:dim,fontSize:"0.62rem",marginTop:3,fontStyle:"italic"}}>advance the knockout rounds yourself with the ▶ button above</div></div>;
    }
    if(e.type==="roundStart") return <div style={{color:gold,fontSize:"0.88rem",padding:"0.55rem 0 0.2rem",letterSpacing:"0.15em",textAlign:"center"}}>◆ {e.name} ◆</div>;
    if(e.type==="continental") return <div style={{color:green,fontSize:"0.74rem",padding:"0.18rem 0"}}>🌍 {e.cup}: {fl(e.winner)} {name(e.winner)} beat {fl(e.runnerUp)} {name(e.runnerUp)}</div>;
    if(e.type==="qualDone"){
      const qlist = world.pending ? world.pending.qualified : (world.archive.length?world.archive[world.archive.length-1].qualified:null);
      const byConf = {};
      (qlist||[]).forEach(f=>{ const c=CONFED_OF[f]||"?"; (byConf[c]=byConf[c]||[]).push(f); });
      return (
        <div style={{textAlign:"center",padding:"0.4rem 0"}}>
          <div style={{color:gold,fontSize:"0.78rem",letterSpacing:"0.1em"}}>— QUALIFICATION COMPLETE · {e.count} NATIONS AT THE FINALS —</div>
          {Object.keys(byConf).map(c=>(
            <div key={c} style={{fontSize:"0.72rem",marginTop:2}}>
              <span style={{color:dim,fontSize:"0.6rem"}}>{CONFEDS[c]?CONFEDS[c].name:c} ({byConf[c].length}) </span>
              <span>{byConf[c].map(f=>fl(f)).join(" ")}</span>
            </div>
          ))}
          {e.misses.filter(m=>m.rank<=10).map(m=>(
            <div key={m.flag} style={{color:accent,fontSize:"0.72rem",marginTop:2}}>🚫 {fl(m.flag)} {name(m.flag)} (#{m.rank}) FAIL TO QUALIFY</div>
          ))}
          {takeover && world.pending && world.pending.qualified && !world.pending.qualified.includes(takeover) && (
            <div style={{color:accent,fontSize:"0.74rem",marginTop:3}}>🎮 your {name(takeover)} DID NOT QUALIFY — a season to forget</div>
          )}
        </div>
      );
    }
    if(e.type==="host") return <div style={{color:dim,fontSize:"0.72rem",padding:"0.2rem 0",textAlign:"center"}}>🏟 Hosted by {fl(e.flag)} {name(e.flag)}</div>;
    if(e.type==="injury") return <div style={{color:accent,fontSize:"0.7rem",padding:"0.14rem 0"}}>🚑 {name(e.flag)} lose {e.name} to injury — ruled out of the tournament</div>;
    if(e.type==="note") return <div style={{color:dim,fontSize:"0.68rem",padding:"0.1rem 0 0.1rem 1rem"}}>{e.text}</div>;
    if(e.type==="champion") return <div style={{color:gold,fontSize:"1.08rem",padding:"0.7rem 0",textAlign:"center"}}>🏆 {fl(e.flag)} {name(e.flag)} ARE CHAMPIONS 🏆</div>;
    const favHit = favs.includes(e.a)||favs.includes(e.b);
    if(e.type==="group") return (
      <div style={{fontSize:"0.71rem",color:e.upset?green:favHit?ink:dim,padding:"0.09rem 0",background:favHit?"#241d13":"transparent"}}>
        <span style={{color:dim,marginRight:6}}>[{e.group}]</span>
        {fl(e.a)} <span style={{color:ink}}>{e.ga}–{e.gb}</span> {fl(e.b)} {e.upset?" 🚨":""}{favHit?" ⭐":""}
      </div>
    );
    if(e.type==="ko") return (
      <div style={{fontSize:"0.8rem",color:ink,padding:"0.2rem 0",background:favHit?"#241d13":"transparent"}}>
        {fl(e.a)} {name(e.a)} <b style={{color:accent}}>{e.ga}–{e.gb}{e.pens?" (p)":""}</b> {name(e.b)} {fl(e.b)}
        {e.upset?<span style={{color:green}}> 🚨</span>:null}{favHit?" ⭐":""}
      </div>
    );
    return null;
  };

  const profileData = profile ? (()=>{
    const n = world.nations[profile];
    const titles = world.results.filter(r=>r.first===profile).map(r=>r.year);
    const finals = world.finalsHistory.filter(f=>f.winner===profile||f.loser===profile);
    const bronzes = world.results.filter(r=>r.third===profile).map(r=>r.year);
    const legends = world.legends.filter(l=>l.flag===profile).sort((a,b)=>b.goals-a.goals).slice(0,5);
    const drought = n.lastTitle ? world.year - n.lastTitle : null;
    return {n, titles, finals, bronzes, legends, drought};
  })() : null;

  const h2h = (h2hA && h2hB) ? (()=>{
    const meetings = world.finalsHistory.filter(f=>
      (f.winner===h2hA&&f.loser===h2hB)||(f.winner===h2hB&&f.loser===h2hA));
    const aWins = meetings.filter(m=>m.winner===h2hA).length;
    const key = h2hA < h2hB ? h2hA+"|"+h2hB : h2hB+"|"+h2hA;
    const raw = world.h2h[key];
    let ledger = null;
    if(raw){
      const flip = !(h2hA < h2hB);
      ledger = { m:raw.m, ko:raw.ko, d:raw.d,
        aW: flip?raw.w2:raw.w1, bW: flip?raw.w1:raw.w2,
        aG: flip?raw.g2:raw.g1, bG: flip?raw.g1:raw.g2 };
    }
    return {meetings, aWins, bWins: meetings.length-aWins, ledger};
  })() : null;
  const topRivalries = Object.entries(world.h2h).filter(([k,v])=>v.ko>=3)
    .sort((a,b)=>b[1].ko-a[1].ko).slice(0,10);

  const arch = archiveYear!=null ? world.archive.find(a=>a.year===archiveYear) : null;

  const bracketSource = P ? {rounds:P.rounds, upcoming:{name:nextRoundName, pairs: nextRoundName==="3rd Place"?[P.semiLosers]:nextRoundName==="Final"?[P.finalPair]:P.pairs}, groupTables:P.groupTables} :
                        T ? {rounds:T.rounds, upcoming:null, groupTables:T.groupTables} : null;

  return (
    <div style={{minHeight:"100vh",background:bg,color:ink,fontFamily:"Georgia,'Times New Roman',serif",padding:"1rem"}}>
      {ceremony!=null && (()=>{
        const a = world.archive.find(x=>x.year===ceremony);
        if(!a) return null;
        return (
          <div onClick={()=>setCeremony(null)} style={{position:"fixed",inset:0,background:"rgba(10,8,6,0.92)",zIndex:50,display:"flex",alignItems:"center",justifyContent:"center",padding:"1rem"}}>
            <div onClick={e=>e.stopPropagation()} style={{background:card,border:`2px solid ${gold}`,borderRadius:12,padding:"1.2rem",maxWidth:560,width:"100%",maxHeight:"85vh",overflowY:"auto"}}>
              <div style={{textAlign:"center"}}>
                <div style={{fontSize:"0.66rem",color:dim,letterSpacing:"0.25em"}}>TOURNAMENT {a.year}</div>
                <div style={{fontSize:"1.5rem",color:gold,margin:"0.4rem 0"}}>🏆 {fl(a.champion)} {name(a.champion)}</div>
                <div style={{fontSize:"0.8rem",color:silver}}>🥈 {name(a.runnerUp)} · <span style={{color:bronze}}>🥉 {name(a.third)}</span></div>
                {a.host && <div style={{fontSize:"0.66rem",color:dim,marginTop:4}}>🏟 hosted by {name(a.host)}</div>}
              </div>
              <div style={{borderTop:`1px solid ${bord}`,margin:"0.8rem 0",paddingTop:"0.8rem",fontSize:"0.76rem",color:ink}}>
                {a.boot && <div>👟 Golden Boot: {fl(a.boot.flag)} {a.boot.name} — {a.boot.goals} goals</div>}
                {a.playerOfTournament && <div style={{marginTop:4}}>⭐ Player of the Tournament: {fl(a.playerOfTournament.flag)} {a.playerOfTournament.name}</div>}
                {a.goldenGlove && <div style={{marginTop:4}}>🧤 Golden Glove: {fl(a.goldenGlove.flag)} {a.goldenGlove.name}</div>}
                {a.bestYoung && <div style={{marginTop:4}}>🌱 Best Young Player: {fl(a.bestYoung.flag)} {a.bestYoung.name} ({a.bestYoung.age})</div>}
              </div>
              {a.teamOfTournament && (
                <div style={{borderTop:`1px solid ${bord}`,paddingTop:"0.7rem"}}>
                  <div style={{color:gold,fontSize:"0.7rem",letterSpacing:"0.1em",marginBottom:5}}>TEAM OF THE TOURNAMENT</div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:3,fontSize:"0.68rem",color:ink}}>
                    {a.teamOfTournament.map((x,i)=>(<div key={i}><span style={{color:dim}}>{x.pos}</span> {fl(x.flag)} {x.name}</div>))}
                  </div>
                </div>
              )}
              <div style={{textAlign:"center",marginTop:"0.9rem"}}>
                <button onClick={()=>setCeremony(null)} style={{padding:"0.45rem 1.4rem",background:card2,border:`1px solid ${gold}`,borderRadius:6,color:gold,cursor:"pointer",fontFamily:"inherit",fontSize:"0.78rem"}}>continue</button>
              </div>
            </div>
          </div>
        );
      })()}
      <input ref={fileRef} type="file" accept=".json,application/json,.gz,application/gzip" onChange={doImportSave} style={{display:"none"}}/>
      {toast && <div style={{position:"fixed",bottom:dlLink?70:16,left:"50%",transform:"translateX(-50%)",background:card2,border:`1px solid ${gold}`,borderRadius:8,padding:"0.5rem 0.9rem",fontSize:"0.72rem",color:ink,zIndex:80,maxWidth:"90%",textAlign:"center"}}>{toast}</div>}
      {dlLink && (
        <div style={{position:"fixed",bottom:16,left:"50%",transform:"translateX(-50%)",background:card,border:`2px solid ${gold}`,borderRadius:8,padding:"0.5rem 0.7rem",zIndex:80,display:"flex",gap:8,alignItems:"center",maxWidth:"92%"}}>
          <a href={dlLink.href} download={dlLink.filename} style={{color:gold,fontSize:"0.74rem",textDecoration:"underline"}}>⬇ tap here to save {dlLink.filename}</a>
          <button onClick={()=>setDlLink(null)} style={{background:"none",border:"none",color:dim,cursor:"pointer",fontSize:"0.9rem",padding:0}}>✕</button>
        </div>
      )}


      <div style={{maxWidth:920,margin:"0 auto"}}>
        {storageOk===false && (
          <div style={{background:"#3a2318",border:`1px solid ${accent}`,borderRadius:8,padding:"0.55rem 0.8rem",marginBottom:"0.7rem",fontSize:"0.7rem",color:ink,textAlign:"center"}}>
            ⚠ <b>Auto-save is unavailable in this session</b> (platform limitation). Your universe is NOT lost between sessions if you use save files: <b>⬇ download your universe before leaving, ⬆ load it when you return.</b>
            <div style={{display:"flex",gap:6,justifyContent:"center",marginTop:6}}>
              <button onClick={doExportSave} style={{padding:"0.35rem 0.7rem",background:card2,border:`1px solid ${gold}`,borderRadius:6,color:gold,cursor:"pointer",fontFamily:"inherit",fontSize:"0.7rem"}}>⬇ download universe</button>
              <button onClick={()=>fileRef.current&&fileRef.current.click()} style={{padding:"0.35rem 0.7rem",background:card2,border:`1px solid ${bord}`,borderRadius:6,color:ink,cursor:"pointer",fontFamily:"inherit",fontSize:"0.7rem"}}>⬆ load file</button>

              <button onClick={async()=>{ const ok=await storageProbe(); setStorageOk(ok); }} style={{padding:"0.35rem 0.7rem",background:"none",border:`1px solid ${bord}`,borderRadius:6,color:dim,cursor:"pointer",fontFamily:"inherit",fontSize:"0.7rem"}}>↻ retry auto-save</button>
            </div>
          </div>
        )}
        <div style={{textAlign:"center",marginBottom:"0.6rem"}}>
          <div style={{fontSize:"1.6rem",letterSpacing:"0.12em",color:gold}}>THE LEDGER
            <button onClick={async()=>{ const ok=await saveWorld(world); if(ok) setSavedAt(world.year); else setStorageOk(false); }} style={{marginLeft:10,verticalAlign:"middle",background:"none",border:`1px solid ${bord}`,borderRadius:5,color:dim,fontSize:"0.55rem",padding:"0.2rem 0.45rem",cursor:"pointer",fontFamily:"inherit"}}>save</button>
            <button onClick={async()=>{ if(window.confirm("Erase ALL history and restart from 1900? This cannot be undone.")){ await resetSave(); worldRef.current=createWorld(); setFeed([]); setArchiveYear(null); setTakeover(null); setCeremony(null); setCmpA(null); setCmpB(null); setSavedAt(null); rr(); } }} style={{marginLeft:10,verticalAlign:"middle",background:"none",border:`1px solid ${bord}`,borderRadius:5,color:dim,fontSize:"0.55rem",padding:"0.2rem 0.45rem",cursor:"pointer",fontFamily:"inherit"}}>reset</button>
          </div>
          <div style={{fontSize:"0.64rem",color:dim,letterSpacing:"0.25em"}}>WORLD TOURNAMENT · 192 NATIONS · EST. 1900</div>
          <div style={{marginTop:"0.35rem",fontSize:"0.8rem",color:dim}}>
            {savedAt && <span style={{color:green,fontSize:"0.6rem",marginRight:8}}>💾 saved · {savedAt}</span>}
            {world.year<START_YEAR && !P ? "The first tournament awaits." :
             P ? <>Tournament {P.year} in progress — <span style={{color:gold}}>{nextRoundName} up next</span></> :
             <>{world.results.length} tournaments · reigning: <span style={{color:gold}}><NationLink f={reigning}/></span></>}
          </div>
        </div>

        <div style={{position:"relative",maxWidth:420,margin:"0 auto 0.6rem"}}>
          <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="search nations & players…"
            style={{width:"100%",boxSizing:"border-box",padding:"0.45rem 0.7rem",background:card,border:`1px solid ${bord}`,borderRadius:6,color:ink,fontFamily:"inherit",fontSize:"0.8rem",outline:"none"}}/>
          {(nationHits.length>0||playerHits.length>0) && (
            <div style={{position:"absolute",top:"110%",left:0,right:0,background:card2,border:`1px solid ${bord}`,borderRadius:6,zIndex:5,maxHeight:260,overflowY:"auto"}}>
              {nationHits.map(n=>(
                <div key={n.flag} onClick={()=>{setProfile(n.flag);setTab(8);setQuery("");}} style={{padding:"0.4rem 0.7rem",fontSize:"0.77rem",cursor:"pointer",borderBottom:`1px solid ${bord}`,color:ink}}>
                  {fl(n.flag)} {n.name} <span style={{color:dim,fontSize:"0.65rem"}}>· nation</span>
                </div>
              ))}
              {playerHits.map((h,i)=>(
                <div key={i} onClick={()=>{setSelPlayer({p:h.p,flag:h.flag});setTab(4);setQuery("");}} style={{padding:"0.4rem 0.7rem",fontSize:"0.77rem",cursor:"pointer",borderBottom:`1px solid ${bord}`,color:ink}}>
                  {h.p.name} <span style={{color:dim,fontSize:"0.65rem"}}>· {fl(h.flag)} {h.active?"player":"legend"}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{display:"flex",gap:6,justifyContent:"center",marginBottom:"0.5rem",flexWrap:"wrap"}}>
          {!P && <button onClick={startTournament} disabled={animating} style={{padding:"0.5rem 1.1rem",background:animating?card:card2,color:animating?dim:gold,border:`1px solid ${gold}`,borderRadius:6,cursor:animating?"default":"pointer",fontFamily:"inherit",fontSize:"0.84rem"}}>
            {animating ? "⏳ groups playing…" : "▶ Start Tournament — play groups"}
          </button>}
          {P && !animating && <button onClick={playRoundLive} style={{padding:"0.5rem 1.1rem",background:card2,color:gold,border:`1px solid ${gold}`,borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontSize:"0.84rem"}}>
            ▶ Play {nextRoundName}
          </button>}
          {P && !animating && <button onClick={autoFinish} style={{padding:"0.5rem 0.8rem",background:"transparent",color:ink,border:`1px solid ${bord}`,borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontSize:"0.74rem"}}>⏩ auto-finish</button>}
          {animating && <button onClick={()=>{stopAnim(); rr();}} style={{padding:"0.5rem 0.8rem",background:card2,color:ink,border:`1px solid ${bord}`,borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontSize:"0.74rem"}}>⏭ skip animation</button>}
          {!P && <button onClick={()=>setShowTakePicker(v=>!v)} style={{padding:"0.5rem 0.8rem",background:takeover?card2:"transparent",color:takeover?gold:dim,border:`1px solid ${takeover?gold:bord}`,borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontSize:"0.74rem"}}>🎮 {takeover?name(takeover):"take over a nation"}</button>}
          {!P && <button onClick={()=>setSimUntilOpen(v=>!v)} style={{padding:"0.5rem 0.8rem",background:"transparent",color:dim,border:`1px solid ${bord}`,borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontSize:"0.72rem"}}>⏳ sim until…</button>}
          {!P && [1,5,10,25].map(n=>(
            <button key={n} onClick={()=>instantN(n)} disabled={animating} style={{padding:"0.5rem 0.7rem",background:"transparent",color:animating?dim:ink,border:`1px solid ${bord}`,borderRadius:6,cursor:animating?"default":"pointer",fontFamily:"inherit",fontSize:"0.72rem"}}>+{n}</button>
          ))}
          {animating && (
            <button onClick={()=>{const s=speedRef.current>=8?1:speedRef.current*2; speedRef.current=s; setSpeed(s);}} style={{padding:"0.5rem 0.7rem",background:card2,color:gold,border:`1px solid ${bord}`,borderRadius:6,cursor:"pointer",fontFamily:"inherit",fontSize:"0.72rem"}}>×{speed}</button>
          )}
        </div>

        {simUntilOpen && !P && (
          <div style={{maxWidth:440,margin:"0 auto 0.7rem",background:card,border:`1px solid ${gold}`,borderRadius:8,padding:"0.7rem"}}>
            <div style={{fontSize:"0.7rem",color:dim,marginBottom:6}}>Fast-forward history until a moment happens (max 150 years), then stop right on it.</div>
            <div style={{display:"flex",gap:5,flexWrap:"wrap",marginBottom:6}}>
              {[["title","🏆 nation wins title"],["final","🥈 nation reaches final"],["qualify","✅ nation qualifies"],["curse","⛓️ any curse breaks"],["golden","✨ golden generation"],["goat","🐐 new GOAT #1"]].map(([k,l])=>(
                <button key={k} onClick={()=>setSuType(k)} style={{padding:"0.3rem 0.55rem",background:suType===k?card2:"transparent",border:`1px solid ${suType===k?gold:bord}`,borderRadius:6,color:suType===k?gold:dim,fontSize:"0.66rem",cursor:"pointer",fontFamily:"inherit"}}>{l}</button>
              ))}
            </div>
            {["title","final","qualify"].includes(suType) && (
              <select value={suFlag||""} onChange={e=>setSuFlag(e.target.value||null)} style={{width:"100%",padding:"0.4rem",background:card2,color:ink,border:`1px solid ${bord}`,borderRadius:6,fontFamily:"inherit",fontSize:"0.74rem",marginBottom:6}}>
                <option value="">— which nation —</option>
                {[...nations].sort((a,b)=>a.name.localeCompare(b.name)).map(nn=>(<option key={nn.flag} value={nn.flag}>{nn.name}</option>))}
              </select>
            )}
            <button onClick={runSimUntil} disabled={["title","final","qualify"].includes(suType)&&!suFlag} style={{width:"100%",padding:"0.45rem",background:card2,border:`1px solid ${gold}`,borderRadius:6,color:gold,cursor:"pointer",fontFamily:"inherit",fontSize:"0.76rem"}}>▶ run history</button>
          </div>
        )}
        {suResult && (
          <div onClick={()=>setSuResult(null)} style={{maxWidth:440,margin:"0 auto 0.7rem",background:card,border:`1px solid ${gold}`,borderRadius:8,padding:"0.6rem",textAlign:"center",cursor:"pointer"}}>
            <span style={{color:gold,fontSize:"0.78rem"}}>⏳ {suResult.from+1}→{suResult.y}: {suResult.text}</span>
            <span style={{color:dim,fontSize:"0.6rem"}}> (tap to dismiss)</span>
          </div>
        )}
        {showTakePicker && !P && (
          <div style={{maxWidth:420,margin:"0 auto 0.7rem",background:card,border:`1px solid ${gold}`,borderRadius:8,padding:"0.6rem"}}>
            <div style={{fontSize:"0.7rem",color:dim,marginBottom:6}}>Manage ONE nation for the next tournament only — you'll pick the XI and tactics for their knockout matches. Groups play automatically. No effect if you skip your calls.</div>
            <select value={takeover||""} onChange={e=>{setTakeover(e.target.value||null); setShowTakePicker(false);}} style={{width:"100%",padding:"0.45rem",background:card2,color:ink,border:`1px solid ${bord}`,borderRadius:6,fontFamily:"inherit",fontSize:"0.78rem"}}>
              <option value="">— choose your nation —</option>
              {[...nations].sort((a,b)=>a.name.localeCompare(b.name)).map(nn=>(<option key={nn.flag} value={nn.flag}>{nn.name}</option>))}
            </select>
            {takeover && <button onClick={()=>{setTakeover(null);setShowTakePicker(false);}} style={{marginTop:6,background:"none",border:`1px solid ${bord}`,borderRadius:5,color:dim,fontSize:"0.66rem",padding:"0.25rem 0.5rem",cursor:"pointer",fontFamily:"inherit"}}>release control</button>}
          </div>
        )}

        {P && takeover && !myNextMatch && !animating && (
          <div style={{textAlign:"center",marginBottom:"0.6rem",fontSize:"0.68rem",color:dim}}>
            🎮 {fl(takeover)} {name(takeover)} — {(()=>{
              const alive = [...(P.pairs||[]).flat(), ...(P.finalPair||[]), ...(P.semiLosers||[])].includes(takeover);
              return alive ? "awaiting your next round" : "your tournament is over — the world plays on";
            })()}
            <button onClick={()=>setTakeover(null)} style={{marginLeft:8,background:"none",border:`1px solid ${bord}`,borderRadius:5,color:dim,fontSize:"0.6rem",padding:"0.15rem 0.4rem",cursor:"pointer",fontFamily:"inherit"}}>release</button>
          </div>
        )}
        {P && takeover && myNextMatch && !animating && (
          <div style={{maxWidth:560,margin:"0 auto 0.8rem",background:card,border:`1px solid ${gold}`,borderRadius:8,padding:"0.7rem"}}>
            <div style={{color:gold,fontSize:"0.82rem",textAlign:"center"}}>🎮 YOUR {myNextMatch.round} — {fl(takeover)} {name(takeover)} vs {fl(myNextMatch.opp)} {name(myNextMatch.opp)}</div>
            <div style={{fontSize:"0.64rem",color:dim,textAlign:"center",margin:"4px 0 8px"}}>tap 11 players (they're preselected by rating — change who you want) · pick a tactic · then play the round</div>
            {(()=>{
              const sq = [...world.nations[takeover].squad].sort((a,b)=>b.current-a.current);
              if(pickXi.length===0){ setTimeout(()=>setPickXi(bestXI(world.nations[takeover].squad).map(p=>p.id)),0); }
              return (
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(150px,1fr))",gap:4}}>
                  {sq.map(p=>{
                    const on = pickXi.includes(p.id);
                    return (
                      <div key={p.id} onClick={()=>setPickXi(v=>on?v.filter(x=>x!==p.id):(v.length<11?[...v,p.id]:v))}
                        style={{padding:"0.3rem 0.4rem",background:on?card2:"transparent",border:`1px solid ${on?gold:bord}`,borderRadius:5,fontSize:"0.66rem",cursor:"pointer",color:p.injured?accent:ink,opacity:p.injured?0.5:1}}>
                        <span style={{color:dim}}>{p.pos}</span> {p.name.split(" ")[1]} <span style={{color:dim}}>{p.current}</span>{p.injured?" 🚑":""}
                      </div>
                    );
                  })}
                </div>
              );
            })()}
            <div style={{display:"flex",gap:6,justifyContent:"center",marginTop:8}}>
              {[["defend","🛡 defend"],["balanced","⚖ balanced"],["attack","⚔ attack"]].map(([k,l])=>(
                <button key={k} onClick={()=>setTactic(k)} style={{padding:"0.35rem 0.7rem",background:tactic===k?card2:"transparent",border:`1px solid ${tactic===k?gold:bord}`,borderRadius:6,color:tactic===k?gold:dim,fontSize:"0.7rem",cursor:"pointer",fontFamily:"inherit"}}>{l}</button>
              ))}
              <button onClick={confirmMyRound} disabled={pickXi.length!==11} style={{padding:"0.35rem 0.9rem",background:pickXi.length===11?card2:card,border:`1px solid ${pickXi.length===11?gold:bord}`,borderRadius:6,color:pickXi.length===11?gold:dim,fontSize:"0.72rem",cursor:pickXi.length===11?"pointer":"default",fontFamily:"inherit"}}>✓ play with my XI ({pickXi.length}/11)</button>
            </div>
          </div>
        )}

        <div style={{display:"flex",gap:4,marginBottom:"0.9rem",overflowX:"auto",whiteSpace:"nowrap",paddingBottom:4,WebkitOverflowScrolling:"touch"}}>
          <TabBtn i={0} label="📡 Feed"/>
          <TabBtn i={1} label="🏆 Bracket"/>
          <TabBtn i={2} label="📋 Groups"/>
          <TabBtn i={3} label="⚽ Squads"/>
          <TabBtn i={4} label="👟 Scorers"/>
          <TabBtn i={5} label="📖 Chronicle"/>
          <TabBtn i={6} label="🏅 Records"/>
          <TabBtn i={7} label="⚔️ H2H"/>
          <TabBtn i={12} label="🗄 Archive"/>
          <TabBtn i={13} label="🐐 GOAT"/>
          <TabBtn i={14} label="🏆 Ranking"/>
          <TabBtn i={15} label="🕰 Gens"/>
          <TabBtn i={16} label="✈ Quals"/>
          <TabBtn i={9} label="🥇 Champions"/>
          <TabBtn i={10} label="📜 All-Time"/>
          <TabBtn i={11} label="⚡ Power"/>
        </div>

        {favs.length>0 && (
          <div style={{display:"flex",gap:8,justifyContent:"center",flexWrap:"wrap",marginBottom:"0.8rem"}}>
            {favs.map(f=>{
              const last = [...world.results].reverse().find(r=>r.first===f||r.second===f||r.third===f);
              return (
                <div key={f} onClick={()=>{setProfile(f);setTab(8);}} style={{padding:"0.3rem 0.6rem",background:card,border:`1px solid ${gold}`,borderRadius:6,fontSize:"0.7rem",cursor:"pointer",color:ink}}>
                  ⭐ {fl(f)} {name(f)} <span style={{color:dim}}>· {world.nations[f].titles}🏆{last?` · ${last.year}`:""}</span>
                </div>
              );
            })}
          </div>
        )}

        {tab===0 && (
          <div>
            <div style={{display:"flex",gap:6,justifyContent:"center",marginBottom:"0.5rem"}}>
              {[["all","everything"],["ko","knockouts only"],["fav","⭐ my nations"]].map(([k,label])=>(
                <button key={k} onClick={()=>{setFeedFilter(k); feedFilterRef.current=k;}} style={{padding:"0.3rem 0.7rem",background:feedFilter===k?card2:"transparent",border:`1px solid ${feedFilter===k?gold:bord}`,borderRadius:6,color:feedFilter===k?gold:dim,fontSize:"0.68rem",cursor:"pointer",fontFamily:"inherit"}}>{label}</button>
              ))}
            </div>
            {!P && world.frontPages.length>0 && (()=>{
              const fp=world.frontPages[world.frontPages.length-1];
              return (
                <div style={{background:card,border:`1px solid ${gold}`,borderRadius:8,padding:"0.7rem 0.9rem",marginBottom:"0.6rem"}}>
                  <div style={{color:dim,fontSize:"0.58rem",letterSpacing:"0.25em",textAlign:"center"}}>THE LEDGER GAZETTE · {fp.year}</div>
                  {fp.lines.map((l,i)=>(<div key={i} style={{fontSize:i===0?"0.82rem":"0.72rem",color:i===0?ink:dim,marginTop:i===0?6:3}}>{l}</div>))}
                </div>
              );
            })()}
            <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,padding:"0.7rem 1rem",minHeight:300,maxHeight:500,overflowY:"auto",display:"flex",flexDirection:"column-reverse"}}>
              <div>
                {feed.length===0 && <div style={{color:dim,fontSize:"0.8rem",textAlign:"center",padding:"2rem 0"}}>▶ Start Tournament plays the group stage live, then hands YOU the bracket — advance each knockout round yourself.</div>}
                {feed.map((e,i)=><FeedLine key={i} e={e}/>)}
              </div>
            </div>
          </div>
        )}

        {tab===1 && (!bracketSource ? <div style={{color:dim,textAlign:"center",padding:"2rem"}}>No tournament yet.</div> : (
          <div>
            {!P && T && (
              <div style={{textAlign:"center",marginBottom:"0.8rem"}}>
                <div style={{fontSize:"1.05rem",color:gold}}>🏆 <NationLink f={T.champion}/> — {T.year}</div>
                <div style={{fontSize:"0.78rem",color:silver}}>🥈 <NationLink f={T.runnerUp}/> · <span style={{color:bronze}}>🥉 <NationLink f={T.third}/></span></div>
                {T.boot && <div style={{fontSize:"0.72rem",color:dim,marginTop:3}}>👟 {T.boot.name} ({fl(T.boot.flag)}) — {T.boot.goals} goals</div>}
                {(()=>{ const a=world.archive[world.archive.length-1]; return a&&a.playerOfTournament ? <div style={{fontSize:"0.72rem",color:gold,marginTop:2}}>⭐ Player of the Tournament: {a.playerOfTournament.name} ({fl(a.playerOfTournament.flag)})</div> : null; })()}
              </div>
            )}
            {!P && T && (()=>{ const a=world.archive[world.archive.length-1]; return a&&a.teamOfTournament ? (
              <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.7rem"}}>
                <div style={{padding:"0.38rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.76rem"}}>Team of the Tournament</div>
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(150px,1fr))",gap:4,padding:"0.5rem 0.7rem",fontSize:"0.68rem",color:ink}}>
                  {a.teamOfTournament.map((x,i)=>(<div key={i}><span style={{color:dim}}>{x.pos}</span> {fl(x.flag)} {x.name}{x.goals>0?<span style={{color:accent}}> {x.goals}⚽</span>:null}</div>))}
                </div>
              </div>
            ) : null; })()}
            {P && bracketSource.upcoming && (
              <div style={{background:card,border:`1px solid ${gold}`,borderRadius:8,marginBottom:"0.7rem"}}>
                <div style={{padding:"0.42rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem",letterSpacing:"0.1em"}}>UP NEXT — {bracketSource.upcoming.name}</div>
                {bracketSource.upcoming.pairs.map((pr,i)=>pr&&(
                  <div key={i} style={{display:"flex",alignItems:"center",gap:8,padding:"0.34rem 0.6rem",fontSize:"0.78rem",borderBottom:`1px solid ${bord}`}}>
                    <span style={{flex:1,textAlign:"right",color:ink}}><NationLink f={pr[0]}/></span>
                    <span style={{color:dim,minWidth:56,textAlign:"center",fontSize:"0.68rem"}}>vs</span>
                    <span style={{flex:1,color:ink}}><NationLink f={pr[1]}/></span>
                  </div>
                ))}
              </div>
            )}
            <div style={{fontSize:"0.62rem",color:dim,textAlign:"center",marginBottom:6,fontStyle:"italic"}}>click a match for full stats & scorers</div>
            {[...bracketSource.rounds].reverse().map(rd=>(
              <div key={rd.name} style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.65rem"}}>
                <div style={{padding:"0.38rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.78rem",letterSpacing:"0.1em"}}>{rd.name}</div>
                {rd.matches.map((m,i)=><MatchRow key={i} m={m} knockout id={rd.name+i}/>)}
              </div>
            ))}
          </div>
        ))}

        {tab===2 && (()=>{
          const src = P ? P.groupTables : T ? T.groupTables : null;
          if(!src) return <div style={{color:dim,textAlign:"center",padding:"2rem"}}>No tournament yet.</div>;
          return (
            <div>
              <div style={{display:"flex",gap:4,flexWrap:"wrap",justifyContent:"center",marginBottom:"0.6rem"}}>
                {src.map((g,i)=>(
                  <button key={g.group} onClick={()=>setViewGroup(i)} style={{width:30,height:27,background:viewGroup===i?card2:"transparent",border:`1px solid ${viewGroup===i?gold:bord}`,borderRadius:4,color:viewGroup===i?gold:dim,cursor:"pointer",fontFamily:"inherit",fontSize:"0.72rem"}}>{g.group}</button>
                ))}
              </div>
              {(()=>{
                const g=src[viewGroup];
                return (
                  <div>
                    <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.6rem"}}>
                      <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>Group {g.group}</div>
                      <div style={{padding:"0.3rem 0.55rem"}}>
                        <div style={{display:"grid",gridTemplateColumns:"20px minmax(0,1fr) 26px 26px 26px 36px 34px",fontSize:"0.63rem",color:dim,padding:"0.18rem 0"}}>
                          <span>#</span><span>Nation</span><span>W</span><span>D</span><span>L</span><span>GD</span><span>Pts</span>
                        </div>
                        {g.standings.map((s,i)=>(
                          <div key={s.flag} style={{display:"grid",gridTemplateColumns:"20px minmax(0,1fr) 26px 26px 26px 36px 34px",fontSize:"0.74rem",padding:"0.24rem 0",color:i<4?ink:dim,borderLeft:i<4?`2px solid ${gold}`:"2px solid transparent",paddingLeft:4}}>
                            <span>{i+1}</span><span style={{minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}><NationLink f={s.flag} dimmed={i>=4}/></span>
                            <span>{s.W}</span><span>{s.D}</span><span>{s.L}</span>
                            <span>{s.GF-s.GA>0?"+":""}{s.GF-s.GA}</span>
                            <span style={{fontWeight:"bold",color:i<4?gold:dim}}>{s.Pts}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8}}>
                      <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>Matches — click for full detail</div>
                      <div style={{maxHeight:320,overflowY:"auto"}}>
                        {g.matches.length===0 && <div style={{padding:"0.8rem",color:dim,fontSize:"0.7rem",fontStyle:"italic"}}>match-level detail for this stage wasn't carried over the restore — knockouts have it all</div>}
                        {g.matches.map((m,i)=><MatchRow key={i} m={m} id={"g"+g.group+i}/>)}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          );
        })()}

        {tab===3 && (
          <div>
            {selPlayer && <PlayerCard p={selPlayer.p} flag={selPlayer.flag}/>}
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(148px,1fr))",gap:5}}>
              {[...nations].sort((a,b)=>b.rating-a.rating).map(n=>(
                <div key={n.flag} onClick={()=>{setProfile(n.flag);setTab(8);}} style={{padding:"0.42rem 0.55rem",background:card,border:`1px solid ${bord}`,borderRadius:6,fontSize:"0.72rem",cursor:"pointer",color:ink}}>
                  {fl(n.flag)} {n.name}{isFav(n.flag)?" ⭐":""}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab===4 && (
          <div>
            {selPlayer && <PlayerCard p={selPlayer.p||selPlayer} flag={selPlayer.flag}/>}
            <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.7rem"}}>
              <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>All-Time Top Scorers</div>
              {allScorers.map((s,i)=>(
                <div key={i} onClick={()=>s.p&&setSelPlayer({p:s.p,flag:s.flag})} style={{display:"grid",gridTemplateColumns:"26px 1fr 56px 60px 64px",padding:"0.27rem 0.7rem",fontSize:"0.74rem",borderBottom:`1px solid ${bord}`,cursor:s.p?"pointer":"default",color:s.active?ink:dim}}>
                  <span style={{color:dim}}>{i+1}</span>
                  <span>{fl(s.flag)} {s.name}{s.active?"":" (ret.)"}</span>
                  <span style={{color:accent}}>{s.goals} ⚽</span>
                  <span style={{color:dim}}>{s.caps} caps</span>
                  <span style={{color:gold}}>{s.titles>0?s.titles+" 🏆":""}</span>
                </div>
              ))}
            </div>
            <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.7rem"}}>
              <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>⭐ Player of the Tournament history</div>
              {[...world.potyHistory].reverse().slice(0,25).map(b=>(
                <div key={b.year} style={{display:"flex",gap:10,padding:"0.25rem 0.7rem",fontSize:"0.73rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                  <span style={{color:accent,minWidth:38}}>{b.year}</span>
                  <span style={{flex:1}}>{fl(b.flag)} {b.name}</span>
                  <span style={{color:dim}}>{b.goals}⚽</span>
                </div>
              ))}
              {world.potyHistory.length===0 && <div style={{padding:"0.8rem",color:dim,fontSize:"0.74rem"}}>No awards yet.</div>}
            </div>
            <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.7rem"}}>
              <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>🧤 Golden Glove history</div>
              {[...world.gloveHistory].reverse().slice(0,15).map(b=>(
                <div key={b.year} style={{display:"flex",gap:10,padding:"0.24rem 0.7rem",fontSize:"0.72rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                  <span style={{color:accent,minWidth:38}}>{b.year}</span>
                  <span style={{flex:1}}>{fl(b.flag)} {b.name}</span>
                </div>
              ))}
              {world.gloveHistory.length===0 && <div style={{padding:"0.7rem",color:dim,fontSize:"0.72rem"}}>—</div>}
            </div>
            <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.7rem"}}>
              <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>🌱 Best Young Player history</div>
              {[...world.bypHistory].reverse().slice(0,15).map(b=>(
                <div key={b.year} style={{display:"flex",gap:10,padding:"0.24rem 0.7rem",fontSize:"0.72rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                  <span style={{color:accent,minWidth:38}}>{b.year}</span>
                  <span style={{flex:1}}>{fl(b.flag)} {b.name} <span style={{color:dim}}>({b.age})</span></span>
                  <span style={{color:dim}}>{b.goals}⚽</span>
                </div>
              ))}
              {world.bypHistory.length===0 && <div style={{padding:"0.7rem",color:dim,fontSize:"0.72rem"}}>—</div>}
            </div>
            <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8}}>
              <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>Golden Boot history</div>
              {[...world.goldenBoots].reverse().slice(0,25).map(b=>(
                <div key={b.year} style={{display:"flex",gap:10,padding:"0.25rem 0.7rem",fontSize:"0.73rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                  <span style={{color:accent,minWidth:38}}>{b.year}</span>
                  <span style={{flex:1}}>{fl(b.flag)} {b.name}</span>
                  <span style={{color:dim}}>{b.goals} goals</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab===5 && (
          <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8}}>
            <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>📖 The Chronicle</div>
            {world.chronicle.length===0 && <div style={{padding:"1rem",color:dim,fontSize:"0.78rem"}}>History hasn't started yet.</div>}
            {[...world.chronicle].reverse().map((c,i)=>(
              <div key={i} style={{display:"flex",gap:10,padding:"0.29rem 0.7rem",fontSize:c.weight>=3?"0.8rem":"0.73rem",borderBottom:`1px solid ${bord}`,color:c.weight>=2?ink:dim}}>
                <span style={{color:accent,minWidth:38}}>{c.year}</span>
                <span>{c.icon} {c.text}</span>
              </div>
            ))}
          </div>
        )}

        {tab===6 && (
          <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8}}>
            <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>🏅 All-Time Records</div>
            {(()=>{
              const R = world.records;
              const rows = [];
              if(R.biggestUpset) rows.push(["🚨 Biggest shock", `${name(R.biggestUpset.winner)} beat ${name(R.biggestUpset.loser)} (${R.biggestUpset.round}, ${R.biggestUpset.year}) — ${R.biggestUpset.gap} pts apart`]);
              if(R.highestScoring) rows.push(["🎪 Highest-scoring match", `${name(R.highestScoring.a)} ${R.highestScoring.ga}–${R.highestScoring.gb} ${name(R.highestScoring.b)} (${R.highestScoring.year})`]);
              if(R.biggestFinalMargin) rows.push(["💥 Biggest final margin", `${name(R.biggestFinalMargin.a)} ${R.biggestFinalMargin.ga}–${R.biggestFinalMargin.gb} ${name(R.biggestFinalMargin.b)} (${R.biggestFinalMargin.year})`]);
              if(R.bootRecord) rows.push(["👟 Most goals, one tournament", `${R.bootRecord.name} (${fl(R.bootRecord.flag)}) — ${R.bootRecord.goals} in ${R.bootRecord.year}`]);
              if(R.longestDroughtEnded) rows.push(["⏳ Longest drought broken", `${name(R.longestDroughtEnded.flag)} — ${R.longestDroughtEnded.gap} years, ended ${R.longestDroughtEnded.year}`]);
              const droughts = nations.filter(n=>n.lastTitle).map(n=>({n, d:world.year-n.lastTitle})).sort((a,b)=>b.d-a.d).slice(0,3);
              droughts.forEach((x,i)=>rows.push([i===0?"🏜 Longest ACTIVE droughts":"", `${name(x.n.flag)} — ${x.d} years without a title`]));
              const topScorer = allScorers[0];
              if(topScorer) rows.push(["⚽ Most career goals", `${topScorer.name} (${fl(topScorer.flag)}) — ${topScorer.goals}`]);
              if(R.longestUnbeaten) rows.push(["🛡 Longest unbeaten run", `${name(R.longestUnbeaten.flag)} — ${R.longestUnbeaten.len} matches (${R.longestUnbeaten.year})`]);
              if(R.maxTitleStreak && R.maxTitleStreak.len>1) rows.push(["🔁 Most consecutive titles", `${name(R.maxTitleStreak.flag)} — ${R.maxTitleStreak.len} in a row (${R.maxTitleStreak.year})`]);
              if(R.maxKoStreak) rows.push(["📈 Most consecutive QF runs", `${name(R.maxKoStreak.flag)} — ${R.maxKoStreak.len} straight (${R.maxKoStreak.year})`]);
              if(R.mostYearsNo1) rows.push(["👑 Most years ranked #1", `${name(R.mostYearsNo1.flag)} — ${R.mostYearsNo1.years} years`]);
              if(R.mostGoalsOneMatch) rows.push(["🎯 Most goals in one match", `${R.mostGoalsOneMatch.name} (${fl(R.mostGoalsOneMatch.flag)}) — ${R.mostGoalsOneMatch.n} vs ${name(R.mostGoalsOneMatch.vs)} (${R.mostGoalsOneMatch.year})`]);
              if(R.youngestScorer) rows.push(["🌱 Youngest ever scorer", `${R.youngestScorer.name} (${fl(R.youngestScorer.flag)}) — age ${R.youngestScorer.age} (${R.youngestScorer.year})`]);
              if(R.fastestHat) rows.push(["⚡ Fastest hat-trick", `${R.fastestHat.name} (${fl(R.fastestHat.flag)}) — completed by ${R.fastestHat.min}′ (${R.fastestHat.year})`]);
              return rows.map(([k,v],i)=>(
                <div key={i} style={{display:"flex",gap:10,padding:"0.33rem 0.7rem",fontSize:"0.75rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                  <span style={{color:gold,minWidth:190,fontSize:"0.69rem"}}>{k}</span>
                  <span>{v}</span>
                </div>
              ));
            })()}
            {world.results.length===0 && <div style={{padding:"1rem",color:dim,fontSize:"0.78rem"}}>No records yet.</div>}
          </div>
        )}

        {tab===6 && world.greatFinals.length>0 && (
          <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginTop:"0.8rem"}}>
            <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.78rem"}}>🎭 Greatest finals ever — by drama</div>
            {world.greatFinals.slice(0,10).map((f,i)=>(
              <div key={f.year} style={{display:"flex",gap:10,padding:"0.28rem 0.7rem",fontSize:"0.73rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                <span style={{color:dim,minWidth:20}}>{i+1}</span>
                <span onClick={()=>{setArchiveYear(f.year);setTab(12);}} style={{color:accent,minWidth:38,cursor:"pointer"}}>{f.year}</span>
                <span style={{flex:1}}>{fl(f.a)} {f.ga}–{f.gb}{f.pens?" (p)":""} {fl(f.b)} — {name(f.winner)} win</span>
                <span style={{color:gold}}>{f.drama}</span>
              </div>
            ))}
          </div>
        )}

        {tab===7 && (
          <div>
            <div style={{display:"flex",gap:8,justifyContent:"center",marginBottom:"0.7rem",flexWrap:"wrap"}}>
              {[["A",h2hA,setH2hA],["B",h2hB,setH2hB]].map(([label,val,set])=>(
                <select key={label} value={val||""} onChange={e=>set(e.target.value||null)} style={{padding:"0.4rem",background:card,color:ink,border:`1px solid ${bord}`,borderRadius:6,fontFamily:"inherit",fontSize:"0.77rem",maxWidth:180}}>
                  <option value="">— nation {label} —</option>
                  {[...nations].sort((a,b)=>a.name.localeCompare(b.name)).map(n=>(
                    <option key={n.flag} value={n.flag}>{n.name}</option>
                  ))}
                </select>
              ))}
            </div>
            {h2h ? (
              <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8}}>
                <div style={{padding:"0.6rem",textAlign:"center",borderBottom:`1px solid ${bord}`}}>
                  <span style={{color:gold,fontSize:"0.92rem"}}>{fl(h2hA)} {name(h2hA)} {h2h.aWins} — {h2h.bWins} {name(h2hB)} {fl(h2hB)}</span>
                  <div style={{color:dim,fontSize:"0.66rem",marginTop:2}}>finals meetings: {h2h.meetings.length}</div>
                  {h2h.ledger && <div style={{color:ink,fontSize:"0.74rem",marginTop:5}}>
                    ALL matches ever: {h2h.ledger.m} played · <span style={{color:gold}}>{h2h.ledger.aW}W</span> {h2h.ledger.d}D <span style={{color:gold}}>{h2h.ledger.bW}W</span> · goals {h2h.ledger.aG}–{h2h.ledger.bG} · {h2h.ledger.ko} in knockouts
                  </div>}
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",fontSize:"0.75rem"}}>
                  {[world.nations[h2hA],world.nations[h2hB]].map((n,i)=>(
                    <div key={i} style={{padding:"0.5rem 0.8rem",borderRight:i===0?`1px solid ${bord}`:"none",color:ink}}>
                      <div><span style={{color:gold}}>🥇 {n.titles}</span> <span style={{color:silver}}>🥈 {n.finals-n.titles}</span> <span style={{color:bronze}}>🥉 {n.podiums-n.finals}</span></div>
                      <div style={{color:dim,marginTop:3}}>{n.podiums} total podiums</div>
                      <div style={{color:dim,marginTop:4}}>power {Math.round(n.rating+n.momentum*50)}</div>
                    </div>
                  ))}
                </div>
                {h2h.meetings.length>0 && (
                  <div style={{borderTop:`1px solid ${bord}`}}>
                    {h2h.meetings.map(m=>(
                      <div key={m.year} style={{display:"flex",gap:10,padding:"0.27rem 0.8rem",fontSize:"0.72rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                        <span style={{color:accent,minWidth:38}}>{m.year}</span>
                        <span>{name(m.winner)} beat {name(m.loser)} {Math.max(m.ga,m.gb)}–{Math.min(m.ga,m.gb)}{m.pens?" (p)":""} in the final</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : <div style={{color:dim,fontSize:"0.77rem",textAlign:"center"}}>Pick two nations to compare their entire history.</div>}
            {topRivalries.length>0 && (
              <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginTop:"0.8rem"}}>
                <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.78rem"}}>🔥 Fiercest rivalries — most knockout meetings ever</div>
                {topRivalries.map(([k,v])=>{
                  const [fa,fb]=k.split("|");
                  return (
                    <div key={k} onClick={()=>{setH2hA(fa);setH2hB(fb);}} style={{display:"flex",gap:10,padding:"0.28rem 0.7rem",fontSize:"0.73rem",borderBottom:`1px solid ${bord}`,cursor:"pointer",color:ink}}>
                      <span style={{flex:1}}>{fl(fa)} {name(fa)} vs {fl(fb)} {name(fb)}</span>
                      <span style={{color:accent}}>{v.ko} KO clashes</span>
                      <span style={{color:dim}}>{v.m} total</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab===12 && (
          <div>
            <div style={{display:"flex",gap:4,flexWrap:"wrap",justifyContent:"center",marginBottom:"0.7rem",maxHeight:110,overflowY:"auto"}}>
              {[...world.archive].reverse().map(a=>(
                <button key={a.year} onClick={()=>{setArchiveYear(a.year); setOpenMatch(null);}} style={{padding:"0.28rem 0.5rem",background:archiveYear===a.year?card2:"transparent",border:`1px solid ${archiveYear===a.year?gold:bord}`,borderRadius:4,color:archiveYear===a.year?gold:dim,cursor:"pointer",fontFamily:"inherit",fontSize:"0.68rem"}}>{a.year}</button>
              ))}
            </div>
            <div style={{textAlign:"center",marginBottom:"0.6rem"}}>
              <button onClick={()=>{
                const L=[];
                L.push("THE LEDGER — COMPLETE ALMANAC ("+START_YEAR+"–"+world.year+")");
                L.push("=".repeat(50));
                L.push(""); L.push("ROLL OF CHAMPIONS");
                world.results.forEach(r=>L.push(r.year+"  1. "+name(r.first)+"   2. "+name(r.second)+"   3. "+name(r.third)+(r.boot?"   Boot: "+r.boot.name+" ("+r.boot.goals+")":"")));
                L.push(""); L.push("ALL-TIME TABLE (gold/silver/bronze/total)");
                allTime.forEach((nn,i)=>L.push((i+1)+". "+nn.name+"  "+nn.titles+"/"+(nn.finals-nn.titles)+"/"+(nn.podiums-nn.finals)+"/"+nn.podiums));
                L.push(""); L.push("GOAT TOP 50 (legacy)");
                const act=nations.flatMap(x=>x.squad.map(p=>({name:p.name,flag:x.flag,legacy:legacyScore(p)})));
                [...act,...world.legends.map(l=>({name:l.name,flag:l.flag,legacy:l.legacy}))].sort((a,b)=>b.legacy-a.legacy).slice(0,50).forEach((p,i)=>L.push((i+1)+". "+p.name+" ("+name(p.flag)+") — "+p.legacy));
                L.push(""); L.push("HALL OF FAME");
                world.hof.forEach(h=>L.push(h.inducted+"  "+h.name+" ("+name(h.flag)+") legacy "+h.legacy));
                L.push(""); L.push("THE CHRONICLE");
                world.chronicle.forEach(c=>L.push(c.year+"  "+c.icon+" "+c.text));
                shipFile("the-ledger-almanac-"+world.year+".txt", L.join("\n"), "text/plain", {compress:false});
              }} style={{padding:"0.4rem 0.9rem",background:card2,border:`1px solid ${gold}`,borderRadius:6,color:gold,cursor:"pointer",fontFamily:"inherit",fontSize:"0.72rem"}}>📖 download the complete almanac (.txt)</button>
              <button onClick={doExportSave} style={{marginLeft:6,padding:"0.4rem 0.9rem",background:card2,border:`1px solid ${gold}`,borderRadius:6,color:gold,cursor:"pointer",fontFamily:"inherit",fontSize:"0.72rem"}}>⬇ universe save file (.json)</button>
              <button onClick={()=>fileRef.current&&fileRef.current.click()} style={{marginLeft:6,padding:"0.4rem 0.9rem",background:"transparent",border:`1px solid ${bord}`,borderRadius:6,color:ink,cursor:"pointer",fontFamily:"inherit",fontSize:"0.72rem"}}>⬆ load save file</button>

            </div>
            {!arch && <div style={{color:dim,fontSize:"0.77rem",textAlign:"center"}}>Every tournament ever played is preserved here — pick a year. Knockout rounds & stats are kept forever; full group match lists for the last 12 editions.</div>}
            {arch && (
              <div>
                <div style={{textAlign:"center",marginBottom:"0.7rem"}}>
                  <div style={{fontSize:"1rem",color:gold}}>🏆 <NationLink f={arch.champion}/> — {arch.year}</div>
                  <div style={{fontSize:"0.76rem",color:silver}}>🥈 <NationLink f={arch.runnerUp}/> · <span style={{color:bronze}}>🥉 <NationLink f={arch.third}/></span></div>
                  {arch.boot && <div style={{fontSize:"0.7rem",color:dim,marginTop:2}}>👟 {arch.boot.name} — {arch.boot.goals} goals</div>}
                  {arch.playerOfTournament && <div style={{fontSize:"0.7rem",color:gold,marginTop:2}}>⭐ PotT: {arch.playerOfTournament.name} ({fl(arch.playerOfTournament.flag)})</div>}
                  {arch.host && <div style={{fontSize:"0.66rem",color:dim,marginTop:2}}>🏟 hosted by {fl(arch.host)} {name(arch.host)}</div>}
                  {arch.qualified && (()=>{
                    const byConf={};
                    arch.qualified.forEach(f=>{const c=CONFED_OF[f]||"?";(byConf[c]=byConf[c]||[]).push(f);});
                    return (
                      <div style={{margin:"0.4rem auto 0",maxWidth:460,fontSize:"0.66rem",color:dim}}>
                        <div style={{color:dim,fontSize:"0.58rem",letterSpacing:"0.15em"}}>THE 64</div>
                        {Object.keys(byConf).map(c=>(<div key={c} style={{marginTop:1}}>{byConf[c].map(f=>fl(f)).join(" ")}</div>))}
                        {arch.qualMisses && arch.qualMisses.length>0 && (
                          <div style={{color:accent,marginTop:3}}>🚫 missed: {arch.qualMisses.map(m=>fl(m.flag)+" (#"+m.rank+")").join("  ")}</div>
                        )}
                        {arch.qualTables && (
                          <button onClick={()=>setArchQualOpen(v=>!v)} style={{marginTop:4,background:"none",border:`1px solid ${bord}`,borderRadius:5,color:dim,fontSize:"0.6rem",padding:"0.2rem 0.5rem",cursor:"pointer",fontFamily:"inherit"}}>{archQualOpen?"hide":"view"} full qualification tables</button>
                        )}
                      </div>
                    );
                  })()}
                  {archQualOpen && arch.qualTables && (
                    <div style={{margin:"0.5rem auto 0",maxWidth:460,textAlign:"left"}}>
                      <div style={{display:"flex",gap:4,justifyContent:"center",flexWrap:"wrap",marginBottom:5}}>
                        {Object.keys(arch.qualTables).map(c=>(
                          <button key={c} onClick={()=>setQualConf(c)} style={{padding:"0.25rem 0.5rem",background:qualConf===c?card2:"transparent",border:`1px solid ${qualConf===c?gold:bord}`,borderRadius:5,color:qualConf===c?gold:dim,fontSize:"0.62rem",cursor:"pointer",fontFamily:"inherit"}}>{CONFEDS[c]?CONFEDS[c].name:c}</button>
                        ))}
                      </div>
                      <QualTable rows={arch.qualTables[qualConf]||[]}/>
                    </div>
                  )}
                  {(()=>{ const fp=world.frontPages.find(f=>f.year===arch.year); return fp?(
                    <div style={{margin:"0.5rem auto 0",maxWidth:420,textAlign:"left",background:card2,border:`1px solid ${bord}`,borderRadius:6,padding:"0.5rem 0.7rem"}}>
                      {fp.lines.map((l,i)=>(<div key={i} style={{fontSize:"0.66rem",color:i===0?ink:dim,marginTop:i===0?0:2}}>{l}</div>))}
                    </div>):null; })()}
                </div>
                {arch.teamOfTournament && (
                  <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.6rem"}}>
                    <div style={{padding:"0.36rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.74rem"}}>Team of the Tournament</div>
                    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(150px,1fr))",gap:4,padding:"0.5rem 0.7rem",fontSize:"0.66rem",color:ink}}>
                      {arch.teamOfTournament.map((x,i)=>(<div key={i}><span style={{color:dim}}>{x.pos}</span> {fl(x.flag)} {x.name}{x.goals>0?<span style={{color:accent}}> {x.goals}⚽</span>:null}</div>))}
                    </div>
                  </div>
                )}
                {[...arch.rounds].reverse().map(rd=>(
                  <div key={rd.name} style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.6rem"}}>
                    <div style={{padding:"0.36rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.76rem",letterSpacing:"0.1em"}}>{rd.name}</div>
                    {rd.matches.map((m,i)=><MatchRow key={i} m={m} knockout id={"arch"+arch.year+rd.name+i}/>)}
                  </div>
                ))}
                <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.6rem"}}>
                  <div style={{padding:"0.36rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.76rem"}}>Group standings</div>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))",gap:8,padding:"0.6rem"}}>
                    {arch.groupStandings.map(g=>(
                      <div key={g.group} style={{fontSize:"0.68rem"}}>
                        <div style={{color:gold,marginBottom:2}}>Group {g.group}</div>
                        {g.standings.slice(0,4).map((s,i)=>(
                          <div key={s.flag} style={{color:ink}}>{i+1}. {fl(s.flag)} {name(s.flag)} — {s.Pts}pts</div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
                {!arch.groupMatches && <div style={{color:dim,fontSize:"0.66rem",textAlign:"center",fontStyle:"italic"}}>full group match lists are pruned after 12 editions — knockouts live forever</div>}
              </div>
            )}
          </div>
        )}

        {tab===8 && profileData && (()=>{
          const {n, titles, finals, bronzes, legends, drought} = profileData;
          return (
            <div>
              <div style={{background:card,border:`1px solid ${gold}`,borderRadius:8,padding:"0.9rem",marginBottom:"0.7rem"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <div style={{fontSize:"1.15rem",color:gold}}>{fl(n.flag)} {n.name}</div>
                  <button onClick={()=>toggleFav(n.flag)} style={{background:"none",border:`1px solid ${isFav(n.flag)?gold:bord}`,borderRadius:6,color:isFav(n.flag)?gold:dim,cursor:"pointer",padding:"0.3rem 0.6rem",fontFamily:"inherit",fontSize:"0.72rem"}}>{isFav(n.flag)?"⭐ following":"☆ follow"}</button>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8,fontSize:"0.8rem",marginTop:"0.7rem",color:ink}}>
                  <div><div style={{color:dim,fontSize:"0.6rem"}}>🥇 GOLD</div><span style={{color:gold}}>{n.titles}</span></div>
                  <div><div style={{color:dim,fontSize:"0.6rem"}}>🥈 SILVER</div><span style={{color:silver}}>{n.finals-n.titles}</span></div>
                  <div><div style={{color:dim,fontSize:"0.6rem"}}>🥉 BRONZE</div><span style={{color:bronze}}>{n.podiums-n.finals}</span></div>
                  <div><div style={{color:dim,fontSize:"0.6rem"}}>TOTAL PODIUMS</div>{n.podiums}</div>
                </div>
                <div style={{display:"flex",gap:14,marginTop:"0.55rem",fontSize:"0.74rem",color:ink,alignItems:"center"}}>
                  <span><span style={{color:dim,fontSize:"0.6rem"}}>POWER </span>{Math.round(n.rating+n.momentum*50)} {n.momentum>0.15?"🔥":n.momentum<-0.1?"📉":""}</span>
                  {n.history.length>1 && (()=>{
                    const hs=n.history, min=Math.min(...hs.map(h=>h.r)), max=Math.max(...hs.map(h=>h.r));
                    const W=120,H=26;
                    const pts=hs.map((h,i)=>`${(i/(hs.length-1))*W},${H-((h.r-min)/Math.max(1,max-min))*H}`).join(" ");
                    return <svg width={W} height={H} style={{overflow:"visible"}}><polyline points={pts} fill="none" stroke={gold} strokeWidth="1.5"/></svg>;
                  })()}
                  {n.history.length>1 && <span style={{color:dim,fontSize:"0.58rem"}}>rating trend</span>}
                </div>
                <div style={{marginTop:"0.55rem",fontSize:"0.7rem",color:dim}}>
                  {CONFED_OF[n.flag]?<span>{CONFEDS[CONFED_OF[n.flag]].name} · <span style={{color:green}}>{n.contTitles||0}× {CONFEDS[CONFED_OF[n.flag]].cup}</span></span>:null}
                  {n.manager && <span> · 🧠 {n.manager.name} (since {n.manager.since}{n.manager.titles?`, ${n.manager.titles}🏆`:""})</span>}
                </div>
                {(n.bigWin||n.badLoss) && <div style={{marginTop:"0.35rem",fontSize:"0.66rem",color:dim}}>
                  {n.bigWin && <span>Biggest win: {n.bigWin.forG}–{n.bigWin.agG} vs {name(n.bigWin.opp)} ({n.bigWin.year})</span>}
                  {n.bigWin&&n.badLoss?" · ":""}
                  {n.badLoss && <span>Worst defeat: {n.badLoss.forG}–{n.badLoss.agG} vs {name(n.badLoss.opp)} ({n.badLoss.year})</span>}
                </div>}
                {world.curses[n.flag] && <div style={{marginTop:"0.5rem",fontSize:"0.7rem",color:accent}}>🃏 CURSED — {world.curses[n.flag].count} consecutive final defeats and counting</div>}
                {(n.unbeatenRun||0)>=10 && <div style={{marginTop:"0.4rem",fontSize:"0.68rem",color:green}}>🛡 currently {n.unbeatenRun} matches unbeaten</div>}
                {drought!==null && drought>15 && <div style={{marginTop:"0.5rem",fontSize:"0.7rem",color:accent}}>🏜 {drought} years since their last title</div>}
                {n.lastTitle===null && n.podiums>0 && <div style={{marginTop:"0.5rem",fontSize:"0.7rem",color:dim}}>Still waiting for a first title.</div>}
              </div>
              {titles.length>0 && <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.7rem",padding:"0.5rem 0.8rem",fontSize:"0.74rem",color:ink}}><span style={{color:gold}}>🏆 Titles:</span> {titles.join(", ")}</div>}
              {bronzes.length>0 && <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.7rem",padding:"0.5rem 0.8rem",fontSize:"0.74rem",color:ink}}><span style={{color:bronze}}>🥉 Third places:</span> {bronzes.join(", ")}</div>}
              {finals.length>0 && (
                <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.7rem"}}>
                  <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.77rem"}}>Finals history</div>
                  {finals.map(f=>(
                    <div key={f.year} style={{display:"flex",gap:10,padding:"0.25rem 0.7rem",fontSize:"0.72rem",borderBottom:`1px solid ${bord}`,color:f.winner===n.flag?ink:dim}}>
                      <span style={{color:accent,minWidth:38}}>{f.year}</span>
                      <span>{f.winner===n.flag?"WON":"lost"} vs {name(f.winner===n.flag?f.loser:f.winner)} {Math.max(f.ga,f.gb)}–{Math.min(f.ga,f.gb)}{f.pens?" (p)":""}</span>
                    </div>
                  ))}
                </div>
              )}
              {legends.length>0 && (
                <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.7rem"}}>
                  <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.77rem"}}>National legends</div>
                  {legends.map((l,i)=>(
                    <div key={i} style={{display:"flex",gap:10,padding:"0.27rem 0.7rem",fontSize:"0.72rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                      <span style={{flex:1}}>{l.name} {l.gem?"💎":""}</span>
                      <span style={{color:accent}}>{l.goals}⚽</span>
                      <span style={{color:gold}}>{l.titles>0?l.titles+"🏆":""}</span>
                      <span style={{color:dim}}>{l.debut}–{l.retired}</span>
                    </div>
                  ))}
                </div>
              )}
              {(()=>{
                const poolP = [
                  ...n.squad.map(p=>({name:p.name,pos:p.pos,legacy:legacyScore(p),active:true})),
                  ...world.legends.filter(l=>l.flag===n.flag).map(l=>({name:l.name,pos:l.pos||"MF",legacy:l.legacy,active:false})),
                ];
                const pick=(pos,k)=>poolP.filter(x=>x.pos===pos).sort((a,b)=>b.legacy-a.legacy).slice(0,k);
                const xi=[...pick("GK",1),...pick("DF",4),...pick("MF",4),...pick("FW",2)];
                return xi.length>=6 ? (
                  <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.7rem"}}>
                    <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.77rem"}}>All-time national XI</div>
                    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(160px,1fr))",gap:4,padding:"0.5rem 0.7rem",fontSize:"0.68rem",color:ink}}>
                      {xi.map((x,i)=>(<div key={i}><span style={{color:dim}}>{x.pos}</span> {x.name}{x.active?" ·":""} <span style={{color:dim}}>{x.legacy}</span></div>))}
                    </div>
                  </div>
                ) : null;
              })()}
              <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8}}>
                <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.77rem"}}>Current squad</div>
                {[...n.squad].sort((a,b)=>b.current-a.current).map(p=>(
                  <div key={p.id} onClick={()=>{setSelPlayer({p,flag:n.flag});setTab(4);}} style={{display:"grid",gridTemplateColumns:"34px 1fr 38px 58px 44px 38px",padding:"0.27rem 0.7rem",fontSize:"0.72rem",borderBottom:`1px solid ${bord}`,cursor:"pointer",color:ink}}>
                    <span style={{color:dim}}>{p.pos}</span>
                    <span>{p.name} {p.gem?"💎":""}</span>
                    <span>{p.current}</span>
                    <span style={{color:dim}}>{p.age} {traj(p)}</span>
                    <span style={{color:dim}}>{p.goals}⚽</span>
                    <span style={{color:gold}}>{p.titles>0?p.titles+"🏆":""}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}


        {tab===13 && (()=>{
          const act = nations.flatMap(n=>n.squad.map(p=>({p, name:p.name, flag:n.flag, pos:p.pos, legacy:legacyScore(p), goals:p.goals, titles:p.titles, poty:p.poty||0, active:true})));
          const rets = world.legends.map(l=>({name:l.name, flag:l.flag, pos:l.pos||"?", legacy:l.legacy, goals:l.goals, titles:l.titles, poty:l.poty||0, active:false}));
          const rankAll = [...act, ...rets].sort((a,b)=>b.legacy-a.legacy).slice(0,40);
          return (
            <div>
              <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.8rem"}}>
                <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>🐐 All-Time Legacy Ranking <span style={{color:dim,fontSize:"0.6rem"}}>· goals×3 + titles×30 + PotT×20 + ToT×6 + continental×8 + caps×0.15 · active players in white can still climb</span></div>
                {rankAll.map((s,i)=>(
                  <div key={i} onClick={()=>s.p&&setSelPlayer({p:s.p,flag:s.flag})} style={{display:"grid",gridTemplateColumns:"26px minmax(0,1fr) 52px 44px 40px 40px",padding:"0.27rem 0.7rem",fontSize:"0.74rem",borderBottom:`1px solid ${bord}`,cursor:s.p?"pointer":"default",color:s.active?ink:dim}}>
                    <span style={{color:i===0?gold:dim}}>{i===0?"👑":i+1}</span>
                    <span style={{minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{fl(s.flag)} {s.name}{s.active?"":" (ret.)"}</span>
                    <span style={{color:gold,fontWeight:"bold"}}>{s.legacy}</span>
                    <span style={{color:accent}}>{s.goals}⚽</span>
                    <span style={{color:gold}}>{s.titles}🏆</span>
                    <span style={{color:dim}}>{s.poty}⭐</span>
                  </div>
                ))}
              </div>
              <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.8rem"}}>
                <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.78rem"}}>🎖 Hall of Fame</div>
                {world.hof.length===0 && <div style={{padding:"0.8rem",color:dim,fontSize:"0.74rem"}}>No inductees yet — immortality is earned.</div>}
                {[...world.hof].reverse().slice(0,30).map((h,i)=>(
                  <div key={i} style={{display:"flex",gap:10,padding:"0.26rem 0.7rem",fontSize:"0.72rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                    <span style={{color:accent,minWidth:38}}>{h.inducted}</span>
                    <span style={{flex:1}}>{fl(h.flag)} {h.name} {h.gem?"💎":""}</span>
                    <span style={{color:gold}}>{h.legacy}</span>
                  </div>
                ))}
              </div>
              <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.8rem"}}>
                <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.78rem"}}>⚖ Compare any two players</div>
                <div style={{display:"flex",gap:8,justifyContent:"center",padding:"0.6rem",flexWrap:"wrap"}}>
                  {[[cmpA,setCmpA,"A"],[cmpB,setCmpB,"B"]].map(([val,set,lab])=>(
                    <select key={lab} value={val!=null?val:""} onChange={e=>set(e.target.value===""?null:Number(e.target.value))} style={{padding:"0.4rem",background:card2,color:ink,border:`1px solid ${bord}`,borderRadius:6,fontFamily:"inherit",fontSize:"0.72rem",maxWidth:200}}>
                      <option value="">— player {lab} —</option>
                      {rankAll.slice(0,100).map((s,i)=>(<option key={i} value={i}>{s.name} ({s.legacy})</option>))}
                    </select>
                  ))}
                </div>
                {cmpA!=null && cmpB!=null && (()=>{
                  const pa=rankAll[cmpA], pb=rankAll[cmpB];
                  if(!pa||!pb) return null;
                  const row=(label,va,vb)=>(
                    <div style={{display:"grid",gridTemplateColumns:"1fr 90px 1fr",fontSize:"0.72rem",padding:"0.2rem 0.8rem",color:ink}}>
                      <span style={{textAlign:"right",color:va>=vb?gold:dim}}>{va}</span>
                      <span style={{textAlign:"center",color:dim,fontSize:"0.62rem"}}>{label}</span>
                      <span style={{color:vb>=va?gold:dim}}>{vb}</span>
                    </div>
                  );
                  return (
                    <div style={{paddingBottom:"0.6rem"}}>
                      <div style={{display:"grid",gridTemplateColumns:"1fr 90px 1fr",fontSize:"0.76rem",padding:"0.3rem 0.8rem",color:gold}}>
                        <span style={{textAlign:"right"}}>{fl(pa.flag)} {pa.name}</span><span/><span>{fl(pb.flag)} {pb.name}</span>
                      </div>
                      {row("LEGACY",pa.legacy,pb.legacy)}
                      {row("GOALS",pa.goals,pb.goals)}
                      {row("TITLES",pa.titles,pb.titles)}
                      {row("PotT",pa.poty,pb.poty)}
                    </div>
                  );
                })()}
              </div>
              {world.managerLegends.length>0 && (
                <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8}}>
                  <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.78rem"}}>🧠 Legendary managers</div>
                  {[...world.managerLegends].sort((a,b)=>(b.titles*2+b.contTitles)-(a.titles*2+a.contTitles)).slice(0,15).map((m,i)=>(
                    <div key={i} style={{display:"flex",gap:10,padding:"0.26rem 0.7rem",fontSize:"0.72rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                      <span style={{flex:1}}>{m.name} ({fl(m.flag)})</span>
                      <span style={{color:gold}}>{m.titles}🏆</span>
                      <span style={{color:green}}>{m.contTitles}🌍</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}
        {tab===9 && (
          <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8}}>
            <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>Roll of Champions</div>
            {world.results.length===0 && <div style={{padding:"1rem",color:dim,fontSize:"0.78rem"}}>Nothing yet.</div>}
            {[...world.results].reverse().map(r=>(
              <div key={r.year} style={{display:"flex",gap:10,padding:"0.28rem 0.7rem",fontSize:"0.74rem",borderBottom:`1px solid ${bord}`}}>
                <span onClick={()=>{setArchiveYear(r.year);setTab(12);}} style={{color:accent,minWidth:38,cursor:"pointer",textDecoration:"underline",textDecorationColor:"#5a4a33"}}>{r.year}</span>
                <span style={{color:gold,flex:1}}><NationLink f={r.first}/></span>
                <span style={{color:silver,flex:1}}><NationLink f={r.second}/></span>
                <span style={{color:bronze,flex:1}}><NationLink f={r.third}/></span>
              </div>
            ))}
          </div>
        )}

        {tab===10 && (
          <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8}}>
            <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>All-Time Table</div>
            <div style={{display:"grid",gridTemplateColumns:"24px minmax(0,1fr) 38px 38px 38px 44px",padding:"0.22rem 0.7rem",fontSize:"0.62rem",color:dim}}>
              <span>#</span><span>Nation</span><span>🥇</span><span>🥈</span><span>🥉</span><span>TOT</span>
            </div>
            {allTime.slice(0,50).map((n,i)=>(
              <div key={n.flag} style={{display:"grid",gridTemplateColumns:"24px minmax(0,1fr) 38px 38px 38px 44px",padding:"0.27rem 0.7rem",fontSize:"0.74rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                <span style={{color:dim}}>{i+1}</span>
                <span style={{minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}><NationLink f={n.flag}/>{isFav(n.flag)?" ⭐":""}</span>
                <span style={{color:gold}}>{n.titles}</span>
                <span style={{color:silver}}>{n.finals-n.titles}</span>
                <span style={{color:bronze}}>{n.podiums-n.finals}</span>
                <span style={{color:dim}}>{n.podiums}</span>
              </div>
            ))}
            {allTime.length===0 && <div style={{padding:"1rem",color:dim,fontSize:"0.78rem"}}>No podiums yet.</div>}
          </div>
        )}

        {tab===14 && (
          <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8}}>
            <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>🏆 Official World Ranking <span style={{color:dim,fontSize:"0.6rem"}}>· results of the last 8 tournaments, recency-weighted · this is reputation — Live Power is reality</span></div>
            {world.officialRank.length===0 && <div style={{padding:"1rem",color:dim,fontSize:"0.76rem"}}>No ranking until a tournament is played.</div>}
            {world.officialRank.slice(0,40).map(r=>(
              <div key={r.flag} style={{display:"grid",gridTemplateColumns:"26px minmax(0,1fr) 56px 40px",padding:"0.27rem 0.7rem",fontSize:"0.74rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                <span style={{color:r.pos===1?gold:dim}}>{r.pos}</span>
                <span style={{minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}><NationLink f={r.flag}/>{isFav(r.flag)?" ⭐":""}</span>
                <span style={{color:dim}}>{r.pts}</span>
                <span style={{color:r.move>0?green:r.move<0?accent:dim,fontSize:"0.68rem"}}>{r.move>0?"▲"+r.move:r.move<0?"▼"+(-r.move):"—"}</span>
              </div>
            ))}
          </div>
        )}

        {tab===15 && (
          <div>
            {world.genReviews.length===0 && <div style={{color:dim,fontSize:"0.77rem",textAlign:"center",padding:"2rem"}}>The first generation closes in 1924. History needs time.</div>}
            {[...world.genReviews].reverse().map(g=>(
              <div key={g.genNo} style={{background:card,border:`1px solid ${bord}`,borderRadius:8,marginBottom:"0.8rem"}}>
                <div style={{padding:"0.45rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.82rem"}}>Generation {g.genNo} · {g.start}–{g.end}</div>
                <div style={{padding:"0.55rem 0.8rem",fontSize:"0.74rem",color:ink}}>
                  <div>👑 Nation of the generation: <NationLink f={g.topNation}/></div>
                  {g.bestPlayer && <div style={{marginTop:4}}>⭐ Player of the generation: {fl(g.bestPlayer.flag)} {g.bestPlayer.name} ({g.bestPlayer.awards}× PotT)</div>}
                  {g.definingFinal && <div style={{marginTop:4}}>🎭 Defining final: <span onClick={()=>{setArchiveYear(g.definingFinal.year);setTab(12);}} style={{color:accent,cursor:"pointer"}}>{g.definingFinal.year}</span> — {fl(g.definingFinal.a)} {g.definingFinal.ga}–{g.definingFinal.gb}{g.definingFinal.pens?" (p)":""} {fl(g.definingFinal.b)}</div>}
                  <div style={{marginTop:6,color:dim,fontSize:"0.68rem"}}>THE BIG 10 OF THE ERA</div>
                  <div style={{display:"flex",gap:6,flexWrap:"wrap",marginTop:3}}>
                    {g.big10.map((f,i)=>(<span key={f} style={{fontSize:"0.72rem",color:i===0?gold:ink}}>{i+1}.{fl(f)}</span>))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab===16 && (()=>{
          const src = P ? {tables:P.qualTables, host:P.host, year:P.year}
                        : world.archive.length ? {tables:world.archive[world.archive.length-1].qualTables, host:world.archive[world.archive.length-1].host, year:world.archive[world.archive.length-1].year}
                        : null;
          if(!src || !src.tables) return <div style={{color:dim,textAlign:"center",padding:"2rem",fontSize:"0.78rem"}}>Qualification tables appear once the reformed era begins — play a tournament.</div>;
          return (
            <div>
              <div style={{textAlign:"center",fontSize:"0.72rem",color:dim,marginBottom:"0.5rem"}}>Qualification campaign · {src.year} · 🏟 {fl(src.host)} {name(src.host)} qualified automatically as hosts</div>
              <div style={{display:"flex",gap:5,justifyContent:"center",flexWrap:"wrap",marginBottom:"0.6rem"}}>
                {Object.keys(src.tables).map(c=>(
                  <button key={c} onClick={()=>setQualConf(c)} style={{padding:"0.32rem 0.6rem",background:qualConf===c?card2:"transparent",border:`1px solid ${qualConf===c?gold:bord}`,borderRadius:6,color:qualConf===c?gold:dim,fontSize:"0.68rem",cursor:"pointer",fontFamily:"inherit"}}>{CONFEDS[c]?CONFEDS[c].name:c}</button>
                ))}
              </div>
              <QualTable rows={src.tables[qualConf]||[]}/>
            </div>
          );
        })()}

        {tab===11 && (
          <div style={{background:card,border:`1px solid ${bord}`,borderRadius:8}}>
            <div style={{padding:"0.4rem 0.7rem",borderBottom:`1px solid ${bord}`,color:gold,fontSize:"0.8rem"}}>Live Power — the engine's current internal state</div>
            {power.slice(0,30).map((n,i)=>{
              const mom = n.momentum>0.25?"🔥":n.momentum>0.08?"📈":n.momentum<-0.08?"📉":"·";
              return (
                <div key={n.flag} style={{display:"grid",gridTemplateColumns:"24px 1fr 58px 32px",padding:"0.27rem 0.7rem",fontSize:"0.74rem",borderBottom:`1px solid ${bord}`,color:ink}}>
                  <span style={{color:dim}}>{i+1}</span>
                  <span style={{minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}><NationLink f={n.flag}/>{isFav(n.flag)?" ⭐":""}</span>
                  <span style={{color:dim}}>{Math.round(n.rating+n.momentum*50)}</span>
                  <span>{mom}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

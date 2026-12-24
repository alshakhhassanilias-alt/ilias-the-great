/* Names, nations and confederations. */
const START_YEAR = 1900;

/* ---------- name pools (8 regions) ---------- */
const POOLS = {
  latin: {
    first: ["Diego","Mateo","Rafael","Bruno","Tadeo","Gabriel","Lucas","Enzo","Nicolas","Santiago","Emiliano","Joaquin","Alvaro","Marcos","Sergio","Andres","Felipe","Renato","Cesar","Hernan","Pablo","Facundo","Gustavo","Valerio","Leandro","Ricardo","Javier","Thiago","Ramiro","Esteban","Julian","Ignacio","Matias","Lorenzo","Damian","Rodrigo","Adrian","Hugo","Raul","Ivo","Martin","Claudio","Dario","Fabio","Victor","Marcelo","Tomas","Xavier","Cristian","Edgar"],
    last: ["Silva","Costa","Herrera","Rodriguez","Fernandez","Almeida","Torres","Cabrera","Vidal","Munoz","Moreno","Castillo","Rojas","Vargas","Mendoza","Delgado","Navarro","Rios","Campos","Duarte","Salazar","Pereira","Sosa","Quintero","Ibarra","Gomez","Lopez","Aguirre","Pacheco","Ferreira","Barbosa","Moretti","Ponce","Escobar","Valdez","Miranda","Ortega","Acosta","Figueroa","Benitez","Cardozo","Rossi","Conti","Peralta","Zapata","Molina","Bravo","Santos","Correa","Luna"],
  },
  anglo: {
    first: ["Jack","Harry","Tom","James","Oliver","George","Charlie","Leo","Noah","Ethan","Callum","Owen","Rhys","Declan","Liam","Connor","Mason","Alfie","Reece","Kieran","Cody","Brandon","Tyler","Dylan","Aidan","William","Henry","Arthur","Alex","Ben","Sam","Lewis","Joe","Luke","Adam","Scott","Craig","Stuart","Ryan","Sean","Patrick","Finlay","Nathan","Toby","Marcus","Gareth","Ross","Jamie","Elliot","Theo"],
    last: ["Smith","Taylor","Walker","Wright","Turner","Hughes","Baker","Foster","Clarke","Reid","Murray","Doyle","Griffiths","Kennedy","Burns","Fleming","Barnes","Dawson","Pearce","Whitfield","Holloway","Gallagher","O'Brien","McAllister","Ferguson","Jones","Evans","Campbell","Robertson","Cooper","Hall","Shaw","Mitchell","Marsh","Webb","Palmer","Bennett","Lawson","Hayes","Quinn","Byrne","Morgan","Stewart","Graham","Ellis","Hudson","Carter","Bishop","Sutton","Nolan"],
  },
  nordic: {
    first: ["Lukas","Finn","Jonas","Elias","Felix","Niklas","Erik","Tobias","Sven","Anders","Magnus","Henrik","Kasper","Emil","Viktor","Oskar","Mikkel","Johan","Axel","Lars","Matthias","Stefan","Florian","Jannik","Till","Karl","Otto","Hans","Bjorn","Rasmus","Simon","Leon","Moritz","Jan","Pieter","Bram","Daan","Ruben","Sander","Julius","Gustav","Nils","Aksel","Fredrik","Kristian","Luc","Mathis","Remy","Antoine","Hugo"],
    last: ["Muller","Schmidt","Bergstrom","Larsen","Andersen","Weber","Hansen","Fischer","Nilsson","Berg","Lindgren","Dahl","Holm","Nygaard","Sorensen","Krause","Wagner","Hoffmann","Keller","Brandt","Eskildsen","Johansson","Lund","Vogel","Richter","Bauer","Schneider","Koch","Wolf","Van Dijk","De Vries","Jansen","Bakker","Visser","Peeters","Claes","Dubois","Laurent","Moreau","Girard","Lefevre","Eriksson","Persson","Karlsson","Olsen","Haugen","Madsen","Kristensen","Virtanen","Steiner"],
  },
  slavic: {
    first: ["Ivan","Petr","Marek","Milan","Dragan","Igor","Andrei","Viktor","Pavel","Stefan","Nikola","Luka","Matej","Tomas","Jakub","Aleksandar","Dmitri","Bogdan","Zoran","Mirko","Vladislav","Radek","Dusan","Artem","Yuri","Filip","Ondrej","Adam","Kamil","Lukasz","Marcin","Piotr","Sergei","Oleg","Maksim","Roman","Denis","Kristian","Goran","Branko","Davor","Ante","Mario","Bence","Gergo","Laszlo","Attila","Ionut","Razvan","Georgi"],
    last: ["Kovac","Novak","Sokolov","Horvat","Dvorak","Petrov","Kowalski","Nowak","Volkov","Zima","Jovanovic","Petrovic","Kuznetsov","Popov","Svoboda","Zorec","Babic","Zielinski","Marek","Ivanov","Simic","Kral","Urban","Blazek","Stanic","Szabo","Nagy","Toth","Varga","Molnar","Farkas","Popescu","Ionescu","Dumitru","Georgiev","Dimitrov","Todorov","Shevchenko","Bondar","Melnyk","Tkachenko","Orlov","Morozov","Lebedev","Wojcik","Kaminski","Lisowski","Hruska","Vukovic","Milic"],
  },
  mena: {
    first: ["Amir","Tariq","Omar","Youssef","Karim","Sami","Rashid","Faisal","Hamza","Zayd","Nabil","Bilal","Idriss","Mehdi","Sofiane","Walid","Anwar","Jamal","Khalid","Mustafa","Riyad","Ayoub","Ismail","Adel","Hakim","Ali","Hassan","Hussein","Mahmoud","Ahmed","Ibrahim","Yassine","Achraf","Zakaria","Reza","Mehran","Arash","Navid","Emre","Burak","Cem","Serkan","Fahad","Salem","Nasser","Majid","Ziad","Fares","Marwan","Anis"],
    last: ["Haddad","Nasser","Khalil","Farouk","Aziz","Saleh","Mansour","Qureshi","Rahman","Idris","Benali","Bouazza","Cherif","Meziane","Hamdi","Zerhouni","Taleb","Amrani","Bakri","Sabri","Fahmi","Ghazi","Najjar","Othmani","Kaddour","Hosseini","Karimi","Moradi","Rezaei","Yilmaz","Demir","Kaya","Celik","Al-Harbi","Al-Dosari","Al-Shehri","Alaoui","Belhadj","Slimani","Brahimi","Bouzid","Jaziri","Trabelsi","Shahin","Barakat","Darwish","Hariri","Kassem","Salhi","Tahir"],
  },
  eastasia: {
    first: ["Kai","Yuki","Ren","Haruto","Sora","Minjun","Jinho","Wei","Jian","Takumi","Daichi","Kenta","Riku","Sung","Hyun","Cheng","Feng","Akira","Shota","Yuto","Joon","Tae","Ming","Hao","Kazuki","Hiroshi","Kenji","Ryo","Naoki","Shun","Tatsuya","Junho","Seojun","Dongwoo","Kyung","Lei","Bo","Jun","Tao","Yang","Somchai","Anan","Niran","Minh","Duc","Tuan","Rizal","Budi","Agus","Bayu"],
    last: ["Tanaka","Nakamura","Suzuki","Watanabe","Kim","Park","Wang","Chen","Li","Sato","Takahashi","Yamamoto","Lee","Choi","Zhang","Liu","Kobayashi","Kato","Jung","Kang","Huang","Zhao","Ito","Yoshida","Mori","Matsuda","Inoue","Kimura","Hayashi","Shimizu","Endo","Ogawa","Hwang","Yoon","Lim","Seo","Han","Xu","Sun","Ma","Guo","Lin","Nguyen","Tran","Pham","Srisai","Chaiya","Santoso","Wijaya","Bat-Erdene"],
  },
  southasia: {
    first: ["Arjun","Rahul","Vikram","Sanjay","Imran","Asif","Rakesh","Dinesh","Kiran","Farhan","Nadeem","Ashan","Chamara","Tenzin","Suraj","Anil","Zubair","Tariq","Ravi","Nabin","Prakash","Salman","Kabir","Rohan","Dev","Aditya","Karan","Manish","Nikhil","Sunil","Gopal","Harish","Ajay","Vijay","Yash","Bilal","Usman","Hamid","Shahid","Tanvir","Mahbub","Kasun","Dilshan","Nuwan","Lahiru","Bikash","Sagar","Karma","Jigme","Naveed"],
    last: ["Sharma","Patel","Khan","Singh","Fernando","Perera","Rahman","Hossain","Gurung","Thapa","Ahmed","Chowdhury","Jayasuriya","Mehta","Reddy","Kumar","Das","Malik","Iqbal","Bashir","Silva","Dorji","Rana","Verma","Kapoor","Gupta","Nair","Iyer","Joshi","Bose","Ghosh","Chatterjee","Sheikh","Butt","Akhtar","Raza","Siddiqui","Hussain","Islam","Miah","Bandara","Gunawardena","Wickrama","Mendis","Shrestha","Tamang","Lama","Wangdi","Naidu","Pillai"],
  },
  africa: {
    first: ["Kwame","Kofi","Amara","Idris","Themba","Sipho","Chidi","Emeka","Ade","Junior","Moussa","Seydou","Ousmane","Mamadou","Abdoulaye","Didier","Samuel","Blessing","Tendai","Kagiso","Baraka","Juma","Farai","Zola","Obi","Yaw","Kojo","Abedi","Tunde","Segun","Ikenna","Femi","Musa","Ibrahima","Cheikh","Sadio","Lamine","Bakary","Issa","Salif","Yaya","Emmanuel","Patson","Lungelo","Bongani","Tapiwa","Kelvin","Hassan","Victor","Joseph"],
    last: ["Mensah","Okafor","Diallo","Toure","Mbeki","Nwosu","Achebe","Boateng","Osei","Kamara","Keita","Traore","Cisse","Ndiaye","Sow","Ekang","Mwangi","Otieno","Dlamini","Moyo","Banda","Chukwu","Adeyemi","Sesay","Nkosi","Asante","Appiah","Owusu","Eze","Obi","Balogun","Adebayo","Okonkwo","Mane","Diop","Gueye","Fall","Sarr","Ba","Coulibaly","Konate","Kone","Bamba","Etame","Mballa","Zulu","Khumalo","Ndlovu","Phiri","Mutua"],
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

/* 63 places plus the host makes 64. */
const QUAL_SLOTS = {UEFA:21, CAF:13, AFC:12, CONCACAF:8, CONMEBOL:7, OFC:2};
const KO_PHASES = ["R32","R16","QF","SF","3rd Place","Final"];

export { START_YEAR, POOLS, SEED, CONFED_OF, CONFEDS, QUAL_SLOTS, KO_PHASES };

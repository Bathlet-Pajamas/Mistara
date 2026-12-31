'use strict';
/* The world map. It is painted once on a small canvas (one square = one map step) and scaled up.
   To add a place: add a line to PLACES. x goes right, y goes down. "art" is a drawing from PLACE_ART,
   "pic" is a battle background from sprites.js that shows in the pop-up. */
const WORLD_W = 280, WORLD_H = 380;

/* Land is made of ovals with wobbly edges: [x, y, half width, half height] */
const LANDS = [
  { name: 'Kalimdor', label: [70, 84], ovals: [[64, 60, 50, 42], [66, 116, 42, 48]] },
  { name: 'Main Continent', label: [218, 108], ovals: [[220, 152, 48, 36], [214, 202, 46, 38]] },
  { name: 'Knowlespole', label: [212, 8], ovals: [[212, 54, 54, 38]] },
  { name: 'Nibel', label: [60, 281], ovals: [[66, 272, 50, 38], [72, 306, 46, 36]] },
  { name: 'Wutai', label: [214, 346], ovals: [[208, 322, 52, 34]] },
  { ovals: [[50, 190, 15, 11]] }, { ovals: [[84, 194, 14, 11]] }, { ovals: [[134, 234, 16, 13]] }, { ovals: [[138, 350, 18, 13]] },
];

/* What the ground looks like: [kind, x, y, half width, half height]. Later ones go on top. */
const GROUND = [
  ['snow', 62, 36, 80, 40], ['desert', 82, 124, 28, 20],
  ['ash', 224, 142, 38, 20], ['swamp', 218, 190, 56, 9],
  ['snow', 212, 28, 70, 26], ['pale', 192, 58, 22, 13],
  ['canyon', 42, 292, 27, 22], ['jungle', 84, 316, 34, 20],
  ['jungle', 134, 234, 30, 30], ['jungle', 138, 350, 30, 30], ['desert', 50, 190, 30, 20], ['ash', 84, 194, 9, 7],
];
const GROUND_COLORS = {
  grass: ['#4aa64b', '#58b652', '#68c45c'], snow: ['#cddff5', '#e6f0fd', '#fafdff'], desert: ['#dcae62', '#e8c07a', '#f2d294'],
  swamp: ['#35524a', '#456648', '#58764a'], ash: ['#6f664f', '#7d735a', '#8b8166'], canyon: ['#a95c3c', '#bd6f49', '#d08559'],
  jungle: ['#23753f', '#2e8748', '#3d9a52'], pale: ['#8fbcb6', '#a8d0c6', '#c2e3d8'],
};
/* Lines of mountains: [size, points...] */
const RANGES = [
  [11, [24, 80], [44, 74], [66, 76], [88, 72], [106, 76]], [9, [28, 34], [44, 28]], [9, [28, 98], [32, 116], [40, 128]],
  [10, [184, 200], [200, 204]], [10, [226, 206], [246, 202]], [8, [184, 134], [186, 150], [184, 164]],
  [11, [190, 28], [204, 22], [222, 22], [236, 28]], [9, [252, 66], [262, 56]],
  [12, [92, 250], [106, 262], [112, 276], [104, 290]], [8, [24, 270], [28, 282], [22, 302]],
  [12, [196, 304], [212, 300], [230, 304]], [9, [166, 312], [170, 326]],
];
/* Forests: [kind of tree, x, y, half width, half height, how full from 0 to 1] */
const FORESTS = [
  ['pine', 62, 48, 46, 26, .3], ['round', 52, 144, 24, 14, .7], ['round', 98, 98, 12, 14, .6], ['cactus', 82, 122, 26, 18, .14],
  ['round', 234, 170, 34, 12, .3], ['dead', 218, 190, 44, 8, .35], ['round', 210, 226, 34, 10, .4], ['dead', 224, 142, 38, 20, .12],
  ['crystal', 212, 76, 26, 12, .75], ['crystal', 180, 62, 14, 12, .5], ['pine', 236, 42, 24, 18, .3],
  ['round', 62, 252, 32, 14, .4], ['round', 64, 278, 22, 12, .3], ['jungle', 84, 318, 32, 20, .75], ['round', 212, 336, 44, 14, .45], ['round', 178, 306, 12, 10, .5],
  ['jungle', 134, 234, 16, 12, .7], ['jungle', 138, 350, 18, 12, .6], ['palm', 50, 190, 14, 10, .3],
];
/* Footpaths on land, and the boat trip */
const PATHS = [
  [[224, 146], [206, 172], [214, 190], [212, 210], [188, 218]], [[224, 146], [242, 170]], [[212, 210], [238, 226]],
  [[84, 52], [52, 60]], [[70, 68], [58, 92], [46, 106], [60, 120], [82, 130]],
  [[48, 254], [80, 264], [64, 284], [44, 296], [78, 318]], [[186, 324], [214, 320], [242, 328]], [[212, 78], [192, 62]], [[212, 78], [236, 76]],
];
const BOAT = [[182, 222], [150, 212], [128, 176], [112, 128]];

const PLACES = [
  { id: 'midgar', name: 'Midgar', x: 224, y: 146, land: 'Main Continent', art: 'midgar', pic: 'City', text: "A giant round city that sits on huge metal plates, high up in the air. Dorfer runs everything from the tall tower in the middle. Down below are the slums, where the sun never shines. Two of the reactors are right here!" },
  { id: 'r1', reactor: 1, name: 'Reactor 1', x: 200, y: 148, land: 'Midgar, Main Continent', art: 'reactor', pic: 'Reactor', text: "The first reactor, on the west side of Midgar. It hums day and night as it sucks green energy out of the planet. Dorfer Guards march around it, and a big robot scorpion is said to protect the core." },
  { id: 'r2', reactor: 2, name: 'Reactor 2', x: 248, y: 148, land: 'Midgar, Main Continent', art: 'reactor', pic: 'Reactor', text: "The second reactor, on the east side of Midgar. After trouble at the other one, Dorfer put extra cameras and extra guards here. Better have a sneaky plan!" },
  { id: 'kalm', name: 'Kalm', x: 242, y: 172, land: 'Main Continent', art: 'town', roof: '#4a7fd0', pic: 'Meadow', text: "A cozy little town with blue roofs, just outside Midgar. The inn has soft beds, the soup is hot, and nobody asks too many questions. A good place to rest and share stories." },
  { id: 'farm', name: 'Chocobo Farm', x: 204, y: 174, land: 'Main Continent', art: 'farm', pic: 'Bird Farm', text: "Big yellow birds run around in the grass here. Chocobos are very fast, and they love greens. Ride one, and you can race across the swamp before something hungry wakes up!" },
  { id: 'swamp', name: 'The Swamp', x: 226, y: 192, land: 'Main Continent', art: 'snake', pic: 'Swamp', text: "Cold mud, thick fog and strange bubbles. A snake as long as a train, the Zolom, lives under the water. This is the way out of Midgar's lands, so step quickly and don't splash." },
  { id: 'mine', name: 'Mythril Mine', x: 212, y: 210, land: 'Main Continent', art: 'mine', pic: 'Cave', text: "Old tunnels full of shiny silver metal called mythril. The best armor is made from it. The miners left long ago, but monsters moved in, and some of the carts still roll on their own." },
  { id: 'delray', name: 'Del Ray', x: 186, y: 220, land: 'Main Continent', art: 'port', roof: '#e0784a', pic: 'Harbor', text: "A sunny harbor town at the far side of the swamp. Seagulls steal your lunch and sailors tell wild tales. Boats leave from here to Kalimdor, far across the ocean." },
  { id: 'junon', name: 'Fort Junon', x: 240, y: 228, land: 'Main Continent', art: 'fort', pic: 'Harbor', text: "Dorfer's great fort by the sea, with a cannon as big as a street. Deep under it is a secret dock with a submarine inside! If you could borrow it, you could travel along the bottom of the ocean." },

  { id: 'r4', reactor: 4, name: 'Reactor 4', x: 86, y: 52, land: 'North Kalimdor', art: 'reactor', pic: 'Snow', text: "A reactor frozen into the ice of the far north. Its pipes are the only warm thing for miles, so snow monsters like to sleep beside them. Watch out for slippery floors!" },
  { id: 'icicle', name: 'Icicle Inn', x: 50, y: 60, land: 'North Kalimdor', art: 'town', roof: '#ffffff', pic: 'Snow', text: "A snowy village where every house has a fire going. The kids here are the best snowboarders in the world, and they might lend you a board. Buy something warm before you go on." },
  { id: 'corel', name: 'Corel', x: 46, y: 108, land: 'Kalimdor', art: 'town', roof: '#8a6a4a', pic: 'Slums', text: "A poor mining town with a big heart. The people here used to dig coal, until Dorfer came and ruined it all. They know the old train tracks and mountain paths better than anyone." },
  { id: 'saucer', name: 'Gold Saucer', x: 82, y: 132, land: 'Kalimdor', art: 'saucer', pic: 'Gold Saucer', text: "A shining golden theme park, high above the desert! There are games, chocobo races, a roller coaster and fireworks every night. Keep an eye on your gil, it disappears quickly here." },
  { id: 'costa', name: 'Costa del Sol', x: 50, y: 192, land: 'Islands south of Kalimdor', art: 'beach', pic: 'Beach', text: "A warm island with white sand and blue water. Everybody is on vacation, even some of the Dorfer soldiers. From the beach you can see smoke rising from the island next door." },
  { id: 'r3', reactor: 3, name: 'Reactor 3', x: 84, y: 196, land: 'Island next to Costa del Sol', art: 'reactor', pic: 'Reactor', text: "This reactor takes up almost the whole island. The water around it glows green at night, and the fish have started to act funny. The only way in is by boat." },

  { id: 'rocket', name: 'Rocket Town', x: 48, y: 256, land: 'Nibel', art: 'rocket', pic: 'Airship', text: "A town built around a huge old rocket that never made it to space. It leans a little more every year. A grumpy pilot lives here who still dreams of the stars, and he knows how to fly anything." },
  { id: 'nibelheim', name: 'Nibelheim', x: 80, y: 266, land: 'Nibel', art: 'mansion', pic: 'Spooky Mansion', text: "A quiet village at the foot of the mountains, with a water tower in the middle. At the end of the road is an old mansion that everyone stays away from. At night, someone plays the piano inside." },
  { id: 'r5', reactor: 5, name: 'Reactor 5', x: 106, y: 282, land: 'Mt. Nibel, Nibel', art: 'reactor', pic: 'Volcano', text: "A rusty reactor high on Mt. Nibel. To reach it you must cross a shaky rope bridge and sneak past a dragon's nest. Dorfer did strange experiments here, and something is still locked inside." },
  { id: 'cosmo', name: 'Cosmo Canyon', x: 44, y: 298, land: 'Nibel', art: 'canyon', pic: 'Red Canyon', text: "A village carved into red cliffs, where a great fire never goes out. Wise people come here to study the stars and the planet. Sit by the fire and they will tell you why the reactors must be stopped." },
  { id: 'gongaga', name: 'Gongaga', x: 80, y: 320, land: 'Nibel', art: 'town', roof: '#6fae4a', pic: 'Jungle Temple', text: "A tiny jungle village with round little houses. Frogs are everywhere, and touching one may turn you into a frog too! The people are kind and always happy to see visitors." },

  { id: 'wutai', name: 'Wutai', x: 184, y: 326, land: 'Wutai', art: 'pagoda', pic: 'Meadow', text: "A proud town of red bridges and tall towers. Ninjas train here, and five masters wait in the pagoda for anyone brave enough to climb it. Hold on to your mistara, because ninjas love to borrow it." },
  { id: 'dachao', name: 'Da-chao Mountain', x: 214, y: 316, land: 'Wutai', art: 'statue', pic: 'Red Canyon', text: "A mountain carved into giant stone faces and hands. The people of Wutai say the statues guard them. There are secret caves behind the stone fingers, if you dare to climb up." },
  { id: 'r6', reactor: 6, name: 'Reactor 6', x: 244, y: 330, land: 'Wutai', art: 'reactor', pic: 'Reactor', text: "Dorfer built this reactor without asking anyone, and the people of Wutai are furious about it. Tall fences and Dorfer Snipers guard every side. The ninjas may help you get in, for a price." },

  { id: 'ancient', name: 'The Ancient City', x: 190, y: 62, land: 'Knowlespole', art: 'shells', pic: 'Crystal Forest', text: "A silent city of giant seashells and glowing water. The Ancients lived here long ago, and they could talk to the planet. If you listen very closely, you can still hear them whisper." },
  { id: 'forest', name: 'Sleeping Forest', x: 212, y: 80, land: 'Knowlespole', art: 'none', pic: 'Crystal Forest', text: "White trees that glow like the moon. The forest is asleep, and anyone who walks in gets lost and comes out where they started. Only the music of a magic harp can wake it up." },
  { id: 'bone', name: 'Bone Village', x: 236, y: 76, land: 'Knowlespole', art: 'bones', pic: 'Desert', text: "A camp of diggers living in the bones of a huge dragon. Pay them a little gil and they will help you dig for treasure. They found a strange old harp here once. Or was it a spoon?" },
  { id: 'r7', reactor: 7, name: 'Reactor 7', x: 246, y: 54, land: 'Knowlespole', art: 'reactor', pic: 'Reactor', text: "The last and biggest reactor of all. Dorfer hid it at the top of the world, where the planet's energy is strongest. The very best soldiers and machines are waiting here. Come prepared!" },
  { id: 'crater', name: 'Northern Crater', x: 212, y: 36, land: 'Knowlespole', art: 'crater', pic: 'Lifestream', text: "A giant hole where something fell from the sky, long before there were people. Green light swirls at the bottom. They say a man with silver hair and a very long sword is waiting down there." },

  { id: 'temple', name: 'Temple of the Ancients', x: 134, y: 238, land: 'An island in the Great Ocean', art: 'temple', pic: 'Jungle Temple', text: "A stone pyramid hidden in the jungle, full of traps, riddles and rolling boulders. The Ancients kept their most powerful magic inside. You need a special key to open the door." },
  { id: 'mideel', name: 'Mideel', x: 138, y: 354, land: 'An island in the Great Ocean', art: 'town', roof: '#c9a25a', pic: 'Jungle Temple', text: "A sleepy island village with a kind doctor and warm springs. Green light sometimes bubbles up from under the ground. A small white chocobo lives here and loves to be scratched behind the ears." },
  { id: 'gelnika', name: 'Sunken Gelnika', x: 226, y: 268, land: 'Bottom of the Great Ocean', art: 'wreck', pic: 'Underwater', text: "A Dorfer cargo plane that crashed and sank to the bottom of the sea. It was carrying secret weapons and rare treasure. You can only get here with the submarine from Fort Junon, and it isn't empty." },
];

/* Little drawings. Each stands on the point (x, y); b is the paint box from sprites.js. */
const house = (b, x, y, roof, w = 7) => { b.dot(x, y - 4, w, 5, '#f3e2c0'); b.dot(x + w - 2, y - 4, 2, 5, '#cbb48e'); b.cone(x + w / 2 | 0, y - 8, w + 2, 4, roof); b.dot(x + (w >> 1), y - 2, 2, 3, '#5a3626'); };
const PLACE_ART = {
  none() {},
  town(b, x, y, p) { house(b, x - 9, y - 4, p.roof); house(b, x + 2, y - 5, p.roof); house(b, x - 4, y - 1, p.roof, 8); },
  port(b, x, y, p) { house(b, x - 1, y - 6, p.roof); house(b, x + 6, y - 3, p.roof); b.dot(x - 8, y - 2, 12, 2, '#8a5a34'); b.dot(x - 7, y, 1, 3, '#5a3626'); b.dot(x - 3, y, 1, 3, '#5a3626'); b.dot(x - 13, y - 1, 7, 3, '#a33a34'); b.dot(x - 10, y - 8, 1, 7, '#5a3626'); b.half(x - 9, y - 8, 4, 6, '#fff'); },
  midgar(b, x, y) {
    b.oval(x, y - 6, 14, 7, '#2b2a3d'); b.oval(x, y - 8, 14, 7, '#6d7088'); b.oval(x, y - 8, 12, 5, '#4c4e66');
    for (let a = 0; a < 6.28; a += .785) for (let d = 3; d < 13; d++) b.dot(x + Math.cos(a) * d, y - 8 + Math.sin(a) * d * .5, 1, 1, '#8f93ad');
    for (const [dx, dy] of [[-9, -8], [-5, -11], [5, -11], [9, -8], [-5, -5], [5, -5]]) { b.dot(x + dx, y + dy - 2, 2, 3, '#23223a'); b.dot(x + dx, y + dy - 2, 1, 1, '#ffd23f'); }
    b.dot(x - 2, y - 23, 5, 16, '#3a3c55'); b.dot(x - 2, y - 23, 2, 16, '#a3a8c4'); b.dot(x - 1, y - 26, 3, 3, '#c9483f'); for (let i = 0; i < 4; i++) b.dot(x + 1, y - 21 + i * 3, 1, 1, '#ffd23f');
  },
  reactor(b, x, y) {
    b.dot(x - 7, y - 6, 15, 7, '#3f4460'); b.dot(x - 7, y - 6, 15, 1, '#8a90ae'); b.dot(x - 5, y - 13, 5, 8, '#59607e'); b.dot(x - 5, y - 13, 1, 8, '#a3a8c4'); b.dot(x + 2, y - 11, 5, 6, '#59607e'); b.dot(x + 2, y - 11, 1, 6, '#a3a8c4');
    b.dot(x - 5, y - 14, 5, 1, '#5dffa8'); b.dot(x + 2, y - 12, 5, 1, '#5dffa8'); b.dot(x - 2, y - 3, 4, 3, '#2bff95');
    b.disc(x - 2, y - 17, 2, '#a8ffd0'); b.disc(x + 1, y - 20, 1, '#d5ffe8'); b.disc(x + 6, y - 15, 1, '#a8ffd0');
  },
  farm(b, x, y) { b.dot(x - 7, y - 7, 10, 7, '#c8443a'); b.cone(x - 2, y - 12, 13, 5, '#8a2c2c'); b.dot(x - 4, y - 4, 4, 4, '#5a1f1f'); for (let i = 0; i < 4; i++) b.dot(x + 4 + i * 3, y - 3, 1, 4, '#fff1d6'); b.dot(x + 4, y - 2, 11, 1, '#fff1d6'); b.disc(x + 9, y - 6, 2, '#ffd23f'); b.dot(x + 10, y - 10, 2, 4, '#ffd23f'); b.dot(x + 12, y - 9, 1, 1, '#ff9a3d'); },
  snake(b, x, y) { b.ring(x - 6, y - 1, 5, 3, '#7a4fa8'); b.ring(x + 3, y - 1, 5, 3, '#7a4fa8'); b.dot(x + 10, y - 10, 3, 10, '#7a4fa8'); b.dot(x + 9, y - 12, 6, 4, '#8f63c0'); b.dot(x + 13, y - 11, 1, 1, '#ffd23f'); b.dot(x + 15, y - 9, 2, 1, '#ff5d6e'); },
  mine(b, x, y) { b.cone(x, y - 13, 20, 13, '#7a6a72'); b.cone(x - 2, y - 12, 9, 9, '#9a8a90'); b.dot(x - 4, y - 6, 8, 7, '#6b4a34'); b.dot(x - 3, y - 5, 6, 6, '#120c30'); b.dot(x + 6, y - 2, 5, 3, '#8a5a34'); b.dot(x + 7, y - 4, 3, 2, '#c9f0ff'); },
  fort(b, x, y) {
    b.dot(x - 9, y - 9, 18, 10, '#5a6078'); b.dot(x - 9, y - 9, 18, 1, '#a3a8c4'); for (let i = 0; i < 5; i++) b.dot(x - 9 + i * 4, y - 11, 2, 2, '#5a6078');
    b.dot(x - 4, y - 14, 8, 5, '#454a62'); for (let i = 0; i < 16; i++) b.dot(x + i, y - 13 - i * .4, 1, 3, i > 13 ? '#c9483f' : '#8a90ae');
    b.dot(x - 3, y - 4, 6, 5, '#120c30'); for (const i of [-7, 5]) b.dot(x + i, y - 6, 2, 2, '#ffd98a');
  },
  saucer(b, x, y) { b.dot(x - 1, y - 14, 4, 14, '#c98a1f'); b.dot(x - 1, y - 14, 1, 14, '#ffe08a'); for (const [dy, r] of [[-7, 9], [-12, 7], [-17, 4]]) { b.oval(x + 1, y + dy, r, 1, '#e0a52a'); b.oval(x + 1, y + dy - 1, r - 1, 1, '#ffe08a'); b.dot(x - r + 2, y + dy, 1, 1, '#ff5dba'); b.dot(x + r - 1, y + dy, 1, 1, '#ff5dba'); } b.disc(x + 1, y - 20, 2, '#ffd23f'); },
  beach(b, x, y) { for (const [dx, dy, c] of [[-7, -4, '#ff5d6e'], [5, -6, '#3f8dff']]) { b.dot(x + dx, y + dy - 3, 1, 6, '#fff'); b.oval(x + dx, y + dy - 4, 4, 1, c); b.dot(x + dx - 1, y + dy - 6, 3, 1, '#fff'); } house(b, x - 3, y - 7, '#ff9a3d'); },
  rocket(b, x, y) { b.dot(x - 8, y - 16, 2, 17, '#8a4a3a'); b.dot(x - 8, y - 12, 6, 1, '#8a4a3a'); b.dot(x - 8, y - 6, 6, 1, '#8a4a3a'); b.dot(x - 3, y - 16, 6, 16, '#e8ecf4'); b.dot(x + 1, y - 16, 2, 16, '#aab2c8'); b.cone(x, y - 21, 6, 5, '#d9483f'); b.dot(x - 1, y - 13, 2, 2, '#3f8dff'); b.dot(x - 5, y - 4, 2, 5, '#d9483f'); b.dot(x + 3, y - 4, 2, 5, '#d9483f'); house(b, x + 6, y, '#4a7fd0', 6); },
  mansion(b, x, y) { b.dot(x - 8, y - 9, 14, 9, '#4a3a5e'); b.cone(x - 1, y - 15, 18, 6, '#2a1f3e'); b.dot(x - 8, y - 14, 4, 14, '#5a4872'); b.cone(x - 6, y - 19, 6, 5, '#2a1f3e'); for (const [dx, dy] of [[-7, -11], [-2, -6], [3, -6]]) b.dot(x + dx, y + dy, 2, 2, '#ffcf5a'); b.dot(x + 9, y - 6, 5, 4, '#a5713f'); b.cone(x + 11, y - 9, 6, 3, '#7d5230'); b.dot(x + 9, y - 2, 1, 3, '#5a3626'); b.dot(x + 13, y - 2, 1, 3, '#5a3626'); },
  canyon(b, x, y) { b.dot(x - 9, y - 11, 8, 12, '#8f4630'); b.dot(x - 9, y - 11, 8, 2, '#e09a68'); b.dot(x - 1, y - 16, 9, 17, '#a3523a'); b.dot(x - 1, y - 16, 9, 2, '#e8a874'); b.disc(x + 3, y - 18, 3, '#d8c0a0'); for (const [dx, dy] of [[-7, -7], [1, -11], [5, -7]]) b.dot(x + dx, y + dy, 2, 2, '#ffd98a'); b.cone(x - 3, y - 6, 6, 6, '#ff7a2b'); b.cone(x - 3, y - 3, 3, 3, '#ffe35c'); },
  pagoda(b, x, y) { for (const [dy, w] of [[0, 9], [-6, 7], [-12, 5]]) { b.dot(x - (w >> 1), y + dy - 3, w, 4, '#f3e2c0'); b.dot(x, y + dy - 2, 1, 2, '#5a2a24'); b.dot(x - (w >> 1) - 3, y + dy - 4, w + 6, 1, '#8a231f'); b.dot(x - (w >> 1) - 1, y + dy - 6, w + 2, 2, '#d9433a'); } b.dot(x, y - 21, 1, 4, '#ffd23f'); b.dot(x - 13, y - 5, 1, 6, '#d9433a'); b.dot(x - 9, y - 5, 1, 6, '#d9433a'); b.dot(x - 15, y - 6, 9, 1, '#d9433a'); },
  statue(b, x, y) { b.cone(x, y - 20, 24, 20, '#8a7a6a'); b.cone(x - 3, y - 18, 11, 14, '#a89884'); b.disc(x, y - 11, 5, '#c9b89e'); b.dot(x - 3, y - 13, 2, 1, '#4a3a34'); b.dot(x + 2, y - 13, 2, 1, '#4a3a34'); b.dot(x, y - 12, 1, 3, '#8a7a6a'); b.dot(x - 2, y - 8, 5, 1, '#4a3a34'); for (let i = 0; i < 4; i++) b.dot(x + 7 + i * 2, y - 7 + i, 1, 6, '#c9b89e'); },
  shells(b, x, y) { b.oval(x, y - 1, 12, 3, '#5fe0f0'); b.oval(x, y - 1, 8, 1, '#c8fbff'); for (const [dx, s, c] of [[-8, 9, '#f0d8f4'], [6, 11, '#fff0e0'], [-1, 15, '#ffffff']]) { b.cone(x + dx, y - 3 - s, s * .8, s, c); for (let i = 2; i < s; i += 3) b.dot(x + dx - i * .3, y - 3 - s + i, i * .7 + 1, 1, '#c49ac8'); } },
  bones(b, x, y) { b.dot(x - 11, y - 9, 18, 2, '#f7f0dc'); for (let i = 0; i < 5; i++) { b.dot(x - 10 + i * 4, y - 8, 1, 8, '#f7f0dc'); b.dot(x - 9 + i * 4, y - 1, 1, 1, '#c9bfa0'); } b.disc(x + 9, y - 8, 3, '#f7f0dc'); b.dot(x + 9, y - 9, 2, 2, '#3a2a34'); b.cone(x - 3, y - 6, 8, 6, '#c98a4a'); },
  crater(b, x, y) { b.oval(x, y - 5, 14, 6, '#8fa8cc'); b.oval(x, y - 6, 12, 5, '#4a5f8c'); b.oval(x, y - 5, 9, 3, '#0f6a4c'); b.oval(x, y - 5, 5, 2, '#3dffa0'); b.oval(x, y - 5, 2, 1, '#e8fff4'); for (let i = 0; i < 14; i++) b.dot(x - 1 + Math.sin(i * .8) * 2, y - 8 - i, 2, 1, i % 2 ? '#8dffc8' : '#d5ffe8'); },
  temple(b, x, y) { for (let i = 0; i < 5; i++) { b.dot(x - 11 + i * 2, y - 3 - i * 3, 22 - i * 4, 4, i % 2 ? '#b8a878' : '#a39468'); b.dot(x - 11 + i * 2, y - 3 - i * 3, 22 - i * 4, 1, '#e6daa8'); } b.dot(x - 2, y - 13, 4, 14, '#d8ca98'); b.dot(x - 1, y - 18, 2, 3, '#120c30'); },
  wreck(b, x, y) { b.oval(x, y - 4, 15, 6, '#1a5f9c'); b.oval(x, y - 5, 9, 2, '#8a94a8'); b.dot(x - 11, y - 10, 3, 6, '#6f7a90'); b.dot(x - 3, y - 9, 9, 2, '#b4bccc'); b.dot(x + 6, y - 6, 2, 1, '#ffe08a'); b.dot(x - 2, y - 2, 8, 2, '#5a6478'); for (const [dx, dy] of [[-5, -12], [2, -13], [9, -10]]) b.dot(x + dx, y + dy, 2, 2, '#c8f4ff'); },
};

/** Smooth random hills between 0 and 1, always the same ones. */
function bumps(x, y, size) {
  const at = (i, j) => { const n = Math.sin(i * 127.1 + j * 311.7 + size * 17.3) * 43758.5453; return n - Math.floor(n); };
  x /= size; y /= size;
  const i = Math.floor(x), j = Math.floor(y), ease = t => t * t * (3 - 2 * t), u = ease(x - i), v = ease(y - j);
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
}
const inOval = (px, py, [x, y, rx, ry]) => Math.hypot((px - x) / rx, (py - y) / ry);

let worldPicture = null;
function paintWorld() {
  if (worldPicture) return worldPicture;
  const canvas = document.createElement('canvas');
  canvas.width = WORLD_W; canvas.height = WORLD_H;
  const ctx = canvas.getContext('2d');
  const dot = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h)); };
  let seed = 11;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const b = paintBox(dot, rand);

  /* How far each step is from the coast: below 0 is land */
  const ovals = LANDS.flatMap(l => l.ovals), coast = new Float32Array(WORLD_W * WORLD_H);
  const shore = (x, y) => x < 0 || y < 0 || x >= WORLD_W || y >= WORLD_H ? 99 : coast[(y | 0) * WORLD_W + (x | 0)];
  for (let y = 0; y < WORLD_H; y++) for (let x = 0; x < WORLD_W; x++) {
    const wobble = (bumps(x, y, 17) + bumps(x, y, 7) * .6 - .8) * 1.3;
    coast[y * WORLD_W + x] = Math.min(...ovals.map(o => { const r = Math.min(o[2], o[3]); return (inOval(x, y, o) - 1) * r + wobble * Math.min(11, r * .4); }));
  }
  const kindAt = (x, y) => {
    let kind = 'grass';
    const w = (bumps(x, y, 9) - .5) * .5;
    for (const [k, ...o] of GROUND) if (inOval(x, y, o) + w < 1) kind = k;
    return kind;
  };

  /* Water and ground */
  for (let y = 0; y < WORLD_H; y++) for (let x = 0; x < WORLD_W; x++) {
    const d = shore(x, y), mix = (x + y) % 2 * 1.6;
    let c;
    if (d >= 0) {
      c = d < 2.2 ? '#8fe0ee' : d + mix < 6 ? '#4fb8e2' : d + mix < 13 ? '#2f93d2' : bumps(x, y, 26) + mix * .05 > .55 ? '#2478bd' : '#1f6cb0';
      if (shore(x, y - 1) < 0) c = '#2a6a94';
    } else {
      const kind = kindAt(x, y), cold = kind === 'snow' || kind === 'pale';
      const n = bumps(x, y, 12) * .6 + bumps(x, y, 4) * .4 + (x + y) % 2 * .06;
      c = d > -1.8 ? (cold ? '#b4d4ec' : kind === 'ash' ? '#a89a78' : '#f4dfa4') : GROUND_COLORS[kind][n < .42 ? 0 : n < .6 ? 1 : 2];
    }
    dot(x, y, 1, 1, c);
  }
  for (let i = 0; i < 230; i++) { const x = rand() * WORLD_W, y = rand() * WORLD_H; if (shore(x, y) > 9) { dot(x, y, 4, 1, '#5fb4e4'); dot(x + 1, y - 1, 2, 1, '#5fb4e4'); } }
  for (let i = 0; i < 90; i++) { const x = rand() * WORLD_W, y = rand() * 60, w = 2 + rand() * 5; if (shore(x, y) > 3 && shore(x + w, y) > 3) { dot(x, y, w, 2, '#f4faff'); dot(x, y + 2, w, 1, '#9cc8e8'); } }
  for (let i = 0; i < 60; i++) { const x = 172 + rand() * 92, y = 180 + rand() * 20; if (shore(x, y) < -5 && kindAt(x, y) === 'swamp') dot(x, y, 3 + rand() * 6, 1 + rand() * 2, rand() < .5 ? '#2a4a5a' : '#4a7a78'); }

  /* Paths */
  const walk = (points, step, mark) => {
    let left = 0, n = 0;
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1], [bx, by] = points[i], len = Math.hypot(bx - ax, by - ay);
      for (; left < len; left += step) mark(ax + (bx - ax) * left / len, ay + (by - ay) * left / len, n++);
      left -= len;
    }
  };
  for (const p of PATHS) walk(p, 1, (x, y, n) => { if (n % 4 < 3) dot(x + (bumps(x, y, 8) - .5) * 5, y + (bumps(y, x, 8) - .5) * 5, 2, 1, kindAt(x, y) === 'snow' ? '#a9bcd8' : '#d9b67c'); });
  const curve = [...Array(41)].map((_, i) => { const t = i / 40, u = 1 - t, k = [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3]; return [0, 1].map(a => BOAT.reduce((n, p, j) => n + p[a] * k[j], 0)); });
  walk(curve, 1, (x, y, n) => { if (n % 6 < 3 && shore(x, y) > 0) dot(x, y, 2, 2, '#ffffff'); });

  /* Mountains, trees and places, from back to front */
  const things = [], clear = (x, y, r = 12) => PLACES.every(p => Math.abs(p.x - x) > r || y < p.y - 15 || y > p.y + 9);
  const peak = (x, y, h) => {
    const cold = ['snow', 'pale'].includes(kindAt(x, y)), red = kindAt(x, y) === 'canyon';
    const [lit, dark] = cold ? ['#a9bfe0', '#6f88b4'] : red ? ['#d08a5c', '#8a4630'] : ['#a58f78', '#6a5648'];
    for (let i = 0; i < h; i++) { const w = Math.round((i + 1) * .75), cap = i < h * (cold ? .6 : .34) + (i % 2); dot(x - w, y - h + i, w, 1, cap ? '#ffffff' : lit); dot(x, y - h + i, w, 1, cap ? '#c8d8ee' : dark); }
  };
  const tree = {
    round(x, y) { b.disc(x, y - 3, 2, '#1f6a38'); dot(x - 1, y - 5, 2, 2, '#4fae4c'); dot(x, y, 1, 1, '#5a3626'); },
    pine(x, y) { b.cone(x, y - 7, 6, 7, '#2f6a5a'); b.cone(x, y - 7, 3, 3, '#ffffff'); dot(x, y, 1, 1, '#5a3626'); },
    jungle(x, y) { b.disc(x, y - 3, 3, '#14532f'); b.disc(x - 1, y - 4, 1, '#58b04e'); },
    palm(x, y) { dot(x, y - 5, 1, 6, '#a5713f'); dot(x - 3, y - 6, 7, 1, '#2f9a4a'); dot(x - 2, y - 7, 5, 1, '#4fc463'); dot(x - 3, y - 5, 1, 1, '#2f9a4a'); dot(x + 3, y - 5, 1, 1, '#2f9a4a'); },
    cactus(x, y) { dot(x, y - 5, 2, 6, '#3f8a4a'); dot(x - 2, y - 4, 1, 2, '#3f8a4a'); dot(x - 2, y - 2, 2, 1, '#3f8a4a'); dot(x + 3, y - 5, 1, 2, '#3f8a4a'); dot(x + 2, y - 3, 2, 1, '#3f8a4a'); },
    dead(x, y) { dot(x, y - 5, 1, 6, '#2f2628'); dot(x - 2, y - 5, 2, 1, '#2f2628'); dot(x + 1, y - 4, 2, 1, '#2f2628'); dot(x + 2, y - 6, 1, 2, '#2f2628'); },
    crystal(x, y) { b.disc(x, y - 4, 2, '#e8fbff'); dot(x - 1, y - 6, 2, 1, '#ffffff'); dot(x + 1, y - 3, 1, 2, '#9fd4e4'); dot(x, y - 1, 1, 2, '#b8d8e8'); },
  };
  for (const [size, ...points] of RANGES) walk(points, size * .62, (x, y) => {
    const px = x + (rand() - .5) * 5, py = y + (rand() - .5) * 6, h = size * (.75 + rand() * .5);
    if (shore(px, py) < -4 && clear(px, py, 13)) things.push([py, () => peak(Math.round(px), Math.round(py), Math.round(h))]);
  });
  for (const [kind, x, y, rx, ry, full] of FORESTS) for (let ty = y - ry; ty < y + ry; ty += 5) for (let tx = x - rx; tx < x + rx; tx += 6) {
    const px = Math.round(tx + rand() * 4), py = Math.round(ty + rand() * 4), roll = rand();
    if (roll < full && inOval(px, py, [x, y, rx, ry]) < 1 && shore(px, py) < -3 && clear(px, py)) things.push([py, () => tree[kind](px, py)]);
  }
  for (const p of PLACES) things.push([p.y - 1, () => PLACE_ART[p.art](b, p.x, p.y - 1, p)]);
  things.sort((p, q) => p[0] - q[0]).forEach(t => t[1]());

  /* On the ocean: the submarine, a ship, a sea serpent and a compass */
  b.oval(192, 262, 9, 3, '#e8b83a'); dot(184, 261, 17, 1, '#ffe08a'); dot(189, 256, 6, 4, '#c9921f'); dot(193, 252, 1, 4, '#5a3626'); dot(193, 252, 3, 1, '#5a3626'); dot(201, 259, 2, 6, '#8a5a1f');
  for (const x of [186, 191, 196]) dot(x, 262, 2, 2, '#1a3357'); for (let i = 0; i < 5; i++) dot(204 + i * 4, 263 - i % 2 * 2, 1, 1, '#c8f4ff');
  dot(132, 186, 13, 3, '#8a4a2a'); dot(134, 189, 9, 1, '#5a2f1f'); dot(138, 174, 1, 12, '#5a3626'); b.half(139, 175, 6, 9, '#ffffff'); dot(133, 178, 5, 6, '#f0e4d0'); dot(138, 172, 4, 2, '#ff5d6e');
  for (const [x, r] of [[134, 7], [146, 5]]) { b.ring(x, 308, r, 3, '#1f9a82'); b.ring(x, 307, r, 1, '#7dffd8'); } dot(121, 295, 4, 13, '#1f9a82'); dot(121, 295, 1, 13, '#7dffd8'); dot(117, 292, 9, 5, '#1f9a82'); dot(117, 292, 9, 1, '#7dffd8'); dot(119, 294, 1, 1, '#ffd23f'); dot(124, 289, 2, 3, '#ffd23f'); for (const x of [118, 126, 137, 148]) dot(x, 308, 7, 1, '#c8f4ff');
  const cx = 138, cy = 34; b.disc(cx, cy, 11, '#1a4a80'); for (let i = 0; i < 9; i++) { const w = Math.ceil((9 - i) / 3); dot(cx - w + 1, cy - i, w, 1, '#ffffff'); dot(cx + 1, cy - i, w, 1, '#ff5d6e'); dot(cx - w + 1, cy + i, w * 2, 1, '#c3ccff'); dot(cx - i, cy - w + 1, 1, w * 2 - 1, '#c3ccff'); dot(cx + i, cy - w + 1, 1, w * 2 - 1, '#c3ccff'); }
  return worldPicture = canvas;
}

/* ---------- The Map page ---------- */
const mapView = { zoom: 0, x: 0, y: 0, fit: 1 }; // zoom 0 means "show the whole world"
const MAP_MOST = 5;

function mapScreen() {
  const spot = (x, y) => `left:${x / WORLD_W * 100}%;top:${y / WORLD_H * 100}%`;
  return `<div class="map-page"><div class="map-top"><h2>World Map</h2>${btn('toggleShip', S.ship.on ? 'Ship' : '', {}, S.ship.on ? 'blank on" aria-pressed="true' : 'blank" aria-label="A button with nothing on it')}${btn('mapZoom', '-', { d: -1 }, 'sq" aria-label="Zoom out')}${btn('mapZoom', '+', { d: 1 }, 'sq" aria-label="Zoom in')}</div>
    <div class="map-box"><div class="world">
      ${LANDS.filter(l => l.name).map(l => `<span class="land" style="${spot(...l.label)}">${l.name}</span>`).join('')}<span class="land sea" style="${spot(140, 150)}">The<br>Great<br>Ocean</span>
      ${PLACES.map(p => `<button type="button" class="spot${p.reactor ? ' reactor' : ''}" style="${spot(p.x, p.y)}" data-act="place" data-id="${p.id}" aria-label="${esc(p.name)}">${p.reactor || ''}</button>`).join('')}
      ${S.ship.on ? `<button type="button" class="airship" style="${spot(S.ship.x, S.ship.y)}" data-act="airship" aria-label="The Highwind"><img src="highwind/icon.png" alt="" draggable="false"></button>` : ''}
    </div></div><p class="dim map-tip">Tap a dot to see what is there. Green numbers are the reactors.${S.ship.on ? ' Drag the airship to fly it!' : ''}</p></div>`;
}
/* ---------- The Highwind ----------
   S.ship is {on: showing or hidden, x, y}. The pictures in highwind/ are painted by art_preview/highwind.py. */
/** The button with nothing on it brings the ship in and then says Ship. Press it again to hide the ship. */
function toggleShip() {
  S.ship.on = !S.ship.on;
  if (!S.ship.on) { store(); play('tap'); render(); return; }
  mapView.zoom = 0; // show the whole world, so nobody misses it
  store(); play('win'); render(); toast('An airship appears!');
  $('.airship').classList.add('arrive');
}
const shipSheet = () => ['The Highwind', `<div class="highwind" role="img" aria-label="The Highwind takes off from the sea and flies up into the clouds">
    <div class="back"><i class="waves"></i></div><div class="rise far"><i class="puffs"></i></div>
    <div class="climb"><div class="sail"><i class="spray"></i><img src="highwind/ship.png" alt=""><i class="prop far"></i><i class="prop"></i><img class="waterline" src="highwind/float.png" alt=""></div></div>
    <div class="rise pass"><i class="puffs"></i></div><div class="rise"><i class="puffs"></i></div></div>
  <div class="row">${btn('close', 'Back to the map', {}, 'gold wide')}</div>`];
/** Drag the ship to fly it, tap it to see the big picture. It is saved where it is let go. */
function readyShip(box, world) {
  const ship = $('.airship');
  if (!ship) return;
  let hold = null, moved = false;
  const put = (x, y) => { ship.style.left = `${x / WORLD_W * 100}%`; ship.style.top = `${y / WORLD_H * 100}%`; };
  const follow = () => {
    const a = world.getBoundingClientRect();
    hold.at = [clamp((hold.x - hold.dx - a.left) / mapView.now, 8, WORLD_W - 8), clamp((hold.y - hold.dy - a.top) / mapView.now, 8, WORLD_H - 8)];
    put(...hold.at);
  };
  const push = () => { // near the edge of a zoomed-in map, the map slides along
    if (!hold || !ship.isConnected) return;
    const r = box.getBoundingClientRect(), pull = (p, lo, hi) => p < lo + 34 ? -3 : p > hi - 34 ? 3 : 0;
    if (moved) { box.scrollLeft += pull(hold.x, r.left, r.right); box.scrollTop += pull(hold.y, r.top, r.bottom); follow(); }
    requestAnimationFrame(push);
  };
  ship.addEventListener('pointerdown', e => {
    e.stopPropagation();
    if (hold || e.button) return;
    const r = ship.getBoundingClientRect();
    moved = false; ship.classList.remove('arrive'); ship.setPointerCapture(e.pointerId);
    hold = { id: e.pointerId, x: e.clientX, y: e.clientY, from: [e.clientX, e.clientY], dx: e.clientX - r.left - r.width / 2, dy: e.clientY - r.top - r.height / 2 };
    requestAnimationFrame(push);
  });
  ship.addEventListener('pointermove', e => {
    if (e.pointerId !== hold?.id) return;
    hold.x = e.clientX; hold.y = e.clientY;
    if (!moved && Math.hypot(e.clientX - hold.from[0], e.clientY - hold.from[1]) > 6) { moved = true; ship.classList.add('held'); }
    if (moved) follow();
  });
  const drop = keep => e => {
    if (e.pointerId !== hold?.id) return;
    const at = hold.at; hold = null; ship.classList.remove('held');
    if (moved && keep && at) { [S.ship.x, S.ship.y] = at.map(n => Math.round(n * 10) / 10); store(); play('tap'); }
    put(S.ship.x, S.ship.y);
  };
  ship.addEventListener('pointerup', drop(true)); ship.addEventListener('pointercancel', drop(false));
  ship.addEventListener('click', e => { if (moved && e.detail) e.stopPropagation(); moved = false; }); // letting go after a drag is not a tap
}

function placeSheet({ id }) {
  const p = PLACES.find(q => q.id === id);
  return [p.name, `<img class="px place-pic" src="${scene(p.pic)}" alt=""><p class="place-land">${esc(p.land)}</p><p class="place-text">${esc(p.text)}</p><div class="row">${btn('close', 'Back to the map', {}, 'gold wide')}</div>`];
}
/** The place that was tapped. Dots can be close together, so the nearest one wins. */
function placeNear(x, y, zoom) {
  let best = null, least = Math.max(9, 24 / zoom);
  for (const p of PLACES) {
    const d = Math.hypot(x - p.x, y > p.y ? y - p.y : Math.max(0, p.y - y - 8)); // the drawing above a dot counts too
    if (d < least || (best && d === least && Math.abs(y - p.y) < Math.abs(y - best.y))) { best = p; least = d; }
  }
  return best;
}
/** Zooms while the spot under (x, y) on the glass stays where it is. */
function zoomMap(zoom, x, y) {
  const box = $('.map-box'), world = $('.world'), was = mapView.now;
  const area = box.getBoundingClientRect(), a = world.getBoundingClientRect();
  x ??= area.left + area.width / 2; y ??= area.top + area.height / 2;
  const now = clamp(zoom, mapView.fit, MAP_MOST), px = (x - a.left) / was, py = (y - a.top) / was;
  mapView.now = now; mapView.zoom = now <= mapView.fit ? 0 : now;
  world.style.width = `${WORLD_W * now}px`; world.style.height = `${WORLD_H * now}px`;
  const z = world.getBoundingClientRect();
  box.scrollLeft += z.left + px * now - x; box.scrollTop += z.top + py * now - y;
}
/** Remembers which part of the map is showing, just before the page is drawn again. */
function keepMapSpot() { const box = $('.map-box'); if (box) { mapView.x = box.scrollLeft; mapView.y = box.scrollTop; } }
/** Puts the picture in and gets fingers and mouse working. Runs each time the page is drawn. */
function readyMap() {
  const box = $('.map-box'), world = $('.world');
  world.prepend(paintWorld());
  const size = () => {
    mapView.fit = Math.min(box.clientWidth / WORLD_W, box.clientHeight / WORLD_H);
    mapView.now = clamp(mapView.zoom || mapView.fit, mapView.fit, MAP_MOST);
    world.style.width = `${WORLD_W * mapView.now}px`; world.style.height = `${WORLD_H * mapView.now}px`;
  };
  size();
  box.scrollLeft = mapView.x; box.scrollTop = mapView.y;
  new ResizeObserver(() => { if (box.isConnected) size(); }).observe(box);

  readyShip(box, world);

  let dragged = false, from = null, pinch = null;
  box.addEventListener('click', e => {
    if (e.target.closest('.spot, .airship') || dragged) return; // a dot picked with the keyboard is handled like any button
    const a = world.getBoundingClientRect(), p = placeNear((e.clientX - a.left) / mapView.now, (e.clientY - a.top) / mapView.now, mapView.now);
    if (p) acts.place({ id: p.id });
  });
  box.addEventListener('pointerdown', e => { dragged = false; if (e.pointerType === 'mouse' && e.button === 0) from = [e.clientX, e.clientY, box.scrollLeft, box.scrollTop]; });
  box.addEventListener('pointermove', e => {
    if (!from) return;
    if (!e.buttons) { from = null; return; }
    const dx = e.clientX - from[0], dy = e.clientY - from[1];
    if (Math.hypot(dx, dy) > 5) dragged = true;
    if (dragged) { box.scrollLeft = from[2] - dx; box.scrollTop = from[3] - dy; }
  });
  box.addEventListener('pointerup', () => { from = null; });
  const span = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  box.addEventListener('touchstart', e => { if (e.touches.length === 2) { e.preventDefault(); pinch = { far: span(e.touches), zoom: mapView.now }; } }, { passive: false });
  box.addEventListener('touchmove', e => {
    if (!pinch || e.touches.length !== 2) return;
    if (e.cancelable) e.preventDefault();
    const [p, q] = e.touches;
    zoomMap(pinch.zoom * span(e.touches) / pinch.far, (p.clientX + q.clientX) / 2, (p.clientY + q.clientY) / 2);
  }, { passive: false });
  for (const end of ['touchend', 'touchcancel']) box.addEventListener(end, () => { pinch = null; });
}

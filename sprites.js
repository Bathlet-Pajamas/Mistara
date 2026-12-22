'use strict';
/* Pixel art. Rows of 8 letters are mirrored to make 16 wide; rows of 16 are used as they are.
   a = main color, b = darker main, c = second color, . = see-through. Other letters are in INK. */
const INK = {
  k: '#120c30', w: '#ffffff', e: '#1d1440', s: '#ffd0a6', n: '#8a5636', r: '#ff4f5e', y: '#ffd23f', o: '#ff9a3d',
  g: '#b8c4d8', d: '#4a4f6e', h: '#3a2230', m: '#8f5a34', p: '#ff9ad5',
};
const ART = {
  hero: '...k...k|..kyk.ky|..kyykyy|.kyyyyyy|..kyyyyy|..kysyss|..kssess|..kssess|...kssss|..kkkaaa|.kggkaaa|.kssbaaa|.kskkmmm|..k.kbbb|....kbbk|...kmmk.',
  tifa: '....kkkk|...khhhh|..khhhhh|..khhhhh|..khhshh|..khssss|..khsess|..khsess|..khkssr|..khkwww|.khkswww|.khrkwww|.khrkddd|..k.kddd|....kssk|...krrk.',
  barret: '....kkkkkkkk....|...kddddddddk...|...knnnnnnnnk...|...knnnnnnnnk...|...knennnnenk...|...knnnnnnnnk...|...kddnwwnddk...|..kkddddddddkk..|.kaaakddddkaaak.|knnkaaaaaaaaknnk|knnkaaaaaaaaknnk|knnkaaaaaaaakggk|.kkkmmmmmmmmkggk|...kbbbbbbbbkggk|...kbbbkkbbbkkgk|..kddddkkddddkk.',
  aeris: '....kkaa|...kmmka|..kmmmmm|..kmmmmm|..kmmssm|..kmssss|..kmsess|..kmsess|..kmksss|..kkrraa|.krrkraa|.kskkaaa|..k.kaaa|...kaaaa|...kaaaa|...kkmmk',
  keeper: '....kkkk|...kaaaa|..kaaaaa|..kccccc|..kkssss|...ksess|...kssss|...kswww|..kwwwww|..kkwwww|.kaakwww|.kaakkkk|.kaakccc|.kskkccc|..kkmmmm|..kkkkkk',
  guard: '....kkkk|...kaaaa|..kaaaaa|..kaaccc|..kkcccc|...kssss|...kssss|....kkkk|..kkaaaa|.kaabaaa|.kaakaaa|.kbbkaac|.kwwkddd|..kkkbbb|....kbbk|...kddk.',
  fighter: '....k.k.|...kckck|...kcccc|..kccccc|..kcssss|..kcsess|...kssss|....kkkk|..kggaaa|.kgggaaa|.kaakaaa|.ksskaaa|..kkkmmm|....kbbb|....kbbk|...kddk.',
  silver: '....kkkk|...kcccc|..kccccc|..kccscc|..kcssss|..kcsess|..kcssss|..kcckkk|.kccgaaa|.kcggaas|.kcaakas|.kcaakaa|.kckkgmm|..k.kaaa|...kaaak|...kkkk.',
  mage: '.......k|......ka|.....kaa|....kaaa|...kaaaa|.kkkcccc|kaaaaaaa|.kkkdddd|...kdydd|...kdydd|..kkdddd|.kaaaaaa|.kaabaac|.kssbaac|..kkaaac|...kkkkk',
  walker: '.....kkk|...kkggg|..kaaaaa|.kaaaaaa|.kaakkkk|.kaakccc|.kaakkkk|.kbbbbbb|kgkbbbbb|kgkkgggg|kgkkaaaa|kkk.kaak|...kggk.|...kggk.|..kaaak.|..kkkkk.',
  drone: '........|......kk|......kg|.kk..kaa|kggkkaaa|kgggkaaa|.kggkakk|..kkakcc|...kakcw|...kakcc|...kbbkk|....kbbb|.....kkg|......ky|.......k|........',
  tank: '........|.......k|......kg|......kg|....kkkg|...kaaaa|..kaakcc|..kaakcc|kkkkaaaa|kaaakkkk|kaaaaaaa|kbbbbbbb|kkkkkkkk|kdgdgdgd|kgdgdgdg|.kkkkkkk',
  hound: '..k.....|.kak....|.kaak..k|.kacakka|.kaaaaaa|..kaaaaa|..kayeaa|..kaaaaa|...kaaww|...kawwe|....kwww|....kkrr|..kaakkk|..kaaaaa|..kabkab|..kkkkkk',
  frog: '........|........|..kkk...|.kwwwk..|.kwewkkk|.kwwwaaa|.kaaaaaa|kaaaaaaa|kakaaaaa|kaakkkkk|kaaacccc|.kaccccc|.kkacccc|kaakkccc|kaaakkkk|kkkkk...',
  bird: '......ky|.....kyk|......kk|.....kaa|k....kae|kk...kaa|kakk.kao|kaaakkao|kabaaaaa|.kabaaaa|.kbabaac|..kbkacc|...kkacc|....kaac|.....kok|....kook',
  snake: '....kkkk|...kaaaa|..kaaaaa|..kayeaa|..kaaaaa|..kaaaka|...kaaaa|....kkkr|.....kcr|.....kcc|..kkkkcc|.kaaaacc|kabaabaa|kaaaaaaa|kbbbbbbb|.kkkkkkk',
  dragon: '.k...k..|.kk.kck.|kak.kckk|kaakkcaa|kaaakaaa|kabakaye|kbaakaaa|kaabkaaa|kbakkaak|kab.kaaa|kkkkkwkw|..kaakcc|.kaaaacc|.kaabacc|.kaaabcc|.kwkwkkk',
  ghost: '.....kkk|...kkaaa|..kaaaaa|..kaaaaa|.kaaeeaa|.kaaeeaa|.kaaaaaa|.kaaaaee|kaaaaaee|kakaaaaa|.kkaaaaa|..kaaaaa|..kbaaba|..kbabab|..kbkkbk|...k..k.',
  bomb: '.......y|......oy|....k.oo|...koooo|..kkaaaa|.kaaaaaa|.kaaaaaa|kaayyaaa|kaaayeaa|kaaaaaaa|kakwkwkw|kaakkkkk|.kakwkwk|.kbaaaaa|..kkbbbb|....kkkk',
  cactus: '......kk|.....kaa|....kaaa|....kaea|....kaea|....kaaa|kkk.kaae|kakkkaae|kaaaaaaa|kkkkkaba|....kaaa|....kaba|....kaaa|...kaakk|..kaak..|..kkk...',
  plant: '..kk..kk|.kak.kaa|.kakkaaa|..kaaaaa|.kaayeaa|.kaaaaaa|kaaaaaaa|kakkkkkk|kkwkwkwk|kkrrrrrr|kkwkwkwk|kakkkkkk|.kaaaaaa|kabkabka|kakkbkab|kk.kk.kk',
  imp: '........|k......k|kck...ka|.kkaaaaa|.kaaaaaa|kaaaaaaa|kaayyaaa|kaayeaaa|kaaaaaaa|kakwwwww|.kakkkkk|..kaaaaa|...kkccc|..kakccc|..kkkaak|...kkkk.',
  beast: 'kk......|kwk..kkk|kwwkkccc|.kwwaacc|..kaaaaa|..kayeaa|..kaaaaa|.kaaaabb|kaaakkkk|kaabkwkw|kaabkkkk|kaaabaaa|kaaaaaaa|kabakkab|kaak.kaa|kwwk.kww',
  turtle: '.....kkk|....kaaa|...kaaaa|...kayea|...kaaaa|....kaoo|..kkkkoo|.kbbcccc|kbbccccc|kakccbcc|kakccccb|kkkccbcc|.kbbcccc|..kkbbbb|..kaakkk|..kkk...',
  lantern: '......kk|....kkaa|...kaaaa|..kaaaaa|..kayyaa|..kayeaa|..kaaaaa|...kaaoo|...kkkkk|..kccccc|.kcccccc|.kakcccc|yykkcccc|yykkcccc|kkkccccc|..kkaakk',
  scorpion: '......kk|......kr|.....kak|kk..kak.|kakkkaak|kaak.kaa|.kak.kaa|kaakkaaa|kakkaaaa|.kkaaakc|k.kaaakc|kkkaaaaa|.k.kbbbb|kkkkkbbb|k.k..kkk|..k.....',
  bug: '..k.....|...k....|....kkkk|...kaaaa|..kayeaa|..kaaaaa|...kkwkw|.kkaaaaa|k.kacaac|kkkaaaaa|..kacaac|kkkaaaaa|k.kacaac|kkkbaaaa|k..kbbbb|....kkkk',
  golem: '....kkkk|...kaaaa|...kaaba|...kacca|...kaaaa|kkkkkbbb|kaaakaaa|kabakaab|kaaakaaa|kkkkkaba|kaakkaaa|kaabkbbb|kaaakkkk|kkkkaaak|...kabak|...kkkkk',
  wall: 'kkkkkkkk|kaabaaab|kbbbbbbb|kaakkkaa|kakrrkaa|kakryrka|kaakkkaa|kabaaaak|kaaaaakk|kbakkkkk|kaakwkwk|kaakkkkk|kbakwkwk|kaaakkkk|kabaaaba|kkkkkkkk',
};
/* 8x8 icons, used as they are */
const ICONS = {
  potion: '..kkkk..|...ww...|..kwwk..|.kwwwwk.|kaaaaaak|kawaaaak|kaaaaaak|.kkkkkk.',
  star: '...kk...|..kaak..|kkkaakkk|kaaaaaak|.kaaaak.|.kaaaak.|kaakkaak|kkk..kkk',
  grenade: '.....oy.|....k.o.|..kkk...|.kaaakk.|kawaaaak|kaaaaaak|kaaaaaak|.kkkkkk.',
  feather: '.....kkk|...kkaak|..kaaabk|.kaaabk.|.kaabbk.|.kabkk..|.kk.....|k.......',
  bag: '..kkkk..|...aa...|..kaak..|.kaaaak.|kaaccaak|kaaccaak|kaaaaaak|.kkkkkk.',
  gem: '........|.kkkkkk.|kawaaabk|kkkkkkkk|kaaabbbk|.kaabbk.|..kabk..|...kk...',
  sword: '......kk|.....kwk|....kwgk|k..kwgk.|kkkwgk..|.kkkk...|kmkkk...|kk......',
  glove: '.kkkkk..|kakakak.|kakakak.|kaaaaakk|kaaaaaak|.kaaaak.|.kwwwk..|.kkkkk..',
  gun: '........|kkkkkkk.|kggggggk|kkkkkggk|..kakgk.|..kkaak.|...kaak.|...kkkk.',
  rod: '.....kkk|....kaak|....kaak|....kkk.|...kmk..|..kmk...|.kmk....|.kk.....',
  shield: 'kkkkkkkk|kaaccaak|kaaccaak|kcccccck|kaaccaak|.kaccak.|..kaak..|...kk...',
  coin: '..kkkk..|.kyyyyk.|kywwyyyk|kywyyook|kyyyyook|kyyyoook|.kooook.|..kkkk..',
  book: 'kkkkkkk.|kaaaakwk|kayyakwk|kayyakwk|kaaaakwk|kkkkkkwk|.kwwwwwk|..kkkkkk',
  map: 'kkkkkkkk|kaaakaak|kaccaaak|kacccaak|kaacaark|kaaaaaak|kakaaaak|kkkkkkkk',
  heart: '.kk..kk.|kaakkaak|kawaaaak|kaaaaaak|.kaaaak.|..kaak..|...kk...|........',
};

const spriteCache = {};
function darker(hex) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v * 0.66)).join()})`;
}
/** Returns an image address for a sprite or icon in the given colors. */
function pixels(name, main = '#5b8cff', second = '#ffd23f') {
  const id = name + main + second;
  if (spriteCache[id]) return spriteCache[id];
  const icon = ICONS[name] && !ART[name];
  const rows = (icon ? ICONS[name] : ART[name]).split('|')
    .map(r => icon || r.length === 16 ? r : r + [...r].reverse().join(''));
  const canvas = document.createElement('canvas');
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  const ctx = canvas.getContext('2d');
  const colors = { ...INK, a: main, b: darker(main), c: second };
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    ctx.fillStyle = colors[ch];
    ctx.fillRect(x, y, 1, 1);
  }));
  return spriteCache[id] = canvas.toDataURL();
}

/* Battle backgrounds, painted as tiny pictures and scaled up.
   Each has a sky, a ground, and maybe far and near hills. "draw" adds the special things: b is the paint box.
   A phone shows roughly the middle (x 24 to 104) of the 128 wide picture, and enemies stand in front of the lower half. */
const SCENES = {
  Meadow: { sky: ['#3f7bff', '#6fb2ff', '#a8dcff', '#e4f7ff'], far: '#6a9be0', near: '#3f9a6a', ground: ['#4fbf5a', '#3da34c'], bits: '#8ee86b', sun: '#fff3a8' },
  City: { sky: ['#120c30', '#23164f', '#3d2170', '#6a2f86'], far: '#241a50', near: '#17103a', ground: ['#4a4f6e', '#3b3f5c'], bits: '#7dffb0', stars: true, blocks: true },
  Reactor: {
    sky: ['#06140f', '#0a2018', '#0e2c20', '#123a2a'], ground: ['#3d4d4a', '#2a3735'], floor: 'tiles',
    draw(b) {
      for (const x of [4, 26, 96, 118]) { b.dot(x, 0, 7, 54, '#2f4a44'); b.dot(x + 1, 0, 2, 54, '#58807a'); for (let y = 8; y < 54; y += 14) b.dot(x - 1, y, 9, 3, '#1b2e2a'); }
      b.dot(43, 2, 42, 52, '#1c3a34'); b.dot(47, 6, 34, 44, '#12c878'); b.dot(47, 6, 34, 8, '#0b7a4c');
      for (let i = 0; i < 26; i++) b.dot(48 + b.rand() * 30, 14 + b.rand() * 34, 2, 2, b.rand() < .5 ? '#9dffcf' : '#4dffaa');
      for (const x of [55, 64, 73]) b.dot(x, 6, 1, 44, '#1c3a34');
      b.dot(0, 28, 43, 3, '#6f8a84'); b.dot(85, 28, 43, 3, '#6f8a84');
      for (let x = 2; x < 128; x += 7) if (x < 42 || x > 84) b.dot(x, 20, 1, 8, '#6f8a84');
      b.dot(0, 20, 43, 1, '#6f8a84'); b.dot(85, 20, 43, 1, '#6f8a84');
    },
  },
  'Train Station': {
    sky: ['#0d0b26', '#15123a', '#1e1a4c', '#29235c'], ground: ['#4c4a5e', '#3a384a'], stars: true,
    draw(b) {
      b.dot(0, 18, 128, 34, '#2f5f9a'); b.dot(0, 16, 128, 4, '#7f93b8'); b.dot(0, 42, 128, 4, '#d9483f'); b.dot(0, 50, 128, 4, '#17152c');
      for (let x = 4; x < 128; x += 20) { b.dot(x, 24, 13, 12, '#1a3357'); b.dot(x + 1, 25, 11, 10, '#ffe08a'); b.dot(x + 6, 25, 1, 10, '#1a3357'); }
      b.dot(58, 22, 14, 28, '#24497a'); b.dot(64, 22, 1, 28, '#122a4a');
      for (let x = 0; x < 128; x += 8) b.dot(x, 57, 5, 7, '#6b4a34');
      b.dot(0, 58, 128, 1, '#c3ccd8'); b.dot(0, 62, 128, 1, '#c3ccd8');
      for (const x of [30, 97]) { b.dot(x, 4, 2, 50, '#120c30'); b.dot(x - 4, 3, 10, 3, '#120c30'); b.dot(x - 3, 6, 8, 3, '#fff3a8'); }
    },
  },
  Slums: {
    sky: ['#1a1526', '#241c33', '#33273f', '#4a3646'], ground: ['#6b5647', '#574539'], bits: '#8c7562',
    draw(b) {
      b.dot(0, 0, 128, 11, '#2c2a3a'); b.dot(0, 11, 128, 2, '#12101c');
      for (let x = 5; x < 128; x += 13) b.dot(x, 8, 3, 2, x % 2 ? '#7dffb0' : '#ffd23f');
      b.dot(60, 11, 9, 43, '#2c2a3a'); b.dot(62, 11, 2, 43, '#46435a');
      b.cone(22, 34, 44, 20, '#4b4152'); b.cone(108, 30, 40, 24, '#40384a');
      for (let i = 0; i < 30; i++) b.dot(4 + b.rand() * 36, 44 + b.rand() * 9, 3, 2, ['#8a6a4a', '#6f7a8c', '#a34a3a'][b.rand() * 3 | 0]);
      b.dot(72, 30, 32, 24, '#7a5a3e'); b.dot(70, 27, 36, 4, '#a3483a'); b.dot(84, 40, 8, 14, '#2a1c1a'); b.dot(75, 36, 6, 6, '#ffd98a'); b.dot(95, 36, 6, 6, '#ffd98a');
      b.dot(76, 20, 24, 6, '#241a50'); b.dot(78, 22, 20, 2, '#ff5dba');
    },
  },
  'Flower Church': {
    sky: ['#4a3b34', '#57463c', '#655145', '#735d4e'], ground: ['#8a6644', '#735338'], floor: 'planks', bits: '#ffe35c',
    draw(b) {
      for (const [x, c] of [[29, '#ff7a8a'], [55, '#ffd76a'], [81, '#7ab8ff']]) {
        b.disc(x + 9, 12, 9, '#33271f'); b.dot(x, 12, 19, 32, '#33271f');
        b.disc(x + 9, 12, 7, c); b.dot(x + 2, 12, 15, 30, c); b.dot(x + 2, 22, 15, 6, '#bff0ff'); b.dot(x + 9, 5, 1, 37, '#33271f'); b.dot(x + 2, 21, 15, 1, '#33271f'); b.dot(x + 2, 31, 15, 1, '#33271f');
      }
      for (const x of [16, 107]) { b.dot(x, 0, 6, 54, '#8f7864'); b.dot(x + 1, 0, 2, 54, '#b59b84'); }
      for (let y = 6; y < 80; y++) b.dot(40 + y * .35, y, 26, 1, 'rgba(255,244,190,.16)');
      b.disc(64, 88, 34, '#3f8f4a');
      for (let i = 0; i < 70; i++) b.dot(32 + b.rand() * 64, 62 + b.rand() * 25, 2, 2, b.rand() < .6 ? '#ffe35c' : '#ffffff');
    },
  },
  'Dorfer Lab': {
    sky: ['#26304a', '#2d3856', '#344062', '#3b496e'], ground: ['#8b97b0', '#707c96'], floor: 'tiles',
    draw(b) {
      for (let x = 0; x < 128; x += 16) b.dot(x, 0, 1, 54, '#1c2438');
      for (const [x, c, l] of [[25, '#2bd6a0', '#a8ffe4'], [83, '#b35bff', '#e6c4ff']]) {
        b.dot(x, 6, 22, 48, '#141a2b'); b.dot(x + 3, 11, 16, 38, c); b.dot(x + 4, 11, 2, 38, l);
        for (let i = 0; i < 9; i++) b.dot(x + 6 + b.rand() * 11, 13 + b.rand() * 33, 2, 2, l);
        b.dot(x - 1, 4, 24, 5, '#8b97b0'); b.dot(x - 1, 49, 24, 5, '#8b97b0');
      }
      b.dot(51, 12, 28, 18, '#141a2b'); b.dot(53, 14, 24, 14, '#0d3a2a');
      for (let x = 0; x < 22; x++) b.dot(54 + x, 21 - Math.round(Math.sin(x * .9) * 4), 1, 2, '#7dffb0');
      b.dot(50, 42, 30, 12, '#5b6784'); for (let i = 0; i < 9; i++) b.dot(53 + i * 3, 45, 2, 2, ['#ff5d6e', '#ffd23f', '#4be38a'][i % 3]);
    },
  },
  'Bird Farm': {
    sky: ['#4a93ff', '#7dbcff', '#b5e0ff', '#eefaff'], far: '#7fb8d8', near: '#6abf6a', ground: ['#79c653', '#62ad43'], bits: '#e8e06a',
    draw(b) {
      b.dot(68, 28, 34, 26, '#c8443a'); b.cone(85, 16, 42, 13, '#8a2c2c'); b.dot(79, 38, 13, 16, '#5a1f1f'); b.dot(79, 38, 13, 1, '#fff'); b.dot(85, 38, 1, 16, '#fff'); b.dot(82, 22, 6, 6, '#fff3a8');
      for (let x = 0; x < 66; x += 9) b.dot(x, 44, 3, 13, '#fff1d6'); b.dot(0, 47, 66, 2, '#e8d3ad'); b.dot(0, 52, 66, 2, '#e8d3ad');
      for (const x of [31, 49]) { b.disc(x, 40, 5, '#ffd23f'); b.dot(x + 3, 29, 3, 9, '#ffd23f'); b.disc(x + 5, 28, 3, '#ffd23f'); b.dot(x + 8, 28, 3, 2, '#ff9a3d'); b.dot(x + 5, 27, 1, 1, '#120c30'); b.dot(x - 7, 36, 4, 3, '#ffe88a'); }
    },
  },
  Swamp: {
    sky: ['#2b3b3a', '#3c5248', '#566f54', '#7d8f60'], far: '#3a5244', near: '#2a4036', ground: ['#3c6a50', '#2f5643'], bits: '#9fc46a',
    draw(b) {
      b.ring(64, 50, 22, 7, '#5a3f7a'); b.ring(64, 50, 20, 2, '#8d6bb0'); b.dot(30, 54, 68, 8, '#3c6a50');
      for (const x of [18, 100]) { b.dot(x, 10, 5, 46, '#1f1a1c'); b.dot(x - 8, 18, 9, 2, '#1f1a1c'); b.dot(x - 8, 12, 2, 7, '#1f1a1c'); b.dot(x + 4, 24, 10, 2, '#1f1a1c'); b.dot(x + 12, 17, 2, 8, '#1f1a1c'); }
      for (let i = 0; i < 26; i++) { const x = b.rand() * 128; b.dot(x, 50 + b.rand() * 6, 1, 8, '#6f8f3f'); }
      for (let i = 0; i < 7; i++) b.dot(b.rand() * 110, 60 + b.rand() * 24, 16, 2, '#5f9a7c');
    },
  },
  Beach: {
    sky: ['#2f8dff', '#5fb8ff', '#9be0ff', '#dff8ff'], ground: ['#ffe2a0', '#f0cc82'], bits: '#fff6da', sun: '#fff3a8',
    draw(b) {
      b.dot(0, 36, 128, 18, '#2a9fd8'); for (let i = 0; i < 24; i++) b.dot(b.rand() * 124, 38 + b.rand() * 14, 6, 1, '#8fe4ff'); b.dot(0, 53, 128, 3, '#ffffff');
      b.dot(62, 34, 14, 4, '#a3483a'); b.dot(68, 18, 1, 16, '#5a3a24'); b.half(70, 19, 9, 13, '#ffffff');
      for (const [x, lean] of [[24, 1], [104, -1]]) {
        for (let y = 0; y < 40; y++) b.dot(x + lean * (y / 40) ** 2 * -5, 18 + y, 4, 1, y % 5 ? '#a5713f' : '#7d5230');
        for (const [dx, dy] of [[-15, 5], [-13, -4], [0, -8], [13, -4], [15, 5]]) for (let k = 0; k <= 15; k++) b.dot(x + 1 + dx * k / 15, 17 + dy * k / 15 + (k / 6) ** 2 * .7, 3, 3, k % 3 ? '#2f9a4a' : '#4fc463');
      }
    },
  },
  Desert: {
    sky: ['#ff8a4a', '#ffa85c', '#ffc87a', '#ffe6a8'], far: '#e0985a', near: '#d08448', ground: ['#efbf76', '#dba75e'], bits: '#fff0c4', sun: '#fff6d0',
    draw(b) {
      for (const [x, y, h] of [[30, 22, 34], [94, 30, 26]]) { b.dot(x, y, 6, h, '#3f8a4a'); b.dot(x + 1, y, 1, h, '#7ac46a'); b.dot(x - 7, y + 8, 4, 9, '#3f8a4a'); b.dot(x - 7, y + 15, 8, 4, '#3f8a4a'); b.dot(x + 9, y + 5, 4, 9, '#3f8a4a'); b.dot(x + 5, y + 12, 8, 4, '#3f8a4a'); }
      b.disc(58, 58, 5, '#fff8e8'); b.dot(55, 57, 2, 3, '#5a3a24'); b.dot(60, 57, 2, 3, '#5a3a24'); b.dot(55, 62, 7, 3, '#fff8e8');
    },
  },
  'Gold Saucer': {
    sky: ['#1a0c40', '#33145e', '#5a1f7c', '#8a3390'], ground: ['#8a3a9a', '#c9a13a'], floor: 'checks', stars: true,
    draw(b) {
      b.dot(60, 14, 9, 40, '#c98a1f'); b.dot(62, 14, 2, 40, '#ffe08a');
      for (const [y, r] of [[44, 34], [31, 25], [19, 16]]) { b.oval(64, y, r, 5, '#e0a52a'); b.oval(64, y - 2, r - 3, 3, '#ffe08a'); for (let x = -r + 3; x < r; x += 6) b.dot(64 + x, y + 2, 2, 2, '#ff5dba'); }
      b.disc(64, 9, 6, '#ffd23f'); b.dot(63, 0, 2, 5, '#fff');
      for (const [x, y, c] of [[34, 14, '#ff5d6e'], [97, 11, '#5df2ff'], [24, 32, '#7dffb0'], [104, 30, '#ffd23f']]) for (let a = 0; a < 6.28; a += .785) for (const d of [3, 6, 9]) b.dot(x + Math.cos(a) * d, y + Math.sin(a) * d, 1, 1, d === 9 ? '#fff' : c);
    },
  },
  'Red Canyon': {
    sky: ['#2a1a52', '#6a2f6a', '#c2554a', '#ff9a54'], ground: ['#b8603c', '#9c4c30'], bits: '#e08a54', stars: true,
    draw(b) {
      for (const [x, y, w, c] of [[0, 20, 34, '#8a3a30'], [98, 14, 34, '#7c3230'], [40, 34, 56, '#a34a34']]) { b.dot(x, y, w, 60 - y, c); for (let k = y + 5; k < 54; k += 6) b.dot(x, k, w, 1, 'rgba(0,0,0,.18)'); b.dot(x, y, w, 2, 'rgba(255,220,160,.35)'); }
      b.disc(68, 32, 11, '#d8c0a0'); b.dot(56, 33, 25, 4, '#a88a6a'); b.dot(66, 21, 3, 10, '#4a2f3a'); for (let k = 0; k < 16; k++) b.dot(70 + k, 26 - k * .7, 5, 4, k > 12 ? '#ffd23f' : '#6a7a94');
      b.dot(27, 57, 16, 3, '#4a2a20'); b.cone(35, 42, 13, 15, '#ff7a2b'); b.cone(35, 48, 7, 9, '#ffe35c');
      for (const x of [24, 99]) { b.dot(x, 34, 4, 5, '#ffd98a'); b.dot(x + 6, 42, 4, 5, '#ffd98a'); }
      b.dot(0, 54, 27, 1, '#9c4c30');
    },
  },
  'Spooky Mansion': {
    sky: ['#120a2a', '#22134a', '#3a2068', '#5a3484'], far: '#2a1a50', near: '#1c1238', ground: ['#3a4a44', '#2c3a36'], bits: '#5f7a6a', stars: true,
    draw(b) {
      b.disc(98, 14, 9, '#fff6cf'); b.disc(95, 12, 2, '#e8d8a0');
      b.dot(40, 24, 50, 32, '#150e28'); b.cone(46, 8, 20, 17, '#0d081c'); b.cone(84, 8, 20, 17, '#0d081c'); b.cone(65, 14, 34, 12, '#0d081c'); b.dot(38, 24, 17, 32, '#1b1232'); b.dot(76, 24, 17, 32, '#1b1232');
      for (const [x, y] of [[44, 29], [82, 29], [59, 30], [68, 30], [44, 41], [82, 41]]) { b.dot(x, y, 5, 7, '#ffcf5a'); b.dot(x + 2, y, 1, 7, '#150e28'); }
      b.dot(61, 42, 9, 14, '#5a2f2a');
      b.dot(24, 16, 4, 40, '#0d081c'); b.dot(16, 22, 9, 2, '#0d081c'); b.dot(27, 27, 9, 2, '#0d081c'); b.dot(34, 20, 2, 8, '#0d081c'); b.dot(16, 14, 2, 9, '#0d081c');
      for (const [x, y] of [[74, 6], [32, 9], [84, 18]]) { b.dot(x, y, 2, 2, '#0d081c'); b.dot(x - 3, y - 1, 3, 1, '#0d081c'); b.dot(x + 2, y - 1, 3, 1, '#0d081c'); }
      for (let x = 0; x < 128; x += 6) if (x < 34 || x > 92) b.dot(x, 48, 1, 9, '#0d081c'); b.dot(0, 51, 36, 1, '#0d081c'); b.dot(93, 51, 36, 1, '#0d081c');
    },
  },
  'Jungle Temple': {
    sky: ['#2f8a9a', '#5fb8a8', '#a0dcae', '#e0f4c0'], far: '#4f9a7a', near: '#2f7a52', ground: ['#5a9a4a', '#48843c'], bits: '#a8d85a',
    draw(b) {
      for (let i = 0; i < 6; i++) { b.dot(30 + i * 5, 46 - i * 7, 68 - i * 10, 8, i % 2 ? '#b8a878' : '#a39468'); b.dot(30 + i * 5, 46 - i * 7, 68 - i * 10, 1, '#dccf9c'); }
      b.dot(58, 14, 12, 40, '#7d7050'); for (let y = 16; y < 54; y += 3) b.dot(58, y, 12, 1, '#cfc08c'); b.dot(60, 5, 8, 8, '#2a2030'); b.dot(62, 7, 1, 2, '#ff5d6e'); b.dot(65, 7, 1, 2, '#ff5d6e');
      for (const [x, y] of [[12, 34], [22, 44], [28, 52], [116, 34], [106, 44], [100, 52]]) { b.disc(x, y, 9, '#1f6a3f'); b.disc(x - 2, y - 2, 5, '#3a9a52'); }
      for (const x of [18, 25, 103, 111]) b.dot(x, 0, 1, 14 + x % 9, '#2f7a3a');
    },
  },
  'Crystal Forest': {
    sky: ['#0c1a40', '#14305e', '#1f4f80', '#3a7fa8'], ground: ['#4a7a94', '#3b667f'], bits: '#dffaff', stars: true,
    draw(b) {
      for (const [x, w, c] of [[8, 6, '#7fb8d0'], [26, 8, '#c4ecf4'], [47, 5, '#8fc4d8'], [76, 5, '#8fc4d8'], [94, 8, '#c4ecf4'], [116, 6, '#7fb8d0']]) {
        b.dot(x, 6, w, 50, c); b.dot(x + 1, 6, 1, 50, '#ffffff');
        for (const [y, s] of [[14, -1], [20, 1], [30, -1]]) for (let k = 0; k < 11; k++) b.dot(x + (s > 0 ? w : 0) + s * k, y - k * .7, 2, 2, c);
        b.dot(x - 2, 54, w + 4, 3, c);
      }
      for (let i = 0; i < 34; i++) { const x = b.rand() * 126, y = b.rand() * 50; b.dot(x, y, 2, 2, b.rand() < .5 ? '#bff6ff' : '#e8c8ff'); }
      b.disc(63, 34, 7, 'rgba(190,250,255,.35)'); b.disc(63, 34, 4, '#e8ffff');
    },
  },
  Harbor: {
    sky: ['#4a5f8a', '#7a8fb0', '#b0bccc', '#e8d8c0'], ground: ['#7a7f8c', '#666b78'], floor: 'tiles',
    draw(b) {
      b.dot(0, 40, 128, 14, '#2f5f80'); for (let i = 0; i < 16; i++) b.dot(b.rand() * 124, 42 + b.rand() * 10, 6, 1, '#6fa4c0');
      b.dot(76, 14, 52, 40, '#4c5264'); for (let y = 18; y < 52; y += 8) for (let x = 80; x < 126; x += 8) b.dot(x, y, 3, 3, b.rand() < .6 ? '#ffd98a' : '#2a2f3e');
      b.dot(16, 16, 66, 10, '#8a4a3a'); b.dot(16, 16, 66, 2, '#c47a5a'); b.dot(10, 14, 9, 14, '#6a342c'); b.dot(10, 18, 3, 6, '#1a1020'); b.dot(60, 26, 12, 6, '#5a3030');
      b.dot(24, 40, 32, 7, '#a33a34'); b.dot(28, 35, 14, 5, '#e8eef4'); b.dot(33, 29, 4, 6, '#d9a13a'); b.dot(27, 47, 26, 2, '#1f4560');
    },
  },
  Airship: {
    sky: ['#2a6fe8', '#4f9cff', '#8cc8ff', '#c8ecff'], ground: ['#b07a48', '#93623a'], floor: 'planks', sun: '#fff3a8',
    draw(b) {
      for (const [x, y] of [[34, 14], [80, 24], [22, 34], [58, 38], [106, 38]]) { b.oval(x, y, 13, 4, '#ffffff'); b.disc(x - 3, y - 3, 5, '#ffffff'); b.disc(x + 5, y - 2, 4, '#ffffff'); b.dot(x - 10, y + 3, 20, 1, '#cfe6fa'); }
      b.dot(61, 0, 6, 54, '#7a4a2a'); b.dot(62, 0, 1, 54, '#b07a48'); b.dot(40, 8, 48, 3, '#7a4a2a');
      for (let k = 0; k < 34; k++) { b.dot(60 - k, 11 + k * 1.25, 1, 1, '#4a3020'); b.dot(67 + k, 11 + k * 1.25, 1, 1, '#4a3020'); }
      b.dot(0, 44, 128, 3, '#d9a13a'); for (let x = 3; x < 128; x += 9) b.dot(x, 46, 3, 9, '#8a5a34');
    },
  },
  Underwater: {
    sky: ['#3fc0e0', '#2496c8', '#1670a8', '#0f5088'], ground: ['#c8b888', '#ac9c70'], bits: '#efe4bc',
    draw(b) {
      for (const x of [28, 60, 88]) for (let y = 0; y < 54; y++) b.dot(x - y * .3, y, 9, 1, 'rgba(220,255,255,.14)');
      b.oval(84, 40, 24, 9, '#c9593f'); b.dot(76, 26, 13, 7, '#a3452f'); b.dot(81, 19, 2, 8, '#a3452f'); b.dot(81, 19, 7, 2, '#a3452f'); for (const x of [70, 82, 94]) { b.disc(x, 40, 3, '#5a2a24'); b.disc(x, 40, 2, '#ffe08a'); }
      for (const [x, h] of [[24, 30], [31, 20], [38, 26], [104, 22], [12, 24], [116, 30]]) for (let y = 0; y < h; y++) b.dot(x + Math.sin(y * .5) * 2, 58 - y, 3, 1, y % 4 ? '#2f9a5a' : '#5fd07a');
      for (const [x, y, c] of [[44, 14, '#ffd23f'], [54, 22, '#ff8a5a'], [36, 26, '#ffd23f']]) { b.oval(x, y, 4, 2, c); b.dot(x + 4, y - 2, 2, 5, c); b.dot(x - 3, y - 1, 1, 1, '#120c30'); }
      for (let i = 0; i < 20; i++) b.dot(b.rand() * 126, b.rand() * 52, 2, 2, '#dff8ff');
    },
  },
  Cave: { sky: ['#160f2c', '#1f1740', '#2b2056', '#372a69'], far: '#2a1f52', near: '#1b1438', ground: ['#5a4a78', '#483a64'], bits: '#5df2ff',
    draw(b) {
      for (const [x, h, w] of [[8, 20, 12], [27, 14, 9], [42, 24, 11], [62, 11, 8], [80, 20, 11], [97, 13, 9], [113, 25, 13]]) for (let i = 0; i < h; i++) { const half = Math.ceil(w / 2 * (1 - i / h)); b.dot(x - half, i, half * 2, 1, '#0e0a20'); b.dot(x - half, i, 1, 1, '#4a3a78'); }
      for (const [x, y, h, c, l] of [[27, 34, 22, '#1fa8d8', '#a8f4ff'], [35, 42, 14, '#1fa8d8', '#a8f4ff'], [95, 36, 20, '#b04be0', '#f0c0ff'], [103, 43, 13, '#b04be0', '#f0c0ff']]) { b.cone(x, y, 7, 5, c); b.dot(x - 3, y + 5, 6, h - 5, c); b.dot(x - 2, y + 4, 1, h - 5, l); }
    } },
  Snow: { sky: ['#4a6fc0', '#7fa4e0', '#b7d2f5', '#e6f2ff'], far: '#cfe0f7', near: '#9db9e2', ground: ['#f2f8ff', '#d5e5f8'], bits: '#a9c6ea', stars: true,
    draw(b) {
      for (const [x, y] of [[26, 26], [13, 34], [104, 28], [117, 35]]) { b.dot(x - 1, y + 22, 3, 8, '#5a3a2a'); for (let k = 0; k < 3; k++) { b.cone(x, y + k * 7, 10 + k * 4, 9, '#2f6a5a'); b.cone(x, y + k * 7, 5 + k * 2, 4, '#ffffff'); } }
      b.dot(54, 40, 24, 15, '#7a4e34'); for (let y = 43; y < 55; y += 3) b.dot(54, y, 24, 1, '#5a3826'); b.cone(66, 29, 34, 11, '#ffffff'); b.dot(74, 25, 4, 9, '#6a5a5a'); b.dot(58, 44, 6, 5, '#ffd98a'); b.dot(68, 44, 6, 11, '#3a2218');
      for (const [x, y] of [[76, 20], [79, 15], [77, 10]]) b.disc(x, y, 2, '#dfe8f4');
    } },
  Volcano: { sky: ['#2a0c22', '#5a1430', '#9c2a30', '#e8603a'], far: '#4a1430', near: '#2c0d24', ground: ['#6a3a3a', '#532c30'], bits: '#ffb03d',
    draw(b) {
      b.cone(64, 14, 92, 41, '#2a0c1e'); b.dot(55, 14, 18, 9, '#2a0c1e'); b.dot(56, 13, 16, 3, '#ffd23f');
      for (let y = 15; y < 88; y++) { b.dot(62 + Math.sin(y * .3) * 3, y, 3 + y / 14, 1, '#ff6a2b'); b.dot(63 + Math.sin(y * .3) * 3, y, 1 + y / 40, 1, '#ffe35c'); }
      for (let i = 0; i < 26; i++) b.dot(44 + b.rand() * 40, b.rand() * 13, 2, 2, b.rand() < .5 ? '#ff7a2b' : '#ffd23f');
      for (const [x, y] of [[24, 70], [96, 64], [34, 82], [88, 80]]) { b.oval(x, y, 9, 2, '#ff6a2b'); b.oval(x, y, 5, 1, '#ffe35c'); }
    } },
  Lifestream: {
    sky: ['#04140f', '#08281e', '#0c4030', '#125a40'], ground: ['#2a3f3a', '#1f302c'], bits: '#7dffb0', stars: true,
    draw(b) {
      for (let arm = 0; arm < 4; arm++) for (let k = 0; k < 90; k++) { const a = arm * 1.571 + k * .06, d = 4 + k * .72; b.dot(64 + Math.cos(a) * d * 1.3, 30 + Math.sin(a) * d * .55, 3, 2, k % 3 ? '#2bd68a' : '#b8ffdc'); }
      b.disc(64, 30, 6, '#e8fff4');
      b.disc(92, 13, 9, '#7a1f1a'); b.disc(91, 12, 7, '#d9482b'); b.disc(89, 10, 3, '#ffb03d'); for (let k = 0; k < 14; k++) b.dot(99 + k * 1.5, 8 - k * .8, 3, 2, k % 2 ? '#ff7a2b' : '#ffd23f');
      for (const [x, y, w] of [[24, 24, 14], [30, 42, 10], [92, 38, 14]]) { b.dot(x, y, w, 4, '#4a5f58'); b.dot(x, y, w, 1, '#8fb0a4'); b.dot(x + 3, y + 4, w - 6, 3, '#2a3a36'); }
      b.dot(0, 54, 128, 34, '#2a3f3a'); b.dot(0, 54, 128, 1, '#7dffb0');
      for (let i = 0; i < 24; i++) b.dot(b.rand() * 120, 57 + b.rand() * 30, 7, 1, '#1f302c');
    },
  },
};
/** Simple brushes for the pictures above. Everything is made of small squares, so it stays pixel art. */
function paintBox(dot, rand) {
  const oval = (cx, cy, rx, ry, c) => { for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - (y / (ry + .5)) ** 2)); dot(cx - w, cy + y, w * 2 + 1, 1, c); } };
  return {
    dot, rand, oval,
    disc: (cx, cy, r, c) => oval(cx, cy, r, r, c),
    cone: (cx, y, w, h, c) => { for (let i = 0; i < h; i++) { const half = Math.round(w / 2 * (i + 1) / h); dot(cx - half, y + i, half * 2, 1, c); } },
    half: (x, y, w, h, c) => { for (let i = 0; i < h; i++) dot(x, y + i, Math.ceil(w * (i + 1) / h), 1, c); },
    ring: (cx, cy, r, thick, c) => { for (let a = 3.14; a <= 6.29; a += .02) for (let d = r - thick; d < r; d++) dot(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1, 1, c); },
  };
}
const sceneCache = {};
function scene(name) {
  if (sceneCache[name]) return sceneCache[name];
  const p = SCENES[name] || SCENES.Meadow, W = 128, H = 88, ground = 54;
  let seed = 7;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const dot = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x | 0, y | 0, w, h); };
  p.sky.forEach((c, i) => dot(0, i * 14, W, 14, c));
  p.sky.slice(1).forEach((c, i) => { for (let x = 0; x < W; x += 2) dot(x, (i + 1) * 14 - 1, 1, 1, c); });
  if (p.stars) for (let i = 0; i < 40; i++) dot(rand() * W, rand() * 40, 1, 1, '#fff');
  if (p.sun) { dot(98, 7, 12, 16, p.sun); dot(96, 9, 16, 12, p.sun); }
  for (const [color, base, size] of [[p.far, 38, 17], [p.near, 47, 10]]) {
    if (!color) continue;
    let h = size / 2;
    for (let x = 0; x < W; x += p.blocks ? 9 : 2) {
      h = p.blocks ? rand() * size * 1.5 : Math.max(0, Math.min(size, h + (rand() - .5) * 6));
      dot(x, base - h, p.blocks ? 8 : 2, H, color);
      if (p.blocks) for (let k = 0; k < 4; k++) if (rand() > .5) dot(x + 1 + rand() * 6, base - h + 2 + rand() * 12, 1, 1, '#ffd23f');
    }
  }
  dot(0, ground, W, H, p.ground[0]);
  const lines = [57, 61, 67, 75, 85];
  if (p.floor === 'tiles' || p.floor === 'planks') for (const y of lines) dot(0, y, W, 1, p.ground[1]);
  if (p.floor === 'tiles') for (let k = -9; k <= 9; k++) for (let y = ground; y < H; y++) dot(64 + k * (6 + (y - ground) * .35), y, 1, 1, p.ground[1]);
  if (p.floor === 'planks') lines.forEach((y, i) => { for (let x = i % 2 * 11; x < W; x += 23) dot(x, y, 1, 10, p.ground[1]); });
  if (p.floor === 'checks') [54, 57, 61, 67, 75, 85].forEach((y, i, all) => { for (let x = i % 2 * 9; x < W; x += 18) dot(x, y, 9, (all[i + 1] || H) - y, p.ground[1]); });
  if (!p.floor) for (let y = ground; y < H; y += 3) for (let x = (y % 2) * 4; x < W; x += 6 + rand() * 9) dot(x, y, 3 + rand() * 4, 1, p.ground[1]);
  p.draw?.(paintBox(dot, rand));
  if (p.bits) for (let i = 0; i < 34; i++) dot(rand() * W, ground + 2 + rand() * (H - ground), 1, 2, p.bits);
  return sceneCache[name] = canvas.toDataURL();
}

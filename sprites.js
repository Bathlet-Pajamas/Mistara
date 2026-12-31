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
  spear: '....kkkk|....kwwk|...kwgwk|...kkgkk|..kmkkk.|.kmk....|kmk.....|kk......',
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
  if (name in PICS) return PICS[name];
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

/* Battle backgrounds: scenes/<name>.png, painted by art_preview/bake_scenes.py. sw.js lists them too, for playing offline. */
const SCENES = ['Meadow', 'Forest', 'Waterfall', 'Snowy Forest', 'Rocky Mountain', 'Cave', 'City', 'Reactor', 'Train Station', 'Slums', 'Flower Church', 'Dorfer Lab', 'Bird Farm', 'Swamp', 'Beach', 'Desert', 'Gold Saucer', 'Red Canyon', 'Spooky Mansion', 'Jungle Temple', 'Crystal Forest', 'Harbor', 'Airship', 'Underwater', 'Snow', 'Volcano', 'Lifestream'];
/** Simple brushes for the world map. Everything is made of small squares, so it stays pixel art. */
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
const heldScenes = {};
/** Address of a background. The one in use is held in memory, so it never blinks when the screen is redrawn. */
function scene(name, hold) {
  const n = SCENES.includes(name) ? name : 'Meadow', src = `scenes/${n.toLowerCase().replace(/ /g, '-')}.png`;
  if (hold && !heldScenes[n]) (heldScenes[n] = new Image()).src = src;
  return src;
}

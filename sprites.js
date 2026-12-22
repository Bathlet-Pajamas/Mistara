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

/* Battle backgrounds, painted as tiny pictures and scaled up */
const SCENES = {
  Meadow: { sky: ['#3f7bff', '#6fb2ff', '#a8dcff', '#e4f7ff'], far: '#6a9be0', near: '#3f9a6a', ground: ['#4fbf5a', '#3da34c'], bits: '#8ee86b', sun: '#fff3a8' },
  City: { sky: ['#120c30', '#23164f', '#3d2170', '#6a2f86'], far: '#241a50', near: '#17103a', ground: ['#4a4f6e', '#3b3f5c'], bits: '#7dffb0', stars: true, blocks: true },
  Cave: { sky: ['#160f2c', '#1f1740', '#2b2056', '#372a69'], far: '#2a1f52', near: '#1b1438', ground: ['#5a4a78', '#483a64'], bits: '#5df2ff' },
  Snow: { sky: ['#4a6fc0', '#7fa4e0', '#b7d2f5', '#e6f2ff'], far: '#cfe0f7', near: '#9db9e2', ground: ['#f2f8ff', '#d5e5f8'], bits: '#a9c6ea', stars: true },
  Volcano: { sky: ['#2a0c22', '#5a1430', '#9c2a30', '#e8603a'], far: '#4a1430', near: '#2c0d24', ground: ['#6a3a3a', '#532c30'], bits: '#ffb03d' },
};
const sceneCache = {};
function scene(name) {
  if (sceneCache[name]) return sceneCache[name];
  const p = SCENES[name], W = 128, H = 88, ground = 54;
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
    let h = size / 2;
    for (let x = 0; x < W; x += p.blocks ? 9 : 2) {
      h = p.blocks ? rand() * size * 1.5 : Math.max(0, Math.min(size, h + (rand() - .5) * 6));
      dot(x, base - h, p.blocks ? 8 : 2, H, color);
      if (p.blocks) for (let k = 0; k < 4; k++) if (rand() > .5) dot(x + 1 + rand() * 6, base - h + 2 + rand() * 12, 1, 1, '#ffd23f');
    }
  }
  dot(0, ground, W, H, p.ground[0]);
  for (let y = ground; y < H; y += 3) for (let x = (y % 2) * 4; x < W; x += 6 + rand() * 9) dot(x, y, 3 + rand() * 4, 1, p.ground[1]);
  for (let i = 0; i < 34; i++) dot(rand() * W, ground + 2 + rand() * (H - ground), 1, 2, p.bits);
  return sceneCache[name] = canvas.toDataURL();
}

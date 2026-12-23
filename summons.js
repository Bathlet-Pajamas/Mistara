'use strict';
/* Summons: their numbers, their pictures, and the little movie that plays when one attacks.
   mp and power are easy to change here. The level a hero has learned is how many times a battle they can call it. */
const calls = n => `Level ${n}: ${n} ${n === 1 ? 'summon' : 'summons'} each battle`;
const SUMMONS = {
  Ifrit: { mp: 10, power: 12, element: 'Fire', attack: 'Hellfire', color: '#ff6a2b', text: 'A fire beast burns every enemy.', sky: ['#2a0610', '#4d0d12', '#7d1c12', '#b5381a'], ground: '#3a1512' },
  Shiva: { mp: 12, power: 14, element: 'Ice', attack: 'Diamond Dust', color: '#7fdcff', text: 'The ice queen freezes every enemy.', sky: ['#0b1a4a', '#16347a', '#2c62b0', '#6fb4e8'], ground: '#cfeeff' },
  Ramuh: { mp: 14, power: 16, element: 'Lightning', attack: 'Judgment Bolt', color: '#ffd23f', text: 'A thunder wizard zaps every enemy.', sky: ['#0d0a26', '#1c1545', '#33256b', '#503a8f'], ground: '#2b2450' },
  Titan: { mp: 16, power: 18, element: 'Earth', attack: 'Anger of the Land', color: '#d99a55', text: 'A giant throws the ground at every enemy.', sky: ['#4a2f2a', '#7a4a33', '#b57743', '#e8b46a'], ground: '#6b4a2f' },
  'Choco/Mog': { mp: 18, power: 20, element: 'Wind', attack: 'Death Blow', color: '#7dffb0', status: 'Stun', text: 'They run over every enemy! Even roll: Stun.', sky: ['#3f8bff', '#74b8ff', '#a8dcff', '#e4f7ff'], ground: '#4fbf5a' },
  Leviathan: { mp: 22, power: 26, element: '', attack: 'Tidal Wave', color: '#4fc3ff', text: 'A sea serpent washes away every enemy.', sky: ['#04182e', '#083354', '#0e567d', '#1c84a6'], ground: '#0a3a5c' },
  Bahamut: { mp: 26, power: 35, element: '', attack: 'Mega Flare', color: '#b06bff', text: 'The dragon king blasts every enemy.', sky: ['#050414', '#120b30', '#2a1454', '#4d2280'], ground: '#1a1236' },
  Phoenix: { mp: 32, power: 30, element: 'Fire', attack: 'Rebirth Flame', color: '#ffb03a', wakes: true, text: 'Burns every enemy, and friends at 0 HP wake up with half their HP.', sky: ['#3d1040', '#8a2350', '#e0593f', '#ffc061'], ground: '#5a2438' },
};
for (const s of Object.values(SUMMONS)) Object.assign(s, { max: 5, level: calls, note: s.text });

/* ---------- Painting: solid pixels only, so it all looks like an old game ---------- */
const mixColor = (a, b, n) => {
  const [x, y] = [a, b].map(h => parseInt(h.slice(1), 16));
  return '#' + [16, 8, 0].map(s => Math.round((x >> s & 255) * (1 - n) + (y >> s & 255) * n).toString(16).padStart(2, '0')).join('');
};
const tones = {};
/** [shadow, color, shine] */
const tone = c => tones[c] ??= [mixColor(c, '#0a0628', .42), c, mixColor(c, '#ffffff', .4)];
const rnd = i => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
const mix = (a, b, n) => a + (b - a) * n;
const ease = n => { n = Math.max(0, Math.min(1, n)); return n * n * (3 - 2 * n); };

function painter(ctx, ox = 0, oy = 0, k = 1) {
  let flip = 1;
  const row = (a, y, b, c) => { a = Math.round(a); b = Math.round(b); if (b > a) { ctx.fillStyle = c; ctx.fillRect(a, y, b - a, 1); } };
  const g = {
    ell(x, y, rx, ry, c) {
      const cx = ox + x * flip * k, cy = oy + y * k;
      rx *= k; ry *= k;
      for (let j = Math.floor(cy - ry); j <= cy + ry; j++) { const d = (j + .5 - cy) / ry; if (Math.abs(d) < 1) { const w = rx * Math.sqrt(1 - d * d); row(cx - w, j, cx + w, c); } }
    },
    poly(pts, c) {
      const p = pts.map(([x, y]) => [ox + x * flip * k, oy + y * k]), ys = p.map(q => q[1]);
      for (let j = Math.floor(Math.min(...ys)); j <= Math.max(...ys); j++) {
        const y = j + .5, hits = [];
        p.forEach(([x1, y1], i) => { const [x2, y2] = p[(i + 1) % p.length]; if ((y1 <= y) !== (y2 <= y)) hits.push(x1 + (y - y1) / (y2 - y1) * (x2 - x1)); });
        hits.sort((a, b) => a - b);
        for (let i = 0; i + 1 < hits.length; i += 2) row(hits[i], j, hits[i + 1], c);
      }
    },
    dot(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(ox + x * flip * k - (flip < 0 ? w * k : 0)), Math.round(oy + y * k), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))); },
    limb(x1, y1, r1, x2, y2, r2, c) {
      const a = Math.atan2(y2 - y1, x2 - x1), s = Math.sin(a), o = Math.cos(a);
      g.poly([[x1 - s * r1, y1 + o * r1], [x1 + s * r1, y1 - o * r1], [x2 + s * r2, y2 - o * r2], [x2 - s * r2, y2 + o * r2]], c);
      g.ell(x1, y1, r1, r1, c); g.ell(x2, y2, r2, r2, c);
    },
    /* The next three have a shadow, a color and a shine, with the light coming from the top left */
    ball(x, y, rx, ry, c) {
      const [d, m, l] = tone(c), s = -rx * flip;
      g.ell(x, y, rx, ry, d); g.ell(x + s * .1, y - ry * .12, rx * .84, ry * .82, m); g.ell(x + s * .3, y - ry * .42, rx * .4, ry * .32, l);
    },
    bar(x1, y1, r1, x2, y2, r2, c) { g.tube([[x1, y1, r1], [x2, y2, r2]], c); },
    tube(pts, c) {
      tone(c).forEach((col, n) => {
        const size = [1, .74, .28][n], off = [0, .18, .42][n];
        for (let i = 0; i + 1 < pts.length; i++) {
          const [[x1, y1, r1], [x2, y2, r2]] = [pts[i], pts[i + 1]];
          g.limb(x1 - r1 * off * flip, y1 - r1 * off, r1 * size, x2 - r2 * off * flip, y2 - r2 * off, r2 * size, col);
        }
      });
    },
    both(fn) { fn(1); flip = -flip; fn(-1); flip = -flip; },
    /** A flame, tip up, that wobbles with time. */
    flame(x, y, w, h, t, c = ['#e2341d', '#ff8a2b', '#ffe35c']) {
      c.forEach((col, i) => { const s = 1 - i * .3, lean = Math.sin(t * 9 + x) * w * .35; g.poly([[x - w * s, y], [x - w * s * .8, y - h * s * .35], [x + lean, y - h * s], [x + w * s * .8, y - h * s * .4], [x + w * s, y]], col); });
    },
    /** An ice crystal, or a rock when given rock colors. */
    shard(x, y, w, h, a = 0, c = ['#5aa8f0', '#c9f2ff']) {
      const at = (px, py) => [x + px * Math.cos(a) - py * Math.sin(a), y + px * Math.sin(a) + py * Math.cos(a)];
      g.poly([at(0, -h), at(w, 0), at(0, h), at(-w, 0)], c[0]); g.poly([at(0, -h), at(0, h), at(-w, 0)], c[1]);
    },
  };
  return g;
}

/* ---------- The eight summons ----------
   Each is drawn around 0,0 and is about 170 tall. t is time in seconds, p goes from 0 to 1 as it winds up to attack. */
function brute(g, t, p, skin, legs) {
  const br = Math.sin(t * 3) * 1.3, ex = mix(52, 57, p), ey = mix(14, -28, p), hx = mix(46, 47, p), hy = mix(40, -60, p);
  g.both(() => { g.bar(13, 38, 15, 21, 62, 10, legs); g.bar(21, 62, 9, 21, 80, 7, legs); g.ball(24, 84, 13, 5, skin); });
  g.ball(0, 28, 20, 20, skin);
  g.ball(0, 1 - br, 32, 23, skin);
  g.both(() => { g.ball(13, -3 - br, 14, 10, skin); g.ell(6, 20, 5, 3, tone(skin)[2]); g.ell(6, 29, 5, 3, tone(skin)[2]); });
  g.both(() => { g.bar(36, -9 - br, 12, ex, ey, 9, skin); g.bar(ex, ey, 10, hx, hy, 8, skin); g.ball(36, -11 - br, 14, 13, skin); g.ball(hx, hy, 9, 9, skin); });
  return { hx, hy, br };
}
const SUMMON_ART = {
  Ifrit(g, t, p) {
    for (let i = 0; i < 11; i++) g.flame(-55 + i * 11, 22 + Math.abs(i - 5) * 3, 9, 62 + rnd(i) * 30 + Math.sin(t * 8 + i * 2) * 9 + p * 22, t + i);
    g.tube([[0, 40, 8], [34, 60, 6], [58, 46 + Math.sin(t * 3) * 6, 4], [66, 26 + Math.sin(t * 3) * 8, 2]], '#8a2f1c');
    g.flame(66, 30 + Math.sin(t * 3) * 8, 7, 20, t);
    const { hx, hy, br } = brute(g, t, p, '#b8452a', '#6e2a1e');
    g.both(() => { for (const i of [-1, 0, 1]) g.poly([[hx + i * 5 - 2, hy + (p > .5 ? -5 : 5)], [hx + i * 7, hy + (p > .5 ? -17 : 17)], [hx + i * 5 + 3, hy + (p > .5 ? -5 : 5)]], '#ffe9c0'); });
    g.both(() => { for (let i = 0; i < 5; i++) g.poly([[4 + i * 3, -46 + i * 5 - br], [20 + i * 3, -44 + i * 9 - br + Math.sin(t * 6 + i) * 2], [6 + i * 3, -36 + i * 5 - br]], i % 2 ? '#ff8a2b' : '#d9481f'); });
    g.ball(0, -33 - br, 14, 15, '#b8452a');
    g.both(() => { g.tube([[9, -43 - br, 6], [25, -50 - br, 5], [33, -64 - br, 3], [30, -78 - br, 1]], '#d9b87a'); g.poly([[2, -37 - br], [11, -41 - br], [10, -34 - br]], '#ffe35c'); g.dot(5, -38 - br, 2, 3, '#120c30'); });
    g.ball(0, -25 - br, 9, 7, '#c9583a'); g.ell(0, -22 - br, 7, 2 + p * 4, '#3a0a10');
    g.both(() => g.poly([[3, -24 - br], [6, -24 - br], [5, -18 - br]], '#ffffff'));
  },
  Shiva(g, t, p) {
    const w = Math.sin(t * 2);
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + t * .4; g.shard(Math.cos(a) * 68, -16 + Math.sin(a) * 68, 5, 13 + p * 4, a + Math.PI / 2); }
    for (let i = -3; i <= 3; i++) g.tube([[i * 3, -50, 7], [i * 9 + w * 3, -20, 7], [i * 13 + w * 7, 14, 5], [i * 15 + w * 11, 46, 1]], i % 2 ? '#5f9ff0' : '#86bdfa');
    g.poly([[-9, 2], [9, 2], [22, 40], [42, 87], [-42, 87], [-22, 40]], '#2f63c4');
    g.poly([[-9, 2], [2, 2], [-3, 87], [-34, 87], [-19, 40]], '#5b9af0'); g.poly([[-6, 4], [-2, 4], [-14, 87], [-24, 87]], '#a9dcff'); g.poly([[4, 6], [8, 6], [28, 87], [16, 87]], '#4a84e0');
    for (let i = -4; i <= 4; i++) g.shard(i * 10, 85, 5, 10);
    g.bar(0, -20, 13, 0, 4, 9, '#4f8fee');
    g.both(() => { const ex = mix(28, 32, p), ey = mix(-4, -34, p), hx = mix(20, 24, p), hy = mix(14, -66, p); g.bar(14, -23, 6, ex, ey, 5, '#5b9af0'); g.bar(ex, ey, 4, hx, hy, 3, '#b8dcff'); g.ball(hx, hy, 4, 4, '#b8dcff'); g.ball(14, -24, 7, 6, '#7fb8ff'); });
    g.shard(0, -14, 4, 7, 0, ['#9be8ff', '#ffffff']); g.dot(-10, 3, 20, 3, '#d9f7ff');
    g.dot(-4, -36, 8, 9, '#b9d3f2'); g.ell(0, -49, 16, 15, '#2f5fc0');
    g.ell(0, -46, 10.5, 11.5, '#cfe2fa'); g.ell(-1, -47, 9, 10, '#f1f7ff');
    g.both(() => { g.poly([[0, -63], [12, -58], [17, -44], [17, -22], [12, -26], [11, -44], [7, -52], [0, -55]], '#4a82e0'); g.poly([[4, -61], [11, -56], [14, -44], [12, -44], [8, -53]], '#8fc0ff'); });
    g.both(() => { g.dot(2, -48, 5, 4, '#1c3f9a'); g.dot(3, -48, 2, 2, '#ffffff'); g.dot(2, -51, 6, 1, '#2f5fc0'); g.dot(6, -42, 2, 1, '#f3b8d8'); });
    g.dot(-2, -39, 4, 2, '#d0608f'); g.dot(0, -43, 1, 1, '#a9c4ea');
    g.dot(-11, -59, 22, 2, '#ffffff');
    for (const [i, h] of [[-8, 6], [-4, 10], [0, 16], [4, 10], [8, 6]]) g.poly([[i - 3, -58], [i, -58 - h], [i + 3, -58]], i % 8 ? '#8fdcff' : '#dff7ff');
    g.shard(0, -60, 2, 4, 0, ['#ff7ac0', '#ffd0ea']);
  },
  Ramuh(g, t, p) {
    const w = Math.sin(t * 2.2), lift = p * 16;
    g.poly([[-16, -26], [16, -26], [28, 30], [44, 87], [-44, 87], [-28, 30]], '#4a2c86');
    g.poly([[-16, -26], [4, -26], [2, 87], [-36, 87], [-24, 30]], '#7a4fc8'); g.poly([[-12, -20], [-6, -20], [-14, 87], [-26, 87]], '#a57cf0');
    g.poly([[10, -10], [15, -10], [34, 87], [22, 87]], '#6440ac'); g.poly([[-44, 87], [-42, 80], [42, 80], [44, 87]], '#ffd23f'); g.dot(-26, 26, 52, 5, '#ffd23f');
    g.bar(47, -62 - lift, 3, 47, 86 - lift, 3, '#8a5a2b');
    g.both(s => { if (s > 0) { g.bar(18, -20, 10, 38, 0 - lift, 10, '#7a4fc8'); g.ball(46, -2 - lift, 6, 6, '#e8b98f'); } else { const hx = mix(40, 52, p), hy = mix(14, -46, p); g.bar(18, -20, 10, mix(36, 42, p), mix(0, -22, p), 9, '#7a4fc8'); g.bar(mix(36, 42, p), mix(0, -22, p), 4, hx, hy, 4, '#e8b98f'); g.ball(hx, hy, 6, 6, '#e8b98f'); } });
    g.both(() => g.tube([[10, -48, 6], [18 + w, -30, 6], [20 + w * 2, -8, 2]], '#dfe3f5'));
    g.ball(0, -44, 13, 13, '#e8b98f');
    g.poly([[-13, -42], [13, -42], [17, -14], [9, 14], [w * 4, 46], [-9, 14], [-17, -14]], '#b9c0de'); g.poly([[-12, -40], [9, -40], [11, -14], [3, 14], [w * 4, 40], [-8, 12], [-15, -14]], '#ffffff');
    for (const i of [-7, 0, 6]) g.poly([[i, -30], [i + 1.5, -30], [i * .5 + w * 2 + 1, 20], [i * .5 + w * 2, 20]], '#c9d0ea');
    g.both(() => { g.tube([[2, -37, 4], [11, -35, 4], [18, -27 + w, 1]], '#ffffff'); g.poly([[2, -46], [12, -51], [13, -47], [3, -43]], '#ffffff'); g.dot(4, -44, 4, 3, p > .4 ? '#ffe35c' : '#1d1440'); });
    g.ball(0, -40, 4, 4, '#dda27a');
    g.poly([[-19, -50], [19, -50], [10, -64], [5 + w * 2, -92], [-8, -66]], '#4a2c86'); g.poly([[-19, -50], [4, -50], [1, -66], [3 + w * 2, -90], [-9, -66]], '#7a4fc8'); g.poly([[-20, -48], [20, -48], [17, -55], [-17, -55]], '#ffd23f');
    g.ball(47, -72 - lift, 10 + p * 3, 10 + p * 3, '#ffe35c');
    for (let i = 0; i < 4; i++) { const a = t * 7 + i * 1.57; g.dot(47 + Math.cos(a) * 16, -72 - lift + Math.sin(a) * 16, 3, 3, '#ffffff'); }
  },
  Titan(g, t, p) {
    const { hx, hy, br } = brute(g, t, p, '#b98052', '#5a4636');
    g.poly([[-23, 34], [23, 34], [29, 60], [10, 54], [0, 66], [-10, 54], [-29, 60]], '#6f6a78'); g.poly([[-23, 34], [2, 34], [0, 62], [-10, 52], [-27, 58]], '#96919f'); g.dot(-23, 31, 46, 6, '#ffd23f'); g.ball(0, 34, 6, 6, '#e2503f');
    g.both(() => { g.ball(37, -19 - br, 15, 9, '#8d8794'); g.ball(31, -22 - br, 5, 4, '#b5b0bd'); g.ball(mix(49, 52, p), mix(27, -44, p), 11, 9, '#8d8794'); });
    g.poly([[-15, -44 - br], [-20, -24 - br], [20, -24 - br], [15, -44 - br]], '#3d2a26');
    g.ball(0, -35 - br, 14, 16, '#b98052'); g.poly([[-15, -36 - br], [-13, -51 - br], [0, -56 - br], [13, -51 - br], [15, -36 - br], [10, -45 - br], [-10, -45 - br]], '#4d352e');
    g.both(() => { g.poly([[1, -39 - br], [11, -42 - br], [11, -38 - br], [2, -36 - br]], '#3d2a26'); g.dot(4, -37 - br, 4, 3, '#ffffff'); g.dot(5, -37 - br, 2, 3, '#120c30'); });
    g.ball(0, -33 - br, 3, 4, '#c9905f'); g.poly([[-11, -29 - br], [11, -29 - br], [7, -16 - br], [-7, -16 - br]], '#4d352e'); g.dot(-5, -26 - br, 10, 2 + p * 3, '#ffffff');
  },
  'Choco/Mog'(g, t) {
    const run = t * 11, hop = Math.abs(Math.sin(run)) * 4;
    const leg = (a, c) => { const kx = Math.sin(run + a) * 16, fx = Math.sin(run + a - .7) * 26, up = Math.max(0, Math.cos(run + a)) * 13; g.bar(-4, 34 - hop, 6, kx + 2, 58 - hop - up * .4, 4, c); g.bar(kx + 2, 58 - hop - up * .4, 3.5, fx, 80 - up, 3, c); g.poly([[fx - 6, 84 - up], [fx, 77 - up], [fx + 15, 84 - up]], c); };
    leg(Math.PI, '#b8661a');
    for (const [y, c] of [[-24, '#ffe27a'], [-8, '#ffd23f'], [8, '#f0b020']]) g.tube([[-30, 10 - hop, 9], [-50, y * .6 + 4 - hop, 8], [-70, y - hop + Math.sin(run) * 3, 2]], c);
    g.ball(-6, 14 - hop, 37, 27, '#ffd23f'); leg(0, '#e8912a');
    g.bar(20, 6 - hop, 15, 34, -30 - hop, 10, '#ffd23f'); g.ell(16, 20 - hop, 13, 13, '#fff0a0');
    for (const [x, y] of [[14, -66], [24, -72], [34, -70]]) g.tube([[34, -46 - hop, 6], [x, y - hop, 1]], '#ffc02b');
    g.ball(38, -40 - hop, 15, 13, '#ffd23f');
    g.poly([[49, -46 - hop], [71, -36 - hop], [50, -34 - hop]], '#ff9a3d'); g.poly([[50, -35 - hop], [66, -33 - hop], [50, -28 - hop]], '#d9702a');
    g.ell(43, -43 - hop, 5, 6, '#ffffff'); g.ell(44.5, -43 - hop, 3, 4.5, '#1d3a8a'); g.dot(43, -46 - hop, 2, 2, '#ffffff');
    const f = Math.sin(run) * 5; g.tube([[4, 4 - hop, 10], [-18, 12 - hop - f, 11], [-38, 14 - hop - f * 2, 3]], '#f7bd24'); for (const i of [0, 1, 2]) g.tube([[-6 - i * 8, 12 - hop, 5], [-20 - i * 8, 22 - hop - f, 1]], '#ffe27a');
    const y = -hop + Math.sin(run + 1) * 2;
    g.poly([[-20, -30 + y], [-44, -48 + y - f], [-40, -30 + y - f], [-30, -20 + y]], '#8a4fd0'); g.poly([[-20, -30 + y], [-40, -43 + y - f], [-33, -28 + y]], '#b98af0');
    g.ball(-9, -24 + y, 15, 15, '#fff6ec'); g.bar(-2, -26 + y, 5, 15, -34 + y, 4, '#fff6ec'); g.ball(4, -12 + y, 7, 5, '#fff6ec');
    g.poly([[-24, -56 + y], [-24, -74 + y], [-12, -62 + y]], '#fff6ec'); g.poly([[4, -62 + y], [14, -74 + y], [12, -56 + y]], '#fff6ec'); g.poly([[-22, -60 + y], [-22, -69 + y], [-16, -63 + y]], '#ff9ad5');
    g.tube([[-6, -60 + y, 1.5], [-10 - f * .4, -76 + y, 1.5], [-6 - f * .8, -88 + y, 1.5]], '#5a3a5a'); g.ball(-6 - f * .8, -91 + y, 7, 7, '#ff4f5e');
    g.ball(-6, -51 + y, 18, 14, '#fff6ec'); g.ball(7, -49 + y, 5, 4, '#ff7a9a');
    for (const x of [-7, 11]) { g.dot(x - 2, -55 + y, 5, 2, '#3a2230'); g.dot(x - 3, -54 + y, 1, 2, '#3a2230'); }
    g.dot(2, -42 + y, 6, 2, '#c0405a');
  },
  Leviathan(g, t, p) {
    const pts = [];
    for (let i = 0; i <= 18; i++) { const s = i / 18; pts.push([Math.sin(s * 6.2 - t * 1.8) * (50 * (1 - s) + 5), 92 - s * 138, 17 - s * 7]); }
    pts.forEach(([x, y, r], i) => { if (i % 2) for (const s of [-1, 1]) g.poly([[x + s * r * .6, y - 7], [x + s * (r + 15), y - 13 + Math.sin(t * 4 + i) * 3], [x + s * r * .6, y + 7]], s < 0 ? '#ff9ac8' : '#d9609a'); });
    g.tube(pts, '#2c86cf');
    pts.forEach(([x, y, r], i) => { if (i < 18) { g.ell(x + 1, y, r * .5, 3.4, '#bdeeff'); g.ell(x + 1, y + 1.5, r * .5, 2, '#6fc4ea'); } });
    const [x, y] = pts[18], open = 3 + p * 9, sway = Math.sin(t * 4) * 3;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) { const a = -1.15 + i * .62, l = 38 - i * 3; g.poly([[x + s * 6, y - 6], [x + s * (Math.cos(a) * l + sway * .3), y - 4 + Math.sin(a) * l], [x + s * (Math.cos(a + .5) * 17), y - 4 + Math.sin(a + .5) * 17]], i % 2 ? '#7ff0e0' : '#3fc0c8'); }
      g.tube([[x + s * 7, y - 11, 4], [x + s * 15, y - 26, 3], [x + s * 13, y - 42, 1]], '#fff0c0');
      g.tube([[x + s * 7, y + 12, 1.6], [x + s * 24, y + 18 + sway, 1.4], [x + s * 32, y + 38 + sway, .8]], '#ffd23f');
    }
    g.ball(x, y - 2, 15, 14, '#2c86cf'); g.ell(x, y + 12 + open * .5, 9, 5 + open * .6, '#1f5f9a'); g.ell(x, y + 11 + open * .4, 7, 2 + open * .6, '#8a1f3a'); g.ball(x, y + 8, 11, 7, '#4aa6e8');
    for (const s of [-1, 1]) { g.poly([[x + s * 8, y + 11], [x + s * 5, y + 11], [x + s * 6.5, y + 19]], '#ffffff'); g.poly([[x + s * 3, y - 2], [x + s * 12, y - 7], [x + s * 11, y + 1]], '#ffe35c'); g.dot(x + s * 7.5 - 1, y - 4, 2, 4, '#120c30'); g.dot(x + s * 3 - .5, y + 5, 1, 1, '#0d3a5c'); }
    g.poly([[x - 4, y - 12], [x, y - 30], [x + 4, y - 12]], '#ff9ac8');
  },
  Bahamut(g, t, p) {
    const f = Math.sin(t * 2.6) * 7 - p * 8;
    g.both(() => {
      g.poly([[10, -14], [50, -70 + f], [97, -50 + f], [82, -26 + f], [91, 2 + f], [68, 4 + f], [70, 34 + f], [46, 22], [16, 30]], '#5c1f6e'); g.poly([[12, -12], [50, -66 + f], [90, -48 + f], [66, -26 + f], [60, 0 + f], [40, 12], [16, 20]], '#8a3a9c');
      for (const [x, y] of [[97, -50 + f], [91, 2 + f], [70, 34 + f], [46, 22]]) g.tube([[50, -68 + f, 3], [x, y, 1]], '#3a4488');
      g.bar(12, -14, 7, 50, -70 + f, 4, '#3a4488'); g.poly([[47, -70 + f], [54, -88 + f], [55, -68 + f]], '#ffe9c0');
    });
    g.tube([[0, 40, 11], [-28, 66, 9], [-58, 70, 6], [-78, 56 + Math.sin(t * 2) * 5, 2]], '#3a4488');
    g.both(() => { g.bar(12, 36, 15, 24, 58, 9, '#3a4488'); g.bar(24, 58, 8, 19, 80, 6, '#3a4488'); g.ball(23, 84, 11, 5, '#3a4488'); for (const i of [14, 22, 30]) g.poly([[i - 2, 84], [i + 3, 84], [i + 2, 90]], '#ffe9c0'); });
    g.ball(0, 26, 20, 22, '#3a4488'); g.ball(0, 0, 25, 22, '#3a4488');
    for (let i = 0; i < 6; i++) g.ball(0, -10 + i * 9, 13 - Math.abs(i - 2) * 1.2, 5.5, '#d8b45c');
    g.both(() => { g.ball(24, -11, 11, 10, '#5262b4'); g.bar(26, -8, 8, 39, 12, 6, '#3a4488'); g.bar(39, 12, 6, 31, 29, 5, '#3a4488'); for (const i of [-4, 0, 4]) g.poly([[29 + i, 31], [32 + i, 31], [29 + i, 41]], '#ffe9c0'); });
    g.bar(0, -16, 13, 0, -40, 10, '#3a4488');
    g.both(() => { g.tube([[8, -58, 5], [21, -68, 4], [25, -88, 1]], '#ffe9c0'); g.tube([[10, -50, 4], [24, -52, 3], [33, -62, 1]], '#c9a45c'); });
    g.ball(0, -52, 14, 13, '#4654a4'); g.ell(0, -34 + p * 4, 8, 5 + p * 5, '#2a3068'); if (p > .05) g.ell(0, -35 + p * 3, 6, 2 + p * 6, '#ff5dba');
    g.ball(0, -42, 10, 9, '#5262b4'); g.poly([[-4, -62], [0, -82], [4, -62]], '#8a3a9c');
    g.both(() => { g.poly([[3, -53], [13, -59], [12, -51]], '#ff4f5e'); g.dot(7, -55, 2, 2, '#ffffff'); g.dot(3, -43, 2, 2, '#1a1f4a'); g.poly([[5, -36], [8, -37], [7, -30]], '#ffffff'); });
  },
  Phoenix(g, t, p) {
    const f = Math.sin(t * 3.4);
    for (let i = -3; i <= 3; i++) { const x = i * 13 + Math.sin(t * 2.4 + i) * 7, y = 92 - Math.abs(i) * 9; g.tube([[i * 2, 18, 6], [i * 7 + Math.sin(t * 2.4 + i + 1) * 4, 52, 5], [x, y, 3]], i % 2 ? '#ff9a2b' : '#e8431f'); g.ball(x, y, 6, 8, '#ffd23f'); g.ell(x, y, 2.5, 3.5, '#e8431f'); }
    g.both(() => {
      [[84, 11, '#d9341d'], [66, 10, '#ff7a22'], [45, 8, '#ffc02b'], [27, 6, '#fff0a0']].forEach(([len, r, c], n) => {
        for (let i = 0; i < 8 - n; i++) { const a = -1.12 - p * .18 + i * (.27 + n * .02) + f * .16 * (1 - i / 10), l = len * (1 - i * .055); g.tube([[12, -10, r * .7], [12 + Math.cos(a) * l * .6, -10 + Math.sin(a) * l * .6 - 4, r * .62], [12 + Math.cos(a) * l, -10 + Math.sin(a) * l, 1]], c); }
      });
    });
    g.ball(0, 4, 16, 24, '#ff7a22'); g.ell(0, 8, 9, 15, '#ffd23f'); for (let i = 0; i < 4; i++) g.poly([[-6, -2 + i * 7], [0, 5 + i * 7], [6, -2 + i * 7]], '#ff9a2b');
    g.bar(0, -12, 10, 0, -34, 7, '#ff7a22');
    for (const [x, h] of [[-12, 62], [0, 72], [12, 62]]) { g.tube([[0, -44, 4], [x * .7, -56, 3], [x + f * 2, -h - 4, 1]], '#ffc02b'); g.ball(x + f * 2, -h - 5, 3.5, 3.5, '#ff5a3a'); }
    g.ball(0, -41, 11, 10, '#ff9a2b'); g.poly([[-5, -40], [5, -40], [0, -27 + p * 2]], '#ffe9c0'); g.poly([[0, -40], [5, -40], [0, -28]], '#d9b060');
    g.both(() => { g.poly([[3, -42], [10, -47], [9, -40]], '#ffffff'); g.dot(6, -44, 2, 3, '#1d3a8a'); });
  },
};

/** Draws a summon with a dark outline onto another canvas. */
const summonLayers = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: 260, height: 250 }));
function drawSummon(ctx, name, x, y, t, p, k = 1) {
  const [a, b] = summonLayers.map(c => c.getContext('2d'));
  for (const c of [a, b]) { c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, 260, 250); }
  SUMMON_ART[name](painter(a, 130, 128, k), t, p);
  b.drawImage(summonLayers[0], 0, 0);
  b.globalCompositeOperation = 'source-in';
  b.fillStyle = '#120c30';
  b.fillRect(0, 0, 260, 250);
  x = Math.round(x - 130); y = Math.round(y - 128);
  for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.drawImage(summonLayers[1], x + i, y + j);
  ctx.drawImage(summonLayers[0], x, y);
}
const summonPics = {};
/** A still picture of a summon for lists and banners. */
function summonImg(name, cls = '') {
  if (!summonPics[name]) {
    const c = Object.assign(document.createElement('canvas'), { width: 112, height: 112 });
    drawSummon(c.getContext('2d'), name, 56, 57, .9, 0, .56);
    summonPics[name] = c.toDataURL();
  }
  return `<img class="px summon ${cls}" src="${summonPics[name]}" alt="">`;
}

/* ---------- The attacks ----------
   q goes from 0 to 1 during the attack. v knows the screen: W, H, the summon's middle (x, y), the ground, and where enemies stand. */
const burst = (g, x, y, r, q, colors) => colors.forEach((c, i) => { const n = r * ease(q * 1.6 - i * .22); if (n > 1) g.ell(x, y, n, n * .85, c); });
const ATTACKS = {
  Ifrit(g, q, t, v) {
    for (let i = 0; i < 8; i++) { const n = q * 3.4 - i * .13; if (n > 0 && n < 1) { const x = mix(v.x + (i % 2 ? 47 : -47), v.foes[i % v.foes.length], n), y = mix(v.y - 62, v.ground - 14, n * n); g.flame(x, y + 6, 9, 24, t * 2); g.ball(x, y, 8, 8, '#ff8a2b'); } }
    const up = ease((q - .22) * 4) * (1 - ease((q - .82) * 6));
    if (up > 0) for (const [n, back] of [[13, 1], [11, 0]]) for (let i = 0; i <= n; i++) g.flame(i * v.W / n, v.H + 4 - back * 30, v.W / n * 1.1, up * (v.H * (back ? .52 : .3)) * (.6 + rnd(i + back * 40) * .4 + Math.sin(t * 9 + i * 2) * .12), t + i);
    for (let i = 0; i < 40; i++) { const n = (rnd(i) + t * .7) % 1; g.dot(rnd(i + 50) * v.W, v.H - n * v.H * .9, 2, 2, i % 2 ? '#ffe35c' : '#ff8a2b'); }
  },
  Shiva(g, q, t, v) {
    for (let i = 0; i < 26; i++) { const n = q * 2.6 - rnd(i) * .9; if (n > 0 && n < 1) g.shard(rnd(i + 9) * v.W + n * 26 - 13, mix(-20, v.ground, n * n), 5, 15, -.2); }
    const up = ease((q - .28) * 4), gone = ease((q - .8) * 6);
    if (up > 0 && gone < 1) v.foes.forEach((x, f) => { for (let i = -2; i <= 2; i++) { const h = (46 - Math.abs(i) * 11 + rnd(f * 5 + i + 3) * 10) * up; g.poly([[x + i * 9 - 8, v.ground + 8], [x + i * 12 - 4, v.ground + 8 - h * .8], [x + i * 13, v.ground + 8 - h], [x + i * 9 + 8, v.ground + 8]], '#6fc0f5'); g.poly([[x + i * 9 - 8, v.ground + 8], [x + i * 12 - 4, v.ground + 8 - h * .8], [x + i * 13, v.ground + 8 - h], [x + i * 9, v.ground + 8]], '#dff7ff'); } });
    if (gone > 0) for (let i = 0; i < 44; i++) { const a = rnd(i) * 6.3, d = gone * (30 + rnd(i + 7) * 90), x = v.foes[i % v.foes.length]; g.shard(x + Math.cos(a) * d, v.ground - 20 + Math.sin(a) * d * .8, 3, 6, a + t * 5); }
  },
  Ramuh(g, q, t, v) {
    [0, .3, .6].forEach((from, n) => {
      const life = (q - from) / .3;
      if (life < 0 || life > 1) return;
      v.foes.forEach((x, f) => {
        if (life > .75) return;
        const pts = [[x + (rnd(f + n * 9) - .5) * 50, -6]], steps = 9, wob = Math.floor(life * 4);
        for (let i = 1; i <= steps; i++) pts.push([mix(pts[0][0], x, i / steps) + (i < steps ? (rnd(f * 31 + n * 7 + i + wob * 13) - .5) * 34 : 0), i / steps * v.ground]);
        for (const [w, c] of [[5, '#ffb21f'], [3, '#ffe97a'], [1.2, '#ffffff']]) for (let i = 0; i < steps; i++) g.limb(...pts[i], w, ...pts[i + 1], w, c);
        const b = pts[4]; g.limb(...b, 1.6, b[0] + 22 * (f % 2 ? 1 : -1), b[1] + 26, .8, '#ffe97a');
        burst(g, x, v.ground - 4, 22, life + .3, ['#ffb21f', '#ffe97a', '#ffffff']);
      });
    });
  },
  Titan(g, q, t, v) {
    const fall = Math.min(1, q / .3), y = mix(v.y - 94, v.ground - 16, fall * fall);
    if (fall < 1) return slab(g, v.x, y, mix(1, 1.25, fall), -fall * .25);
    const n = (q - .3) / .7;
    for (let i = 0; i < 9; i++) { const x = v.W * (i + .5) / 9, h = 100 * Math.sin(Math.min(1, n * 2.2) * Math.PI / 2) * (1 - ease((n - .75) * 4)) * (.5 + rnd(i) * .6); if (h > 1) { g.poly([[x - 15, v.ground + 16], [x - 5 + rnd(i) * 8, v.ground + 14 - h], [x + 15, v.ground + 16]], '#7a5636'); g.poly([[x - 15, v.ground + 16], [x - 5 + rnd(i) * 8, v.ground + 14 - h], [x - 1, v.ground + 16]], '#c08a52'); } }
    for (let i = 0; i < 34; i++) { const a = -rnd(i) * Math.PI, s = 60 + rnd(i + 5) * 170, x = v.x + Math.cos(a) * s * n * 1.2, yy = v.ground - 10 + Math.sin(a) * s * n * 1.7 + 300 * n * n; g.shard(x, yy, 4 + rnd(i) * 5, 6 + rnd(i) * 5, a + t * 6, ['#7a5636', '#c08a52']); }
    for (let i = 0; i < 12; i++) g.ell(v.W * i / 11, v.ground + 14 - n * 16, (12 + rnd(i) * 10) * (1 - n), (9 + rnd(i) * 5) * (1 - n), '#d8b48a');
  },
  'Choco/Mog'(g, q, t, v) {
    for (let i = 0; i < 26; i++) { const x = (rnd(i) * v.W * 2 + t * (300 + rnd(i + 3) * 300)) % (v.W * 1.5) - v.W * .25; g.dot(x, v.H * .2 + rnd(i + 8) * v.H * .7, 18 + rnd(i) * 26, 1, i % 3 ? '#ffffff' : '#b8ffd9'); }
    const at = v.runX; // stars pop where they have just run through
    v.foes.forEach((x, f) => { const n = (at - x) / 130; if (n <= 0 || n > 1.4) return; for (let i = 0; i < 7; i++) { const a = i * .9 + f, d = 12 + n * 42; star(g, x + Math.cos(a) * d, v.ground - 18 + Math.sin(a) * d, 7 * (1.4 - n), i % 2 ? '#ffd23f' : '#ffffff'); } });
    for (let i = 0; i < 9; i++) { const n = (t * 2 + i / 9) % 1; g.ell(at - 30 - n * 70, v.ground + 10 - n * 12, 10 * (1 - n) + 2, 7 * (1 - n) + 2, '#d9f7c0'); }
  },
  Leviathan(g, q, t, v) {
    const h = v.H * .62 * Math.sin(Math.min(1, q * 1.08) * Math.PI) ** .8, front = q * 2.4 * v.W;
    ['#0d4f86', '#1f7fc0', '#48b4e6'].forEach((c, n) => {
      const pts = [[-2, v.H + 2]];
      for (let x = 0; x <= v.W + 8; x += 8) pts.push([x, v.H - Math.max(0, h * (.55 + .45 * Math.sin(Math.max(-1.5, Math.min(1.57, (front - x) / 70)))) - n * 24 + Math.sin(x / 15 + t * 5 + n * 2) * 7)]);
      pts.push([v.W + 8, v.H + 2]);
      g.poly(pts, c);
      if (n === 2 || n === 0) pts.slice(1, -1).forEach(([x, y], i) => { if (y < v.H - 4) g.ell(x, y, 7, 4 + rnd(i) * 3, n ? '#c4f0ff' : '#ffffff'); });
    });
    for (let i = 0; i < 40; i++) { const n = (rnd(i) + t * .9) % 1; if (h > 40) g.ell(rnd(i + 20) * v.W, v.H - h - 10 + Math.sin(n * 3.1) * -46 + n * 40, 2, 2, '#e8fbff'); }
  },
  Bahamut(g, q, t, v) {
    const on = ease(q * 7) * (1 - ease((q - .62) * 6)), mx = v.x, my = v.y - 32;
    if (on > 0) [[30, '#7a2bd9'], [21, '#c06bff'], [12, '#f0d0ff'], [6, '#ffffff']].forEach(([w, c]) => { const r = w * on * (1 + Math.sin(t * 40) * .08); g.poly([[mx - r * .3, my], [mx + r * .3, my], [mx + r * 2.2, v.ground + 10], [mx - r * 2.2, v.ground + 10]], c); g.ell(mx, my, r * .6, r * .6, c); });
    const n = (q - .16) / .84;
    if (n > 0) { const r = v.W * .75 * ease(n * 1.5), fade = 1 - ease((n - .72) * 4); [[1, '#4d1a99'], [.84, '#8a3af0'], [.66, '#c98aff'], [.46, '#ffe0ff'], [.28, '#ffffff']].forEach(([s, c]) => g.ell(v.x, v.ground + 12, r * s * fade, r * s * .8 * fade, c)); }
    for (let i = 0; i < 34; i++) { const a = -rnd(i) * Math.PI, d = Math.max(0, n) * (80 + rnd(i + 4) * 220); if (d) g.dot(v.x + Math.cos(a) * d, v.ground + Math.sin(a) * d, 3, 3, i % 2 ? '#ffffff' : '#d9a0ff'); }
  },
  Phoenix(g, q, t, v) {
    const up = ease(q * 4) * (1 - ease((q - .8) * 5));
    for (let i = 0; i <= 13; i++) { const n = ease(q * 5 - i / 13 * 1.6) * up; if (n > 0) g.flame(i * v.W / 13, v.H + 4, v.W / 12, n * v.H * (.34 + rnd(i) * .14 + Math.sin(t * 8 + i) * .04), t + i, ['#ff5a1f', '#ffb03a', '#fff6b0']); }
    for (let i = 0; i < 46; i++) { const n = (rnd(i) + t * .5) % 1, x = rnd(i + 30) * v.W + Math.sin(t * 3 + i) * 6, y = v.H - n * v.H; star(g, x, y, 2 + rnd(i) * 4, i % 3 ? '#fff6b0' : '#7dffb0'); }
  },
};
const star = (g, x, y, r, c) => { if (r > .6) { g.poly([[x, y - r], [x + r * .3, y], [x, y + r], [x - r * .3, y]], c); g.poly([[x - r, y], [x, y - r * .3], [x + r, y], [x, y + r * .3]], c); } };
function slab(g, x, y, k, a) {
  const at = pts => pts.map(([i, j]) => [x + (i * Math.cos(a) - j * Math.sin(a)) * k, y + (i * Math.sin(a) + j * Math.cos(a)) * k]);
  g.poly(at([[-84, -10], [-60, -22], [58, -24], [86, -8], [62, 14], [34, 22], [4, 30], [-30, 20], [-64, 16]]), '#120c30');
  g.poly(at([[-81, -9], [-60, -20], [57, -22], [82, -8], [60, 12], [34, 20], [4, 27], [-30, 18], [-62, 14]]), '#7a5636');
  g.poly(at([[-81, -9], [-60, -20], [57, -22], [82, -8], [20, 0], [-40, -2]]), '#5fae4a'); g.poly(at([[-62, 14], [-70, -4], [-40, -1], [-30, 18]]), '#b07c4a'); g.poly(at([[4, 27], [-6, 0], [22, 1], [34, 20]]), '#94683e');
}

/* ---------- The movie ---------- */
const FILM = { attack: 2.3, hit: 2.9, over: 4.6, end: 5 };
/** Draws one moment of a summon's movie. Everything depends only on the time, so a slow phone just shows fewer pictures. */
function filmFrame(ctx, W, H, name, t, foePics, still) {
  const s = SUMMONS[name], g = painter(ctx), q = (t - FILM.hit) / (FILM.over - FILM.hit), hitting = q > 0 && q < 1, p = ease((t - FILM.attack) / .5);
  const horizon = Math.round(H * .66), v = { W, H, x: W / 2, y: Math.round(H * .4), ground: Math.round(H * .84), runX: -999 };
  const wide = Math.min(W * .9, 300), n = foePics.length || 1;
  v.foes = [...Array(n)].map((_, i) => W / 2 + (n === 1 ? 0 : (i / (n - 1) - .5) * (wide - 40)));
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const shake = still ? 0 : hitting ? (['Titan', 'Bahamut'].includes(name) && q > .16 ? 5 : 2) * (1 - q) : 0;
  s.sky.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, Math.round(horizon * i / 4), W, Math.ceil(horizon / 4) + 1); });
  ctx.translate(Math.round(Math.sin(t * 71) * shake), Math.round(Math.cos(t * 83) * shake));
  for (let i = 0; i < 26; i++) g.dot(rnd(i) * W, rnd(i + 60) * horizon * .8, 2, 1, tone(s.color)[2]);
  const hill = tone(s.ground)[0], pts = [[-9, horizon + 9]];
  for (let x = -9; x <= W + 20; x += 20) pts.push([x, horizon - 6 - rnd(x + 77) * 26]);
  g.poly([...pts, [W + 20, horizon + 9]], hill);
  ctx.fillStyle = s.ground; ctx.fillRect(-9, horizon, W + 18, H - horizon + 9);
  for (let i = 0; i < 40; i++) g.dot(rnd(i + 5) * W, horizon + 6 + rnd(i + 90) * (H - horizon), 3 + rnd(i) * 8, 1, i % 2 ? hill : tone(s.ground)[2]);

  // Rays and a magic ring while it arrives
  const come = still ? 1 : ease((t - .35) / .9), ringY = v.y + 90, ring = ease(t / .4) * (1 - ease((t - 1.7) / .5));
  if (ring > 0 && !still) {
    for (const [r, c] of [[84, s.color], [78, tone(s.ground)[0]], [70, '#ffffff'], [67, tone(s.ground)[0]]]) g.ell(v.x, ringY, r * ring, r * ring * .24, c);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + t * 2; g.shard(v.x + Math.cos(a) * 58 * ring, ringY + Math.sin(a) * 14 * ring, 3, 4, 0, [s.color, '#ffffff']); }
    for (let i = 0; i < 24; i++) { const up = (rnd(i) + t * .9) % 1; g.dot(v.x + (rnd(i + 40) - .5) * 150 * ring, ringY - up * 150, 2, 5, i % 2 ? '#ffffff' : s.color); }
  }
  // The summon: some rise from the ring, some fly down, and Choco/Mog runs in
  let x = v.x, y = v.y + (name === 'Bahamut' || name === 'Phoenix' ? Math.sin(t * 2.6) * 4 : 0), clip = false;
  if (name === 'Choco/Mog') {
    x = mix(-110, v.x, come);
    if (q > 0) { if (q < .22) x = mix(v.x, W + 120, (q / .22) ** 2); else { x = mix(-120, W + 150, (q - .22) / .7); y = v.ground - 68; v.runX = x; } }
  } else if (name === 'Bahamut' || name === 'Phoenix') y -= (1 - come) * (v.y + 130);
  else { y += (1 - come) * 190; clip = come < 1; }
  const foesNow = () => foePics.forEach((pic, i) => { if (pic.complete) { const jolt = hitting && q > .2 && !still ? Math.sin(t * 60 + i) * 3 : 0; ctx.imageSmoothingEnabled = pic.width > 40; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(pic, Math.round(v.foes[i] - 20 + jolt), v.ground - 32, 40, 40); ctx.imageSmoothingEnabled = false; } });
  const hero = () => { ctx.save(); if (clip) { ctx.beginPath(); ctx.rect(-20, -20, W + 40, ringY + 20); ctx.clip(); } drawSummon(ctx, name, x, y, t, still ? 0 : p, .98); ctx.restore(); };
  if (v.runX > -999) { foesNow(); ATTACKS[name](g, q, t, v); hero(); return v; }
  hero();
  if (name === 'Titan' && p > 0 && q <= 0) slab(g, v.x, mix(v.y + 110, v.y - 94, p), 1, 0);
  if (name === 'Bahamut' && p > 0 && q <= 0) { const r = 4 + p * 13; for (let i = 0; i < 14; i++) { const a = i * .9, d = (1 - (t * 2 + rnd(i)) % 1) * 70; g.dot(v.x + Math.cos(a) * d, v.y - 30 + Math.sin(a) * d, 2, 2, '#e6c4ff'); } g.ell(v.x, v.y - 30, r, r, '#a24dff'); g.ell(v.x, v.y - 30, r * .7, r * .7, '#e6c4ff'); g.ell(v.x, v.y - 30, r * .4, r * .4, '#ffffff'); }
  foesNow();
  if (hitting) ATTACKS[name](g, q, t, v);
  return v;
}

let film = null; // the movie that is playing now
/** Plays a summon's movie, then calls done. A tap skips it. */
function playFilm(name, foeList, done) {
  const s = SUMMONS[name], box = document.createElement('div'), still = calm.matches;
  box.className = 'film';
  box.style.setProperty('--c', s.color);
  box.innerHTML = `<canvas></canvas><div class="film-name"><strong>${esc(name)}</strong></div><small>Tap to skip</small>`;
  const canvas = box.firstChild, k = Math.min(innerWidth / 200, innerHeight / 360);
  canvas.width = Math.ceil(innerWidth / k); canvas.height = Math.ceil(innerHeight / k);
  const ctx = canvas.getContext('2d'), label = box.querySelector('strong');
  const pics = foeList.slice(0, 6).map(f => Object.assign(new Image(), { src: pixels(...foeLook(f.name)) }));
  $('#fx').append(box);
  play('summon');
  const start = performance.now();
  let boom = false, over = false, last = -1;
  const end = () => { if (over) return; over = true; film = null; clearTimeout(late); box.remove(); done(); };
  const late = setTimeout(end, still ? 1800 : FILM.end * 1000 + 700); // in case the phone stops drawing
  film = { skip: end };
  box.onclick = end;
  const step = () => {
    if (over) return;
    const t = still ? 2 : (performance.now() - start) / 1000;
    if (t >= FILM.end) return end();
    if (t - last < .03) return requestAnimationFrame(step); // about 30 pictures a second is plenty for pixel art
    last = t;
    ctx.imageSmoothingEnabled = false;
    filmFrame(ctx, canvas.width, canvas.height, name, t, pics, still);
    if (t > FILM.attack && label.textContent === name) { label.textContent = `${s.attack}!`; label.parentNode.classList.add('shout'); }
    if (t > FILM.hit && !boom) { boom = true; play('boom'); }
    // Fade in from dark, one soft flash when it hits, and fade out to white
    const dark = 1 - ease(t / .35), flash = Math.max(0, .55 * (1 - Math.abs(t - FILM.hit) / .18), ease((t - FILM.over) / (FILM.end - FILM.over)));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (!still) for (const [a, c] of [[dark, '#0e0a2a'], [flash, '#ffffff']]) if (a > 0) { ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = c; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.globalAlpha = 1; }
    requestAnimationFrame(step);
  };
  step();
}

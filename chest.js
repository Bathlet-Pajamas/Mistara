'use strict';
/* Treasure boxes, opened from the Bag. The game master ticks what may be inside, then the player taps the box to open it.
   The ticks are kept in S.chest: {on: ['heal', ...], who: ['tifa', ...], armor: false, qty: 2, money: false, gil: 0}. */

/* ---------- What can be inside ----------
   Tune the odds here. First a kind is picked by its share, then one thing of that kind. The stronger a thing is, the rarer it is. */
const CHEST = {
  kinds: [ // [ticked name, label, share, which things]
    ['heal', 'Healing and cures', 40, ['HEALING', 'CURES']], ['attack', 'Attack items', 25, ['THROW IT!', 'ELEMENT ITEMS']], ['trick', 'Trick items', 15, ['TRICK ITEMS']],
    ['help', 'Helper items', 12, ['HELPERS']], ['gem', 'Treasure', 2, ['TREASURE ONLY']], ['orb', 'Mistara', 6, null],
  ],
  steep: 1.25,                                             // bigger number: strong things get even rarer
  orbs: { Heal: 50, Regrow: 70, Resurrect: 90, [ENEMY]: 90, All: 250, Elemental: 250 }, // every other magic is 40
  most: 80,      // 4 D20s
  gil: 10,       // each point on the dice is worth this much gil
};
/** How strong an item is, in points of damage or healing. Things that do neither go by their price. */
function itemPower(x) {
  if (x.group === 'TREASURE ONLY') return 200;
  if (x.group === 'CURES') return x.use?.cure === 'all' ? 100 : x.use ? 50 : 150;
  const u = x.use;
  if (u) {
    const one = (u.hp === 'all' ? 100 : u.hp || 0) + (u.mp === 'all' ? 60 : (u.mp || 0) * 1.5) + (u.revive ? 40 : 0);
    return one * (u.party ? 2 : 1) * (/Can't be used in a fight/.test(x.text) ? .4 : 1);
  }
  const hit = x.text.match(/(\d+) (?:[A-Z]+ )?damage to (one|every)/);
  if (hit) return hit[1] * (hit[2] === 'every' ? 2.5 : 1) + +(x.text.match(/heal (\d+)/)?.[1] || 0);
  return /in half/.test(x.text) ? 60 : 5 * (x.cost || 40);
}
/** Everything the ticked kinds can give: [{n, orb, chance, rare}], where all the chances add up to 1. */
function chestOdds(on = S.chest.on) {
  const picked = CHEST.kinds.filter(k => on.includes(k[0])), all = picked.reduce((n, k) => n + k[2], 0);
  return picked.flatMap(([kind, , share, groups]) => {
    const list = groups ? D.items.filter(x => groups.includes(x.group)).map(x => [x.name, itemPower(x)]) : orbKinds().filter(n => !(n in SUMMONS)).map(n => [n, CHEST.orbs[n] || 40]);
    const part = list.map(x => x[1] ** -CHEST.steep), sum = part.reduce((a, b) => a + b, 0);
    return list.map(([n], i) => ({ n, orb: !groups, kind, chance: share / all * part[i] / sum, rare: kind === 'gem' || part[i] / sum < .03 }));
  });
}
function pullOne(odds) {
  let at = Math.random();
  return odds.find(x => (at -= x.chance) < 0) || odds[0];
}
/** The next weapon after the one a hero is holding, or undefined when they have the best one. */
function nextWeapon(id) {
  const list = D.weapons.filter(w => w.who === id).map(w => w.name);
  return list[list.indexOf(S.chars[id].weapon) + 1];
}
/** The next armor after the best one anybody in the party is wearing. */
function nextArmor() {
  const list = D.armor.map(a => a.name), team = active().length ? active() : Object.keys(S.chars);
  return list[Math.max(...team.map(id => list.indexOf(S.chars[id].armor))) + 1];
}
/** What the dice window says when it is opened from here, or from the quiet Battle page (any). */
const CHEST_ROLLS = {
  gil: { title: 'Roll for gil!', after: n => ` × ${CHEST.gil} = <b>${n * CHEST.gil}</b> gil`, use: n => `Use ${n * CHEST.gil} gil` },
  surprises: { title: 'How many surprises?', after: n => n === 1 ? ' surprise' : ' surprises', use: n => `Use ${n}` },
  any: { title: 'Roll the dice!', after: () => '', use: () => 'Done' },
};
function useChestRoll(why, total) {
  if (why === 'any') { play('tap'); return render(); } // just for fun, or for a roll in the story
  if (why === 'gil') Object.assign(S.chest, { gil: total * CHEST.gil, money: true }); else S.chest.qty = clamp(total, 1, CHEST.most);
  store(); play(why === 'gil' ? 'buy' : 'tap'); render();
}
/** Fills a box: gil first, then the pulls (the rarest last), then armor, then weapons. */
function fillChest() {
  const c = S.chest, odds = chestOdds(), out = [];
  for (let i = 0; odds.length && i < c.qty; i++) {
    const x = pullOne(odds), same = out.find(o => o.n === x.n);
    if (same) same.qty++; else out.push({ ...x, qty: 1 });
  }
  out.sort((a, b) => b.chance - a.chance);
  if (c.money && c.gil) out.unshift({ n: `${c.gil} gil`, qty: 1, gil: c.gil });
  if (c.armor && nextArmor()) out.push({ n: nextArmor(), qty: 1, gear: 'New armor!' });
  for (const id of Object.keys(S.chars)) if (c.who.includes(id) && nextWeapon(id)) out.push({ n: nextWeapon(id), qty: 1, gear: `For ${S.chars[id].name}!` });
  return out;
}
const chestReady = () => S.chest.on.length > 0 || S.chest.money || (S.chest.armor && !!nextArmor()) || S.chest.who.some(nextWeapon);

const percent = n => n >= .0995 ? `${Math.round(n * 100)}%` : `${(n * 100).toFixed(1)}%`;
const chestSheets = {
  chest() {
    const c = S.chest, odds = chestOdds(), armor = nextArmor();
    const tick = (k, on, label, side, off) => `<label class="tick${off ? ' off' : ''}"><input type="checkbox" data-change="chest" data-k="${k}" ${on && !off ? 'checked' : ''} ${off ? 'disabled' : ''}><span class="info">${label}</span><small>${side}</small></label>`;
    const gear = n => `<b>${esc(n)}</b>${have(n) ? ` <small>(${have(n)} in the bag already)</small>` : ''}`;
    return ['Treasure box', `<div class="show"><img class="px chest-pic" src="${chestPicture()}" alt=""><p>Pick what can be inside. Then hand the phone over and let them open it!</p></div>
      <h3>Surprises</h3>${CHEST.kinds.map(([k, label]) => tick(k, c.on.includes(k), label, c.on.includes(k) ? percent(odds.filter(x => x.kind === k).reduce((n, x) => n + x.chance, 0)) : '')).join('')}
      <div class="row spread${c.on.length ? '' : ' off'}"><span>How many surprises?</span>${stepper('chestQty', c.qty, {})}</div>
      ${c.on.length ? `<div class="row">${btn('chestRoll', 'Roll for how many', { why: 'surprises' }, 'wide')}</div>` : ''}
      ${odds.length ? `<details class="odds"><summary><b>See every chance</b></summary>${[...odds].sort((a, b) => b.chance - a.chance).map(x => `<p><span>${esc(x.n)}${x.rare ? ' <b>★</b>' : ''}</span><span>${percent(x.chance)}</span></p>`).join('')}<p class="dim">Chance for each surprise. ★ is a rare find.</p></details>` : ''}
      <h3>Gil</h3>${tick('money', c.money, `<strong>Put gil in the box</strong><br>${c.gil ? `<b class="gold-text">${c.gil} gil</b>` : 'Roll the dice, times 10'}`, '100%')}
      <div class="row">${btn('chestRoll', c.gil ? 'Roll again' : 'Roll for gil', { why: 'gil' }, 'wide')}${btn('num', 'Type it in', { key: 'chestgil' })}</div>
      <h3>A new weapon for</h3>${Object.keys(S.chars).map(id => { const n = nextWeapon(id); return tick('who|' + id, c.who.includes(id), `<strong style="color:${HERO[id]}">${esc(S.chars[id].name)}</strong><br>${n ? gear(n) : 'Has the best weapon'}`, n ? '100%' : '', !n); }).join('')}
      <h3>New armor</h3>${tick('armor', c.armor, `<strong>One for the team</strong><br>${armor ? gear(armor) : 'You have the best armor'}`, armor ? '100%' : '', !armor)}
      <div class="stick">${btn('chestShow', 'Bring out the box!', {}, `gold wide full${chestReady() ? '' : ' off'}`)}</div>`];
  },
};
const chestActs = {
  chest() { play('tap'); open('chest'); },
  chestQty(d) { S.chest.qty = clamp(S.chest.qty + +d.d, 1, CHEST.most); store(); play('tap'); render(); },
  chestRoll(d) { play('tap'); open('dice', { why: d.why }); },
  chestShow() {
    if (!chestReady()) { play('no'); return toast('Tick something to put inside first!'); }
    if (S.chest.money && !S.chest.gil) { play('no'); return toast('Roll for the gil first!'); }
    if (!film) playChest();
  },
};
function chestTick(el) {
  const c = S.chest, [k, id] = el.dataset.k.split('|');
  if (k === 'armor' || k === 'money') c[k] = el.checked; else toggle(id ? c.who : c.on, id || k);
  store(); play('tap'); render();
  document.querySelector(`#sheet [data-k="${el.dataset.k}"]`)?.focus({ preventScroll: true });
}

/* ---------- The box, in pixels ---------- */
const WOOD = ['#210b12', '#43181a', '#6b2a1e', '#8f4122', '#b4602c', '#d98a45'], GOLD = ['#4a2408', '#8a4a0e', '#c47d18', '#f0b22c', '#ffdb62', '#fff7cc'],
  VELVET = ['#2b0522', '#520c38', '#80184c', '#b02c62', '#d9527f'], JEWEL = ['#04443f', '#0a7f6c', '#1fc79c', '#74f2c4', '#e6fff4'], STONE = ['#0b0820', '#15102f', '#211a44', '#30275c', '#433878', '#5b4f96'];
const GRID = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** A color from dark to light, with checkered dots in between like old games did. */
const tint = (ramp, v, x, y) => ramp[clamp(Math.floor(v * (ramp.length - 1) + (GRID[(y & 3) * 4 + (x & 3)] + .5) / 16), 0, ramp.length - 1)];
const speck = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
function texture(w, h, color) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = color(x, y); if (k) { g.fillStyle = k; g.fillRect(x, y, 1, 1); } }
  return c;
}
const BOX = { w: 112, body: 48, lid: 34, deep: 14, tall: 42 };
let boxArt, roomArt;
function boxParts() {
  if (boxArt) return boxArt;
  const { w, body, lid, tall } = BOX, ink = '#16060e';
  const strap = x => [[0, 11], [31, 9], [72, 9], [101, 11]].find(([a, n]) => x >= a && x < a + n);
  const planks = (x, y, high, light) => { // wood with a seam, grain and a few knots
    const row = Math.floor(y / high), at = y % high, knot = Math.hypot((x - 21 - row * 37 % 70) / 2, at - high / 2);
    if (at === high - 1) return WOOD[0];
    return tint(WOOD, light + (at === 0 ? .2 : 0) + (speck(Math.floor((x + row * 13) / 9), y) - .5) * .22 - (knot < 2.5 ? .25 : 0), x, y);
  };
  const band = (x, y, [a, n], light, rivet) => {
    const at = x - a;
    if (at === 0 || at === n - 1) return GOLD[0];
    const dx = at - (n - 1) / 2, dy = rivet - 3;
    if (rivet < 7 && Math.hypot(dx, dy) < 2.4) return dx + dy < -.8 ? GOLD[5] : dx + dy > 1.6 ? GOLD[1] : GOLD[4];
    return tint(GOLD, light + (at === 1 ? .28 : at === n - 2 ? -.24 : 0), x, y);
  };
  const edge = (y, x, high, light) => y === 0 || y === high - 1 ? GOLD[0] : tint(GOLD, light + (y === 1 ? .35 : y === high - 2 ? -.25 : 0) + (x % 12 < 2 && y > 1 && y < high - 2 ? -.3 : 0), x, y);
  const front = texture(w, body, (x, y) => {
    if (x === 0 || x === w - 1 || y === body - 1) return ink;
    const light = .62 - y / body * .34 - Math.abs(x - 46) / w * .22;
    if (y < 7) return edge(y, x, 7, .66);
    if (y > body - 9) return edge(y - body + 8, x, 7, .48);
    if (y === 7) return WOOD[0];
    const s = strap(x);
    return s ? band(x, y, s, light, (y + 3) % 13) : planks(x, y - 8, 11, light);
  });
  const top = texture(w, lid, (x, y) => {
    const curve = Math.round(9 * (1 - Math.sqrt(1 - (1 - Math.min(1, (y + .5) / 11)) ** 2)));
    if (x < curve || x >= w - curve) return null;
    if (y === 0 || x === curve || x === w - 1 - curve) return ink;
    const light = .92 - (y / lid) ** 1.3 * .55 - Math.abs(x - 42) / w * .2;
    if (y > lid - 8) return edge(y - lid + 7, x, 7, .72);
    if (y === lid - 8) return WOOD[0];
    const s = strap(x);
    return s ? band(x, y, s, light, (y + 8) % 13) : planks(x, y, 9, light);
  });
  const inside = texture(w, tall, (x, y) => {
    if (x < 1 || x > w - 2) return ink;
    if (x < 6 || x > w - 7 || y < 5) return tint(GOLD, .5 + (x === 1 || y === 1 ? .3 : 0) - (x > w - 7 ? .15 : 0), x, y);
    const a = (x + y) % 14, b = (x - y + 140) % 14, soft = Math.min(a, 14 - a, b, 14 - b);
    if (a < 2 && b < 2) return GOLD[4];
    return tint(VELVET, .18 + soft * .09 + y / tall * .3, x, y);
  });
  const lock = texture(27, 30, (x, y) => {
    const r = Math.max(Math.abs(x - 13), Math.abs(y - 13) * .92, (Math.abs(x - 13) + Math.abs(y - 13)) * .74), tail = y > 22 && Math.abs(x - 13) < 30 - y;
    if (r > 13 && !tail) return null;
    if (r > 12 || (tail && Math.abs(x - 13) > 28 - y)) return ink;
    const d = Math.hypot(x - 13, y - 13);
    if (d < 7.2) return d > 6.2 ? ink : Math.hypot(x - 10.5, y - 10) < 1.8 ? '#ffffff' : tint(JEWEL, .85 - Math.hypot(x - 10, y - 9.5) / 11, x, y);
    if (d < 9) return tint(GOLD, x + y < 25 ? .95 : .3, x, y);
    return tint(GOLD, .68 - (x + y - 26) / 60 + (r > 11 ? (x + y < 26 ? .3 : -.3) : 0), x, y);
  });
  return boxArt = { front, top, inside, lock };
}
/** Draws the box standing on (cx, floor). open goes from 0 (shut) to 1 (wide open); glow is how brightly the lock shines. */
function drawBox(g, cx, floor, open, glow = 0, unlocked = false) {
  const { front, top, inside, lock } = boxParts(), { w, body, lid, deep, tall } = BOX, x = Math.round(cx - w / 2), rim = floor - body, hinge = rim - deep;
  const turn = open * 1.72, edge = Math.round(hinge + deep * Math.cos(turn) - tall * Math.sin(turn)), face = Math.max(7, Math.round(lid * Math.cos(turn) + 5 * Math.sin(turn)));
  if (open > 0) {
    g.fillStyle = '#16060e'; g.fillRect(x + 2, hinge, w - 4, deep + 2);
    for (let i = 0; i < deep; i++) { g.fillStyle = tint(GOLD, .25 + i / deep * .75, i, 1); g.fillRect(x + 6 - (i >> 2), hinge + i, w - 12 + (i >> 2) * 2, 1); }
    for (let i = 0; i < 46; i++) { // a heap of gold
      const px = x + 8 + Math.floor(speck(i, 3) * (w - 20)), py = hinge + 2 + Math.floor(speck(i, 8) * (deep - 3)) - Math.round(6 * Math.sin((px - x) / w * Math.PI));
      if (edge > py - 2) continue;
      g.fillStyle = GOLD[1]; g.fillRect(px, py + 1, 5, 2); g.fillStyle = GOLD[3 + i % 2]; g.fillRect(px, py, 5, 2); g.fillStyle = GOLD[5]; g.fillRect(px + 1, py, 2, 1);
    }
    if (edge < hinge) g.drawImage(inside, x, edge, w, hinge - edge + 1);
  }
  g.drawImage(top, x, edge - face, w, face);
  g.drawImage(front, x, rim);
  const ly = rim - 13;
  if (!unlocked) g.drawImage(lock, Math.round(cx) - 13, ly);
  if (glow > 0 && !unlocked) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = glow; g.fillStyle = '#5dffd0'; for (const r of [6, 10, 15]) { g.globalAlpha = glow * .35; g.beginPath(); g.arc(Math.round(cx), ly + 13, r, 0, 7); g.fill(); } g.restore(); }
}
let chestPic;
function chestPicture() {
  if (chestPic) return chestPic;
  const c = Object.assign(document.createElement('canvas'), { width: BOX.w, height: BOX.body + BOX.lid });
  drawBox(c.getContext('2d'), BOX.w / 2, BOX.body + BOX.lid, 0);
  return chestPic = c.toDataURL();
}
let coinPic;
/** A little pile of gil: four stacks of coins. */
function coinPicture() {
  if (coinPic) return coinPic;
  const c = Object.assign(document.createElement('canvas'), { width: 32, height: 32 }), g = c.getContext('2d');
  for (const [left, bottom, tall] of [[9, 23, 4], [1, 27, 3], [18, 27, 5], [9, 30, 2]]) for (let i = 0; i < tall; i++) {
    const y = bottom - i * 3, top = i === tall - 1;
    g.fillStyle = '#16060e'; g.fillRect(left + 1, y - 5, 11, 7); g.fillRect(left, y - 4, 13, 5);
    for (let x = 1; x < 12; x++) { g.fillStyle = tint(GOLD, x < 3 ? .85 : .7 - x / 22, x, y); g.fillRect(left + x, y - 2, 1, 2); if (x % 3 === 0) { g.fillStyle = GOLD[1]; g.fillRect(left + x, y - 1, 1, 1); } }
    g.fillStyle = GOLD[4]; g.fillRect(left + 2, y - 4, 9, 2);
    if (top) { g.fillStyle = GOLD[5]; g.fillRect(left + 2, y - 4, 5, 1); g.fillStyle = GOLD[2]; g.fillRect(left + 5, y - 3, 4, 1); }
  }
  g.fillStyle = '#ffffff'; for (const [x, y] of [[26, 6], [5, 13]]) { g.fillRect(x - 2, y, 5, 1); g.fillRect(x, y - 2, 1, 5); }
  return coinPic = c.toDataURL();
}
/** The old stone vault behind the box: bricks, pillars, a floor and a stone step. */
function drawRoom(W, H, floor) {
  if (roomArt?.width === W && roomArt.height === H) return roomArt;
  const back = floor - 26, cx = W / 2, fires = [cx - 70, cx + 70], fy = back - 96;
  return roomArt = texture(W, H, (x, y) => {
    const lamp = Math.max(...fires.map(f => 1 - Math.hypot(x - f, (y - fy) * .8) / 105), 0) * .55;
    const step = [[72, -8, 7], [84, -1, 9]].find(([half, top, high]) => Math.abs(x - cx) < half && y >= floor + top && y < floor + top + high);
    if (step) { const at = y - floor - step[1]; return at === 0 ? STONE[5] : at === step[2] - 1 ? STONE[0] : tint(STONE, (at < 3 ? .85 : .55) - Math.abs(x - cx) / 300 - speck(x >> 2, y >> 1) * .1, x, y); }
    if (y >= back) { // floor tiles, wider toward the front
      const near = y - back + 14, lane = Math.floor((x - cx) / near * 1.1 + 100), row = Math.floor(Math.log2(near) * 2.6), seam = Math.abs(((x - cx) / near * 1.1 + 100) % 1) < .9 / near * 1.1 || row !== Math.floor(Math.log2(near - 1) * 2.6);
      return y === back ? STONE[0] : seam ? STONE[1] : tint(STONE, .3 + ((lane + row) & 1) * .16 + lamp * .5 - Math.abs(x - cx) / W * .25 + speck(x >> 1, y) * .06, x, y);
    }
    const p = Math.abs(Math.abs(x - cx) - 100);
    if (p < 11) return p > 9 ? STONE[0] : tint(STONE, .62 + lamp * .5 - p * .035 - (y % 34 === 0 ? .5 : 0) - (back - y) / H * .3, x, y);
    const row = Math.floor(y / 13), across = x + (row & 1) * 12, bx = across % 24, by = y % 13;
    if (bx === 0 || by === 0) return STONE[0];
    return tint(STONE, .14 + lamp + speck(Math.floor(across / 24), row) * .13 + (by === 1 || bx === 1 ? .12 : by === 12 ? -.1 : 0) + (speck(x, y) > .96 ? -.15 : 0), x, y);
  });
}
function drawTorch(g, x, y, t) {
  g.fillStyle = '#16060e'; g.fillRect(x - 4, y, 9, 5); g.fillRect(x - 2, y + 4, 5, 18);
  g.fillStyle = GOLD[3]; g.fillRect(x - 3, y + 1, 7, 2); g.fillStyle = WOOD[3]; g.fillRect(x - 1, y + 5, 3, 16); g.fillStyle = WOOD[5]; g.fillRect(x - 1, y + 5, 1, 16);
  const tick = Math.floor(t * 10);
  [['#b52a12', 5, 15], ['#ff7a1f', 4, 11], ['#ffd23f', 2, 7], ['#fffbe0', 1, 3]].forEach(([c, half, tall], i) => {
    g.fillStyle = c;
    for (let r = 0; r < tall; r++) { const w = half * Math.sin(Math.min(1, (1 - r / tall) * 1.25) * 1.7), sway = Math.round(Math.sin(tick * 1.3 + r * .5 + x) * r / 7); g.fillRect(Math.round(x - w) + sway, y - r + (i ? 0 : speck(tick, x) * 2 | 0), Math.max(1, Math.round(w * 2 + 1)), 1); }
  });
}

/* ---------- Sounds ---------- */
/** Notes to play from now: [seconds, voice, note, length, loudness]. Voices are the ones in music.js, plus creak and crash. */
function chestSound(notes) {
  if (!S.sound) return () => {};
  try {
    const ctx = audio ??= new AudioContext(), out = ctx.createGain(), squash = ctx.createDynamicsCompressor(), now = ctx.currentTime + .03;
    ctx.resume();
    out.gain.value = .9;
    out.connect(squash).connect(ctx.destination);
    for (const [at, v, n, d, vol] of notes) {
      const t = now + at;
      if (v === 'crash') {
        const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        s.buffer = hiss(ctx); s.loop = true; f.type = 'highpass'; f.frequency.value = n;
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
        s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + d);
      } else if (v === 'creak') { // an old hinge: a rough low buzz that climbs in little jerks
        const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 3;
        for (let i = 0; i <= 10; i++) { o.frequency.setValueAtTime(n * (1 + i * .11 + (i % 2) * .16), t + d * i / 11); g.gain.setValueAtTime(vol * (i % 2 ? .35 : 1), t + d * i / 11); }
        g.gain.setValueAtTime(.0001, t + d);
        o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + d);
      } else sound(ctx, out, { v, n, d, g: vol }, t);
    }
    return () => { out.gain.setTargetAtTime(0, ctx.currentTime, .04); setTimeout(() => out.disconnect(), 400); };
  } catch { return () => {}; } // no sound on this device
}
const SHOW = { rattles: [0, .62, 1.16, 1.5], unlock: 1.95, open: 2.35, wide: 2.95, first: 3.35, each: .85 };
const OPENING = [
  ...SHOW.rattles.flatMap((t, i) => [[t, 'kick', 0, 0, .5 + i * .1], [t + .02, 'snare', 0, 0, .16 + i * .04], [t + .09, 'bass', 40 + i * 2, .06, .3], [t + .16, 'hat', 0, 0, .14], [t + .2, 'pluck', 76 + i, .04, .07]]),
  ...[...Array(16)].map((_, i) => [1.2 + i * .047, 'snare', 0, 0, .02 + i * .008]),                               // drum roll
  ...[...Array(8)].map((_, i) => [1.2 + i * .094, 'strings', 55 + i, .12, .05 + i * .006]),                     // rising
  [SHOW.unlock, 'hat', 0, 0, .3], [SHOW.unlock, 'bell', 91, .1, .3], [SHOW.unlock + .07, 'bell', 98, .3, .28], [SHOW.unlock + .03, 'kick', 0, 0, .4],
  [SHOW.unlock + .12, 'creak', 95, .5, .3],
  [SHOW.open, 'kick', 0, 0, .8], [SHOW.open, 'crash', 5000, 1.6, .22], [SHOW.open, 'crash', 900, .5, .16],
  ...[60, 64, 67].flatMap(n => [[SHOW.open, 'brass', n + 5, .12, .12], [SHOW.open + .15, 'brass', n + 5, .1, .12], [SHOW.open + .28, 'brass', n + 7, .1, .12], [SHOW.open + .42, 'brass', n + 12, .75, .14]]),
  [SHOW.open + .42, 'bass', 36, .7, .4], [SHOW.open + .42, 'kick', 0, 0, .6],
  ...[72, 76, 79, 84, 88, 91, 96].map((n, i) => [SHOW.open + .5 + i * .06, 'bell', n, .2, .13]),
];
/** One thing pops out. Each is a step higher than the last, and rare finds and gear get a little cheer. */
const popSound = (i, big) => {
  const root = 72 + [0, 2, 4, 5, 7, 9, 11, 12, 14, 16][Math.min(i, 9)];
  return [[0, 'hat', 0, 0, .15], [.02, 'pluck', root - 12, .05, .14], [.12, 'bell', root, .12, .24], [.2, 'bell', root + 7, .3, .24],
    ...(big ? [[.12, 'kick', 0, 0, .5], [.12, 'crash', 6500, .9, .1], ...[0, 4, 7].map(n => [.28, 'brass', root - 12 + n, .4, .09]), ...[12, 16, 19, 24].map((n, k) => [.3 + k * .06, 'bell', root + n, .2, .13])] : [])];
};

/* ---------- The big moment ---------- */
/** Shows the shut box. A tap fills it, puts everything in the bag right away, and plays the opening. */
function playChest() {
  const box = document.createElement('div'), still = calm.matches;
  box.className = 'film chest';
  box.innerHTML = `<canvas></canvas><div class="film-name"><strong>A treasure box!</strong></div><div class="finds"></div><p class="chest-tap">Tap to open!</p>`;
  $('#fx').append(box);
  const canvas = box.firstChild, title = box.querySelector('strong'), finds = box.querySelector('.finds'), foot = box.querySelector('.chest-tap'), g = canvas.getContext('2d');
  let k, W, H, floor, cx, loot = null, each = SHOW.each, started = 0, shown = 0, stage = 'shut', over = false, last = 0, bits = [], hush = [];
  const fit = () => {
    k = Math.max(1.5, Math.min(innerWidth / 170, innerHeight / 340));
    W = canvas.width = Math.ceil(innerWidth / k); H = canvas.height = Math.ceil(innerHeight / k);
    floor = Math.round(H * .8); cx = Math.round(W / 2);
    finds.style.maxHeight = `${stage === 'done' ? innerHeight - 180 : (floor - 112) * k - 74}px`; // at the end a long list may cover the box
  };
  const noise = notes => hush.push(chestSound(notes));
  const spray = (n, gold) => { if (!still) for (let i = 0; i < n; i++) bits.push({ x: cx + (Math.random() - .5) * 80, y: floor - 56, vx: (Math.random() - .5) * 130, vy: -90 - Math.random() * 170, coin: gold && Math.random() < .55, c: ['#fff7cc', '#ffdb62', '#74f2c4', '#ff9ad5', '#7fdcff'][i % 5], life: 1.2 + Math.random() * 1.2, age: 0 }); };
  const pop = quiet => {
    const x = loot[shown], big = x.rare || x.gear || x.gil, el = document.createElement('div');
    el.className = `find${big ? ' big' : ''}`;
    el.style.setProperty('--c', x.orb ? ORB[x.n] : x.rare ? '#ff9ad5' : x.gear ? '#7fdcff' : '#ffd23f');
    el.innerHTML = `<span class="find-pic">${x.orb ? `<i class="orb find-orb" style="--c:${ORB[x.n]}"></i>` : x.gil ? `<img class="px" src="${coinPicture()}" alt="">` : thingImg(x.n)}${x.qty > 1 ? `<b>×${x.qty}</b>` : ''}</span><strong>${esc(x.n)}</strong><small>${x.gear ? esc(x.gear) : x.rare ? 'Rare find!' : x.orb ? 'Mistara' : ''}</small>`;
    finds.append(el);
    finds.scrollTop = finds.scrollHeight;
    shown++;
    if (quiet) return;
    noise(popSound(shown - 1, big));
    if (still) return;
    spray(big ? 26 : 9, false);
    const at = el.getBoundingClientRect(), dx = cx * k - at.left - at.width / 2, dy = (floor - 58) * k - at.top - at.height / 2;
    el.animate([{ transform: `translate(${dx}px,${dy}px) scale(.15)`, opacity: 0 }, { transform: `translate(${dx * .5}px,${dy * .35 - 30}px) scale(1.1)`, opacity: 1, offset: .45 }, { transform: 'scale(1.3)', offset: .75 }, { transform: 'none' }], { duration: big ? 620 : 480, easing: 'ease-out' });
  };
  const finish = () => {
    while (shown < loot.length) pop(true);
    stage = 'done'; fit(); finds.scrollTop = 0;
    foot.className = 'chest-take';
    foot.innerHTML = '<button type="button" class="btn gold wide">Take it all!</button>';
    foot.firstChild.onclick = e => { e.stopPropagation(); play('buy'); end(); };
  };
  const end = () => {
    if (over) return;
    over = true; film = null; hush.forEach(f => f()); box.remove(); removeEventListener('resize', fit);
    if (loot) { ui.stack = []; toast(loot.every(x => x.gil) ? `You got ${loot[0].n}!` : 'Everything is in the bag!'); }
    render();
  };
  const begin = () => {
    loot = fillChest();
    each = Math.min(SHOW.each, 9 / loot.length); // a very full box goes faster
    finds.classList.toggle('many', loot.length > 6);
    change(() => {
      for (const x of loot) if (x.gil) S.gil += x.gil; else if (x.orb) for (let i = 0; i < x.qty; i++) newOrb(S, x.n, 1); else addBag(x.n, x.qty);
      S.chest = { ...S.chest, who: [], armor: false, money: false, gil: 0 }; // gil and gear are picked by hand each time
    });
    stage = 'opening'; started = performance.now();
    foot.textContent = '';
    if (still) { noise(OPENING.filter(n => n[0] >= SHOW.open).map(n => [n[0] - SHOW.open, ...n.slice(1)])); title.textContent = 'Treasure!'; return finish(); }
    noise(OPENING);
  };
  const tap = () => {
    if (stage === 'shut') begin();
    else if (stage === 'opening') { hush.forEach(f => f()); hush = []; title.textContent = 'Treasure!'; started = -1e6; finish(); }
  };
  film = { quiet: true, tap: () => stage === 'done' ? foot.firstChild.click() : tap(), skip: () => stage === 'opening' ? tap() : end() };
  box.onclick = tap;
  addEventListener('resize', fit);
  fit(); syncMusic();
  const draw = now => {
    if (over) return;
    requestAnimationFrame(draw);
    if (now - last < 30) return;
    const dt = Math.min(.06, (now - last) / 1000), clock = now / 1000;
    last = now;
    const t = stage === 'shut' ? -1 : still ? 99 : (now - started) / 1000;
    if (stage === 'opening') {
      if (t > SHOW.open && title.textContent !== 'Treasure!') { title.textContent = 'Treasure!'; title.parentNode.classList.add('shout'); spray(70, true); }
      if (shown < loot.length && t > SHOW.first + shown * each) pop();
      if (shown === loot.length && t > SHOW.first + shown * each) finish();
    }
    const shut = t < SHOW.open - .28, lift = clamp((t - SHOW.open + .28) / (SHOW.wide - SHOW.open + .28), 0, 1), open = shut ? 0 : Math.min(1.06, 1 - (1 - lift) ** 3 + Math.sin(lift * 3.14) * .1);
    let jx = 0, jy = 0, hit = 0;
    for (const [i, r] of SHOW.rattles.entries()) { const q = (t - r) / .32; if (q >= 0 && q < 1) { hit = 1 - q; jy = -Math.round(Math.sin(q * 3.14) * (5 + i * 3)); jx = Math.round(Math.sin(q * 30) * (2 + i)); } }
    if (t > 1.5 && shut) jx += Math.round(Math.sin(t * 90) * 2);
    if (stage === 'shut' && !still) { const beat = clock % 2.4; if (beat < .3) jx = Math.round(Math.sin(beat * 50)); }
    const quake = !still && t > SHOW.open && t < SHOW.open + .35 ? Math.round(Math.sin(t * 80) * 3) : 0;
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
    g.drawImage(drawRoom(W, H, floor), 0, 0);
    g.translate(quake, 0);
    for (const x of [cx - 70, cx + 70]) drawTorch(g, x, floor - 122, still ? 0 : clock);
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#ff7a1f'; // warm, flickering light around the torches
    for (const x of [cx - 70, cx + 70]) for (const r of [14, 26, 42, 62]) { g.globalAlpha = .055; g.beginPath(); g.arc(x, floor - 128, r + (still ? 0 : Math.round(Math.sin(clock * 9 + x + r) * 1.5)), 0, 7); g.fill(); }
    g.restore();
    const bright = clamp((t - SHOW.open + .1) / .3, 0, 1), y = floor + jy, mouth = floor - 56;
    if (bright) { // beams of light behind the open lid
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 14; i++) {
        const a = i / 14 * Math.PI * 2 + (still ? 0 : clock * .25), wide = i % 2 ? .1 : .16, far = 260 * bright;
        g.globalAlpha = bright * (i % 2 ? .13 : .2); g.fillStyle = i % 3 ? '#ffc94a' : '#ff8fd0';
        g.beginPath(); g.moveTo(cx, mouth - 14); g.lineTo(cx + Math.cos(a - wide) * far, mouth - 14 + Math.sin(a - wide) * far); g.lineTo(cx + Math.cos(a + wide) * far, mouth - 14 + Math.sin(a + wide) * far); g.fill();
      }
      g.restore();
    }
    g.fillStyle = 'rgb(5 3 16 / .55)'; g.fillRect(cx - 60 - (jy >> 1), floor - 3, 120 + (jy >> 1) * 2, 4);
    drawBox(g, cx + jx, y - 2, open, stage === 'shut' ? .5 + Math.sin(clock * 3) * .4 : Math.min(1.6, .6 + Math.max(0, t) * .5), t > SHOW.unlock);
    if (hit > 0 && t > .5) { g.fillStyle = `rgb(255 233 140 / ${hit})`; g.fillRect(cx + jx - 54, y - 52, 108, 2); } // light slips out under the lid
    if (hit > .6) for (const s of [-1, 1]) { g.fillStyle = '#8d83b8'; for (let i = 0; i < 4; i++) g.fillRect(cx + s * (58 + i * 4 + (1 - hit) * 16), floor - 3 - i % 2 * 3 - (1 - hit) * 6, 3, 3); }
    if (t > SHOW.unlock && t < SHOW.unlock + .7) { const q = t - SHOW.unlock; g.save(); g.translate(cx + q * 46, floor - 50 - q * 90 + q * q * 260); g.rotate(q * 9); g.drawImage(boxParts().lock, -13, -15); g.restore(); } // the lock flies off
    if (bright) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { g.globalAlpha = bright * .1; g.fillStyle = '#ffd257'; g.fillRect(cx - 50 + i * 3, mouth - 4 - i * 9, 100 - i * 6, 12 + i * 9); } g.restore(); }
    if (bright && !still && Math.random() < .35) bits.push({ x: cx + (Math.random() - .5) * 92, y: mouth, vx: (Math.random() - .5) * 12, vy: -34 - Math.random() * 30, float: true, c: Math.random() < .5 ? '#fff7cc' : '#ffdb62', life: 2, age: 0 });
    bits = bits.filter(b => (b.age += dt) < b.life);
    for (const b of bits) {
      if (!b.float) { b.vy += 330 * dt; if (b.y > floor + 6 && b.vy > 0) { b.vy *= -.45; b.vx *= .6; b.y = floor + 6; } }
      b.x += b.vx * dt; b.y += b.vy * dt;
      const x = Math.round(b.x), y = Math.round(b.y);
      if (b.coin) { const w = Math.max(1, Math.round(Math.abs(Math.cos(b.age * 11)) * 6)), left = x - (w >> 1); g.fillStyle = GOLD[0]; g.fillRect(left - 1, y - 3, w + 2, 7); g.fillStyle = GOLD[3]; g.fillRect(left, y - 3, w, 7); g.fillStyle = GOLD[5]; g.fillRect(left, y - 2, Math.max(1, w >> 2), 4); }
      else if (b.life - b.age > .3 || Math.floor(b.age * 20) % 2) { g.fillStyle = b.c; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
    }
    const flash = still ? 0 : 1 - Math.abs(t - SHOW.open - .06) / .16;
    if (flash > 0) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = flash * .7; g.fillStyle = '#fff7cc'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  };
  requestAnimationFrame(draw);
}

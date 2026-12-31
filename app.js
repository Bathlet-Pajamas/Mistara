'use strict';
const SAVE_KEY = 'mistara-save';
const FILES = ['characters', 'items', 'weapons', 'armor', 'spells', 'enemies', 'bosses'];
const STATUS = {
  // color, what it does, how many turns it lasts
  Poison: ['#b06bff', 'Loses HP every turn', 3], Stun: ['#ffd23f', 'Skips a turn', 1], Sleep: ['#7fa4ff', 'Zzz... until hit', 2],
  Blind: ['#8d93b5', 'PHY attacks do half', 2], Silence: ['#ff9ad5', "Can't cast spells", 2], Frog: ['#52c94f', "Ribbit! Can't cast, PHY attacks do half", 2],
};
const ELEMENT = { Lightning: '#ffd23f', Fire: '#ff6a2b', Ice: '#7fdcff', Wind: '#7dffb0', Earth: '#d99a55' };
const ORB = { ...ELEMENT, Cure: '#4be38a', Heal: '#ff9ad5', Regrow: '#b6e05c', Resurrect: '#ffffff', All: '#3f6bff', Elemental: '#c86bff', [ENEMY]: '#1fd6c1', ...Object.fromEntries(Object.keys(SUMMONS).map(n => [n, '#ff3b4d'])) };
/** Mistara that power up the one they are linked to. They only work in a pair of joined slots. */
const SUPPORT = {
  All: { max: 5, note: 'Lets a linked magic reach everyone.', level: n => `Level ${n}: ${n} ${n === 1 ? 'use' : 'uses'} each battle` },
  Elemental: { max: 2, note: 'Puts a linked energy into your weapon or armor.', level: n => `Level ${n}: armor ${n === 1 ? 'halves' : 'soaks up'} the energy` },
};
const HERO = { hero: '#ffd23f', tifa: '#ff5d6e', barret: '#58cf6b', aeris: '#ff9ad5', cid: '#5cc8ff' };
const HERO_ART = { hero: ['#3d6bff', '#ffd23f'], tifa: ['#ffffff', '#ff4f5e'], barret: ['#4f9a55', '#ffd23f'], aeris: ['#ff86b8', '#ff4f5e'], cid: ['#3d7fd0', '#ffd23f'] };
const GEAR_ICON = { hero: 'sword', tifa: 'glove', barret: 'gun', aeris: 'rod', cid: 'spear' };
const MODS = ['PHY ATK', 'MAG ATK', 'PHY DEF', 'MAG DEF'];
const MAX_LEVEL = 15, START_GEAR_SELL = 5;

const D = {};             // game data from the data folder
const byName = {};        // every item, weapon and armor
const foes = {};          // every enemy and boss
let S;                    // the saved game
const undo = [];
const ui = { tab: 'party', stack: [], shop: 'buy', cat: 'item', bag: 'item', filter: {}, pick: 1, gm: false, heroTab: 'stats', action: null, tools: false };

const $ = s => document.querySelector(s);
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const img = (name, a, c, cls = '') => `<img class="px ${name in PICS ? 'art ' : ''}${cls}" src="${pixels(name, a, c)}" alt="">`;
const btn = (act, label, args = {}, cls = '') =>
  `<button type="button" class="btn ${cls}" data-act="${act}"${Object.entries(args).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('')}>${label}</button>`;

/* ---------- Saved game ---------- */
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function newGame() {
  return {
    version: 1, game: newId(), gil: 50, notes: '', sound: true, music: true, volume: 50, hideOut: true, scene: 'Meadow', prices: {}, foes: [], loot: null, expWin: null, drops: null, before: null, hitOn: 3, dice: { hit: { sides: 6, count: 1 }, damage: { sides: 20, count: 1 }, gil: { sides: 20, count: 1 }, surprises: { sides: 6, count: 1 }, any: { sides: 20, count: 1 } }, d20: true, nextId: 1, turn: { key: null, round: 1, acts: 0 },
    chest: { on: ['heal'], who: [], armor: false, qty: 2, money: false, gil: 0 }, orbs: {}, nextOrb: 1, skills: [], orbStock: firstStock(), ship: { on: false, x: 142, y: 268 },
    bag: { Potion: 3, Antidote: 1, 'Phoenix Down': 1 },
    stock: Object.fromEntries(Object.values(byName).filter(x => x.cost &&
      x.cost <= { item: 15, weapon: 250, armor: 200 }[x.cat]).map(x => [x.name, true])),
    chars: Object.fromEntries(D.characters.map((c, i) => [c.id, {
      name: c.name, active: i < 3, level: 1, exp: 0, hp: c.levels[0].hp, mp: c.levels[0].mp, addHp: 0, addMp: 0, addMods: [0, 0, 0, 0],
      weapon: c.weapon, armor: c.armor, status: [], boosts: [], regrow: 0, alls: {}, sockets: { weapon: [], armor: [] },
    }])),
  };
}
/** A hero who is newer than the save waits at camp, at about the level of the team, and the shop gets the cheaper weapons for them. */
function welcome(base, out, old) {
  const all = Object.values(old.chars), on = all.filter(c => c.active), team = on.length ? on : all;
  for (const id in base.chars) if (!old.chars[id] && team.length) {
    const level = clamp(Math.floor(team.reduce((n, c) => n + (c.level || 1), 0) / team.length), 1, MAX_LEVEL), { hp, mp } = D.characters.find(c => c.id === id).levels[level - 1];
    Object.assign(out.chars[id], { active: false, level, hp, mp });
    out.stock = { ...out.stock };
    for (const w of D.weapons) if (w.who === id && base.stock[w.name]) out.stock[w.name] = true;
  }
}
/** Old saves and backups get any newer fields filled in. */
function fixSave(old) {
  if (!old || typeof old !== 'object' || !old.chars || typeof old.bag !== 'object') throw new Error('Not a save file');
  old = JSON.parse(JSON.stringify(old).replace(/Shinra/g, 'Dorfer')); // the old name, from saves made before the change
  const base = newGame();
  const out = { ...base, ...old, chars: {} };
  for (const id in base.chars) out.chars[id] = { ...base.chars[id], ...old.chars[id] };
  welcome(base, out, old);
  out.foes = (old.foes || []).filter(f => foes[f.name]).map(f => ({ boosts: [], ...f }));
  out.dice = { ...base.dice, ...old.dice };
  out.chest = { ...base.chest, ...old.chest };
  out.ship = { ...base.ship, ...old.ship };
  if (!old.d20) out.dice = { ...out.dice, damage: { sides: 20, count: 1 } }; // damage is a D20 now; it can still be changed
  out.before = old.before ? fixSave(old.before) : null;
  out.drops = old.drops ? old.drops.filter(n => byName[n]) : null;
  for (const c of Object.values(out.chars)) {
    if (!byName[c.weapon]) c.weapon = '';
    if (!byName[c.armor]) c.armor = '';
  }
  fixOrbs(out, !old.orbs, !old.skills);
  return out;
}
function store() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch { toast("Couldn't save! Make a backup in MENU."); }
}
/* Five save slots, next to the game being played (which always saves itself). */
const SLOTS = [1, 2, 3, 4, 5], slotKey = n => `${SAVE_KEY}-slot-${n}`;
/** What is in a slot: {at: when, save: the game}, null when empty, or {broken: true}. */
function readSlot(n) {
  const text = localStorage.getItem(slotKey(n));
  if (!text) return null;
  try { const { at, save } = JSON.parse(text); return { at, save: fixSave(save) }; } catch { return { broken: true }; }
}
function writeSlot(n) {
  try { localStorage.setItem(slotKey(n), JSON.stringify({ at: Date.now(), save: { ...S, before: null } })); } catch { play('no'); return toast("Couldn't save! This device is full."); }
  play('buy'); render(); toast(`Saved in slot ${n}!`);
}
/** Swaps in another game. Undo brings the old one back, and the sound settings stay as they are. */
function swapGame(next) {
  const { sound, music, volume } = S;
  change(() => { S = Object.assign(next, { sound, music, volume, game: newId() }); Object.assign(ui, { stack: [], action: null, tab: 'party' }); });
}
function slotRow(n) {
  const s = readSlot(n), g = s?.save, team = g && Object.keys(g.chars).filter(id => g.chars[id].active);
  const when = g && new Date(s.at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  return `<div class="slot${s ? '' : ' empty-slot'}"><div class="slot-top"><b>Slot ${n}</b>${g ? `<small>${when}</small>${gilTag(g.gil)}` : `<small>${s ? "Can't be read" : 'Empty'}</small>`}</div>
    ${g ? `<div class="slot-team">${team.map(id => `<span>${img(id, ...HERO_ART[id])}<small>${esc(g.chars[id].name)}<br>Level ${g.chars[id].level}</small></span>`).join('') || '<small>Nobody in the party</small>'}</div>` : ''}
    <div class="row">${btn('saveSlot', 'Save here', { n }, g ? 'small' : 'small green')}${g ? btn('loadSlot', 'Load', { n }, 'small gold') : ''}${s ? btn('clearSlot', 'Delete', { n }, 'small') : ''}</div></div>`;
}
/** Every change goes through here, so it can be undone and is always saved. */
function change(fn) {
  undo.push(JSON.stringify(S));
  if (undo.length > 40) undo.shift();
  const result = fn();
  if (!allDown()) S.drops = null; else S.drops ??= rollDrops(); // the moment a battle is won, see what the enemies dropped
  store();
  render();
  return result;
}

/* ---------- Numbers ---------- */
const base = id => D.characters.find(c => c.id === id).levels[S.chars[id].level - 1];
const maxHp = id => Math.max(1, base(id).hp + S.chars[id].addHp);
const maxMp = id => Math.max(0, base(id).mp + S.chars[id].addMp);
function mods(id, weapon = S.chars[id].weapon, armor = S.chars[id].armor) {
  const w = byName[weapon] || {}, a = byName[armor] || {}, b = base(id).mods, add = S.chars[id].addMods;
  return [b[0] + add[0] + (w.phy || 0), b[1] + add[1] + (w.mag || 0), b[2] + add[2] + (a.phy || 0), b[3] + add[3] + (a.mag || 0)];
}
const signed = n => (n < 0 ? '' : '+') + n;
const price = n => S.prices[n] ?? byName[n].cost;
function sellPrice(n) {
  const p = price(n);
  return p === null ? 0 : p === 0 ? START_GEAR_SELL : Math.max(1, Math.floor(p / 2));
}
const have = n => S.bag[n] || 0;
function addBag(n, qty) {
  const left = clamp(have(n) + qty, 0, 999);
  if (left) S.bag[n] = left; else delete S.bag[n];
}
const active = () => Object.keys(S.chars).filter(id => S.chars[id].active);
const foe = uid => S.foes.find(f => f.uid === +uid);
const loot = () => S.loot ?? S.foes.reduce((n, f) => n + foes[f.name].gil, 0);

/* ---------- Experience and treasure ----------
   Tune the whole game's speed here. c.exp counts from the hero's last level up. */
const EXP = {
  need: lv => 5 * lv * (lv + 8),                               // from this level to the next one
  pace: 2 / 3,                                                 // share of the full exp that battles give; lower is slower leveling
  foe: e => e.exp ?? Math.round(10 * EXP.pace * e.level * (e.boss ? 5 : 1)), // give an enemy its own "exp" in the data files to change it
};
const expWin = () => S.expWin ?? S.foes.reduce((n, f) => n + EXP.foe(foes[f.name]), 0);
const expFor = id => S.chars[id].active && S.chars[id].hp > 0 ? expWin() : Math.floor(expWin() / 2);
const expTotal = (lv, extra = 0) => { for (let i = 1; i < lv; i++) extra += EXP.need(i); return extra; };
/** After a level is changed by hand, keep the exp bar from being overfull. */
const fitExp = c => { c.exp = c.level >= MAX_LEVEL ? 0 : Math.min(c.exp, EXP.need(c.level) - 1); };
const snapshot = ids => Object.fromEntries(ids.map(id => [id, { level: S.chars[id].level, was: [maxHp(id), maxMp(id), ...mods(id)] }]));
function raise(id) {
  const c = S.chars[id], hp = maxHp(id), mp = maxMp(id);
  c.level++;
  if (c.hp > 0) c.hp += maxHp(id) - hp;
  c.mp += maxMp(id) - mp;
}
function gainExp(id, n) {
  const c = S.chars[id];
  c.exp += n;
  while (c.level < MAX_LEVEL && c.exp >= EXP.need(c.level)) { c.exp -= EXP.need(c.level); raise(id); }
  fitExp(c);
}

const DROP = {
  first: .92,        // chance that a battle drops something for sure
  heal: .55,         // ...and that it is a healing potion
  more: .3,          // chance of one more for each enemy
  megalixir: .002, elixir: .006, // out of every drop, about 1 in 125 is an elixir
};
/** One random item. Cheap things are common, and pricey ones wait for stronger enemies. */
function rollItem(level, least = 0) {
  const r = Math.random();
  if (r < DROP.megalixir) return 'Megalixir';
  if (r < DROP.megalixir + DROP.elixir) return 'Elixir';
  const cap = 10 + 6 * level;
  const list = D.items.filter(x => !/lixir/.test(x.name)).map(x => {
    const cost = x.cost ?? 90; // the Source gems have no price
    return [x.name, cost < least ? 0 : (cost > cap ? .15 : 1) * ({ Potion: 5, 'Hi-Potion': 3, Ether: 3, 'Phoenix Down': 2 }[x.name] || 1) / cost];
  });
  let at = Math.random() * list.reduce((n, x) => n + x[1], 0);
  return (list.find(x => (at -= x[1]) < 0) || list[0])[0];
}
function rollDrops() {
  const all = S.foes.map(f => foes[f.name]), level = Math.max(...all.map(e => e.level)), out = [];
  if (Math.random() < DROP.first) out.push(Math.random() < DROP.heal ? (Math.random() < (level - 3) / 12 ? 'Hi-Potion' : 'Potion') : rollItem(level));
  for (const e of all) {
    if (e.boss) out.push(rollItem(level, 15), rollItem(level, 15)); // bosses always leave two good things
    else if (Math.random() < DROP.more) out.push(rollItem(level));
  }
  return out;
}
const dropList = () => Object.entries((S.drops || []).reduce((o, n) => ({ ...o, [n]: (o[n] || 0) + 1 }), {}));

const spellsOf = id => D.spells.flatMap(l => l.spells.slice(0, levelOf(id, l.line)).map((s, i) => ({ ...s, tier: i + 1, line: l.line, kind: l.kind })));

/** Working pairs in a hero's gear: {slot: 'weapon', support: 'All', lv: 2, line: 'Fire', lineLv: 3}. */
function links(id) {
  const c = S.chars[id], out = [];
  for (const slot of ['weapon', 'armor']) {
    let n = 0;
    for (const kind of byName[c[slot]]?.slots || '') {
      const [a, b] = c.sockets[slot].slice(n, n + 2).map(o => S.orbs[o]);
      n += kind === 'P' ? 2 : 1;
      if (kind === 'P' && a && b) for (const [sup, x] of [[a, b], [b, a]]) if (sup.n in SUPPORT && !(x.n in SUPPORT)) out.push({ slot, support: sup.n, lv: sup.lv, line: x.n, lineLv: x.lv });
    }
  }
  return out;
}
/** Linked Alls that work for a magic. The magic next to the All has to be strong enough for the spell (its tier). */
const allsFor = (id, line, tier = 1) => links(id).filter(l => l.support === 'All' && l.line === line && l.lineLv >= tier && !(line in SUMMONS) && line !== ENEMY);
/** How many more times this battle a hero can use a magic on everyone. Two linked pairs add up. */
const allLeft = (id, line, tier) => Math.max(0, allsFor(id, line, tier).reduce((n, l) => n + l.lv, 0) - (S.chars[id].alls[line] || 0));
const allLines = id => [...new Set(links(id).map(l => l.line).filter(n => allsFor(id, n).length))];
/** The energy inside a mistara: Fire is Fire, and so is Ifrit. */
const energyOf = line => line in ELEMENT ? line : SUMMONS[line]?.element || '';
const elementLinks = (id, slot) => links(id).filter(l => l.slot === slot && l.support === 'Elemental' && energyOf(l.line));
const elementsIn = (id, slot) => [...new Set(elementLinks(id, slot).map(l => energyOf(l.line)))];
const summonsOf = id => Object.keys(SUMMONS).filter(n => levelOf(id, n));
/** How many more times this battle a hero can call a summon. Two orbs of the same summon add up. */
const callsLeft = (id, n) => Math.max(0, worn(id).filter(x => x.n === n).reduce((t, x) => t + x.lv, 0) - (S.chars[id].alls[n] || 0));
function linkText({ slot, support, lv, line }) {
  if (support === 'All' && line in SUMMONS) return `${line} already hits every enemy, so All does nothing here.`;
  if (support === 'All' && line === ENEMY) return "All doesn't work with Enemy Skill.";
  if (support === 'All') return `${line} can reach everyone, ${lv} ${lv === 1 ? 'time' : 'times'} each battle.`;
  const energy = energyOf(line);
  if (!energy) return line in SUMMONS ? `${line} has no energy for Elemental to use.` : `Elemental only works with ${Object.keys(ELEMENT).join(', ')}.`;
  return slot === 'weapon' ? `Attacks also do ${energy} damage, using MAG ATK.` : lv === 1 ? `${energy} attacks do half damage.` : `${energy} attacks heal instead of hurt.`;
}

/** One place that knows how to read and write each number the keypad can change. */
function target(key) {
  const [kind, id] = key.split('|');
  const c = S.chars[id];
  if (kind === 'hp') return { title: `${c.name}'s HP`, get: () => c.hp, set: v => c.hp = v, max: maxHp(id), ops: ['hurt', 'heal', 'set', 'full'] };
  if (kind === 'mp') return { title: `${c.name}'s MP`, get: () => c.mp, set: v => c.mp = v, max: maxMp(id), ops: ['spend', 'restore', 'set', 'full'] };
  if (kind === 'maxhp') return { title: `${c.name}'s max HP`, get: () => maxHp(id), set: v => c.addHp = v - base(id).hp, ops: ['set'] };
  if (kind === 'maxmp') return { title: `${c.name}'s max MP`, get: () => maxMp(id), set: v => c.addMp = v - base(id).mp, ops: ['set'] };
  if (kind === 'gil') return { title: 'Gil', get: () => S.gil, set: v => S.gil = v, ops: ['spend', 'add', 'set'] };
  if (kind === 'chestgil') return { title: 'Gil in the box', get: () => S.chest.gil, set: v => { S.chest.gil = v; S.chest.money = v > 0; }, ops: ['set'] };
  if (kind === 'loot') return { title: 'Gil from this battle', get: loot, set: v => S.loot = v, ops: ['set'] };
  if (kind === 'winexp') return { title: 'Exp from this battle', get: expWin, set: v => S.expWin = v, ops: ['set'] };
  if (kind === 'exp') return { title: `${c.name}'s exp`, get: () => c.exp, set: v => gainExp(id, v - c.exp), ops: ['add', 'set'] };
  if (kind === 'bag') return { title: id, get: () => have(id), set: v => addBag(id, v - have(id)), ops: ['remove', 'add', 'set'] };
  if (kind === 'price') return { title: `Price of ${id}`, get: () => price(id) ?? 0, set: v => S.prices[id] = v, ops: ['set'] };
  if (kind === 'orbprice') return { title: `Price of ${id}`, get: () => orbPrice(id), set: v => S.prices['orb:' + id] = v, ops: ['set'] };
  if (kind === 'foe') { const f = foe(id); return { title: `${f.label}`, get: () => f.hp, set: v => f.hp = v, max: f.max, ops: ['hurt', 'heal', 'set', 'full'] }; }
  if (kind === 'foemax') { const f = foe(id); return { title: `${f.label}'s max HP`, get: () => f.max, set: v => { f.max = Math.max(1, v); f.hp = Math.min(f.hp, f.max); }, ops: ['set'] }; }
}
const OPS = {
  hurt: ['Hurt', 'red', -1], heal: ['Heal', 'green', 1], spend: ['Spend', 'red', -1], restore: ['Restore', 'green', 1],
  add: ['Add', 'green', 1], remove: ['Remove', 'red', -1], set: ['Set to', 'gold', 0], full: ['Fill up', '', 0],
};

/* ---------- Sound (little beeps made by the phone, no files) ---------- */
let audio;
const TUNES = {
  tap: [[660, .04]], dice: [[240, .03], [330, .03], [210, .03], [300, .04], [220, .04], [280, .05], [200, .06]], buy: [[988, .07], [1319, .16]], sell: [[784, .06], [988, .06], [1175, .12]], hurt: [[190, .07], [120, .12]],
  heal: [[523, .07], [659, .07], [784, .07], [1047, .14]], magic: [[392, .05], [587, .05], [880, .05], [1175, .05], [1568, .15]],
  summon: [[196, .12], [262, .12], [330, .12], [392, .12], [523, .16], [659, .16], [784, .4]], boom: [[110, .12], [82, .16], [62, .3], [48, .4]],
  no: [[180, .1], [150, .16]], sense: [[880, .08], [1109, .08], [880, .14]],
  level: [[392, .1], [523, .1], [659, .1], [784, .22], [659, .1], [784, .42]],
  win: [[587, .09], [587, .09], [587, .09], [784, .3], [698, .18], [784, .18], [880, .5]],
};
function play(name) {
  if (!S?.sound) return;
  try {
    audio ??= new AudioContext();
    audio.resume();
    let t = audio.currentTime + .01;
    for (const [freq, len] of TUNES[name]) {
      const osc = audio.createOscillator(), vol = audio.createGain();
      osc.type = name === 'hurt' || name === 'boom' ? 'sawtooth' : 'square';
      osc.frequency.value = freq;
      vol.gain.setValueAtTime(.06, t);
      vol.gain.exponentialRampToValueAtTime(.001, t + len);
      osc.connect(vol).connect(audio.destination);
      osc.start(t); osc.stop(t + len);
      t += len * .92;
    }
  } catch { /* no sound on this device */ }
}

/* ---------- Effects ---------- */
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function float(key, text, cls) {
  const el = [...document.querySelectorAll('[data-fx]')].find(e => e.dataset.fx === key);
  if (!el) return;
  const box = el.getBoundingClientRect(), n = document.createElement('b');
  n.className = `float ${cls}`;
  n.textContent = text;
  n.style.left = `${box.left + box.width / 2}px`;
  n.style.top = `${clamp(box.top + box.height / 2, 60, innerHeight - 40)}px`;
  $('#fx').append(n);
  setTimeout(() => n.remove(), 1200);
  el.classList.add(cls === 'red' ? 'shake' : 'glow');
  setTimeout(() => el.classList.remove('shake', 'glow'), 600);
}
function toast(text) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const n = document.createElement('div');
  n.className = 'toast win';
  n.textContent = text;
  $('#fx').append(n);
  setTimeout(() => n.remove(), 2200);
}
/** Big announcement across the screen. Tap to close early. */
function banner({ title, sub = '', color = '#ffd23f', art = '', fx = 'burst', extra = '', time = 2000 }) {
  document.querySelectorAll('.banner').forEach(b => b.remove());
  const n = document.createElement('div');
  n.className = 'banner';
  n.style.setProperty('--c', color);
  n.innerHTML = `<div class="sparks"></div><div class="banner-box">${art}<h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}${extra}</div>`;
  n.onclick = () => n.remove();
  $('#fx').append(n);
  if (!calm.matches) sparks(n.querySelector('.sparks'), fx, color);
  if (time) setTimeout(() => n.remove(), time);
}
function sparks(box, kind, color) {
  const w = innerWidth, h = innerHeight, r = (a, b) => a + Math.random() * (b - a);
  if (kind === 'Lightning') {
    box.animate([{ background: '#fff' }, { background: 'transparent' }, { background: '#fffbe0' }, { background: 'transparent' }], { duration: 450 });
    let x = w * r(.35, .65), path = `${x},0`;
    for (let y = 30; y < h * .62; y += 34) path += ` ${x += r(-42, 42)},${y}`;
    box.innerHTML = `<svg width="${w}" height="${h}"><polyline points="${path}" fill="none" stroke="${color}" stroke-width="14"/><polyline points="${path}" fill="none" stroke="#fff" stroke-width="6"/></svg>`;
    box.firstChild.animate([{ opacity: 1 }, { opacity: .1 }, { opacity: 1 }, { opacity: 0 }], { duration: 800, fill: 'forwards' });
  }
  if (kind === 'Earth') document.body.animate([0, -7, 7, -5, 5, 0].map(x => ({ transform: `translate(${x}px, ${Math.abs(x) / 2}px)` })), { duration: 130, iterations: 5 });
  for (let i = 0; i < 46; i++) {
    const p = document.createElement('i'), size = 4 * Math.ceil(r(1, 4));
    p.style.cssText = `width:${size}px;height:${size}px;background:${Math.random() < .25 ? '#fff' : color}`;
    let from, to;
    if (kind === 'Fire' || kind === 'rise') { const x = r(0, w); from = [x, h + 10]; to = [x + r(-40, 40), r(h * .1, h * .6)]; }
    else if (kind === 'Ice') { const x = r(-40, w); from = [x, -20]; to = [x + 70, h + 10]; }
    else if (kind === 'Wind') { const y = r(0, h); from = [-20, y]; to = [w + 20, y + r(-90, 90)]; }
    else if (kind === 'Earth') { const x = r(0, w); from = [x, -20]; to = [x, h * r(.6, 1)]; }
    else { const a = r(0, 7), d = r(80, w * .8); from = [w / 2, h * .42]; to = [w / 2 + Math.cos(a) * d, h * .42 + Math.sin(a) * d]; }
    box.append(p);
    p.animate([{ transform: `translate(${from[0]}px,${from[1]}px)`, opacity: 1 }, { transform: `translate(${to[0]}px,${to[1]}px)`, opacity: 0 }],
      { duration: r(600, 1500), delay: r(0, 350), easing: 'ease-out', fill: 'both' });
  }
}

/* ---------- Small pieces ---------- */
const lastBar = {};
function bar(key, kind, now, max, label) {
  const pct = max ? clamp(now / max * 100, 0, 100) : 0, from = lastBar[key] ?? pct;
  lastBar[key] = pct;
  return `<span class="bar ${kind}${kind === 'hp' && pct <= 25 ? ' low' : ''}" role="img" aria-label="${kind} ${now} of ${max}">
    <em>${kind.toUpperCase()}</em><span class="track"><i style="--from:${from}%;width:${pct}%"></i></span>${label ? `<b>${now}<small>/${max}</small></b>` : ''}</span>`;
}
const expBar = id => { const c = S.chars[id]; return c.level < MAX_LEVEL ? bar('exp' + id, 'exp', c.exp, EXP.need(c.level), 1) : bar('exp' + id, 'exp', 1, 1).replace(/<\/span>$/, '<b>MAX</b></span>'); };
const heroImg = (id, cls = '') => img(id, ...HERO_ART[id], `${cls}${S.chars[id].hp <= 0 ? ' ko' : ''}`);
/** A monster's own picture, or the simple one from its "look" for a monster that has none yet. */
const foeLook = n => n in PICS ? [n, '', ''] : foes[n].look;
const foeImg = (f, cls = '') => img(...foeLook(f.name), cls);
const statusTags = r => r.status.map(s => `<span class="tag" style="--c:${STATUS[s][0]}">${s} ${turnsLeft(r, s)}</span>`).join('');
/** How many turns a status has left. r is a hero or an enemy; r.turns holds the counts. */
const turnsLeft = (r, s) => r.turns?.[s] ?? STATUS[s][2];
/** Gives a status, or starts its count again. */
function giveStatus(r, s) {
  if (!r.status.includes(s)) r.status.push(s);
  r.turns = { ...r.turns, [s]: STATUS[s][2] };
}
const endStatus = (r, s) => { r.status = r.status.filter(x => x !== s); };
const orb = line => `<i class="orb${line ? '' : ' hollow'}" style="--c:${ORB[line] || '#fff'}"></i>`;
/** Slots as sockets; a bar joins linked pairs. Filled from the character's socket list of orb numbers. */
function slots(code, filled = []) {
  let n = 0;
  const one = () => orb(S.orbs[filled[n++]]?.n);
  if (!code) return '<span class="dim">No slots</span>';
  return `<span class="slots">${[...code].map(s => s === 'P' ? `<span class="pair">${one()}${one()}</span>` : one()).join('')}</span>`;
}
const slotCount = code => [...(code || '')].reduce((n, s) => n + (s === 'P' ? 2 : 1), 0);
function thingImg(n) {
  const x = byName[n];
  if (n in THINGS) return `<img class="px icon item" src="${THINGS[n]}" alt="">`;
  if (x.cat === 'weapon') return img(GEAR_ICON[x.who], HERO[x.who], '#fff', 'icon');
  if (x.cat === 'armor') return img('shield', '#5b8cff', '#ffd23f', 'icon');
  const el = Object.keys(ELEMENT).find(e => x.text.includes(e.toUpperCase()));
  const color = el ? ELEMENT[el] : { HEALING: '#4be38a', CURES: '#c58bff', HELPERS: '#ffd23f', 'THROW IT!': '#5a5f86', 'TRICK ITEMS': '#d99a55' }[x.group] || '#ff7ab8';
  return img(x.icon, /Ether|MP/.test(n + x.text) && x.group === 'HEALING' ? '#57c7ff' : color, '#ffd23f', 'icon');
}
function thingText(n) {
  const x = byName[n];
  if (x.cat === 'item') return esc(x.text);
  const words = x.cat === 'weapon' ? ['PHY ATK', 'MAG ATK'] : ['PHY DEF', 'MAG DEF'];
  return `<span class="bonus">${words[0]} <b>+${x.phy}</b></span> <span class="bonus">${words[1]} <b>+${x.mag}</b></span>${slots(x.slots)}${x.text ? `<br>${esc(x.text)}` : ''}`;
}
const tabs = (act, now, list) => `<div class="tabs" role="tablist">${list.map(([v, l]) =>
  `<button type="button" role="tab" aria-selected="${v === now}" data-act="${act}" data-v="${v}">${l}</button>`).join('')}</div>`;
const CATS = [['item', 'Items'], ['weapon', 'Weapons'], ['armor', 'Armor']];
/** Filter buttons for each kind of list: [value, label, which things it keeps]. */
const GEAR_KINDS = [['linked', 'Linked slots', x => (x.slots || '').includes('P')], ['guard', 'Energy guard', x => x.cat === 'armor' && Object.keys(ELEMENT).concat('element').some(e => (x.text || '').includes(e))],
  ['best', 'Best first', () => true]];
const inGroup = (...groups) => x => groups.includes(x.group);
const kinds = cat => cat === 'item' ? [['heal', 'Healing', inGroup('HEALING')], ['cure', 'Cures', inGroup('CURES')], ['attack', 'Attack', inGroup('THROW IT!', 'ELEMENT ITEMS')],
  ['trick', 'Tricks', inGroup('TRICK ITEMS')], ['help', 'Helpers', inGroup('HELPERS')], ['gem', 'Treasure', inGroup('TREASURE ONLY')]]
  : cat === 'weapon' ? Object.keys(S.chars).map(id => [id, esc(S.chars[id].name), x => x.who === id]) : GEAR_KINDS;
/** Long lists get filter buttons, and only ones that would show something. Returns the buttons and the names to list.
    A filter that fits nothing here, or a list too short to need buttons, shows everything. */
function filtered(key, cat, names, all = false) {
  const list = kinds(cat).filter(k => names.some(n => k[2](byName[n])));
  if (names.length < 6 || list.length < 2) return ['', names];
  const now = !all && list.find(k => k[0] === ui.filter[key]);
  const kept = now ? names.filter(n => now[2](byName[n])) : names;
  if (now?.[0] === 'best') kept.reverse(); // the lists go from worst to best
  return [`<div class="chips filters">${[['', 'All'], ...list].map(([v, l]) => `<button type="button" class="chip" aria-pressed="${v === (now ? now[0] : '')}" data-act="filter" data-key="${key}" data-v="${v}">${l}</button>`).join('')}</div>`, kept];
}
const gilTag = n => `<span class="gil">${img('coin', '#ffd23f', '#ffd23f', 'coin')}${n}</span>`;
const stepper = (act, value, args) => `<span class="stepper">${btn(act, '-', { ...args, d: -1 }, 'sq')}<b>${value}</b>${btn(act, '+', { ...args, d: 1 }, 'sq')}</span>`;

/* ---------- Screens ---------- */
const screens = {
  party() {
    const on = active(), off = Object.keys(S.chars).filter(id => !S.chars[id].active);
    return `<div class="cards">${on.map(id => {
      const c = S.chars[id], w = byName[c.weapon], a = byName[c.armor];
      return `<article class="win hero" style="--c:${HERO[id]}" data-fx="hero|${id}">
        <button type="button" class="hero-top" data-act="hero" data-id="${id}">
          <span class="stage">${heroImg(id, 'bob')}</span>
          <span class="who"><strong>${esc(c.name)}</strong><span class="lv">Level ${c.level}</span>${c.hp <= 0 ? '<span class="tag" style="--c:#ff4f5e">Knocked out</span>' : ''}${statusTags(c)}</span></button>
        <button type="button" class="barbtn" data-act="num" data-key="hp|${id}" data-fx="hp|${id}">${bar('hp' + id, 'hp', c.hp, maxHp(id), 1)}</button>
        <button type="button" class="barbtn" data-act="num" data-key="mp|${id}" data-fx="mp|${id}">${bar('mp' + id, 'mp', c.mp, maxMp(id), 1)}</button>
        <button type="button" class="barbtn" data-act="hero" data-id="${id}" data-t="exp">${expBar(id)}</button>
        <div class="mods">${mods(id).map((m, i) => `<span><small>${MODS[i]}</small><b>${signed(m)}</b></span>`).join('')}</div>
        <button type="button" class="gear" data-act="hero" data-id="${id}" data-t="gear">
          <span>${w ? thingImg(c.weapon) : img(GEAR_ICON[id], HERO[id], '#fff', 'icon')}<b>${esc(c.weapon || 'No weapon')}</b>${w ? slots(w.slots, c.sockets.weapon) : ''}</span>
          <span>${a ? thingImg(c.armor) : img('shield', '#5b8cff', '#ffd23f', 'icon')}<b>${esc(c.armor || 'No armor')}</b>${a ? slots(a.slots, c.sockets.armor) : ''}</span></button>
      </article>`;
    }).join('')}</div>
    ${on.length ? `<div class="row">${btn('levelAll', 'Whole team levels up!', {}, 'gold wide')}</div>` : '<p class="empty">Nobody is in the party. Tap someone below.</p>'}
    ${off.length ? `<h3>Resting at camp</h3><div class="camp">${off.map(id => `<button type="button" class="win mini" data-act="hero" data-id="${id}">${heroImg(id)}<span>${esc(S.chars[id].name)}<small>Level ${S.chars[id].level}</small></span></button>`).join('')}</div>` : ''}`;
  },

  battle: () => battleScreen(),

  map: () => mapScreen(),

  bag() {
    const top = `<h2 class="title">${img('bag', '#d99a55', '#ffd23f', 'icon')}Bag</h2>${btn('chest', `<img class="px" src="${chestPicture()}" alt="">Treasure box`, {}, 'gold chest-btn')}${tabs('bagTab', ui.bag, [...CATS, ['orb', 'Mistara']])}`;
    if (ui.bag === 'orb') return top + orbBag();
    const list = Object.keys(S.bag).filter(n => byName[n]?.cat === ui.bag);
    const [chips, names] = filtered(ui.bag, ui.bag, sortThings([...list]));
    const worth = list.reduce((n, x) => n + sellPrice(x) * have(x), 0);
    return `${top}${chips}
      <div class="list win">${list.length ? names.map(n => thingRow(n, 'thing', `<span class="side"><b class="qty">×${have(n)}</b><small>Sells ${sellPrice(n) || '-'}</small></span>`)).join('')
        : `<p class="empty">${ui.bag === 'item' ? 'No items yet. Find some treasure!' : `No spare ${ui.bag === 'weapon' ? 'weapons' : 'armor'}. Old gear goes here when you change it.`}</p>`}</div>
      <div class="row">${btn('addThing', '+ Add', {}, 'green')}${worth ? `<span class="dim">Worth ${worth} gil in all</span>` : ''}</div>`;
  },

  shop() {
    const mode = ui.shop, stockRoom = mode === 'stock';
    const page = (say, body) => `<div class="keeper"><span class="stage">${img('keeper', '#b0522f', '#ffd23f', 'bob')}</span><p class="bubble">${say}</p></div>
      ${tabs('shopMode', mode, [['buy', 'Buy'], ['sell', 'Sell'], ['stock', 'Set stock']])}
      ${tabs('shopCat', ui.cat, [...CATS, ['orb', 'Mistara']])}
      ${body}
      ${mode === 'buy' ? `<label class="check"><input type="checkbox" data-change="hideOut" ${S.hideOut ? 'checked' : ''}> Hide things that are sold out</label>` : ''}`;
    if (ui.cat === 'orb') return page(...orbShop(mode));
    let list = Object.values(byName).filter(x => x.cat === ui.cat);
    if (mode === 'sell') list = list.filter(x => have(x.name) && sellPrice(x.name));
    else if (stockRoom) list = list.filter(x => x.cost !== 0);
    else list = list.filter(x => price(x.name) !== null && x.cost !== 0 && (!S.hideOut || S.stock[x.name]));
    const [chips, names] = filtered(ui.cat, ui.cat, sortThings(list.map(x => x.name))), some = kinds(ui.cat).some(k => k[0] === ui.filter[ui.cat]);
    const say = { buy: names.length ? 'Welcome! Take a look around.' : 'Nothing here today, friend!', sell: names.length ? "I'll buy that from you!" : 'You have nothing I can buy here.', stock: 'Pick what I sell today.' }[mode];
    return page(say, `${chips}
      ${stockRoom ? `<div class="row">${btn('stockAll', some ? 'These in' : 'All in', { v: 1 })}${btn('stockAll', some ? 'These out' : 'All out', { v: '' })}<span class="dim">Tap a price to change it.</span></div>` : ''}
      <div class="list win">${names.map(n => {
        if (stockRoom) return `<div class="thing"><label class="main"><input type="checkbox" data-change="stock" data-n="${esc(n)}" ${S.stock[n] ? 'checked' : ''}>${thingImg(n)}<span class="info"><strong>${esc(n)}</strong><span class="desc">${thingText(n)}</span></span></label>
          <button type="button" class="btn small" data-act="num" data-key="price|${esc(n)}">${price(n) === null ? 'Set price' : gilTag(price(n))}</button></div>`;
        if (mode === 'sell') return thingRow(n, 'sell', `<span class="side">${gilTag(sellPrice(n))}<small>Have ${have(n)}</small></span>`);
        const out = !S.stock[n], poor = price(n) > S.gil;
        return thingRow(n, 'buy', `<span class="side">${out ? '<b class="soldout">Sold out</b>' : gilTag(price(n))}<small>${!out && poor ? `Need ${price(n) - S.gil} more` : have(n) ? `Have ${have(n)}` : ''}</small></span>`, out ? 'out' : poor ? 'poor' : '');
      }).join('') || '<p class="empty">Nothing to show.</p>'}</div>`);
  },

  menu() {
    return `<h2 class="title">${img('book', '#8f4fd0', '#ffd23f', 'icon')}Menu</h2>
      <section class="win pad"><h3>Monster compendium</h3><p class="small-text">Every monster and boss, with its stats, attacks and secrets. For the game master's eyes!</p><div class="row">${btn('book', 'Open the book', {}, 'gold wide')}</div></section>
      <section class="win pad"><h3>Secret notes</h3><p class="small-text">Plan the story ahead of time. Only the game master knows the password!</p><div class="row">${btn('dm', 'Unlock the notes', {}, 'wide')}</div></section>
      <section class="win pad"><h3>Notes</h3><textarea id="notes" data-change="notes" rows="9" aria-label="Notes" placeholder="Quests, secrets, who said what...">${esc(S.notes)}</textarea></section>
      <section class="win pad"><h3>Save slots</h3>${SLOTS.map(slotRow).join('')}</section>
      <section class="win pad"><h3>Magic book</h3>${D.spells.map(l => `<details><summary>${orb(l.line)}<b>${l.line}</b><small>${esc(l.note)}</small></summary>
        ${l.spells.map(s => `<p class="spell"><b>${esc(s.name)}</b><span>${s.mp} MP${s.power ? ` &nbsp;${l.kind === 'cure' ? 'heals' : 'damage'} +${s.power}` : ''}</span><small>${esc(s.text)}</small></p>`).join('')}</details>`).join('')}
        ${Object.entries(SUPPORT).map(([n, x]) => `<details><summary>${orb(n)}<b>${n}</b><small>${x.note}</small></summary>${[...Array(x.max)].map((_, i) => `<p>${x.level(i + 1)}</p>`).join('')}<p>Goes in a pair of joined slots, next to a magic.${n === 'Elemental' ? ' In a weapon it adds the energy and MAG ATK to every attack.' : ''}</p></details>`).join('')}
        <details><summary>${orb(ENEMY)}<b>${ENEMY}</b><small>Moves learned from enemies</small></summary><p>Every Enemy Skill mistara knows the same skills. Learn a new one and they all know it.</p></details>
        <h3>Summons</h3>${Object.entries(SUMMONS).map(([n, x]) => `<details><summary>${summonImg(n)}<b>${n}</b><small>${x.element || (n === 'Leviathan' ? 'Water' : 'Pure power')}</small></summary><p class="spell"><b>${x.attack}</b><span>${x.mp} MP &nbsp;damage +${x.power}</span><small>${esc(x.text)}</small></p>${btn('watch', 'Watch', { n }, 'small')}</details>`).join('')}
        <p class="small-text">Summons never miss. A hero can call each one as many times a battle as its level.</p></section>
      <section class="win pad"><h3>Backup file</h3><p class="small-text">The game you're playing saves itself on this device. Clearing Chrome's site data erases it and all five slots, so make a backup file now and then. A backup holds the game you're playing now.</p>
        <div class="row">${btn('backup', 'Save backup', {}, 'green')}${btn('restore', 'Load backup')}</div>
        <div class="row">${btn('music', 'Music and sound')}${btn('newGame', 'New game', {}, 'red')}</div></section>`;
  },
};
const weakTags = e => [['Weak', e.weak], ['Strong', e.strong]].filter(x => x[1]).map(([l, v]) =>
  `<span class="tag" style="--c:${ELEMENT[v] || '#fff'}">${l}: ${esc(v)}</span>`).join('');
const sortThings = list => ui.cat && list.sort((a, b) => order[a] - order[b]);
let order = {};
const thingRow = (n, act, side, cls = '') => `<button type="button" class="thing ${cls}" data-act="${act}" data-n="${esc(n)}">
  <span class="main">${thingImg(n)}<span class="info"><strong>${esc(n)}</strong><span class="desc">${thingText(n)}</span></span></span>${side}</button>`;

/* ---------- Pop-up sheets ---------- */
function keypad(key) {
  const t = target(key), sheet = current();
  return `<div class="numbers"><span>Now <b>${t.get()}${t.max !== undefined ? `<small>/${t.max}</small>` : ''}</b></span><output>${sheet.digits || '0'}</output></div>
    <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, '←'].map(k => btn('key', k, { k }, 'key')).join('')}</div>
    <div class="ops">${t.ops.map(o => btn('op', OPS[o][0], { o, key }, OPS[o][1])).join('')}</div>`;
}
const statusPicker = (r, act, id, key) => `<h3>Status</h3><div class="chips">${Object.entries(STATUS).map(([s, [c]]) =>
  `<button type="button" class="chip" style="--c:${c}" aria-pressed="${r.status.includes(s)}" data-act="${act}" data-id="${id}" data-s="${s}">${s}</button>`).join('')}</div>${r.status.map(s => `<div class="row spread"><span>${s}: turns left</span>${stepper('statusTurns', turnsLeft(r, s), { key, s })}</div>`).join('')}`;

/** Lasting effects from special moves and items, with a way to end them. */
const effects = (r, key) => !r.boosts.length && !r.regrow ? '' : `<h3>Effects</h3>${r.boosts.map(b => `<p class="remind"><b>${esc(b.name)}</b> ${esc(b.text)}</p>`).join('')}
  ${r.regrow ? `<p class="remind"><b>Regrow</b> ${r.regrow} turns left</p>` : ''}<div class="row">${btn('clearEffects', 'Clear effects', { key }, 'small')}</div>`;

const sheets = {
  num: s => [target(s.key).title, keypad(s.key)],

  place: s => placeSheet(s),
  airship: () => shipSheet(),

  fighter(s) {
    const c = S.chars[s.id], k = s.k || 'hp';
    return [`Edit ${c.name}`, `${tabs('fighterKey', k, [['hp', 'HP'], ['mp', 'MP']])}${keypad(`${k}|${s.id}`)}
      ${statusPicker(c, 'heroStatus', s.id, `fighter|${s.id}`)}${effects(c, `fighter|${s.id}`)}`];
  },

  foe(s) {
    const f = foe(s.id), e = foes[f.name];
    return [`Edit ${f.label}`, `${keypad('foe|' + s.id)}
      <div class="row">${btn('sense', e.boss ? `Sense (${Math.min(f.sense, 3)}/3)` : 'Sense', { id: s.id }, 'gold')}${btn('num', 'Max HP', { key: 'foemax|' + s.id })}${btn('removeFoe', 'Remove', { id: s.id }, 'red')}</div>
      ${statusPicker(f, 'foeStatus', s.id, `foe|${s.id}`)}${effects(f, `foe|${s.id}`)}
      <details ${ui.gm ? 'open' : ''}><summary><b>Your secret notes</b></summary>
        ${foeStats(e)}
        ${e.rage ? `<p><b>Rage</b> (below half HP): 2 moves each turn. ${esc(e.rage)}</p>` : ''}
        ${(e.secrets || []).map((t, i) => `<p><b>Secret ${i + 1}:</b> ${esc(t)}</p>`).join('')}</details>`];
  },

  sense(s) {
    const f = foe(s.id), e = foes[f.name];
    return ['Sense', `<div class="sense">${foeImg(f)}<h2>${esc(f.name)}</h2><p class="blurb">${esc(e.blurb)}</p>
      ${bar('foe' + f.uid, 'hp', f.hp, f.max, 1)}<p>${weakTags(e) || 'No weakness'}</p>
      ${(e.secrets || []).slice(0, f.sense).map((t, i) => `<p class="secret"><b>Secret ${i + 1}</b>${esc(t)}</p>`).join('')}
      ${e.boss && f.sense < 3 ? '<p class="dim">Sense again to learn more!</p>' : ''}</div>`];
  },

  pickFoes() {
    const boss = ui.pick === 'boss', list = Object.values(foes).filter(e => boss ? e.boss : !e.boss && e.level === ui.pick);
    return ['Who appears?', `<div class="chips">${[...Array(15)].map((_, i) => `<button type="button" class="chip" aria-pressed="${ui.pick === i + 1}" data-act="pickLevel" data-v="${i + 1}">${i + 1}</button>`).join('')}
        <button type="button" class="chip" aria-pressed="${boss}" data-act="pickLevel" data-v="boss">Bosses</button></div>
      <div class="picker">${list.map(e => `<button type="button" class="win" data-act="addFoe" data-n="${esc(e.name)}">${foeImg({ name: e.name })}<strong>${esc(e.name)}</strong><small>Level ${e.level} &nbsp;${e.hp} HP</small></button>`).join('')}</div>
      <div class="row"><span class="dim">${S.foes.length ? `${S.foes.length} in the battle` : 'Tap to add. Add up to 6.'}</span>${btn('close', 'Done', {}, 'gold')}</div>`];
  },

  music(s) {
    return ['Music and sound', `<div class="row spread"><label class="check"><input type="checkbox" data-change="music" ${S.music ? 'checked' : ''}> Music</label><label class="check"><input type="checkbox" data-change="sound" ${S.sound ? 'checked' : ''}> Sound effects</label></div>
      <label class="volume"><span>Music volume <b id="volumeNow">${S.volume}</b></span><input type="range" min="0" max="100" step="5" data-input="volume" value="${S.volume}" ${S.music ? '' : 'disabled'}></label>
      <h3>Songs</h3>${Object.entries(SONGS).map(([k, x]) => `<div class="song${S.music && songNow() === k ? ' on' : ''}"><span><b>${x.where}</b><small>${esc(own[k]?.name || x.title)}</small></span>
        <span class="stepper">${btn('hear', S.music && songNow() === k ? 'Playing' : 'Play', { k }, 'small')}${own[k] ? btn('ownDrop', 'Remove', { k }, 'small') : btn('ownPick', 'My file', { k }, 'small')}</span></div>`).join('')}
      <p class="small-text">My file swaps a song for one of your own, like an MP3 or MIDI. It stays on this phone and never goes online.</p>`];
  },

  places: () => ['Pick a background', `<div class="places">${SCENES.map(n => `<button type="button" data-act="setScene" data-n="${n}" aria-pressed="${n === S.scene}"><img src="${scene(n)}" alt=""><span>${n}</span></button>`).join('')}</div>`],

  thing(s) {
    const x = byName[s.n], n = s.n;
    return [n, `<div class="show">${thingImg(n)}<p>${thingText(n)}</p></div>
      <div class="row spread"><span>In the bag</span>${stepper('qty', have(n), { n })}${btn('num', 'Type it', { key: 'bag|' + n }, 'small')}</div>
      ${!have(n) ? '' : x.cat === 'item' ? (x.use && !x.use.party ? `<h3>Use on</h3><div class="chips">${active().map(id => btn('use', esc(S.chars[id].name), { n, id }, 'green')).join('')}</div>` : `<div class="row">${btn('use', 'Use it', { n }, 'green wide')}</div>`)
        : `<h3>Equip</h3><div class="chips">${(x.cat === 'weapon' ? [x.who] : Object.keys(S.chars)).map(id => btn('equip', `${esc(S.chars[id].name)} ${compare(id, n)}`, { n, id }, 'green')).join('')}</div>`}
      ${have(n) && sellPrice(n) ? `<div class="row">${btn('sell', `Sell for ${sellPrice(n)} gil`, { n }, 'wide')}</div>` : ''}`];
  },

  buy(s) {
    const n = s.n, x = byName[n], cost = price(n) * s.q, left = S.gil - cost;
    return [`Buy ${n}?`, `<div class="show">${thingImg(n)}<p>${thingText(n)}</p></div>
      ${x.cat === 'item' ? '' : `<div class="chips">${(x.cat === 'weapon' ? [x.who] : active()).map(id => `<span class="compare" style="--c:${HERO[id]}">${esc(S.chars[id].name)} ${compare(id, n)}</span>`).join('')}</div>`}
      <div class="row spread"><span>How many?</span>${stepper('count', s.q, {})}</div>
      <div class="total"><span>Cost ${gilTag(cost)}</span><span class="${left < 0 ? 'bad' : ''}">${left < 0 ? `Need ${-left} more gil` : `Gil left ${gilTag(left)}`}</span></div>
      <div class="row">${btn('doBuy', 'Buy!', {}, 'gold wide' + (left < 0 ? ' off' : ''))}</div>
      ${x.cat === 'weapon' && s.q === 1 ? `<div class="row">${btn('doBuy', `Buy and equip on ${esc(S.chars[x.who].name)}`, { eq: 1 }, 'green wide' + (left < 0 ? ' off' : ''))}</div>` : ''}`];
  },

  sell(s) {
    return [`Sell ${s.n}?`, `<div class="show">${thingImg(s.n)}<p>${thingText(s.n)}</p></div>
      <div class="row spread"><span>How many? <small class="dim">Have ${have(s.n)}</small></span>${stepper('count', s.q, {})}</div>
      <div class="total"><span>You get ${gilTag(sellPrice(s.n) * s.q)}</span></div><div class="row">${btn('doSell', 'Sell!', {}, 'gold wide')}</div>`];
  },

  addThing(s) {
    const find = (s.find || '').toLowerCase();
    const [chips, names] = filtered(ui.bag, ui.bag, sortThings(Object.values(byName).filter(x => x.cat === ui.bag).map(x => x.name)), !!find);
    return ['Add to the bag', `<input id="find" type="search" data-input="find" placeholder="Search" aria-label="Search" value="${esc(s.find || '')}">${chips}
      <div class="list">${names.filter(n => n.toLowerCase().includes(find)).map(n => thingRow(n, 'give', `<span class="side"><b class="qty">${have(n) ? '×' + have(n) : '+'}</b></span>`)).join('') || '<p class="empty">Nothing by that name.</p>'}</div>`];
  },

  gearPick(s) {
    const c = S.chars[s.id], list = Object.keys(S.bag).filter(n => byName[n]?.cat === s.slot && (s.slot === 'armor' || byName[n].who === s.id));
    const [chips, names] = filtered('gear', 'armor', sortThings(list));
    return [s.slot === 'weapon' ? 'Choose a weapon' : 'Choose armor', `${chips}<div class="list">${names.map(n => `<button type="button" class="thing" data-act="equip" data-id="${s.id}" data-n="${esc(n)}">
      <span class="main">${thingImg(n)}<span class="info"><strong>${esc(n)}</strong><span class="desc">${thingText(n)}</span></span></span><span class="side">${compare(s.id, n)}</span></button>`).join('') || '<p class="empty">Nothing in the bag fits. Buy or add some first.</p>'}</div>
      ${c[s.slot] ? `<div class="row">${btn('unequip', `Take off ${esc(c[s.slot])}`, { id: s.id, slot: s.slot })}</div>` : ''}`];
  },

  teach(s) {
    const old = S.skills[s.edit] || {};
    return ['Enemy skills', `<p class="dim">Every Enemy Skill mistara knows all of these.</p>${S.skills.map((k, i) => skillRow(k, `<span class="stepper">${btn('editSkill', 'Edit', { i }, 'small')}${btn('dropSkill', 'Remove', { i }, 'small')}</span>`)).join('')}
      <div class="skill-add"><label class="wide">${old.name ? 'Change skill' : 'New skill'}<input id="skillName" placeholder="Skill name" maxlength="24" value="${esc(old.name || '')}"></label>
        <label>MP cost<input id="skillMp" type="number" inputmode="numeric" min="0" placeholder="0" value="${old.mp ?? ''}"></label>
        <label>Damage +<input id="skillPower" type="number" inputmode="numeric" min="0" placeholder="0" value="${old.power ?? ''}"></label>
        <label>Energy<select id="skillElement"><option value="">None</option>${Object.keys(ELEMENT).map(e => `<option ${e === old.element ? 'selected' : ''}>${e}</option>`).join('')}</select></label>
        ${btn('addSkill', old.name ? 'Save skill' : 'Add skill', {}, 'green')}</div>
      <div class="row">${btn('close', 'Done', {}, 'gold wide')}</div>`];
  },

  ...orbSheets,
  ...bookSheets,
  ...chestSheets,
  ...dmSheets,

  confirm: s => [s.title, `<p>${esc(s.text)}</p><div class="row">${btn('close', s.no || 'Cancel')}${btn('yes', s.yes, {}, 'red')}</div>`],

  hero(s) {
    const c = S.chars[s.id], id = s.id, t = ui.heroTab;
    const body = {
      stats: () => `<div class="row spread"><span>Level</span>${stepper('level', c.level, { id })}${btn('levelUp', 'Level up!', { id }, 'gold')}</div>
        <div class="fields">${[['hp', 'HP now', c.hp], ['maxhp', 'Max HP', maxHp(id)], ['mp', 'MP now', c.mp], ['maxmp', 'Max MP', maxMp(id)]].map(([k, l, v]) =>
          `<button type="button" class="field" data-act="num" data-key="${k}|${id}"><small>${l}</small><b>${v}</b></button>`).join('')}</div>
        ${mods(id).map((m, i) => `<div class="row spread"><span>${MODS[i]}${c.addMods[i] ? ` <small class="dim">you changed it ${signed(c.addMods[i])}</small>` : ''}</span>${stepper('mod', signed(m), { id, i })}</div>`).join('')}
        ${statusPicker(c, 'heroStatus', id, `fighter|${id}`)}
        <label class="field-row">Name <input data-change="name" data-id="${id}" maxlength="12" value="${esc(c.name)}"></label>
        <div class="row">${btn('toggleActive', c.active ? 'Rest at camp' : 'Join the party', { id }, c.active ? '' : 'green')}</div>`,
      gear: () => ['weapon', 'armor'].map(slot => {
        const x = byName[c[slot]];
        return `<section class="equip"><h3>${slot === 'weapon' ? 'Weapon' : 'Armor'}</h3><button type="button" class="thing" data-act="gearPick" data-id="${id}" data-slot="${slot}">
          <span class="main">${x ? thingImg(c[slot]) : ''}<span class="info"><strong>${esc(c[slot] || 'Nothing')}</strong>${x ? `<span class="desc"><span class="bonus">PHY <b>+${x.phy}</b></span> <span class="bonus">MAG <b>+${x.mag}</b></span> ${esc(x.text || '')}</span>` : ''}</span></span><span class="side"><b>Change</b></span></button>
          ${slotButtons(id, slot, (k, i) => `data-act="socket" data-id="${id}" data-slot="${k}" data-i="${i}"`)}
          ${links(id).filter(l => l.slot === slot).map(l => `<p class="remind"><b>${l.support} + ${l.line}:</b> ${linkText(l)}</p>`).join('')}</section>`;
      }).join('') + (worn(id).length ? `<div class="row">${btn('orbsOff', 'Take off all mistara', { id }, 'wide')}</div>` : '') + '<p class="dim">Tap a slot to put a mistara in it. A hero can use the magic in their slots. All and Elemental need two slots joined by a bar, with a magic in the other one.</p>',
      magic: () => magicTab(id),
      exp: () => {
        const top = c.level >= MAX_LEVEL;
        return `<div class="exp-now"><strong>Level ${c.level}</strong>${expBar(id)}<p>${top ? 'Top level! Nothing left to learn.' : `<b>${EXP.need(c.level) - c.exp}</b> more exp to reach level ${c.level + 1}`}</p></div>
          <div class="row spread"><span>Exp in all <b>${expTotal(c.level, c.exp)}</b></span>${top ? '' : btn('num', 'Give exp', { key: `exp|${id}` }, 'green')}</div>
          <h3>Levels</h3><div class="levels">${[...Array(MAX_LEVEL)].map((_, i) => `<span class="${i + 1 < c.level ? 'done' : i + 1 === c.level ? 'here' : ''}"><b>${i + 1}</b><small>${expTotal(i + 1)}</small></span>`).join('')}</div>
          <p class="dim">The small numbers are the exp needed in all. Win battles to earn it! Heroes who are knocked out or resting at camp get half.</p>`;
      },
    }[t]();
    return [c.name, `<div class="hero-head" style="--c:${HERO[id]}"><span class="stage">${heroImg(id, 'bob')}</span></div>${tabs('heroTab', t, [['stats', 'Stats'], ['gear', 'Gear'], ['magic', 'Magic'], ['exp', 'Exp']])}${body}`];
  },
};
/** Little up and down arrows showing how new gear changes a hero. */
function compare(id, n) {
  const x = byName[n], c = S.chars[id], old = byName[c[x.cat]] || { phy: 0, mag: 0 };
  return ['phy', 'mag'].map(k => {
    const d = x[k] - old[k];
    return `<small class="${d > 0 ? 'good' : d < 0 ? 'bad' : 'dim'}">${k.toUpperCase()} ${d > 0 ? '▲' : d < 0 ? '▼' : '='}${d ? Math.abs(d) : ''}</small>`;
  }).join(' ');
}
const current = () => ui.stack[ui.stack.length - 1];
function open(type, args = {}) { ui.stack.push({ type, ...args }); render(); $('#sheet').scrollTop = 0; $('#sheet').focus({ preventScroll: true }); }
function close() {
  const gone = ui.stack.pop();
  if (!gone || ['toHit', 'missed', 'roll', 'math', 'whichStatus'].includes(gone.type)) ui.action = null; // backing out of a move cancels it
  render();
  if (current()?.y) $('#sheet').scrollTop = current().y; // back to the same spot in a long list
}

/* ---------- Draw everything ---------- */
const NAV = [['party', 'Party', 'heart', '#ff5d7a'], ['battle', 'Battle', 'sword', '#fff'], ['map', 'Map', 'map', '#3fa9dc'], ['bag', 'Bag', 'bag', '#d99a55'], ['shop', 'Shop', 'coin', '#ffd23f'], ['menu', 'Menu', 'book', '#8f4fd0']];
let shown = '';
function render() {
  if (S.foes.length) ui.tab = 'battle'; // a battle keeps you on its page, even after an undo or a restart
  $('#top').innerHTML = `<h1>Mistara Quest</h1><button type="button" class="gilbox" data-act="num" data-key="gil" data-fx="gil" aria-label="Gil: ${S.gil}">${gilTag(S.gil)}</button>
    <button type="button" class="btn small note${S.music && S.volume ? '' : ' mute'}" data-act="music" aria-label="Music and sound">♪</button>
    <button type="button" class="btn small" data-act="undo" ${undo.length ? '' : 'disabled'}>Undo</button>`;
  const screen = $('#screen');
  keepMapSpot();
  screen.innerHTML = screens[ui.tab]();
  if (ui.tab === 'map') readyMap();
  if (shown !== ui.tab) { screen.scrollTop = 0; shown = ui.tab; }
  $('#nav').innerHTML = NAV.map(([id, label, icon, color]) =>
    `<button type="button" data-act="tab" data-v="${id}" ${S.foes.length && id !== 'battle' ? 'class="locked"' : ''} ${ui.tab === id ? 'aria-current="page"' : ''}>${img(icon, color, '#ffd23f', 'icon')}<span>${label}</span></button>`).join('');
  const sheet = current();
  $('#shade').hidden = !sheet;
  if (sheet) {
    const box = $('#sheet'), y = box.scrollTop, [title, body] = (sheets[sheet.type] || battleSheets[sheet.type])(sheet);
    box.tabIndex = -1;
    box.setAttribute('aria-label', title);
    box.innerHTML = `<div class="sheet-top"><h2>${esc(title)}</h2>${btn('close', '×', {}, 'sq')}</div><div class="sheet-body">${body}</div>`;
    box.scrollTop = y;
  }
  syncMusic();
}

/* ---------- What each button does ---------- */
function levelUp(ids) {
  const going = ids.filter(id => S.chars[id].level < MAX_LEVEL);
  if (!going.length) { play('no'); return toast('Already at the top level!'); }
  const before = snapshot(going);
  change(() => going.forEach(id => { raise(id); fitExp(S.chars[id]); }));
  showLevels(before);
}
/** The big level up announcement, for everyone whose level went up since the snapshot. */
function showLevels(before) {
  const going = Object.keys(before).filter(id => S.chars[id].level > before[id].level);
  if (!going.length) return false;
  play('level');
  banner({
    title: 'Level up!', fx: 'rise', time: 0,
    extra: `<div class="ups">${going.map(id => {
      const now = [maxHp(id), maxMp(id), ...mods(id)];
      return `<div style="--c:${HERO[id]}">${heroImg(id, 'jump')}<strong>${esc(S.chars[id].name)}</strong><b class="biglv">Level ${S.chars[id].level}</b><ul>${['HP', 'MP', ...MODS].map((l, i) =>
        now[i] !== before[id].was[i] ? `<li>${l} <b>${before[id].was[i]} ▶ ${now[i]}</b></li>` : '').join('')}</ul></div>`;
    }).join('')}</div><p class="tapme">Tap to go on</p>`,
  });
  return true;
}
function equip(id, n) {
  const c = S.chars[id], slot = byName[n].cat;
  if (!have(n)) return;
  addBag(n, -1);
  if (c[slot]) addBag(c[slot], 1);
  c[slot] = n;
  c.sockets[slot] = c.sockets[slot].slice(0, slotCount(byName[n].slots));
}
function applyUse(u, id) {
  const c = S.chars[id];
  if (u.revive && c.hp <= 0) c.hp = Math.min(u.revive, maxHp(id));
  if (u.hp && c.hp > 0) c.hp = Math.max(c.hp, u.hp === 'all' ? maxHp(id) : Math.min(maxHp(id), c.hp + u.hp));
  if (u.mp) c.mp = Math.max(c.mp, u.mp === 'all' ? maxMp(id) : Math.min(maxMp(id), c.mp + u.mp));
  if (u.cure) c.status = u.cure === 'all' ? [] : c.status.filter(s => !u.cure.includes(s));
  if (u.mod !== undefined) c.addMods[u.mod]++;
}
/** When a battle is over every status effect ends, just like the rules sheet says. */
function battleOver() {
  S.foes = []; S.loot = S.expWin = S.drops = null; S.before = null; S.turn = { key: null, round: 1, acts: 0 };
  for (const c of Object.values(S.chars)) Object.assign(c, { status: [], turns: {}, boosts: [], regrow: 0, alls: {} });
  Object.assign(ui, { stack: [], action: null, tools: false });
}
/** Puts everything back to how it was when the first enemy appeared. Notes and the sound setting stay. */
function cancelBattle(tab = 'battle') {
  change(() => {
    const { before, notes, sound, music, volume, nextId, hitOn, dice } = S;
    battleOver();
    if (before) S = { ...before, notes, sound, music, volume, nextId, hitOn, dice };
    ui.tab = tab;
  });
  play('tap');
  toast('Back to before the battle!');
}
const askCancel = (title, yes, tab) => open('confirm', {
  title, yes, no: 'Keep fighting', run: () => cancelBattle(tab),
  text: S.before ? 'Are you sure? Current battle data will be lost. HP, MP, items and gil go back to how they were before the battle.'
    : 'Are you sure? Current battle data will be lost. This battle began before the app was updated, so HP, MP and items stay as they are now.',
});
function useItem(n, id) {
  const x = byName[n], u = x.use, art = thingImg(n).replace('icon', 'big');
  change(() => {
    addBag(n, -1);
    if (!u) return;
    for (const who of u.party ? active() : [id]) {
      applyUse(u, who);
    }
    if (!have(n)) ui.stack.pop();
  });
  play(u ? 'heal' : 'magic');
  banner({ title: n, sub: u && !u.party ? `on ${S.chars[id].name}` : x.text, color: u ? '#4be38a' : '#ffd23f', art, fx: u ? 'rise' : 'burst' });
}

const acts = {
  ...battleActs,
  ...orbActs,
  ...bookActs,
  ...chestActs,
  ...dmActs,
  tab(d) {
    if (S.foes.length && d.v !== 'battle') { // no wandering off in the middle of a fight
      play('no');
      return allDown() ? toast('Take your prizes first!') : askCancel('Leave the battle?', 'Leave', d.v);
    }
    ui.tab = d.v; ui.stack = []; ui.action = null; play('tap'); render();
  },
  close() { close(); },
  place(d) { play('tap'); open('place', { id: d.id }); },
  toggleShip() { toggleShip(); },
  airship() { play('tap'); open('airship'); },
  mapZoom(d) { play('tap'); zoomMap(mapView.now * (d.d > 0 ? 1.6 : 1 / 1.6)); },
  undo() {
    if (!undo.length) return;
    const { notes, sound, music, volume, game, ship } = S;
    S = Object.assign(JSON.parse(undo.pop()), { sound, music, volume });
    if (notes && S.game === game) S.notes = notes; // undo never throws away typed notes
    if (S.game === game) S.ship = ship; // and the airship stays where it was dropped
    ui.stack = []; ui.action = null;
    store(); render(); toast('Undone!');
  },
  num: d => open('num', { key: d.key, digits: '' }),
  key(d) {
    const s = current();
    s.digits = d.k === 'C' ? '' : d.k === '←' ? (s.digits || '').slice(0, -1) : ((s.digits || '') + d.k).replace(/^0+(?=\d)/, '').slice(0, 5);
    render();
    if (s.type === 'dmLock') dmTry(s);
  },
  op(d) {
    const s = current(), t = target(d.key), n = +(s.digits || 0), was = t.get(), [, , dir] = OPS[d.o];
    if (d.o !== 'full' && !s.digits) { play('no'); return toast('Type a number first'); }
    let v = d.o === 'full' ? t.max : d.o === 'set' ? n : was + dir * n;
    if (dir > 0 && t.max !== undefined) v = Math.max(was, Math.min(v, t.max));
    v = clamp(v, 0, 99999);
    if (v < 1 && /^maxhp|^foemax/.test(d.key)) v = 1;
    const [kind, id] = d.key.split('|');
    const wonBefore = S.foes.length && S.foes.every(f => f.hp <= 0);
    const levels = kind === 'exp' && snapshot([id]);
    change(() => { t.set(v); ui.stack.pop(); });
    const diff = v - was;
    if (diff) {
      const key = kind === 'foe' ? d.key : kind === 'gil' ? 'gil' : ui.tab === 'battle' ? `fighter|${id}` : d.key;
      float(key, signed(diff), diff < 0 ? 'red' : kind === 'gil' ? 'gold' : 'green');
      play(kind === 'gil' ? 'buy' : diff < 0 ? 'hurt' : 'heal');
    }
    if (levels) showLevels(levels);
    if (kind === 'foe' && !wonBefore && S.foes.every(f => f.hp <= 0)) victory();
  },

  hero(d) { ui.heroTab = d.t || 'stats'; open('hero', { id: d.id }); },
  heroTab(d) { ui.heroTab = d.v; render(); },
  levelAll: () => levelUp(active()),
  levelUp: d => levelUp([d.id]),
  level(d) {
    const c = S.chars[d.id], lv = clamp(c.level + +d.d, 1, MAX_LEVEL);
    if (lv === c.level) return;
    change(() => { const full = [c.hp === maxHp(d.id), c.mp === maxMp(d.id)]; c.level = lv; fitExp(c); if (full[0] || c.hp > maxHp(d.id)) c.hp = maxHp(d.id); if (full[1] || c.mp > maxMp(d.id)) c.mp = maxMp(d.id); });
  },
  mod: d => change(() => { S.chars[d.id].addMods[d.i] += +d.d; }),
  toggleActive(d) { change(() => { S.chars[d.id].active = !S.chars[d.id].active; ui.stack = []; }); },
  heroStatus: d => change(() => flipStatus(S.chars[d.id], d.s)),
  statusTurns: d => change(() => { const r = who(d.key).ref, n = turnsLeft(r, d.s) + +d.d; if (n < 1) endStatus(r, d.s); else r.turns = { ...r.turns, [d.s]: Math.min(9, n) }; }),
  clearEffects: d => change(() => { const w = who(d.key); w.ref.boosts = []; w.ref.regrow = 0; }),
  foeStatus: d => change(() => flipStatus(foe(d.id), d.s)),
  teach: () => open('teach'),
  addSkill() {
    const number = q => clamp(Math.floor(+$(q).value) || 0, 0, 999), s = current(), list = S.skills;
    const name = $('#skillName').value.trim(), skill = { name, mp: number('#skillMp'), power: number('#skillPower'), element: $('#skillElement').value };
    if (!name) { play('no'); return toast('Give the skill a name'); }
    change(() => { if (list[s.edit]) list[s.edit] = skill; else list.push(skill); s.edit = undefined; });
    play('buy'); toast(`${name} is ready!`);
  },
  editSkill(d) { current().edit = d.i; render(); $('.skill-add').scrollIntoView({ block: 'nearest' }); },
  dropSkill: d => change(() => { S.skills.splice(d.i, 1); current().edit = undefined; }),
  gearPick(d) { ui.filter.gear = ''; open('gearPick', { id: d.id, slot: d.slot }); },
  equip(d) {
    const spare = loose().length;
    change(() => { equip(d.id, d.n); ui.stack.pop(); });
    play('buy'); toast(`${S.chars[d.id].name} equipped ${d.n}!${loose().length > spare ? ' Extra mistara went to the bag.' : ''}`);
  },
  unequip: d => change(() => { const c = S.chars[d.id]; addBag(c[d.slot], 1); c[d.slot] = ''; c.sockets[d.slot] = []; ui.stack.pop(); }),

  music() { if (current()?.type !== 'music') open('music'); },
  hear(d) { if (!S.music) { play('no'); return toast('Turn the music on first'); } current().hear = d.k; render(); },
  ownPick(d) { songFor = d.k; $('#song').click(); },
  ownDrop: d => dropOwn(d.k),
  places: () => open('places'),
  setScene(d) { change(() => { S.scene = d.n; ui.stack = []; }); play('tap'); $('#screen').scrollTop = 0; },
  pickFoes: () => open('pickFoes'),
  pickLevel(d) { ui.pick = d.v === 'boss' ? 'boss' : +d.v; render(); },
  addFoe(d) {
    if (S.foes.length >= 6) { play('no'); return toast('Six is plenty!'); }
    const e = foes[d.n];
    change(() => {
      if (!S.foes.length) { S.before = JSON.parse(JSON.stringify({ ...S, before: null })); for (const c of Object.values(S.chars)) c.alls = {}; S.turn = { key: null, round: 1, acts: 0 }; }
      const same = S.foes.filter(f => f.name === d.n);
      if (same.length === 1 && same[0].label === d.n) same[0].label += ' A';
      const used = same.map(f => f.label), letter = [...'ABCDEF'].find(l => !used.includes(`${d.n} ${l}`));
      S.foes.push({ uid: S.nextId++, name: d.n, label: same.length ? `${d.n} ${letter}` : d.n, hp: e.hp, max: e.hp, sense: 0, status: [], boosts: [] });
      S.loot = S.expWin = S.drops = null;
    });
    play('tap');
    if (e.boss) { play('no'); banner({ title: d.n, sub: 'A boss appears!', color: '#ff4f5e', art: foeImg({ name: d.n }, 'big'), fx: 'Earth' }); }
  },
  removeFoe: d => change(() => { S.foes = S.foes.filter(f => f.uid !== +d.id); if (!S.foes.length) S.before = null; ui.stack = []; }),
  sense(d) {
    change(() => { const f = foe(d.id); f.sense = Math.min(3, f.sense + 1); ui.stack = [{ type: 'sense', id: d.id }]; });
    $('#sheet').scrollTop = 0;
    play('sense');
  },
  fighterKey(d) { const s = current(); s.k = d.v; s.digits = ''; render(); },
  endBattle: () => open('confirm', { title: 'End the battle?', text: 'The enemies go away and status effects end. HP, MP and used items stay as they are now. No gil, exp or treasure is added.', yes: 'End it', run: () => change(battleOver) }),
  cancelBattle: () => askCancel('Cancel the battle?', 'Cancel battle'),
  collect() {
    const n = loot(), before = snapshot(Object.keys(S.chars));
    change(() => {
      S.gil += n;
      for (const x of S.drops || []) addBag(x, 1);
      for (const id in S.chars) gainExp(id, expFor(id));
      battleOver();
    });
    play('buy'); float('gil', `+${n}`, 'gold');
    if (!showLevels(before)) toast('Prizes collected!');
  },

  rollAgain() { change(() => { S.drops = null; }); play('magic'); },
  watch(d) { if (!film) playFilm(d.n, [], () => {}); },
  bagTab(d) { ui.bag = d.v; render(); },
  thing: d => open('thing', { n: d.n }),
  qty: d => change(() => addBag(d.n, +d.d)),
  addThing: () => open(ui.bag === 'orb' ? 'newOrbs' : 'addThing'),
  give(d) { change(() => addBag(d.n, 1)); play('tap'); },
  use: d => useItem(d.n, d.id),

  shopMode(d) { ui.shop = d.v; render(); },
  shopCat(d) { ui.cat = d.v; render(); },
  filter(d) { if (current()?.type === 'addThing') current().find = ''; ui.filter[d.key] = d.v; play('tap'); render(); },
  stockAll: d => change(() => Object.values(byName).filter(x => x.cat === ui.cat && x.cost !== 0 && price(x.name) !== null && (kinds(ui.cat).find(k => k[0] === ui.filter[ui.cat])?.[2](x) ?? true))
    .forEach(x => { if (d.v) S.stock[x.name] = true; else delete S.stock[x.name]; })),
  buy(d) {
    if (!S.stock[d.n]) { play('no'); return toast('Sold out today!'); }
    open('buy', { n: d.n, q: 1 });
  },
  sell: d => open('sell', { n: d.n, q: 1 }),
  count(d) { const s = current(); s.q = clamp(s.q + +d.d, 1, s.type === 'sell' ? have(s.n) : s.type === 'buyOrb' ? orbLeft(s.n) : 99); render(); },
  doBuy(d) {
    const { n, q } = current(), cost = price(n) * q;
    if (cost > S.gil) { play('no'); return toast('Not enough gil!'); }
    change(() => { S.gil -= cost; addBag(n, q); if (d.eq) equip(byName[n].who, n); ui.stack = []; });
    play('buy'); float('gil', `-${cost}`, 'gold');
    toast(d.eq ? `${S.chars[byName[n].who].name} equipped ${n}!` : `You got ${n}${q > 1 ? ` ×${q}` : ''}!`);
  },
  doSell() {
    const { n, q } = current(), get = sellPrice(n) * q;
    change(() => { S.gil += get; addBag(n, -q); ui.stack = []; });
    play('sell'); float('gil', `+${get}`, 'gold'); toast(`Sold for ${get} gil!`);
  },

  backup() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ ...S, dmNotes: dmNotes() })], { type: 'application/json' }));
    a.download = `mistara-save-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  },
  restore: () => $('#file').click(),
  saveSlot(d) {
    if (!localStorage.getItem(slotKey(d.n))) return writeSlot(d.n);
    open('confirm', { title: `Save over slot ${d.n}?`, text: 'The game that is in this slot now will be gone for good.', yes: 'Save over it', run: () => { ui.stack = []; writeSlot(d.n); } });
  },
  loadSlot: d => open('confirm', { title: `Load slot ${d.n}?`, text: "The game you're playing now will be swapped out. If you want to keep it, save it in another slot first.", yes: 'Load it', run: () => {
    const s = readSlot(d.n);
    if (!s?.save) { ui.stack = []; render(); play('no'); return toast("That slot can't be loaded"); }
    swapGame(s.save); play('level'); toast(`Slot ${d.n} loaded!`);
  } }),
  clearSlot: d => open('confirm', { title: `Delete slot ${d.n}?`, text: 'The game in this slot will be gone for good.', yes: 'Delete it', run: () => { localStorage.removeItem(slotKey(d.n)); ui.stack = []; render(); toast(`Slot ${d.n} is empty`); } }),
  newGame: () => open('confirm', { title: 'Start a new game?', text: 'Levels, gear, gil and notes all go back to the start. You can tap undo right after if you change your mind.', yes: 'Start over', run: () => { swapGame(newGame()); } }),
  yes: () => current().run(),
};
const flipStatus = (r, s) => r.status.includes(s) ? endStatus(r, s) : giveStatus(r, s);
const toggle = (list, x) => list.includes(x) ? list.splice(list.indexOf(x), 1) : list.push(x);

const changes = {
  dice(el) {
    diceSetup()[el.name] = +el.value;
    current().rolls = null;
    store(); play('tap'); render();
    $(`#sheet input[name=${el.name}]:checked`).focus({ preventScroll: true });
  },
  chest: el => chestTick(el),
  gm(el) { ui.gm = el.checked; render(); },
  hideOut: el => change(() => { S.hideOut = el.checked; }),
  music(el) { S.music = el.checked; setVolume(S.volume || 50); store(); render(); },
  sound(el) { S.sound = el.checked; store(); play('tap'); },
  stock: el => change(() => {
    if (el.checked && price(el.dataset.n) === null) S.prices[el.dataset.n] = 100;
    if (el.checked) S.stock[el.dataset.n] = true; else delete S.stock[el.dataset.n];
  }),
  name: el => change(() => { S.chars[el.dataset.id].name = el.value.trim() || D.characters.find(c => c.id === el.dataset.id).name; }),
};

/* ---------- Start ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (el) return el.disabled || acts[el.dataset.act](el.dataset);
  if (e.target.id === 'shade') close();
});
document.addEventListener('change', e => changes[e.target.dataset.change]?.(e.target));
document.addEventListener('input', e => {
  if (e.target.dataset.input === 'volume') { setVolume(+e.target.value); store(); $('#volumeNow').textContent = S.volume; }
  if (e.target.id === 'notes') { S.notes = e.target.value; store(); }
  if (e.target.id === 'find') { current().find = e.target.value; render(); const f = $('#find'); f.focus(); f.setSelectionRange(f.value.length, f.value.length); }
});
document.addEventListener('keydown', e => {
  if (film) { if (e.key === 'Escape') film.skip(); else if (film.tap && !e.repeat && /^(Enter| )$/.test(e.key)) film.tap(); return e.preventDefault(); }
  if (e.key === 'Escape' && ui.stack.length) close();
  const s = current();
  if (s && 'digits' in s && !e.target.matches('input,textarea') && (/^\d$/.test(e.key) || e.key === 'Backspace')) return acts.key({ k: e.key === 'Backspace' ? '←' : e.key });
  if (e.key === 'Enter' && !e.target.matches('button')) { if (s?.type === 'roll') acts.rolled(); else if (s?.type === 'toHit') acts.hitRolled(); }
});
let songFor = '';
$('#song').addEventListener('change', e => { const file = e.target.files[0]; e.target.value = ''; if (file) setOwn(songFor, file); });
$('#file').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const raw = JSON.parse(await file.text()), secret = raw?.dmNotes;
    if (raw) delete raw.dmNotes; // these are kept apart from the game
    const loaded = fixSave(raw);
    dmMerge(secret);
    swapGame(loaded);
    toast('Backup loaded!');
  } catch { play('no'); toast("That isn't a Mistara backup file"); }
});
/* The phone's back button closes a pop-up, then goes to the party page, before leaving the app. */
history.pushState(null, '');
addEventListener('popstate', () => {
  if (!film && !ui.stack.length && ui.tab === 'party') return history.back();
  history.pushState(null, '');
  if (film) return film.skip();
  if (ui.stack.length || ui.action) return close();
  acts.tab({ v: 'party' });
});

(async () => {
  try {
    await Promise.all(FILES.map(async f => {
      const r = await fetch(`data/${f}.json`);
      if (!r.ok) throw new Error(`data/${f}.json is missing`);
      try { D[f] = await r.json(); } catch (err) { throw new Error(`data/${f}.json has a typo: ${err.message}`); }
    }));
  } catch (err) {
    const local = location.protocol === 'file:';
    $('#screen').innerHTML = `<div class="win pad"><h2>Uh oh!</h2><p>${local ? 'This app has to be opened from its web address, not as a file.' : esc(err.message)}</p></div>`;
    return;
  }
  for (const [file, cat] of [['items', 'item'], ['weapons', 'weapon'], ['armor', 'armor']]) for (const x of D[file]) byName[x.name] = { ...x, cat };
  for (const e of [...D.enemies, ...D.bosses]) foes[e.name] = e;
  order = Object.fromEntries(Object.keys(byName).map((n, i) => [n, i]));
  const saved = localStorage.getItem(SAVE_KEY);
  try { S = saved ? fixSave(JSON.parse(saved)) : newGame(); } catch {
    localStorage.setItem(`${SAVE_KEY}-broken`, saved); // keep the old one, just in case
    S = newGame();
  }
  store();
  await loadOwn();
  render();
  navigator.storage?.persist?.();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();

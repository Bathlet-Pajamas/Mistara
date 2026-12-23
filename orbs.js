'use strict';
/* Mistara orbs. Every orb is its own thing with its own level, and the whole team shares them.
   S.orbs is {number: {n: 'Fire', lv: 2}}. A hero's sockets hold orb numbers (0 is an empty slot).
   An orb that is in nobody's socket is in the bag. A hero can use an orb only while it is in their slots.
   Enemy Skill orbs have no levels. They all share one list, S.skills, so every one of them knows the same skills. */
const ENEMY = 'Enemy Skill';
const orbKinds = () => [...D.spells.map(l => l.line), ...Object.keys(SUPPORT), ENEMY, ...Object.keys(SUMMONS)];
const orbMax = n => (SUPPORT[n] || SUMMONS[n])?.max || D.spells.find(l => l.line === n)?.spells.length || 1;
const orbSort = (a, b) => { const all = orbKinds(); return all.indexOf(S.orbs[a].n) - all.indexOf(S.orbs[b].n) || S.orbs[b].lv - S.orbs[a].lv || a - b; };

/** The orbs a hero is using: [{o: number, n: 'Fire', lv: 2, slot: 'weapon', i: 0}] */
const worn = id => ['weapon', 'armor'].flatMap(slot => S.chars[id].sockets[slot].map((o, i) => S.orbs[o] && { o, ...S.orbs[o], slot, i }).filter(Boolean));
const allWorn = () => Object.keys(S.chars).flatMap(id => worn(id).map(x => ({ ...x, id })));
const wearing = o => allWorn().find(x => x.o === +o);
const loose = () => { const used = new Set(allWorn().map(x => x.o)); return Object.keys(S.orbs).map(Number).filter(o => !used.has(o)).sort(orbSort); };
/** The best level of one mistara that a hero has in their slots, or 0. */
const levelOf = (id, n) => Math.max(0, ...worn(id).filter(x => x.n === n).map(x => x.lv));

function newOrb(game, n, lv) { const o = game.nextOrb++; game.orbs[o] = { n, lv: clamp(Math.floor(lv) || 1, 1, orbMax(n)) }; return o; }
/** Puts an orb in a slot, or in the bag when there is no slot. What was in the slot swaps places, or goes to the bag if the orb came from the bag. */
function moveOrb(o, id, slot, i) {
  const from = wearing(o), list = id && S.chars[id].sockets[slot], old = list ? list[i] || 0 : 0;
  if (from) S.chars[from.id].sockets[from.slot][from.i] = old;
  if (!list) return;
  while (list.length < i) list.push(0);
  list[i] = +o;
}
const bareSlots = ids => ids.forEach(id => { S.chars[id].sockets = { weapon: [], armor: [] }; });

/** Makes sure the orbs in a save are in order. Saves from before orbs were shared get one for everything each hero had learned. */
function fixOrbs(out, isNew, ownSkills) {
  const free = (c, o) => { // an empty slot in the hero's gear, or else the bag
    for (const slot of ['weapon', 'armor']) {
      const list = c.sockets[slot], size = slotCount(byName[c[slot]]?.slots);
      while (list.length < size) list.push(0);
      if (list.includes(0)) { list[list.indexOf(0)] = o; return; }
    }
  };
  const kinds = new Set(orbKinds());
  if (isNew) { out.orbs = {}; out.nextOrb = 1; }
  for (const o in out.orbs) if (!kinds.has(out.orbs[o]?.n)) delete out.orbs[o]; else out.orbs[o] = { n: out.orbs[o].n, lv: clamp(Math.floor(out.orbs[o].lv) || 1, 1, orbMax(out.orbs[o].n)) };
  out.nextOrb = Math.max(out.nextOrb || 1, ...Object.keys(out.orbs).map(o => +o + 1));
  const seen = new Set();
  for (const c of Object.values(out.chars)) {
    const magic = c.magic || {}, placed = new Set();
    delete c.magic;
    c.sockets = Object.fromEntries(['weapon', 'armor'].map(slot => [slot, [...(c.sockets?.[slot] || [])].slice(0, slotCount(byName[c[slot]]?.slots)).map(x => {
      if (isNew) { if (!kinds.has(x) || !magic[x]) return 0; placed.add(x); return newOrb(out, x, magic[x]); }
      if (!out.orbs[x] || seen.has(+x)) return 0;
      seen.add(+x);
      return +x;
    })]));
    // learned, but never put in a slot: use an empty slot so the hero can still cast it, or else the bag
    if (isNew) for (const n of kinds) if (magic[n] > 0 && !placed.has(n)) free(c, newOrb(out, n, magic[n]));
    // skills used to belong to each hero: now they go on the shared list, and the hero gets an orb to use them
    if (ownSkills && c.skills?.length) {
      for (const k of c.skills) if (!out.skills.some(x => JSON.stringify(x) === JSON.stringify(k))) out.skills.push(k);
      free(c, newOrb(out, ENEMY, 1));
    }
    delete c.skills;
  }
}

/* ---------- How orbs look ---------- */
const orbBall = (o, cls = '') => { const x = S.orbs[o]; return x ? `<i class="orb ${cls}" style="--c:${ORB[x.n]}"><u>${x.n === ENEMY ? S.skills.length : x.lv}</u></i>` : `<i class="orb hollow ${cls}"></i>`; };
/** What an orb does at a level, in a few words. */
function orbText(n, lv) {
  if (n === ENEMY) return S.skills.map(k => k.name).join(', ') || 'No skills learned yet';
  const l = D.spells.find(x => x.line === n);
  return l ? l.spells.slice(0, lv).map(x => x.name).join(', ') : (SUPPORT[n] || SUMMONS[n]).level(lv).replace(/^Level \d+: (.)/, (_, c) => c.toUpperCase());
}
const orbRow = (o, act, side = '', args = '') => { const x = S.orbs[o]; return `<button type="button" class="thing" data-act="${act}" data-o="${o}"${args}><span class="main">${orbBall(o, 'mid')}<span class="info"><strong>${x.n}</strong><span class="desc">${esc(orbText(x.n, x.lv))}</span></span></span><span class="side"><b>${x.n === ENEMY ? skillCount() : `Level ${x.lv}`}</b>${side}</span></button>`; };
const skillCount = () => `${S.skills.length} ${S.skills.length === 1 ? 'skill' : 'skills'}`;
const skillRow = (k, side = '') => `<div class="row spread learn"><span>${orb(k.element)}<span><b>${esc(k.name)}</b><small>${k.mp} MP, damage +${k.power || 0}${k.element ? `, ${k.element}` : ''}</small></span></span>${side}</div>`;
/** The - and + for an orb's level. Enemy Skill has a list of skills instead. */
const orbControl = o => S.orbs[o].n === ENEMY ? btn('teach', 'Skills', {}, 'small') : stepper('orbLevel', S.orbs[o].lv, { o });
const orbGroup = n => n === ENEMY ? 'skill' : n in SUPPORT ? 'link' : n in SUMMONS ? 'summon' : 'magic';
/** Filter buttons for a list of orbs. Returns the buttons and the test an orb has to pass. */
function orbFilter(list) {
  const kinds = [['magic', 'Magic'], ['link', 'Linked'], ['skill', 'Skills'], ['summon', 'Summons']].filter(k => list.some(o => orbGroup(S.orbs[o].n) === k[0]));
  if (list.length < 6 || kinds.length < 2) return ['', () => true];
  const now = kinds.some(k => k[0] === ui.filter.orb) ? ui.filter.orb : '';
  return [`<div class="chips filters">${[['', 'All'], ...kinds].map(([v, l]) => `<button type="button" class="chip" aria-pressed="${v === now}" data-act="filter" data-key="orb" data-v="${v}">${l}</button>`).join('')}</div>`, o => !now || orbGroup(S.orbs[o].n) === now];
}
const orbName = o => S.orbs[o].n === ENEMY ? ENEMY : `${S.orbs[o].n} level ${S.orbs[o].lv}`;
/** A hero's slots as big buttons. "tag" writes the button's action for slot i. */
function slotButtons(id, slot, tag) {
  const c = S.chars[id], x = byName[c[slot]];
  let n = 0;
  if (!x?.slots) return '';
  const one = () => { const o = c.sockets[slot][n], orb = S.orbs[o]; return `<button type="button" ${tag(slot, n)} aria-label="Slot ${++n}: ${orb ? orbName(o) : 'empty'}">${orbBall(o)}<small>${orb ? orb.n : 'Empty'}</small></button>`; };
  return `<div class="slots sockets">${[...x.slots].map(k => k === 'P' ? `<span class="pair">${one()}${one()}</span>` : one()).join('')}</div>`;
}

/* ---------- The shop ---------- */
/* The shop sells level 1 orbs. S.orbStock is how many of each it has left, like {Fire: 1}. Changed prices are in S.prices as 'orb:Fire'. */
const ORB_COST = { Regrow: 45, Resurrect: 60, All: 60, Elemental: 60, [ENEMY]: 50, Ifrit: 80, Shiva: 90, Ramuh: 100, Titan: 110, 'Choco/Mog': 120, Leviathan: 150, Bahamut: 200, Phoenix: 200 };
const orbPrice = n => S.prices['orb:' + n] ?? ORB_COST[n] ?? 30;
const orbSell = o => Math.floor(orbPrice(S.orbs[o].n) / 2) * S.orbs[o].lv;
const orbLeft = n => S.orbStock[n] || 0;
const firstStock = () => Object.fromEntries(orbKinds().filter(n => !(n in SUMMONS)).map(n => [n, 1]));
const inShopFilter = n => !ui.filter.shopOrb || orbGroup(n) === ui.filter.shopOrb;
/** The Mistara part of the shop: [what the keeper says, the list]. */
function orbShop(mode) {
  if (mode === 'sell') {
    const list = loose().filter(orbSell);
    return [list.length ? "I'll buy that from you!" : 'You have no spare mistara. Any in a slot has to come out first.', `<div class="list win">${list.map(o => orbRow(o, 'sellOrb', gilTag(orbSell(o)))).join('') || '<p class="empty">Nothing to show.</p>'}</div>`];
  }
  const room = mode === 'stock', all = orbKinds().filter(n => room || !S.hideOut || orbLeft(n)), names = all.filter(inShopFilter);
  const chips = `<div class="chips filters">${[['', 'All'], ['magic', 'Magic'], ['link', 'Linked'], ['skill', 'Skills'], ['summon', 'Summons']].map(([v, l]) => `<button type="button" class="chip" aria-pressed="${v === (ui.filter.shopOrb || '')}" data-act="filter" data-key="shopOrb" data-v="${v}">${l}</button>`).join('')}</div>`;
  const about = n => `<span class="main">${orb(n)}<span class="info"><strong>${n}</strong><span class="desc">${esc(n === ENEMY ? 'Uses moves learned from enemies' : orbText(n, 1))}</span></span></span>`;
  const rows = names.map(n => {
    const left = orbLeft(n), cost = orbPrice(n), poor = cost > S.gil;
    if (room) return `<div class="thing stock-orb">${about(n)}<span class="side">${btn('num', gilTag(cost), { key: 'orbprice|' + n }, 'small')}${stepper('orbStock', left, { n })}</span></div>`;
    return `<button type="button" class="thing ${!left ? 'out' : poor ? 'poor' : ''}" data-act="buyOrb" data-n="${n}">${about(n)}<span class="side">${left ? gilTag(cost) : '<b class="soldout">Sold out</b>'}<small>${!left ? '' : poor ? `Need ${cost - S.gil} more` : `${left} left`}</small></span></button>`;
  }).join('');
  return [room ? 'Pick how many of each I have.' : all.length ? 'Shiny mistara! All level 1.' : 'No mistara today, friend!',
    `${chips}${room ? `<div class="row">${btn('orbStockAll', 'One of each', { v: 1 })}${btn('orbStockAll', 'None', { v: 0 })}<span class="dim">Tap a price to change it.</span></div>` : ''}<div class="list win">${rows || '<p class="empty">Nothing to show.</p>'}</div>`];
}

/* ---------- Screens and pop-ups ---------- */
function orbBag() {
  const inBag = loose(), used = allWorn().map(x => x.o), [chips, keep] = orbFilter([...inBag, ...used]), a = inBag.filter(keep), b = used.filter(keep);
  return `${chips}<h3>In the bag</h3><div class="list win">${a.map(o => orbRow(o, 'orb')).join('') || `<p class="empty">${inBag.length ? 'None of these are in the bag.' : used.length ? 'Every mistara is being used.' : 'No mistara yet. Tap + Add when the team finds some!'}</p>`}</div>
    <div class="row">${btn('addThing', '+ Add', {}, 'green')}</div>
    ${b.length ? `<h3>Being used</h3><div class="list win">${b.map(o => orbRow(o, 'orb', `<small>${esc(S.chars[wearing(o).id].name)}</small>`)).join('')}</div><div class="row">${btn('orbsOff', 'Take everything off', {}, 'wide')}</div>` : ''}`;
}
const orbSheets = {
  buyOrb(s) {
    const cost = orbPrice(s.n) * s.q, left = S.gil - cost, x = D.spells.find(l => l.line === s.n) || SUPPORT[s.n] || SUMMONS[s.n];
    return [`Buy ${s.n}?`, `<div class="show">${s.n in SUMMONS ? summonImg(s.n, 'big') : `<i class="orb large" style="--c:${ORB[s.n]}"></i>`}<p>${esc(s.n === ENEMY ? 'Uses the moves your team has learned from enemies.' : x.note)}</p></div>
      ${s.n === ENEMY ? '' : `<p class="remind">Level 1: ${esc(orbText(s.n, 1))}</p>`}
      <div class="row spread"><span>How many? <small class="dim">${orbLeft(s.n)} left</small></span>${stepper('count', s.q, {})}</div>
      <div class="total"><span>Cost ${gilTag(cost)}</span><span class="${left < 0 ? 'bad' : ''}">${left < 0 ? `Need ${-left} more gil` : `Gil left ${gilTag(left)}`}</span></div>
      <div class="row">${btn('doBuyOrb', 'Buy!', {}, 'gold wide' + (left < 0 ? ' off' : ''))}</div>`];
  },
  sellOrb: ({ o }) => [`Sell ${S.orbs[o].n}?`, `<div class="show">${orbBall(o, 'large')}<p>${esc(orbText(S.orbs[o].n, S.orbs[o].lv))}</p></div>
    <div class="total"><span>You get ${gilTag(orbSell(o))}</span></div><div class="row">${btn('doSellOrb', 'Sell!', {}, 'gold wide')}</div>`],
  orb({ o }) {
    const x = S.orbs[o], at = wearing(o), l = D.spells.find(s => s.line === x.n), sum = SUMMONS[x.n];
    return [x.n, `<div class="show">${sum ? summonImg(x.n, 'big') : orbBall(o, 'large')}<p>${esc(x.n === ENEMY ? 'Uses the moves your team has learned from enemies.' : (l || SUPPORT[x.n] || sum).note)}<br>${at ? `<b>${esc(S.chars[at.id].name)}</b> is using it (${at.slot}).` : 'It is in the bag.'}</p></div>
      ${x.n === ENEMY ? `<h3>Skills it knows</h3>${S.skills.map(k => skillRow(k)).join('') || '<p class="dim">None yet.</p>'}<div class="row">${btn('teach', 'Add or change skills', {}, 'green wide')}</div>` : `<div class="row spread"><span>Level</span>${stepper('orbLevel', x.lv, { o })}</div>`}
      ${x.n === ENEMY ? '' : l ? l.spells.map((s, i) => `<p class="spell${i < x.lv ? '' : ' later'}"><b>${esc(s.name)}</b><span>${i < x.lv ? `${s.mp} MP` : `Level ${i + 1}`}</span><small>${esc(s.text)}</small></p>`).join('') : `<p class="remind">${esc(orbText(x.n, x.lv))}${sum ? `, ${sum.mp} MP each time` : ''}</p>`}
      <h3>${at ? 'Move it to' : 'Give it to'}</h3><div class="chips">${Object.keys(S.chars).map(id => btn('orbFor', esc(S.chars[id].name), { o, id }, 'green')).join('')}</div>
      <div class="row spread">${at ? btn('orbOff', 'Put it in the bag', { o }) : ''}${btn('orbDrop', 'Throw it away', { o }, 'small')}</div>`];
  },
  orbSlots({ o, id }) {
    const c = S.chars[id], list = ['weapon', 'armor'].map(slot => { const b = slotButtons(id, slot, (k, i) => `data-act="orbPut" data-slot="${k}" data-i="${i}"`); return b && `<h3>${esc(c[slot])}</h3>${b}`; }).join('');
    return [`Which slot?`, `<p>${list ? `Tap a slot for <b>${orbName(o)}</b>. If one is full, its mistara swaps out.` : `${esc(c.name)}'s weapon and armor have no slots. Try some new gear!`}</p>${list}`];
  },
  socket(s) {
    const c = S.chars[s.id], here = c.sockets[s.slot][s.i], other = allWorn().filter(x => x.o !== here), bag = loose(), [chips, keep] = orbFilter([...bag, ...other.map(x => x.o)]);
    const a = bag.filter(keep), b = other.filter(x => keep(x.o));
    return [`${c[s.slot]}, slot ${s.i + 1}`, `${S.orbs[here] ? `<h3>In this slot</h3><div class="row spread learn"><span>${orbBall(here, 'mid')}<span><b>${S.orbs[here].n}</b><small>${esc(orbText(S.orbs[here].n, S.orbs[here].lv))}</small></span></span>${orbControl(here)}</div><div class="row">${btn('orbOff', 'Put it in the bag', { o: here, back: 1 }, 'wide')}</div>` : ''}
      ${chips}<h3>In the bag</h3><div class="list">${a.map(o => orbRow(o, 'setSocket')).join('') || '<p class="empty">No mistara here.</p>'}</div>
      <div class="row">${btn('newOrbs', '+ New mistara', {}, 'green')}</div>
      ${b.length ? `<h3>Already in a slot</h3><div class="list">${b.map(x => orbRow(x.o, 'setSocket', `<small>${esc(S.chars[x.id].name)}</small>`)).join('')}</div>` : ''}`];
  },
  newOrbs(s) {
    const under = ui.stack[ui.stack.indexOf(s) - 1], lv = s.lv || 1, count = n => loose().filter(o => S.orbs[o].n === n).length;
    return ['New mistara', `<p class="dim">${under?.type === 'socket' ? 'Tap one to put it in the slot.' : 'Tap one to put it in the bag. Tap again for another.'}</p><div class="row spread"><span>Level</span>${stepper('newLevel', lv, {})}</div>
      ${[['Magic', 'magic'], ['Linked', 'link'], ['Enemy skills', 'skill'], ['Summons', 'summon']].map(([title, g]) => `<h3>${title}</h3><div class="chips orbs">${orbKinds().filter(n => orbGroup(n) === g).map(n => `<button type="button" class="chip" data-act="makeOrb" data-n="${n}">${orb(n)}${n}${n !== ENEMY && orbMax(n) < lv ? ` <small>max ${orbMax(n)}</small>` : ''}${count(n) ? ` <small>×${count(n)}</small>` : ''}</button>`).join('')}</div>`).join('')}
      <div class="row">${btn('close', 'Done', {}, 'gold wide')}</div>`];
  },
};
/** The Magic tab in a hero's pop-up. */
function magicTab(id) {
  const list = worn(id), text = x => `<div class="thing"><span class="main">${x[0]}<span class="info"><strong>${esc(x[1])}</strong><span class="desc">${x[2]}</span></span></span><span class="side"><b>${x[3]} MP</b></span></div>`;
  const spells = [...magicOf(id).map(x => text([orb(x.line), x.name, `${esc(x.text)}${x.power ? ` <b>+${x.power}</b>` : ''}`, x.mp])), ...summonsOf(id).map(n => text([summonImg(n), n, `${esc(SUMMONS[n].text)} <b>+${SUMMONS[n].power}</b>`, SUMMONS[n].mp]))];
  return `<h3>Mistara in the slots</h3>${list.map(x => `<div class="row spread learn"><button type="button" class="orb-name" data-act="orb" data-o="${x.o}">${orbBall(x.o, 'mid')}<span><b>${x.n}</b><small>${esc(orbText(x.n, x.lv))}</small></span></button>${orbControl(x.o)}</div>`).join('') || '<p class="empty">No mistara in the slots yet.</p>'}
    <div class="row">${btn('heroTab', list.length ? 'Change mistara' : 'Put some in', { v: 'gear' }, 'green wide')}</div>
    <h3>Magic to use</h3><div class="list">${spells.join('') || '<p class="empty">No magic yet.</p>'}</div>`;
}

/* ---------- Buttons ---------- */
const orbActs = {
  buyOrb(d) {
    if (!orbLeft(d.n)) { play('no'); return toast('Sold out today!'); }
    open('buyOrb', { n: d.n, q: 1 });
  },
  doBuyOrb() {
    const { n, q } = current(), cost = orbPrice(n) * q;
    if (cost > S.gil) { play('no'); return toast('Not enough gil!'); }
    change(() => { S.gil -= cost; S.orbStock[n] = orbLeft(n) - q; for (let i = 0; i < q; i++) newOrb(S, n, 1); ui.stack = []; });
    play('buy'); float('gil', `-${cost}`, 'gold'); toast(`${n}${q > 1 ? ` ×${q}` : ''} is in the bag!`);
  },
  sellOrb: d => open('sellOrb', { o: +d.o }),
  doSellOrb() {
    const { o } = current(), get = orbSell(o);
    change(() => { S.gil += get; delete S.orbs[o]; ui.stack = []; });
    play('sell'); float('gil', `+${get}`, 'gold'); toast(`Sold for ${get} gil!`);
  },
  orbStock(d) { const v = clamp(orbLeft(d.n) + +d.d, 0, 99); if (v !== orbLeft(d.n)) change(() => { S.orbStock[d.n] = v; }); },
  orbStockAll: d => change(() => orbKinds().filter(inShopFilter).forEach(n => { S.orbStock[n] = +d.v; })),
  orb: d => open('orb', { o: +d.o }),
  orbLevel(d) {
    const x = S.orbs[d.o], lv = clamp(x.lv + +d.d, 1, orbMax(x.n)), at = wearing(d.o), l = D.spells.find(s => s.line === x.n);
    if (lv === x.lv) { play('no'); return toast(+d.d > 0 ? `${x.n} is at its top level` : 'Level 1 is the lowest'); }
    const up = lv > x.lv;
    change(() => { S.orbs[d.o].lv = lv; });
    if (!up) return play('tap');
    play('level');
    banner({ title: l ? `${l.spells[lv - 1].name}!` : `${x.n}!`, sub: !l ? orbText(x.n, lv) : at ? `${S.chars[at.id].name} can use a new spell` : `${x.n} is level ${lv}`, color: ORB[x.n], art: x.n in SUMMONS ? summonImg(x.n, 'huge') : `<i class="orb huge" style="--c:${ORB[x.n]}"></i>`, fx: energyOf(x.n) || 'rise' });
  },
  orbFor: d => open('orbSlots', { o: +d.o, id: d.id }),
  orbPut(d) {
    const { o, id } = current();
    change(() => { moveOrb(o, id, d.slot, +d.i); ui.stack.pop(); });
    play('magic'); toast(`${S.chars[id].name} has ${S.orbs[o].n} now!`);
  },
  orbOff(d) { change(() => { moveOrb(d.o); if (d.back) ui.stack.pop(); }); play('tap'); toast(`${S.orbs[d.o].n} is in the bag`); },
  orbsOff(d) { change(() => bareSlots(d.id ? [d.id] : Object.keys(S.chars))); play('sell'); toast('All in the bag!'); },
  orbDrop(d) {
    const x = S.orbs[d.o];
    open('confirm', { title: `Throw away ${x.n}?`, text: x.n === ENEMY ? 'The orb will be gone. The skills your team learned stay, and any other Enemy Skill orb still knows them.' : `This level ${x.lv} mistara will be gone.`, yes: 'Throw it away', run: () => change(() => { moveOrb(d.o); delete S.orbs[d.o]; ui.stack = []; }) });
  },
  socket: d => open('socket', { id: d.id, slot: d.slot, i: +d.i }),
  setSocket(d) { const s = current(); change(() => { moveOrb(d.o, s.id, s.slot, s.i); ui.stack.pop(); }); play('magic'); },
  newOrbs: () => open('newOrbs'),
  newLevel(d) { const s = current(); s.lv = clamp((s.lv || 1) + +d.d, 1, 5); render(); },
  makeOrb(d) {
    const s = current(), under = ui.stack.at(-2), into = under?.type === 'socket' && under;
    let o;
    change(() => { o = newOrb(S, d.n, s.lv || 1); if (into) { moveOrb(o, into.id, into.slot, into.i); ui.stack.length -= 2; } });
    play('buy'); toast(`${orbName(o)} ${into ? 'is in the slot' : 'is in the bag'}!`);
  },
};

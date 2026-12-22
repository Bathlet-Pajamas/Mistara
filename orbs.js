'use strict';
/* Mistara orbs. Every orb is its own thing with its own level, and the whole team shares them.
   S.orbs is {number: {n: 'Fire', lv: 2}}. A hero's sockets hold orb numbers (0 is an empty slot).
   An orb that is in nobody's socket is in the bag. A hero can use an orb only while it is in their slots. */
const orbKinds = () => [...D.spells.map(l => l.line), ...Object.keys(SUPPORT), ...Object.keys(SUMMONS)];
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
function fixOrbs(out, isNew) {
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
    if (!isNew) continue;
    // learned, but never put in a slot: use an empty slot so the hero can still cast it, or else the bag
    for (const n of kinds) if (magic[n] > 0 && !placed.has(n)) {
      const o = newOrb(out, n, magic[n]);
      for (const slot of ['weapon', 'armor']) {
        const list = c.sockets[slot], size = slotCount(byName[c[slot]]?.slots);
        while (list.length < size) list.push(0);
        if (list.includes(0)) { list[list.indexOf(0)] = o; break; }
      }
    }
  }
}

/* ---------- How orbs look ---------- */
const orbBall = (o, cls = '') => { const x = S.orbs[o]; return x ? `<i class="orb ${cls}" style="--c:${ORB[x.n]}"><u>${x.lv}</u></i>` : `<i class="orb hollow ${cls}"></i>`; };
/** What an orb does at a level, in a few words. */
function orbText(n, lv) {
  const l = D.spells.find(x => x.line === n);
  return l ? l.spells.slice(0, lv).map(x => x.name).join(', ') : (SUPPORT[n] || SUMMONS[n]).level(lv).replace(/^Level \d+: (.)/, (_, c) => c.toUpperCase());
}
const orbRow = (o, act, side = '', args = '') => { const x = S.orbs[o]; return `<button type="button" class="thing" data-act="${act}" data-o="${o}"${args}><span class="main">${orbBall(o, 'mid')}<span class="info"><strong>${x.n}</strong><span class="desc">${esc(orbText(x.n, x.lv))}</span></span></span><span class="side"><b>Level ${x.lv}</b>${side}</span></button>`; };
const orbGroup = n => n in SUPPORT ? 'link' : n in SUMMONS ? 'summon' : 'magic';
/** Filter buttons for a list of orbs. Returns the buttons and the test an orb has to pass. */
function orbFilter(list) {
  const kinds = [['magic', 'Magic'], ['link', 'Linked'], ['summon', 'Summons']].filter(k => list.some(o => orbGroup(S.orbs[o].n) === k[0]));
  if (list.length < 6 || kinds.length < 2) return ['', () => true];
  const now = kinds.some(k => k[0] === ui.filter.orb) ? ui.filter.orb : '';
  return [`<div class="chips filters">${[['', 'All'], ...kinds].map(([v, l]) => `<button type="button" class="chip" aria-pressed="${v === now}" data-act="filter" data-key="orb" data-v="${v}">${l}</button>`).join('')}</div>`, o => !now || orbGroup(S.orbs[o].n) === now];
}
/** A hero's slots as big buttons. "tag" writes the button's action for slot i. */
function slotButtons(id, slot, tag) {
  const c = S.chars[id], x = byName[c[slot]];
  let n = 0;
  if (!x?.slots) return '';
  const one = () => { const o = c.sockets[slot][n], orb = S.orbs[o]; return `<button type="button" ${tag(slot, n)} aria-label="Slot ${++n}: ${orb ? `${orb.n} level ${orb.lv}` : 'empty'}">${orbBall(o)}<small>${orb ? orb.n : 'Empty'}</small></button>`; };
  return `<div class="slots sockets">${[...x.slots].map(k => k === 'P' ? `<span class="pair">${one()}${one()}</span>` : one()).join('')}</div>`;
}

/* ---------- Screens and pop-ups ---------- */
function orbBag() {
  const inBag = loose(), used = allWorn().map(x => x.o), [chips, keep] = orbFilter([...inBag, ...used]), a = inBag.filter(keep), b = used.filter(keep);
  return `${chips}<h3>In the bag</h3><div class="list win">${a.map(o => orbRow(o, 'orb')).join('') || `<p class="empty">${inBag.length ? 'None of these are in the bag.' : used.length ? 'Every mistara is being used.' : 'No mistara yet. Tap + Add when the team finds some!'}</p>`}</div>
    <div class="row">${btn('addThing', '+ Add', {}, 'green')}</div>
    ${b.length ? `<h3>Being used</h3><div class="list win">${b.map(o => orbRow(o, 'orb', `<small>${esc(S.chars[wearing(o).id].name)}</small>`)).join('')}</div><div class="row">${btn('orbsOff', 'Take everything off', {}, 'wide')}</div>` : ''}`;
}
const orbSheets = {
  orb({ o }) {
    const x = S.orbs[o], at = wearing(o), l = D.spells.find(s => s.line === x.n), sum = SUMMONS[x.n];
    return [x.n, `<div class="show">${sum ? summonImg(x.n, 'big') : orbBall(o, 'large')}<p>${esc((l || SUPPORT[x.n] || sum).note)}<br>${at ? `<b>${esc(S.chars[at.id].name)}</b> is using it (${at.slot}).` : 'It is in the bag.'}</p></div>
      <div class="row spread"><span>Level</span>${stepper('orbLevel', x.lv, { o })}</div>
      ${l ? l.spells.map((s, i) => `<p class="spell${i < x.lv ? '' : ' later'}"><b>${esc(s.name)}</b><span>${i < x.lv ? `${s.mp} MP` : `Level ${i + 1}`}</span><small>${esc(s.text)}</small></p>`).join('') : `<p class="remind">${esc(orbText(x.n, x.lv))}${sum ? `, ${sum.mp} MP each time` : ''}</p>`}
      <h3>${at ? 'Move it to' : 'Give it to'}</h3><div class="chips">${Object.keys(S.chars).map(id => btn('orbFor', esc(S.chars[id].name), { o, id }, 'green')).join('')}</div>
      <div class="row spread">${at ? btn('orbOff', 'Put it in the bag', { o }) : ''}${btn('orbDrop', 'Throw it away', { o }, 'small')}</div>`];
  },
  orbSlots({ o, id }) {
    const c = S.chars[id], list = ['weapon', 'armor'].map(slot => { const b = slotButtons(id, slot, (k, i) => `data-act="orbPut" data-slot="${k}" data-i="${i}"`); return b && `<h3>${esc(c[slot])}</h3>${b}`; }).join('');
    return [`Which slot?`, `<p>${list ? `Tap a slot for <b>${S.orbs[o].n} level ${S.orbs[o].lv}</b>. If one is full, its mistara swaps out.` : `${esc(c.name)}'s weapon and armor have no slots. Try some new gear!`}</p>${list}`];
  },
  socket(s) {
    const c = S.chars[s.id], here = c.sockets[s.slot][s.i], other = allWorn().filter(x => x.o !== here), bag = loose(), [chips, keep] = orbFilter([...bag, ...other.map(x => x.o)]);
    const a = bag.filter(keep), b = other.filter(x => keep(x.o));
    return [`${c[s.slot]}, slot ${s.i + 1}`, `${S.orbs[here] ? `<h3>In this slot</h3><div class="row spread learn"><span>${orbBall(here, 'mid')}<span><b>${S.orbs[here].n}</b><small>${esc(orbText(S.orbs[here].n, S.orbs[here].lv))}</small></span></span>${stepper('orbLevel', S.orbs[here].lv, { o: here })}</div><div class="row">${btn('orbOff', 'Put it in the bag', { o: here, back: 1 }, 'wide')}</div>` : ''}
      ${chips}<h3>In the bag</h3><div class="list">${a.map(o => orbRow(o, 'setSocket')).join('') || '<p class="empty">No mistara here.</p>'}</div>
      <div class="row">${btn('newOrbs', '+ New mistara', {}, 'green')}</div>
      ${b.length ? `<h3>Already in a slot</h3><div class="list">${b.map(x => orbRow(x.o, 'setSocket', `<small>${esc(S.chars[x.id].name)}</small>`)).join('')}</div>` : ''}`];
  },
  newOrbs(s) {
    const under = ui.stack[ui.stack.indexOf(s) - 1], lv = s.lv || 1, count = n => loose().filter(o => S.orbs[o].n === n).length;
    return ['New mistara', `<p class="dim">${under?.type === 'socket' ? 'Tap one to put it in the slot.' : 'Tap one to put it in the bag. Tap again for another.'}</p><div class="row spread"><span>Level</span>${stepper('newLevel', lv, {})}</div>
      ${[['Magic', 'magic'], ['Linked', 'link'], ['Summons', 'summon']].map(([title, g]) => `<h3>${title}</h3><div class="chips orbs">${orbKinds().filter(n => orbGroup(n) === g).map(n => `<button type="button" class="chip" data-act="makeOrb" data-n="${n}">${orb(n)}${n}${orbMax(n) < lv ? ` <small>max ${orbMax(n)}</small>` : ''}${count(n) ? ` <small>×${count(n)}</small>` : ''}</button>`).join('')}</div>`).join('')}
      <div class="row">${btn('close', 'Done', {}, 'gold wide')}</div>`];
  },
};
/** The Magic tab in a hero's pop-up. */
function magicTab(id) {
  const list = worn(id), text = x => `<div class="thing"><span class="main">${x[0]}<span class="info"><strong>${esc(x[1])}</strong><span class="desc">${x[2]}</span></span></span><span class="side"><b>${x[3]} MP</b></span></div>`;
  const spells = [...magicOf(id).map(x => text([orb(x.line), x.name, `${esc(x.text)}${x.power ? ` <b>+${x.power}</b>` : ''}`, x.mp])), ...summonsOf(id).map(n => text([summonImg(n), n, `${esc(SUMMONS[n].text)} <b>+${SUMMONS[n].power}</b>`, SUMMONS[n].mp]))];
  return `<h3>Mistara in the slots</h3>${list.map(x => `<div class="row spread learn"><button type="button" class="orb-name" data-act="orb" data-o="${x.o}">${orbBall(x.o, 'mid')}<span><b>${x.n}</b><small>${esc(orbText(x.n, x.lv))}</small></span></button>${stepper('orbLevel', x.lv, { o: x.o })}</div>`).join('') || '<p class="empty">No mistara in the slots yet.</p>'}
    <div class="row">${btn('heroTab', list.length ? 'Change mistara' : 'Put some in', { v: 'gear' }, 'green wide')}</div>
    <h3>Magic to use</h3><div class="list">${spells.join('') || '<p class="empty">No magic yet.</p>'}</div>
    <div class="row">${btn('teach', 'Enemy skills', { id }, 'wide')}</div>`;
}

/* ---------- Buttons ---------- */
const orbActs = {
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
    open('confirm', { title: `Throw away ${x.n}?`, text: `This level ${x.lv} mistara will be gone.`, yes: 'Throw it away', run: () => change(() => { moveOrb(d.o); delete S.orbs[d.o]; ui.stack = []; }) });
  },
  socket: d => open('socket', { id: d.id, slot: d.slot, i: +d.i }),
  setSocket(d) { const s = current(); change(() => { moveOrb(d.o, s.id, s.slot, s.i); ui.stack.pop(); }); play('magic'); },
  newOrbs: () => open('newOrbs'),
  newLevel(d) { const s = current(); s.lv = clamp((s.lv || 1) + +d.d, 1, 5); render(); },
  makeOrb(d) {
    const s = current(), under = ui.stack.at(-2), into = under?.type === 'socket' && under;
    let o;
    change(() => { o = newOrb(S, d.n, s.lv || 1); if (into) { moveOrb(o, into.id, into.slot, into.i); ui.stack.length -= 2; } });
    play('buy'); toast(`${d.n} level ${S.orbs[o].lv} ${into ? 'is in the slot' : 'is in the bag'}!`);
  },
};

'use strict';
/* Battles: turns, choosing an action and a target, typing in the real dice roll, and showing the math.
   Someone in a battle is named by a key: "fighter|tifa" for a hero, "foe|3" for an enemy.
   Attacks roll to hit first, then roll for damage. ui.action holds the move being made. Nothing in the saved game changes until it lands. */
const BOSS_PROOF = ['Sleep', 'Stun', 'Frog'];

function who(key) {
  const [type, id] = (key || '|').split('|');
  if (type === 'fighter') {
    const c = S.chars[id];
    return { key, hero: true, id, ref: c, name: c.name, max: maxHp(id), color: HERO[id], pic: cls => heroImg(id, cls) };
  }
  const f = foe(id);
  return f && { key, hero: false, id, ref: f, e: foes[f.name], name: f.label, max: f.max, color: '#ff97a2', pic: cls => foeImg(f, cls) };
}
const owner = name => name + (name.endsWith('s') ? "'" : "'s");
const heroKeys = () => active().map(id => `fighter|${id}`);
const foeKeys = () => S.foes.map(f => `foe|${f.uid}`);
const upright = key => who(key)?.ref.hp > 0;
const raging = w => !w.hero && w.e.boss && w.ref.hp > 0 && w.ref.hp <= w.max / 2;
const allDown = () => S.foes.length > 0 && S.foes.every(f => f.hp <= 0);

/* ---------- Turns: heroes first, then enemies ---------- */
const order_ = () => [...heroKeys(), ...foeKeys()];
function turnKey() {
  const list = order_();
  return list.includes(S.turn.key) && upright(S.turn.key) ? S.turn.key : list.find(upright);
}
function nextTurn() {
  const list = order_(), from = S.turn.key ?? turnKey(), at = Math.max(0, list.indexOf(from));
  S.turn.news = []; S.turn.ticks = {}; S.turn.acts = 0;
  if (list.includes(from) && upright(from)) closeTurn(who(from));
  for (let i = 1; i <= list.length * 12; i++) { // skipped turns can go around the table more than once
    const key = list[(at + i) % list.length];
    if (allDown() || !heroKeys().some(upright)) break;
    if ((at + i) % list.length === 0) S.turn.round++;
    if (!upright(key)) continue;
    S.turn.key = key;
    if (openTurn(who(key))) return;
    if (upright(key)) closeTurn(who(key));
  }
}
/** The start of a turn: Regrow, Poison, then Stun and Sleep. Says if this fighter can move. What happened goes in S.turn.news. */
function openTurn(w) {
  const r = w.ref, say = t => S.turn.news.push(t), has = s => r.status.includes(s), count = s => { r.turns = { ...r.turns, [s]: turnsLeft(r, s) - 1 }; if (r.turns[s] < 1) endStatus(r, s); };
  const hp = by => { const was = r.hp; r.hp = by < 0 ? Math.max(0, was + by) : Math.max(was, Math.min(w.max, was + by)); S.turn.ticks[w.key] = (S.turn.ticks[w.key] || 0) + r.hp - was; return Math.abs(r.hp - was); };
  if (r.regrow) { const n = hp(10); r.regrow--; say(`Regrow heals ${w.name}: +${n} HP.`); }
  if (has('Poison')) {
    say(`Poison hurts ${w.name}: -${hp(-poisonHurt(w))} HP.`); count('Poison');
    if (!r.hp) { r.status = []; say(`${w.name} is knocked out!`); return false; }
    if (!has('Poison')) say(`${owner(w.name)} Poison is gone.`);
  }
  if (has('Stun')) { count('Stun'); say(`${w.name} is Stunned and skips a turn.`); return false; }
  if (has('Sleep')) { count('Sleep'); say(`${w.name} is asleep and skips a turn.${has('Sleep') ? '' : ' Next turn: awake!'}`); return false; }
  return true;
}
/** The end of a turn: Blind, Silence and Frog have one turn less to go. */
function closeTurn(w) {
  for (const s of ['Blind', 'Silence', 'Frog']) if (w.ref.status.includes(s)) {
    const n = turnsLeft(w.ref, s) - 1;
    if (n > 0) w.ref.turns = { ...w.ref.turns, [s]: n }; else { endStatus(w.ref, s); S.turn.news.push(`${owner(w.name)} ${s} is gone.`); }
  }
}
/** Called when a move is over. Moves made out of turn (like a boss striking back) don't move the turn on. */
function endAction(a, wasTurn) {
  const w = who(a.actor);
  w.ref.boosts = w.ref.boosts.filter(b => b.keep);
  if (a.boost) w.ref.boosts.push(a.boost);
  S.turn.ticks = {};
  if (a.actor !== wasTurn) return;
  S.turn.key = a.actor;
  if (raging(w) && !S.turn.acts) S.turn.acts = 1; else nextTurn();
}
const poisonHurt = w => w.hero && S.foes.some(f => foes[f.name].level >= 8) ? 6 : 3;

/* ---------- Turning a line from the data files into a move ---------- */
function moveFrom(actor, [name, kind, element, text]) {
  const a = { actor, name, text, element, aim: 'enemy', kind: kind.toLowerCase(), power: 0, hits: 1, count: 1 };
  const fixed = text.match(/Always (\d+) damage/), drop = text.match(/drops to (\d+) HP/), heals = text.match(/Heals (?:itself )?(or a friend )?(\d+) HP/);
  if (fixed) return { ...a, kind: 'fixed', power: +fixed[1] };
  if (drop) return { ...a, kind: 'fixed', element: '', dropTo: +drop[1] };
  if (!kind) return heals ? { ...a, kind: 'fixed', heal: true, power: +heals[2], aim: heals[1] ? 'friend' : 'self' }
    : { ...a, kind: 'note', aim: 'none', boost: { name, text } };
  a.bonus = +(text.match(/([+-]\d+)(?= damage|, then| to everyone)/)?.[1] || 0);
  a.all = /everyone/i.test(text);
  a.count = /2 people/.test(text) ? 2 : 1;
  a.hits = /twice/.test(text) ? 2 : +(text.match(/(\d) times/)?.[1] || 1);
  a.half = /half damage/.test(text);
  a.drain = /half the damage/.test(text);
  a.status = Object.keys(STATUS).find(s => text.includes(`Even roll: ${s}`));
  return a;
}
function spellFrom(actor, x) {
  const a = { actor, name: x.name, line: x.kind === 'skill' ? '' : x.line, tier: x.tier, text: x.text || '', mp: x.mp, power: x.power || 0, hits: 1, count: 1, element: x.line in ELEMENT ? x.line : '', aim: 'enemy', kind: 'mag' };
  if (x.kind === 'cure') Object.assign(a, { kind: 'cure', aim: 'friend' });
  if (x.kind === 'heal') Object.assign(a, { kind: 'use', aim: 'friend', use: { cure: x.name === 'Heal' ? 'one' : 'all' }, all: /WHOLE/.test(x.text) });
  if (x.line === 'Regrow') Object.assign(a, { kind: 'use', aim: 'friend', use: { regrow: 3 } });
  if (x.line === 'Resurrect') Object.assign(a, { kind: 'use', aim: 'down', use: { revive: 'half' } });
  return a;
}
function summonFrom(actor, n) {
  const x = SUMMONS[n];
  return { actor, name: n, summon: n, text: x.text, mp: x.mp, power: x.power, element: x.element, status: x.status, wakes: x.wakes, hits: 1, count: 1, aim: 'enemy', all: true, kind: 'mag' };
}
function itemFrom(actor, n) {
  const x = byName[n], t = x.text, a = { actor, name: n, item: n, text: t, element: '', power: 0, hits: 1, count: 1, aim: 'enemy' };
  const hit = t.match(/(\d+) (?:([A-Z]+) )?damage to (one|every) enemy/), trick = t.match(/(One|EVERY) enemy gets (\w+)/);
  if (hit) return { ...a, kind: 'fixed', power: +hit[1], element: Object.keys(ELEMENT).find(e => e.toUpperCase() === hit[2]) || '', all: hit[3] === 'every', drainFlat: +(t.match(/you heal (\d+)/)?.[1] || 0) };
  if (/HP in half/.test(t)) return { ...a, kind: 'fixed', halve: true };
  if (trick) return { ...a, kind: 'trick', status: trick[2], all: trick[1] === 'EVERY' };
  if (x.use) return { ...a, kind: 'use', use: x.use, all: x.use.party, aim: x.use.revive ? 'down' : 'friend' };
  return { ...a, kind: 'note', aim: 'none', boost: { name: n, text: t, keep: true } };
}

/* ---------- Making a move ---------- */
function choices(a) {
  const mine = who(a.actor).hero ? heroKeys() : foeKeys(), theirs = who(a.actor).hero ? foeKeys() : heroKeys();
  if (a.aim === 'enemy') return theirs.filter(upright);
  if (a.aim === 'down') return mine.filter(k => !upright(k));
  if (a.aim === 'self') return [a.actor];
  // Healing hurts some bosses, so they can be picked too
  const haunted = !a.all && (a.kind === 'cure' || a.use?.hp) ? theirs.filter(k => upright(k) && who(k).e?.weak === 'Healing!') : [];
  return [...mine.filter(upright), ...haunted];
}
function begin(a) {
  if (a.mp > who(a.actor).ref.mp) { play('no'); return toast(`${a.name} needs ${a.mp} MP`); }
  a.options = a.aim === 'none' ? [] : choices(a);
  if (a.aim !== 'none' && !a.options.length) { play('no'); return toast(a.aim === 'down' ? 'Nobody is knocked out' : 'Nobody to pick'); }
  a.targets = [];
  a.adj = 0; a.by = 1; a.hit = 1; a.statusOn = true;
  ui.stack = [];
  ui.action = a;
  a.count = Math.min(a.count, a.options.length);
  if (a.aim === 'none') return announce(a);
  if (a.all || a.aim === 'self' || (a.options.length === 1 && a.aim !== 'friend')) { a.targets = a.options; return announce(a); }
  play('tap');
  render();
}
/** Targets are known: shout the move's name, then ask for the dice (or go straight to the result). */
function announce(a) {
  const w = who(a.actor);
  if (a.kind === 'sense') {
    const id = who(a.targets[0]).id, wasTurn = turnKey();
    ui.action = null;
    change(() => { const f = foe(id); f.sense = Math.min(3, f.sense + 1); endAction(a, wasTurn); ui.stack = [{ type: 'sense', id }]; });
    $('#sheet').scrollTop = 0;
    return play('sense');
  }
  if (a.kind === 'note') return finish(a, () => {}, a.item ? 'magic' : 'sense');
  if (a.kind === 'use') {
    if (a.use.cure === 'one' && !a.pickStatus) {
      const has = who(a.targets[0]).ref.status;
      if (has.length > 1 && a.targets.length === 1) { ui.stack = [{ type: 'whichStatus' }]; return render(); }
    }
    return finish(a, () => a.targets.forEach(k => useOn(a, who(k))), 'heal');
  }
  if (a.name !== 'Attack') {
    play(a.kind === 'cure' ? 'heal' : 'magic');
    banner({ title: `${a.name}!`, sub: a.item ? `${w.name} uses it` : `${owner(w.name)} ${a.summon ? 'summon' : 'move'}`, color: moveColor(a), art: a.summon ? summonImg(a.summon, 'huge') : a.item ? thingImg(a.item).replace('icon', 'big') : w.pic('big jump'), fx: a.element || (a.kind === 'cure' ? 'rise' : 'burst'), time: 1500 });
  }
  a.roll = null;
  if (rollsToHit(a)) { ui.stack = [{ type: 'toHit', digits: '' }]; render(); $('#sheet').scrollTop = 0; } else askDamage(a);
}
/** Healing, items, tricks and summons always work, and so does the one boss move that "can't miss". */
const rollsToHit = a => ['phy', 'mag', 'fixed'].includes(a.kind) && !a.item && !a.summon && !a.heal && a.dropTo === undefined;
function askDamage(a) {
  ui.stack = [{ type: a.kind === 'fixed' ? 'math' : 'roll', digits: '' }];
  a.fresh = true;
  render();
  $('#sheet').scrollTop = 0;
}
const moveColor = a => SUMMONS[a.summon]?.color || ELEMENT[a.element] || (a.kind === 'cure' || a.kind === 'use' || a.heal ? '#4be38a' : who(a.actor).hero ? '#ffd23f' : '#ff4f5e');

function useOn(a, t) {
  const u = a.use, c = t.ref;
  if (!t.hero) { c.hp = Math.max(0, c.hp - 2 * (u.hp === 'all' ? 50 : u.hp)); return; }
  if (u.regrow) c.regrow = u.regrow;
  else if (u.revive === 'half') c.hp = Math.max(1, Math.floor(t.max / 2));
  else if (u.cure === 'one') c.status = c.status.filter(s => s !== (a.pickStatus || c.status[0]));
  else applyUse(u, t.id);
}
function pay(a) {
  if (a.hit > 1) return;
  if (a.mp) who(a.actor).ref.mp -= a.mp;
  if (a.item) addBag(a.item, -1);
  if (a.summon) { const { alls } = who(a.actor).ref; alls[a.summon] = (alls[a.summon] || 0) + 1; }
  if (a.useAll) { const { alls } = who(a.actor).ref; alls[a.line] = (alls[a.line] || 0) + 1; }
}
/** Moves with no dice and no math: they happen right away with a big announcement. */
function finish(a, fn, sound) {
  const before = Object.fromEntries(order_().map(k => [k, who(k).ref.hp])), wasTurn = turnKey(), won = allDown();
  ui.action = null; ui.stack = [];
  change(() => { pay(a); fn(); endAction(a, wasTurn); });
  play(sound);
  const only = a.targets.length === 1 && a.targets[0] !== a.actor ? ` on ${who(a.targets[0]).name}` : '';
  banner({ title: `${a.name}!`, sub: a.kind === 'note' ? a.text : `${who(a.actor).name} uses it${only}`, color: moveColor(a), art: a.item ? thingImg(a.item).replace('icon', 'big') : who(a.actor).pic('big jump'), fx: a.kind === 'use' ? 'rise' : 'burst', time: a.kind === 'note' ? 2600 : 1700 });
  const { ticks } = S.turn;
  setTimeout(() => showChanges(before, won, ticks), 1000);
}
/** Shows who lost or gained HP. Poison and Regrow from the start of a turn come as a number of their own. */
function showChanges(before, won, ticks = {}) {
  for (const k in before) {
    const tick = ticks[k] || 0, diff = (who(k)?.ref.hp ?? before[k]) - before[k] - tick;
    if (diff) float(k, signed(diff), diff < 0 ? 'red' : 'green');
    if (tick) setTimeout(() => float(k, signed(tick), tick < 0 ? 'red' : 'green'), diff ? 900 : 0);
  }
  if (!won && allDown()) victory();
}
function victory() {
  setTimeout(() => { if (!S.music || !S.volume) play('win'); banner({ title: 'Victory!', sub: 'Great job, team!', fx: 'burst' }); }, 700);
}

/* ---------- The math ---------- */
/** What armor does to an element: 'absorb', 'none', 'half' or nothing. */
function armorTrick(text, element) {
  if (!text || !element) return '';
  if (text.includes('all elements')) return 'half';
  if (!text.includes(element)) return '';
  return text.startsWith('Absorbs') ? 'absorb' : text.startsWith('Half') ? 'half' : 'none';
}
/** The best protection a hero has from an element, and where it comes from: their armor or a linked Elemental in it. */
function guard(t, element) {
  const linked = element && Math.max(0, ...elementLinks(t.id, 'armor').filter(l => energyOf(l.line) === element).map(l => l.lv));
  const all = [[armorTrick(byName[t.ref.armor]?.text, element), t.ref.armor], [linked > 1 ? 'absorb' : linked ? 'half' : '', `Elemental ${element}`]];
  return ['absorb', 'none', 'half'].map(k => all.find(x => x[0] === k)).find(Boolean) || ['', ''];
}
function work(a) {
  const w = who(a.actor), magic = a.kind !== 'phy', atk = magic ? 1 : 0, start = [];
  if (a.kind === 'phy' || a.kind === 'mag' || a.kind === 'cure') {
    start.push(['Dice', a.roll, 'dice']);
    if (w.hero) {
      const gear = byName[w.ref.weapon];
      start.push([MODS[atk], base(w.id).mods[atk] + w.ref.addMods[atk]]);
      if (gear) start.push([gear.name, magic ? gear.mag : gear.phy]);
    } else start.push([MODS[atk], w.e.mods[atk]]);
    if (a.elemental) start.push([`${a.element} (MAG ATK)`, mods(w.id)[1]]);
    if (a.power) start.push([a.name, a.power]);
    if (a.bonus) start.push([a.name, a.bonus]);
  } else if (a.power) start.push([a.name, a.power]);
  const attack = start.reduce((n, r) => n + r[1], 0);

  const targets = a.targets.map(k => {
    const t = who(k), minus = [], times = [];
    let heal = a.kind === 'cure' || a.heal, n = attack;
    if (a.kind === 'phy' || a.kind === 'mag') {
      const i = atk + 2;
      if (t.hero) {
        minus.push([MODS[i], base(t.id).mods[i] + t.ref.addMods[i]]);
        const gear = byName[t.ref.armor];
        if (gear) minus.push([gear.name, i === 2 ? gear.phy : gear.mag]);
      } else minus.push([MODS[i], t.e.mods[i]]);
      n = Math.max(1, n - minus.reduce((x, r) => x + r[1], 0));
    }
    if (a.halve) n = t.e?.boss ? 0 : Math.floor(t.ref.hp / 2);
    if (a.dropTo !== undefined) n = Math.max(0, t.ref.hp - a.dropTo);
    if (heal && !t.hero && w.hero) { heal = false; times.push(['Healing hurts it!', 2]); }
    if (a.element && !t.hero) {
      if (t.e.weak === a.element) times.push([`Weak to ${a.element}!`, 2]);
      if (t.e.strong === a.element) times.push([`Strong against ${a.element}`, .5]);
    }
    if (a.half) times.push([a.name, .5]);
    if (a.kind === 'phy' && w.ref.status.includes('Blind')) times.push(['Blind', .5]);
    if (a.kind === 'phy' && w.ref.status.includes('Frog')) times.push(['Frog', .5]);
    const [trick, from] = t.hero ? guard(t, a.element) : ['', ''];
    if (trick === 'half') times.push([from, .5]);
    if (a.by !== 1) times.push(['You changed it', a.by]);
    for (const [, by] of times) n = by < 1 ? Math.max(1, Math.floor(n * by)) : n * by;
    if (trick === 'none') { n = 0; times.push([`${from} blocks it!`, 0]); }
    if (trick === 'absorb') { heal = true; times.push([`${from} soaks it up!`, 1]); }
    n = Math.max(0, n + a.adj);
    const proof = !t.hero && t.e.boss && BOSS_PROOF.includes(a.status) || (t.ref.boosts || []).some(b => b.name === 'Vaccine');
    return { t, minus, times, heal, total: n, status: a.status && a.roll % 2 === 0 ? a.status : '', proof };
  });
  return { start, attack, targets };
}
/** The math has been shown and Next was pressed. */
function land(a) {
  const { targets } = work(a), before = Object.fromEntries(order_().map(k => [k, who(k).ref.hp])), wasTurn = turnKey(), won = allDown();
  let more = false;
  ui.stack = [];
  ui.action = null;
  change(() => {
    pay(a);
    const w = who(a.actor);
    let dealt = 0;
    for (const { t, heal, total, status, proof } of targets) {
      const c = t.ref;
      if (a.kind !== 'trick') {
        if (heal) c.hp = Math.max(c.hp, Math.min(t.max, c.hp + total));
        else {
          dealt += Math.min(c.hp, total);
          c.hp = Math.max(0, c.hp - total);
          if (total) c.status = c.status.filter(s => s !== 'Sleep'); // a hit wakes you up
        }
      }
      if (status && a.statusOn && !proof && c.hp > 0) giveStatus(c, status);
      if (c.hp <= 0) c.status = [];
    }
    if (a.wakes) for (const k of heroKeys()) if (!upright(k)) who(k).ref.hp = Math.max(1, Math.floor(who(k).max / 2));
    const back = a.drain ? Math.floor(dealt / 2) : a.drainFlat || 0;
    if (back) w.ref.hp = Math.max(w.ref.hp, Math.min(w.max, w.ref.hp + back));
    more = a.hit < a.hits && a.targets.some(upright);
    if (!more) endAction(a, wasTurn);
  });
  const healed = targets.every(x => x.heal), works = targets.some(x => x.status && !x.proof) && a.statusOn;
  play(healed ? 'heal' : a.kind === 'trick' && !works ? 'no' : 'hurt');
  if (a.element && !a.summon && !calm.matches) {
    const box = document.createElement('div');
    box.className = 'sparks';
    $('#fx').append(box);
    sparks(box, a.element, ELEMENT[a.element]);
    setTimeout(() => box.remove(), 1900);
  }
  showChanges(before, won, more ? {} : S.turn.ticks);
  if (a.kind === 'trick') toast(works ? `It worked! ${a.status}!` : 'It didn\'t work!');
  else if (targets.every(x => !x.total)) toast('No damage!');
  if (!more) return;
  setTimeout(() => {
    if (ui.stack.length || ui.action || !who(a.actor) || !a.targets.some(upright)) return; // the battle may be gone by now
    ui.action = { ...a, hit: a.hit + 1, roll: null, adj: 0, by: 1, statusOn: true, targets: a.targets.filter(upright) };
    ui.stack = [{ type: 'roll', digits: '' }];
    render();
  }, 1200);
}

/* ---------- Screen ---------- */
function battleScreen() {
  const now = S.foes.length && !allDown() ? turnKey() : '', a = ui.action, aiming = a && !ui.stack.length;
  const cls = k => `${k === now ? ' turn' : ''}${aiming ? a.options.includes(k) ? ' can' : ' faded' : ''}${aiming && a.targets.includes(k) ? ' picked' : ''}`;
  const tap = k => `data-act="${aiming ? 'aim' : 'act'}" data-key="${k}" data-fx="${k}"`;
  const point = k => (aiming ? a.options.includes(k) : k === now) ? '<span class="pointer">▼</span>' : '';
  const extras = r => statusTags(r) + (r.regrow ? `<span class="tag" style="--c:#b6e05c">Regrow ${r.regrow}</span>` : '') + (r.boosts || []).map(b => `<span class="tag" style="--c:#fff">${esc(b.name)}</span>`).join('');
  return `${turnBar(now, aiming && a)}
    <section class="scene win" style="background-image:url(${scene(S.scene, true)})">
      ${S.foes.length ? `<div class="foes n${Math.min(S.foes.length, 4)}">${S.foes.map(f => {
        const e = foes[f.name], k = `foe|${f.uid}`, rage = raging(who(k)), known = f.sense > 0 || ui.gm;
        return `<button type="button" class="foe${e.boss ? ' boss' : ''}${f.hp <= 0 ? ' down' : ''}${rage ? ' rage' : ''}${cls(k)}" ${tap(k)}>
          ${point(k)}${rage ? '<span class="tag" style="--c:#ff4f5e">Rage!</span>' : ''}${foeImg(f)}<strong>${esc(f.label)}</strong>
          ${bar('foe' + f.uid, 'hp', f.hp, f.max, known)}${known ? `<span class="weak">${weakTags(e)}</span>` : ''}${extras(f)}</button>`;
      }).join('')}</div>` : `<div class="calm"><p>All is quiet...</p>${btn('pickFoes', 'Start a battle', {}, 'gold')}${btn('chestRoll', 'Roll the dice', { why: 'any' })}${btn('places', 'Pick a background')}</div>`}
      ${allDown() ? `<div class="won win"><h2>You win!</h2><div class="prizes"><button type="button" class="btn" data-act="num" data-key="loot">${gilTag('+' + loot())}</button><button type="button" class="btn" data-act="num" data-key="winexp">+${expWin()} exp</button></div>
        <div class="found">${dropList().map(([n, q]) => `<span${/lixir|Source/.test(n) ? ' class="rare"' : ''}>${thingImg(n)}${esc(n)}${q > 1 ? ` ×${q}` : ''}</span>`).join('') || '<p>No treasure this time.</p>'}</div>
        ${btn('collect', 'Take it all!', {}, 'gold')}${btn('rollAgain', 'Different treasure', {}, 'small')}</div>` : ''}
    </section>
    <div class="line-up">${active().map(id => {
      const c = S.chars[id], k = `fighter|${id}`;
      return `<button type="button" class="win fighter${cls(k)}" style="--c:${HERO[id]}" ${tap(k)}>
        ${point(k)}${heroImg(id)}<strong>${esc(c.name)}</strong>${bar('hp' + id, 'hp', c.hp, maxHp(id), 1)}${bar('mp' + id, 'mp', c.mp, maxMp(id), 1)}${allLines(id).length ? `<span class="tag" style="--c:#a9bcff">All ×${allLines(id).reduce((n, l) => n + allLeft(id, l), 0)}</span>` : ''}${extras(c)}</button>`;
    }).join('')}</div>
    ${S.foes.length ? `<div class="row">${btn('tools', ui.tools ? 'Hide options' : 'Options', {}, 'small')}${btn('places', 'Background', {}, 'small')}${btn('cancelBattle', 'Cancel battle', {}, 'small')}</div>` : ''}
    ${ui.tools && S.foes.length ? `<div class="row">${btn('pickFoes', '+ Enemy')}${btn('endBattle', 'End battle', {}, 'red')}
      <label class="check"><input type="checkbox" data-change="gm" ${ui.gm ? 'checked' : ''}> Show enemy secrets</label></div>` : ''}`;
}
const hasAll = a => a.line && !a.all && allsFor(who(a.actor).id, a.line, a.tier).length > 0;
function turnBar(now, aiming) {
  if (!now) return '';
  if (aiming) {
    const left = aiming.count - aiming.targets.length;
    return `<section class="win turnbar aim"><p><strong>${esc(aiming.name)}</strong><span>${left > 1 ? `Pick ${left} targets!` : 'Pick a target!'}</span></p>${hasAll(aiming) ? btn('castAll', `Everyone!<br><small>All ×${allLeft(who(aiming.actor).id, aiming.line, aiming.tier)}</small>`, {}, `gold${allLeft(who(aiming.actor).id, aiming.line, aiming.tier) ? '' : ' off'}`) : ''}${btn('cancel', 'Cancel')}</section>`;
  }
  const w = who(now), hints = w.ref.status.map(s => `${s}: ${STATUS[s][1]}`);
  return `<section class="win turnbar" style="--c:${w.color}">
    <div class="queue">${order_().filter(upright).map(k => `<button type="button" class="${k === now ? 'now' : ''}" data-act="setTurn" data-key="${k}" aria-label="Make it ${esc(who(k).name)}'s turn">${who(k).pic()}</button>`).join('')}<small>Round ${S.turn.round}</small></div>
    <div class="now-row"><p><strong>${esc(owner(w.name))} turn</strong>${S.turn.acts ? '<span>Rage! One more move.</span>' : ''}${hints.map(h => `<span>${esc(h)}</span>`).join('')}</p>
      ${btn('act', 'Go!', { key: now }, 'gold')}${btn('skip', 'Next turn')}</div>
    ${(S.turn.news || []).length ? `<div class="news" role="status">${S.turn.news.map(t => `<p>${esc(t)}</p>`).join('')}</div>` : ''}</section>`;
}

/* ---------- Pop-ups ---------- */
const tile = (act, label, pic, args, off) => btn(act, `${pic}<span>${label}</span>`, args, `tile${off ? ' off' : ''}`);
const versus = a => `<div class="versus"><span>${who(a.actor).pic()}<b>${esc(who(a.actor).name)}</b></span><i>▶</i><span class="them">${a.targets.map(k => `<span>${who(k).pic()}<b>${esc(who(k).name)}</b></span>`).join('')}</span></div>`;
const reminders = a => [...new Set([a.actor, ...a.targets])].flatMap(k => (who(k).ref.boosts || []).map(b => `<p class="remind"><b>${esc(who(k).name)} used ${esc(b.name)}:</b> ${esc(b.text)}</p>`)).join('');
const sign = (n, lead) => `<i class="op">${(lead ? n < 0 : true) ? (n < 0 ? '-' : '+') : ''}</i>`;
const box_ = (label, n, kind = '') => `<span class="num ${kind}"><b>${n}</b><small>${esc(label)}</small></span>`;

const battleSheets = {
  act(s) {
    const w = who(s.key), key = s.key, moves = w.hero ? [] : w.e.moves.map((m, i) => [m, i]);
    const edit = `<div class="row edit-row">${btn('edit', 'Edit', { key }, 'small')}</div>`;
    if (w.ref.hp <= 0) return [w.name, `<p class="empty">Knocked out!</p>${edit}`];
    const count = kind => moves.filter(([m]) => m[1] === kind).length;
    return [w.name, `<div class="hero-head" style="--c:${w.color}"><span class="stage">${w.pic('bob')}</span>${statusTags(w.ref)}</div>
      <div class="tiles">${w.hero
        ? tile('attack', `Attack ${elementsIn(w.id, 'weapon').map(orb).join('')}`, byName[w.ref.weapon] ? thingImg(w.ref.weapon) : img(GEAR_ICON[w.id], HERO[w.id], '#fff'), { key }) + tile('list', 'Magic', img('star', '#b06bff'), { key, t: 'magic' }) + tile('list', 'Item', thingImg('Potion'), { key, t: 'items' }) + tile('senseGo', 'Sense', img('gem', '#57c7ff'), { key }) + (summonsOf(w.id).length ? tile('list', 'Summon', summonImg(summonsOf(w.id).at(-1)), { key, t: 'summons' }) : '')
        : tile('list', 'Attack', img('sword', '#fff'), { key, t: 'moves', k: 'PHY' }) + tile('list', 'Magic', img('star', '#b06bff'), { key, t: 'moves', k: 'MAG' }) + (count('') ? tile('list', 'Special', img('gem', '#ff7ab8'), { key, t: 'moves', k: '' }) : '')}</div>${edit}`];
  },
  magic(s) {
    const w = who(s.key), list = magicOf(w.id);
    return ['Magic', `<p class="dim">${w.ref.mp} MP left</p><div class="list">${list.map((x, i) => `<button type="button" class="thing ${x.mp > w.ref.mp ? 'poor' : ''}" data-act="castGo" data-key="${s.key}" data-i="${i}">
      <span class="main">${orb(x.line)}<span class="info"><strong>${esc(x.name)}</strong><span class="desc">${esc(x.text)}${x.power ? ` <b>+${x.power}</b>` : ''}</span></span></span><span class="side"><b>${x.mp} MP</b>${x.kind !== 'skill' && allsFor(w.id, x.line, x.tier).length ? `<small>All ×${allLeft(w.id, x.line, x.tier)}</small>` : ''}</span></button>`).join('') || '<p class="empty">No magic yet. Put a mistara in a slot on the Party page.</p>'}</div>`];
  },
  summons(s) {
    const w = who(s.key);
    return ['Summon', `<p class="dim">${w.ref.mp} MP left</p><div class="list">${summonsOf(w.id).map(n => { const x = SUMMONS[n], left = callsLeft(w.id, n); return `<button type="button" class="thing ${x.mp > w.ref.mp || !left ? 'poor' : ''}" data-act="summonGo" data-key="${s.key}" data-n="${n}">
      <span class="main">${summonImg(n)}<span class="info"><strong>${n}</strong><span class="desc">${esc(x.text)} <b>+${x.power}</b></span></span></span><span class="side"><b>${x.mp} MP</b><small>${left} left</small></span></button>`; }).join('')}</div>`];
  },
  items(s) {
    const [chips, names] = filtered('fight', 'item', sortThings(Object.keys(S.bag).filter(n => byName[n]?.cat === 'item')));
    return ['Items', `${chips}<div class="list">${names.map(n => `<button type="button" class="thing" data-act="itemGo" data-key="${s.key}" data-n="${esc(n)}">
      <span class="main">${thingImg(n)}<span class="info"><strong>${esc(n)}</strong><span class="desc">${thingText(n)}</span></span></span><span class="side"><b class="qty">×${have(n)}</b></span></button>`).join('') || '<p class="empty">No items in the bag.</p>'}</div>`];
  },
  moves(s) {
    const w = who(s.key), plain = { PHY: ['Plain hit', 'PHY', '', 'A simple attack.'], MAG: ['Plain magic', 'MAG', '', 'A simple blast of magic.'] }[s.k];
    const row = (m, i) => `<button type="button" class="move" data-act="moveGo" data-key="${s.key}" data-i="${i}" data-k="${s.k}"><b>${esc(m[0])}</b><small>${m[2] || ''}</small><span>${esc(m[3])}</span></button>`;
    return [{ PHY: 'Attack', MAG: 'Magic', '': 'Special' }[s.k], w.e.moves.map((m, i) => m[1] === s.k ? row(m, i) : '').join('') + (plain ? row(plain, -1) : '')];
  },
  toHit(s) {
    const a = ui.action;
    return [a.name, `${versus(a)}
      <div class="dice-box"><span class="dice${s.digits ? ' set' : ''}">${s.digits || '?'}</span><p>Roll to hit!</p></div>
      <div class="row">${btn('dice', 'Roll the dice for me', {}, 'wide')}</div>
      <div class="row need">${s.change ? `<span>Hits on</span>${stepper('hitOn', S.hitOn, {})}<span>or more</span>` : `<span>Hits on <b>${S.hitOn}</b> or more</span>${btn('hitChange', 'Change', {}, 'small')}`}</div>
      <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '←', 0].map(k => btn('key', k, { k }, 'key')).join('')}${btn('hitRolled', 'OK', {}, `key gold${s.digits ? '' : ' off'}`)}</div>${reminders(a)}`];
  },
  missed() {
    const a = ui.action;
    return [a.name, `${versus(a)}<div class="sum">${box_('Dice', a.hitRoll, 'dice')}</div>
      <p class="verdict">Miss!</p><p class="dim center">It needed ${S.hitOn} or more.${a.mp ? ` The ${a.mp} MP is still used up.` : ''}</p>
      <div class="row">${btn('hitAgain', 'Back')}${btn('missNext', 'Next', {}, 'gold wide')}</div>`];
  },
  whichElement: s => ['Attack with...', `<div class="chips">${elementsIn(who(s.key).id, 'weapon').map(e => btn('attackWith', `${orb(e)} ${e}`, { key: s.key, e })).join('')}</div>`],
  whichStatus() {
    const a = ui.action;
    return ['Fix which one?', `<div class="chips">${who(a.targets[0]).ref.status.map(s => btn('fixStatus', s, { s }, 'green')).join('')}</div>`];
  },
  roll(s) {
    const a = ui.action;
    return [a.name + (a.hits > 1 ? ` (${a.hit} of ${a.hits})` : ''), `${versus(a)}
      <div class="dice-box"><span class="dice${s.digits ? ' set' : ''}">${s.digits || '?'}</span><p>${a.kind === 'cure' ? 'Roll for healing!' : a.kind === 'trick' ? 'Roll the dice!' : `${a.hitRoll && a.hit === 1 ? '<b class="hit">Hit!</b><br>' : ''}Roll for damage!`}</p></div>
      <div class="row">${btn('dice', 'Roll the dice for me', {}, 'wide')}</div>
      <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '←', 0].map(k => btn('key', k, { k }, 'key')).join('')}${btn('rolled', 'OK', {}, `key gold${s.digits ? '' : ' off'}`)}</div>`];
  },
  dice(s) {
    const { sides, count } = diceSetup(), total = s.rolls && s.rolls.reduce((n, x) => n + x, 0);
    const radio = (name, v, now, label) => `<label class="radio"><input type="radio" name="${name}" value="${v}" data-change="dice" ${v === now ? 'checked' : ''} ${s.rolling ? 'disabled' : ''}>${label}</label>`;
    return [s.why ? CHEST_ROLLS[s.why].title : diceFor() === 'hit' ? 'Roll to hit!' : ui.action.kind === 'cure' ? 'Roll for healing!' : ui.action.kind === 'trick' ? 'Roll the dice!' : 'Roll for damage!', `
      <fieldset class="radios"><legend>Dice</legend>${radio('sides', 6, sides, 'D6')}${radio('sides', 20, sides, 'D20')}</fieldset>
      <fieldset class="radios"><legend>How many?</legend>${[1, 2, 3, 4].map(n => radio('count', n, count, n)).join('')}</fieldset>
      <div class="table n${count}">${[...Array(count)].map((_, i) => `<span class="die${total && !s.rolling && s.rolls[i] === sides ? ' best' : ''}">${dieFace(sides, total && !s.rolling ? s.rolls[i] : sides)}</span>`).join('')}</div>
      <p class="dice-total" aria-live="polite">${total && !s.rolling ? `${count > 1 ? `${s.rolls.join(' + ')} = ` : 'You rolled '}<b>${total}</b>${s.why ? CHEST_ROLLS[s.why].after(total) : ''}` : s.rolling ? 'Rolling...' : 'Ready?'}</p>
      <div class="row">${total && !s.rolling ? btn('throwDice', 'Roll again') + btn('useDice', s.why ? CHEST_ROLLS[s.why].use(total) : `Use ${total}`, {}, 'gold wide') : btn('throwDice', 'Roll!', {}, `gold wide${s.rolling ? ' off' : ''}`)}</div>`];
  },
  math() {
    const a = ui.action, m = work(a), one = m.targets.length === 1 && m.targets[0], fresh = a.fresh ? ' fresh' : '';
    a.fresh = false;
    if (a.kind === 'trick') return [a.name, `${versus(a)}<div class="sum">${box_('Dice', a.roll, 'dice')}</div>
      <p class="verdict">${a.roll % 2 ? 'Odd... it doesn\'t work.' : 'Even! It works!'}</p>${m.targets.filter(x => x.proof).map(x => `<p class="dim">${esc(x.t.name)} can't get ${a.status}.</p>`).join('')}<div class="row">${btn('reroll', 'Back')}${btn('land', 'Next', {}, 'gold wide')}</div>`];
    const plus = m.start.map(([l, n, k], i) => (i ? sign(n) : sign(n, 1)) + box_(l, Math.abs(n), k)).join('');
    const minus = x => x.minus.map(([l, n]) => `<i class="op">${n < 0 ? '+' : '-'}</i>${box_(`${one ? `${owner(x.t.name)} ` : ''}${l}`, Math.abs(n), 'def')}`).join('');
    const notes = x => x.times.map(([l, by]) => `<span class="times ${by > 1 ? 'up' : 'half'}">${esc(l)}${by === 2 ? ' ×2' : by === .5 ? ' half' : ''}</span>`).join('');
    const total = x => `<span class="total-num ${x.heal ? 'heal' : ''}"><b>${x.total}</b><small>${x.heal ? 'healing' : 'damage'}</small></span>`;
    const gets = x => x.status ? `<span class="times half">${x.proof ? `${esc(x.t.name)} can't get ${x.status}` : a.statusOn ? `Even roll! ${esc(x.t.name)} gets ${x.status}` : `${x.status} turned off`}</span>` : '';
    const odd = m.targets.find(x => /Changes|By head/.test(x.t.e?.weak || '') && a.element);
    return [a.name, `${versus(a)}
      ${one ? `<div class="sum${fresh}">${plus}${minus(one)}</div><div class="notes">${notes(one)}${gets(one)}</div><div class="answer${fresh}"><i class="op">=</i>${total(one)}</div>`
        : `<div class="sum${fresh}">${plus}${m.start.length > 1 ? `<i class="op">=</i>${box_('Attack', m.attack, 'dice')}` : ''}</div>
          ${m.targets.map(x => `<div class="each"><strong style="color:${x.t.color}">${esc(x.t.name)}</strong><div class="sum small-sum">${x.minus.length ? box_('Attack', m.attack) : ''}${minus(x)}<i class="op">=</i>${total(x)}</div>${notes(x)}${gets(x)}</div>`).join('')}`}
      ${a.actor.startsWith('foe') || a.wakes ? `<p class="remind">${esc(a.text)}</p>` : ''}${reminders(a)}${odd ? `<p class="remind">${esc(odd.t.name)}'s weakness moves around. Use "Change score" for double or half.</p>` : ''}
      ${a.tweak ? `<div class="row spread tweak">${btn('tweak', 'Half', { by: .5 }, a.by === .5 ? 'green' : '')}${btn('tweak', '×2', { by: 2 }, a.by === 2 ? 'green' : '')}${stepper('tweakAdd', signed(a.adj), {})}${a.status && a.roll % 2 === 0 ? btn('tweakStatus', a.status, {}, a.statusOn ? 'green' : '') : ''}</div>` : ''}
      <div class="row stick">${a.kind === 'fixed' ? '' : btn('reroll', 'Back')}${btn('tweakShow', 'Change score', {}, a.tweak ? 'off' : '')}${btn('land', 'Next', {}, 'gold wide')}</div>`];
  },
};

/* ---------- Pretend dice, for when the real ones are at home ---------- */
/** Every kind of roll remembers its own dice. A treasure box says what its roll is for in "why". */
const diceFor = () => current()?.why || (ui.stack.some(s => s.type === 'toHit') ? 'hit' : 'damage');
const diceSetup = () => S.dice[diceFor()];
const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const dieFace = (sides, n) => sides === 6
  ? `<svg viewBox="0 0 100 100" role="img" aria-label="${n}"><rect x="5" y="5" width="90" height="90" rx="16" fill="#120c30"/><rect x="9" y="9" width="82" height="82" rx="13" fill="#c3ccff"/><rect x="9" y="9" width="82" height="74" rx="13" fill="#fff"/>${PIPS[n].map(p => `<circle cx="${26 + p % 3 * 24}" cy="${23 + Math.floor(p / 3) * 23}" r="9" fill="#d0304a"/>`).join('')}</svg>`
  : `<svg viewBox="0 0 100 100" role="img" aria-label="${n}"><path d="M50 2 93 26V74L50 98 7 74V26Z" fill="#120c30"/><path d="M50 7 88 28 50 22 12 28Z" fill="#b99bff"/><path d="M50 22 12 28 21 68Z" fill="#8a5cf0"/><path d="M50 22 88 28 79 68Z" fill="#7444dd"/><path d="M12 28 21 68 12 72Z" fill="#6a3bd0"/><path d="M88 28 79 68 88 72Z" fill="#5a2dbb"/><path d="M12 72 21 68 50 93Z" fill="#5a2dbb"/><path d="M88 72 79 68 50 93Z" fill="#4a219f"/><path d="M21 68H79L50 93Z" fill="#6335c6"/><path d="M50 22 79 68H21Z" fill="#9a70fa"/><text x="50" y="62" text-anchor="middle" font-size="${n > 9 ? 25 : 29}" fill="#fff" stroke="#2a1266" stroke-width="5" paint-order="stroke">${n}</text></svg>`;
/** Tosses the dice across the table. The numbers are picked first; the tumbling is just for show. */
function tossDice(s, sides) {
  const dice = [...document.querySelectorAll('#sheet .die')], r = n => Math.random() * n;
  const last = dice.map((die, i) => {
    const time = calm.matches ? 0 : 900 + i * 260, side = i % 2 ? 1 : -1;
    if (time) die.animate([
      { transform: `translate(${side * 260}px, -190px) rotate(${side * -900}deg) scale(.6)`, easing: 'ease-in' },
      { transform: `translate(${side * 90}px, 0) rotate(${side * -480}deg)`, offset: .4, easing: 'ease-out' },
      { transform: `translate(${side * 45}px, -${50 + r(30)}px) rotate(${side * -270}deg)`, offset: .58, easing: 'ease-in' },
      { transform: `translate(${side * 16}px, 0) rotate(${side * -90}deg)`, offset: .76, easing: 'ease-out' },
      { transform: `translate(${side * 6}px, -14px) rotate(${side * -30}deg)`, offset: .87, easing: 'ease-in' },
      { transform: 'none' }], { duration: time, fill: 'backwards' });
    const spin = time && setInterval(() => { die.innerHTML = dieFace(sides, 1 + Math.floor(r(sides))); }, 80);
    setTimeout(() => { clearInterval(spin); die.innerHTML = dieFace(sides, s.rolls[i]); }, Math.max(0, time - 130));
    return time;
  }).pop();
  setTimeout(() => {
    s.rolling = false;
    if (current() !== s) return; // the pop-up was closed while the dice were in the air
    play('sense');
    render();
  }, last + 150);
}
const magicOf = id => [...spellsOf(id), ...(levelOf(id, ENEMY) ? S.skills : []).map(k => ({ ...k, line: k.element || '', kind: 'skill', text: k.element ? `Enemy skill, ${k.element}` : 'Enemy skill' }))];
function gagged(w) {
  const s = ['Silence', 'Frog'].find(x => w.ref.status.includes(x));
  if (s) { play('no'); toast(s === 'Frog' ? `Ribbit! ${w.name} can't cast as a frog` : `${w.name} is Silenced and can't cast`); }
  return s;
}

/* ---------- Buttons ---------- */
const battleActs = {
  tools() { ui.tools = !ui.tools; render(); },
  act(d) { if (S.foes.length && !allDown()) open('act', { key: d.key }); else battleActs.edit(d); },
  edit(d) { const [type, id] = d.key.split('|'); open(type, { id, digits: '' }); },
  setTurn: d => change(() => Object.assign(S.turn, { key: d.key, acts: 0, news: [] })),
  skip() {
    const before = Object.fromEntries(order_().map(k => [k, who(k).ref.hp])), won = allDown();
    change(() => { S.turn.key = turnKey(); const w = who(S.turn.key); w.ref.boosts = w.ref.boosts.filter(b => b.keep); nextTurn(); });
    showChanges(before, won, S.turn.ticks);
  },
  list(d) {
    if (d.t === 'magic' || d.t === 'summons' || d.k === 'MAG') if (gagged(who(d.key))) return;
    ui.filter.fight = '';
    open(d.t, { key: d.key, k: d.k });
  },
  attack(d) {
    const list = elementsIn(who(d.key).id, 'weapon');
    if (list.length > 1) open('whichElement', { key: d.key }); else battleActs.attackWith({ key: d.key, e: list[0] || '' });
  },
  attackWith: d => begin({ actor: d.key, name: 'Attack', text: '', kind: 'phy', aim: 'enemy', element: d.e, elemental: !!d.e, power: 0, hits: 1, count: 1 }),
  /** All mistara: the same magic, but on everyone it could be used on. */
  castAll() {
    const a = ui.action, side = who(a.actor).hero;
    if (!allLeft(who(a.actor).id, a.line, a.tier)) { play('no'); return toast('No Alls left this battle'); }
    a.targets = a.options.filter(k => a.aim === 'enemy' || who(k).hero === side);
    a.useAll = true;
    announce(a);
  },
  castGo(d) { begin(spellFrom(d.key, magicOf(who(d.key).id)[d.i])); },
  summonGo(d) {
    if (!callsLeft(who(d.key).id, d.n)) { play('no'); return toast(`${d.n} can't come again this battle`); }
    begin(summonFrom(d.key, d.n));
  },
  itemGo: d => begin(itemFrom(d.key, d.n)),
  moveGo(d) { begin(moveFrom(d.key, d.i === '-1' ? [d.k === 'PHY' ? 'Plain hit' : 'Plain magic', d.k, '', ''] : who(d.key).e.moves[d.i])); },
  senseGo: d => begin({ actor: d.key, name: 'Sense', text: '', kind: 'sense', aim: 'enemy', element: '', hits: 1, count: 1 }),
  aim(d) {
    const a = ui.action;
    if (!a.options.includes(d.key)) { play('no'); return; }
    toggle(a.targets, d.key);
    if (a.targets.length < a.count) { play('tap'); return render(); }
    announce(a);
  },
  cancel() { ui.action = null; ui.stack = []; render(); },
  fixStatus(d) { const a = ui.action; a.pickStatus = d.s; announce(a); },
  hitChange() { current().change = true; render(); },
  hitOn(d) { S.hitOn = clamp(S.hitOn + +d.d, 1, 99); store(); render(); },
  hitRolled() {
    const s = current(), a = ui.action;
    if (!s.digits) { play('no'); return toast('Type what the dice say'); }
    a.hitRoll = +s.digits;
    if (a.hitRoll >= S.hitOn) { play('sense'); return askDamage(a); }
    ui.stack = [{ type: 'missed' }];
    play('no');
    render();
  },
  hitAgain() { ui.stack = [{ type: 'toHit', digits: '' }]; render(); },
  missNext() {
    const a = ui.action, wasTurn = turnKey();
    if (!a) return;
    ui.action = null; ui.stack = [];
    change(() => { pay(a); endAction(a, wasTurn); });
    a.targets.forEach(k => float(k, 'Miss', 'gold'));
  },
  rolled() {
    const s = current();
    if (!s.digits) { play('no'); return toast('Type what the dice say'); }
    ui.action.roll = +s.digits;
    ui.action.fresh = true;
    ui.stack = [{ type: 'math' }];
    play('sense');
    render();
    $('#sheet').scrollTop = 0;
  },
  dice: () => open('dice'),
  throwDice() {
    const s = current(), { sides, count } = diceSetup();
    if (s.rolling) return;
    s.rolls = [...Array(count)].map(() => 1 + Math.floor(Math.random() * sides));
    s.rolling = true;
    play('dice');
    render();
    tossDice(s, sides);
  },
  /** Types the total in for you, just as if real dice had been rolled. */
  useDice() {
    const { rolls, why } = current(), total = rolls.reduce((n, x) => n + x, 0);
    ui.stack.pop();
    if (why) return useChestRoll(why, total);
    current().digits = String(total);
    battleActs[current().type === 'toHit' ? 'hitRolled' : 'rolled']();
  },
  reroll() { ui.stack = [{ type: 'roll', digits: '' }]; render(); },
  tweakShow() { ui.action.tweak = !ui.action.tweak; render(); },
  tweak(d) { const a = ui.action; a.by = a.by === +d.by ? 1 : +d.by; render(); },
  tweakAdd(d) { ui.action.adj += +d.d; render(); },
  tweakStatus() { ui.action.statusOn = !ui.action.statusOn; render(); },
  land() {
    const a = ui.action;
    if (!a || film) return;
    if (a.summon) playFilm(a.summon, S.foes.filter(f => f.hp > 0), () => { if (ui.action === a) land(a); }); else land(a);
  },
};

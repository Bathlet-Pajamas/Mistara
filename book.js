'use strict';
/* The monster compendium: every enemy and boss from the data files, opened from the Menu. */
function bookList(s) {
  const find = (s.find || '').trim().toLowerCase(), lv = s.lv || '';
  const list = Object.values(foes).filter(e => find ? e.name.toLowerCase().includes(find) : !lv || (lv === 'boss' ? e.boss : e.level === +lv));
  return list.sort((a, b) => a.level - b.level || !!a.boss - !!b.boss);
}
/** ATK and DEF, weak and strong, and every attack. Also used for the secret notes in a battle. */
const foeStats = e => `<div class="mods">${e.mods.map((m, i) => `<span><small>${MODS[i]}</small><b>${signed(m)}</b></span>`).join('')}</div>
  <p>${weakTags(e) || '<span class="dim">No weakness</span>'}</p>
  ${e.moves.map(m => `<div class="move"><b>${esc(m[0])}</b><small>${m[1]}${m[2] ? ' - ' + m[2] : ''}</small><span>${esc(m[3])}</span></div>`).join('')}`;

const bookSheets = {
  book(s) {
    const list = bookList(s), chip = (v, l) => `<button type="button" class="chip" aria-pressed="${!s.find && (s.lv || '') === v}" data-act="bookLevel" data-v="${v}">${l}</button>`;
    return ['Monster compendium', `<input id="find" type="search" data-input="find" placeholder="Search by name" aria-label="Search by name" value="${esc(s.find || '')}">
      <div class="chips">${chip('', 'All')}${[...Array(MAX_LEVEL)].map((_, i) => chip(`${i + 1}`, i + 1)).join('')}${chip('boss', 'Bosses')}</div>
      <div class="picker">${list.map(e => `<button type="button" class="win" data-act="monster" data-n="${esc(e.name)}">${foeImg({ name: e.name })}<strong>${esc(e.name)}</strong><small>${e.boss ? 'Boss, level' : 'Level'} ${e.level} &nbsp;${e.hp} HP</small></button>`).join('')}</div>
      ${list.length ? '' : '<p class="empty">No monster by that name.</p>'}`];
  },
  monster(s) {
    const e = foes[s.n];
    return [e.name, `<div class="sense">${foeImg({ name: e.name })}<p>${e.boss ? 'Boss, level' : 'Level'} ${e.level} &nbsp;<span class="dim">${esc(e.type)}</span></p><p class="blurb">${esc(e.blurb)}</p></div>
      <div class="mods prize"><span><small>HP</small><b>${e.hp}</b></span><span><small>Gil</small><b>${e.gil}</b></span><span><small>Exp</small><b>${EXP.foe(e)}</b></span></div>
      ${foeStats(e)}
      ${e.rage ? `<p class="remind"><b>Rage</b> (below half HP): 2 moves each turn. ${esc(e.rage)}</p>` : ''}
      ${(e.secrets || []).map((t, i) => `<p class="secret"><b>Secret ${i + 1}</b>${esc(t)}</p>`).join('')}
      <div class="row spread">${btn('turnPage', 'Back a page', { d: -1 })}${btn('turnPage', 'Next page', { d: 1 })}</div>`];
  },
};

const bookActs = {
  book() { play('tap'); open('book'); },
  bookLevel(d) { const s = current(); s.lv = d.v; s.find = ''; play('tap'); render(); },
  monster(d) { current().y = $('#sheet').scrollTop; play('tap'); open('monster', { n: d.n }); },
  /** Turns to the next monster in the list that is being looked at, and round again at the end. */
  turnPage(d) {
    const s = current(), list = bookList(ui.stack.at(-2)), i = list.findIndex(e => e.name === s.n);
    s.n = list[(i + +d.d + list.length) % list.length].name;
    play('tap'); render(); $('#sheet').scrollTop = 0;
  },
};

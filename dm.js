'use strict';
/* The game master's secret notes: a list of bullet points behind a password.
   They are kept apart from the saved game, so undo, new games and save slots never touch them. Backup files carry a copy.
   The password only keeps curious players out. It is not real security: anyone who reads this file can see it. */
const DM_CODE = '6667', DM_KEY = 'mistara-dm-notes';
let dmList = null; // [{t: 'words', done: false}]
function dmNotes() {
  if (dmList) return dmList;
  try { dmList = cleanNotes(JSON.parse(localStorage.getItem(DM_KEY))); } catch { dmList = []; }
  return dmList;
}
const cleanNotes = list => Array.isArray(list) ? list.filter(x => typeof x?.t === 'string' && x.t.trim()).map(x => ({ t: x.t, done: !!x.done })) : [];
function dmStore() {
  try { localStorage.setItem(DM_KEY, JSON.stringify(cleanNotes(dmList))); } catch { toast("Couldn't save! This device is full."); }
}
/** Notes from a backup file join the ones already here, without doubles. */
function dmMerge(list) {
  const now = cleanNotes(dmNotes()), extra = cleanNotes(list).filter(x => !now.some(y => y.t === x.t));
  dmList = [...now, ...extra];
  if (extra.length) dmStore();
}

const dmSheets = {
  dmLock: s => ['Game master only!', `<div class="dm-dots" role="img" aria-label="${s.digits.length} of ${DM_CODE.length} numbers typed">${[...DM_CODE].map((_, i) => `<i${i < s.digits.length ? ' class="on"' : ''}></i>`).join('')}</div>
    <p class="center dim">Type the password to see the secret notes.</p>
    <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, '←'].map(k => btn('key', k, { k }, 'key')).join('')}</div>`],
  dmNotes: () => ['Secret notes', `<p class="dim">Tap a bullet to cross it off. Press Enter for a new one. Closing this locks it again.</p>
    <div class="dm-list">${dmNotes().map((x, i) => `<div class="dm-note${x.done ? ' done' : ''}"><button type="button" class="dm-dot" data-act="dmDone" data-i="${i}" aria-pressed="${x.done}" aria-label="Cross off"><i></i></button>
      <textarea rows="1" data-dm="${i}" aria-label="Note ${i + 1}" placeholder="Write a note...">${esc(x.t)}</textarea><button type="button" class="dm-x" data-act="dmDrop" data-i="${i}" aria-label="Delete note">×</button></div>`).join('')}</div>
    <div class="stick row">${btn('dmAdd', '+ Add bullet', {}, 'green wide')}${btn('close', 'Done', {}, 'gold wide')}</div>`],
};
function dmFocus(i, at) {
  const el = document.querySelector(`[data-dm="${i}"]`);
  if (!el) return;
  el.focus();
  el.setSelectionRange(at ?? el.value.length, at ?? el.value.length);
  el.scrollIntoView({ block: 'nearest' });
}
const dmActs = {
  dm() { play('tap'); open('dmLock', { digits: '' }); },
  dmAdd() { dmList.push({ t: '', done: false }); render(); dmFocus(dmList.length - 1); },
  dmDone(d) { const x = dmList[d.i]; x.done = !x.done; dmStore(); play('tap'); render(); },
  dmDrop(d) {
    const drop = () => { dmList.splice(d.i, 1); dmStore(); };
    if (!dmList[d.i].t.trim()) { drop(); return render(); }
    current().y = $('#sheet').scrollTop;
    open('confirm', { title: 'Delete this note?', text: dmList[d.i].t, yes: 'Delete it', run: () => { drop(); close(); } });
  },
};
/** Called after each number: opens the notes when the password is right. */
function dmTry(s) {
  if (s.digits.length < DM_CODE.length) return play('tap');
  if (s.digits !== DM_CODE) { s.digits = ''; play('no'); render(); return toast('Wrong password!'); }
  dmList = cleanNotes(dmNotes());
  if (!dmList.length) dmList.push({ t: '', done: false });
  ui.stack.pop();
  play('sense'); open('dmNotes');
}
/** Every letter is saved as it is typed. Enter, or pasting many lines, makes new bullets. */
function dmType(el) {
  const i = +el.dataset.dm, note = dmList[i], lines = el.value.split('\n');
  if (lines.length === 1) { note.t = el.value; return dmStore(); }
  const before = el.value.slice(0, el.selectionStart).split('\n'), row = before.length - 1, single = lines.length === 2;
  const tidy = t => single ? t : t.replace(/^\s*(?:[-•*]|\d+[.)])\s+/, ''); // pasted lists bring their own bullets
  note.t = tidy(lines[0]);
  dmList.splice(i + 1, 0, ...lines.slice(1).map(t => ({ t: tidy(t), done: false })));
  dmStore(); render();
  dmFocus(i + row, single ? before.at(-1).length : undefined);
}
document.addEventListener('input', e => { if (e.target.dataset?.dm) dmType(e.target); });
document.addEventListener('keydown', e => { // backspace at the start of an empty bullet removes it
  const i = +e.target.dataset?.dm;
  if (e.key !== 'Backspace' || !(i > 0) || e.target.value) return;
  e.preventDefault();
  dmList.splice(i, 1); dmStore(); render(); dmFocus(i - 1);
});

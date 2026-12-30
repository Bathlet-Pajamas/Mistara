'use strict';
/* Music. The songs are original, written for this game, and the phone plays them note by note, so there are no sound files.
   Each song can be swapped for a file from the phone (MP3, MIDI and so on). Those stay on the phone and are never uploaded.
   chords: one per bar. lead: notes as name + octave / length, 16 to a bar, "-" is a rest.
   bass: 0 root, 5 fifth, 8 octave. arp: which note of the chord. drums: kick, snare and hi-hat, 16 steps to a bar. */
const SONGS = {
  party: {
    where: 'Party, bag and menu', title: 'The Long Road', bpm: 92, chords: 'G D Em C G D C D Em Bm C G Am C D D',
    lead: `B4/6 D5/2 G5/8 | F#5/6 E5/2 D5/8 | G5/4 F#5/4 E5/4 B4/4 | C5/6 D5/2 E5/8 | B4/6 D5/2 G5/8 | A5/6 G5/2 F#5/8 | E5/4 G5/4 C6/4 B5/4 | A5/12 -/4 |
      B5/8 G5/4 E5/4 | D5/8 F#5/8 | E5/4 G5/4 C5/8 | D5/12 B4/4 | C5/4 E5/4 A5/8 | G5/4 E5/4 C5/8 | D5/4 F#5/4 A5/8 | D5/16`,
    bass: '0.......5...8...', arp: '0.1.2.3.2.1.2.1.', drums: ['k.........k.....', '................', '..h...h...h...h.'], pad: 1, voices: ['bell', 'flute'],
  },
  shop: {
    where: 'Shop', title: "Shopkeeper's Hop", bpm: 116, chords: 'F Dm Gm C F Dm Gm F',
    lead: `A4/2 C5/2 F5/4 E5/2 F5/2 C5/4 | D5/2 F5/2 A5/4 G5/2 F5/2 D5/4 | A#5/4 G5/4 D5/2 F5/2 G5/4 | E5/4 C5/4 E5/2 G5/2 C5/4 |
      A4/2 C5/2 F5/4 E5/2 F5/2 C5/4 | D5/2 F5/2 A5/4 D6/2 C6/2 A5/4 | A#5/4 A5/2 G5/2 D5/4 G5/4 | F5/12 -/4`,
    bass: '0...5...0...5...', arp: '..2...2...2...2.', drums: ['k.......k.......', '....s.......s...', 'h.h.h.h.h.h.h.hh'], voices: ['flute', 'bell'],
  },
  battle: {
    where: 'Battles', title: 'Blades Out', bpm: 150, chords: 'Em Em C D Em Em C B G D Am Em C D B B',
    lead: `E5/3 B4/3 E5/2 G5/4 F#5/4 | E5/6 D5/2 B4/8 | C5/3 E5/3 G5/2 E5/4 C5/4 | D5/3 F#5/3 A5/2 F#5/8 | E5/3 B4/3 E5/2 G5/4 B5/4 | A5/3 G5/3 F#5/2 E5/8 | G5/4 E5/4 C5/4 E5/4 | D#5/4 F#5/4 B5/8 |
      B5/6 A5/2 G5/4 D5/4 | A5/6 G5/2 F#5/4 D5/4 | C6/6 B5/2 A5/4 E5/4 | B5/8 G5/4 E5/4 | E5/2 G5/2 C6/4 B5/2 A5/2 G5/4 | F#5/2 A5/2 D6/4 C6/2 B5/2 A5/4 | B5/4 A5/4 F#5/4 D#5/4 | F#5/12 -/4`,
    bass: '0.008.000.005.8.', arp: '0.2.1.2.0.2.1.2.', drums: ['k...k...k...k.k.', '....s.......s...', 'h.hhh.hhh.hhh.hh'], pad: 1, voices: ['lead', 'brass'],
  },
  boss: {
    where: 'Boss battles', title: 'Big Trouble', bpm: 164, chords: 'Dm Dm Bb A Dm Dm Gm A Bb C Dm Dm Gm Bb A A',
    lead: `D5/2 D5/1 D5/1 F5/2 D5/2 A5/4 G#5/4 | A5/2 F5/2 D5/2 F5/2 E5/4 C#5/4 | D5/4 F5/4 A#5/4 A5/4 | G5/4 E5/4 C#5/8 | D5/2 D5/1 D5/1 F5/2 D5/2 A5/4 G#5/4 | A5/2 F5/2 D5/2 F5/2 A5/4 D6/4 | A#5/6 A5/2 G5/4 D5/4 | E5/4 G5/4 C#6/8 |
      D6/8 A#5/4 F5/4 | E6/8 C6/4 G5/4 | F6/6 E6/2 D6/8 | A5/2 D6/2 A5/2 F5/2 D5/8 | G5/4 A#5/4 D6/8 | F5/4 A#5/4 F6/8 | E6/4 C#6/4 A5/4 G5/4 | C#6/2 A5/2 E5/2 C#5/2 A4/8`,
    bass: '00.000.000.05.8.', arp: '0123012301230123', drums: ['k.k...k.k.k...k.', '....s..s....s...', 'h.h.h.h.h.h.h.h.'], pad: 1, voices: ['brass', 'lead'],
  },
  final: {
    where: 'Sephiroth', title: 'Fallen Star', bpm: 138, chords: 'Cm Db Cm Db Ab G Cm G Fm Cm Db G Ab Fm G G',
    lead: `G4/8 D#5/8 | F5/12 C#5/4 | D#5/6 D5/2 C5/8 | G#4/8 F4/8 | C5/8 D#5/8 | D5/8 B4/8 | G5/12 F5/4 | D5/16 |
      G#5/8 G5/4 F5/4 | G5/8 D#5/8 | F5/8 G#5/8 | G5/16 | C6/12 A#5/4 | G#5/8 C6/8 | B5/8 D6/8 | G5/8 F5/4 D5/4`,
    bass: '0..0..0.0..0..5.', arp: '0121012131210121', drums: ['k..k..k.k..k....', '............s.ss', '................'], pad: 1, voices: ['choir', 'choir'], double: 'brass',
  },
  victory: {
    where: 'You win!', title: 'We Did It!', bpm: 132, intro: 2, chords: 'C G C Am F G C Am F C',
    lead: `G4/2 C5/2 E5/2 G5/4 E5/2 C6/4 | B5/3 A5/3 B5/2 D6/8 |
      E5/3 G5/3 E5/2 C5/4 D5/4 | C5/3 E5/3 C5/2 A4/8 | A4/3 C5/3 F5/2 E5/4 C5/4 | D5/4 G5/4 D5/8 | E5/3 G5/3 C6/2 B5/4 G5/4 | A5/3 E5/3 C5/2 E5/8 | F5/4 A5/4 G5/4 A5/4 | C5/12 -/4`,
    bass: '0..0..5.0..0..8.', arp: '0.1.2.1.0.1.2.1.', drums: ['k.....k.k.......', '....s.......s...', 'h.h.h.h.h.h.h.h.'], voices: ['brass', 'flute'],
  },
};
const noteNumber = n => { const [, l, s, o] = n.match(/^([A-G])([#b]?)(\d)$/); return 12 * (+o + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[l] + (s === '#' ? 1 : s === 'b' ? -1 : 0); };
/** Turns a song into a list of notes: {t: seconds, d: seconds, n: note number, v: voice, g: loudness}. */
function writeOut(song) {
  const step = 60 / song.bpm / 4, chords = song.chords.split(' '), out = [], intro = song.intro || 0, body = chords.length - intro;
  const bars = song.lead.split('|').map(b => b.trim().split(/\s+/).map(x => x.split('/')));
  const add = (at, len, n, v, g) => out.push({ t: at * step, d: len * step, n, v, g });
  let bar = 0;
  song.voices.forEach((voice, pass) => chords.forEach((name, i) => {
    if (pass && i < intro) return;
    const at = bar++ * 16, [, root, minor] = name.match(/^([A-G][#b]?)(m?)$/), low = noteNumber(root + '2') % 12, r = low + (low < 4 ? 36 : 24);
    const tones = [0, minor ? 3 : 4, 7, 12].map(x => r + 24 + x), last = (i - intro + 1) % 8 === 0;
    let p = at;
    for (const [n, len] of bars[i]) {
      if (n !== '-') { add(p, len * .94, noteNumber(n), voice, .5); if (song.double) add(p, len * .9, noteNumber(n) - 12, song.double, .22); }
      p += +len;
    }
    [...song.bass].forEach((c, s) => { if (c !== '.') add(at + s, 1.6, r + { 0: 0, 5: 7, 8: 12 }[c], 'bass', .5); });
    [...song.arp].forEach((c, s) => { if (c !== '.') add(at + s, 1.4, tones[c], 'pluck', pass ? .2 : .15); });
    if (song.pad) for (const n of tones.slice(0, 3)) add(at, 15.5, n, 'strings', .13);
    song.drums.forEach((row, d) => [...(last && d === 1 ? row.slice(0, 12) + 'ssss' : row)].forEach((c, s) => { if (c !== '.') add(at + s, 1, 0, ['kick', 'snare', 'hat'][d], [.75, .4, .13][d]); }));
  }));
  return { notes: out.sort((a, b) => a.t - b.t), from: intro * 16 * step, to: bar * 16 * step };
}

/* ---------- Instruments ---------- */
let audioBus, noise;
const pulses = {};
/** One path for all music, with a limiter so loud moments never crackle. */
function musicBus(ctx) {
  if (audioBus?.context === ctx) return audioBus;
  const squash = ctx.createDynamicsCompressor();
  audioBus = ctx.createGain();
  audioBus.connect(squash).connect(ctx.destination);
  return audioBus;
}
function hiss(ctx) {
  if (noise) return noise;
  noise = ctx.createBuffer(1, ctx.sampleRate * .4, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noise;
}
/** The thin, reedy square wave of old game consoles. */
function pulse(ctx, wide) {
  return pulses[wide] ??= ctx.createPeriodicWave(new Float32Array(24), new Float32Array(24).map((_, i) => i ? Math.sin(Math.PI * i * wide) * 2 / (Math.PI * i) : 0));
}
/* waves: [shape, tuning in cents, share], then attack, release, brightness (Hz), and how far it fades while held */
const VOICES = {
  lead: { waves: [[.25, -4, .6], [.25, 5, .4]], a: .008, r: .07, cut: 5200, hold: .6, vibrato: 1 },
  brass: { waves: [['sawtooth', -6, .5], ['sawtooth', 6, .5]], a: .025, r: .09, cut: 2600, hold: .75, vibrato: 1 },
  flute: { waves: [['triangle', 0, .9], [.5, 3, .12]], a: .03, r: .1, cut: 4200, hold: .85, vibrato: 1 },
  bell: { waves: [['sine', 0, .75], ['sine', 1902, .22], ['triangle', 0, .2]], a: .003, r: .35, cut: 8000, hold: .12 },
  choir: { waves: [['sawtooth', -9, .4], ['sawtooth', 8, .4], ['triangle', 0, .4]], a: .12, r: .3, cut: 1250, hold: .95, vibrato: 1 },
  strings: { waves: [['sawtooth', -7, .5], ['sawtooth', 7, .5]], a: .09, r: .25, cut: 1300, hold: .85 },
  bass: { waves: [['triangle', 0, .85], [.5, 0, .22]], a: .005, r: .05, cut: 1400, hold: .6 },
  pluck: { waves: [[.5, 0, 1]], a: .003, r: .06, cut: 3200, hold: .15 },
};
function sound(ctx, out, { d, n, v, g }, t) {
  const vol = ctx.createGain();
  vol.connect(out);
  if (v === 'kick') {
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .11);
    vol.gain.setValueAtTime(g, t); vol.gain.exponentialRampToValueAtTime(.001, t + .2);
    o.connect(vol); o.start(t); o.stop(t + .21);
    return;
  }
  if (v === 'snare' || v === 'hat') {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), len = v === 'hat' ? .045 : .15;
    s.buffer = hiss(ctx); f.type = v === 'hat' ? 'highpass' : 'bandpass'; f.frequency.value = v === 'hat' ? 7500 : 1900; f.Q.value = .6;
    vol.gain.setValueAtTime(g, t); vol.gain.exponentialRampToValueAtTime(.001, t + len);
    s.connect(f).connect(vol); s.start(t); s.stop(t + len + .01);
    return;
  }
  const { waves, a, r, cut, hold, vibrato } = VOICES[v], end = t + Math.max(d, a + .03), f = ctx.createBiquadFilter(), hz = 440 * 2 ** ((n - 69) / 12);
  f.frequency.value = Math.max(cut, Math.min(hz * 1.5, 9000));
  vol.gain.setValueAtTime(.0001, t); vol.gain.linearRampToValueAtTime(g, t + a); vol.gain.linearRampToValueAtTime(g * hold, end); vol.gain.linearRampToValueAtTime(.0001, end + r);
  f.connect(vol);
  let wobble;
  if (vibrato && d > .35) { wobble = ctx.createOscillator(); wobble.frequency.value = 5.4; const depth = ctx.createGain(); depth.gain.setValueAtTime(0, t + .2); depth.gain.linearRampToValueAtTime(9, t + .45); wobble.connect(depth); wobble.start(t); wobble.stop(end + r); wobble = depth; }
  for (const [shape, cents, share] of waves) {
    const o = ctx.createOscillator(), part = ctx.createGain();
    if (typeof shape === 'number') o.setPeriodicWave(pulse(ctx, shape)); else o.type = shape;
    o.frequency.value = hz; o.detune.value = cents; part.gain.value = share;
    wobble?.connect(o.detune);
    o.connect(part).connect(f); o.start(t); o.stop(end + r + .01);
  }
}

/* ---------- MIDI files from the phone ---------- */
/** Reads a MIDI file into the same kind of note list that writeOut makes. */
function readMidi(buffer) {
  const b = new DataView(buffer), text = at => String.fromCharCode(...new Uint8Array(buffer, at, 4));
  if (text(0) !== 'MThd') throw new Error('Not a MIDI file');
  const ticks = b.getUint16(12), events = [];
  if (ticks & 0x8000 || !ticks) throw new Error('This kind of MIDI timing is not supported');
  let at = 8 + b.getUint32(4);
  while (at + 8 <= b.byteLength) {
    const track = text(at) === 'MTrk', end = Math.min(b.byteLength, at + 8 + b.getUint32(at + 4));
    let p = at + 8, tick = 0, status = 0;
    const size = () => { let n = 0, c; do { c = b.getUint8(p++); n = n << 7 | c & 127; } while (c & 128); return n; };
    while (track && p < end) {
      tick += size();
      if (b.getUint8(p) & 128) status = b.getUint8(p++);
      const kind = status >> 4, ch = status & 15;
      if (status === 0xff) { const type = b.getUint8(p++), len = size(); if (type === 0x51) events.push({ tick, tempo: b.getUint8(p) << 16 | b.getUint16(p + 1) }); p += len; }
      else if (kind === 15) p += size();
      else { const x = b.getUint8(p++), y = kind === 12 || kind === 13 ? 0 : b.getUint8(p++); if (kind === 9 || kind === 8 || kind === 12) events.push({ tick, kind: kind === 9 && !y ? 8 : kind, ch, x, y }); }
    }
    at = end;
  }
  events.sort((a, c) => a.tick - c.tick || (a.kind || 0) - (c.kind || 0));
  const notes = [], held = {}, voice = Array(16).fill('bell');
  let time = 0, last = 0, tempo = 500000;
  for (const e of events) {
    time += (e.tick - last) / ticks * tempo / 1e6; last = e.tick;
    if (e.tempo) tempo = e.tempo;
    else if (e.kind === 12) voice[e.ch] = e.x < 16 ? 'bell' : e.x < 32 ? 'pluck' : e.x < 40 ? 'bass' : e.x < 52 ? 'strings' : e.x < 56 ? 'choir' : e.x < 72 ? 'brass' : e.x < 80 ? 'flute' : 'lead';
    else if (e.ch === 9) { if (e.kind === 9) notes.push({ t: time, d: .1, n: 0, v: e.x < 37 ? 'kick' : e.x < 42 ? 'snare' : 'hat', g: e.y / 127 * (e.x < 37 ? .6 : e.x < 42 ? .35 : .12) }); }
    else {
      const key = e.ch * 128 + e.x, old = held[key];
      if (old) { old.d = Math.max(.05, time - old.t); delete held[key]; }
      if (e.kind === 9) notes.push(held[key] = { t: time, d: .3, n: e.x, v: voice[e.ch], g: e.y / 127 * .3 });
    }
  }
  if (!notes.length) throw new Error('No notes in this file');
  return { notes, from: 0, to: Math.max(time, notes.at(-1).t + .5) };
}

/* ---------- Your own files, kept on this phone ---------- */
const own = {}; // {battle: {name, file}}
const shelf = (mode, fn) => new Promise((ok, no) => {
  const open = indexedDB.open('mistara-music', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('files');
  open.onerror = () => no(open.error);
  open.onsuccess = () => { const t = open.result.transaction('files', mode); fn(t.objectStore('files')); t.oncomplete = () => { open.result.close(); ok(); }; t.onerror = t.onabort = () => { open.result.close(); no(t.error); }; };
});
const loadOwn = () => shelf('readonly', s => { for (const k in SONGS) { const r = s.get(k); r.onsuccess = () => { if (r.result) own[k] = r.result; }; } }).catch(() => {});
const isMidi = f => /\.midi?$/i.test(f.name) || /midi/.test(f.type);
async function setOwn(key, file) {
  try {
    if (isMidi(file)) readMidi(await file.arrayBuffer());
    else await new Promise((ok, no) => { const a = new Audio(), url = URL.createObjectURL(file), done = fn => () => { URL.revokeObjectURL(url); fn(); }; a.onloadedmetadata = done(ok); a.onerror = done(() => no(new Error('Not music'))); a.src = url; });
  } catch { play('no'); return toast("That file can't be played. Try an MP3."); }
  own[key] = { name: file.name, file };
  await shelf('readwrite', s => s.put(own[key], key)).then(() => toast('Your music is in!'), () => toast('It plays now, but there was no room to save it.'));
  retune(key);
}
function dropOwn(key) { delete own[key]; shelf('readwrite', s => s.delete(key)).catch(() => {}); retune(key); }
function retune(key) { if (tune?.key === key) { tune.stop(); tune = null; } render(); }

/* ---------- Player ---------- */
let tune = null, awake = false; // phones only allow sound after the first tap
const loudness = () => S.music ? (S.volume / 100) ** 1.6 : 0;
function songNow() {
  const s = current();
  if (s?.type === 'music' && s.hear) return s.hear;
  if (S.foes.length) return allDown() ? 'victory' : S.foes.some(f => f.name === 'Sephiroth') ? 'final' : S.foes.some(f => foes[f.name].boss) ? 'boss' : 'battle';
  return ui.tab === 'shop' ? 'shop' : 'party';
}
/** Plays a note list forever. Notes are booked a moment ahead, so the beat stays steady. */
function noteTune(ctx, { notes, from, to }) {
  const out = ctx.createGain(), first = Math.max(0, notes.findIndex(n => n.t >= from - .001));
  let i = 0, zero = ctx.currentTime + .08;
  out.connect(musicBus(ctx));
  const book = () => {
    const now = ctx.currentTime;
    if (zero + notes[i].t < now - .1) zero = now + .05 - notes[i].t; // the phone was busy or asleep: carry on from here
    while (zero + notes[i].t < now + .4) {
      sound(ctx, out, notes[i], Math.max(now, zero + notes[i].t));
      if (++i >= notes.length) { i = first; zero += to - from; }
    }
  };
  book();
  const timer = setInterval(book, 90);
  return () => { clearInterval(timer); out.gain.setTargetAtTime(0, ctx.currentTime, .07); setTimeout(() => out.disconnect(), 700); };
}
function startTune(key) {
  const mine = own[key], me = { key, stop: () => { me.over = true; }, volume: () => {} };
  const ctx = audio ??= new AudioContext();
  ctx.resume();
  musicBus(ctx).gain.value = loudness() * .8;
  if (mine && !isMidi(mine.file)) {
    const url = URL.createObjectURL(mine.file), a = new Audio(url);
    a.loop = true;
    a.volume = loudness();
    a.play().catch(() => {});
    me.volume = () => { a.volume = loudness(); };
    me.stop = () => { a.pause(); URL.revokeObjectURL(url); };
  } else if (mine) mine.file.arrayBuffer().then(b => { if (!me.over) me.stop = noteTune(ctx, readMidi(b)); }).catch(() => {});
  else me.stop = noteTune(ctx, SONGS[key].ready ??= writeOut(SONGS[key]));
  return me;
}
/** Called after every redraw: makes sure the right song is on, or none. */
function syncMusic() {
  const key = awake && !film?.quiet && S.music && S.volume && !document.hidden ? songNow() : null;
  if (tune?.key === key || (!tune && !key)) return;
  try { tune?.stop(); tune = key ? startTune(key) : null; } catch { tune = null; } // no sound on this device
}
function setVolume(v) {
  S.volume = v;
  if (audioBus) audioBus.gain.setTargetAtTime(loudness() * .8, audioBus.context.currentTime, .03);
  tune?.volume();
  syncMusic();
}
document.addEventListener('visibilitychange', () => { if (S) syncMusic(); });
document.addEventListener('pointerup', () => { if (!awake && S) { awake = true; syncMusic(); } });

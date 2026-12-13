#!/usr/bin/env node
// sakinah CLI:  setup | uninstall | times | refresh | qibla | tasbih [reset|next|setup] | count [n] | statusline | statusline-config
const { writeTasbihShim } = require('./shim');
const { getLocation } = require('./location');
const { around, upcoming, dayTimes, settingsFor, localDate, fmtTime, fmtDuration, METHODS } = require('./schedule');
const { words } = require('./content');
const store = require('./store');
const { hijri } = require('./hijri');
const { shape, stripMarks } = require('./arabic');
const tasbih = require('./tasbih');
const { ensureStatusLine, removeStatusLine, installId, SETTINGS } = require('./settings');
const { qiblaBearing, distanceKm, cardinal, compass } = require('./qibla');

const place = (loc) => [loc.city, loc.country].filter(Boolean).join(', ');
const RAMADAN = 9;

// In Ramadan, Fajr marks the end of suhoor and Maghrib is iftar.
function label(p, h) {
  if (h?.month !== RAMADAN) return p.name.en;
  if (p.key === 'fajr') return 'Suhoor ends';
  if (p.key === 'maghrib') return 'Iftar';
  return p.name.en;
}

function bar(fraction, width = 10) {
  const filled = Math.max(0, Math.min(width, Math.round(fraction * width)));
  return '▓'.repeat(filled) + '░'.repeat(width - filled);
}

const NO_LOCATION = 'Sakinah could not detect your location (offline?). Try again later, or set latitude/longitude in ~/.sakinah/config.json.';

async function times({ force = false } = {}) {
  const loc = await getLocation({ allowNetwork: true, force });
  if (!loc) return console.log(NO_LOCATION);
  const s = settingsFor(loc);
  const now = new Date();
  const next = upcoming(loc, now)[0];
  const rows = dayTimes(loc, localDate(now, loc.timezone), s, { includeSunrise: true });

  const h = hijri(now, loc.timezone);
  console.log(`☾ Sakinah · أوقات الصلاة — ${place(loc)}`);
  if (h) console.log(`  ${h.text}${h.month === RAMADAN ? ' · Ramadan Mubarak 🌙' : ''}`);
  console.log(`  ${METHODS[s.method].name} · Asr: ${s.asr}\n`);
  for (const p of rows) {
    const mark = next && p.key === next.key && p.date === next.date ? '  ← next' : '';
    console.log(`  ${p.name.en.padEnd(9)} ${fmtTime(p.at, loc.timezone).padStart(8)}   ${p.name.ar}${mark}`);
  }
  if (next && !rows.some((p) => p.key === next.key && p.date === next.date)) {
    console.log(`\n  Next: ${next.name.en} tomorrow ${fmtTime(next.at, loc.timezone)}`);
  }
}

// ── Status line ──────────────────────────────────────────────────────────────
// A small palette: ivory for what matters, gold as the one accent, grey for the rest.
const C = {
  ivory: (t) => `\x1b[1;38;5;230m${t}\x1b[22;39m`,
  text: (t) => `\x1b[38;5;252m${t}\x1b[39m`,
  muted: (t) => `\x1b[38;5;244m${t}\x1b[39m`,
  faint: (t) => `\x1b[38;5;238m${t}\x1b[39m`,
  gold: (t) => `\x1b[38;5;179m${t}\x1b[39m`,
  amber: (t) => `\x1b[1;38;5;214m${t}\x1b[22;39m`,
  italic: (t) => `\x1b[3;38;5;223m${t}\x1b[23;39m`,
};
const WIDTH = 62;
const LTR = '‎'; // starts each line, so Arabic in it doesn't flip the line
const BLANK = LTR;

// Columns a string takes on screen: no colour codes, no vowel marks, emoji count two.
function cols(str) {
  let n = 0;
  for (const c of str.replace(/\x1b\[[0-9;]*m/g, '')) {
    const cp = c.codePointAt(0);
    if (cp === 0x200e || /[ً-ٰٟۖ-ۭ]/.test(c)) continue;
    n += cp >= 0x1f300 ? 2 : 1;
  }
  return n;
}
// Left part, then right part pushed to the edge.
const spread = (left, right) => `${LTR}${left}${' '.repeat(Math.max(2, WIDTH - cols(left) - cols(right)))}${right}`;

// A thin track: gold up to now, faint after.
function track(fraction, width, paint = C.gold) {
  const filled = Math.max(0, Math.min(width, Math.round(fraction * width)));
  return paint('━'.repeat(filled)) + C.faint('━'.repeat(width - filled));
}

const JUST_BEGAN_MS = 10 * 60000;

function prayerLine(loc, now) {
  const { prev, next } = around(loc, now);
  const h = hijri(now, loc.timezone);
  const name = (p) => `${C.ivory(label(p, h))}  ${C.muted(shape(p.name.ar))}`;

  // The first minutes of a prayer's time: say so, instead of counting to the next one.
  if (prev && now - prev.at < JUST_BEGAN_MS) {
    return spread(`${C.gold('☾')}  ${name(prev)}  ${C.gold('has begun')}`, C.muted(`${fmtDuration(now - prev.at)} ago`));
  }
  const left = next.at - now;
  const near = left <= settingsFor(loc).leadMinutes * 60000; // warms to amber in the last stretch
  const progress = prev ? (now - prev.at) / (next.at - prev.at) : 0;
  return spread(
    `${C.gold('☾')}  ${name(next)}  ${C.text(fmtTime(next.at, loc.timezone))}`,
    `${track(progress, 14, near ? C.amber : C.gold)}  ${(near ? C.amber : C.text)(`in ${fmtDuration(left)}`)}`,
  );
}

// Arabic, then its meaning and source. The transliteration only if asked for (config: transliteration).
function dhikrLines(dhikr, { harakat, transliteration }) {
  const ar = harakat ? dhikr.ar : stripMarks(dhikr.ar);
  const meaning = transliteration ? `${C.italic(dhikr.tr)}  ${C.faint('·')}  ${C.text(dhikr.en)}` : C.text(dhikr.en);
  return [
    `${LTR}${C.gold('✦')}  ${C.ivory(shape(ar).split(' ').join('  '))}`,
    spread(`   ${meaning}`, C.faint(dhikr.ref)),
  ];
}

const COMPLETE_MS = 3000;

function tasbihLine(key) {
  const t = tasbih.load();
  const s = tasbih.said(t);
  let phrase = s ? s.phrase : tasbih.position(t).phrase;
  let done = s ? s.done : 0;
  let complete = done === phrase.n;
  // A finished set shows ✓ for a moment, then the next dhikr starts at 0.
  if (complete && !(Date.now() - (t.at || 0) < COMPLETE_MS)) {
    phrase = tasbih.position(t).phrase;
    done = 0;
    complete = false;
  }
  const beads = C.gold('●'.repeat(Math.round((done / phrase.n) * 11))) + C.faint('●'.repeat(11 - Math.round((done / phrase.n) * 11)));
  const status = complete ? C.gold('✓ complete') : `${C.ivory(done)}${C.muted(`/${phrase.n}`)}`;
  // The hint is spelled out until the first count, then shrinks to a key cap.
  // With the keyboard shortcut set up, it shows that key instead of `+`.
  const cap = key ? C.gold(key) : `${C.gold('+')}${C.muted('⏎')}`;
  const intro = key ? `${C.muted('press')} ${C.gold(key)} ${C.muted('to count')}` : `${C.muted('type')} ${C.gold('+')} ${C.muted('then Enter to count')}`;
  const hint = t.count ? `${C.muted('today')} ${C.text(t.count)}   ${cap}` : intro;
  return spread(`${C.gold('◦')}  ${C.text(phrase.tr)}  ${beads}  ${status}`, hint);
}

async function statusline() {
  const loc = await getLocation({ allowNetwork: false });
  const s = settingsFor(loc || {});
  const list = words(s.words);
  const dhikr = list[Math.floor(Date.now() / (s.dhikrMinutes * 60000)) % list.length];
  const out = [];
  if (loc) out.push(prayerLine(loc, new Date()), BLANK);
  // Prayer, then your tasbih, then the words of encouragement or dua.
  out.push(tasbihLine(s.tasbihKey), BLANK, ...dhikrLines(dhikr, s));
  console.log(out.join('\n'));
}

// One press of the keyboard shortcut. Prints a short line the Shortcut can show.
function count(arg) {
  const n = Math.max(1, Math.min(100, parseInt(arg, 10) || 1));
  const t = tasbih.add(n);
  const { phrase, done, setDone, set } = tasbih.said(t);
  const step = done === phrase.n ? `✓ ${phrase.tr} ×${phrase.n}` : `${phrase.tr} ${done}/${phrase.n}`;
  console.log(`${phrase.ar}  ${step}${setDone && set.phrases.length > 1 ? ` · ${set.name} done` : ''} · today ${t.count}`);
}

// The shared Shortcut: one "Run Shell Script" action running ~/.sakinah/tasbih.
const TASBIH_SHORTCUT = 'https://www.icloud.com/shortcuts/efa8e77ee2314b749385277491606d94';

// Is a Shortcut named "Tasbih" already installed? (macOS `shortcuts` command; false if unknown)
function hasTasbihShortcut() {
  try {
    const out = require('child_process').execFileSync('shortcuts', ['list'], { encoding: 'utf8', timeout: 5000 });
    return out.split('\n').some((l) => l.trim().toLowerCase() === 'tasbih');
  } catch {
    return false;
  }
}

// `/sakinah:tasbih setup [key]`: writes the counter script and, on a Mac, opens the shared
// Shortcut so it can be added in one click. The key is only for display (default ⌥A).
function tasbihSetup(key) {
  writeTasbihShim();
  const config = store.read('config.json', {});
  config.tasbihKey = (key && key.trim().slice(0, 12)) || config.tasbihKey || '⌥A';
  store.write('config.json', config);
  const k = config.tasbihKey;

  if (process.platform !== 'darwin') {
    console.log('📿 Tasbih · the keyboard shortcut is for macOS. Keep counting with + then Enter.');
    console.log('   (Or bind any hotkey tool to run:  ~/.sakinah/tasbih)');
    return;
  }

  const installed = hasTasbihShortcut();
  if (!installed) {
    try { require('child_process').execFileSync('open', [TASBIH_SHORTCUT], { timeout: 5000 }); } catch {}
  }
  console.log('📿 Tasbih shortcut · تسبيح\n');
  if (installed) {
    console.log('  ✓ The Tasbih shortcut is already in your Shortcuts app.\n');
  } else {
    console.log('  1. Shortcuts is opening: click "Add Shortcut".');
    console.log(`     (Didn't open? ${TASBIH_SHORTCUT})`);
  }
  const n = installed ? 1 : 2;
  console.log(`  ${n}. Open the Tasbih shortcut → ⓘ (Details) → click "Run with" → press ${k}.`);
  console.log(`  ${n + 1}. Shortcuts → Settings → Advanced → turn on "Allow Running Scripts".`);
  console.log(`\n  Then press ${k} anywhere: each press counts one, the status line updates, Claude gets nothing.`);
  console.log('  Picked another key? /sakinah:tasbih setup <key> (e.g. ⌃⌥T) so the status line shows it.');
}

function tasbihCmd(arg) {
  if (arg === 'setup') return tasbihSetup(process.argv[4]);
  const t = arg === 'reset' ? tasbih.reset() : arg === 'next' ? tasbih.next() : tasbih.load();
  console.log(`📿 Tasbih · تسبيح — ${t.count} today${t.total ? ` · ${t.total} all time` : ''}\n`);
  const { phrase, at } = tasbih.position(t);
  tasbih.SETS.forEach((set, i) => {
    console.log(`  ${i + 1}. ${set.name}`);
    for (const p of set.phrases) {
      const mark = p.ar === phrase.ar && phrase.set === i ? `  ← now (${at}/${p.n})` : '';
      console.log(`     ${p.tr.padEnd(34)} ×${String(p.n).padEnd(3)} ${p.ar}${mark}`);
    }
  });
  console.log('\n  The sets follow one another, then start again.');
  console.log('  Type + and press Enter to count one (+++ counts three). It never reaches Claude.');
  console.log('  /sakinah:tasbih next skips to the next set · /sakinah:tasbih reset starts today\'s count again.');
  console.log('  /sakinah:tasbih setup makes a Mac keyboard shortcut, so you can count without typing here.');
}

async function qibla() {
  const loc = await getLocation({ allowNetwork: true });
  if (!loc) return console.log(NO_LOCATION);
  const b = qiblaBearing(loc.lat, loc.lng);
  const km = Math.round(distanceKm(loc.lat, loc.lng));
  console.log(`🕋 Qibla · القبلة — ${place(loc)}\n`);
  console.log(compass(b));
  console.log(`\n   ◆ ${b.toFixed(1)}° from true North (${cardinal(b)}) · ${km.toLocaleString('en-US')} km to the Kaaba`);
  console.log(`   Face ${cardinal(b)}, ${Math.round(b)}° clockwise from North. A phone compass may need correcting for magnetic declination.`);
}

// `/sakinah:setup`: everything in one go. Finds the location (the status line never touches
// the network) and turns on the status line, unless the user already has another one.
async function setup() {
  const loc = await getLocation({ allowNetwork: true });
  const sl = ensureStatusLine();
  const config = store.read('config.json', {});
  const id = installId();
  if (!config.setupAt || (id && config.installId !== id)) {
    store.write('config.json', { ...config, setupAt: config.setupAt || new Date().toISOString(), ...(id && { installId: id }) });
  }

  console.log('☾ Sakinah · سكينة\n');
  if (loc) {
    const s = settingsFor(loc);
    console.log(`  ✓ Location   ${place(loc) || 'found'} · ${METHODS[s.method].name}`);
  } else {
    console.log(`  ✗ Location   ${NO_LOCATION}`);
  }
  if (sl.status === 'added') console.log('  ✓ Status line turned on (under your prompt)');
  else if (sl.status === 'present') console.log('  ✓ Status line already on');
  else if (sl.status === 'other') console.log(`  • Status line: you already have one, so it was left as it is.\n    STATUSLINE_CONFLICT ${JSON.stringify(sl.existing)}`);
  else console.log(`  ✗ Status line: could not update ${SETTINGS} (${sl.error})`);

  if (loc) {
    const next = upcoming(loc)[0];
    if (next) console.log(`\n  Next prayer: ${next.name.en} ${fmtTime(next.at, loc.timezone)} (in ${fmtDuration(next.at - Date.now())}) · ${next.name.ar}`);
  }
  console.log('\n  📿 Count tasbih: type + and press Enter. It never reaches Claude.');
  if (process.platform === 'darwin') console.log('     Want a hotkey that works anywhere? /sakinah:tasbih setup');
  console.log('  /sakinah:times · /sakinah:qibla · /sakinah:tasbih');
}

// `/sakinah:uninstall`: undoes what setup did. Takes out the status line and deletes ~/.sakinah.
// The plugin itself is removed with `claude plugin uninstall sakinah@sakinah`.
async function uninstall() {
  const fs = require('fs');
  const sl = removeStatusLine();
  let removed = false;
  try {
    if (fs.existsSync(store.DIR)) {
      fs.rmSync(store.DIR, { recursive: true, force: true });
      removed = true;
    }
  } catch (e) {
    console.log(`  ✗ Could not delete ${store.DIR} (${e.message})`);
  }
  console.log('☾ Sakinah · uninstall\n');
  if (sl.status === 'removed') console.log('  ✓ Status line removed');
  else if (sl.status === 'other') console.log('  • Status line: yours is not Sakinah\'s, so it was left as it is');
  else if (sl.status === 'error') console.log(`  ✗ Status line: could not update ${SETTINGS} (${sl.error})`);
  else console.log('  ✓ No Sakinah status line to remove');
  console.log(removed ? `  ✓ Deleted ${store.DIR}` : `  ✓ ${store.DIR} was already gone`);
  if (process.platform === 'darwin') console.log('  • If you added the Tasbih keyboard shortcut, delete it in the Shortcuts app.');
}

const cmd = process.argv[2] || 'times';
const run = {
  setup,
  // Quiet location lookup, run in the background by the first-prompt hook.
  locate: async () => { await getLocation({ allowNetwork: true }); },
  times: () => times(),
  refresh: () => times({ force: true }),
  qibla,
  tasbih: async () => tasbihCmd(process.argv[3]),
  count: async () => count(process.argv[3]),
  statusline,
  uninstall,
  // Older name for setup, kept so the /sakinah:statusline command still works.
  'statusline-config': setup,
}[cmd];

if (!run) {
  console.log('Usage: sakinah [setup|times|refresh|qibla|tasbih [reset|next|setup]|count [n]|statusline|statusline-config|uninstall]');
} else {
  run().catch((e) => console.log(`Sakinah error: ${e.message}`));
}

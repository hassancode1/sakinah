#!/usr/bin/env node
// Claude Code hook entry point.
//   session-start : refresh IP location (cached 24h), show next prayer + a tawakkul reminder
//   check         : gentle notice once per prayer, when it is <= 20 min away
//   prompt        : a prompt of only `+` counts tasbih (and is kept from Claude); otherwise `check`
//
// Output is a `systemMessage` only: shown to the user, never added to Claude's context.
// Any error stays silent so a reminder can never break someone's session.

const fs = require('fs');
const path = require('path');
const store = require('./store');
const { getLocation } = require('./location');
const { upcoming, settingsFor, fmtTime, fmtDuration, arabicMinutes } = require('./schedule');
const { TAWAKKUL, PRAYER_REMINDERS, pick } = require('./content');
const { writeShim, writeTasbihShim } = require('./shim');
const { ensureStatusLine, installId, isInstalled } = require('./settings');
const tasbih = require('./tasbih');
const { shape } = require('./arabic');

const say = (msg) => process.stdout.write(JSON.stringify({ systemMessage: msg }));

// First run after install: turn on the status line, so there is nothing to set up.
// Runs from SessionStart, or from the first prompt when the plugin was installed mid-session
// (SessionStart has already passed then). Once per install: a user who removes the status
// line later does not get it back on an update, but a reinstall sets things up again.
// Returns the status line result, or null if already done.
function firstRunSetup() {
  try {
    const config = store.read('config.json', {});
    const id = installId();
    if (config.setupAt && (!id || config.installId === id)) return null;
    if (config.setupAt && !config.installId) {
      // Set up by 0.5.1 or older, which kept no install id: record it, nothing to redo.
      store.write('config.json', { ...config, installId: id });
      return null;
    }
    const status = ensureStatusLine().status;
    store.write('config.json', { ...config, setupAt: new Date().toISOString(), ...(id && { installId: id }) });
    return status;
  } catch {
    return null;
  }
}

// Keep the shims pointing at this install. After an update or a reinstall the old cache
// folder can be gone, and the status line would show nothing until this runs.
function refreshShims() {
  try {
    if (fs.existsSync(path.join(store.DIR, 'statusline.js'))) writeShim();
    if (fs.existsSync(path.join(store.DIR, 'tasbih'))) writeTasbihShim();
  } catch {}
}

const STATUS_ON = 'Status line is on: the next prayer, your tasbih and a dua, under your prompt.';
const STATUS_OTHER = 'You already have a status line, so it was left as it is. /sakinah:setup offers to switch.';

async function sessionStart() {
  refreshShims();
  const firstRun = firstRunSetup();
  const loc = await getLocation({ allowNetwork: true });
  const t = pick(TAWAKKUL);
  const lines = [`☾ Sakinah · سكينة`];
  if (firstRun === 'added') lines.push(STATUS_ON);
  if (firstRun === 'other') lines.push(STATUS_OTHER);
  if (loc) {
    const next = upcoming(loc)[0];
    if (next) {
      lines.push(
        `Next: ${next.name.en} ${fmtTime(next.at, loc.timezone)} (in ${fmtDuration(next.at - Date.now())}) · الصلاة القادمة: ${next.name.ar}`
      );
    }
  }
  lines.push(t.ar, t.tr, `${t.en} — ${t.ref}`);
  const today = tasbih.load().count;
  const key = loc ? settingsFor(loc).tasbihKey : null;
  const how = key ? `press ${key} to count` : 'type + and press Enter to count';
  lines.push(`📿 Tasbih: ${how}${today ? ` · ${today} today` : ''} · /sakinah:tasbih`);
  say(lines.join('\n'));
}

async function check() {
  const loc = await getLocation({ allowNetwork: false });
  if (!loc) return;
  const { leadMinutes } = settingsFor(loc);
  const now = Date.now();
  const next = upcoming(loc)[0];
  if (!next) return;

  const msLeft = next.at - now;
  if (msLeft > leadMinutes * 60000) return;

  const state = store.read('state.json', { notified: {} });
  const id = `${next.date}:${next.key}`;
  if (state.notified[id]) return;

  // Remember this one; keep only the last few entries.
  state.notified[id] = now;
  state.notified = Object.fromEntries(Object.entries(state.notified).sort((a, b) => b[1] - a[1]).slice(0, 20));
  store.write('state.json', state);

  const mins = Math.max(1, Math.round(msLeft / 60000));
  const r = pick(PRAYER_REMINDERS);
  say(
    [
      `🕌 ${next.name.en} in ${mins} min (${fmtTime(next.at, loc.timezone)}) · بقي ${arabicMinutes(mins)} على صلاة ${next.name.ar}`,
      r.ar,
      r.tr,
      `${r.en} — ${r.ref}`,
    ].join('\n')
  );
}

function readStdin() {
  return new Promise((resolve) => {
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (c) => (data += c));
    process.stdin.on('end', () => resolve(data));
    process.stdin.on('error', () => resolve(''));
  });
}

// A prompt of only `+` is a tasbih press: count it and block the prompt, so it costs no tokens.
async function prompt() {
  let input = {};
  try { input = JSON.parse(await readStdin()); } catch {}
  refreshShims();
  const firstRun = firstRunSetup();
  if (firstRun) {
    // Find the location in the background: the hook must answer quickly, and the
    // status line picks the location up within a second once it is saved.
    try {
      require('child_process')
        .spawn(process.execPath, [path.join(__dirname, 'cli.js'), 'locate'], { detached: true, stdio: 'ignore' })
        .unref();
    } catch {}
  }
  const n = tasbih.parse(input.prompt);
  if (!n && firstRun) {
    const lines = ['☾ Sakinah is installed · سكينة'];
    if (firstRun === 'added') lines.push(STATUS_ON);
    if (firstRun === 'other') lines.push(STATUS_OTHER);
    lines.push('📿 Tasbih: type + and press Enter to count · /sakinah:times for today\'s prayers');
    return say(lines.join('\n'));
  }
  if (!n) return check();
  const t = tasbih.add(n);
  const { phrase, done, setDone, set } = tasbih.said(t);
  const step = done === phrase.n ? `✓ ${phrase.tr} ×${phrase.n} complete` : `${phrase.tr}  ${done}/${phrase.n}`;
  const round = setDone && set.phrases.length > 1 ? ` · ${set.name} done` : '';
  process.stdout.write(JSON.stringify({
    decision: 'block',
    reason: `◦ ${shape(phrase.ar)}  ${step}${round} · today ${t.count}`,
  }));
}

const cmd = process.argv[2];
// Uninstalled during this session: the hooks can still fire until it ends. Do nothing,
// so ~/.sakinah and the status line are not brought back.
if (isInstalled() === false) process.exit(0);
({ 'session-start': sessionStart, prompt }[cmd] || check)().catch(() => {}).finally(() => process.exit(0));

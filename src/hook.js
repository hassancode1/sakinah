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
const { ensureStatusLine } = require('./settings');
const tasbih = require('./tasbih');
const { shape } = require('./arabic');

const say = (msg) => process.stdout.write(JSON.stringify({ systemMessage: msg }));

async function sessionStart() {
  // Keep the status line shim pointing at this (possibly updated) install.
  try {
    if (fs.existsSync(path.join(store.DIR, 'statusline.js'))) writeShim();
    if (fs.existsSync(path.join(store.DIR, 'tasbih'))) writeTasbihShim();
  } catch {}
  // First session after install: turn on the status line, so there is nothing to set up.
  // Only once, so a user who later removes it does not get it back.
  let firstRun = null;
  try {
    const config = store.read('config.json', {});
    if (!config.setupAt) {
      firstRun = ensureStatusLine().status;
      store.write('config.json', { ...config, setupAt: new Date().toISOString() });
    }
  } catch {}
  const loc = await getLocation({ allowNetwork: true });
  const t = pick(TAWAKKUL);
  const lines = [`☾ Sakinah · سكينة`];
  if (firstRun === 'added') lines.push('Status line is on: the next prayer, your tasbih and a dua, under your prompt.');
  if (firstRun === 'other') lines.push('You already have a status line, so it was left as it is. /sakinah:setup offers to switch.');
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
  const n = tasbih.parse(input.prompt);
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
({ 'session-start': sessionStart, prompt }[cmd] || check)().catch(() => {}).finally(() => process.exit(0));

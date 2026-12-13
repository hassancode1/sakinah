// Turns on the Sakinah status line in Claude Code's user settings (~/.claude/settings.json).
// It only adds one when the user has none: an existing status line is never replaced.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { writeShim } = require('./shim');

const SETTINGS = path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'settings.json');

const isOurs = (sl) => Boolean(sl && typeof sl.command === 'string' && sl.command.includes('.sakinah'));

/**
 * @returns {{status: 'added' | 'present' | 'other' | 'error', existing?: object, error?: string}}
 */
function ensureStatusLine() {
  const shim = writeShim();
  let settings = {};
  try {
    settings = JSON.parse(fs.readFileSync(SETTINGS, 'utf8'));
  } catch (e) {
    // No settings file yet is fine; one we cannot parse is left alone.
    if (e.code !== 'ENOENT') return { status: 'error', error: e.message };
  }
  if (!settings || typeof settings !== 'object' || Array.isArray(settings)) return { status: 'error', error: 'settings.json is not an object' };
  if (isOurs(settings.statusLine)) return { status: 'present' };
  if (settings.statusLine) return { status: 'other', existing: settings.statusLine };

  settings.statusLine = { type: 'command', command: `node "${shim}"`, refreshInterval: 1 };
  try {
    fs.mkdirSync(path.dirname(SETTINGS), { recursive: true });
    const tmp = `${SETTINGS}.sakinah.${process.pid}.tmp`;
    fs.writeFileSync(tmp, `${JSON.stringify(settings, null, 2)}\n`);
    fs.renameSync(tmp, SETTINGS);
  } catch (e) {
    return { status: 'error', error: e.message };
  }
  return { status: 'added' };
}

// Takes Sakinah's status line out of the user settings. Someone else's is left alone.
function removeStatusLine() {
  let settings;
  try {
    settings = JSON.parse(fs.readFileSync(SETTINGS, 'utf8'));
  } catch (e) {
    return e.code === 'ENOENT' ? { status: 'none' } : { status: 'error', error: e.message };
  }
  if (!settings || typeof settings !== 'object' || !settings.statusLine) return { status: 'none' };
  if (!isOurs(settings.statusLine)) return { status: 'other' };
  delete settings.statusLine;
  try {
    const tmp = `${SETTINGS}.sakinah.${process.pid}.tmp`;
    fs.writeFileSync(tmp, `${JSON.stringify(settings, null, 2)}\n`);
    fs.renameSync(tmp, SETTINGS);
  } catch (e) {
    return { status: 'error', error: e.message };
  }
  return { status: 'removed' };
}

// Is this copy of the plugin still in Claude Code's install record?
// False once uninstalled; null if the record cannot be read, or if this copy was not
// installed from a marketplace at all (a local --plugin-dir checkout while developing).
function isInstalled() {
  try {
    const root = path.dirname(__dirname);
    const base = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
    if (!root.startsWith(path.join(base, 'plugins') + path.sep)) return null;
    const record = JSON.parse(fs.readFileSync(path.join(base, 'plugins', 'installed_plugins.json'), 'utf8'));
    for (const entries of Object.values(record.plugins || {})) {
      for (const e of [].concat(entries)) {
        if (e && e.installPath && path.resolve(e.installPath) === root) return true;
      }
    }
    return false;
  } catch {
    return null;
  }
}

// When this copy of the plugin was installed, from Claude Code's install record.
// A reinstall gets a new installedAt; an update keeps it (only lastUpdated changes).
// Null if the record cannot be read: then setup simply runs once, as before.
function installId() {
  try {
    const root = path.dirname(__dirname);
    const base = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
    const record = JSON.parse(fs.readFileSync(path.join(base, 'plugins', 'installed_plugins.json'), 'utf8'));
    for (const entries of Object.values(record.plugins || {})) {
      for (const e of [].concat(entries)) {
        if (e && e.installPath && path.resolve(e.installPath) === root) return e.installedAt || null;
      }
    }
  } catch {}
  return null;
}

module.exports = { ensureStatusLine, removeStatusLine, installId, isInstalled, SETTINGS };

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

module.exports = { ensureStatusLine, SETTINGS };

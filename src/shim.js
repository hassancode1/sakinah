// The status line runs ~/.sakinah/statusline.js, a tiny shim pointing at the current
// plugin install. The session-start hook rewrites it, so the user's statusLine setting
// keeps working when the plugin updates to a new version (new cache folder).
const fs = require('fs');
const path = require('path');
const { DIR } = require('./store');

function writeShim() {
  fs.mkdirSync(DIR, { recursive: true });
  const file = path.join(DIR, 'statusline.js');
  const target = path.join(__dirname, 'cli.js');
  const content = `process.argv[2] = 'statusline';\nrequire(${JSON.stringify(target)});\n`;
  let current = null;
  try { current = fs.readFileSync(file, 'utf8'); } catch {}
  if (current !== content) fs.writeFileSync(file, content);
  return file;
}

// ~/.sakinah/tasbih: counts one dhikr from anywhere (a Mac Shortcut, a terminal).
// It names the exact node binary, because Shortcuts runs scripts with a bare PATH.
// Same path on every machine, so one shared Shortcut works for everyone.
function writeTasbihShim() {
  fs.mkdirSync(DIR, { recursive: true });
  const file = path.join(DIR, 'tasbih');
  const target = path.join(__dirname, 'cli.js');
  // The node that ran setup first; common install spots after, in case it moved (e.g. brew upgrade).
  const nodes = [process.execPath, '/opt/homebrew/bin/node', '/usr/local/bin/node', '/usr/bin/node'];
  const content = [
    '#!/bin/sh',
    `for n in ${nodes.map((n) => JSON.stringify(n)).join(' ')}; do`,
    `  [ -x "$n" ] && exec "$n" ${JSON.stringify(target)} count "$@"`,
    'done',
    'echo "Sakinah: node not found" >&2; exit 1',
    '',
  ].join('\n');
  let current = null;
  try { current = fs.readFileSync(file, 'utf8'); } catch {}
  if (current !== content) fs.writeFileSync(file, content);
  fs.chmodSync(file, 0o755);
  return file;
}

module.exports = { writeShim, writeTasbihShim };

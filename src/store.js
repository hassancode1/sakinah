// Small JSON store in ~/.sakinah
const fs = require('fs');
const os = require('os');
const path = require('path');

const DIR = process.env.SAKINAH_HOME || path.join(os.homedir(), '.sakinah');

function read(name, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(path.join(DIR, name), 'utf8'));
  } catch {
    return fallback;
  }
}

function write(name, data) {
  fs.mkdirSync(DIR, { recursive: true });
  const file = path.join(DIR, name);
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, file);
}

module.exports = { DIR, read, write };

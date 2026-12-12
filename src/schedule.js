// Ties location + config + calculation together.
const store = require('./store');
const { computeTimes, defaultsForCountry, METHODS } = require('./praytimes');
const { PRAYER_NAMES } = require('./content');

const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

function localDate(now, timeZone) {
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(now)
    .split('-')
    .map(Number);
  return { y, m, d };
}

function addDays({ y, m, d }, n) {
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}

const dateKey = ({ y, m, d }) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const isFriday = ({ y, m, d }) => new Date(Date.UTC(y, m - 1, d)).getUTCDay() === 5;

function settingsFor(loc) {
  const config = store.read('config.json', {});
  const defaults = defaultsForCountry(loc.country);
  const method = METHODS[config.method] ? config.method : defaults.method;
  const asr = config.asr === 'Hanafi' || config.asr === 'Standard' ? config.asr : defaults.asr;
  const leadMinutes = Number.isFinite(config.leadMinutes) ? config.leadMinutes : 20;
  // How often the status-line dhikr changes, in minutes (1–1440). Default 5.
  const dhikrMinutes = Number.isFinite(config.dhikrMinutes) ? Math.min(1440, Math.max(1, config.dhikrMinutes)) : 5;
  const harakat = config.harakat === true; // vowel marks in the status line; off by default for legibility
  // The ✦ row: 'both' (encouragement and duas taking turns), 'encouragement' or 'duas'.
  const words = ['encouragement', 'duas'].includes(config.words) ? config.words : 'both';
  // The tasbih key shown in the status line: set by `/sakinah:tasbih setup`, else none (type +).
  const tasbihKey = typeof config.tasbihKey === 'string' && config.tasbihKey.trim() ? config.tasbihKey.trim().slice(0, 12) : null;
  const transliteration = config.transliteration === true; // on the ✦ row; off by default to keep it short
  return { method, asr, leadMinutes, dhikrMinutes, harakat, words, tasbihKey, transliteration };
}

/** Times for one local date, as a list of { key, name, date, at } */
function dayTimes(loc, date, settings, { includeSunrise = false } = {}) {
  const t = computeTimes(date, loc.lat, loc.lng, settings.method, settings.asr);
  const keys = includeSunrise ? ['fajr', 'sunrise', ...PRAYERS.slice(1)] : PRAYERS;
  return keys.map((key) => {
    const nameKey = key === 'dhuhr' && isFriday(date) ? 'jumuah' : key;
    return { key, name: PRAYER_NAMES[nameKey], date: dateKey(date), at: t[key] };
  });
}

/** Today's remaining prayers followed by tomorrow's. */
function upcoming(loc, now = new Date()) {
  const settings = settingsFor(loc);
  const today = localDate(now, loc.timezone);
  return [...dayTimes(loc, today, settings), ...dayTimes(loc, addDays(today, 1), settings)].filter(
    (p) => p.at > now
  );
}

/** The prayer that last began (or null) and the next one, for progress bars. */
function around(loc, now = new Date()) {
  const settings = settingsFor(loc);
  const today = localDate(now, loc.timezone);
  const all = [-1, 0, 1].flatMap((n) => dayTimes(loc, addDays(today, n), settings));
  const i = all.findIndex((p) => p.at > now);
  return { prev: all[i - 1] || null, next: all[i] };
}

function fmtTime(date, timeZone) {
  return date.toLocaleTimeString('en-US', { timeZone, hour: 'numeric', minute: '2-digit' });
}

function fmtDuration(ms) {
  const mins = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(mins / 60);
  return h ? `${h}h ${mins % 60}m` : `${mins}m`;
}

const toArabicDigits = (n) => n.toLocaleString('ar-EG');

function arabicMinutes(n) {
  if (n === 1) return 'دقيقة واحدة';
  if (n === 2) return 'دقيقتان';
  if (n >= 3 && n <= 10) return `${toArabicDigits(n)} دقائق`;
  return `${toArabicDigits(n)} دقيقة`;
}

module.exports = { around, upcoming, dayTimes, settingsFor, localDate, fmtTime, fmtDuration, arabicMinutes, METHODS };

// Tasbih counter. Type `+` and press Enter to count one (`+++` counts three), or press the
// keyboard shortcut (~/.sakinah/tasbih). A `+` prompt is caught by the UserPromptSubmit hook,
// so it never reaches Claude.
//
// The counter goes through sets of dhikr, one after another, then starts again:
//   1. Tasbih of Fatimah: SubhanAllah ×33, Alhamdulillah ×33, Allahu Akbar ×34 (Bukhari 3705)
//   2. Istighfar ×100 (Muslim 2702)
//   3. SubhanAllahi wa bihamdih ×100 (Bukhari 6405)
//   4. La ilaha illa Allah ×100 (Tirmidhi 3383)
//   5. Salawat on the Prophet ﷺ ×100 (Muslim 408)
//   6. La hawla wa la quwwata illa billah ×100 (Bukhari 6384)
// Where a hadith gives no number, 100 is used as a round count.
// The count is kept per day. `/sakinah:tasbih next` skips to the next set.
const store = require('./store');

const SETS = [
  {
    name: 'Tasbih of Fatimah',
    phrases: [
      { ar: 'سُبْحَانَ اللَّهِ', tr: 'Subḥān Allāh', en: 'Glory be to Allah', n: 33 },
      { ar: 'الْحَمْدُ لِلَّهِ', tr: 'Al-ḥamdu lillāh', en: 'All praise is for Allah', n: 33 },
      { ar: 'اللَّهُ أَكْبَرُ', tr: 'Allāhu akbar', en: 'Allah is the Greatest', n: 34 },
    ],
  },
  { name: 'Istighfar', phrases: [{ ar: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ', tr: 'Astaghfirullāh', en: 'I seek Allah’s forgiveness and repent to Him', n: 100 }] },
  { name: 'Tasbih and hamd', phrases: [{ ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', tr: 'Subḥān Allāhi wa biḥamdih', en: 'Glory be to Allah and His is the praise', n: 100 }] },
  { name: 'Tahlil', phrases: [{ ar: 'لَا إِلَٰهَ إِلَّا اللَّهُ', tr: 'Lā ilāha illā Allāh', en: 'None is worthy of worship but Allah', n: 100 }] },
  { name: 'Salawat', phrases: [{ ar: 'اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ', tr: 'Allāhumma ṣalli ʿalā Muḥammad', en: 'O Allah, send blessings upon Muhammad ﷺ', n: 100 }] },
  { name: 'Hawqala', phrases: [{ ar: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', tr: 'Lā ḥawla wa lā quwwata illā billāh', en: 'No might nor power except with Allah', n: 100 }] },
];

// Every phrase in order, each knowing its set and whether it ends that set.
const CYCLE = SETS.flatMap((set, si) =>
  set.phrases.map((p, pi) => ({ ...p, set: si, last: pi === set.phrases.length - 1 }))
);
const CYCLE_SIZE = CYCLE.reduce((a, p) => a + p.n, 0);
const ROUND = SETS[0].phrases; // kept for older callers

const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local

function load() {
  const t = store.read('tasbih.json', null);
  if (!t || t.day !== today()) return { day: today(), count: 0, skip: 0, total: t?.total || 0 };
  return { skip: 0, ...t };
}

// Where a place in the cycle falls: which phrase, how far into it, and where that phrase starts.
function locate(index) {
  let i = ((index % CYCLE_SIZE) + CYCLE_SIZE) % CYCLE_SIZE;
  let start = 0;
  for (const p of CYCLE) {
    if (i < p.n) return { phrase: p, at: i, start };
    i -= p.n;
    start += p.n;
  }
}

// The next phrase to say, and how many of it are done. Accepts a tasbih record or a bare count.
function position(t) {
  const { count, skip } = typeof t === 'number' ? { count: t, skip: 0 } : t;
  const { phrase, at } = locate(count + (skip || 0));
  return { phrase, at, set: SETS[phrase.set] };
}

// The phrase just said, e.g. Subḥān Allāh 12/33. Null before the first count.
function said(t) {
  const { count, skip } = typeof t === 'number' ? { count: t, skip: 0 } : t;
  if (count === 0) return null;
  const { phrase, at } = locate(count + (skip || 0) - 1);
  const done = at + 1;
  return { phrase, done, setDone: done === phrase.n && phrase.last, set: SETS[phrase.set] };
}

// `+`, `++`, `+ + +`: a count. Anything else: not a tasbih prompt.
function parse(prompt) {
  const s = String(prompt || '').trim();
  if (!/^[+\s]+$/.test(s)) return 0;
  return (s.match(/\+/g) || []).length;
}

function add(n) {
  const t = load();
  t.count += n;
  t.total += n;
  t.at = Date.now(); // when the last count happened, so a finished set can show ✓ briefly
  store.write('tasbih.json', t);
  return t;
}

function reset() {
  const t = load();
  t.count = 0;
  t.skip = 0;
  store.write('tasbih.json', t);
  return t;
}

// Jump to the start of the next set. Today's count stays as it is.
function next() {
  const t = load();
  const index = t.count + t.skip;
  const { phrase } = locate(index);
  const cycleStart = index - (((index % CYCLE_SIZE) + CYCLE_SIZE) % CYCLE_SIZE);
  t.skip += cycleStart + sumUntilSetEnd(phrase) - index;
  t.at = 0;
  store.write('tasbih.json', t);
  return t;
}

// Cycle index just past the end of the set that `phrase` belongs to.
function sumUntilSetEnd(phrase) {
  let sum = 0;
  for (const p of CYCLE) {
    sum += p.n;
    if (p.set === phrase.set && p.last) return sum;
  }
  return sum;
}

module.exports = { SETS, CYCLE, CYCLE_SIZE, ROUND, load, add, reset, next, parse, position, said };

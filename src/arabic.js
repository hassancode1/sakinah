// Many terminals lay Arabic out right-to-left but don't join the letters, so text shows
// as separate letters. shape() swaps each letter for its joined form (Unicode
// presentation forms), which looks right everywhere, including terminals that shape natively.

// Letters in Unicode order, with how many forms each has in the presentation-forms block:
// 1 = isolated only, 2 = isolated/final (joins to the previous letter only), 4 = also initial/medial.
const LETTERS = 'ءآأؤإئابةتثجحخدذرزسشصضطظعغفقكلمنهوىي';
const COUNTS = [1, 2, 2, 2, 2, 4, 2, 4, 2, 4, 4, 4, 4, 4, 2, 2, 2, 2, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 2, 2, 4];
const FORMS = {};
let code = 0xfe80;
[...LETTERS].forEach((ch, i) => {
  FORMS[ch] = Array.from({ length: COUNTS[i] }, (_, k) => String.fromCharCode(code + k)); // iso, fin, ini, med
  code += COUNTS[i];
});
const LAM_ALEF = { 'آ': [0xfef5, 0xfef6], 'أ': [0xfef7, 0xfef8], 'إ': [0xfef9, 0xfefa], 'ا': [0xfefb, 0xfefc] };

const isMark = (c) => /[ً-ٰٟۖ-ۭ]/.test(c);
const isLetter = (c) => c in FORMS;
const joinsForward = (c) => isLetter(c) && FORMS[c].length === 4;

function shape(text) {
  const ch = [...text];
  // Nearest letter before/after i, skipping vowel marks; null at a word break.
  const near = (i, step) => {
    for (let j = i + step; j >= 0 && j < ch.length; j += step) {
      if (isMark(ch[j])) continue;
      return isLetter(ch[j]) ? j : null;
    }
    return null;
  };
  let out = '';
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i];
    if (!isLetter(c)) { out += c; continue; }
    const p = near(i, -1), n = near(i, 1);
    const joinPrev = p !== null && joinsForward(ch[p]) && FORMS[c].length > 1;

    if (c === 'ل' && n !== null && LAM_ALEF[ch[n]]) {
      out += String.fromCharCode(LAM_ALEF[ch[n]][joinPrev ? 1 : 0]);
      for (let j = i + 1; j < ch.length; j++) {
        if (j === n) continue;
        if (j > n && !isMark(ch[j])) { i = j - 1; break; }
        out += ch[j];
        i = j;
      }
      continue;
    }
    const joinNext = joinsForward(c) && n !== null;
    const f = FORMS[c];
    out += f.length === 4 ? f[joinPrev ? (joinNext ? 3 : 1) : joinNext ? 2 : 0] : f[joinPrev ? 1 : 0];
  }
  return out;
}

// Vowel marks (harakat) stack above and below letters and are hard to read at terminal size.
const stripMarks = (text) => [...text].filter((c) => !isMark(c)).join('');

module.exports = { shape, stripMarks };

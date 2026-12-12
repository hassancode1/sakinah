// Hijri (Umm al-Qura) date in English, from Node's built-in Intl. No dependencies.
const MONTHS = [
  'Muharram', 'Safar', "Rabi' al-Awwal", "Rabi' al-Thani", 'Jumada al-Ula', 'Jumada al-Akhirah',
  'Rajab', "Sha'ban", 'Ramadan', 'Shawwal', "Dhu al-Qa'dah", 'Dhu al-Hijjah',
];

function hijri(now = new Date(), timeZone) {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      timeZone, day: 'numeric', month: 'numeric', year: 'numeric',
    }).formatToParts(now);
    const get = (t) => Number(parts.find((p) => p.type === t)?.value);
    const day = get('day'), month = get('month'), year = get('year');
    if (!day || !month || !year) return null;
    return { day, month, year, monthName: MONTHS[month - 1], text: `${day} ${MONTHS[month - 1]} ${year} AH` };
  } catch {
    return null; // Node built without full ICU
  }
}

module.exports = { hijri };

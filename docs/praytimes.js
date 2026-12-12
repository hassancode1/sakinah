// Browser copy of src/praytimes.js (same maths as the plugin). Regenerate with: npm-free sed, see git log.
(function () {
// Prayer time calculation — zero dependencies.
// Based on the standard astronomical method used by PrayTimes.org.

const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
const fix = (a, b) => {
  a = a - b * Math.floor(a / b);
  return a < 0 ? a + b : a;
};
const sin = (d) => Math.sin(rad(d));
const cos = (d) => Math.cos(rad(d));
const tan = (d) => Math.tan(rad(d));
const arcsin = (x) => deg(Math.asin(x));
const arccos = (x) => deg(Math.acos(x));
const arctan2 = (y, x) => deg(Math.atan2(y, x));
const arccot = (x) => deg(Math.atan(1 / x));

// fajr/isha are sun depression angles; ishaMinutes = fixed minutes after maghrib.
const METHODS = {
  MWL: { name: 'Muslim World League', fajr: 18, isha: 17 },
  ISNA: { name: 'ISNA (North America)', fajr: 15, isha: 15 },
  Egypt: { name: 'Egyptian General Authority', fajr: 19.5, isha: 17.5 },
  Makkah: { name: 'Umm al-Qura, Makkah', fajr: 18.5, ishaMinutes: 90 },
  Karachi: { name: 'University of Islamic Sciences, Karachi', fajr: 18, isha: 18 },
  Gulf: { name: 'Gulf Region', fajr: 19.5, ishaMinutes: 90 },
  Kuwait: { name: 'Kuwait', fajr: 18, isha: 17.5 },
  Qatar: { name: 'Qatar', fajr: 18, ishaMinutes: 90 },
  Turkey: { name: 'Diyanet, Turkey', fajr: 18, isha: 17 },
  Singapore: { name: 'MUIS / JAKIM (SE Asia)', fajr: 20, isha: 18 },
  Algeria: { name: 'Algeria', fajr: 18, isha: 17 },
  Morocco: { name: 'Morocco', fajr: 19, isha: 17 },
  Tunisia: { name: 'Tunisia', fajr: 18, isha: 18 },
};

const COUNTRY_METHOD = {
  SA: 'Makkah', YE: 'Makkah',
  AE: 'Gulf', OM: 'Gulf', BH: 'Gulf',
  KW: 'Kuwait', QA: 'Qatar',
  EG: 'Egypt', SY: 'Egypt', LB: 'Egypt', IQ: 'Egypt', JO: 'Egypt', PS: 'Egypt',
  LY: 'Egypt', SD: 'Egypt', SS: 'Egypt',
  US: 'ISNA', CA: 'ISNA',
  PK: 'Karachi', IN: 'Karachi', BD: 'Karachi', AF: 'Karachi',
  TR: 'Turkey',
  MY: 'Singapore', SG: 'Singapore', ID: 'Singapore', BN: 'Singapore',
  DZ: 'Algeria', MA: 'Morocco', TN: 'Tunisia',
};
const HANAFI_COUNTRIES = new Set(['PK', 'IN', 'BD', 'AF']);

function defaultsForCountry(cc) {
  const code = (cc || '').toUpperCase();
  return {
    method: COUNTRY_METHOD[code] || 'MWL',
    asr: HANAFI_COUNTRIES.has(code) ? 'Hanafi' : 'Standard',
  };
}

function julian(y, m, d) {
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
}

function sunPosition(jd) {
  const D = jd - 2451545.0;
  const g = fix(357.529 + 0.98560028 * D, 360);
  const q = fix(280.459 + 0.98564736 * D, 360);
  const L = fix(q + 1.915 * sin(g) + 0.02 * sin(2 * g), 360);
  const e = 23.439 - 0.00000036 * D;
  const RA = arctan2(cos(e) * sin(L), cos(L)) / 15;
  return { decl: arcsin(sin(e) * sin(L)), eqt: q / 15 - fix(RA, 24) };
}

/**
 * Compute prayer times for a calendar date at a location.
 * @param {{y:number,m:number,d:number}} date  local calendar date
 * @returns {{fajr,sunrise,dhuhr,asr,maghrib,isha}} Date objects (absolute instants)
 */
function computeTimes(date, lat, lng, methodKey = 'MWL', asrMode = 'Standard') {
  const method = METHODS[methodKey] || METHODS.MWL;
  const asrFactor = asrMode === 'Hanafi' ? 2 : 1;
  const jDate = julian(date.y, date.m, date.d) - lng / (15 * 24);

  const midDay = (t) => fix(12 - sunPosition(jDate + t).eqt, 24);
  const angleTime = (angle, t, ccw) => {
    const { decl } = sunPosition(jDate + t);
    const v = (-sin(angle) - sin(decl) * sin(lat)) / (cos(decl) * cos(lat));
    const T = arccos(v) / 15;
    return midDay(t) + (ccw ? -T : T);
  };
  const asrTime = (t) => {
    const { decl } = sunPosition(jDate + t);
    return angleTime(-arccot(asrFactor + tan(Math.abs(lat - decl))), t, false);
  };

  // Times in local solar hours; refine twice.
  let t = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, maghrib: 18, isha: 18 };
  for (let i = 0; i < 2; i++) {
    const p = (h) => h / 24;
    t = {
      fajr: angleTime(method.fajr, p(t.fajr), true),
      sunrise: angleTime(0.833, p(t.sunrise), true),
      dhuhr: midDay(p(t.dhuhr)),
      asr: asrTime(p(t.asr)),
      maghrib: angleTime(0.833, p(t.maghrib), false),
      isha: method.ishaMinutes ? null : angleTime(method.isha, p(t.isha), false),
    };
    if (method.ishaMinutes) t.isha = t.maghrib + method.ishaMinutes / 60;
  }

  // High-latitude safety (angle-based rule).
  const night = 24 - (t.maghrib - t.sunrise);
  const fajrPortion = (method.fajr / 60) * night;
  if (Number.isNaN(t.fajr) || t.sunrise - t.fajr > fajrPortion) t.fajr = t.sunrise - fajrPortion;
  if (!method.ishaMinutes) {
    const ishaPortion = (method.isha / 60) * night;
    if (Number.isNaN(t.isha) || t.isha - t.maghrib > ishaPortion) t.isha = t.maghrib + ishaPortion;
  }

  // Convert local solar hours -> UTC instants for this date.
  const base = Date.UTC(date.y, date.m - 1, date.d);
  const out = {};
  for (const [k, h] of Object.entries(t)) {
    const ms = base + (h - lng / 15) * 3600e3;
    out[k] = new Date(Math.round(ms / 60000) * 60000);
  }
  return out;
}

window.PrayTimes = { computeTimes, defaultsForCountry, METHODS };
})();

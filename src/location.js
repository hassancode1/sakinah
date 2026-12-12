// Location from the user's IP address, cached in ~/.sakinah/location.json.
// Users can override anything in ~/.sakinah/config.json.
const store = require('./store');

const MAX_AGE_MS = 24 * 3600e3;
const TIMEOUT_MS = 3000;

const PROVIDERS = [
  {
    url: 'https://ipwho.is/',
    parse: (j) =>
      j.success === false
        ? null
        : { lat: j.latitude, lng: j.longitude, city: j.city, country: j.country_code, timezone: j.timezone && j.timezone.id },
  },
  {
    url: 'https://ipapi.co/json/',
    parse: (j) =>
      j.error ? null : { lat: j.latitude, lng: j.longitude, city: j.city, country: j.country_code, timezone: j.timezone },
  },
];

async function lookupIp() {
  for (const p of PROVIDERS) {
    try {
      const res = await fetch(p.url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!res.ok) continue;
      const loc = p.parse(await res.json());
      if (loc && Number.isFinite(loc.lat) && Number.isFinite(loc.lng)) return loc;
    } catch {
      // try next provider
    }
  }
  return null;
}

/**
 * @param {{allowNetwork?: boolean, force?: boolean}} opts
 * @returns {Promise<null | {lat,lng,city,country,timezone}>}
 */
async function getLocation({ allowNetwork = false, force = false } = {}) {
  const config = store.read('config.json', {});
  let cached = store.read('location.json');

  const stale = !cached || Date.now() - (cached.fetchedAt || 0) > MAX_AGE_MS;
  const hasManual = Number.isFinite(config.latitude) && Number.isFinite(config.longitude);

  if (!hasManual && allowNetwork && (stale || force)) {
    const fresh = await lookupIp();
    if (fresh) {
      cached = { ...fresh, fetchedAt: Date.now() };
      store.write('location.json', cached);
    }
  }

  const base = cached || {};
  const loc = {
    lat: hasManual ? config.latitude : base.lat,
    lng: hasManual ? config.longitude : base.lng,
    city: config.city || base.city || '',
    country: config.country || base.country || '',
    timezone: config.timezone || base.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
  if (!Number.isFinite(loc.lat) || !Number.isFinite(loc.lng)) return null;
  return loc;
}

module.exports = { getLocation };

// Qibla direction and a terminal compass. Calculated locally, no network.
const KAABA = { lat: 21.4225, lng: 39.8262 };
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;

/** Initial great-circle bearing from (lat,lng) to the Kaaba, degrees clockwise from true North. */
function qiblaBearing(lat, lng) {
  const φ1 = rad(lat), φ2 = rad(KAABA.lat), Δλ = rad(KAABA.lng - lng);
  const y = Math.sin(Δλ);
  const x = Math.cos(φ1) * Math.tan(φ2) - Math.sin(φ1) * Math.cos(Δλ);
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

function distanceKm(lat, lng) {
  const φ1 = rad(lat), φ2 = rad(KAABA.lat);
  const a = Math.sin((φ2 - φ1) / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(rad(KAABA.lng - lng) / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
const cardinal = (b) => POINTS[Math.round(b / 22.5) % 16];

/** ASCII compass with a needle pointing at the bearing. Terminal cells are ~2x taller than wide. */
function compass(bearing) {
  const R = 6, W = R * 4 + 1, H = R * 2 + 1, cx = R * 2, cy = R;
  const grid = Array.from({ length: H }, () => Array(W).fill(' '));
  const put = (x, y, ch) => { if (y >= 0 && y < H && x >= 0 && x < W) grid[y][x] = ch; };

  for (let a = 0; a < 360; a += 3) {
    put(Math.round(cx + Math.sin(rad(a)) * R * 2), Math.round(cy - Math.cos(rad(a)) * R), '·');
  }
  put(cx, 0, 'N'); put(cx, H - 1, 'S'); put(0, cy, 'W'); put(W - 1, cy, 'E');

  const sx = Math.sin(rad(bearing)), sy = -Math.cos(rad(bearing));
  for (let r = 0.5; r < R - 1; r += 0.25) put(Math.round(cx + sx * r * 2), Math.round(cy + sy * r), '•');
  put(Math.round(cx + sx * (R - 1) * 2), Math.round(cy + sy * (R - 1)), '◆');
  put(cx, cy, '◉');
  return grid.map((row) => '   ' + row.join('').trimEnd()).join('\n');
}

module.exports = { qiblaBearing, distanceKm, cardinal, compass };

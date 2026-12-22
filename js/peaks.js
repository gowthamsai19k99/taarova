// Taarova's mountains: one fine ink line, drawn the way a sketchbook would.
// A ridge is a short list of [x, y] points. Rock texture is added between them, always the same for the same seed.
const random = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const split = (a, b, rough, r) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
  if (len < 7) return [b];
  const at = .38 + r() * .24, off = (r() - .5) * len * rough;
  const m = [a[0] + dx * at - (dy / len) * off, a[1] + dy * at + (dx / len) * off];
  return [...split(a, m, rough, r), ...split(m, b, rough, r)];
};
const rock = (pts, rough, r) => pts.slice(1).reduce((out, p, i) => out.concat(split(pts[i], p, rough, r)), [pts[0]]);
const path = pts => 'M' + pts.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L');

// One range. Every point marked with a third value is a summit: it gets a spur and shading on its right side.
function range(points, r, base, paper) {
  const line = rock(points.map(p => p.slice(0, 2)), .2, r);
  let ink = '', fine = '';
  points.filter(p => p[2]).forEach(([x, y, size]) => {
    const h = (base - y) * size, lean = h * (.1 + r() * .14);
    const spur = rock([[x, y], [x + lean * .2, y + h * .3], [x + lean * 1.3, y + h * .55], [x + lean, y + h * .86]], .3, r);
    ink += path(spur);
    // shading: short strokes that fall away from the spur, longer lower down
    const n = Math.round(6 + h / 22);
    for (let i = 0; i < n; i++) {
      const t = .06 + (i / n) * .8, p = spur[Math.min(spur.length - 1, Math.floor(t * spur.length))];
      const l = h * (.06 + t * .24) * (.65 + r() * .6);
      fine += path(rock([p, [p[0] + l * .78, p[1] + l]], .14, r));
    }
    // one quiet line on the lit side, so the left stays open
    const s = [x - h * .16, y + h * .36];
    fine += path(rock([s, [s[0] - h * .03, s[1] + h * .14], [s[0] - h * .15, s[1] + h * .32]], .26, r));
  });
  const last = points[points.length - 1], first = points[0];
  return `<path d="${path(line)}L${last[0]} ${base + 40}L${first[0]} ${base + 40}Z" fill="${paper}" stroke="none"/><path class="ink" pathLength="1" d="${path(line)}" stroke-width="1.5"/><path class="shade" d="${ink}" stroke-width="1.1"/><path class="shade" d="${fine}" stroke-width=".7"/>`;
}
const pen = 'fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round"';

// The long line under the headline: flat ground on the left, rising to the main summit on the right.
export function horizon() {
  const r = random(23);
  return `<svg viewBox="0 0 1000 400" ${pen} aria-hidden="true">
    ${range([[330, 380], [430, 322], [476, 336], [560, 232, .7], [606, 268], [648, 246], [720, 330], [800, 360]], r, 392, '#fff')}
    ${range([[0, 384], [180, 381], [330, 384], [440, 374], [520, 344], [580, 306], [622, 318], [700, 176], [724, 186], [786, 44, .96], [812, 92], [834, 88], [884, 196], [912, 184, .72], [960, 262], [1000, 292]], r, 396, '#fff')}</svg>`;
}

// Stands in where a photo is still missing. The name picks the mountain, so each place keeps its own.
const VIEWS = [
  [[[-10, 270], [70, 214], [120, 236], [190, 168, .6], [260, 250], [410, 282]], [[-10, 296], [60, 280], [130, 226], [166, 234], [246, 122, .95], [272, 154], [300, 150], [350, 234], [410, 262]]],
  [[[-10, 240], [60, 196, .6], [130, 262], [290, 280], [410, 230]], [[-10, 298], [90, 262], [142, 178, .8], [174, 208], [196, 200], [262, 132, .95], [300, 196], [336, 214], [410, 276]]],
  [[[150, 290], [250, 214], [284, 224], [338, 176, .65], [410, 238]], [[-10, 272], [40, 232], [118, 126, .95], [140, 160], [162, 156], [226, 240], [260, 236], [330, 284], [410, 294]]],
  [[[-10, 226], [50, 246], [150, 280], [300, 270], [360, 208], [410, 222]], [[-10, 292], [50, 250], [92, 256], [156, 170], [176, 176], [208, 128, .95], [250, 206], [276, 198, .8], [330, 262], [410, 290]]]
];
const PAPER = ['#eef4f7', '#eaf1ed', '#f2f4f3'];
export function drawing(slug = '') {
  const n = [...slug].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 7), r = random(n);
  const paper = PAPER[n % 3], view = VIEWS[(n >>> 3) % 4], flip = (n >>> 6) % 2;
  const turn = pts => flip ? pts.map(([x, ...p]) => [400 - x, ...p]).reverse() : pts;
  return `<svg class="art" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" ${pen} aria-hidden="true"><rect width="400" height="400" fill="${paper}" stroke="none"/>${view.map(v => range(turn(v), r, 300, paper)).join('')}</svg>`;
}

// Natural ridges in layers, for dusk and dawn. The last colour is the ground the page continues in.
const LAYERS = [
  [[0, 120], [150, 62], [230, 88], [380, 24], [470, 74], [560, 60], [700, 112], [860, 48], [960, 82], [1090, 38], [1200, 90]],
  [[0, 92], [90, 116], [260, 150], [420, 108], [540, 146], [690, 96], [780, 126], [930, 152], [1080, 104], [1200, 130]],
  [[0, 178], [170, 146], [320, 188], [520, 164], [660, 192], [850, 158], [1010, 190], [1200, 168]]
];
export function ridges(colours) {
  const r = random(5), from = LAYERS.length - colours.length;
  return `<svg viewBox="0 -24 1200 244" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${colours.map((c, i) => `<path fill="${c}" d="${path(rock(LAYERS[from + i], .16, r))}V221H0Z"/>`).join('')}</svg>`;
}

// For Taarova Gatherings: a ridge whose last slope carries on as a sound wave.
export function song() {
  const r = random(12), wave = [[560, 150]];
  for (let x = 566, i = 1; x <= 1200; x += 6, i++) {
    const t = (x - 560) / 640, swell = Math.sin(Math.PI * Math.min(1, t * 1.06)) * (.42 + .58 * Math.abs(Math.sin(t * 9.2)));
    wave.push([x, 150 + (i % 2 ? -1 : 1) * swell * 74 * (.6 + r() * .4)]);
  }
  return `<svg viewBox="0 0 1200 236" ${pen} aria-hidden="true">${range([[0, 158], [70, 150], [120, 122, .5], [160, 136], [232, 66, .8], [262, 92], [282, 84], [352, 14, .95], [384, 58], [410, 52], [470, 118], [506, 112, .5], [560, 150]], r, 162, 'none')}<path class="ink late" pathLength="1" d="${path(wave)}" stroke-width="1.3"/></svg>`;
}

// The line that closes every page, above the footer.
export function skyline() {
  const r = random(41);
  return `<svg viewBox="0 0 1200 150" preserveAspectRatio="xMidYMax slice" ${pen} aria-hidden="true">${range([[0, 146], [160, 142], [260, 118], [330, 124], [420, 62, .8], [462, 92], [520, 84], [600, 20, .95], [634, 58], [668, 54], [740, 108], [820, 92, .7], [900, 128], [1040, 142], [1200, 146]], r, 150, 'none')}</svg>`;
}

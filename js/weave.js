// Mountains drawn in steps, the way a Kullu shawl is woven. Used where a trip has no photo yet.
const MOTIF = {
  van: ['.###########....', '##o#ooo#ooo##...', '##o#ooo#ooo#o#..', '##############..', '###############.', '.##aa######aa##.', '...aa......aa...'],
  car: ['....######....', '...#oo#oo##...', '..##oo#oo####.', '##############', '##aa######aa##', '..aa......aa..'],
  bike: ['.........##..', '...##...#....', '..#########..', '.aa#.###.aa..', 'a..a#..#a..a.', 'a..a....a..a.', '.aa......aa..'],
  house: ['......##......', '....######....', '..##########..', '.############.', '...########...', '...#oo##oo#...', '...#oo##oo#...', '...###aa###...', '...###aa###...'],
  pot: ['...o..o...', '....o..o..', '...o..o...', '.########.', '#.######.#', '#.######.#', '..######..', '..aaaaaa..'],
  cup: ['..o.o.....', '...o.o....', '.#######..', '.#######.#', '.#######.#', '.########.', '..#####...', '.aaaaaaa..'],
  glider: ['...########...', '.############.', '##..........##', '..#........#..', '....#....#....', '......oo......', '......oo......'],
  tree: ['....#......', '...###...#.', '..#####.###', '...###.####', '..#####.###', '.######.###', '....a....a.'],
  falls: ['..##oo##..', '.###oo###.', '.###oo###.', '####oo####', '####oo####', '###oooo###', '##oooooo##'],
  boot: ['.#####....', '.#ooo#....', '.#####....', '.#ooo#....', '.#######..', '.#########', '.#########', '.aaaaaaaaa'],
  heart: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...']
};
const LOOK = [
  [/waterfall/, 'falls', '#fbdc93', '#0f5b4f'], [/trek/, 'boot', '#cfe4f3', '#c2183f'], [/sissu/, 'car', '#f7c9cf', '#0f5b4f'], [/chalal/, 'tree', '#fbdc93', '#0f5b4f'],
  [/couple/, 'heart', '#f7c9cf', '#c2183f'], [/family/, 'car', '#cfe4f3', '#c2183f'], [/ladakh|leh/, 'bike', '#fbdc93', '#14213d'],
  [/paraglid/, 'glider', '#cfe4f3', '#c2183f'], [/cook/, 'pot', '#fbdc93', '#c2183f'], [/caf/, 'cup', '#f7c9cf', '#0f5b4f'],
  [/village|walk/, 'tree', '#cfe4f3', '#0f5b4f'], [/manali|snow/, 'house', '#cfe4f3', '#c2183f'],
  [/van/, 'van', '#fbdc93', '#0f5b4f'], [/car/, 'car', '#cfe4f3', '#c2183f'], [/bike/, 'bike', '#f7c9cf', '#14213d'], [/stay/, 'house', '#cde3d6', '#c2183f']
];

// The top edge of a range: peaks are [x, height], each column is `w` wide.
const edge = (W, H, w, peaks, base) => Array.from({ length: Math.ceil(W / w) }, (_, i) => {
  const x = i * w + w / 2;
  return H - Math.max(base, ...peaks.map(([px, ph]) => Math.round((ph - Math.abs(x - px) * 1.1) / w) * w));
});
const range = (W, H, w, tops, fill) => `<path fill="${fill}" d="M0 ${H}${tops.map((y, i) => `V${y}H${Math.min(W, (i + 1) * w)}`).join('')}V${H}Z"/>`;

export function ridge(fill, back) {
  const W = 240, H = 44;
  const far = edge(W, H, 2, [[24, 30], [70, 40], [122, 32], [168, 42], [216, 34]], 14);
  const near = edge(W, H, 2, [[4, 22], [48, 26], [96, 20], [146, 27], [194, 22], [236, 28]], 8);
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges">${range(W, H, 2, far, back)}${range(W, H, 2, near, fill)}</svg>`;
}

const FLIP = [[[14, 19], [32, 30]], [[16, 30], [34, 19]]];
export function weave(slug = '') {
  const k = LOOK.findIndex(([re]) => re.test(slug));
  const [, name, sky, main] = LOOK[k] || [0, 'tree', '#cfe4f3', '#0f5b4f'];
  const W = 48, H = 48, far = edge(W, H, 2, FLIP[k & 1], 14);
  const snow = far.map((y, i) => y < 28 ? `<rect x="${i * 2}" y="${y}" width="2" height="${Math.max(2, 28 - y - (i % 2) * 2)}" fill="#fff"/>` : '').join('');
  const m = MOTIF[name], mw = m[0].length, ox = (W - mw * 1.5) / 2, oy = name === 'glider' ? 4 : 42 - m.length * 1.5;
  const colour = { '#': main, o: '#fff', a: '#14213d' };
  const px = m.flatMap((r, y) => [...r].map((ch, x) => colour[ch] ? `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${colour[ch]}"/>` : '')).join('');
  const hem = Array.from({ length: 12 }, (_, i) => `<rect x="${i * 4}" y="45" width="2" height="1" fill="#f6b521"/><rect x="${i * 4 + 2}" y="46" width="2" height="1" fill="#f6b521"/>`).join('');
  return `<svg class="art" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges" aria-hidden="true"><rect width="${W}" height="${H}" fill="${sky}"/>${range(W, H, 2, far, '#5f8fae')}${snow}<rect y="37" width="${W}" height="16" fill="#eef5f9"/><rect y="42" width="${W}" height="6" fill="#0f5b4f"/>${hem}<g transform="translate(${ox} ${oy}) scale(1.5)">${px}</g></svg>`;
}

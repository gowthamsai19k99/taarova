// Drawn mountain scenes, shown on any card that has no photo yet.
let uid = 0;
const SKY = {
  night:['#050a1e','#1d2a66'], dusk:['#2a1f5c','#f08a6a'], day:['#4f8fe0','#bcdcff'], dawn:['#3a3f8f','#ffc48a'], snow:['#7fa6d8','#e9f1ff']
};
export const scene = (o) => {
  const i = ++uid, [s1,s2] = SKY[o.sky||'night'], dark = o.sky==='night';
  const far = o.far || (dark?'#3e4b8c':'#7f8fc4'), mid = o.mid || (dark?'#1f2960':'#4e5e9e'), gnd = o.gnd || (dark?'#0b1533':'#2f4a3e');
  let r = i*97, rnd = () => (r = (r*9301+49297)%233280)/233280, out = '';
  out += `<defs><linearGradient id="s${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient><radialGradient id="g${i}"><stop offset="0" stop-color="#fff3d6" stop-opacity=".55"/><stop offset="1" stop-color="#fff3d6" stop-opacity="0"/></radialGradient><radialGradient id="f${i}"><stop offset="0" stop-color="#ffae5e" stop-opacity=".8"/><stop offset="1" stop-color="#ffae5e" stop-opacity="0"/></radialGradient><linearGradient id="w${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o.water||'#5fa8d8'}"/><stop offset="1" stop-color="${dark?'#14245a':'#2e6fa8'}"/></linearGradient></defs>`;
  out += `<rect width="400" height="300" fill="url(#s${i})"/>`;
  if (dark) out += Array.from({length:60},()=>`<circle cx="${rnd()*400|0}" cy="${rnd()*150|0}" r="${(rnd()*1.1+.3).toFixed(1)}" fill="#fff" opacity="${(rnd()*.6+.4).toFixed(2)}"/>`).join('');
  if (o.moon!==false){ const [mx,my]=o.moon||[310,60]; out += `<circle cx="${mx}" cy="${my}" r="46" fill="url(#g${i})"/><circle cx="${mx}" cy="${my}" r="${dark?14:20}" fill="${dark?'#fff3d6':'#fff7e0'}"/>`; }
  const pk = o.peaks || [[70,110],[170,80],[270,120],[350,90]];
  out += `<path d="M0 190 ${pk.map(([x,y])=>`L${x-60} ${y+70} L${x} ${y}`).join(' ')} L400 170 V300 H0Z" fill="${far}"/>`;
  out += pk.map(([x,y])=>`<path d="M${x-17} ${y+20} L${x} ${y} L${x+17} ${y+20} L${x+8} ${y+15} L${x} ${y+22} L${x-8} ${y+15}Z" fill="#f3f6ff"/>`).join('');
  if (o.snowfield) out += `<path d="M0 215 C120 195 260 205 400 190V300H0Z" fill="#eef3ff"/><path d="M0 235 C140 220 280 232 400 222V300H0Z" fill="#d6e1f6"/>`;
  else out += `<path d="M0 220 C80 190 150 200 220 215 S340 195 400 205V300H0Z" fill="${mid}"/>`;
  if (o.lake) out += `<path d="M30 240 C120 228 300 228 380 242 C300 258 110 258 30 240Z" fill="url(#w${i})"/>`;
  if (!o.snowfield) out += `<path d="M0 250 C120 238 260 252 400 240V300H0Z" fill="${gnd}"/>`;
  if (o.river) out += `<path d="M150 300 C175 270 230 262 250 246 C262 238 300 236 330 232 L336 236 C300 242 272 246 262 256 C240 274 214 286 206 300Z" fill="url(#w${i})"/>`;
  if (o.road) out += `<path d="M180 300 C200 270 230 250 280 236 L290 238 C250 254 228 274 226 300Z" fill="#3a3a48"/><path d="M203 300 C215 280 240 258 284 237" stroke="#f2c230" stroke-width="2" stroke-dasharray="6 6" fill="none"/>`;
  if (o.flags) { let f=''; for(let k=0;k<9;k++) f+=`<rect x="${40+k*16}" y="${168+k*3+(k%2)}" width="10" height="12" fill="${['#3a6fd8','#fff','#ef3b55','#1d8a55','#f2c230'][k%5]}" transform="rotate(${8} ${40+k*16} ${168+k*3})"/>`; out += `<path d="M36 166 Q110 200 190 192" stroke="#ddd" stroke-width="1" fill="none"/>`+f; }
  if (o.houses) out += (o.houses===2?[[60,236],[100,226],[300,232]]:[[250,232],[292,226],[330,234]]).map(([x,y])=>`<path d="M${x-18} ${y} L${x} ${y-14} L${x+18} ${y} Z" fill="#7a3b2e"/><rect x="${x-14}" y="${y}" width="28" height="18" fill="#c99a6b"/><rect x="${x-14}" y="${y}" width="28" height="3" fill="#5a2a22"/><rect x="${x-4}" y="${y+6}" width="8" height="8" fill="${dark?'#ffd38a':'#3a2a22'}"/>`).join('');
  if (o.monastery) out += `<rect x="250" y="196" width="70" height="26" fill="#f6f1e6"/><rect x="250" y="196" width="70" height="5" fill="#8b1e2c"/><rect x="266" y="182" width="38" height="16" fill="#f6f1e6"/><rect x="266" y="182" width="38" height="4" fill="#8b1e2c"/><path d="M280 182 285 170 290 182Z" fill="#e0a92b"/><g fill="#3a2a22"><rect x="258" y="206" width="6" height="8"/><rect x="272" y="206" width="6" height="8"/><rect x="292" y="206" width="6" height="8"/><rect x="306" y="206" width="6" height="8"/></g>`;
  if (o.pines){ const xs = o.pines===2?[14,40,370,392]:[14,40,62,350,376,396]; out += xs.map((x,k)=>{const h=60+(k%3)*18;return `<path d="M${x-14} ${262} L${x} ${262-h} L${x+14} ${262}Z" fill="${dark?'#081325':'#1b3b2f'}"/>`}).join(''); }
  if (o.screen) out += `<circle cx="250" cy="215" r="80" fill="url(#g${i})"/><rect x="200" y="180" width="100" height="58" rx="3" fill="#e6edff"/><rect x="204" y="184" width="92" height="50" fill="#e88aa0"/><path d="M204 234 228 212 244 222 266 204 296 228V234Z" fill="#5a4fb8"/><circle cx="266" cy="198" r="5" fill="#fff3d6"/><rect x="208" y="238" width="3" height="20" fill="#222"/><rect x="289" y="238" width="3" height="20" fill="#222"/><ellipse cx="220" cy="272" rx="34" ry="6" fill="#ef3b55"/><ellipse cx="290" cy="274" rx="34" ry="6" fill="#1d5a55"/><g fill="#050a18"><circle cx="212" cy="254" r="6"/><path d="M203 272c0-10 4-14 9-14s9 4 9 14Z"/><circle cx="228" cy="255" r="5"/><path d="M220 272c0-9 4-12 8-12s8 3 8 12Z"/><circle cx="284" cy="256" r="6"/><path d="M275 274c0-10 4-14 9-14s9 4 9 14Z"/><circle cx="300" cy="257" r="5"/><path d="M292 274c0-9 4-12 8-12s8 3 8 12Z"/></g>`;
  if (o.fire){ const [x,y]=o.fire; out += `<circle cx="${x}" cy="${y}" r="60" fill="url(#f${i})"/><path d="M${x-18} ${y+8} L${x+18} ${y}M${x-18} ${y} L${x+18} ${y+8}" stroke="#3b2516" stroke-width="5" stroke-linecap="round"/><path d="M${x} ${y-30}c10 13 14 20 10 30-3 6-17 6-20 0-4-10 1-17 10-30Z" fill="#ff8a3d"/><path d="M${x} ${y-18}c5 7 7 11 5 16-1 4-9 4-10 0-2-5 0-9 5-16Z" fill="#ffd66b"/>`; if (o.people) out += `<g fill="#050a18"><circle cx="${x-42}" cy="${y-12}" r="6"/><path d="M${x-51} ${y+8}c0-10 4-14 9-14s9 4 9 14Z"/><circle cx="${x+42}" cy="${y-12}" r="6"/><path d="M${x+33} ${y+8}c0-10 4-14 9-14s9 4 9 14Z"/><circle cx="${x+24}" cy="${y-8}" r="5"/><path d="M${x+16} ${y+9}c0-8 4-11 8-11s8 3 8 11Z"/></g>`; }
  if (o.tents) out += `<path d="M70 262 100 228 130 262Z" fill="#e8edff"/><path d="M100 228 130 262 100 262Z" fill="#9aa6cf"/><path d="M95 262 100 240 105 262Z" fill="#ffcf7a"/><path d="M140 266 162 240 184 266Z" fill="#ef3b55"/><path d="M162 240 184 266 162 266Z" fill="#b4243b"/>`;
  if (o.scope) out += `<g stroke="#0a0f20" stroke-width="3"><path d="M190 270 200 240 210 270M200 240 200 270"/></g><rect x="188" y="226" width="40" height="11" rx="5" fill="#d8deef" transform="rotate(-28 200 236)"/><g fill="#050a18"><circle cx="170" cy="246" r="6"/><path d="M161 268c0-11 4-15 9-15s9 4 9 15Z"/></g><path d="M200 230 L330 70" stroke="#fff" stroke-opacity=".18" stroke-width="10"/>`;
  if (o.hiker) out += `<g fill="#0a1128"><circle cx="210" cy="236" r="5"/><path d="M205 242h10l3 16-4 1-3-10-2 10h-5l1-17Z"/><rect x="214" y="240" width="7" height="10" rx="2" fill="#ef3b55"/></g><path d="M224 238 L232 262" stroke="#0a1128" stroke-width="2"/>`;
  if (o.bike) out += `<g transform="translate(250 246)"><circle cx="0" cy="12" r="9" fill="none" stroke="#0a0f20" stroke-width="3"/><circle cx="34" cy="12" r="9" fill="none" stroke="#0a0f20" stroke-width="3"/><path d="M0 12 14 2 28 2 34 12M14 2 18 12" stroke="#0a0f20" stroke-width="3" fill="none"/><rect x="10" y="-4" width="16" height="7" rx="2" fill="#ef3b55"/><circle cx="20" cy="-14" r="5" fill="#0a0f20"/><path d="M16 -9h8l2 10h-10Z" fill="#0a0f20"/></g>`;
  if (o.pot) out += `<rect x="150" y="214" width="110" height="50" rx="8" fill="#5a3a26"/><rect x="150" y="214" width="110" height="8" fill="#7a5236"/><circle cx="205" cy="206" r="30" fill="url(#f${i})"/><path d="M184 214h42l-4 16h-34Z" fill="#c0c6d6"/><path d="M196 204c4-6 0-10 4-14M206 204c4-6 0-10 4-14" stroke="#fff" stroke-opacity=".5" stroke-width="2" fill="none"/><circle cx="170" cy="234" r="7" fill="#f2c230"/><circle cx="240" cy="234" r="7" fill="#ef3b55"/>`;
  if (o.cafe) out += `<rect x="230" y="200" width="120" height="66" fill="#6b4a33"/><path d="M222 200 290 172 358 200Z" fill="#3e2a22"/><rect x="242" y="214" width="30" height="24" fill="#ffd38a"/><rect x="284" y="214" width="30" height="24" fill="#ffd38a"/><path d="M236 242 h108" stroke="#f2c230" stroke-width="2" stroke-dasharray="2 8"/><g fill="#050a18"><circle cx="190" cy="246" r="6"/><path d="M181 268c0-10 4-14 9-14s9 4 9 14Z"/></g>`;
  if (o.para) out += `<path d="M110 70 Q150 40 190 70" stroke="#ef3b55" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M114 72 148 118M186 72 152 118" stroke="#fff" stroke-width="1"/><circle cx="150" cy="122" r="5" fill="#0a1128"/>`;
  return `<svg class="art" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${out}</svg>`;
};
const ladakh = {far:'#b9895f',mid:'#9a6b48',gnd:'#7c5638',peaks:[[60,120],[170,90],[290,110],[360,95]]};
const ART = {
  manali:{sky:'night',snowfield:true,pines:1,houses:1,moon:[90,60]},
  ladakh:{sky:'day',lake:true,monastery:true,flags:true,...ladakh},
  'manali-snow-trip':{sky:'night',snowfield:true,cafe:true,pines:1,moon:[80,60]},
  'manali-couple-escape':{sky:'night',screen:true,pines:1,moon:[90,50]},
  'manali-family-trip':{sky:'snow',snowfield:true,houses:1,pines:1,moon:[80,50]},
  'ladakh-road-trip':{sky:'day',road:true,flags:true,...ladakh},
  'cinema-under-the-stars':{sky:'night',screen:true,moon:[70,50]},
  'bonfire-night':{sky:'night',fire:[200,250],people:true,pines:1},
  stargazing:{sky:'night',scope:true,pines:2,moon:false},
  'snow-walk':{sky:'dawn',snowfield:true,hiker:true,pines:2},
  paragliding:{sky:'day',para:true,pines:2,moon:[330,50]},
  'pahadi-cooking':{sky:'dusk',pot:true,houses:2,moon:false},
  'cafe-trail':{sky:'dusk',cafe:true,pines:2,moon:false},
  'village-walk':{sky:'day',river:true,houses:2,pines:1,moon:false}
};
export const artFor = slug => scene(ART[slug] || {sky:'dusk',pines:1,houses:2,moon:[320,70]});

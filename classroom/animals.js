import { outline, sample, canvas, paper, lines } from './fish.js';

// All paths share the print and scan coordinate system, facing left.
export const names = { fish: '피라미', swallow: '제비', otter: '수달' };
export const shapes = {
  fish: outline,
  swallow:
    'M21 183 L82 156 C105 107 167 109 208 143 Q213 78 165 25 Q260 42 304 99 Q384 22 572 15 Q529 51 485 86 Q493 93 469 107 Q467 125 427 145 L503 165 Q606 149 698 98 Q660 164 579 198 Q646 249 692 298 Q620 259 503 232 C401 244 307 304 184 269 Q115 251 83 196Z',
  otter:
    'M30 141 Q28 113 64 103 C74 53 139 20 200 54 C223 14 278 42 253 91 Q265 100 281 103 C358 107 441 75 517 149 C574 196 653 197 693 236 C706 254 680 265 636 256 L506 233 Q501 252 517 273 Q531 299 495 299 L433 299 Q406 299 412 281 Q412 270 435 266 L416 242 Q333 262 251 240 L248 270 Q256 301 231 301 L166 301 Q139 300 148 281 Q153 270 173 266 L173 228 C110 225 50 205 30 141Z',
};
const ink = '#192234';
const details = {
  swallow: {
    fills: [
      'M83 196 Q116 160 181 197 Q262 260 503 232 Q253 348 83 243Z',
      'M208 143 Q259 137 288 120 L308 99 Q248 19 163 22 Q215 103 208 143Z',
      'M279 154 Q329 61 492 32 Q433 94 414 151 Q327 206 279 154Z',
      'M78 192 Q140 185 170 245 Q91 248 78 192Z',
      'M21 183 L82 156 L83 196Z',
    ],
    strokes: [
      'M83 196 Q125 184 180 218 Q280 271 465 234',
      'M210 146 Q224 207 156 251',
      'M279 154 Q286 122 304 99 M427 145 Q353 205 279 154',
      'M337 130 Q421 73 485 86 M366 144 Q418 113 469 107 M504 165 Q479 200 503 232 M83 157 L83 196',
    ],
    eye: [139, 168],
  },
  otter: {
    fills: [
      'M32 143 Q86 109 142 148 Q216 224 365 223 L418 240 L425 267 L111 255Z',
      'M195 92 Q207 40 231 66 Q249 91 195 92Z',
      'M28 151 Q85 110 138 150 Q155 198 102 212 Q49 189 28 151Z',
      'M170 270 H251 V307 H133Z M400 275 H524 V306 H400Z',
    ],
    strokes: [
      'M173 228 Q207 207 203 164 M251 240 Q241 215 253 194 M416 242 Q385 190 427 170 M506 233 Q511 209 495 186',
      'M196 83 Q215 44 233 70 Q240 82 220 92 M31 139 Q87 106 141 146',
      'M60 139 Q72 181 113 154 M103 138 L164 122 M113 149 L173 151 M113 163 L157 181 M169 298 L175 285 M190 298 L196 285 M436 298 L440 285 M457 298 L461 285',
    ],
    eye: [129, 99],
    nose: 'M30 119 Q37 102 69 108 Q94 113 66 141 Q42 151 30 119Z',
  },
};
function drawLines(kind, ctx) {
  const d = details[kind],
    [x, y] = d.eye;
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 9;
  ctx.stroke(new Path2D(shapes[kind]));
  ctx.lineWidth = 6;
  ctx.stroke(new Path2D(d.strokes.join(' ')));
  function dot(x, y, r, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
  }
  dot(x, y, 22, ink);
  dot(x, y, 16, 'white');
  dot(x - 3, y, 13, ink);
  dot(x - 6, y - 5, 5, 'white');
  if (d.nose) {
    ctx.fillStyle = ink;
    ctx.fill(new Path2D(d.nose));
    dot(46, 117, 4, 'white');
  }
}
function drawing(kind) {
  const d = details[kind],
    [x, y] = d.eye;
  return `<g fill="none" stroke="#111" stroke-linecap="round" stroke-linejoin="round">
 <path d="${shapes[kind]}" stroke-width="9"/><path d="${d.strokes.join(' ')}" stroke-width="6"/>
 <circle cx="${x}" cy="${y}" r="19" stroke-width="6"/><circle cx="${x - 3}" cy="${y}" r="13" fill="#111"/>
 ${d.nose ? `<path d="${d.nose}" fill="#111"/><circle cx="46" cy="117" r="4" stroke="none" fill="white"/>` : ''}
 <circle cx="${x - 6}" cy="${y - 5}" r="5" fill="white" stroke="none"/></g>`;
}
export function sheet(kind) {
  if (kind === 'fish') return paper;
  const subject = kind === 'swallow' ? '제비의 날개와 갈라진 꼬리' : '수달의 수염과 긴 꼬리';
  // Marks on the right encode the species. Old unmarked sheets remain valid.
  const marker = kind === 'otter' ? 931 : 1002;
  return paper
    .replace(lines(), drawing(kind))
    .replace('피라미의 지느러미와 옆구리', subject)
    .replace('피라미', names[kind])
    .replace('</svg>', `<circle cx="${marker}" cy="110" r="18"/></svg>`);
}
const colors = [
  ['#5275ce', '#273573', '#81bdf7', '#fc7359'],
  ['#cd874b', '#824733', '#efb359', '#fd9188'],
  ['#bd73ce', '#633687', '#e8ace5', '#fb5776'],
  ['#f79048', '#b04739', '#ffd55f', '#f26157'],
  ['#28afaf', '#065a78', '#8be8d0', '#ec547c'],
  ['#ef83a5', '#be4465', '#ffcbba', '#e74e7e'],
];
export function example(kind, i) {
  if (kind === 'fish') return sample(i);
  const d = details[kind],
    el = canvas(720, 320),
    c = el.getContext('2d');
  const [base, deep, mid, accent] = colors[i % colors.length];
  c.save();
  c.clip(new Path2D(shapes[kind]));
  c.fillStyle = base;
  c.fillRect(0, 0, 720, 320);
  const fill =
    kind === 'otter' ? ['#ffedc6', accent, '#ffeac8', deep] : ['#fff5cc', deep, mid, accent, '#ffba32'];
  d.fills.forEach((path, j) => {
    c.fillStyle = fill[j];
    c.fill(new Path2D(path));
  });
  c.lineCap = 'round';
  for (let j = 0; j < 7; j++) {
    const x = 286 + j * 32;
    c.fillStyle = j % 2 ? mid : '#ffe998';
    c.strokeStyle = j % 2 ? deep : '#ffee9d';
    c.lineWidth = 12;
    if (i % 3 === 1) {
      c.beginPath();
      c.arc(x, 153 + (j % 2) * 24, 10, 0, 7);
      c.fill();
    } else if (kind === 'otter') {
      c.beginPath();
      c.moveTo(x, 108);
      c.lineTo(x - 12, 151 + 15 * (j % 2));
      c.stroke();
    } else {
      c.beginPath();
      c.arc(x - 15, 195 + (j % 2) * 9, 7, 0, 7);
      c.fill();
    }
  }
  c.fillStyle = '#fb8382';
  c.beginPath();
  c.ellipse(kind === 'otter' ? 168 : 170, kind === 'otter' ? 128 : 193, 16, 9, 0, 0, 7);
  c.fill();
  let s = i + 17;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let j = 0; j < 5200; j++) {
    const x = rand() * 720,
      y = rand() * 320;
    c.strokeStyle = rand() > 0.35 ? '#fff9e339' : deep + '37';
    c.lineWidth = 1 + rand() * 3;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 12 + rand() * 34, y - 23 + rand() * 15);
    c.stroke();
  }
  c.restore();
  drawLines(kind, c);
  return el;
}

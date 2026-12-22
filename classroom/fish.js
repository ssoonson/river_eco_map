// The print, cutout and animated sprite use the same 720 × 320 coordinates.
export const outline =
  'M22 172 C40 137 103 95 177 81 Q218 72 277 74 Q315 28 389 16 Q373 53 383 88 C461 102 519 137 578 144 Q630 99 698 75 Q688 130 648 177 Q686 219 697 270 Q627 250 578 205 Q530 209 483 226 Q478 253 502 287 Q448 280 409 246 Q371 254 328 257 Q337 277 350 297 Q312 293 273 258 C149 255 57 225 29 192 Q19 187 22 172Z';
const gill = 'M169 107 Q213 176 162 235';
const side = 'M198 180 Q237 162 297 179 Q272 218 216 213 Q204 201 198 180Z';
const edges = [
  'M277 74 Q336 75 383 88',
  'M409 246 Q449 237 483 226',
  'M273 258 L328 257',
  'M578 144 Q561 171 578 205',
];
const rays = [
  'M311 69 Q333 43 363 31',
  'M344 74 L361 52',
  'M436 248 L472 271',
  'M460 241 L473 256',
  'M301 267 L324 285',
  'M589 155 L672 101',
  'M595 168 L655 143',
  'M593 181 L656 205',
  'M587 193 L669 244',
  'M217 187 L270 185',
  'M221 198 L256 196',
];
const mouth = 'M23 176 Q59 200 83 174';
const eye = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="none"/>`;
export const lines = (ink = '#111') =>
  `<g fill="none" stroke="${ink}" stroke-linejoin="round" stroke-linecap="round" stroke-width="6"><path d="${outline}" stroke-width="9"/><path d="${[gill, ...edges, mouth, side].join(' ')}"/><path d="${rays.join(' ')}" stroke-width="4"/>${eye(114, 150, 28, ink)}${eye(114, 150, 21, 'white')}${eye(110, 150, 17, ink)}${eye(105, 144, 6, 'white')}</g>`;
export const paper = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1188 840" width="100%" height="100%">
<rect width="1188" height="840" fill="white"/>
${[
  [80, 110],
  [1108, 110],
  [1108, 730],
  [80, 730],
]
  .map(([x, y]) => `<rect x="${x - 23}" y="${y - 23}" width="46" height="46"/>`)
  .join('')}
<circle cx="147" cy="110" r="13"/>
<g fill="#111" text-anchor="middle" font-family="bold, sans-serif" font-weight="700"><text x="594" y="105" font-size="35">우리 반 생태관 · 피라미</text>
<text x="594" y="151" font-size="20">피라미의 지느러미와 옆구리를 살펴보고, 나만의 색과 무늬를 그려 보세요.</text>
<text x="594" y="737" font-size="20">검은 네모와 동그라미는 그대로 두고, 사진에 모두 나오게 찍어요.</text></g>
<g transform="translate(126 212) scale(1.3)">${lines()}</g></svg>`;
export function canvas(w, h) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  return el;
}
export function image(src) {
  return new Promise((resolve, reject) => {
    let i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = src;
  });
}
export async function fromFile(file) {
  let url = URL.createObjectURL(file);
  try {
    return await image(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}
const palettes = [
  ['#ffb61e', '#ff7824', '#fff486', '#ff5443'],
  ['#63c5ff', '#5d69e8', '#b4f4fd', '#195fc7'],
  ['#ff8caa', '#fa487f', '#fff39c', '#f34c47'],
  ['#78d84c', '#14aa8a', '#ecff80', '#008e7f'],
  ['#b78bef', '#8151da', '#ffd0fa', '#f064bd'],
  ['#ffda49', '#ff7056', '#fff59d', '#ff4e37'],
  ['#60e0cd', '#028bb8', '#e5ffae', '#119992'],
];
export function sample(n) {
  const el = canvas(720, 320),
    c = el.getContext('2d', { willReadFrequently: true });
  let seed = n + 134;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const [base, fin, light, dark] = palettes[n % 7];
  function draw(path, fill, stroke, width) {
    const p = new Path2D(path);
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (stroke) {
      c.lineWidth = width;
      c.strokeStyle = stroke;
      c.stroke(p);
    }
  }
  function dot(x, y, r, col) {
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fillStyle = col;
    c.fill();
  }
  c.lineCap = c.lineJoin = 'round';
  c.save();
  c.clip(new Path2D(outline));
  c.fillStyle = base;
  c.fillRect(0, 0, 720, 320);
  draw('M0 226 Q122 186 308 222 T600 183 L600 320 H0Z', light);
  draw('M0 109 Q300 60 571 164 L595 0 H0Z', fin);
  for (let j = 0; j < 8; j++) {
    let x = 210 + j * 48,
      y = 106 + j * 6;
    if (n === 0 || n === 3 || n === 6) {
      draw(`M${x} ${y - 47} q-31 43 -5 ${85 - j * 4}`, null, j % 2 && n !== 3 ? light : dark, 20 - j);
      dot(x + 19, y + 63, 9 - j * 0.5, light);
    } else if (n === 1 || n === 5) {
      for (let k = 0; k < 3; k++)
        dot(x + (k % 2) * 17, y + k * 41 - 9, 15 - j * 0.86, (k + j) % 2 ? dark : light);
    } else {
      for (let k = 0; k < 3; k++)
        draw(`M${x - 12} ${y + k * 34 - 5} q32 34 47 -1`, null, (k + j) % 2 ? dark : light, 11);
    }
  }
  if (n === 5)
    for (let j = 0; j < 5; j++)
      draw(
        `M${234 + j * 63} 75 q-50 42 5 168`,
        null,
        ['#fb695c', '#ffae2d', '#8fd44b', '#52c5eb', '#b579ee'][j],
        37,
      );
  const regions = [
    edges[0] + ' L420 0 H228Z',
    edges[1] + ' L550 310 H380Z',
    edges[2] + ' L380 310 H220Z',
    edges[3] + ' L720 309 V44Z',
    side,
  ];
  regions.forEach((p, i) => draw(p, i === 4 ? light : fin));
  rays.forEach((p) => draw(p, 0, light, 9));
  dot(127, 192, 17, n === 2 ? '#ff585f' : '#ff9572');
  for (let k = 0; k < 3; k++) draw(`M${116 + 11 * k} 198 l6 -11`, 0, '#f27058', 4);
  // Pencil grain follows short, overlapping strokes.
  for (let j = 0; j < 3900; j++) {
    const x = 720 * rand(),
      y = 320 * rand();
    draw(
      `M${x} ${y} l${rand() * 53} ${rand() * 21 - 33}`,
      0,
      rand() > 0.42 ? '#fff9df25' : dark + '28',
      rand() * 4 + 0.4,
    );
  }
  c.restore();
  const pixels = c.getImageData(0, 0, 720, 320);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const offset = (rand() - 0.5) * 42 + (rand() > 0.955 ? 62 : 0);
    for (let k = 0; k < 3; k++) pixels.data[i + k] += offset;
  }
  c.putImageData(pixels, 0, 0);
  const ink = '#222738';
  [outline, ...edges, side, gill, mouth, ...rays].forEach((p, i) =>
    draw(p, 0, ink, i === 0 ? 10 : i < 8 ? 7 : 4),
  );
  dot(114, 150, 30, ink);
  dot(114, 150, 23, 'white');
  dot(109, 150, 18, ink);
  dot(104, 144, 7, 'white');
  return el;
}

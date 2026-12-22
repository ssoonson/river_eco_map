import { byId } from './guide.js';
const zone = (k) => byId[k]?.zone || { fish: 'water', swallow: 'sky', otter: 'land' }[k];
const pool = document.querySelector('#pool'),
  c = pool.getContext('2d');
const backdrop = document.querySelector('#backdrop');
let width,
  height,
  ratio,
  items = [],
  hits = [],
  time = 0,
  last = 0,
  paused = false,
  numbers = false;
const bubbles = Array.from({ length: 44 }, () => [Math.random(), Math.random(), Math.random()]);
function resize() {
  width = innerWidth;
  height = innerHeight;
  ratio = Math.min(1.75, devicePixelRatio, 2250 / width);
  pool.width = width * ratio;
  pool.height = height * ratio;
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
}
const isStudent = new URLSearchParams(location.search).has('join');
if (!isStudent) {
  resize();
  window.addEventListener('resize', resize);
  requestAnimationFrame(frame);
}
let river = false;
export function setScene(id, src, mixed) {
  river = mixed;
  backdrop.className = id;
  backdrop.style.backgroundImage = src ? 'url(' + src + ')' : '';
}
export function setWorks(list) {
  const totals = {},
    used = {};
  for (const { kind } of list) totals[zone(kind)] = (totals[zone(kind)] || 0) + 1;
  for (const item of list) {
    item.slot = used[zone(item.kind)] || 0;
    item.total = totals[zone(item.kind)];
    used[zone(item.kind)] = item.slot + 1;
  }
  items = list;
}
export function setPause(on) {
  paused = on;
}
export function setNumbers(on) {
  numbers = on;
}
export function pick(fn) {
  function at(e) {
    return hits.findLast(
      (h) => Math.abs(e.clientX - h.x) < h.size * 0.47 && Math.abs(e.clientY - h.y) < h.size * 0.2,
    );
  }
  pool.onclick = (e) => {
    const h = at(e);
    if (h) fn(h.item);
  };
  pool.onpointermove = (e) => (pool.style.cursor = at(e) ? 'pointer' : 'default');
}
// Three staggered lanes for the sample school, evenly spaced lanes for large classes.
const layout = [
  [0.19, 0.305, 0.175, 1],
  [0.536, 0.24, 0.135, -1],
  [0.824, 0.34, 0.166, -1],
  [0.36, 0.49, 0.2, -1],
  [0.674, 0.57, 0.159, 1],
  [0.172, 0.715, 0.144, 1],
  [0.493, 0.756, 0.175, 1],
  [0.845, 0.755, 0.144, -1],
];
function position(i, n) {
  if (n < 4 && width > height * 1.1 && height > 450) {
    const centers = [
      [],
      [[0.5, 0.49]],
      [
        [0.28, 0.38],
        [0.72, 0.61],
      ],
      [
        [0.26, 0.35],
        [0.75, 0.39],
        [0.5, 0.68],
      ],
    ];
    const [x, y] = centers[n][i],
      t = time * 0.29 + i,
      dir = i % 2 ? -1 : 1;
    return [
      (x + dir * (n === 1 ? 0.28 : 0.126) * Math.sin(t)) * width,
      (y + 0.054 * Math.sin(time * 0.73 + i)) * height,
      Math.min(width * (n === 1 ? 0.34 : 0.24), height * 0.57),
      dir * Math.sign(Math.cos(t)),
    ];
  }
  if (n <= 8 && width > height * 1.1 && height > 510) {
    const [px, py, s, dir] = layout[i];
    const t = time * (0.17 + 0.017 * (i % 3)),
      x = px + dir * 0.064 * (Math.sin(t - 0.62) + 0.35);
    const margin = Math.max(0, 138 - height * 0.165);
    return [
      x * width,
      margin + (py + 0.024 * Math.sin(time * 0.7 + i * 2.1)) * (height - 2 * margin),
      s * Math.min(width, height * 1.87),
      dir * (Math.cos(t - 0.62) < 0 ? -1 : 1),
    ];
  }
  const top = width <= 730 ? 68 : Math.min(height * 0.25, Math.max(108, width * 0.0225 + 82));
  const bottom = width <= 730 ? 115 : Math.min(height * 0.25, Math.max(87, width * 0.0225 + 52));
  const cols = Math.min(
      n,
      Math.max(1, Math.round(Math.sqrt(((n * width) / Math.max(80, height - top - bottom)) * 0.46))),
    ),
    rows = Math.ceil(n / cols);
  const row = Math.floor(i / cols),
    count = Math.min(cols, n - row * cols);
  const w = width / count,
    h = Math.max(60, height - top - bottom) / rows,
    dir = row % 2 ? -1 : 1;
  let t = time * 0.24 + row * 1.2;
  return [
    ((i % cols) + 0.5 + 0.115 * Math.sin(t) * dir) * w,
    top + (row + 0.5 + 0.073 * Math.cos(time * 0.82 + i)) * h,
    Math.min(w * 0.75, h * 1.46, Math.max(192, width * 0.23)),
    dir * (Math.cos(t) < 0 ? -1 : 1),
  ];
}
// The illustrated bank meets the water at 62% of the scene height.
function riverPosition(item) {
  const { kind, slot: i, total: n } = item;
  const walk = zone(kind) === 'land',
    fly = zone(kind) === 'sky';
  const top = fly
    ? Math.max(0.11 * height, Math.min(98, 0.15 * height))
    : walk
      ? 0.397 * height
      : 0.643 * height;
  const end = fly
    ? 0.375 * height
    : walk
      ? 0.607 * height
      : height - Math.min(0.135 * height, width < 731 ? 114 : 94);
  const band = end - top;
  const usable = walk ? width * 0.86 : width * 0.96;
  const cols = Math.min(n, Math.max(1, Math.ceil(Math.sqrt((n * usable * 0.43) / band))));
  const rows = Math.ceil(n / cols),
    row = Math.floor(i / cols),
    count = Math.min(cols, n - row * cols);
  const cell = usable / count,
    h = band / rows;
  const size = Math.min(
    cell * (walk ? 0.7 : 0.68),
    h * (walk ? 1.91 : 1.57),
    width * (n === 1 ? 0.32 : 0.203),
    height * (walk ? 0.33 : 0.298),
  );
  const dir = i % 2 === 0 ? 1 : -1;
  const t = time * (walk ? 0.34 : 0.44) + row * 1.7 + i * 0.45;
  const range = Math.max(0, (cell - size) * 0.43);
  const x = (width - usable) / 2 + cell * ((i % cols) + 0.5) + dir * range * Math.sin(t);
  const y = walk
    ? end -
      (rows - row - 1) * h -
      0.21 * size -
      h * 0.066 -
      (i % 2) * 0.07 * h +
      Math.sin(time * 9 + i) * size * 0.009
    : top + h * (row + 0.5 + 0.105 * Math.sin(time * 1.3 + i * 3.9));
  return [x, y, size, dir * (Math.cos(t) > 0 ? 1 : -1)];
}
// Animate the printed wings around the shoulder, leaving the head and body intact.
function flyBird(sprite, phase) {
  const lift = 0.64 + 0.36 * Math.cos(phase);
  c.translate(-360, -160);
  c.drawImage(sprite, 0, 140, 720, 180, 0, 140, 720, 180);
  c.drawImage(sprite, 0, 100, 194, 40, 0, 100, 194, 40);
  c.drawImage(sprite, 575, 0, 145, 140, 575, 0, 145, 140);
  c.save();
  c.translate(0, 141);
  c.scale(1, lift);
  c.drawImage(sprite, 143, 0, 432, 100, 143, -141, 432, 101);
  c.drawImage(sprite, 194, 100, 381, 41, 194, -41, 381, 41);
  c.restore();
}
function walkOtter(sprite, phase) {
  c.translate(-360, -160);
  c.drawImage(sprite, 0, 0, 540, 240, 0, 0, 540, 240);
  // Forefoot and hind foot take opposite steps, bending at the ankle.
  for (const [left, w, side] of [
    [0, 322, 1],
    [322, 218, -1],
  ]) {
    const shift = side * Math.cos(phase) * 0.37;
    const rise = Math.max(0, side * Math.sin(phase)) * 0.2;
    c.save();
    c.translate(0, 239);
    c.transform(1, 0, shift, 1 - rise, 0, 0);
    c.drawImage(sprite, left, 239, w, 81, left, 0, w, 81);
    c.restore();
  }
  c.translate(539, 202);
  c.rotate(0.125 * Math.sin(phase * 0.5));
  c.drawImage(sprite, 539, 0, 181, 320, 0, -202, 181, 320);
}

function frame(now) {
  requestAnimationFrame(frame);
  if (now - last < 30) return;
  if (pool.parentElement.hidden) return;
  if (!paused) time += Math.min(80, now - last) / 1000;
  last = now;
  c.clearRect(0, 0, width, height);
  hits = [];
  for (const [a, b, d] of bubbles) {
    const y = height * (1 - ((b + time * (0.015 + d * 0.024)) % 1)),
      x = a * width + 16 * Math.sin(y * 0.017 + b * 20),
      r = 1 + d * d * 6;
    if (river && y < height * 0.63) continue;
    c.fillStyle = '#e4ffff26';
    c.strokeStyle = '#eaffff87';
    c.lineWidth = 1;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
    c.stroke();
    c.fillStyle = '#ffffffa6';
    c.beginPath();
    c.arc(x - r * 0.3, y - r * 0.38, r * 0.23, 0, 7);
    c.fill();
  }
  items.forEach((item, i) => {
    if (!item.sprite) return;
    const [x, y, size, dir] = river ? riverPosition(item) : position(i, items.length);
    const phase = time * (5.5 + (i % 4) * 0.5) + i * 2;
    const glow = now < item.until;
    hits.push({ x, y, size, item });
    c.save();
    c.translate(x, y);
    if (glow) {
      const grad = c.createRadialGradient(0, 0, 0, 0, 0, size * 0.72);
      grad.addColorStop(0, '#fffddcc9');
      grad.addColorStop(1, '#fffec300');
      c.fillStyle = grad;
      c.fillRect(-size, -size, 2 * size, 2 * size);
    }
    c.save();
    if (zone(item.kind) === 'land') {
      c.fillStyle = '#58351238';
      c.beginPath();
      c.ellipse(0, size * 0.19, size * 0.41, size * 0.045, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.scale(-dir, 1);
    if (item.kind !== 'otter') c.rotate(0.057 * Math.sin(time * 1.15 + i * 1.6));
    // Shorten the tail in profile and bend the body progressively toward the tip.
    const scale = size / 720;
    c.scale(scale, scale);
    if (item.kind === 'swallow') flyBird(item.sprite, phase);
    else if (item.kind === 'otter') walkOtter(item.sprite, time * 4.5 + i);
    else if (byId[item.kind] && byId[item.kind].group !== 'fish') {
      c.drawImage(item.sprite, -360, -184, 720, 369);
    } else {
      const bend = Math.sin(phase);
      for (let j = 0; j < 720; j += 12) {
        const f = Math.max(0, (j - 204) / 516);
        const nx = j - 360 - 48 * f * f * bend * bend;
        c.drawImage(
          item.sprite,
          j,
          0,
          12,
          item.sprite.height,
          nx,
          -item.sprite.height / 2 + f * f * 34 * Math.sin(phase - f),
          12 + 1.2 / scale,
          item.sprite.height,
        );
      }
    }
    c.restore();
    if (numbers || glow) {
      const r = Math.max(11, Math.min(18, size * 0.118));
      c.translate(0, -size * 0.208);
      c.fillStyle = glow ? '#ffe475' : '#ffffffed';
      c.beginPath();
      c.arc(0, 0, r, 0, 7);
      c.fill();
      c.fillStyle = '#12394b';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = r + 'px bold';
      c.fillText(item.num, 0, 1);
    }
    c.restore();
  });
}

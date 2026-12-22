import { picture, code } from './print.js';
import { byId, guide } from './guide.js';
import { canvas, fromFile, image } from './fish.js';
import { shapes } from './animals.js';
export async function photo(file) {
  const src = await fromFile(file),
    scale = Math.min(1, 1700 / Math.max(src.width, src.height));
  const pic = canvas(Math.round(src.width * scale), Math.round(src.height * scale));
  pic.getContext('2d').drawImage(src, 0, 0, pic.width, pic.height);
  return pic;
}
// Unit square to photograph, including perspective.
export function projection([a, b, c, d]) {
  const dx = b.x - c.x,
    dy = b.y - c.y,
    ex = d.x - c.x,
    ey = d.y - c.y;
  const sx = a.x - b.x + c.x - d.x,
    sy = a.y - b.y + c.y - d.y,
    det = dx * ey - ex * dy;
  const g = (sx * ey - ex * sy) / det,
    h = (dx * sy - sx * dy) / det;
  return (x, y) => ({
    x: ((b.x - a.x + g * b.x) * x + (d.x - a.x + h * d.x) * y + a.x) / (g * x + h * y + 1),
    y: ((b.y - a.y + g * b.y) * x + (d.y - a.y + h * d.y) * y + a.y) / (g * x + h * y + 1),
  });
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function findMarks(pic) {
  const { width: w, height: h } = pic;
  const data = pic.getContext('2d').getImageData(0, 0, w, h).data;
  const mask = new Uint8Array(w * h),
    q = new Int32Array(w * h);
  let avg = 0;
  for (let i = 0; i < w * h; i++) avg += (data[i * 4] + 2 * data[i * 4 + 1] + data[i * 4 + 2]) / 4;
  const threshold = Math.min(135, (avg / (w * h)) * 0.6);
  for (let i = w + 1; i < w * (h - 1); i++)
    if (i % w !== 0 && i % w !== w - 1)
      mask[i] = data[i * 4] + 2 * data[i * 4 + 1] + data[i * 4 + 2] < threshold * 4;
  const blobs = [];
  for (let i = 0; i < w * h; i++)
    if (mask[i]) {
      let l = w,
        r = 0,
        t = h,
        b = 0,
        sx = 0,
        sy = 0,
        len = 1;
      mask[i] = 0;
      q[0] = i;
      for (let j = 0; j < len; j++) {
        const p = q[j],
          x = p % w,
          y = Math.floor(p / w);
        l = Math.min(l, x);
        r = Math.max(r, x);
        t = Math.min(t, y);
        b = Math.max(b, y);
        sx += x;
        sy += y;
        for (const z of [p - 1, p + 1, p - w, p + w])
          if (mask[z]) {
            mask[z] = 0;
            q[len++] = z;
          }
      }
      const bw = r - l + 1,
        bh = b - t + 1;
      if (len > 22 && len < w * h * 0.009 && bw / bh > 0.48 && bw / bh < 2.1 && len / (bw * bh) > 0.37)
        blobs.push({ x: sx / len, y: sy / len, s: Math.sqrt(len) });
    }
  const candidates = blobs.sort((a, b) => b.s - a.s).slice(0, 36);
  let best = null,
    score = Infinity;
  for (const a of candidates) {
    const near = blobs.filter((p) => p.s / a.s > 0.31 && p.s / a.s < 0.7 && dist(a, p) < a.s * 2.3);
    if (!near.length) continue;
    const peers = candidates.filter((p) => p !== a && p.s / a.s > 0.5 && p.s / a.s < 2);
    for (const b of peers) {
      const u = dist(a, b);
      if (u / a.s < 13 || u / a.s > 35) continue;
      for (const d of peers) {
        const v = dist(a, d);
        if (
          v / u < 0.35 ||
          v / u > 0.91 ||
          (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x) < 0.78 * u * v
        )
          continue;
        for (const c of peers) {
          if (dist(c, { x: b.x + d.x - a.x, y: b.y + d.y - a.y }) > v * 0.55) continue;
          const group = [a, b, c, d],
            mark = projection(group)(67 / 1028, 0);
          const error = Math.min(...near.map((p) => dist(mark, p))) / a.s;
          const cost = error + Math.abs(v / u - 0.603) + Math.abs(u / (a.s + b.s) - 11.17) / 24;
          if (error < 0.4 && cost < score) {
            best = group;
            score = cost;
          }
        }
      }
    }
  }
  return best;
}
function legacyMask(src, kind) {
  const outline = shapes[kind];
  const el = canvas(720, 320),
    c = el.getContext('2d');
  c.clip(new Path2D(outline));
  c.drawImage(src, 0, 0, 720, 320);
  c.lineWidth = 10;
  c.strokeStyle = '#151515';
  c.stroke(new Path2D(outline));
  return el;
}
// New sheets share a wider print frame. Reuse the same vector ink and alpha
// for every copy of the same animal. Background pixels never leave the tablet.
const cache = new Map();
async function ink(kind) {
  if (!cache.has(kind)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="936" height="480" viewBox="0 0 936 480">${picture(kind)}</svg>`;
    cache.set(kind, image('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)));
  }
  return cache.get(kind);
}
export async function maskAnimal(src, kind) {
  if (!byId[kind]) return legacyMask(src, kind);
  const mask = await ink(kind),
    el = canvas(720, 369),
    c = el.getContext('2d');
  c.drawImage(src, 0, 0, 720, 369);
  c.globalCompositeOperation = 'multiply';
  c.drawImage(mask, 0, 0, 720, 369);
  c.globalCompositeOperation = 'destination-in';
  c.drawImage(mask, 0, 0, 720, 369);
  c.globalCompositeOperation = 'source-over';
  return el;
}
export function coloredExample(kind) {
  const el = canvas(720, 369),
    ctx = el.getContext('2d');
  const g = ctx.createLinearGradient(0, 110, 650, 210);
  ['#ffb054', '#ffdf60', '#73e7bf', '#579ff3', '#c8a3ea'].forEach((v, i) => g.addColorStop(i / 4, v));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 720, 369);
  ctx.fillStyle = '#fff9';
  for (let j = 0; j < 24; j++) {
    ctx.beginPath();
    ctx.arc((j % 8) * 70 + 124 + (j % 3) * 10, 110 + Math.floor(j / 8) * 70, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  return maskAnimal(el, kind);
}

export function cut(pic, points, kind) {
  const map = projection(points),
    w = pic.width,
    h = pic.height;
  const data = pic.getContext('2d').getImageData(0, 0, w, h).data;
  const height = byId[kind] ? 369 : 320;
  const el = canvas(720, height),
    c = el.getContext('2d'),
    result = c.createImageData(720, height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < 720; x++) {
      const p = map((126 + 1.3 * x - 80) / 1028, ((byId[kind] ? 70 : 102) + 1.3 * y) / 620);
      if (!(p.x >= 0 && p.y >= 0 && p.x < w - 1 && p.y < h - 1)) throw Error('marks');
      const l = Math.floor(p.x),
        t = Math.floor(p.y),
        dx = p.x - l,
        dy = p.y - t;
      const k = (y * 720 + x) * 4;
      for (let j = 0; j < 3; j++) {
        const i = (t * w + l) * 4 + j;
        result.data[k + j] =
          (1 - dy) * ((1 - dx) * data[i] + dx * data[i + 4]) +
          dy * ((1 - dx) * data[i + w * 4] + dx * data[i + w * 4 + 4]);
      }
      result.data[k + 3] = 255;
    }
  c.putImageData(result, 0, 0);
  return maskAnimal(el, kind);
}

// Compare two small regions inside the paper against local paper brightness.
export function identify(pic, points) {
  const map = projection(points),
    c = pic.getContext('2d');
  function light(x, y) {
    let sum = 0;
    for (let dx = -7; dx <= 7; dx += 7)
      for (let dy = -7; dy <= 7; dy += 7) {
        const p = map((x + dx - 80) / 1028, (y + dy - 110) / 620);
        const a = c.getImageData(Math.round(p.x), Math.round(p.y), 1, 1).data;
        sum += (a[0] + a[1] + a[2]) / 27;
      }
    return sum;
  }

  const bits = Array.from({ length: 9 }, (_, i) => {
    const x = 772 + i * 32;
    return Number(light(x, 730) < 0.58 * light(x, 706));
  });
  if (bits.some(Boolean)) {
    const entry = guide.find((a) => code(byId[a.id].num).every((v, i) => v === bits[i]));
    return entry?.id;
  }
  for (const [x, kind] of [
    [931, 'otter'],
    [1002, 'swallow'],
  ]) {
    if (light(x, 110) < light(x, 155) * 0.6) return kind;
  }
  return 'fish';
}

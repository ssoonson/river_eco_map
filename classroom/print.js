import { drawing } from './illustrations.js';
import { boxes } from './boxes.js';
import { byId, groups } from './guide.js';

export function picture(id) {
  const [x, y, w, h] = boxes[id];
  const scale = Math.min(901 / w, 444 / h);
  return `<g transform="translate(468 240) scale(${scale}) translate(${-x - w / 2} ${-y - h / 2})">${drawing(id)}</g>`;
}
export function code(num) {
  const bits = num.toString(2).padStart(6, '0').split('').map(Number);
  return [1, ...bits, bits.reduce((a, b) => a ^ b), 1];
}
export function worksheet(id) {
  const { num, name, group, question } = byId[id],
    index = String(num).padStart(2, '0');
  const titleSize = name.length > 10 ? 41 : 53;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1188 840" width="100%" height="100%" role="img" aria-label="${name} 색칠 도안">
 <rect width="1188" height="840" fill="white"/>
 <g fill="#101010" font-family="bold, sans-serif">
 ${[
   [80, 110],
   [1108, 110],
   [80, 730],
   [1108, 730],
 ]
   .map(([x, y]) => `<rect x="${x - 23}" y="${y - 23}" width="46" height="46"/>`)
   .join('')}
 <circle cx="147" cy="110" r="13"/>
 <g font-size="18"><text x="193" y="101">우리 동네 물길 탐험</text>
 <text x="193" y="130" font-size="20">동물 관찰  ·  ${index}</text></g>
 <text x="594" y="129" text-anchor="middle" font-size="${titleSize}" font-family="jua, bold, sans-serif">${name}</text>
 <text x="1030" y="118" text-anchor="end" font-size="20">${groups[group]}</text>
 <path stroke="#111" d="M146 158H1042 M146 683H1042" stroke-width="2"/>
 <g transform="translate(126 180)">${picture(id)}</g>
 <g fill="none" stroke="#111" stroke-width="4.5" stroke-linecap="round"><circle cx="161" cy="726" r="14"/><path d="M171 737L184 749"/></g>
 <text x="203" y="739" font-size="23">${question}</text>
 ${code(num)
   .map(
     (bit, i) =>
       `<circle cx="${772 + i * 32}" cy="730" r="11" stroke="#111" stroke-width="2.6" fill="${bit ? '#111' : 'white'}"/>`,
   )
   .join('')}
 <text x="900" y="771" font-size="15" text-anchor="middle">네모와 동그라미는 색칠하지 않아요.</text>
 </g></svg>`;
}

// =============================================================
// 생물 일러스트 (SVG로 직접 그림)
// SpeciesArt.svg(id) → 그림 SVG 문자열 (viewBox 200x160, 배경 투명)
// 사진을 쓰고 싶으면 data.js 의 photo 를 채우면 그 사진이 우선합니다.
// =============================================================
(function () {
  let uid = 0;
  const shade = (hex, amt) => {
    let c = hex.replace("#", "");
    if (c.length === 3) c = c.split("").map((x) => x + x).join("");
    const n = parseInt(c, 16);
    const f = (v) => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
    return "#" + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, "0")).join("");
  };
  const grad = (id, top, bot, dir = "v") =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="${dir === "h" ? 1 : 0}" y2="${dir === "h" ? 0 : 1}"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient>`;
  const rgrad = (id, a, b) => `<radialGradient id="${id}" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;
  const shadow = (cx = 100, cy = 146, rx = 60) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="7" fill="#000" opacity=".12"/>`;
  const eye = (x, y, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + r * .15}" cy="${y}" r="${r * .62}" fill="#1b1b1b"/><circle cx="${x + r * .35}" cy="${y - r * .3}" r="${r * .22}" fill="#fff"/>`;

  // ---------------- 물고기 ----------------
  function fish(o) {
    const g = "g" + uid++, k = "k" + uid++;
    const back = o.back, belly = o.belly || "#f1efe6", line = shade(back, -0.45);
    const L = o.long ? 1.25 : 1, H = o.tall ? 1.25 : o.slim ? 0.8 : 1;
    const top = 80 - 30 * H, bot = 80 + 26 * H;
    const x0 = 100 - 70 * L, x1 = 100 + 52 * L;
    let body = `M${x1 + 10},${o.flatHead ? 78 : 80} C${x1 + 6},${top} ${x0 + 40},${top - 4} ${x0 + 8},${80 - 8 * H}
      L${x0 - 18},${80 - 26 * H} C${x0 - 10},80 ${x0 - 10},80 ${x0 - 18},${80 + 26 * H} L${x0 + 8},${80 + 8 * H}
      C${x0 + 40},${bot + 4} ${x1 + 6},${bot} ${x1 + 10},${o.flatHead ? 84 : 80} Z`;
    if (o.eel) body = `M172,80 C170,64 120,66 80,72 C50,76 32,70 20,62 C26,78 26,88 20,98 C34,92 52,88 80,90 C120,94 170,96 172,80 Z`;
    let deco = "";
    if (o.stripe) deco += `<path d="M${x0 + 14},80 C70,${80} 120,${78} ${x1 - 6},78" stroke="${o.stripe}" stroke-width="${o.stripeW || 7}" fill="none" stroke-linecap="round" opacity=".85"/>`;
    if (o.bars) for (let i = 0; i < o.bars; i++) { const x = x0 + 40 + i * 18; deco += `<path d="M${x},${top + 8} q4,25 -2,${bot - top - 14}" stroke="${shade(back, -0.3)}" stroke-width="5" fill="none" opacity=".45"/>`; }
    if (o.spots) for (let i = 0; i < 16; i++) { const x = x0 + 30 + ((i * 37) % (x1 - x0 - 40)), y = top + 12 + ((i * 23) % (bot - top - 26)); deco += `<circle cx="${x}" cy="${y}" r="${1.8 + (i % 3)}" fill="${o.spots}" opacity=".7"/>`; }
    if (o.rainbow) deco += `<path d="M60,95 C90,104 120,102 145,92" stroke="#ff7fa8" stroke-width="7" fill="none" opacity=".6"/><path d="M70,70 C100,64 120,64 140,70" stroke="#4fc0a0" stroke-width="5" fill="none" opacity=".55"/>`;
    if (o.scales) for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) deco += `<path d="M${x0 + 45 + i * 16 + (r % 2) * 8},${68 + r * 12} a7,7 0 0 1 0,12" stroke="${shade(back, -0.35)}" stroke-width="1.4" fill="none" opacity=".5"/>`;
    const dorsal = o.eel ? "" : `<path d="M${100 - 6 * L},${top + 2} C${100},${top - 22 * (o.bigFin ? 1.4 : 1)} ${118},${top - 18} ${126},${top + 4}" fill="${shade(back, -0.15)}" stroke="${line}" stroke-width="2"/>`;
    const pect = o.eel ? "" : `<path d="M${x1 - 30},92 q-18,10 -26,22 q16,-2 30,-14z" fill="${shade(belly, -0.15)}" stroke="${line}" stroke-width="1.5" opacity=".9"/>`;
    const ex = o.eel ? 158 : x1 - 10, ey = o.eel ? 76 : 74;
    let mouth = o.bigMouth ? `<path d="M${x1 + 10},84 l-22,4" stroke="${line}" stroke-width="2.5"/>` : o.upJaw ? `<path d="M${x1 + 12},76 l-12,6" stroke="${line}" stroke-width="2.5"/>` : `<path d="M${x1 + 8},82 q-5,3 -9,1" stroke="${line}" stroke-width="2" fill="none"/>`;
    let whisk = "";
    if (o.whisk) for (let i = 0; i < o.whisk; i++) whisk += `<path d="M${x1 + 6},${84 + i * 3} q${18 + i * 4},${8 + i * 6} ${30 + i * 8},${4 + i * 10}" stroke="${line}" stroke-width="1.8" fill="none"/>`;
    const gill = o.eel ? "" : `<path d="M${x1 - 22},${top + 18} q-8,18 0,${bot - top - 30}" stroke="${line}" stroke-width="1.8" fill="none" opacity=".6"/>`;
    const gillSpot = o.gillSpot ? `<ellipse cx="${x1 - 26}" cy="78" rx="6" ry="8" fill="${o.gillSpot}"/>` : "";
    return `<defs>${grad(g, back, belly)}${grad(k, "rgba(255,255,255,.55)", "rgba(255,255,255,0)")}</defs>
      ${shadow(100, 140, 62)}
      ${dorsal}
      <path d="${body}" fill="url(#${g})" stroke="${line}" stroke-width="2.4" stroke-linejoin="round"/>
      ${deco}${gill}${gillSpot}
      <path d="M${x0 + 30},${top + 10} C${80},${top + 2} ${120},${top + 2} ${x1 - 4},${top + 14}" stroke="url(#${k})" stroke-width="7" fill="none" stroke-linecap="round"/>
      ${pect}${mouth}${whisk}${eye(ex, ey, o.bigEye ? 8 : 6)}`;
  }

  // ---------------- 새 ----------------
  function bird(o) {
    const g = "g" + uid++, b = o.body, line = shade(b, -0.5);
    const bill = o.bill || "#e8b23a";
    if (o.type === "heron") {
      return `<defs>${grad(g, shade(b, 0.25), shade(b, -0.12))}</defs>${shadow(100, 150, 40)}
        <path d="M92,104 L84,148 M108,104 L112,148" stroke="${o.legs || "#3b3b3b"}" stroke-width="4" stroke-linecap="round"/>
        ${o.feet ? `<path d="M76,148 h14 M106,148 h14" stroke="${o.feet}" stroke-width="5" stroke-linecap="round"/>` : ""}
        <path d="M62,86 C70,62 110,58 132,72 C140,82 138,100 120,108 C100,116 74,112 62,100 Z" fill="url(#${g})" stroke="${line}" stroke-width="2"/>
        <path d="M66,96 C50,104 40,112 32,124 C52,118 66,112 78,104 Z" fill="${shade(b, -0.08)}" stroke="${line}" stroke-width="1.5"/>
        <path d="M124,74 C138,58 128,40 132,26 C134,18 146,16 150,24" stroke="${shade(b, 0.1)}" stroke-width="12" fill="none" stroke-linecap="round"/>
        <path d="M124,74 C138,58 128,40 132,26 C134,18 146,16 150,24" stroke="${line}" stroke-width="1.5" fill="none" opacity=".5"/>
        <ellipse cx="146" cy="22" rx="11" ry="9" fill="${shade(b, 0.15)}" stroke="${line}" stroke-width="1.5"/>
        ${o.crest ? `<path d="M140,18 C130,14 122,16 114,22" stroke="${o.crest}" stroke-width="3" fill="none"/><path d="M138,20 h14" stroke="${o.crest}" stroke-width="3"/>` : ""}
        <path d="M154,20 L186,26 L154,27 Z" fill="${bill}" stroke="${shade(bill, -0.4)}" stroke-width="1"/>
        ${eye(149, 21, 3)}`;
    }
    if (o.type === "duck" || o.type === "swan" || o.type === "goose") {
      const swan = o.type === "swan";
      const neck = swan ? `M128,92 C150,80 140,50 136,40 C132,28 144,20 152,26` : o.type === "goose" ? `M128,90 C140,80 136,62 140,50` : `M128,90 C138,80 134,70 138,62`;
      const hx = swan ? 152 : o.type === "goose" ? 142 : 140, hy = swan ? 28 : o.type === "goose" ? 48 : 58;
      return `<defs>${grad(g, shade(b, 0.2), shade(b, -0.15))}</defs>
        <ellipse cx="100" cy="128" rx="78" ry="9" fill="#5aa7d6" opacity=".35"/>
        <path d="M34,104 C30,80 60,74 96,80 C130,84 150,96 140,116 C126,132 60,134 40,124 C30,118 28,112 34,104 Z" fill="url(#${g})" stroke="${line}" stroke-width="2"/>
        <path d="M58,96 C80,86 110,88 128,100 C110,108 80,110 58,96 Z" fill="${o.wing || shade(b, -0.12)}" stroke="${line}" stroke-width="1.4" opacity=".95"/>
        ${o.speculum ? `<path d="M96,100 l18,4 l-4,6 l-18,-4z" fill="${o.speculum}"/>` : ""}
        <path d="${neck}" stroke="${o.neck || shade(b, 0.1)}" stroke-width="${swan ? 13 : 16}" fill="none" stroke-linecap="round"/>
        ${o.ring ? `<path d="M126,84 C132,82 138,82 140,86" stroke="#fff" stroke-width="4" fill="none"/>` : ""}
        <ellipse cx="${hx}" cy="${hy}" rx="${swan ? 11 : 14}" ry="${swan ? 9 : 12}" fill="${o.head || shade(b, 0.1)}" stroke="${line}" stroke-width="1.5"/>
        ${o.cheek ? `<ellipse cx="${hx - 2}" cy="${hy + 3}" rx="8" ry="5" fill="${o.cheek}"/>` : ""}
        <path d="M${hx + 10},${hy - 2} q16,2 22,8 q-10,4 -22,2z" fill="${bill}" stroke="${shade(bill, -0.4)}" stroke-width="1"/>
        ${o.billTip ? `<path d="M${hx + 26},${hy + 4} q4,2 6,2 q-3,3 -8,1z" fill="${o.billTip}"/>` : ""}
        ${eye(hx + 3, hy - 3, 3.2)}`;
    }
    if (o.type === "cormorant") {
      return `<defs>${grad(g, "#3a3f3a", "#151815")}</defs>${shadow(100, 150, 46)}
        <rect x="60" y="128" width="80" height="20" rx="8" fill="#8a7a66"/>
        <path d="M100,70 C70,40 30,40 10,58 C30,62 46,72 60,86 C50,80 34,84 20,92 C50,96 72,96 92,92 Z" fill="url(#${g})" stroke="#000" stroke-width="1.5"/>
        <path d="M100,70 C130,40 170,40 190,58 C170,62 154,72 140,86 C150,80 166,84 180,92 C150,96 128,96 108,92 Z" fill="url(#${g})" stroke="#000" stroke-width="1.5"/>
        <ellipse cx="100" cy="100" rx="20" ry="30" fill="#22261f" stroke="#000" stroke-width="1.5"/>
        <path d="M100,72 C98,58 100,48 104,40" stroke="#22261f" stroke-width="12" stroke-linecap="round" fill="none"/>
        <ellipse cx="106" cy="38" rx="11" ry="9" fill="#2a2e27"/><ellipse cx="110" cy="42" rx="5" ry="4" fill="#e9d36a"/>
        <path d="M114,36 L134,40 q2,3 -3,4 L114,42z" fill="#5d5a4a"/>${eye(108, 35, 3)}
        <path d="M94,128 l-4,12 M106,128 l4,12" stroke="#111" stroke-width="4"/>`;
    }
    // small perching bird
    const tail = o.longTail ? `M60,98 L10,${o.tailUp ? 70 : 108} L18,${o.tailUp ? 82 : 116} L64,108Z` : `M62,98 L30,112 L36,120 L66,108Z`;
    return `<defs>${grad(g, b, o.belly || shade(b, 0.4))}</defs>
      <path d="M20,132 C60,126 140,128 186,124" stroke="#7a5a3a" stroke-width="8" stroke-linecap="round"/>
      ${o.reed ? `<path d="M120,160 C116,100 112,60 104,10" stroke="#b9a066" stroke-width="5" fill="none"/>` : ""}
      <path d="${tail}" fill="${shade(b, -0.2)}" stroke="${line}" stroke-width="1.5"/>
      <path d="M58,96 C60,70 90,58 118,64 C138,68 146,88 136,106 C124,124 78,124 58,96Z" fill="${o.back || b}" stroke="${line}" stroke-width="2"/>
      <path d="M80,108 C96,124 126,120 136,104 C130,96 110,92 80,108Z" fill="${o.belly || shade(b, 0.45)}"/>
      <path d="M66,94 C80,80 104,82 116,94 C100,104 80,104 66,94Z" fill="${o.wing || shade(b, -0.15)}" stroke="${line}" stroke-width="1.2"/>
      <circle cx="130" cy="70" r="${o.bigHead ? 22 : 18}" fill="${o.head || b}" stroke="${line}" stroke-width="2"/>
      ${o.cheek ? `<path d="M126,74 q10,8 22,2" stroke="${o.cheek}" stroke-width="6" fill="none" stroke-linecap="round"/>` : ""}
      <path d="M${o.bigHead ? 150 : 146},66 L${o.longBill ? 188 : 164},${o.longBill ? 70 : 70} L${o.bigHead ? 150 : 146},75Z" fill="${bill}" stroke="${shade(bill, -0.4)}" stroke-width="1"/>
      ${eye(136, 66, 4.5)}
      <path d="M96,120 l-4,12 M110,120 l2,12" stroke="${o.feet || "#c0763a"}" stroke-width="3"/>`;
  }

  // ---------------- 식물 ----------------
  function plant(o) {
    const g = "g" + uid++;
    if (o.type === "reed") {
      let s = `<defs>${grad(g, o.plume, shade(o.plume, -0.25))}</defs>${shadow(100, 152, 60)}`;
      [[62, 0.9], [100, 1], [138, 0.85], [82, 0.75], [120, 0.7]].forEach(([x, k], i) => {
        const top = 150 - 140 * k, sway = (i % 2 ? 1 : -1) * 10;
        s += `<path d="M${x},152 C${x},110 ${x + sway / 2},${top + 30} ${x + sway},${top + 20}" stroke="#7d9a4c" stroke-width="3.5" fill="none"/>`;
        s += `<path d="M${x},${120 - i * 6} q${sway * 2},-20 ${sway * 3},-8" stroke="#8fb05a" stroke-width="3" fill="none"/>`;
        s += o.silver
          ? `<path d="M${x + sway},${top + 22} C${x + sway - 14},${top} ${x + sway + 16},${top - 8} ${x + sway + 6},${top - 18}" stroke="url(#${g})" stroke-width="9" fill="none" stroke-linecap="round" opacity=".9"/><path d="M${x + sway},${top + 22} l-10,-16 M${x + sway},${top + 14} l12,-14" stroke="${o.plume}" stroke-width="4" stroke-linecap="round"/>`
          : `<ellipse cx="${x + sway + 2}" cy="${top + 6}" rx="9" ry="20" fill="url(#${g})" transform="rotate(${sway},${x + sway},${top + 6})"/>`;
      });
      if (o.runner) s += `<path d="M20,150 C60,140 140,146 186,140" stroke="#7d9a4c" stroke-width="5" fill="none"/><circle cx="60" cy="144" r="3" fill="#7d9a4c"/><circle cx="140" cy="145" r="3" fill="#7d9a4c"/>`;
      return s;
    }
    if (o.type === "gomari") {
      let s = `${shadow(100, 152, 56)}<path d="M100,152 C98,120 92,96 80,70 M100,130 C112,110 126,96 140,84 M96,110 C80,100 66,98 52,96" stroke="#9b5a5a" stroke-width="3.5" fill="none"/>`;
      [[70, 110, -30], [128, 120, 30], [110, 92, 10], [60, 130, -20], [140, 140, 40]].forEach(([x, y, r]) =>
        s += `<path d="M${x},${y} l22,-8 l-6,22 z" transform="rotate(${r},${x},${y})" fill="#6fae4c" stroke="#3f7a2c" stroke-width="1.5"/>`);
      [[80, 66], [140, 80], [52, 92]].forEach(([x, y]) => { for (let i = 0; i < 7; i++) s += `<circle cx="${x + (i % 3) * 6 - 6}" cy="${y - Math.floor(i / 3) * 6}" r="4.2" fill="${i % 2 ? "#ff9cc0" : "#fff"}" stroke="#e36b98" stroke-width="1"/>`; });
      return s;
    }
    if (o.type === "lotus") {
      return `<defs>${rgrad(g, "#ffe3ee", "#f07aa6")}</defs>
        <ellipse cx="100" cy="134" rx="90" ry="14" fill="#5aa7d6" opacity=".4"/>
        <ellipse cx="54" cy="128" rx="42" ry="14" fill="#5fae4e" stroke="#3a7d32" stroke-width="2"/><path d="M54,128 l40,-4" stroke="#3a7d32" stroke-width="1.5"/>
        <ellipse cx="150" cy="132" rx="36" ry="11" fill="#6dba58" stroke="#3a7d32" stroke-width="2"/>
        <path d="M110,132 C108,100 104,86 102,74" stroke="#5c8f3a" stroke-width="4" fill="none"/>
        <path d="M102,76 C80,70 76,40 92,26 C96,48 100,60 102,76Z M102,76 C124,70 128,40 112,26 C108,48 104,60 102,76Z M102,76 C88,60 90,30 102,12 C114,30 116,60 102,76Z" fill="url(#${g})" stroke="#d45588" stroke-width="1.5"/>
        <path d="M102,78 C76,82 62,68 60,56 C80,60 92,66 102,78Z M102,78 C128,82 142,68 144,56 C124,60 112,66 102,78Z" fill="#f6a0c0" stroke="#d45588" stroke-width="1.5"/>`;
    }
    if (o.type === "cattail") {
      let s = `${shadow(100, 152, 50)}`;
      [[78, 30, -6], [104, 18, 2], [128, 40, 8]].forEach(([x, top, sw]) => {
        s += `<path d="M${x},152 L${x + sw},${top}" stroke="#7c9b4a" stroke-width="4"/>`;
        s += `<rect x="${x + sw * 0.7 - 7}" y="${top + 18}" width="14" height="46" rx="7" fill="#7a4a26" stroke="#4f2e14" stroke-width="1.5"/>`;
      });
      s += `<path d="M60,152 C64,110 56,80 44,50 M146,152 C140,110 150,80 162,56 M92,152 C96,120 88,100 84,90" stroke="#8fb05a" stroke-width="4" fill="none"/>`;
      return s;
    }
    if (o.type === "willow") {
      let s = `${shadow(100, 152, 64)}<path d="M100,152 C98,120 96,100 90,80 M98,120 C110,96 130,80 150,70 M94,104 C76,86 60,74 44,70 M92,90 C96,60 104,40 112,24" stroke="#6b4a2e" stroke-width="5" fill="none" stroke-linecap="round"/>`;
      [[60, 76], [76, 84], [120, 82], [140, 72], [104, 50], [110, 32], [150, 70], [48, 72], [96, 70]].forEach(([x, y], i) =>
        s += `<ellipse cx="${x}" cy="${y}" rx="7" ry="12" fill="#f3f0e4" stroke="#c9c0a0" stroke-width="1.5" transform="rotate(${i * 20 - 40},${x},${y})"/><ellipse cx="${x}" cy="${y}" rx="3" ry="6" fill="#ffe27a" opacity=".6" transform="rotate(${i * 20 - 40},${x},${y})"/>`);
      return s;
    }
    if (o.type === "vine") {
      let s = `<path d="M10,140 C40,110 70,150 100,110 C130,70 160,110 190,80" stroke="#5f8f3a" stroke-width="5" fill="none"/>
        <path d="M100,110 q10,-30 30,-26 M60,130 q-10,-20 4,-36" stroke="#5f8f3a" stroke-width="2" fill="none"/>`;
      [[40, 112], [100, 92], [150, 90], [70, 136], [178, 72]].forEach(([x, y], i) =>
        s += `<path d="M${x},${y} l-18,-6 l6,-16 l12,8 l8,-14 l10,12 l14,-4 l-4,16 l14,10 l-18,2z" fill="${i % 2 ? "#79b24f" : "#6aa443"}" stroke="#3f7a2c" stroke-width="1.5"/>`);
      s += `<circle cx="128" cy="120" r="7" fill="#e8e27a" stroke="#a8a040" stroke-width="1.5"/><path d="M124,118 l-3,-2 M132,118 l3,-2 M128,126 l0,3" stroke="#a8a040" stroke-width="1.5"/>`;
      return s;
    }
    return "";
  }

  // ---------------- 곤충·작은동물 ----------------
  function bug(o) {
    const g = "g" + uid++, c = o.color || "#777777", line = shade(c, -0.5);
    if (o.type === "crayfish") {
      return `<defs>${grad(g, shade(c, 0.2), shade(c, -0.2))}</defs>${shadow(100, 140, 60)}
        <path d="M70,90 C40,80 28,60 40,44 C48,54 56,62 70,70 M130,90 C160,80 172,60 160,44 C152,54 144,62 130,70" stroke="${line}" stroke-width="2" fill="none"/>
        <path d="M40,44 C30,30 34,18 46,16 C52,24 50,36 44,44Z M160,44 C170,30 166,18 154,16 C148,24 150,36 156,44Z" fill="url(#${g})" stroke="${line}" stroke-width="2"/>
        <ellipse cx="100" cy="82" rx="26" ry="20" fill="url(#${g})" stroke="${line}" stroke-width="2"/>
        ${[0, 1, 2, 3].map((i) => `<ellipse cx="100" cy="${106 + i * 9}" rx="${20 - i * 3}" ry="7" fill="url(#${g})" stroke="${line}" stroke-width="1.5"/>`).join("")}
        <path d="M100,138 l-14,10 h28z" fill="${shade(c, -0.1)}" stroke="${line}" stroke-width="1.5"/>
        <path d="M90,64 C80,40 70,30 60,22 M110,64 C120,40 130,30 140,22" stroke="${line}" stroke-width="1.5" fill="none"/>
        ${[0, 1, 2].map((i) => `<path d="M78,${86 + i * 8} l-20,${6 + i * 4} M122,${86 + i * 8} l20,${6 + i * 4}" stroke="${line}" stroke-width="2"/>`).join("")}
        ${eye(92, 66, 3.5)}${eye(108, 66, 3.5)}`;
    }
    if (o.type === "snail") {
      return `<defs>${rgrad(g, "#8a7a5a", "#3a3020")}</defs><rect x="20" y="120" width="160" height="26" rx="13" fill="#a8a090"/>
        <path d="M60,122 C70,40 120,30 130,120Z" fill="url(#${g})" stroke="#2a2010" stroke-width="2"/>
        ${[0, 1, 2, 3, 4].map((i) => `<path d="M${68 + i * 4},${118 - i * 18} q30,-4 ${56 - i * 9},${4}" stroke="#c4b48a" stroke-width="2" fill="none" opacity=".7"/>`).join("")}
        <path d="M120,122 C140,112 156,116 162,122Z" fill="#6a6250" stroke="#3a3020" stroke-width="1.5"/>
        <path d="M156,116 l8,-12 M150,116 l4,-14" stroke="#3a3020" stroke-width="2"/>`;
    }
    if (o.type === "larva") {
      const tails = o.tails || 2;
      let t = "";
      for (let i = 0; i < tails; i++) t += `<path d="M40,${86 + (i - (tails - 1) / 2) * 8} C26,${86 + (i - (tails - 1) / 2) * 20} 14,${86 + (i - (tails - 1) / 2) * 34} 6,${86 + (i - (tails - 1) / 2) * 40}" stroke="${line}" stroke-width="2.2" fill="none"/>`;
      let segs = "";
      for (let i = 0; i < 7; i++) segs += `<ellipse cx="${48 + i * 14}" cy="86" rx="10" ry="${o.flat ? 13 : 9}" fill="${i % 2 ? c : shade(c, 0.1)}" stroke="${line}" stroke-width="1.4"/>`;
      let legs = "";
      for (let i = 0; i < 3; i++) legs += `<path d="M${124 + i * 8},92 l${-6 + i * 6},18 M${124 + i * 8},80 l${-6 + i * 6},-18" stroke="${line}" stroke-width="2"/>`;
      const gills = o.gills ? [0, 1, 2, 3].map((i) => `<path d="M${54 + i * 14},76 q-4,-10 4,-14 M${54 + i * 14},96 q-4,10 4,14" stroke="#e7a0a0" stroke-width="3" fill="none"/>`).join("") : "";
      const net = o.net ? `<path d="M140,40 l30,0 l-6,30 l-24,0z M146,40 l4,30 M154,40 l2,30 M162,40 l0,30 M142,52 h26 M144,62 h22" stroke="#bcb6a0" stroke-width="1.2" fill="rgba(255,255,255,.3)"/>` : "";
      return `<rect x="0" y="118" width="200" height="34" rx="12" fill="#9a958a" opacity=".6"/><ellipse cx="60" cy="126" rx="34" ry="12" fill="#8a8578"/>${net}${t}${gills}${segs}${legs}
        <ellipse cx="152" cy="86" rx="16" ry="13" fill="${o.head || shade(c, -0.2)}" stroke="${line}" stroke-width="1.5"/>
        <path d="M164,78 q14,-14 26,-12 M164,94 q14,14 26,12" stroke="${line}" stroke-width="1.5" fill="none"/>${eye(158, 82, 3)}`;
    }
    if (o.type === "dragonfly") {
      const wing = o.wing;
      return `<path d="M30,150 C60,120 70,90 64,60" stroke="#7c9b4a" stroke-width="4" fill="none"/>
        <path d="M92,70 C70,40 30,34 14,44 C30,60 70,70 92,74Z M92,78 C70,90 34,104 20,96 C34,84 70,78 92,78Z M108,70 C130,40 170,34 186,44 C170,60 130,70 108,74Z M108,78 C130,90 166,104 180,96 C166,84 130,78 108,78Z" fill="${wing}" stroke="${shade(wing.length > 7 ? "#888888" : wing, -0.3)}" stroke-width="1.2" opacity="${o.clear ? 0.45 : 0.9}"/>
        <path d="M100,60 L100,150" stroke="${c}" stroke-width="${o.thin ? 4 : 7}" stroke-linecap="round"/>
        <path d="M100,60 L100,150" stroke="${shade(c, -0.4)}" stroke-width="1" stroke-dasharray="3 6"/>
        <ellipse cx="100" cy="66" rx="9" ry="12" fill="${c}" stroke="${line}" stroke-width="1.5"/>
        <circle cx="93" cy="54" r="6" fill="${shade(c, -0.3)}"/><circle cx="107" cy="54" r="6" fill="${shade(c, -0.3)}"/><circle cx="91" cy="52" r="2" fill="#fff"/><circle cx="105" cy="52" r="2" fill="#fff"/>`;
    }
    if (o.type === "strider") {
      return `<ellipse cx="100" cy="100" rx="96" ry="40" fill="#7cc0e6" opacity=".45"/>
        ${[[40, 70], [160, 70], [30, 130], [170, 130]].map(([x, y]) => `<ellipse cx="${x}" cy="${y + 4}" rx="10" ry="3" fill="none" stroke="#fff" stroke-width="1.5" opacity=".9"/>`).join("")}
        <path d="M96,92 L40,70 M104,92 L160,70 M96,104 L30,130 M104,104 L170,130 M100,82 l-6,-12 M100,82 l6,-12" stroke="#3a3328" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <ellipse cx="100" cy="100" rx="8" ry="26" fill="#4a4034" stroke="#2a2218" stroke-width="1.5"/>
        <circle cx="100" cy="76" r="6" fill="#4a4034"/>${eye(97, 74, 2)}${eye(103, 74, 2)}`;
    }
    return "";
  }

  // ---------------- 양서·파충류 ----------------
  function frog(o) {
    const g = "g" + uid++, c = o.color || "#777777", line = shade(c, -0.5);
    if (o.type === "salamander") {
      return `<defs>${grad(g, shade(c, 0.15), shade(c, -0.15))}</defs><rect x="0" y="120" width="200" height="34" rx="12" fill="#9a958a" opacity=".5"/>
        <path d="M40,96 C70,80 120,82 150,90 C170,94 176,104 160,108 C130,114 80,108 40,104 C24,100 10,108 4,118 C8,100 20,94 40,96Z" fill="url(#${g})" stroke="${line}" stroke-width="2"/>
        ${[50, 70, 90, 110, 130, 30].map((x, i) => `<circle cx="${x}" cy="${92 + (i % 2) * 8}" r="3" fill="#f0d24a"/>`).join("")}
        <path d="M70,104 l-10,22 M120,106 l10,20 M76,90 l-10,-20 M126,90 l12,-18" stroke="${line}" stroke-width="5" stroke-linecap="round"/>
        ${eye(158, 92, 5)}`;
    }
    if (o.type === "turtle") {
      return `<defs>${rgrad(g, "#8aa860", "#3d5a2c")}</defs>${shadow(100, 140, 66)}
        <path d="M40,120 l-14,16 M160,120 l14,16 M60,90 l-20,-12 M140,90 l20,-12" stroke="#5a6a3a" stroke-width="12" stroke-linecap="round"/>
        <ellipse cx="100" cy="106" rx="62" ry="38" fill="url(#${g})" stroke="#2a3a1a" stroke-width="2.4"/>
        <path d="M70,92 h60 M60,112 h80 M100,72 v70 M78,72 l-8,66 M122,72 l8,66" stroke="#2a3a1a" stroke-width="1.5" opacity=".45"/>
        <ellipse cx="170" cy="96" rx="20" ry="14" fill="#6a7a4a" stroke="#2a3a1a" stroke-width="2"/>
        <ellipse cx="166" cy="98" rx="8" ry="4" fill="#e0402a"/>
        <path d="M156,90 q10,-2 26,4 M154,104 q14,2 26,-2" stroke="#e8d24a" stroke-width="2" fill="none"/>${eye(176, 92, 3)}`;
    }
    const round = o.type === "toad";
    const big = o.big ? 1.15 : 1;
    return `<defs>${rgrad(g, shade(c, 0.25), shade(c, -0.15))}</defs>${shadow(100, 140, 58 * big)}
      <path d="M54,120 C30,126 24,140 40,142 C56,144 66,134 70,124 M146,120 C170,126 176,140 160,142 C144,144 134,134 130,124" fill="${shade(c, -0.05)}" stroke="${line}" stroke-width="2"/>
      <path d="M${100 - 50 * big},${round ? 110 : 116} C${100 - 52 * big},${round ? 60 : 74} ${100 + 52 * big},${round ? 60 : 74} ${100 + 50 * big},${round ? 110 : 116} C${100 + 40 * big},138 ${100 - 40 * big},138 ${100 - 50 * big},${round ? 110 : 116}Z" fill="url(#${g})" stroke="${line}" stroke-width="2.2"/>
      ${o.stripe ? `<path d="M100,72 L100,132" stroke="${o.stripe}" stroke-width="6" stroke-linecap="round"/>` : ""}
      ${o.spots ? [[70, 98], [128, 96], [86, 118], [118, 120], [64, 116], [138, 114]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="4" fill="${o.spots}" opacity=".75"/>`).join("") : ""}
      <path d="M${100 - 38 * big},${round ? 104 : 108} q${38 * big},14 ${76 * big},0" stroke="${line}" stroke-width="2" fill="none"/>
      ${o.tympanum ? `<circle cx="${100 - 30 * big}" cy="92" r="8" fill="${shade(c, -0.2)}" stroke="${line}" stroke-width="1.2"/><circle cx="${100 + 30 * big}" cy="92" r="8" fill="${shade(c, -0.2)}" stroke="${line}" stroke-width="1.2"/>` : ""}
      ${o.sac ? `<ellipse cx="${100 - 46}" cy="106" rx="12" ry="9" fill="#f2f0e0" stroke="${line}" stroke-width="1.2" opacity=".9"/>` : ""}
      <path d="M62,128 l-6,10 M138,128 l6,10" stroke="${line}" stroke-width="3"/>
      ${eye(100 - 24 * big, round ? 78 : 76, 8)}${eye(100 + 24 * big, round ? 78 : 76, 8)}`;
  }

  // ---------------- 포유류 ----------------
  function mammal(o) {
    const g = "g" + uid++, c = o.color || "#777777", line = shade(c, -0.5);
    if (o.type === "otter") {
      return `<defs>${grad(g, shade(c, 0.1), shade(c, -0.2))}</defs><ellipse cx="100" cy="136" rx="90" ry="12" fill="#5aa7d6" opacity=".4"/>
        <path d="M30,124 C10,128 4,120 8,112 C20,118 34,116 48,112" fill="${c}" stroke="${line}" stroke-width="2"/>
        <path d="M44,118 C40,90 70,70 104,74 C136,78 150,100 146,124 C120,134 70,134 44,118Z" fill="url(#${g})" stroke="${line}" stroke-width="2"/>
        <path d="M118,80 C120,52 140,40 160,44 C182,48 186,72 172,84 C160,94 136,96 118,80Z" fill="url(#${g})" stroke="${line}" stroke-width="2"/>
        <path d="M140,72 C150,84 170,84 180,72 C176,62 150,60 140,72Z" fill="#e6d4b4"/>
        <circle cx="146" cy="44" r="6" fill="${shade(c, -0.2)}"/><circle cx="174" cy="68" r="5" fill="#222"/>
        <path d="M168,74 l16,-2 M168,77 l16,3 M164,76 l-14,4" stroke="#fff" stroke-width="1"/>
        <path d="M110,120 C116,100 136,98 140,112" fill="${shade(c, -0.1)}" stroke="${line}" stroke-width="1.5"/>
        ${eye(156, 60, 4.5)}`;
    }
    if (o.type === "deer") {
      return `<defs>${grad(g, shade(c, 0.1), shade(c, -0.15))}</defs>${shadow(100, 150, 50)}
        <path d="M70,104 L66,148 M84,108 L86,148 M122,106 L120,148 M136,100 L142,148" stroke="${shade(c, -0.2)}" stroke-width="7" stroke-linecap="round"/>
        <path d="M54,92 C56,70 120,62 146,76 C156,92 150,110 130,112 C100,116 64,114 54,92Z" fill="url(#${g})" stroke="${line}" stroke-width="2"/>
        <path d="M136,80 C140,60 146,44 150,36" stroke="${c}" stroke-width="18" stroke-linecap="round"/>
        <path d="M144,26 C160,22 178,30 182,40 C176,46 160,46 146,42Z" fill="url(#${g})" stroke="${line}" stroke-width="2"/>
        <path d="M144,28 C136,14 140,6 148,10 C150,16 150,22 148,28Z M156,26 C152,12 158,6 164,12 C164,18 162,22 158,26Z" fill="${shade(c, -0.1)}" stroke="${line}" stroke-width="1.5"/>
        <circle cx="180" cy="38" r="3.5" fill="#222"/><path d="M168,44 l-2,10" stroke="#f4f0e4" stroke-width="3" stroke-linecap="round"/>
        ${eye(160, 32, 4)}`;
    }
    if (o.type === "nutria") {
      return `<defs>${grad(g, shade(c, 0.1), shade(c, -0.2))}</defs>${shadow(100, 140, 64)}
        <path d="M40,118 C20,124 8,120 4,108" stroke="#8a6a5a" stroke-width="6" fill="none" stroke-linecap="round"/>
        <path d="M40,116 C30,80 80,64 120,72 C150,78 160,104 150,126 C120,138 60,136 40,116Z" fill="url(#${g})" stroke="${line}" stroke-width="2"/>
        <path d="M130,78 C140,58 168,56 180,72 C188,86 178,100 160,102 C144,104 132,94 130,78Z" fill="url(#${g})" stroke="${line}" stroke-width="2"/>
        <circle cx="140" cy="64" r="6" fill="${shade(c, -0.2)}"/>
        <rect x="170" y="94" width="5" height="9" rx="1" fill="#f08a1a"/><rect x="176" y="94" width="5" height="9" rx="1" fill="#f08a1a"/>
        <circle cx="184" cy="84" r="4" fill="#222"/><path d="M178,90 l16,-2 M178,92 l16,4" stroke="#ddd" stroke-width="1"/>
        ${eye(162, 76, 4)}`;
    }
    return "";
  }

  // ---------------- 생물별 설정 ----------------
  const ART = {
    beodeulchi: ["fish", { back: "#9a7b4a", belly: "#efe2c0", spots: "#3b2e1a", slim: true }],
    pirami: ["fish", { back: "#7f9bb0", belly: "#f4f6f4", rainbow: true, slim: true, bars: 4 }],
    galgyeoni: ["fish", { back: "#6c7f66", belly: "#eef0e4", stripe: "#2b3a2c", stripeW: 9, bigEye: true, slim: true }],
    mireo: ["fish", { back: "#8a7d5e", belly: "#e8e0c8", bars: 5, flatHead: true, bigEye: true }],
    ingeo: ["fish", { back: "#8d7a3a", belly: "#f2e2a4", scales: true, tall: true, whisk: 2 }],
    bungeo: ["fish", { back: "#7d7a4c", belly: "#ece2b4", scales: true, tall: true }],
    nuchi: ["fish", { back: "#8c96a0", belly: "#f6f6f2", long: true, spots: "#59636b" }],
    gangjunchi: ["fish", { back: "#8ea2b2", belly: "#fbfbf8", long: true, upJaw: true, tall: true }],
    megi: ["fish", { back: "#4f5446", belly: "#c9c6b0", long: true, flatHead: true, bigMouth: true, whisk: 2, spots: "#2f3229" }],
    dongjagae: ["fish", { back: "#c69a2e", belly: "#f6e6a4", whisk: 4, bars: 3, bigFin: true }],
    baemjangeo: ["fish", { back: "#4a5a3a", belly: "#e0dcc0", eel: true }],
    bluegill: ["fish", { back: "#5f7a5a", belly: "#f2c46a", tall: true, bars: 6, gillSpot: "#1c2a5c" }],
    bass: ["fish", { back: "#5c7a3e", belly: "#ecebd6", stripe: "#2f3f20", stripeW: 8, bigMouth: true, bigFin: true }],
    soebaengno: ["bird", { type: "heron", body: "#ffffff", bill: "#222222", legs: "#222", feet: "#f2cc2a", crest: "#f4f4f4" }],
    waegari: ["bird", { type: "heron", body: "#9aa3aa", bill: "#e8b23a", legs: "#9a8a5a", crest: "#2a2a2a" }],
    huinbyam: ["bird", { type: "duck", body: "#7a5f44", head: "#d9c7a6", wing: "#5e4a36", speculum: "#2a6bb0", bill: "#2a2a2a", billTip: "#f2cc2a", cheek: "#efe4cc" }],
    mulchongsae: ["bird", { type: "small", body: "#1f8fc4", back: "#1f9fd4", head: "#1a6f9e", belly: "#f08a3a", wing: "#167aa8", bill: "#222", longBill: true, bigHead: true, cheek: "#f08a3a", feet: "#e0503a" }],
    norang: ["bird", { type: "small", body: "#7d8580", belly: "#f5d93a", wing: "#3a3e3a", bill: "#333", longTail: true, tailUp: true, feet: "#c9a8a0" }],
    gamaugi: ["bird", { type: "cormorant", body: "#222" }],
    keungoni: ["bird", { type: "swan", body: "#fbfbf6", bill: "#f2cc2a", billTip: "#222" }],
    cheongdung: ["bird", { type: "duck", body: "#b6aea0", head: "#1f7a4a", neck: "#1f7a4a", ring: true, wing: "#8e8676", speculum: "#3a4aa8", bill: "#f2cc2a" }],
    keungireogi: ["bird", { type: "goose", body: "#7a6650", head: "#5a4a38", neck: "#6a5844", wing: "#5f4e3c", bill: "#2a2a2a", billTip: "#f2a63a" }],
    gaegaebi: ["bird", { type: "small", body: "#a0805a", belly: "#f1e4c8", wing: "#86683f", bill: "#5a4a3a", reed: true, longTail: true }],
    galdae: ["plant", { type: "reed", plume: "#a8835a" }],
    eoksae: ["plant", { type: "reed", plume: "#f0ece0", silver: true }],
    dalppuri: ["plant", { type: "reed", plume: "#b8955e", runner: true }],
    gomari: ["plant", { type: "gomari" }],
    gaetbeodeul: ["plant", { type: "willow" }],
    yeonkkot: ["plant", { type: "lotus" }],
    budeul: ["plant", { type: "cattail" }],
    gasibak: ["plant", { type: "vine" }],
    gaje: ["bug", { type: "crayfish", color: "#9a6a3a" }],
    daseulgi: ["bug", { type: "snail" }],
    gangdorae: ["bug", { type: "larva", color: "#b08a4a", tails: 2, flat: true }],
    haru: ["bug", { type: "larva", color: "#a6905a", tails: 3, gills: true }],
    nalodorae: ["bug", { type: "larva", color: "#c9c09a", head: "#2a2a2a", tails: 0, net: false }],
    muljamjari: ["bug", { type: "dragonfly", color: "#2fae6a", wing: "#1a1a1a" }],
    silsamjari: ["bug", { type: "dragonfly", color: "#e8cc3a", wing: "#dfeef6", clear: true, thin: true }],
    sogeumjaengi: ["bug", { type: "strider" }],
    dorongnyong: ["frog", { type: "salamander", color: "#7a5a3a" }],
    maengkkongi: ["frog", { type: "toad", color: "#9aa858", spots: "#4a5a2a", sac: true }],
    chamgaeguri: ["frog", { type: "frog", color: "#8fb85a", stripe: "#d8f07a", spots: "#2a3a1a", tympanum: true }],
    hwangso: ["frog", { type: "frog", color: "#6a8a3a", big: true, tympanum: true, spots: "#3a4a20" }],
    redear: ["frog", { type: "turtle" }],
    sudal: ["mammal", { type: "otter", color: "#6a4a32" }],
    gorani: ["mammal", { type: "deer", color: "#b08a5a" }],
    nutria: ["mammal", { type: "nutria", color: "#6e5a48" }],
  };
  const DRAW = { fish, bird, plant, bug, frog, mammal };

  function inner(id) {
    const a = ART[id];
    if (!a) return null;
    return DRAW[a[0]](a[1]);
  }

  window.SpeciesArt = {
    has: (id) => !!ART[id],
    svg(id) {
      const body = inner(id);
      if (!body) return "";
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 160" role="img">${body}</svg>`;
    },
    dataUrl(id) { const s = this.svg(id); return s ? "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s) : ""; },
  };
})();

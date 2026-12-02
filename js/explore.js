// 탐험 맵: 캐릭터를 움직여 생물을 찾는 그림 지도
(function () {
  const { $, $$, openSpecies, found, byId } = App;
  const W = 1600, H = 1100;
  const SPEED = 230;
  const NEAR = 48;

  const STREAM = [[1600, 90], [1480, 150], [1380, 200], [1240, 290], [1060, 370], [920, 445], [780, 500], [640, 492], [500, 470], [300, 462]];
  const RIVER_EDGE = (y) => 320 + Math.sin(y / 120) * 18; // 낙동강 오른쪽 물가선

  let canvas, ctx, inited = false, running = false, last = 0, t = 0;
  let dpr = 1, scale = 1, cam = { x: 0, y: 0 };
  const player = { x: 760, y: 770, face: 1 };
  const keys = new Set();
  let target = null, pendingSpot = null, nearSpot = null, currentZone = null;
  let spots = [];
  let trees = [], reeds = [], buildings = [], lotus = [];

  // 결정적인 난수 (매번 같은 배치)
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  function buildWorld() {
    spots = [];
    ZONES.forEach((z) => {
      // 탐험 맵에서는 생물마다 첫 번째 장소에 한 번만 숨겨 둬요
      const list = SPECIES.filter((s) => s.places[0] === z.id);
      list.forEach((s, i) => {
        const a = i * 2.39996 + z.ex * 0.01;
        const r = 70 + 34 * Math.sqrt(i);
        spots.push({ sp: s.id, zone: z.id, x: z.ex + Math.cos(a) * r, y: z.ey + Math.sin(a) * r * 0.8, phase: rnd() * 6 });
      });
    });
    for (let i = 0; i < 70; i++) trees.push({ x: 1150 + rnd() * 450, y: 20 + rnd() * 330 - (rnd() * 60), s: 0.8 + rnd() * 0.6 });
    for (let i = 0; i < 26; i++) trees.push({ x: 360 + rnd() * 1100, y: 560 + rnd() * 520, s: 0.6 + rnd() * 0.4, park: true });
    for (let i = 0; i < 260; i++) reeds.push({ x: 350 + rnd() * 300, y: 90 + rnd() * 300, h: 14 + rnd() * 14 });
    for (let i = 0; i < 22; i++) lotus.push({ x: 450 + rnd() * 150, y: 770 + rnd() * 110, r: 7 + rnd() * 6 });
    for (let gx = 0; gx < 4; gx++) for (let gy = 0; gy < 3; gy++) {
      const x = 1030 + gx * 140 + rnd() * 20, y = 600 + gy * 160 + rnd() * 20;
      if (Math.hypot(x - 880, y - 660) > 120) buildings.push({ x, y, w: 80 + rnd() * 30, h: 90 + rnd() * 40 });
    }
    trees = trees.filter((tr) => !(tr.park && (tr.x < 680 || Math.hypot(tr.x - 880, tr.y - 660) < 110 || buildings.some((b) => tr.x > b.x - 20 && tr.x < b.x + b.w + 20 && tr.y > b.y - 20 && tr.y < b.y + b.h + 20))));
  }

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    canvas.style.width = rect.width + "px";
    canvas.style.height = rect.height + "px";
    scale = Math.max(0.8, Math.min(1.15, Math.min(rect.width / 820, rect.height / 560)));
  }

  function viewSize() { return { vw: canvas.width / dpr / scale, vh: canvas.height / dpr / scale }; }

  function updateCam() {
    const { vw, vh } = viewSize();
    cam.x = Math.max(0, Math.min(W - vw, player.x - vw / 2));
    cam.y = Math.max(0, Math.min(H - vh, player.y - vh / 2));
    if (vw > W) cam.x = (W - vw) / 2;
    if (vh > H) cam.y = (H - vh) / 2;
  }

  // ---------- 그리기 ----------
  function drawBackground() {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#cfe8b0"); g.addColorStop(1, "#b6dc95");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // 금정산
    ctx.fillStyle = "#8fbf6a";
    ctx.beginPath(); ctx.moveTo(1050, 0); ctx.quadraticCurveTo(1150, 330, 1600, 420); ctx.lineTo(1600, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#7aae57";
    ctx.beginPath(); ctx.moveTo(1250, 0); ctx.quadraticCurveTo(1320, 220, 1600, 270); ctx.lineTo(1600, 0); ctx.closePath(); ctx.fill();

    // 도시 땅
    ctx.fillStyle = "#e4e1d6";
    ctx.beginPath(); ctx.moveTo(700, 560); ctx.lineTo(1600, 520); ctx.lineTo(1600, 1100); ctx.lineTo(700, 1100); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 16;
    ctx.beginPath(); ctx.moveTo(700, 580); ctx.lineTo(1600, 545); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(990, 560); ctx.lineTo(990, 1100); ctx.stroke();

    // 생태공원 (풀밭)
    ctx.fillStyle = "#a9d686";
    ctx.beginPath(); ctx.moveTo(330, 0); ctx.lineTo(680, 0); ctx.lineTo(690, 1100); ctx.lineTo(330, 1100); ctx.closePath(); ctx.fill();

    // 낙동강
    const rg = ctx.createLinearGradient(0, 0, 340, 0);
    rg.addColorStop(0, "#2e6fa8"); rg.addColorStop(1, "#4f97cf");
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.moveTo(0, 0);
    for (let y = 0; y <= H; y += 20) ctx.lineTo(RIVER_EDGE(y), y);
    ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const y = (i * 83 + t * 18) % H, x = 40 + (i * 53) % 230;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 12, y - 5, x + 24, y); ctx.stroke();
    }
    // 데크 길
    ctx.fillStyle = "#c79a64";
    ctx.fillRect(140, 560, 200, 16);
    ctx.fillRect(140, 560, 16, 190);
    label("낙동강", 150, 330, 34, "#fff", "rgba(20,60,100,.5)");

    // 연못
    ctx.fillStyle = "#5aa7d6";
    ctx.beginPath(); ctx.ellipse(525, 825, 120, 85, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#8ccbe9"; ctx.lineWidth = 6; ctx.stroke();
    lotus.forEach((l) => {
      ctx.fillStyle = "#5bab4e"; ctx.beginPath(); ctx.arc(l.x, l.y, l.r, 0.3, Math.PI * 2); ctx.lineTo(l.x, l.y); ctx.fill();
    });
    ctx.font = "16px serif"; ctx.textAlign = "center";
    [[480, 800], [560, 850], [520, 780]].forEach(([x, y]) => ctx.fillText("🪷", x, y));

    // 갈대
    ctx.strokeStyle = "#b99a5b"; ctx.lineWidth = 2;
    reeds.forEach((r) => {
      const sway = Math.sin(t * 1.6 + r.x * 0.05) * 3;
      ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.quadraticCurveTo(r.x + sway / 2, r.y - r.h / 2, r.x + sway, r.y - r.h); ctx.stroke();
      ctx.fillStyle = "#cfae6a"; ctx.beginPath(); ctx.ellipse(r.x + sway, r.y - r.h - 3, 2.2, 5, 0, 0, Math.PI * 2); ctx.fill();
    });

    // 대천천
    const path = () => { ctx.beginPath(); ctx.moveTo(...STREAM[0]); for (let i = 1; i < STREAM.length - 1; i++) { const [x, y] = STREAM[i], [nx, ny] = STREAM[i + 1]; ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2); } ctx.lineTo(...STREAM[STREAM.length - 1]); };
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    path(); ctx.strokeStyle = "#e9dcc0"; ctx.lineWidth = 52; ctx.stroke();
    path(); ctx.strokeStyle = "#62b4e2"; ctx.lineWidth = 28; ctx.stroke();
    ctx.setLineDash([10, 18]); ctx.lineDashOffset = -t * 30;
    path(); ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 3; ctx.stroke();
    ctx.setLineDash([]);
    label("대천천", 1160, 290, 22, "#fff", "rgba(30,110,160,.65)");

    // 화명교
    ctx.save(); ctx.translate(780, 500); ctx.rotate(-0.15);
    ctx.fillStyle = "#a0876a"; ctx.fillRect(-22, -48, 44, 96);
    ctx.fillStyle = "#c8b293"; ctx.fillRect(-16, -48, 32, 96);
    ctx.restore();

    // 건물
    buildings.forEach((b) => {
      ctx.fillStyle = "#c9c5ba"; ctx.fillRect(b.x + 6, b.y + 6, b.w, b.h);
      ctx.fillStyle = "#f4f1ea"; ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = "#a9c4da";
      for (let wx = b.x + 10; wx < b.x + b.w - 10; wx += 18) for (let wy = b.y + 10; wy < b.y + b.h - 10; wy += 20) ctx.fillRect(wx, wy, 9, 11);
    });

    // 학교
    ctx.fillStyle = "#f2c879"; ctx.fillRect(820, 620, 120, 70);
    ctx.fillStyle = "#d9534f"; ctx.beginPath(); ctx.moveTo(810, 622); ctx.lineTo(880, 585); ctx.lineTo(950, 622); ctx.fill();
    ctx.fillStyle = "#8ab6d6"; for (let i = 0; i < 4; i++) ctx.fillRect(832 + i * 26, 638, 16, 16);
    ctx.fillStyle = "#7a5a3a"; ctx.fillRect(870, 664, 20, 26);
    label("🏫 " + SCHOOL.name, 880, 712, 15, "#5b3b1a", "rgba(255,255,255,.85)");

    // 나무
    trees.forEach((tr) => {
      ctx.fillStyle = "rgba(0,0,0,.12)"; ctx.beginPath(); ctx.ellipse(tr.x + 3, tr.y + 12 * tr.s, 12 * tr.s, 5 * tr.s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = tr.park ? "#4f9a45" : "#3f8a3c";
      ctx.beginPath(); ctx.arc(tr.x, tr.y, 14 * tr.s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.15)"; ctx.beginPath(); ctx.arc(tr.x - 4 * tr.s, tr.y - 4 * tr.s, 6 * tr.s, 0, Math.PI * 2); ctx.fill();
    });

    // 장소 표지판
    ZONES.forEach((z) => {
      const y = z.ey - 14;
      ctx.fillStyle = "#7a5a3a"; ctx.fillRect(z.ex - 2, y + 8, 4, 26);
      label(`${z.icon} ${z.name}`, z.ex, y, 15, "#3d2b16", "rgba(255,248,225,.95)", RIVERS[z.river].color);
    });
  }

  function label(text, x, y, size, color, bg, border) {
    ctx.font = `${size}px Jua, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const w = ctx.measureText(text).width + size;
    const h = size * 1.7;
    ctx.fillStyle = bg;
    roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
    if (border) { ctx.strokeStyle = border; ctx.lineWidth = 2.5; ctx.stroke(); }
    ctx.fillStyle = color; ctx.fillText(text, x, y + 1);
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function drawSpots() {
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    spots.forEach((s) => {
      const bob = Math.sin(t * 3 + s.phase) * 3;
      const got = found.has(s.sp);
      const near = nearSpot === s;
      ctx.fillStyle = "rgba(0,0,0,.15)"; ctx.beginPath(); ctx.ellipse(s.x, s.y + 16, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = got ? "rgba(255,255,255,.92)" : "rgba(255,240,170,.95)";
      ctx.strokeStyle = near ? "#ff7a00" : got ? CATEGORIES[byId[s.sp].cat].color : "#e0a800";
      ctx.lineWidth = near ? 4 : 2.5;
      ctx.beginPath(); ctx.arc(s.x, s.y + bob, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.font = got ? "21px serif" : "bold 20px Jua, sans-serif";
      ctx.fillStyle = "#8a5a00";
      ctx.fillText(got ? byId[s.sp].emoji : "?", s.x, s.y + bob + 1);
      if (!got) { // 반짝이
        const a = (t * 2 + s.phase) % 2;
        if (a < 1) { ctx.font = "12px serif"; ctx.globalAlpha = 1 - a; ctx.fillText("✨", s.x + 16, s.y - 16 + bob - a * 8); ctx.globalAlpha = 1; }
      }
      if (near || (got && scale > 0.8)) {
        ctx.font = "13px Jua, sans-serif"; ctx.fillStyle = "#333";
        ctx.fillText(got ? byId[s.sp].name : "???", s.x, s.y + 32);
      }
    });
  }

  function drawPlayer() {
    const walk = target || keys.size ? Math.sin(t * 14) * 2.5 : 0;
    ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.beginPath(); ctx.ellipse(player.x, player.y + 18, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(player.x, player.y + walk); ctx.scale(player.face, 1);
    ctx.font = "34px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("🧒", 0, 0);
    ctx.restore();
    ctx.font = "15px serif"; ctx.fillText("🎒", player.x + 12 * player.face, player.y + 6 + walk);
    if (target) {
      ctx.strokeStyle = "rgba(255,122,0,.7)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(target.x, target.y, 10 + Math.sin(t * 8) * 2, 0, Math.PI * 2); ctx.stroke();
    }
  }

  // ---------- 움직임 ----------
  function update(dt) {
    let dx = 0, dy = 0;
    if (keys.has("left")) dx -= 1;
    if (keys.has("right")) dx += 1;
    if (keys.has("up")) dy -= 1;
    if (keys.has("down")) dy += 1;
    if (dx || dy) { target = null; pendingSpot = null; }
    else if (target) {
      const tx = target.x - player.x, ty = target.y - player.y, d = Math.hypot(tx, ty);
      if (d < 4) { target = null; }
      else { dx = tx / d; dy = ty / d; if (d < SPEED * dt) { player.x = target.x; player.y = target.y; dx = dy = 0; target = null; } }
    }
    if (dx || dy) {
      const len = Math.hypot(dx, dy);
      player.x = Math.max(20, Math.min(W - 20, player.x + (dx / len) * SPEED * dt));
      player.y = Math.max(30, Math.min(H - 25, player.y + (dy / len) * SPEED * dt));
      if (Math.abs(dx) > 0.2) player.face = dx > 0 ? 1 : -1;
    }

    // 가까운 생물
    let best = null, bd = NEAR;
    spots.forEach((s) => { const d = Math.hypot(s.x - player.x, s.y - player.y); if (d < bd) { bd = d; best = s; } });
    if (best !== nearSpot) {
      nearSpot = best;
      const btn = $("#lookBtn");
      btn.hidden = !best;
      if (best) btn.textContent = found.has(best.sp) ? `🔍 ${byId[best.sp].name} 다시 보기` : "🔍 살펴보기";
    }
    if (pendingSpot && !target) {
      if (Math.hypot(pendingSpot.x - player.x, pendingSpot.y - player.y) < NEAR) look(pendingSpot);
      pendingSpot = null;
    }

    // 지금 있는 장소
    let zone = null, zd = 200;
    ZONES.forEach((z) => { const d = Math.hypot(z.ex - player.x, z.ey - player.y); if (d < zd) { zd = d; zone = z; } });
    if (zone !== currentZone) {
      currentZone = zone;
      const b = $("#zoneBanner");
      if (zone) {
        const list = SPECIES.filter((s) => s.places[0] === zone.id);
        const got = list.filter((s) => found.has(s.id)).length;
        b.innerHTML = `<b>${zone.icon} ${App.esc(zone.name)}</b><span>${App.esc(zone.intro)}</span><em>찾은 생물 ${got} / ${list.length}</em>`;
        b.style.setProperty("--r", RIVERS[zone.river].color);
        b.classList.add("show");
      } else b.classList.remove("show");
    }
  }

  function look(s) {
    keys.clear();
    openSpecies(s.sp, { discover: true });
    currentZone = undefined; // 배너 숫자 새로 고침
    nearSpot = undefined;
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now; t += dt;
    if (!$("#speciesDialog").open) update(dt);
    updateCam();
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, -cam.x * dpr * scale, -cam.y * dpr * scale);
    ctx.fillStyle = "#b6dc95"; ctx.fillRect(cam.x - 10, cam.y - 10, W + 20, H + 20);
    drawBackground();
    drawSpots();
    drawPlayer();
    requestAnimationFrame(frame);
  }

  // ---------- 입력 ----------
  const KEYMAP = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", a: "left", d: "right", w: "up", s: "down" };
  function onKey(e, down) {
    if (!running || $("#speciesDialog").open) return;
    if (e.target.closest("input, textarea, select")) return;
    const dir = KEYMAP[e.key];
    if (dir) { e.preventDefault(); down ? keys.add(dir) : keys.delete(dir); }
    if (down && (e.key === "Enter" || e.key === " ") && nearSpot) { e.preventDefault(); look(nearSpot); }
  }

  function init() {
    if (inited) return;
    inited = true;
    canvas = $("#exploreCanvas");
    ctx = canvas.getContext("2d");
    buildWorld();
    resize();
    window.addEventListener("resize", () => running && resize());
    window.addEventListener("keydown", (e) => onKey(e, true));
    window.addEventListener("keyup", (e) => onKey(e, false));

    canvas.addEventListener("pointerdown", (e) => {
      const r = canvas.getBoundingClientRect();
      const wx = (e.clientX - r.left) / scale + cam.x, wy = (e.clientY - r.top) / scale + cam.y;
      const hit = spots.find((s) => Math.hypot(s.x - wx, s.y - wy) < 24);
      if (hit) {
        if (Math.hypot(hit.x - player.x, hit.y - player.y) < NEAR) { look(hit); return; }
        target = { x: hit.x, y: hit.y + 30 }; pendingSpot = hit;
      } else { target = { x: wx, y: wy }; pendingSpot = null; }
    });

    $("#lookBtn").addEventListener("click", () => nearSpot && look(nearSpot));
    $$(".dpad button").forEach((b) => {
      const dir = b.dataset.dir;
      const on = (e) => { e.preventDefault(); keys.add(dir); };
      const off = () => keys.delete(dir);
      b.addEventListener("pointerdown", on);
      ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => b.addEventListener(ev, off));
    });
  }

  document.addEventListener("tab-shown", (e) => {
    if (e.detail === "explore") {
      init();
      resize();
      if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    } else { running = false; keys.clear(); }
  });
  document.addEventListener("found-changed", () => { currentZone = undefined; });
})();

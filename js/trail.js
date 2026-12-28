// 그림 탐험. 3D와 지도 라이브러리는 해당 화면을 열 때만 불러와요.
(function () {
  const { $, esc, switchTab, openSpecies } = App;
  const stops = [
    ["valley", "금정산 계곡"], ["midstream", "대천천 산책길"], ["bridge", "화명교"],
    ["mouth", "두 물길 합류점"], ["reeds", "갈대숲"], ["wetland", "연못과 습지"], ["nakdong", "낙동강 강가"],
  ];
  $("#habitatGrid").innerHTML = stops.map(([id, name]) => `
    <button type="button" class="habitat" data-zone="${id}">
      <img src="images/${id === "bridge" ? "hwamyeong" : id}.webp" alt="" loading="lazy">
      <span><small>${esc(RIVERS[App.zoneById[id].river].name)}</small><strong>${esc(name)}</strong></span>
      <i aria-hidden="true">↗</i>
    </button>`).join("");

  // Coordinates are fractions of the painted panorama, so destinations survive a resize.
  const visits = {
    bridge: ["soebaengno", "바위 위에 하얀 새가 서 있어요.", .797, .57],
    valley: ["gaje", "돌 틈에 집게발이 보여요.", .782, .76],
    midstream: ["pirami", "물속에서 은빛 꼬리가 반짝여요.", .782, .76],
    mouth: ["sudal", "물가에 동그란 귀가 보여요.", .765, .65],
    reeds: ["gaegaebi", "갈대 사이에 작은 부리가 보여요.", .777, .32],
    wetland: ["yeonkkot", "물 위로 분홍 꽃잎이 올라왔어요.", .771, .40],
    nakdong: ["ingeo", "물속에 커다란 비늘이 보여요.", .750, .64],
  };
  const route = Array.from($("#riverSite").options, option => option.value);
  const stage = $("#trailStage"), world = $("#trailWorld"), child = $("#trailChild");
  const sprite = child.querySelector("span"), clue = $("#trailClue"), marker = $("#trailDestination");
  const follow = $("#followClue"), next = $("#nextStop"), hint = $("#trailHint");
  const keys = new Set();
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let place = "bridge", x = .13, y = .90, camera = 0, worldWidth = 1, stride = 0;
  let target = null, frame = 0, lastTime = 0, entryWalk = true, lastLabel = "";
  const canWalk = () => $("#tab-explore").classList.contains("active") && !document.hidden && !$("#speciesDialog").open;
  const besideClue = () => Math.abs(x - visits[place][2]) * worldWidth < Math.max(28, stage.clientHeight * .16);

  function controls() {
    const [id, clueText] = visits[place];
    const near = besideClue();
    const label = near ? "가까이 살펴보기" : "흔적까지 걷기 →";
    let message = near ? "흔적 가까이에 도착했어요. 자세히 살펴볼까요?" : clueText;
    if (target?.action === "next") message = "산책길 끝에서 다음 장소로 이어져요.";
    if (message !== lastLabel) { hint.textContent = message; lastLabel = message; }
    if (label !== follow.textContent) follow.textContent = label;
    next.hidden = !App.met.has(id);
  }

  function draw() {
    camera = clamp(x * worldWidth - stage.clientWidth * .39, 0, worldWidth - stage.clientWidth);
    world.style.transform = "translateX(" + (-camera).toFixed(2) + "px)";
    child.style.left = (x * 100) + "%";
    child.style.top = (y * 100) + "%";
    const pose = Math.floor(stride) % 20;
    sprite.style.backgroundPosition = (pose % 5 * 25) + "% " + (Math.floor(pose / 5) * 100 / 3) + "%";
    controls();
  }
  function resize() {
    if (!stage.clientWidth) return;
    worldWidth = Math.max(stage.clientHeight * 3, stage.clientWidth * 1.42);
    world.style.width = Math.round(worldWidth) + "px";
    draw();
  }
  function stop() {
    cancelAnimationFrame(frame); frame = 0; lastTime = 0;
    keys.clear(); target = null; marker.hidden = true;
    child.classList.remove("stepping");
  }
  function schedule() {
    if (!frame && canWalk()) frame = requestAnimationFrame(step);
  }
  function go(tx, ty, action = "") {
    if (!canWalk()) return;
    entryWalk = false; keys.clear();
    target = { x: clamp(tx, .035, .965), y: clamp(ty, .87, .95), action };
    marker.style.left = (target.x * 100) + "%"; marker.style.top = (target.y * 100) + "%";
    marker.hidden = action === "intro";
    schedule();
  }
  function inspect() {
    stop();
    openSpecies(visits[place][0], { discover: true });
    controls();
  }
  function approach() {
    if (besideClue()) inspect();
    else go(visits[place][2], .90, "inspect");
  }
  function step(now) {
    frame = 0;
    if (!canWalk()) { stop(); return; }
    const dt = lastTime ? Math.min((now - lastTime) / 1000, .05) : 0;
    lastTime = now;
    const speed = clamp(stage.clientHeight * .36, 105, 190);
    let dx = 0, dy = 0, arrived = false;
    if (keys.size) {
      for (const key of keys) { dx += arrows[key][0]; dy += arrows[key][1]; }
      const length = Math.hypot(dx, dy) || 1;
      dx = dx / length * speed * dt; dy = dy / length * speed * dt * .52;
    } else if (target) {
      dx = (target.x - x) * worldWidth;
      dy = (target.y - y) * stage.clientHeight;
      const distance = Math.hypot(dx, dy);
      const travel = speed * dt;
      arrived = distance <= travel;
      if (!arrived) { dx *= travel / distance; dy *= travel / distance; }
    }
    const oldX = x, oldY = y;
    x = clamp(x + dx / worldWidth, .035, .965);
    y = clamp(y + dy / stage.clientHeight, .87, .95);
    if (Math.abs(dx) > .01) child.style.setProperty("--face", dx > 0 ? 1 : -1);
    const walked = Math.hypot((x - oldX) * worldWidth, (y - oldY) * stage.clientHeight);
    child.classList.toggle("stepping", walked > .01);
    // The 20 Blender poses cover 1.222 world units, framed at a height of 1.78.
    stride += walked * 20 * 1.78 / (child.clientHeight * 1.222 || 1);
    draw();
    const edge = dx > 0 && x >= .958 ? 1 : dx < 0 && x <= .042 ? -1 : 0;
    if (edge) {
      const nextPlace = route[(route.indexOf(place) + edge + route.length) % route.length];
      enterPlace(nextPlace, edge);
      return;
    }
    if (arrived) {
      const action = target.action;
      target = null; marker.hidden = true;
      if (action === "inspect") { inspect(); return; }
    }
    if (keys.size || target) schedule();
    else { lastTime = 0; child.classList.remove("stepping"); controls(); }
  }
  function enterPlace(id, direction = 0) {
    const held = direction ? [...keys] : [];
    stop(); place = id;
    x = direction > 0 ? .065 : direction < 0 ? .935 : .13;
    if (!direction) { y = .90; stride = 0; }
    entryWalk = !direction;
    held.forEach(key => keys.add(key));
    const [species, , cx, cy] = visits[id];
    const name = stops.find(([key]) => key === id)[1];
    $("#trailView").src = "images/trail-" + id + ".webp";
    $("#trailView").alt = name + "의 산책길과 물가";
    $("#trailTitle").textContent = name + (id === "bridge" ? " 산책길" : "");
    $("#trailRiver").textContent = RIVERS[App.zoneById[id].river].name;
    clue.style.left = cx * 100 + "%"; clue.style.top = cy * 100 + "%";
    clue.setAttribute("aria-label", App.met.has(species) ? App.byId[species].name + "에게 걸어가기" : "생물의 흔적까지 걸어가기");
    child.style.setProperty("--face", direction < 0 ? -1 : 1);
    $("#habitatGrid").querySelectorAll("[data-zone]").forEach((button) => {
      if (button.dataset.zone === id) button.setAttribute("aria-current", "location");
      else button.removeAttribute("aria-current");
    });
    $("#tab-explore").scrollTop = 0;
    resize(); beginEntry(); if (keys.size) schedule();
  }
  function beginEntry() {
    if (!entryWalk || !canWalk() || !$("#trailView").complete || !$("#trailView").naturalWidth) return;
    entryWalk = false;
    if (!reducedMotion.matches) go(.20, .90, "intro");
  }
  $("#trailView").addEventListener("load", beginEntry);
  clue.onclick = (event) => { event.stopPropagation(); stage.focus({ preventScroll: true }); approach(); };
  follow.onclick = approach;
  next.onclick = () => go(.96, .90, "next");
  stage.addEventListener("click", (event) => {
    if (event.target.closest("button")) return;
    const rect = stage.getBoundingClientRect();
    stage.focus({ preventScroll: true });
    const tx = (event.clientX - rect.left + camera) / worldWidth;
    const ty = (event.clientY - rect.top) / rect.height;
    const [, , cx, cy] = visits[place];
    if (Math.abs(tx - cx) * worldWidth < Math.max(22, rect.height * .10) &&
        Math.abs(ty - cy) * rect.height < Math.max(22, rect.height * .09)) approach();
    else go(tx, ty);
  });
  document.addEventListener("keydown", (event) => {
    if (!canWalk() || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target !== document.body && !event.target.closest("#riverScene")) return;
    if (Object.hasOwn(arrows, event.key)) {
      event.preventDefault();
      stage.focus({ preventScroll: true });
      entryWalk = false; target = null; marker.hidden = true;
      keys.add(event.key); schedule();
    } else if (event.target === stage && (event.key === "Enter" || event.key === " ") && !event.repeat) {
      event.preventDefault(); approach();
    }
  });
  document.addEventListener("keyup", (event) => keys.delete(event.key));
  stage.addEventListener("blur", () => keys.clear());
  window.addEventListener("blur", stop);
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
  document.addEventListener("tab-shown", (event) => {
    if (event.detail !== "explore") stop();
    else { resize(); beginEntry(); }
  });
  document.addEventListener("found-changed", controls);
  new ResizeObserver(resize).observe(stage);
  $("#habitatGrid").onclick = (event) => {
    const tile = event.target.closest("[data-zone]");
    if (tile) { enterPlace(tile.dataset.zone); stage.focus({ preventScroll: true }); }
  };
  enterPlace("bridge");
  $("#openMap").onclick = () => switchTab("map");
  function openFromPicture(tab) {
    const select = $("#riverSite");
    if (select.value !== place) {
      select.value = place;
      select.dispatchEvent(new Event("change"));
    }
    switchTab(tab);
  }
  $("#openWalk").onclick = () => openFromPicture("bridge3d");
  $("#openWorld").onclick = () => openFromPicture("walk");
  $("#leaveBridge").onclick = () => {
    const id = $("#riverSite").value;
    if (id !== place) enterPlace(id);
    switchTab("explore");
  };
  $("#wholeRiver").onclick = () => switchTab("walk");
  $("#backTrail").onclick = () => switchTab("bridge3d");
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src; script.onload = resolve;
      script.onerror = () => { script.remove(); reject(new Error("탐험 자료 연결 실패")); };
      document.head.append(script);
    });
  }
  let engine, sharedArt;
  const modules = {};
  document.addEventListener("tab-shown", (e) => {
    const mode = e.detail;
    if (!["bridge3d", "walk"].includes(mode) || modules[mode]) return;
    engine ||= loadScript("js/vendor/three.min.js").catch((err) => { engine = null; throw err; });
    modules[mode] = engine.then(async () => {
      sharedArt ||= Promise.all([loadScript("js/blender-assets.js"),loadScript("js/field-meshes.js"),loadScript("js/student-mesh.js"),loadScript("js/student.js"),loadScript("js/world-wildlife.js?v=wildlife2"),loadScript("js/bridge-art.js"), loadScript("js/bridge-models.js"),loadScript("js/river-scenery.js")])
        .catch(err => { sharedArt = null; throw err; });
      await sharedArt;
      if (mode === "walk") {
        await loadScript("js/hwamyeong-buildings.js");
        await loadScript("js/river-geography.js");
        await loadScript("js/explore3d.js?v=wildlife2");
        return;
      }
      await loadScript("js/bridge-land.js?v=wildlife2");
      await loadScript("js/bridge3d.js?v=wildlife2");
    }).catch(() => {
      delete modules[mode];
      const status = $(mode === "bridge3d" ? "#bridgeLoad" : "#exLoading");
      if (status) status.textContent = "탐험 자료를 불러오지 못했어요. 그림 탐험으로 돌아간 뒤 다시 열어 주세요.";
    });
  });
})();

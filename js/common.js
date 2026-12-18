// 공통 기능: 탭, 도감 수집 저장, 생물 카드, 알림
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
    },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} },
  };

  const FOUND_KEY = "ecomap.found.v1";
  const byId = Object.fromEntries(SPECIES.map((s) => [s.id, s]));
  const zoneById = Object.fromEntries(ZONES.map((z) => [z.id, z]));
  // 이전 도감은 발견 경로를 저장하지 않았으므로 출처를 추정하지 않아요.
  const validIds = (ids) => ids.filter((id) => byId[id]);
  const legacy = new Set(validIds(store.get(FOUND_KEY, [])));
  const met = new Set(validIds(store.get("ecomap.met.v2", [])));
  const localEntries = store.get("ecomap.obs.v1", []);
  const observed = new Set(validIds([...store.get("ecomap.field.v2", []),
    ...localEntries.map((entry) => entry.species)]));
  const found = new Set([...legacy, ...met, ...observed]);
  function recordLabels(id) {
    const labels = [];
    if (met.has(id)) labels.push("앱에서 만났어요");
    if (observed.has(id)) labels.push("직접 봤어요");
    if (!labels.length && legacy.has(id)) labels.push("이전 도감 기록");
    return labels.map((label) => '<span class="record-label">' + label + '</span>').join("");
  }

  function updateProgress() {
    $("#foundCount").textContent = found.size;
    $("#totalCount").textContent = SPECIES.length;
    document.dispatchEvent(new CustomEvent("found-changed"));
  }

  function markFound(id, source = "app") {
    const field = source === "field";
    const records = field ? observed : met;
    if (!byId[id] || records.has(id)) return false;
    records.add(id);
    store.set(field ? "ecomap.field.v2" : "ecomap.met.v2", [...records]);
    found.add(id);
    updateProgress();
    return true;
  }

  const questions = {
    bird: "부리는 어떤 모양인가요?", fish: "꼬리는 어떤 모양인가요?",
    plant: "어떤 색이 보이나요?", bug: "몸은 어떤 모양인가요?",
    frog: "다리는 어떤 모양인가요?", mammal: "귀는 어디에 있나요?",
  };
  const closeLooks = { soebaengno: "발가락은 무슨 색인가요?", huinbyam: "부리 끝은 무슨 색인가요?", gaje: "집게발을 찾아볼까요?", yeonkkot: "잎은 어떤 모양인가요?" };

  // 생물 그림 (사진이 있으면 사진, 없으면 이모지)
  function speciesArt(sp, cls = "") {
    const cat = CATEGORIES[sp.cat];
    if (sp.photo || sp.artwork) return `<div class="art ${sp.artwork ? "egret-art" : ""} ${cls}" style="--c:${cat.color}"><img src="${esc(sp.photo || sp.artwork)}" alt="${esc(sp.name)} ${sp.photo ? "사진" : "그림"}" loading="lazy"></div>`;
    if (window.SpeciesArt?.has(sp.id)) return `<div class="art ${cls}" style="--c:${cat.color}">${SpeciesArt.svg(sp.id)}</div>`;
    return `<div class="art ${cls}" style="--c:${cat.color}"><span>${sp.emoji || cat.emoji}</span></div>`;
  }

  function tagBadges(sp) {
    return sp.tags.map((t) => `<span class="tag" style="--t:${TAGS[t]?.color || "#666"}" title="${esc(TAGS[t]?.tip || "")}">${esc(t)}</span>`).join("");
  }

  function placeNames(sp) {
    return sp.places.map((p) => zoneById[p]).filter(Boolean)
      .map((z) => `<span class="place" style="--r:${RIVERS[z.river].color}">${z.icon} ${esc(z.name)}</span>`).join("");
  }

  const habitatStudies = {
    soebaengno: ["egret", "갈대 앞 바위에 선 쇠백로", "검은 다리 끝에 노란 발가락이 있어요."],
    yeonkkot: ["lotus", "물 위의 둥근 연잎과 분홍색 연꽃", "꽃잎 안쪽에 있는 노란 수술을 찾아보세요."],
    ingeo: ["carp", "물속 돌 위를 헤엄치는 잉어", "입가의 수염과 몸을 덮은 비늘을 찾아보세요."]
  };

  function photoCredit(photo) {
    const licenses = {"CC0":"publicdomain/zero/1.0", "CC BY":"licenses/by/4.0", "CC BY-SA":"licenses/by-sa/4.0"};
    const link = (url, label) => `<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(label)} ↗</a>`;
    return `<small class="photo-credit">${esc(photo.author)} · ${link(photo.source,photo.online?"원본 보기":"iNaturalist")}${photo.license?" · "+link("https://creativecommons.org/"+licenses[photo.license]+"/",photo.license):""}</small>`;
  }

  function observation(sp) {
    const study = habitatStudies[sp.id], photo = FieldPhotos[sp.id];
    const image = (src, label, alt) => `<button type="button" class="study-image" data-zoom="${sp.id}" aria-label="${esc(sp.name)} ${label} 크게 보기">
      <img src="${esc(src)}" alt="${esc(alt)}" referrerpolicy="no-referrer">
      <span>＋ 크게 보기</span></button>`;
    const art = image(study ? "images/"+study[0]+"-view.webp" : sp.artwork, "3D 그림", study?.[1] || sp.name+" 3D 그림");
    if (!photo) return art;
    return `<div class="study-pair">
      <figure><figcaption>3D 그림</figcaption>${art}</figure>
      <figure class="real-photo"><figcaption>실제 사진${photo.online?" · 인터넷 필요":""}</figcaption>
        ${image(photo.src,"실제 사진",sp.name+" 실제 사진")}
        <p class="photo-missing" hidden>사진을 불러오지 못했어요. 인터넷 연결을 확인하거나 아래 출처를 눌러 보세요.</p>
      </figure>
    </div>
    <div class="study-question"><b>비교해 봐요</b> ${esc(photo.ask)}</div>
    ${photoCredit(photo)}`;
  }

  const zoom = $("#studyZoom");
  zoom.addEventListener("click", e => {
    if (e.target === zoom || e.target.closest("button")) zoom.close();
  });
  $("#speciesBody").addEventListener("error", e => {
    const figure = e.target.closest(".real-photo");
    if (!figure) return;
    figure.querySelector("button").hidden = true;
    figure.querySelector(".photo-missing").hidden = false;
  }, true);
  function openSpecies(id, { discover = false } = {}) {
    const sp = byId[id];
    if (!sp) return;
    const isNew = discover ? markFound(id) : false;
    const cat = CATEGORIES[sp.cat];
    const rivers = [...new Set(sp.places.map((p) => RIVERS[zoneById[p]?.river]?.name).filter(Boolean))].join(" · ");
    $("#speciesBody").innerHTML = `
      ${isNew ? `<div class="new-ribbon">앱에서 만난 생물 · 도감에 담았어요</div>` : ""}
      <button class="close-x" aria-label="닫기" data-close>✕</button>
      <div class="sp-head">
        <div>
          <div class="cat-badge" style="--c:${cat.color}">${cat.emoji} ${cat.label}</div>
          <h2 id="speciesTitle">${esc(sp.name)}</h2>
          <p class="short">${esc(sp.short)}</p>
          <div class="tags">${recordLabels(id)}</div>
        </div>
      </div>
      ${observation(sp)}
      <details class="field-detail"><summary>자세히 알아보기</summary>
      ${id === "soebaengno" ? '<figure class="close-look"><img src="images/egret-feet.webp" alt="바위를 딛고 있는 노란 발가락 확대 그림"><figcaption>발가락을 가까이에서 살펴봐요.</figcaption></figure>' : ""}
      <p class="detail-clue">${esc(habitatStudies[id]?.[2] || closeLooks[id] || questions[sp.cat])}</p>
      <p class="desc">${esc(sp.desc)}</p>
      <dl class="facts">
        <div><dt>🍽️ 먹이</dt><dd>${esc(sp.food)}</dd></div>
        <div><dt>📏 크기</dt><dd>${esc(sp.size)}</dd></div>
        <div><dt>📅 볼 수 있는 때</dt><dd>${esc(sp.season)}</dd></div>
        <div><dt>🌊 사는 곳</dt><dd>${esc(rivers)}</dd></div>
      </dl>
      <div class="places">${placeNames(sp)}</div>
      <div class="fun"><b>💡 알고 있나요?</b> ${esc(sp.fun)}</div>
      ${sp.tags.map((t) => TAGS[t] ? `<p class="tag-tip"><span class="tag" style="--t:${TAGS[t].color}">${esc(t)}</span> ${esc(TAGS[t].tip)}</p>` : "").join("")}
      <div class="tags">${tagBadges(sp)}</div></details>
      <div class="sp-actions">
        <button class="btn small" data-quick="${sp.id}">그림 퀴즈 3문제</button>
        <a class="btn small" href="https://ko.wikipedia.org/wiki/${encodeURIComponent(sp.name.replace(/ 애벌레$/, ""))}" target="_blank" rel="noopener">📚 더 알아보기</a>
        <button class="btn small primary" data-observe="${sp.id}">밖에서 봤어요 · 일기 쓰기</button>
      </div>`;
    const dlg = $("#speciesDialog");
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
    if (isNew) dlg.classList.add("celebrate"); else dlg.classList.remove("celebrate");
  }

  $("#speciesDialog").addEventListener("click", (e) => {
    const dlg = e.currentTarget;
    if (e.target === dlg || e.target.closest("[data-close]")) dlg.close();
    const button = e.target.closest("[data-zoom]");
    if (button) {
      const img = button.querySelector("img"), real = button.closest(".real-photo");
      $("#zoomTitle").textContent = byId[button.dataset.zoom].name + (real ? " · 실제 사진" : " · 3D 그림");
      zoom.querySelector("img").referrerPolicy="no-referrer";
      zoom.querySelector("img").src = img.src;
      zoom.querySelector("img").alt = img.alt;
      zoom.querySelector(".zoom-credit").innerHTML = real ? photoCredit(FieldPhotos[button.dataset.zoom]) : "";
      zoom.showModal();
    }
    const quick = e.target.closest("[data-quick]");
    if (quick) { dlg.close(); switchTab("quiz"); document.dispatchEvent(new CustomEvent("quick-quiz", { detail: quick.dataset.quick })); }
    const obs = e.target.closest("[data-observe]");
    if (obs) { dlg.close(); switchTab("board"); document.dispatchEvent(new CustomEvent("observe", { detail: obs.dataset.observe })); }
  });

  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
  }

  // 탭
  const TAB_KEY = "ecomap.tab";
  function switchTab(name) {
    if (!document.getElementById("tab-" + name)) name = "explore";
    $$("#tabs button").forEach((b) => {
      const active = b.dataset.tab === ((name === "walk" || name === "bridge3d") ? "explore" : name);
      b.classList.toggle("active", active);
      if (active) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    $$(".panel").forEach((p) => p.classList.toggle("active", p.id === "tab-" + name));
    store.set(TAB_KEY, name);
    document.dispatchEvent(new CustomEvent("tab-shown", { detail: name }));
  }
  $("#tabs").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-tab]");
    if (b) switchTab(b.dataset.tab);
  });

  window.App = { $, $$, esc, store, byId, zoneById, found, met, observed, recordLabels, markFound, openSpecies, speciesArt, photoCredit, tagBadges, toast, switchTab };

  window.addEventListener("DOMContentLoaded", () => {
    updateProgress();
    switchTab(store.get(TAB_KEY, "explore"));
  });
})();

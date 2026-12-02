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
  let found = new Set(store.get(FOUND_KEY, []));
  const byId = Object.fromEntries(SPECIES.map((s) => [s.id, s]));
  const zoneById = Object.fromEntries(ZONES.map((z) => [z.id, z]));

  function updateProgress() {
    $("#foundCount").textContent = found.size;
    $("#totalCount").textContent = SPECIES.length;
    document.dispatchEvent(new CustomEvent("found-changed"));
  }

  function markFound(id) {
    if (found.has(id)) return false;
    found.add(id);
    store.set(FOUND_KEY, [...found]);
    updateProgress();
    const n = found.size;
    if (n === SPECIES.length) toast("🏆 모든 생물을 찾았어요! 물길 탐험 박사 인정!");
    else if (n % 10 === 0) toast(`🎉 벌써 ${n}종이나 찾았어요!`);
    return true;
  }

  // 생물 그림 (사진이 있으면 사진, 없으면 이모지)
  function speciesArt(sp, cls = "") {
    const cat = CATEGORIES[sp.cat];
    if (sp.photo) return `<div class="art ${cls}" style="--c:${cat.color}"><img src="${esc(sp.photo)}" alt="${esc(sp.name)} 사진" loading="lazy"></div>`;
    return `<div class="art ${cls}" style="--c:${cat.color}"><span>${sp.emoji || cat.emoji}</span></div>`;
  }

  function tagBadges(sp) {
    return sp.tags.map((t) => `<span class="tag" style="--t:${TAGS[t]?.color || "#666"}" title="${esc(TAGS[t]?.tip || "")}">${esc(t)}</span>`).join("");
  }

  function placeNames(sp) {
    return sp.places.map((p) => zoneById[p]).filter(Boolean)
      .map((z) => `<span class="place" style="--r:${RIVERS[z.river].color}">${z.icon} ${esc(z.name)}</span>`).join("");
  }

  function openSpecies(id, { discover = false } = {}) {
    const sp = byId[id];
    if (!sp) return;
    const isNew = discover ? markFound(id) : false;
    const cat = CATEGORIES[sp.cat];
    const rivers = [...new Set(sp.places.map((p) => RIVERS[zoneById[p]?.river]?.name).filter(Boolean))].join(" · ");
    $("#speciesBody").innerHTML = `
      ${isNew ? `<div class="new-ribbon">✨ 새로운 생물 발견! 도감에 등록했어요 ✨</div>` : ""}
      <button class="close-x" aria-label="닫기" data-close>✕</button>
      <div class="sp-head">
        ${speciesArt(sp, "big")}
        <div>
          <div class="cat-badge" style="--c:${cat.color}">${cat.emoji} ${cat.label}</div>
          <h2>${esc(sp.name)}</h2>
          <p class="short">${esc(sp.short)}</p>
          <div class="tags">${tagBadges(sp)}</div>
        </div>
      </div>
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
      <div class="sp-actions">
        <a class="btn small" href="https://ko.wikipedia.org/wiki/${encodeURIComponent(sp.name.replace(/ 애벌레$/, ""))}" target="_blank" rel="noopener">📚 더 알아보기</a>
        <button class="btn small primary" data-observe="${sp.id}">📝 관찰 일기 쓰기</button>
      </div>`;
    const dlg = $("#speciesDialog");
    if (!dlg.open) dlg.showModal();
    if (isNew) dlg.classList.add("celebrate"); else dlg.classList.remove("celebrate");
  }

  $("#speciesDialog").addEventListener("click", (e) => {
    const dlg = e.currentTarget;
    if (e.target === dlg || e.target.closest("[data-close]")) dlg.close();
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
    $$("#tabs button").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
    $$(".panel").forEach((p) => p.classList.toggle("active", p.id === "tab-" + name));
    store.set(TAB_KEY, name);
    document.dispatchEvent(new CustomEvent("tab-shown", { detail: name }));
  }
  $("#tabs").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-tab]");
    if (b) switchTab(b.dataset.tab);
  });

  window.App = { $, $$, esc, store, byId, zoneById, found, markFound, openSpecies, speciesArt, tagBadges, toast, switchTab };

  window.addEventListener("DOMContentLoaded", () => {
    updateProgress();
    switchTab(store.get(TAB_KEY, "map"));
  });
})();

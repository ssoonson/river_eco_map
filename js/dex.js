// 도감: 검색과 분류 필터
(function () {
  const { $, esc, speciesArt, tagBadges, openSpecies, found } = App;
  const state = { q: "", river: "", cat: "", tag: "", record: "" };
  let inited = false;

  function chips(el, key, items) {
    el.innerHTML = items.map(([v, label]) => `<button type="button" data-v="${esc(v)}" class="${state[key] === v ? "on" : ""}">${label}</button>`).join("");
    el.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      state[key] = state[key] === b.dataset.v ? "" : b.dataset.v;
      if (b.dataset.v === "") state[key] = "";
      renderChips(); render();
    };
  }

  function renderChips() {
    chips($("#riverChips"), "river", [["", "🌏 전체 장소"], ...Object.entries(RIVERS).map(([k, r]) => [k, `🌊 ${r.name}`])]);
    chips($("#catChips"), "cat", [["", "전체 무리"], ...Object.entries(CATEGORIES).map(([k, c]) => [k, `${c.emoji} ${c.label}`])]);
    chips($("#tagChips"), "tag", [["", "특징 전체"], ...Object.keys(TAGS).map((t) => [t, `🏷️ ${t}`])]);
  }

  function matches(s) {
    if (state.cat && s.cat !== state.cat) return false;
    if (state.tag && !s.tags.includes(state.tag)) return false;
    if (state.river && !s.places.some((p) => App.zoneById[p]?.river === state.river)) return false;
    if (state.record === "app" && !App.met.has(s.id)) return false;
    if (state.record === "field" && !App.observed.has(s.id)) return false;
    if (state.record === "missing" && found.has(s.id)) return false;
    if (state.q) {
      const hay = (found.has(s.id) ? [s.name, s.short, s.desc, s.food, ...s.tags] : []).concat(CATEGORIES[s.cat].label).join(" ");
      if (!hay.includes(state.q)) return false;
    }
    return true;
  }

  function render() {
    const select=document.querySelector('#recordFilter');
    if(select&&!select.querySelector('[value="missing"]'))select.add(new Option('아직 못 찾은 생물','missing'));
    const list = SPECIES.filter(matches);
    const pct = Math.round((found.size / SPECIES.length) * 100);
    $("#dexBar").style.width = pct + "%";
    $("#dexPct").textContent = `내 도감 ${found.size} / ${SPECIES.length}종 (${pct}%)`;
    $("#dexGrid").innerHTML = list.length ? list.map((s) => {
      const got = found.has(s.id);
      if (!got) {
        const sites=s.places.map(p=>App.zoneById[p]).filter(Boolean);
        return `<button class="dex-card locked" data-sp="${s.id}">
          <div class="art" style="--c:${CATEGORIES[s.cat].color}"><span>❔</span></div>
          <div class="dex-info">
            <h3>???</h3>
            <p>${CATEGORIES[s.cat].emoji} ${CATEGORIES[s.cat].label} · ${sites.map(p=>esc(p.name)).join(" · ")}에서 찾아보세요</p>
          </div>
        </button>`;
      }
      return `<button class="dex-card got" data-sp="${s.id}">
        ${speciesArt(s)}
        <div class="dex-info">
          <h3>${esc(s.name)} <span class="chk">✔</span></h3>
          <p>${esc(s.short)}</p>
          <div class="tags">${App.recordLabels(s.id)}${tagBadges(s)}</div>
        </div>
      </button>`;
    }).join("") : `<p class="empty">찾는 생물이 없어요. 다른 낱말로 찾아볼까요?</p>`;
  }

  function init() {
    if (inited) return;
    inited = true;
    renderChips();
    $("#dexSearch").addEventListener("input", (e) => { state.q = e.target.value.trim(); render(); });
    $("#recordFilter").addEventListener("change", (e) => { state.record = e.target.value; render(); });
    $("#dexGrid").addEventListener("click", (e) => {
      const c = e.target.closest("[data-sp]");
      if (!c) return;
      if (found.has(c.dataset.sp)) openSpecies(c.dataset.sp);
      else {
        const z = App.zoneById[App.byId[c.dataset.sp].places[0]];
        App.toast(`🗺️ 지도나 탐험에서 ‘${z.name}’에 가 보세요!`);
      }
    });
  }

  document.addEventListener("tab-shown", (e) => { if (e.detail === "dex") { init(); render(); } });
  document.addEventListener("found-changed", () => inited && render());
})();

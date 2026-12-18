// 실제 지도 (Leaflet + OpenStreetMap)
(function () {
  const { $, esc, speciesArt, openSpecies, found } = App;
  let map, inited = false;
  const markers = {};

  // 대천천 물길 (OpenStreetMap 자료를 단순화)
  const DAECHEON_LINE = [[35.25181,129.04174],[35.25148,129.04058],[35.25115,129.03978],[35.25124,129.03917],[35.25085,129.03855],[35.25039,129.03829],[35.25034,129.03779],[35.25053,129.03714],[35.25018,129.03665],[35.24978,129.03616],[35.2495,129.03554],[35.24954,129.03449],[35.24955,129.03388],[35.24947,129.03331],[35.24917,129.03307],[35.24873,129.03308],[35.24826,129.03302],[35.24759,129.03272],[35.24727,129.03241],[35.24691,129.03217],[35.24632,129.03172],[35.24587,129.03123],[35.24569,129.03111],[35.24556,129.03092],[35.24538,129.0303],[35.24479,129.0293],[35.24429,129.0286],[35.24424,129.02817],[35.24399,129.0275],[35.24376,129.02673],[35.24356,129.02617],[35.24323,129.02575],[35.24279,129.02536],[35.24242,129.02488],[35.24259,129.02412],[35.24287,129.02284],[35.2422,129.01907],[35.24145,129.01788],[35.23984,129.01476],[35.23992,129.01299],[35.24158,129.00751],[35.24325,129.00199]];

  function init() {
    if (inited) return;
    inited = true;
    map = L.map("realMap", { zoomControl: true, scrollWheelZoom: true }).setView([35.2435, 129.017], 14);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    L.polyline(DAECHEON_LINE, { color: "#fff", weight: 9, opacity: 0.8 }).addTo(map);
    L.polyline(DAECHEON_LINE, { color: RIVERS.daecheon.color, weight: 5 }).addTo(map)
      .bindTooltip("대천천", { permanent: true, direction: "top", className: "river-label", offset: [0, -4] });

    L.marker([35.2540, 129.0020], {
      icon: L.divIcon({ className: "", html: '<div class="river-tag">🌊 낙동강</div>', iconSize: [90, 26], iconAnchor: [45, 13] }),
      interactive: false,
    }).addTo(map);

    L.marker([SCHOOL.lat, SCHOOL.lng], {
      icon: L.divIcon({ className: "", html: `<div class="school-pin">🏫<span>${esc(SCHOOL.name)}</span></div>`, iconSize: [40, 40], iconAnchor: [20, 20] }),
    }).addTo(map).bindTooltip("우리 학교");

    ZONES.forEach((z) => {
      const m = L.marker([z.lat, z.lng], { icon: zoneIcon(z), title: z.name }).addTo(map);
      m.on("click", () => showZone(z.id));
      markers[z.id] = m;
    });

    const bounds = L.latLngBounds(ZONES.map((z) => [z.lat, z.lng])).extend([SCHOOL.lat, SCHOOL.lng]);
    map.fitBounds(bounds.pad(0.15));

    if (current) showZone(current, false);
  }

  $("#zoneSide").addEventListener("click", (e) => {
    const card = e.target.closest("[data-sp]");
    if (card) openSpecies(card.dataset.sp, { discover: true });
  });

  const picker = document.createElement("select");
  picker.setAttribute("aria-label", "탐험 장소 선택");
  picker.innerHTML = '<option value="">장소를 골라 보세요</option>' + ZONES.map((z) => '<option value="' + z.id + '">' + esc(z.name) + '</option>').join("");
  $("#tab-map").prepend(picker);
  picker.onchange = () => { if (picker.value) showZone(picker.value); };
  let loading = false;
  function loadMap() {
    if (map) { setTimeout(() => map.invalidateSize(), 50); return; }
    if (loading) return;
    loading = true;
    if (!document.getElementById("mapStyles")) {
      const css = document.createElement("link");
      css.id = "mapStyles"; css.rel = "stylesheet"; css.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.append(css);
    }
    const script = document.createElement("script");
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.onload = () => { $("#realMap").textContent = ""; init(); };
    script.onerror = () => {
      loading = false;
      $("#realMap").textContent = "지도를 불러오지 못했어요. 위에서 장소를 골라 탐험해요.";
      script.remove();
    };
    document.head.append(script);
  }

  function zoneIcon(z, active = false) {
    const list = SPECIES.filter((s) => s.places.includes(z.id));
    const got = list.filter((s) => found.has(s.id)).length;
    const done = got === list.length;
    return L.divIcon({
      className: "",
      html: `<div class="zone-pin ${active ? "active" : ""} ${done ? "done" : ""}" style="--r:${RIVERS[z.river].color}">
               <span class="ico">${z.icon}</span><span class="cnt">${got}/${list.length}</span></div>`,
      iconSize: [52, 52], iconAnchor: [26, 26],
    });
  }

  let current = null;
  function showZone(id, scroll = true) {
    current = id;
    picker.value = id;
    const z = App.zoneById[id];
    const list = SPECIES.filter((s) => s.places.includes(id));
    Object.entries(markers).forEach(([zid, m]) => m.setIcon(zoneIcon(App.zoneById[zid], zid === id)));
    $("#zoneSide").innerHTML = `
      <img class="zone-landscape" src="images/${id === "bridge" ? "hwamyeong" : id}.webp" alt="">
      <div class="zone-head" style="--r:${RIVERS[z.river].color}">
        <span class="river-chip">${RIVERS[z.river].name}</span>
        <h2>${z.icon} ${esc(z.name)}</h2>
        <p>${esc(z.intro)}</p>
      </div>
      <div id="schoolRecords"></div>
      <p class="zone-count">이곳에서 찾아볼 생물 <b>${list.length}</b>종 · 눌러서 알아보세요!</p>
      <div class="mini-grid">
        ${list.map((s) => `
          <button class="mini-card ${found.has(s.id) ? "got" : ""}" data-sp="${s.id}">
            ${speciesArt(s)}
            <span class="nm">${esc(s.name)}</span>
            ${found.has(s.id) ? '<span class="chk">✔</span>' : ""}
          </button>`).join("")}
      </div>`;
    renderRecords();
    $("#zoneSide").scrollTop = 0;
    if (scroll && window.matchMedia("(max-width: 800px)").matches) $("#zoneSide").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  document.addEventListener("tab-shown", (e) => {
    if (e.detail !== "map") return;
    loadMap();
  });
  function renderRecords() {
    const box = $("#schoolRecords");
    if (!box) return;
    const records = (App.schoolRecords || []).filter((it) => it.zone === current);
    box.innerHTML = '<h3>우리 학교 관찰 기록</h3>' + (records.length
      ? records.map((it) => '<article><b>' + esc(it.speciesName) + '</b> · ' + esc(it.date) +
        (it.photoUrl ? '<img loading="lazy" alt="관찰 사진" src="' + esc(it.photoUrl) + '">' : '') + '</article>').join("")
      : '<p>' + esc(App.schoolRecordStatus || "학교에서 확인한 기록이 아직 없어요.") + '</p>');
  }
  document.addEventListener("school-records", renderRecords);
  document.addEventListener("select-zone", (e) => { if (App.zoneById[e.detail]) showZone(e.detail); });
  document.addEventListener("found-changed", () => {
    Object.entries(markers).forEach(([zid, m]) => m.setIcon(zoneIcon(App.zoneById[zid], zid === current)));
    if (current) {
      const keep = $("#zoneSide").scrollTop;
      showZone(current, false);
      $("#zoneSide").scrollTop = keep;
    }
  });
})();

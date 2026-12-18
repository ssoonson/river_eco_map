// 관찰 일기: 구글 Apps Script(시트) 또는 이 기기에만 저장
(function () {
  const { $, esc, store, toast } = App;
  const URL_ = (window.APP_CONFIG?.APPS_SCRIPT_URL || "").trim();
  const SHARED = !!URL_;
  const LOCAL_KEY = "ecomap.obs.v1";
  const INFO_KEY = "ecomap.student";
  let inited = false, photoData = null, items = [];

  const maskName = (n) => { n = String(n || "").trim(); return !n || n === "탐험가" ? "탐험가" : n.length <= 1 ? n : n[0] + "○".repeat(n.length - 1); };

  // ----- 저장소 -----
  const api = {
    async list() {
      if (!SHARED) return store.get(LOCAL_KEY, []);
      const r = await fetch(`${URL_}?action=list&t=${Date.now()}`);
      const j = await r.json();
      if (!j.ok) throw new Error(j.error || "불러오기 실패");
      return j.items;
    },
    async add(rec) {
      if (!SHARED) {
        const all = store.get(LOCAL_KEY, []);
        const item = { ...rec, id: "L" + Date.now(), ts: new Date().toISOString(), maskedName: maskName(rec.name), photoUrl: rec.photo || "" };
        delete item.photo; delete item.name;
        all.unshift(item);
        try { localStorage.setItem(LOCAL_KEY, JSON.stringify(all)); }
        catch { item.photoUrl = ""; all[0] = item; localStorage.setItem(LOCAL_KEY, JSON.stringify(all)); toast("사진이 너무 커서 글만 저장했어요."); }
        return { ok: true, pending: false };
      }
      const r = await fetch(URL_, { method: "POST", body: JSON.stringify({ action: "add", ...rec }) });
      const j = await r.json();
      if (!j.ok) throw new Error(j.error || "올리기 실패");
      return j;
    },
  };

  // ----- 사진 줄이기 -----
  function shrinkImage(file, max = 1024) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(img.src);
        resolve(c.toDataURL("image/jpeg", 0.75));
      };
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  }

  // ----- 화면 -----
  function fillForm() {
    const cfg = window.APP_CONFIG || {};
    $("#fGrade").innerHTML = (cfg.GRADES || [1, 2, 3, 4]).map((g) => `<option value="${g}">${g}학년</option>`).join("");
    $("#fClass").innerHTML = '<option value="">선택</option>' + (cfg.CLASSES || [1, 2, 3, 4, 5, 6]).map((c) => `<option value="${c}">${c}반</option>`).join("");
    const groups = Object.entries(CATEGORIES).map(([k, c]) =>
      `<optgroup label="${c.emoji} ${c.label}">${SPECIES.filter((s) => s.cat === k).map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("")}</optgroup>`).join("");
    $("#fSpecies").innerHTML = `<option value="">-- 생물을 골라요 --</option>${groups}<option value="other">🔎 이름을 모르거나 목록에 없어요</option>`;
    $("#fZone").innerHTML = '<option value="">본 곳을 골라요</option>' + ZONES.map((z) => `<option value="${z.id}">${z.icon} ${esc(z.name)}</option>`).join("") + `<option value="etc">📍 다른 곳</option>`;
    $("#obsFilter").innerHTML = `<option value="">모든 생물</option>` + SPECIES.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("") + `<option value="other">기타</option>`;
    $("#fDate").value = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

    const saved = store.get(INFO_KEY, null);
    if (saved) { const f = $("#obsForm"); f.grade.value = saved.grade; f.cls.value = saved.cls; f.num.value = saved.num; f.name.value = saved.name; }

    $("#boardHeading").textContent = SHARED ? "우리 반 관찰일기" : "이 기기의 관찰일기";
    $("#modeNote").textContent = SHARED ? "반 친구들과 함께 보는 일기예요." : "이 기기에 저장한 일기예요.";
    $("#placeChoices").innerHTML = ZONES.map((z) =>
      '<button type="button" data-place="' + z.id + '" aria-pressed="false"><img alt="" src="images/' +
      (z.id === "bridge" ? "hwamyeong" : z.id) + '.webp">' + esc(z.name.split(" (")[0]) + '</button>').join("") +
      '<button type="button" data-place="etc" aria-pressed="false">📍 다른 곳</button>';
    updateEntryMode();
  }

  const actions = {
    all: [["👀", "가만히 있었어요"], ["🔎", "다른 모습을 봤어요"]],
    fish: [["🐟", "헤엄쳤어요"], ["🫧", "물 위로 올라왔어요"]],
    bird: [["🪽", "날았어요"], ["🐾", "걸었어요"], ["🐟", "먹이를 찾았어요"]],
    plant: [["🍃", "잎이 보였어요"], ["🌸", "꽃이 피었어요"], ["🌰", "열매가 있었어요"]],
    bug: [["🐾", "움직였어요"], ["🪨", "돌에 붙어 있었어요"]],
    frog: [["💧", "물속에 있었어요"], ["🐾", "움직였어요"]],
    mammal: [["🐾", "걸었어요"], ["🌿", "먹이를 찾았어요"]],
  };
  function updateEntryMode() {
    const f = $("#obsForm");
    const young = Number(f.grade.value) <= 2;
    $("#speciesChoices").hidden = !young;
    if (young) {
      const recent = [...new Set([f.species.value, ...[...App.met].reverse(), "soebaengno", "gaje", "yeonkkot"])].filter((id) => App.byId[id]).slice(0, 3);
      $("#speciesChoices").innerHTML = recent.map((id) => {
        const sp = App.byId[id];
        return '<button type="button" data-pick="' + id + '" aria-pressed="' + (f.species.value === id) + '">' +
          App.speciesArt(sp) + esc(sp.name) + '</button>';
      }).join("") + '<button type="button" data-pick="other" aria-pressed="' + (f.species.value === "other") + '">🔎 이름을 몰라요</button>';
    }
    $("#placeChoices").hidden = !young;
    $("#actionField").hidden = !young;
    f.text.required = !young;
    $("#textLabel").textContent = young ? "더 적고 싶은 말 (선택)" : "생김새나 움직임을 한 문장으로 적어요";
    f.text.setCustomValidity("");
    const cat = App.byId[f.species.value]?.cat;
    const choices = [...(actions[cat] || []), ...actions.all];
    $("#actionChoices").innerHTML = choices.map(([icon, label]) =>
      '<label><input type="radio" name="action" value="' + label + '"><span>' + icon + ' ' + label + '</span></label>').join("");
  }

  function render() {
    const f = $("#obsFilter").value;
    const list = f ? items.filter((it) => (f === "other" ? !App.byId[it.species] : it.species === f)) : items;
    $("#obsList").innerHTML = list.length ? list.map((it) => {
      const sp = App.byId[it.species];
      const z = App.zoneById[it.zone];
      return `<article class="obs-card">
        ${it.photoUrl ? `<img src="${esc(it.photoUrl)}" alt="${esc(it.speciesName)} 관찰 사진" loading="lazy" referrerpolicy="no-referrer">` : ""}
        <div class="obs-body">
          <div class="obs-meta">
            <button class="obs-sp" ${sp ? `data-sp="${sp.id}"` : "disabled"}>${sp ? sp.emoji : "🔎"} ${esc(it.speciesName || sp?.name || "")}</button>
            <span>${z ? z.icon + " " + esc(z.name) : "📍 다른 곳"}</span>
          </div>
          <p>${esc(it.text)}</p>
          <div class="obs-foot">✍️ ${esc(it.grade)}학년 ${it.cls ? esc(it.cls) + "반 " : ""}${esc(it.maskedName || "탐험가")} · 📅 ${esc(it.date)}</div>
        </div>
      </article>`;
    }).join("") : `<p class="empty">아직 관찰 일기가 없어요. 첫 번째 관찰 일기를 써 볼까요? ✏️</p>`;
  }

  let loading;
  function load() {
    if (loading) return loading;
    if (inited) $("#obsList").textContent = "불러오는 중…";
    App.schoolRecordStatus = "확인한 기록을 불러오는 중이에요.";
    document.dispatchEvent(new Event("school-records"));
    loading = api.list().then((result) => {
      items = result;
      App.schoolRecords = SHARED ? items.filter((it) => it.verified === true) : [];
      App.schoolRecordStatus = "학교에서 확인한 기록이 아직 없어요.";
      if (inited) render();
    }).catch(() => {
      App.schoolRecordStatus = "학교 기록을 불러오지 못했어요.";
      if (inited) $("#obsList").textContent = "일기를 읽지 못했어요. 새로고침을 눌러 주세요.";
    }).finally(() => { loading = null; document.dispatchEvent(new Event("school-records")); });
    return loading;
  }

  function init() {
    if (inited) return;
    inited = true;
    fillForm();
    const form = $("#obsForm");

    $("#fSpecies").addEventListener("change", (e) => {
      $("#otherWrap").hidden = e.target.value !== "other";

      updateEntryMode();
    });

    $("#speciesChoices").onclick = (e) => {
      const b = e.target.closest("[data-pick]");
      if (b) { form.species.value = b.dataset.pick; form.species.dispatchEvent(new Event("change")); }
    };
    $("#fGrade").onchange = updateEntryMode;
    $("#fZone").onchange = () => {
      $("#placeChoices").querySelectorAll("[data-place]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.place === form.zone.value)));
    };
    $("#placeChoices").onclick = (e) => {
      const b = e.target.closest("[data-place]");
      if (b) { form.zone.value = b.dataset.place; $("#fZone").onchange(); }
    };
    form.addEventListener("input", () => form.text.setCustomValidity(""));
    $("#fPhoto").addEventListener("change", async (e) => {
      const file = e.target.files[0];
      photoData = null;
      $("#photoPreview").hidden = true;
      if (!file) return;
      try { photoData = await shrinkImage(file); $("#photoPreview").src = photoData; $("#photoPreview").hidden = false; }
      catch { toast("사진을 읽지 못했어요. 다른 사진을 골라 주세요."); e.target.value = ""; }
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const spId = fd.get("species");
      const action = Number(fd.get("grade")) <= 2 ? fd.get("action") : "";
      const note = [action, fd.get("text").trim()].filter(Boolean).join(". ").slice(0, 400);
      if (!note) {
        form.text.setCustomValidity("모습을 하나 고르거나 본 것을 적어 주세요.");
        form.text.reportValidity();
        return;
      }
      const rec = {
        grade: fd.get("grade"), cls: fd.get("cls"), num: fd.get("num"), name: fd.get("name").trim() || "탐험가",
        species: spId, speciesName: spId === "other" ? (fd.get("otherName").trim() || "이름 모르는 생물") : App.byId[spId]?.name,
        zone: fd.get("zone"), date: fd.get("date"), text: note, photo: photoData || "",
      };
      store.set(INFO_KEY, { grade: rec.grade, cls: rec.cls, num: rec.num, name: fd.get("name").trim() });
      const btn = $("#obsSubmit");
      btn.disabled = true; btn.textContent = "올리는 중…";
      try {
        const res = await api.add(rec);
        if (App.byId[spId]) App.markFound(spId, "field");
        toast(res.pending ? "📮 잘 보냈어요! 선생님이 확인하면 게시판에 올라가요." : "✅ 관찰 일기를 올렸어요!");
        $("#formNote").textContent = res.pending ? "선생님이 확인한 뒤 게시판에 보여요." : "";
        form.text.value = ""; form.photo.value = ""; form.otherName.value = "";
        photoData = null; $("#photoPreview").hidden = true;
        form.zone.value = ""; $("#fZone").onchange();
        updateEntryMode();
        await loading;
        load();
      } catch (err) {
        toast("😢 올리지 못했어요. 다시 해 볼까요?");
        $("#formNote").textContent = "오류: " + err.message;
      } finally { btn.disabled = false; btn.textContent = "올리기"; }
    });

    $("#obsFilter").addEventListener("change", render);
    $("#obsRefresh").addEventListener("click", load);
    $("#obsList").addEventListener("click", (e) => { const b = e.target.closest("[data-sp]"); if (b) App.openSpecies(b.dataset.sp); });
  }

  document.addEventListener("tab-shown", (e) => { if (e.detail === "board") { const first = !inited; init(); if (first) load(); } });
  document.addEventListener("tab-shown", (e) => { if (e.detail === "map") load(); });
  document.addEventListener("observe", (e) => {
    init();
    $("#fZone").value = ""; $("#fZone").onchange();
    $("#fSpecies").value = e.detail;
    $("#fSpecies").dispatchEvent(new Event("change"));
    $("#obsForm").scrollIntoView({ behavior: "smooth" });
  });
})();

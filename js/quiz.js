// 퀴즈: 생물 데이터로 문제를 자동으로 만들어요
(function () {
  const { $, esc, speciesArt, store } = App;
  const N = 10;
  let qs = [], idx = 0, score = 0, answered = false, scope = "all";

  const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a, n) => shuffle(a).slice(0, n);
  const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c <= 11171 && c % 28 ? a : b; };

  const makers = [
    // 생김새로 이름 맞히기
    (s, pool) => {
      const others = pick(pool.filter((o) => o.id !== s.id && o.cat === s.cat), 3);
      if (others.length < 3) others.push(...pick(pool.filter((o) => o.id !== s.id && !others.includes(o)), 3 - others.length));
      return { sp: s, q: `“${s.short}”<br>이 생물의 이름은 무엇일까요?`, choices: shuffle([s.name, ...others.map((o) => o.name)]), answer: s.name, art: true };
    },
    // 사는 곳
    (s) => {
      const wrong = pick(ZONES.filter((z) => !s.places.includes(z.id)), 3);
      if (wrong.length < 3) return null;
      const right = App.zoneById[s.places[0]];
      return { sp: s, q: `<b>${esc(s.name)}</b>${josa(s.name, "을", "를")} 만날 수 있는 곳은 어디일까요?`, choices: shuffle([right, ...wrong].map((z) => `${z.icon} ${z.name}`)), answer: `${right.icon} ${right.name}` };
    },
    // 무리
    (s) => {
      const right = CATEGORIES[s.cat];
      const wrong = pick(Object.values(CATEGORIES).filter((c) => c !== right), 3);
      return { sp: s, q: `<b>${esc(s.name)}</b>${josa(s.name, "은", "는")} 어떤 무리에 속할까요?`, choices: shuffle([right, ...wrong].map((c) => `${c.emoji} ${c.label}`)), answer: `${right.emoji} ${right.label}` };
    },
    // 외래종 OX
    (s) => {
      const isAlien = s.tags.includes("외래종");
      return { sp: s, q: `<b>${esc(s.name)}</b>${josa(s.name, "은", "는")} 다른 나라에서 들어와 우리 생물을 위협하는 <b>외래종</b>이다.`, choices: ["⭕ 맞아요", "❌ 아니에요"], answer: isAlien ? "⭕ 맞아요" : "❌ 아니에요", ox: true };
    },
    // 먹이
    (s, pool) => {
      if (s.food === "-") return null;
      const wrong = pick([...new Set(pool.filter((o) => o.food !== "-" && o.food !== s.food && o.cat !== s.cat).map((o) => o.food))], 3);
      if (wrong.length < 3) return null;
      return { sp: s, q: `<b>${esc(s.name)}</b>${josa(s.name, "이", "가")} 주로 먹는 것은 무엇일까요?`, choices: shuffle([s.food, ...wrong]), answer: s.food };
    },
    // 재미있는 사실
    (s, pool) => {
      const hint = s.fun.split(s.name).join("○○").replace(new RegExp(s.name.replace(/ 애벌레$/, ""), "g"), "○○");
      const others = pick(pool.filter((o) => o.id !== s.id), 3);
      return { sp: s, q: `💡 “${esc(hint)}”<br>어떤 생물에 대한 이야기일까요?`, choices: shuffle([s.name, ...others.map((o) => o.name)]), answer: s.name, raw: true };
    },
  ];

  function build() {
    const pool = scope === "found" ? SPECIES.filter((s) => App.found.has(s.id)) : SPECIES;
    const out = [];
    const sps = shuffle(pool);
    let i = 0, guard = 0;
    while (out.length < N && guard++ < 200) {
      const s = sps[i++ % sps.length];
      const q = makers[Math.floor(Math.random() * makers.length)](s, SPECIES);
      if (q) out.push(q);
    }
    return out;
  }

  function start() {
    if (scope === "found" && App.found.size < 4) { App.toast("도감에 생물을 4종 이상 모으면 ‘내 도감 퀴즈’를 풀 수 있어요!"); scope = "all"; }
    qs = build(); idx = 0; score = 0; showQ();
  }

  function intro() {
    const best = store.get("ecomap.quizBest", null);
    $("#quizBox").innerHTML = `
      <div class="quiz-intro">
        <div class="big">❓🐟🐦🌿</div>
        <h2>물길 생물 퀴즈</h2>
        <p>낙동강과 대천천 생물에 대해 얼마나 알고 있나요?<br>문제 ${N}개를 풀어 보세요!</p>
        ${best != null ? `<p class="best">🏅 나의 최고 점수: <b>${best}</b> / ${N}</p>` : ""}
        <div class="quiz-start">
          <button class="btn primary" data-start="all">🌏 모든 생물로 풀기</button>
          <button class="btn" data-start="found">📖 내 도감 생물로 풀기 (${App.found.size}종)</button>
        </div>
      </div>`;
  }

  function showQ() {
    answered = false;
    const q = qs[idx];
    $("#quizBox").innerHTML = `
      <div class="quiz-top"><span>문제 ${idx + 1} / ${qs.length}</span><span>⭐ ${score}</span></div>
      <div class="bar"><i style="width:${(idx / qs.length) * 100}%"></i></div>
      ${q.art ? speciesArt(q.sp, "quiz-art") : ""}
      <p class="quiz-q">${q.q}</p>
      <div class="choices ${q.ox ? "ox" : ""}">
        ${q.choices.map((c) => `<button class="choice" data-c="${esc(c)}">${esc(c)}</button>`).join("")}
      </div>
      <div class="feedback" id="quizFeedback"></div>`;
  }

  function answer(btn) {
    if (answered) return;
    answered = true;
    const q = qs[idx];
    const ok = btn.dataset.c === q.answer;
    if (ok) score++;
    $("#quizBox").querySelectorAll(".choice").forEach((b) => {
      if (b.dataset.c === q.answer) b.classList.add("right");
      else if (b === btn) b.classList.add("wrong");
      b.disabled = true;
    });
    $("#quizFeedback").innerHTML = `
      <div class="${ok ? "ok" : "no"}">${ok ? "🎉 정답이에요!" : `😅 아쉬워요! 정답은 <b>${esc(q.answer)}</b>`}</div>
      <p>${esc(q.sp.name)}: ${esc(q.sp.short)}</p>
      <div class="sp-actions">
        <button class="btn small" data-card="${q.sp.id}">📖 생물 카드 보기</button>
        <button class="btn small primary" data-next>${idx + 1 < qs.length ? "다음 문제 ▶" : "결과 보기 🏁"}</button>
      </div>`;
  }

  function result() {
    const best = Math.max(score, store.get("ecomap.quizBest", 0));
    store.set("ecomap.quizBest", best);
    const stars = score >= 9 ? "⭐⭐⭐" : score >= 6 ? "⭐⭐" : score >= 3 ? "⭐" : "🌱";
    const msg = score >= 9 ? "와! 물길 생물 박사님이에요!" : score >= 6 ? "아주 잘했어요! 조금만 더 알아볼까요?" : "도감과 지도를 둘러보고 다시 도전해 봐요!";
    $("#quizBox").innerHTML = `
      <div class="quiz-intro">
        <div class="big">${stars}</div>
        <h2>${score} / ${qs.length} 점</h2>
        <p>${msg}</p>
        <p class="best">🏅 나의 최고 점수: <b>${best}</b></p>
        <div class="quiz-start">
          <button class="btn primary" data-start="${scope}">🔄 다시 풀기</button>
          <button class="btn" data-home>처음으로</button>
        </div>
      </div>`;
  }

  $("#quizBox").addEventListener("click", (e) => {
    const s = e.target.closest("[data-start]");
    if (s) { scope = s.dataset.start; start(); return; }
    const c = e.target.closest(".choice");
    if (c) { answer(c); return; }
    if (e.target.closest("[data-next]")) { idx++; idx < qs.length ? showQ() : result(); return; }
    const card = e.target.closest("[data-card]");
    if (card) { App.openSpecies(card.dataset.card); return; }
    if (e.target.closest("[data-home]")) intro();
  });

  let shown = false;
  document.addEventListener("tab-shown", (e) => { if (e.detail === "quiz" && !shown) { shown = true; intro(); } });
})();

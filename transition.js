/*
  페이지 전환 애니메이션
  - 페이지 순서를 위(홈) → 중간(인낫망) → 아래(학업·활동)로 보고,
    아래 페이지로 갈 때는 화면이 내려가고, 위 페이지로 갈 때는 화면이 올라가는 듯 움직임
  - 이동하는 동안 흰 구름(안개) 막이 화면을 덮었다가, 다음 페이지에서 걷힘
  - 전환 시간: 바로 옆 페이지(홈↔인낫망, 인낫망↔학업·활동) 0.5초, 홈↔학업·활동 0.75초
    (떠나는 페이지 60% + 도착한 페이지 40%로 나눠서 합계가 위 시간이 되도록 함)
*/
(function () {
  const ORDER = { "index.html": 0, "innatmang.html": 1, "activities.html": 2 };
  const DURATION = { 1: 500, 2: 750 };          // 페이지 간 거리별 전환 시간(ms)
  const LEAVE = 0.6, ARRIVE = 0.4;              // 떠날 때 / 도착할 때 비율
  const EASE = "cubic-bezier(.6, 0, .35, 1)";
  const WHITE = "#fbfcfd";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const pageOf = url => {
    const name = new URL(url, location.href).pathname.split("/").pop() || "index.html";
    return name in ORDER ? name : null;
  };
  const here = pageOf(location.href) || "index.html";
  const content = document.querySelector("[data-shift]");

  // 흰 구름 막: 한쪽 끝은 흐릿하게 퍼지고 나머지는 꽉 찬 흰색
  const veil = document.createElement("div");
  veil.setAttribute("aria-hidden", "true");
  Object.assign(veil.style, {
    position: "fixed", left: "0", right: "0", height: "140vh",
    pointerEvents: "none", zIndex: "50", visibility: "hidden"
  });
  document.body.appendChild(veil);

  // dir: "down"(아래 페이지로) 이면 막이 아래에서 올라오고, "up" 이면 위에서 내려옴
  function shapeVeil(dir) {
    veil.style.background = dir === "down"
      ? `linear-gradient(rgba(251,252,253,0), ${WHITE} 40vh)`
      : `linear-gradient(${WHITE} 100vh, rgba(251,252,253,0))`;
  }

  // ---- 떠나는 페이지 ----
  document.addEventListener("click", e => {
    const link = e.target.closest("a[href]");
    if (!link || link.target === "_blank") return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const to = pageOf(link.href);
    if (!to) return;
    e.preventDefault();
    if (to === here) return;                    // 지금 페이지 탭은 그대로

    const dist = Math.abs(ORDER[to] - ORDER[here]);
    const dir = ORDER[to] > ORDER[here] ? "down" : "up";
    const total = reduce ? 0 : DURATION[dist];
    sessionStorage.setItem("tx", JSON.stringify({ dir, total }));
    if (!total) { location.href = link.href; return; }

    const t = total * LEAVE;
    document.documentElement.style.overflow = "hidden";
    shapeVeil(dir);
    veil.style.top = dir === "down" ? "100vh" : "-140vh";
    veil.style.visibility = "visible";
    const s = dir === "down" ? -1 : 1;
    veil.animate([{ transform: "translateY(0)" }, { transform: `translateY(${-s * 140}vh)` }],
                 { duration: t, easing: EASE, fill: "forwards" });
    if (content) content.animate([{ transform: "translateY(0)" }, { transform: `translateY(${s * 35}vh)` }],
                 { duration: t, easing: EASE, fill: "forwards" });
    setTimeout(() => { location.href = link.href; }, t);
  });

  // ---- 도착한 페이지 ----
  let arrival = null;
  try { arrival = JSON.parse(sessionStorage.getItem("tx")); } catch (_) {}
  sessionStorage.removeItem("tx");
  if (arrival && arrival.total) {
    const { dir, total } = arrival;
    const t = total * ARRIVE;
    const s = dir === "down" ? 1 : -1;
    shapeVeil(dir);
    // 화면을 덮은 상태에서 시작해서, 이동하던 방향 그대로 걷힘
    veil.style.top = dir === "down" ? "-40vh" : "0";
    veil.style.visibility = "visible";
    document.documentElement.style.overflow = "hidden";
    veil.animate([{ transform: "translateY(0)" }, { transform: `translateY(${-s * 100}vh)` }],
                 { duration: t, easing: EASE, fill: "forwards" })
        .onfinish = () => { veil.style.visibility = "hidden"; document.documentElement.style.overflow = ""; };
    if (content) content.animate([{ transform: `translateY(${s * 35}vh)` }, { transform: "translateY(0)" }],
                 { duration: t, easing: EASE });
  }

  // 뒤로 가기로 돌아왔을 때 화면을 원래대로
  window.addEventListener("pageshow", e => {
    if (!e.persisted) return;
    veil.getAnimations().forEach(a => a.cancel());
    if (content) content.getAnimations().forEach(a => a.cancel());
    veil.style.visibility = "hidden";
    document.documentElement.style.overflow = "";
  });
})();

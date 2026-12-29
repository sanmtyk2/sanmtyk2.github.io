// 포트폴리오 홈페이지 — 메뉴 · 진행 막대 · 스크롤 등장 · 핵심 역량 빛 효과 · 실무 필터 · 게시물 창(상세 보기)
(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  // 상단 메뉴: 스크롤 경계선과 읽은 만큼 차는 막대
  const nav = document.querySelector(".nav");
  const bar = document.querySelector(".progress span");
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      nav.classList.toggle("scrolled", window.scrollY > 8);
      const max = root.scrollHeight - window.innerHeight;
      if (bar) bar.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  const hasIO = "IntersectionObserver" in window;

  // 지금 보고 있는 구역의 메뉴에 밑줄
  const links = new Map([...document.querySelectorAll(".lnk")].map((a) => [a.getAttribute("href").slice(1), a]));
  if (hasIO) {
    const so = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) links.forEach((a, id) => a.classList.toggle("on", id === e.target.id));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    links.forEach((_, id) => { const s = document.getElementById(id); if (s) so.observe(s); });
  }

  // 스크롤 등장: 한 번에 들어온 요소는 순서대로 조금씩 늦게
  const rvs = [...document.querySelectorAll(".rv")];
  if (hasIO) {
    const io = new IntersectionObserver((entries) => {
      const shown = entries.filter((e) => e.isIntersecting).map((e) => e.target);
      shown.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      shown.forEach((el, i) => {
        el.style.setProperty("--d", `${Math.min(i, 6) * 70}ms`);
        el.classList.add("in");
        io.unobserve(el);
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    rvs.forEach((el) => io.observe(el));
  } else {
    rvs.forEach((el) => el.classList.add("in"));
  }
  root.classList.add("rv-ready");

  // 핵심 역량 카드: 마우스를 따라가는 빛
  document.querySelectorAll(".core article").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  });

  // 실무 프로젝트 분야 필터
  const chips = document.querySelectorAll(".chip[data-filter]");
  const works = [...document.querySelectorAll(".work")];
  chips.forEach((chip) => chip.addEventListener("click", () => {
    const f = chip.dataset.filter;
    chips.forEach((c) => { c.classList.toggle("on", c === chip); c.setAttribute("aria-pressed", String(c === chip)); });
    let k = 0;
    works.forEach((w) => {
      const show = f === "all" || w.dataset.cat.split(" ").includes(f);
      w.hidden = !show;
      w.classList.remove("pop");
      if (!show) return;
      w.classList.add("in");
      if (reduce.matches) return;
      void w.offsetWidth;
      w.style.setProperty("--pd", `${Math.min(k++, 8) * 45}ms`);
      w.classList.add("pop");
    });
  }));

  // 게시물 창: 왼쪽 화면 넘겨 보기 + 오른쪽 설명 (인스타그램 게시물처럼)
  const pm = document.getElementById("pm");
  if (!pm) return;
  const media = pm.querySelector(".pm-media");
  const track = pm.querySelector(".pm-track");
  const dots = pm.querySelector(".pm-dots");
  const pos = pm.querySelector(".pm-pos");
  const openLink = pm.querySelector(".pm-open");
  const prev = pm.querySelector(".pm-prev");
  const next = pm.querySelector(".pm-next");
  const body = pm.querySelector(".pm-body");
  const label = pm.querySelector("#pm-label");
  const count = pm.querySelector(".pm-count");
  let curId = null;
  let opener = null;
  let slides = [];
  let si = 0;
  let closeTimer = 0;

  const groupIds = (group) => [...document.querySelectorAll(group === "work" ? ".work:not([hidden]) [data-post]" : ".tile[data-post]")].map((b) => b.dataset.post);

  const sync = () => {
    [...dots.children].forEach((d, k) => d.classList.toggle("on", k === si));
    prev.disabled = si <= 0;
    next.disabled = si >= slides.length - 1;
    pos.hidden = dots.hidden = slides.length < 2;
    pos.textContent = slides.length > 1 ? `${si + 1} / ${slides.length}` : "";
    const img = slides[si] && slides[si].querySelector("img");
    if (openLink) { openLink.hidden = !img; if (img) openLink.href = img.getAttribute("src"); }
  };
  const go = (i, smooth = true) => {
    if (!slides.length) { prev.disabled = next.disabled = true; sync(); return; }
    si = Math.max(0, Math.min(slides.length - 1, i));
    track.scrollTo({ left: si * track.clientWidth, behavior: smooth && !reduce.matches ? "smooth" : "auto" });
    sync();
  };
  let scrollTimer = 0;
  track.addEventListener("scroll", () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      const k = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
      if (k !== si && k >= 0 && k < slides.length) { si = k; sync(); }
    }, 80);
  }, { passive: true });

  const render = (id) => {
    const tpl = document.getElementById(`post-${id}`);
    if (!tpl) return false;
    curId = id;
    const frag = tpl.content.cloneNode(true);
    const figs = [...frag.querySelectorAll(".pm-items figure")];
    const art = frag.querySelector(".pm-art");
    track.replaceChildren();
    dots.replaceChildren();
    const slideOf = (node) => {
      const s = document.createElement("div");
      s.className = "pm-slide";
      s.append(node);
      track.append(s);
      dots.append(document.createElement("i"));
      return s;
    };
    slides = [];
    // 그림(아트)과 사진이 함께 있으면 그림을 첫 장으로 넘겨 보기에 넣음
    if (art && figs.length) slides.push(slideOf(art));
    figs.forEach((f) => {
      const img = f.querySelector("img");
      if (img) img.decoding = "async";
      slides.push(slideOf(f));
    });
    media.classList.toggle("is-art", !slides.length);
    if (!slides.length && art) track.append(art);
    body.replaceChildren(...frag.querySelectorAll(".pb"));
    body.scrollTop = 0;
    pm.querySelector(".pm-box").scrollTop = 0;
    label.textContent = tpl.dataset.label || "";
    pm.dataset.group = tpl.dataset.group || "";
    const ids = groupIds(tpl.dataset.group);
    const at = ids.indexOf(id);
    count.textContent = at >= 0 ? `${at + 1} / ${ids.length}` : "";
    track.scrollLeft = 0;
    si = 0;
    sync();
    return true;
  };

  const focusables = () => [...pm.querySelectorAll("button:not([disabled]), a[href]:not([hidden]), summary")].filter((el) => el.offsetParent !== null || el.classList.contains("pm-x"));

  const open = (id, from) => {
    if (!render(id)) return;
    clearTimeout(closeTimer);
    opener = from || document.activeElement;
    root.style.setProperty("--sbw", `${window.innerWidth - root.clientWidth}px`);
    root.classList.add("modal-open");
    pm.hidden = false;
    // 숨김 상태에서는 스크롤 위치가 초기화되지 않으므로, 보인 뒤에 처음으로 되돌림
    body.scrollTop = 0;
    pm.querySelector(".pm-box").scrollTop = 0;
    track.scrollLeft = 0;
    requestAnimationFrame(() => { pm.classList.add("open"); go(0, false); });
    pm.querySelector(".pm-x").focus({ preventScroll: true });
  };
  const close = () => {
    if (pm.hidden) return;
    pm.classList.remove("open");
    root.classList.remove("modal-open");
    const done = () => { pm.hidden = true; track.replaceChildren(); body.replaceChildren(); };
    if (reduce.matches) done(); else closeTimer = setTimeout(done, 300);
    if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
  };
  const step = (d) => {
    const ids = groupIds(pm.dataset.group);
    if (!ids.length) return;
    const at = ids.indexOf(curId);
    render(ids[(at + d + ids.length) % ids.length]);
    requestAnimationFrame(() => go(0, false));
  };

  document.addEventListener("click", (e) => {
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const trg = e.target.closest("[data-post]");
    if (trg && !pm.contains(trg)) { e.preventDefault(); open(trg.dataset.post, trg); return; }
    const card = e.target.closest(".work");
    if (card && !e.target.closest("a")) {
      const b = card.querySelector("[data-post]");
      if (b) open(b.dataset.post, b);
    }
  });
  pm.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]") || e.target.closest(".pm-x")) close();
    else if (e.target.closest(".pm-prev")) go(si - 1);
    else if (e.target.closest(".pm-next")) go(si + 1);
    else if (e.target.closest(".pm-step")) step(Number(e.target.closest(".pm-step").dataset.step));
  });
  document.addEventListener("keydown", (e) => {
    if (pm.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key === "ArrowLeft") { go(si - 1); return; }
    if (e.key === "ArrowRight") { go(si + 1); return; }
    if (e.key !== "Tab") return;
    const f = focusables();
    if (!f.length) return;
    const first = f[0];
    const last = f[f.length - 1];
    if (!pm.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  window.addEventListener("resize", () => { if (!pm.hidden) go(si, false); });
})();

(function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function runLoader() {
    const loader = document.querySelector("[data-loader]");
    if (!loader) return;
    const bar = loader.querySelector("[data-loader-bar]");
    const pct = loader.querySelector("[data-loader-pct]");
    const start = performance.now();
    const duration = reduce ? 200 : 1100;

    function tick(now) {
      const p = Math.min(1, (now - start) / duration);
      const value = Math.round(p * 100);
      if (bar) bar.style.width = value + "%";
      if (pct) pct.textContent = value + "%";
      if (p < 1) requestAnimationFrame(tick);
      else {
        loader.classList.add("is-done");
        setTimeout(() => loader.remove(), 900);
      }
    }
    requestAnimationFrame(tick);
  }

  function setupMenu() {
    const menu = document.querySelector("[data-menu]");
    const openBtn = document.querySelector("[data-menu-open]");
    const closeBtns = document.querySelectorAll("[data-menu-close]");
    if (!menu || !openBtn) return;

    function setOpen(open) {
      menu.hidden = !open;
      openBtn.setAttribute("aria-expanded", String(open));
      document.body.style.overflow = open ? "hidden" : "";
    }

    openBtn.addEventListener("click", () => setOpen(true));
    closeBtns.forEach((btn) => btn.addEventListener("click", () => setOpen(false)));
    menu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setOpen(false));
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setOpen(false);
    });
  }

  function setupHeaderTheme() {
    const header = document.querySelector("[data-header]");
    if (!header) return;
    const sections = [...document.querySelectorAll("[data-nav-theme]")];
    function update() {
      const y = 28;
      let theme = "dark";
      for (const section of sections) {
        const rect = section.getBoundingClientRect();
        if (rect.top <= y && rect.bottom > y) theme = section.getAttribute("data-nav-theme");
      }
      header.classList.toggle("is-light", theme === "light");
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
  }

  function setupBrand() {
    const fill = document.querySelector("[data-brand-fill]");
    const line = document.querySelector("[data-brand-line]");
    const brand = document.querySelector("#brand");
    if (!fill || !brand) return;
    function update() {
      const rect = brand.getBoundingClientRect();
      const total = brand.offsetHeight - window.innerHeight;
      const p = Math.min(1, Math.max(0, -rect.top / Math.max(total, 1)));
      fill.style.clipPath = `circle(${p * 78}% at 32% 52%)`;
      if (line) line.style.opacity = String(Math.max(0, (p - 0.45) / 0.4));
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
  }

  function setupInquiry() {
    const form = document.querySelector("[data-inquiry]");
    if (!form) return;
    const error = form.querySelector("[data-form-error]");
    const ok = form.querySelector("[data-form-ok]");
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      const missing = ["name", "phone", "message"].filter((key) => !String(data[key] || "").trim());
      if (missing.length) {
        error.hidden = false;
        ok.hidden = true;
        error.textContent = "Name, phone, and message are needed to start.";
        return;
      }
      const stored = JSON.parse(localStorage.getItem("atelier-inquiries") || "[]");
      stored.push({ ...data, at: new Date().toISOString() });
      localStorage.setItem("atelier-inquiries", JSON.stringify(stored));
      error.hidden = true;
      ok.hidden = false;
      form.reset();
    });
  }

  function setupPlayer() {
    const player = document.querySelector("[data-player]");
    if (!player) return { open() {}, close() {} };
    const canvas = player.querySelector("canvas");
    const caption = player.querySelector("[data-player-caption]");
    let stop = null;

    function close() {
      player.hidden = true;
      if (stop) stop();
      stop = null;
    }

    function open(item, wide) {
      player.hidden = false;
      player.classList.toggle("is-wide", Boolean(wide));
      caption.textContent = item.kind + " · " + item.title;
      if (stop) stop();
      stop = window.AtelierMotion.attach(canvas, {
        palette: item.palette,
        mood: wide ? "cinema" : item.duration ? "voice" : "reel",
      });
    }

    player.querySelector("[data-player-close]").addEventListener("click", close);
    player.addEventListener("click", (event) => {
      if (event.target === player) close();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") close();
    });
    return { open, close };
  }

  function mountArchiveFilms() {
    document.querySelectorAll("canvas[data-piece]").forEach((canvas) => {
      const id = canvas.getAttribute("data-piece");
      const item = [...window.ATELIER.reels, ...window.ATELIER.videos, ...window.ATELIER.podcasts].find(
        (entry) => entry.id === id
      );
      if (!item) return;
      window.AtelierMotion.attach(canvas, {
        palette: item.palette,
        mood: item.duration ? "voice" : item.id.startsWith("v") ? "cinema" : "reel",
      });
    });
  }

  function setupReels(player) {
    const shelf = document.querySelector("[data-shelf]");
    if (!shelf) return;
    const items = window.ATELIER.reels;
    const count = document.querySelector("[data-shelf-count]");
    let offset = 0;
    let dragging = false;
    let moved = false;
    let startX = 0;
    let startOffset = 0;

    const cards = items.map((item, index) => {
      const btn = document.createElement("button");
      btn.className = "shelf-card";
      btn.type = "button";
      btn.setAttribute("aria-label", "Play " + item.title);
      btn.innerHTML = `<canvas data-piece="${item.id}"></canvas><div class="shelf-meta"><span>${item.kind}</span><strong>${item.title}</strong></div>`;
      btn.addEventListener("click", () => {
        if (moved) return;
        player.open(item, false);
      });
      btn.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          player.open(item, false);
        }
      });
      shelf.appendChild(btn);
      return { btn, index };
    });

    function layout() {
      const width = shelf.clientWidth;
      const gap = Math.min(240, width * 0.28);
      const center = ((Math.round(-offset / gap) % items.length) + items.length) % items.length;
      cards.forEach(({ btn, index }) => {
        let x = index * gap + offset;
        const loop = items.length * gap;
        x = ((x % loop) + loop) % loop;
        if (x > loop / 2) x -= loop;
        btn.style.left = width / 2 + x + "px";
        btn.classList.toggle("is-center", index === center);
        btn.style.zIndex = String(10 - Math.min(9, Math.abs(Math.round(x / gap))));
      });
      if (count) count.textContent = String(center + 1).padStart(2, "0") + " / " + String(items.length).padStart(2, "0");
    }

    shelf.addEventListener("pointerdown", (event) => {
      dragging = true;
      moved = false;
      startX = event.clientX;
      startOffset = offset;
    });
    shelf.addEventListener("pointermove", (event) => {
      if (!dragging) return;
      const dx = event.clientX - startX;
      if (Math.abs(dx) > 10) {
        moved = true;
        shelf.classList.add("is-dragging");
        offset = startOffset + dx;
        layout();
      }
    });
    function endDrag() {
      dragging = false;
      shelf.classList.remove("is-dragging");
    }
    shelf.addEventListener("pointerup", endDrag);
    shelf.addEventListener("pointercancel", endDrag);
    window.addEventListener("resize", layout);
    layout();
    mountArchiveFilms();
  }

  function setupList(selector, items, player, wide) {
    const root = document.querySelector(selector);
    if (!root) return;
    items.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = wide ? "video-card" : "episode";
      btn.innerHTML = wide
        ? `<canvas data-piece="${item.id}"></canvas><div class="meta"><span>${item.kind}</span><strong>${item.title}</strong></div>`
        : `<canvas class="episode-wave" data-piece="${item.id}"></canvas><div class="meta"><span>${item.kind} · ${item.duration}</span><strong>${item.title}</strong></div>`;
      btn.addEventListener("click", () => player.open(item, wide));
      root.appendChild(btn);
    });
    mountArchiveFilms();
  }

  runLoader();
  setupMenu();
  setupHeaderTheme();
  setupBrand();
  setupInquiry();
  window.AtelierMotion.mountAll();

  const player = setupPlayer();
  setupReels(player);
  setupList("[data-video-list]", window.ATELIER.videos, player, true);
  setupList("[data-podcast-list]", window.ATELIER.podcasts, player, false);
})();

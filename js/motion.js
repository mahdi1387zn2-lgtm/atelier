(function () {
  const films = {
    hero: { palette: ["#14110f", "#8a3a28", "#efe2cf"], mood: "hero" },
    "reels-preview": { palette: ["#1a100c", "#d12626", "#f0d2a2"], mood: "reel" },
    "podcasts-preview": { palette: ["#101014", "#8d93a6", "#f2efe8"], mood: "voice" },
    "videos-preview": { palette: ["#0b0b0b", "#d12626", "#d9d3c7"], mood: "cinema" },
  };

  function resize(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(rect.width * dpr));
    const h = Math.max(1, Math.floor(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    return { w, h, dpr };
  }

  function drawGrain(ctx, w, h, t) {
    ctx.save();
    ctx.globalAlpha = 0.08;
    for (let i = 0; i < 80; i += 1) {
      const x = ((i * 97 + t * 40) % w);
      const y = ((i * 53 + t * 27) % h);
      ctx.fillStyle = i % 2 ? "#fff" : "#000";
      ctx.fillRect(x, y, 1.4, 1.4);
    }
    ctx.restore();
  }

  function paint(ctx, size, t, spec) {
    const { w, h } = size;
    const [a, b, c] = spec.palette;
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, a);
    g.addColorStop(1, "#050505");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const drift = Math.sin(t * 0.35) * w * 0.04;
    const seed = (spec.palette.join("") + (spec.mood || "")).length;
    ctx.fillStyle = b;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(
      w * (0.38 + (seed % 5) * 0.08) + drift,
      h * (0.34 + (seed % 3) * 0.08),
      w * (0.18 + (seed % 4) * 0.04),
      h * (0.16 + (seed % 3) * 0.05),
      t * 0.1,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.globalAlpha = 0.28;
    ctx.fillStyle = c;
    ctx.fillRect(w * 0.08, h * (0.52 + (seed % 4) * 0.04) + Math.sin(t) * 8, w * 0.34, h * 0.18);
    ctx.globalAlpha = 0.18;
    ctx.fillRect(w * 0.58, h * 0.16, w * 0.26, h * 0.1);

    if (spec.mood === "hero") {
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = "#1c1c1c";
      ctx.fillRect(0, h * 0.62, w, h * 0.38);
      ctx.fillStyle = b;
      ctx.fillRect(w * 0.18 + drift, h * 0.28, w * 0.22, h * 0.3);
      ctx.fillStyle = c;
      ctx.globalAlpha = 0.2;
      ctx.fillRect(w * 0.55, h * 0.18, w * 0.28, h * 0.12);
    }

    if (spec.mood === "voice") {
      ctx.globalAlpha = 0.8;
      ctx.strokeStyle = c;
      ctx.lineWidth = Math.max(2, w * 0.008);
      ctx.beginPath();
      for (let x = 0; x < w; x += 6) {
        const y = h * 0.55 + Math.sin(x * 0.03 + t * 3) * h * 0.12;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    if (spec.mood === "cinema") {
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, w, h * 0.12);
      ctx.fillRect(0, h * 0.88, w, h * 0.12);
    }

    ctx.globalAlpha = 1;
    drawGrain(ctx, w, h, t);
  }

  function attach(canvas, spec) {
    const ctx = canvas.getContext("2d");
    let frame = 0;
    let running = true;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function tick(now) {
      if (!running) return;
      const size = resize(canvas);
      paint(ctx, size, reduce ? 0.8 : now / 1000, spec);
      frame = requestAnimationFrame(tick);
    }

    const io = new IntersectionObserver((entries) => {
      running = entries[0].isIntersecting;
      if (running) frame = requestAnimationFrame(tick);
      else cancelAnimationFrame(frame);
    });
    io.observe(canvas);
    frame = requestAnimationFrame(tick);
    return () => {
      running = false;
      cancelAnimationFrame(frame);
      io.disconnect();
    };
  }

  window.AtelierMotion = {
    mountAll() {
      document.querySelectorAll("canvas[data-film]").forEach((canvas) => {
        const key = canvas.getAttribute("data-film");
        const spec = films[key] || window.ATELIER?.reels.find((item) => item.id === key) || {
          palette: ["#111", "#d12626", "#fff1db"],
          mood: "reel",
        };
        attach(canvas, spec.palette ? spec : films[key]);
      });
    },
    attach,
    films,
  };
})();

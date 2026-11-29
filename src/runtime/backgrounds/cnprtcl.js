export default Object.freeze({
  apiVersion: 1,
  create({ root, props = {}, signal } = {}) {
    if (!(root instanceof HTMLCanvasElement)) throw new TypeError("Particle background requires a canvas");
    if (signal && signal.aborted) throw new Error("Background mount aborted");
    const canvas = root, ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    const listeners = new AbortController();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 1, height = 1, frame = null, lastFrame = 0, destroyed = false;
    let points = [], pointer = { x: 0, y: 0, active: false };

    const limit = (value, fallback, min, max) => {
      const n = Number(value); return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
    };
    function resize() {
      width = Math.max(1, window.innerWidth); height = Math.max(1, window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(2400000 / (width * height)));
      canvas.width = Math.max(1, Math.floor(width * dpr)); canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw(false);
    }
    function palette() {
      const css = getComputedStyle(document.documentElement);
      const dark = document.documentElement.dataset.theme === "dark" ||
        (document.body && document.body.dataset.theme === "dark") ||
        document.documentElement.classList.contains("lumo-dark");
      return {
        bg: dark ? "#2f2f2f" : "#dcd7e6",
        fg: css.getPropertyValue("--cubic-front").trim() || (dark ? "rgb(200,200,210)" : "rgb(70,70,80)")
      };
    }
    function resetPoints() {
      const options = props.options || {};
      const count = Math.round(limit(options.particleCount, 70, 16, 80));
      const speed = limit(options.baseSpeed, 0.6, 0.1, 1.5);
      points = Array.from({ length: count }, () => ({
        x: Math.random() * width, y: Math.random() * height,
        vx: (Math.random() - 0.5) * speed * 2, vy: (Math.random() - 0.5) * speed * 2,
        radius: 1.5 + Math.random() * 1.5, green: Math.random() < 0.5
      }));
    }
    function draw(advance) {
      if (destroyed) return;
      const options = props.options || {}, colors = palette();
      const maxDistance = limit(options.connectionDistance, 120, 60, 160);
      const mouseDistance = limit(options.mouseDistance, 150, 60, 180);
      ctx.globalAlpha = 1; ctx.fillStyle = colors.bg; ctx.fillRect(0, 0, width, height);
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        if (advance && !reducedMotion.matches) {
          p.x += p.vx; p.y += p.vy;
          if (p.x < 0 || p.x > width) p.vx *= -1;
          if (p.y < 0 || p.y > height) p.vy *= -1;
        }
        if (pointer.active) {
          const dx = p.x - pointer.x, dy = p.y - pointer.y, distance = Math.hypot(dx, dy);
          if (distance > 0 && distance < mouseDistance) {
            const force = (mouseDistance - distance) / mouseDistance;
            p.x += dx / distance * force * 2.5; p.y += dy / distance * force * 2.5;
          }
        }
        const color = p.green ? "#00ff00" : colors.fg;
        ctx.globalAlpha = 0.7; ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
        for (let j = i + 1; j < points.length; j++) {
          const q = points[j], distance = Math.hypot(p.x - q.x, p.y - q.y);
          if (distance >= maxDistance) continue;
          ctx.globalAlpha = (1 - distance / maxDistance) * 0.25;
          ctx.strokeStyle = color; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }
    function stop() { if (frame !== null) cancelAnimationFrame(frame); frame = null; }
    function tick(time) {
      frame = null;
      if (destroyed || document.hidden || reducedMotion.matches) return;
      if (time - lastFrame >= 33) { lastFrame = time; draw(true); }
      frame = requestAnimationFrame(tick);
    }
    function resume() {
      stop();
      if (destroyed) return;
      if (reducedMotion.matches || document.hidden) draw(false);
      else frame = requestAnimationFrame(tick);
    }
    function pointerMove(event) {
      if (event.pointerType !== "touch") pointer = { x: event.clientX, y: event.clientY, active: true };
    }
    function pointerLeave() { pointer.active = false; }
    window.addEventListener("resize", resize, { passive: true, signal: listeners.signal });
    window.addEventListener("pointermove", pointerMove, { passive: true, signal: listeners.signal });
    window.addEventListener("pointerout", pointerLeave, { passive: true, signal: listeners.signal });
    document.addEventListener("visibilitychange", resume, { signal: listeners.signal });
    reducedMotion.addEventListener("change", resume, { signal: listeners.signal });
    if (signal) signal.addEventListener("abort", destroy, { once: true });
    resize(); resetPoints(); draw(false); resume();
    function destroy() {
      if (destroyed) return;
      destroyed = true; stop(); listeners.abort();
      if (signal) signal.removeEventListener("abort", destroy);
      points = []; pointer.active = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height); canvas.width = 0; canvas.height = 0;
    }
    return { root: canvas, update({ props: next } = {}) { props = next || {}; resetPoints(); draw(false); }, destroy };
  }
});

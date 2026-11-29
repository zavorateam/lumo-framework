export default Object.freeze({
  apiVersion: 1,
  create({ root, props = {}, signal } = {}) {
    if (!(root instanceof HTMLCanvasElement)) throw new TypeError("Blob background requires a canvas");
    if (signal && signal.aborted) throw new Error("Background mount aborted");
    const canvas = root;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    const listeners = new AbortController();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const blobs = Array.from({ length: 6 }, () => ({
      x: Math.random(), y: Math.random(),
      vx: (Math.random() - 0.5) * 0.0016,
      vy: (Math.random() - 0.5) * 0.0016,
      radius: 40 + Math.random() * 70,
      hue: Math.floor(Math.random() * 360)
    }));
    let width = 1, height = 1, frame = null, lastFrame = 0, destroyed = false;
    let pointer = { x: 0, y: 0, active: false };

    function resize() {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(2400000 / (width * height)));
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(false);
    }
    function draw(advance) {
      if (destroyed) return;
      ctx.globalAlpha = 1;
      ctx.fillStyle = (props.options && props.options.background) || "rgb(24,12,16)";
      ctx.fillRect(0, 0, width, height);
      for (const item of blobs) {
        if (advance && !reducedMotion.matches) {
          item.x += item.vx; item.y += item.vy;
          if (item.x < 0.08 || item.x > 0.92) item.vx *= -1;
          if (item.y < 0.08 || item.y > 0.92) item.vy *= -1;
        }
        let x = item.x * width, y = item.y * height;
        if (pointer.active) {
          const dx = x - pointer.x, dy = y - pointer.y, distance = Math.hypot(dx, dy) || 1;
          if (distance < 180) {
            const force = (180 - distance) / 180;
            x += dx / distance * force * 18;
            y += dy / distance * force * 18;
          }
        }
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, item.radius);
        gradient.addColorStop(0, "hsla(" + item.hue + ",62%,58%,0.26)");
        gradient.addColorStop(1, "hsla(" + item.hue + ",62%,30%,0)");
        ctx.fillStyle = gradient;
        ctx.beginPath(); ctx.arc(x, y, item.radius, 0, Math.PI * 2); ctx.fill();
      }
      ctx.lineWidth = 1;
      for (let i = 0; i < blobs.length; i++) for (let j = i + 1; j < blobs.length; j++) {
        const a = blobs[i], b = blobs[j];
        const distance = Math.hypot((a.x - b.x) * width, (a.y - b.y) * height);
        if (distance > 280) continue;
        ctx.strokeStyle = "hsla(" + a.hue + ",55%,74%," + ((1 - distance / 280) * 0.18) + ")";
        ctx.beginPath(); ctx.moveTo(a.x * width, a.y * height); ctx.lineTo(b.x * width, b.y * height); ctx.stroke();
      }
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
    resize(); resume();
    function destroy() {
      if (destroyed) return;
      destroyed = true; stop(); listeners.abort();
      if (signal) signal.removeEventListener("abort", destroy);
      blobs.length = 0; pointer.active = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      canvas.width = 0; canvas.height = 0;
    }
    return { root: canvas, update({ props: next } = {}) { props = next || {}; draw(false); }, destroy };
  }
});

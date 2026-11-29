function hash(x, y) {
  let value = x * 374761393 + y * 668265263;
  value = (value ^ (value >>> 13)) * 1274126177;
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
}
function lerp(a, b, amount) { return a + (b - a) * amount; }
function smooth(value) { return value * value * (3 - 2 * value); }
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - Math.floor(x), yf = y - Math.floor(y);
  const u = smooth(xf), v = smooth(yf);
  return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), u),
    lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v);
}
export default Object.freeze({
  apiVersion: 1,
  create({ root, signal } = {}) {
    if (!(root instanceof HTMLCanvasElement)) throw new TypeError("Cubic background requires a canvas");
    if (signal && signal.aborted) throw new Error("Background mount aborted");
    const canvas = root, ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    const listeners = new AbortController(), reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 1, height = 1, cell = 42, columns = 1, rows = 1, heights = new Float32Array(1);
    let frame = null, lastFrame = 0, offset = 0, destroyed = false;
    const pointer = { x: 0, y: 0, active: false };
    function resize() {
      width = Math.max(1, window.innerWidth); height = Math.max(1, window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(2400000 / (width * height)));
      canvas.width = Math.max(1, Math.floor(width * dpr)); canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cell = width <= 768 ? 60 : 42; columns = Math.ceil(width / cell) + 2; rows = Math.ceil(height / cell) + 2;
      while (columns * rows > 700) { cell += 4; columns = Math.ceil(width / cell) + 2; rows = Math.ceil(height / cell) + 2; }
      heights = new Float32Array(columns * rows); heights.fill(400); draw(false);
    }
    function colors() {
      const css = getComputedStyle(document.documentElement);
      const dark = document.documentElement.dataset.theme === "dark" ||
        (document.body && document.body.dataset.theme === "dark") ||
        document.documentElement.classList.contains("lumo-dark");
      return {
        top: css.getPropertyValue("--cubic-top").trim() || (dark ? "rgb(120,120,130)" : "rgb(220,220,230)"),
        front: css.getPropertyValue("--cubic-front").trim() || (dark ? "rgb(70,70,80)" : "rgb(200,200,210)"),
        side: css.getPropertyValue("--cubic-side").trim() || (dark ? "rgb(45,45,50)" : "rgb(170,170,180)"),
        bg: dark ? "#2f2f2f" : "#dcd7e6"
      };
    }
    function drawBox(x, y, size, height, palette) {
      const depth = Math.max(8, Math.min(700, height)) * 0.12;
      ctx.fillStyle = palette.top; ctx.fillRect(x, y - depth, size - 2, size - 2);
      ctx.fillStyle = palette.front; ctx.fillRect(x, y + size - 4 - depth, size - 2, depth + 2);
      ctx.fillStyle = palette.side; ctx.fillRect(x + size - 4, y - depth, depth + 2, size - 2 + depth);
      ctx.strokeStyle = "rgba(0,0,0,0.12)"; ctx.lineWidth = 0.5;
      ctx.strokeRect(x, y - depth, size - 2, size - 2 + depth);
    }
    function draw(advance) {
      if (destroyed) return;
      const palette = colors(); ctx.globalAlpha = 1; ctx.fillStyle = palette.bg; ctx.fillRect(0, 0, width, height);
      if (advance && !reducedMotion.matches) offset += 0.01;
      const base = -Math.floor(cell / 2);
      let bump = -1;
      if (pointer.active) {
        const gx = Math.max(0, Math.min(columns - 1, Math.floor((pointer.x - base) / cell)));
        const gy = Math.max(0, Math.min(rows - 1, Math.floor((pointer.y - base) / cell)));
        bump = gx + gy * columns;
      }
      for (let x = 0; x < columns; x++) for (let y = 0; y < rows; y++) {
        const index = x + y * columns;
        const target = 20 + noise((x / columns) * 5 + offset, (y / rows) * 5) * 600;
        const current = heights[index], factor = current < target ? 0.35 : 0.04;
        heights[index] = current + (target - current) * factor;
        drawBox(x * cell + base, y * cell + base, cell, heights[index] + (index === bump ? 120 : 0), palette);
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
      if (event.pointerType !== "touch") { pointer.x = event.clientX; pointer.y = event.clientY; pointer.active = true; }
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
      heights = new Float32Array(0); pointer.active = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height); canvas.width = 0; canvas.height = 0;
    }
    return { root: canvas, destroy };
  }
});

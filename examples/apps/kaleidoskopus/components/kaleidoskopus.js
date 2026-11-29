const STYLE = ":host{display:block;width:100%;height:100%;min-height:640px;color:#e9e9e4;font-family:Inter,Arial,sans-serif}\n*{box-sizing:border-box}\n.app{position:relative;width:100%;height:100%;min-height:640px;overflow:hidden;background:#080b0c;color:#e9e9e4}\ncanvas{position:absolute;inset:0;width:100%;height:100%;display:block}\n.topbar{position:absolute;z-index:5;left:22px;right:22px;top:18px;display:flex;justify-content:space-between;align-items:center;gap:14px;pointer-events:none}\n.brand,.controls,.sidebar,.status{pointer-events:auto;background:rgba(13,17,19,.78);border:1px solid rgba(255,255,255,.12);backdrop-filter:blur(16px);box-shadow:0 12px 40px #0007}\n.brand{padding:10px 15px;border-radius:5px}\n.brand b{display:block;color:#f0e2c1;font:600 16px Georgia,serif;letter-spacing:.16em}\n.brand small{display:block;margin-top:3px;color:#9da5a2;font:9px monospace;letter-spacing:.2em}\n.controls{display:flex;align-items:center;gap:7px;padding:8px;border-radius:5px}\n.button{min-height:36px;border:1px solid rgba(255,255,255,.18);border-radius:4px;padding:7px 12px;background:rgba(255,255,255,.06);color:#e9e9e4;font-size:12px}\n.button:hover,.button:focus-visible{background:rgba(180,154,103,.22);border-color:#b89a65;outline:none}\n.button.primary{background:#a64e3c;border-color:#c46c53;color:#fff}\n.button:disabled{opacity:.42;cursor:not-allowed}\n.file-input{display:none}\n.track{max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#c1c6c2;font:11px monospace}\n.overlay{position:absolute;z-index:4;inset:0;display:grid;place-items:center;pointer-events:none}\n.start-card{pointer-events:auto;width:min(380px,calc(100% - 34px));padding:23px;border:1px solid rgba(255,255,255,.18);border-radius:7px;background:rgba(10,14,15,.72);backdrop-filter:blur(16px);text-align:center;box-shadow:0 20px 70px #0009}\n.start-card h2{margin:0 0 8px;color:#e9d8b5;font:600 24px Georgia,serif;letter-spacing:.08em}\n.start-card p{margin:0 0 16px;color:#abb3b1;font-size:12px;line-height:1.55}\n.sidebar{position:absolute;z-index:8;top:80px;right:22px;bottom:22px;width:min(310px,calc(100% - 44px));padding:15px;border-radius:6px;overflow:auto;transform:translateX(calc(100% + 28px));transition:transform .22s}\n.sidebar.open{transform:translateX(0)}\n.sidebar-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:15px}\n.sidebar h3{margin:0;color:#e9d8b5;font:600 16px Georgia,serif}\n.close{border:0;background:transparent;color:#bec3bf;font-size:20px}\n.field{display:flex;flex-direction:column;gap:7px;margin:14px 0}\n.field label{color:#aab1ad;font:10px monospace;letter-spacing:.09em;text-transform:uppercase}\n.field input[type=color]{width:100%;height:42px;border:1px solid #ffffff26;border-radius:4px;background:transparent}\n.field input[type=range],.field select{width:100%;accent-color:#b15c44}\n.field select{padding:8px;border:1px solid #ffffff26;border-radius:4px;background:#121819;color:#e9e9e4}\n.field output{color:#e6d6b7;font:11px monospace}\n.weather{margin-top:16px;padding:10px;border:1px solid #ffffff1e;border-radius:4px;color:#c2c8c3;font:11px/1.5 monospace}\n.footer{position:absolute;z-index:4;left:22px;right:22px;bottom:18px;display:flex;justify-content:space-between;align-items:center;gap:10px;pointer-events:none}\n.status{padding:8px 11px;border-radius:4px;color:#9ca8a3;font:10px monospace}\n.audio-meter{height:3px;width:min(190px,24vw);background:#ffffff20;border-radius:4px;overflow:hidden}\n.audio-meter span{display:block;height:100%;width:0;background:#b15c44;transition:width .1s}\n@media(max-width:700px){.topbar{left:10px;right:10px;top:10px;align-items:flex-start;flex-direction:column}.brand{padding:8px 11px}.controls{max-width:100%;flex-wrap:wrap}.track{max-width:120px}.sidebar{right:10px;top:150px;bottom:10px}.footer{left:10px;right:10px;bottom:10px}.audio-meter{width:80px}}\n";

const node = (tag, cls, value) => {
  const item = document.createElement(tag);
  if (cls) item.className = cls;
  if (value !== undefined) item.textContent = String(value);
  return item;
};

export default Object.freeze({
  apiVersion: 1,
  root: "section",
  props: {},
  events: {},
  create() {
    const root = node("section", "kaleidoskopus-z");
    const shadow = root.attachShadow({ mode: "open" });
    const style = node("style");
    style.textContent = STYLE;
    const app = node("div", "app");
    const canvas = node("canvas");
    canvas.setAttribute("aria-label", "Audio-reactive kaleidoscope visualizer");
    canvas.setAttribute("role", "img");
    app.append(canvas);

    const toolbar = node("header", "topbar");
    const brand = node("div", "brand");
    brand.append(node("b", "", "KALEIDOSKOPUS 2"), node("small", "", "AUDIO · LIGHT · GEOMETRY"));
    const controls = node("div", "controls");
    const fileButton = node("button", "button", "Load audio");
    fileButton.type = "button";
    const fileInput = node("input", "file-input");
    fileInput.type = "file";
    fileInput.accept = "audio/*";
    const playButton = node("button", "button primary", "Play");
    playButton.type = "button";
    playButton.disabled = true;
    const track = node("span", "track", "No track selected");
    const settingsButton = node("button", "button", "Settings");
    settingsButton.type = "button";
    const snapshotButton = node("button", "button", "Snapshot");
    snapshotButton.type = "button";
    controls.append(fileButton, playButton, track, settingsButton, snapshotButton, fileInput);
    toolbar.append(brand, controls);

    const overlay = node("div", "overlay");
    const startCard = node("div", "start-card");
    startCard.append(
      node("h2", "", "KALEIDOSKOPUS"),
      node("p", "", "Load an audio file to unfold an audio-reactive geometric light field. Audio stays in this browser.")
    );
    const startButton = node("button", "button primary", "Choose audio");
    startButton.type = "button";
    startCard.append(startButton);
    overlay.append(startCard);

    const sidebar = node("aside", "sidebar");
    const sidebarHead = node("div", "sidebar-head");
    sidebarHead.append(node("h3", "", "Visual settings"));
    const closeSidebar = node("button", "close", "×");
    closeSidebar.type = "button";
    closeSidebar.setAttribute("aria-label", "Close settings");
    sidebarHead.append(closeSidebar);
    const colorField = node("div", "field");
    colorField.append(node("label", "", "Base colour"));
    const colorInput = node("input");
    colorInput.type = "color";
    colorInput.value = "#a85c42";
    colorField.append(colorInput);
    const speedField = node("div", "field");
    speedField.append(node("label", "", "Rotation speed"));
    const speedInput = node("input");
    speedInput.type = "range";
    speedInput.min = "0";
    speedInput.max = "2";
    speedInput.step = "0.05";
    speedInput.value = "0.65";
    const speedValue = node("output", "", "0.65");
    speedField.append(speedInput, speedValue);
    const symmetryField = node("div", "field");
    symmetryField.append(node("label", "", "Symmetry"));
    const symmetrySelect = node("select");
    for (const value of [6, 8, 10, 12, 16, 20]) {
      const option = node("option", "", value + " sectors");
      option.value = String(value);
      if (value === 12) option.selected = true;
      symmetrySelect.append(option);
    }
    symmetryField.append(symmetrySelect);
    const weatherButton = node("button", "button", "Use local weather");
    weatherButton.type = "button";
    const weatherOutput = node("div", "weather", "Weather colour adaptation is off.");
    sidebar.append(sidebarHead, colorField, speedField, symmetryField, weatherButton, weatherOutput);

    const footer = node("footer", "footer");
    const status = node("div", "status", "READY · LOCAL RENDERING");
    const meter = node("div", "audio-meter");
    const meterFill = node("span");
    meter.append(meterFill);
    footer.append(status, meter);

    app.append(toolbar, overlay, sidebar, footer);
    shadow.append(style, app);

    const lifetime = new AbortController();
    const media = new Audio();
    media.preload = "metadata";
    let audioContext = null;
    let analyser = null;
    let sourceNode = null;
    let frequencyData = null;
    let objectUrl = null;
    let frame = null;
    let lastFrame = 0;
    let width = 1;
    let height = 1;
    let dpr = 1;
    let destroyed = false;
    let playing = false;
    let baseColor = colorInput.value;
    let speed = Number(speedInput.value);
    let sectors = Number(symmetrySelect.value);
    let currentAmplitude = 0;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function hexToRgb(hex) {
      const value = hex.replace("#", "");
      return {
        r: parseInt(value.slice(0, 2), 16),
        g: parseInt(value.slice(2, 4), 16),
        b: parseInt(value.slice(4, 6), 16)
      };
    }
    function shade(hex, amount) {
      const c = hexToRgb(hex);
      const mix = (v) => Math.round(v + (amount >= 0 ? 255 - v : -v) * Math.abs(amount));
      return "rgb(" + mix(c.r) + "," + mix(c.g) + "," + mix(c.b) + ")";
    }
    function audioLevel() {
      if (!analyser || !frequencyData) return 0.1 + (Math.sin(performance.now() / 900) + 1) * 0.025;
      analyser.getByteFrequencyData(frequencyData);
      let total = 0;
      const limit = Math.min(frequencyData.length, 64);
      for (let i = 0; i < limit; i++) total += frequencyData[i];
      return total / Math.max(1, limit) / 255;
    }

    function drawCube(ctx, x, y, size, depth, angle, hueColor, intensity) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      const half = size / 2;
      ctx.globalAlpha = 0.3 + intensity * 0.5;
      ctx.fillStyle = hueColor;
      ctx.beginPath();
      ctx.moveTo(0, -half - depth);
      ctx.lineTo(half, -depth);
      ctx.lineTo(0, half - depth);
      ctx.lineTo(-half, -depth);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.25 + intensity * 0.48;
      ctx.fillStyle = shade(baseColor, -0.22);
      ctx.beginPath();
      ctx.moveTo(-half, -depth);
      ctx.lineTo(0, half - depth);
      ctx.lineTo(0, half + depth);
      ctx.lineTo(-half, depth);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = shade(baseColor, 0.22);
      ctx.beginPath();
      ctx.moveTo(half, -depth);
      ctx.lineTo(0, half - depth);
      ctx.lineTo(0, half + depth);
      ctx.lineTo(half, depth);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255,245,220," + (0.18 + intensity * 0.42) + ")";
      ctx.lineWidth = 0.75;
      ctx.stroke();
      ctx.restore();
    }

    function render(time) {
      if (destroyed || document.hidden) return;
      if (time - lastFrame < 33) {
        frame = requestAnimationFrame(render);
        return;
      }
      lastFrame = time;
      const level = audioLevel();
      currentAmplitude += (level - currentAmplitude) * 0.14;
      const motionFactor = reducedMotion.matches ? 0.08 : 1;
      const rotation = time * 0.00012 * speed * motionFactor;
      const cx = width / 2;
      const cy = height / 2;
      const minSide = Math.min(width, height);
      const maxRadius = minSide * 0.43;
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const background = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxRadius * 1.8);
      background.addColorStop(0, "#1c2221");
      background.addColorStop(0.62, "#0b1112");
      background.addColorStop(1, "#050708");
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, width, height);

      const rings = 7;
      const sectorAngle = Math.PI * 2 / sectors;
      for (let sector = 0; sector < sectors; sector++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(sector * sectorAngle + rotation);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, maxRadius * 1.1, -sectorAngle * 0.5, sectorAngle * 0.5);
        ctx.closePath();
        ctx.clip();

        for (let ring = rings - 1; ring >= 0; ring--) {
          const index = Math.floor(ring / rings * (frequencyData ? frequencyData.length : 128));
          const spectrum = frequencyData && frequencyData.length
            ? frequencyData[Math.min(frequencyData.length - 1, index)] / 255
            : currentAmplitude;
          const radius = maxRadius * (0.18 + ring * 0.115);
          const size = minSide * (0.035 + ring * 0.006) * (1 + spectrum * 0.5);
          const count = 2 + ring % 3;
          for (let j = 0; j < count; j++) {
            const angle = -sectorAngle * 0.5 + (j + 0.5) * sectorAngle / count;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;
            const depth = size * (0.12 + currentAmplitude * 0.34);
            drawCube(ctx, x, y, size, depth, rotation * (ring % 2 ? -1 : 1) + j * 0.18,
              ring % 2 ? baseColor : shade(baseColor, 0.14), currentAmplitude + spectrum * 0.35);
          }
        }
        ctx.restore();
      }

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-rotation * 0.4);
      const coreRadius = maxRadius * (0.13 + currentAmplitude * 0.08);
      ctx.strokeStyle = shade(baseColor, 0.38);
      ctx.globalAlpha = 0.55 + currentAmplitude * 0.35;
      ctx.lineWidth = 1.5 + currentAmplitude * 2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(0, 0, coreRadius * (1 + i * 0.42), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = baseColor;
      ctx.globalAlpha = 0.22 + currentAmplitude * 0.2;
      ctx.beginPath();
      ctx.arc(0, 0, coreRadius * 0.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const vignette = ctx.createRadialGradient(cx, cy, maxRadius * .55, cx, cy, maxRadius * 1.45);
      vignette.addColorStop(0, "rgba(0,0,0,0)");
      vignette.addColorStop(1, "rgba(0,0,0,.68)");
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, width, height);
      meterFill.style.width = Math.round(currentAmplitude * 100) + "%";
      if (!reducedMotion.matches && !document.hidden) {
        frame = requestAnimationFrame(render);
      }
    }

    function stopRender() {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
    }
    function syncRender() {
      stopRender();
      if (destroyed || document.hidden) return;
      frame = requestAnimationFrame(render);
    }
    function resize() {
      width = Math.max(1, app.clientWidth);
      height = Math.max(1, app.clientHeight);
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      dpr = Math.min(ratio, Math.sqrt(2400000 / (width * height)));
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      syncRender();
    }

    async function ensureAudioGraph() {
      if (!audioContext) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) throw new Error("Web Audio API is not available in this browser.");
        audioContext = new AudioContextClass();
        analyser = audioContext.createAnalyser();
        analyser.fftSize = 512;
        analyser.smoothingTimeConstant = 0.82;
        frequencyData = new Uint8Array(analyser.frequencyBinCount);
        sourceNode = audioContext.createMediaElementSource(media);
        sourceNode.connect(analyser);
        analyser.connect(audioContext.destination);
      }
      if (audioContext.state === "suspended") await audioContext.resume();
    }

    async function play() {
      if (!media.src) {
        fileInput.click();
        return;
      }
      try {
        await ensureAudioGraph();
        await media.play();
        playing = true;
        playButton.textContent = "Pause";
        status.textContent = "PLAYING · AUDIO ANALYSIS ACTIVE";
        overlay.hidden = true;
        syncRender();
      } catch (error) {
        status.textContent = error && error.message ? error.message : "Audio playback failed";
      }
    }
    function pause() {
      media.pause();
      playing = false;
      playButton.textContent = "Play";
      status.textContent = "PAUSED";
    }

    function loadFile(file) {
      if (!file) return;
      if (!file.type.startsWith("audio/")) {
        status.textContent = "Select an audio file.";
        return;
      }
      if (file.size > 100 * 1024 * 1024) {
        status.textContent = "Audio file exceeds 100 MiB.";
        return;
      }
      pause();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(file);
      media.src = objectUrl;
      media.load();
      track.textContent = file.name;
      playButton.disabled = false;
      overlay.hidden = true;
      status.textContent = "READY · " + Math.round(file.size / 1024 / 1024) + " MiB";
      syncRender();
    }

    function updateColour(value) {
      baseColor = value;
      colorInput.value = value;
      syncRender();
    }

    async function useWeather() {
      if (!navigator.geolocation) {
        weatherOutput.textContent = "Geolocation is not available.";
        return;
      }
      weatherOutput.textContent = "Requesting location permission…";
      navigator.geolocation.getCurrentPosition(async (position) => {
        if (destroyed) return;
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        const controller = new AbortController();
        const abort = () => controller.abort(lifetime.signal.reason);
        lifetime.signal.addEventListener("abort", abort, { once: true });
        try {
          const endpoint = new URL("https://api.open-meteo.com/v1/forecast");
          endpoint.searchParams.set("latitude", String(lat));
          endpoint.searchParams.set("longitude", String(lon));
          endpoint.searchParams.set("current", "temperature_2m,relative_humidity_2m,weather_code");
          endpoint.searchParams.set("timezone", "auto");
          const response = await fetch(endpoint, { signal: controller.signal, mode: "cors" });
          if (!response.ok) throw new Error("Weather service returned HTTP " + response.status);
          const result = await response.json();
          if (destroyed) return;
          const current = result.current;
          if (!current || !Number.isFinite(current.temperature_2m)) throw new Error("Weather response is incomplete");
          const temp = current.temperature_2m;
          baseColor = temp < 0 ? "#477db6" : temp < 12 ? "#4b9b9a" : temp < 24 ? "#b69a62" : "#b65b42";
          colorInput.value = baseColor;
          weatherOutput.textContent = "Local weather · " + temp + "°C · humidity " + current.relative_humidity_2m + "% · visual palette adapted.";
          syncRender();
        } catch (error) {
          if (!destroyed) weatherOutput.textContent = error.message || "Weather lookup failed.";
        } finally {
          lifetime.signal.removeEventListener("abort", abort);
        }
      }, (error) => {
        if (!destroyed) weatherOutput.textContent = "Location permission denied or unavailable: " + error.message;
      }, { timeout: 10000, maximumAge: 300000 });
    }

    function takeSnapshot() {
      canvas.toBlob((blob) => {
        if (!blob || destroyed) return;
        const url = URL.createObjectURL(blob);
        objectUrls.add(url);
        const anchor = node("a");
        anchor.href = url;
        anchor.download = "kaleidoskopus-" + new Date().toISOString().replaceAll(":", "-") + ".png";
        anchor.click();
        window.setTimeout(() => {
          URL.revokeObjectURL(url);
          objectUrls.delete(url);
        }, 1000);
      }, "image/png");
    }

    fileButton.addEventListener("click", () => fileInput.click(), { signal: lifetime.signal });
    startButton.addEventListener("click", () => fileInput.click(), { signal: lifetime.signal });
    fileInput.addEventListener("change", () => {
      loadFile(fileInput.files && fileInput.files[0]);
      fileInput.value = "";
    }, { signal: lifetime.signal });
    playButton.addEventListener("click", () => {
      if (playing) pause();
      else play();
    }, { signal: lifetime.signal });
    media.addEventListener("ended", pause, { signal: lifetime.signal });
    media.addEventListener("error", () => {
      status.textContent = "Audio could not be decoded by the browser.";
      pause();
    }, { signal: lifetime.signal });
    settingsButton.addEventListener("click", () => sidebar.classList.toggle("open"), { signal: lifetime.signal });
    closeSidebar.addEventListener("click", () => sidebar.classList.remove("open"), { signal: lifetime.signal });
    snapshotButton.addEventListener("click", takeSnapshot, { signal: lifetime.signal });
    colorInput.addEventListener("input", () => updateColour(colorInput.value), { signal: lifetime.signal });
    speedInput.addEventListener("input", () => {
      speed = Number(speedInput.value);
      speedValue.textContent = speed.toFixed(2);
    }, { signal: lifetime.signal });
    symmetrySelect.addEventListener("change", () => {
      sectors = Number(symmetrySelect.value);
      syncRender();
    }, { signal: lifetime.signal });
    weatherButton.addEventListener("click", useWeather, { signal: lifetime.signal });
    document.addEventListener("visibilitychange", syncRender, { signal: lifetime.signal });
    reducedMotion.addEventListener("change", syncRender, { signal: lifetime.signal });
    window.addEventListener("resize", resize, { passive: true, signal: lifetime.signal });

    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
    observer?.observe(app);
    resize();

    return {
      root,
      destroy() {
        if (destroyed) return;
        destroyed = true;
        lifetime.abort();
        observer?.disconnect();
        stopRender();
        pause();
        media.removeAttribute("src");
        media.load();
        if (audioContext && audioContext.state !== "closed") {
          sourceNode?.disconnect();
          analyser?.disconnect();
          void audioContext.close();
        }
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        for (const url of objectUrls) URL.revokeObjectURL(url);
        objectUrls.clear();
        shadow.replaceChildren();
      }
    };
  }
});

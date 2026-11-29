import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { parseZtmf } from "../src/language/parser.mjs";
import { buildProject } from "../src/compiler/index.mjs";

const pagePath = new URL("../examples/apps/timeline-editor/page.ztmf", import.meta.url);
const modulePath = new URL("../examples/apps/timeline-editor/components/timeline-editor.js", import.meta.url);

test("Timeline Editor ZTMF port builds a same-origin component bundle", async () => {
  const source = await readFile(pagePath, "utf8");
  const ast = parseZtmf(source);
  assert.equal(ast.version, "1.0");
  assert.deepEqual(ast.body.components.map((item) => item.name), ["TimelineEditor"]);

  const temp = await mkdtemp(path.join(os.tmpdir(), "lumo-timeline-editor-"));
  const outDir = path.join(temp, "site");
  try {
    const result = await buildProject({
      entry: pagePath.pathname,
      outDir,
      projectRoot: path.dirname(pagePath.pathname)
    });
    assert.ok(result.manifest.componentModules.TimelineEditor);
    assert.equal(result.manifest.styles.length, 1);
    const moduleUrl = new URL(result.manifest.componentModules.TimelineEditor, "file://" + outDir + "/_lumo/manifest.json");
    const emitted = await readFile(moduleUrl, "utf8");
    assert.match(emitted, /lumo\.component|apiVersion: 1/);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});

test("Timeline Editor port never persists Gist tokens or interpolates record content into HTML", async () => {
  const moduleSource = await readFile(modulePath, "utf8");
  assert.match(moduleSource, /let gistToken = null/);
  assert.match(moduleSource, /localStorage\.removeItem\("tl_gist_token"\)/);
  assert.doesNotMatch(moduleSource, /localStorage\.(?:getItem|setItem)\(['"]tl_gist_token/);
  assert.match(moduleSource, /Authorization['"]?\s*:\s*`Bearer \$\{token\}`/);
  assert.match(moduleSource, /function getElementById\(id\)/);
  assert.doesNotMatch(moduleSource, /scope\.getElementById\(/);
  assert.match(moduleSource, /normalizeGistId\(gistId\)/);
  assert.match(moduleSource, /function safeMediaUrl/);
  assert.match(moduleSource, /image\.src = previewUrl/);
  assert.match(moduleSource, /title\.textContent = String\(displayTitle\)/);
  assert.doesNotMatch(moduleSource, /div\.innerHTML\s*=/);
  assert.doesNotMatch(moduleSource, /window\.LumoBackgrounds/);
  assert.match(moduleSource, /20 \* 1024 \* 1024/);
  assert.match(moduleSource, /value\.length > 10000/);
});

test("Timeline Editor component owns and releases asynchronous resources", async () => {
  const moduleSource = await readFile(modulePath, "utf8");
  for (const token of [
    "pendingTimers", "pendingFrames", "activeReaders", "objectUrls",
    "teardownController.abort()", "URL.revokeObjectURL(url)", "reader.abort()"
  ]) assert.ok(moduleSource.includes(token), "missing teardown handling: " + token);
  assert.match(moduleSource, /shadow\.replaceChildren\(\)/);
});


test("Timeline ZTMF port bundles the source datasets and compiles", async () => {
  const page = new URL("../examples/apps/timeline/page.ztmf", import.meta.url);
  const component = await readFile(new URL("../examples/apps/timeline/components/timeline-app.js", import.meta.url), "utf8");
  assert.match(component, /const DATASETS = \{/);
  assert.match(component, /function timelinePercent/);
  assert.match(component, /function validateDataset/);
  assert.match(component, /function renderClusters/);
  assert.match(component, /function renderEditor/);
  assert.match(component, /noopener noreferrer/);
  assert.doesNotMatch(component, /innerHTML\s*=/);
  assert.doesNotMatch(component, /eval\s*\(|new Function/);
  for (const id of ["all", "fiction", "documentary"]) {
    assert.ok(component.includes('"' + id + '":['));
  }
  const temp = await mkdtemp(path.join(os.tmpdir(), "lumo-timeline-"));
  const outDir = path.join(temp, "site");
  try {
    const result = await buildProject({
      entry: page.pathname,
      outDir,
      projectRoot: path.dirname(page.pathname)
    });
    assert.ok(result.manifest.componentModules.TimelineApp);
    assert.equal(result.manifest.styles.length, 1);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});


test("Kaleidoskopus ZTMF port removes remote renderer dependencies", async () => {
  const component = await readFile(new URL("../examples/apps/kaleidoskopus/components/kaleidoskopus.js", import.meta.url), "utf8");
  const page = await readFile(new URL("../examples/apps/kaleidoskopus/page.ztmf", import.meta.url), "utf8");
  assert.match(page, /DOCTYPE ztmf 1\.0/);
  assert.match(component, /AudioContext/);
  assert.match(component, /createAnalyser/);
  assert.match(component, /canvas\.toBlob/);
  assert.match(component, /api\.open-meteo\.com/);
  assert.match(component, /navigator\.geolocation/);
  assert.match(component, /frame = requestAnimationFrame\(render\)/);
  assert.match(component, /baseColor = temp < 0 \? "#477db6"/);
  assert.doesNotMatch(component, /let weatherColor/);
  assert.match(component, /lifetime\.abort\(\)/);
  assert.match(component, /observer\?\.disconnect\(\)/);
  assert.doesNotMatch(component, /cdnjs\.cloudflare\.com|cdn\.tailwindcss\.com|window\.PIXI|saveAs\(/);
  assert.doesNotMatch(component, /eval\s*\(|new Function|innerHTML\s*=/);
});

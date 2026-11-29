import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { parseZtmf } from "../src/language/parser.mjs";
import { compileSource, buildProject } from "../src/compiler/index.mjs";
import { createStore, resolveManifestAsset } from "../src/runtime/browser.js";
import { validateStylesheet } from "../src/compiler/index.mjs";
import { createTaskRuntime } from "../src/runtime/tasks.js";

const examplePath = new URL("../examples/molt-pre/site.ztmf", import.meta.url);
const exampleSource = await readFile(examplePath, "utf8");

test("manifest resources are restricted to explicit same-origin build paths", () => {
  const manifest = new URL("https://example.test/app/_lumo/manifest.json");
  assert.equal(
    resolveManifestAsset("./actions.mjs", manifest, "https://example.test", "./actions.mjs").href,
    "https://example.test/app/_lumo/actions.mjs"
  );
  for (const reference of [
    "../admin.mjs",
    "./actions.mjs?cache=1",
    "./actions.mjs#fragment",
    "https://evil.example/module.mjs",
    "/app/_lumo/actions.mjs",
    "./components/%2e%2e/admin.mjs",
    "./components%2f..%2fadmin.mjs",
    "./components/../admin.mjs",
    "./components\\admin.mjs"
  ]) {
    assert.throws(() => resolveManifestAsset(reference, manifest, "https://example.test", "./components/"));
  }
});

test("CSS resource scanner rejects remote, indirect and escaped resource references", () => {
  assert.equal(validateStylesheet("body { color: red; }"), true);
  assert.throws(() => validateStylesheet('@import url("https://evil.test/a.css");'), /External or indirect CSS resources/);
  assert.throws(() => validateStylesheet("a { background: url(https://evil.test/p.png); }"), /External or indirect CSS resources/);
  assert.throws(() => validateStylesheet("a { width: \\65xpression(alert(1)); }"), /External or indirect CSS resources/);
  assert.throws(() => validateStylesheet("a { behavior: url(x); }"), /External or indirect CSS resources/);
});

test("ZTMF 1.0 header parses MOLT declarations", () => {
  const ast = parseZtmf(exampleSource);
  assert.equal(ast.version, "1.0");
  assert.equal(ast.format, "ztmf");
  assert.equal(ast.language, "MOLT");
  assert.equal(ast.meta.title, "ZTMF 1.0 — MOLT");
  assert.deepEqual(ast.state.count.value, { type: "Literal", value: 0 });
  assert.equal(ast.functions[0].name, "increment");
  assert.equal(ast.tasks[0].name, "heartbeat");
  assert.equal(ast.structs[0].name, "Point");
  assert.equal(ast.enums[0].name, "Theme");
});

test("ZTMF component declaration shape supports expressions and positional shorthand", () => {
  const ast = parseZtmf(exampleSource);
  assert.equal(ast.body.components.length, 4);
  assert.deepEqual(ast.body.components.map((item) => item.name), ["bg", "theme", "back", "Badge"]);
  assert.match(ast.body.html, /data-molt-action="increment"/);
  assert.match(ast.body.html, /data-molt-component="Badge"/);
  assert.doesNotMatch(ast.body.html, /components\s*=/);

  const theme = ast.body.components.find((item) => item.name === "theme");
  assert.equal(theme.props.properties[0].key, "position");
  const back = ast.body.components.find((item) => item.name === "back");
  assert.deepEqual(back.props.properties.map((item) => item.key), ["position", "target"]);
  const badgeProps = ast.body.components.find((item) => item.name === "Badge").props;
  assert.deepEqual(badgeProps.properties.map((item) => item.key), ["label", "value", "mode"]);
  assert.equal(badgeProps.properties[1].value.type, "MemberExpression");
  assert.equal(badgeProps.properties[2].value.type, "ConditionalExpression");
});

test("compiler emits ZTMF manifest, direct actions, cooperative tasks and reactive component props", async () => {
  const result = compileSource(exampleSource);
  assert.equal(result.manifest.format, "ztmf/1.0");
  assert.equal(result.manifest.state.count, 0);
  assert.deepEqual(result.manifest.functions, ["increment"]);
  assert.deepEqual(result.manifest.tasks, ["heartbeat"]);
  assert.match(result.actions, /export function increment\(state, payload\)/);
  assert.match(result.actions, /export async function heartbeat\(pin, __moltTaskContext = \{\}\)/);
  assert.match(result.actions, /const task = __moltTaskContext/);
  assert.match(result.actions, /await task\.sleep/);
  assert.match(result.actions, /__moltResolveComponentProps/);
  assert.match(result.actions, /state\.count/);
  assert.match(result.html, /<title>ZTMF 1\.0/);
  assert.match(result.html, /data-molt-root/);
  assert.match(result.html, /data-molt-state="count"/);

  const temp = await mkdtemp(path.join(os.tmpdir(), "lumo-props-"));
  try {
    const modulePath = path.join(temp, "actions.mjs");
    await writeFile(modulePath, result.actions, "utf8");
    const actionModule = await import(pathToFileURL(modulePath).href + "?test=" + Date.now());
    const props = actionModule.__moltResolveComponentProps({ count: 7 }, {});
    assert.equal(props.Badge.value, 7);
    assert.equal(props.Badge.mode, "active");
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});

test("body content is a raw HTML boundary and may contain CSS, selectors and template strings", () => {
  const source = [
    "<!DOCTYPE ztmf 1.0>",
    "meta {",
    '  title = "Raw body"',
    "}",
    "body {",
    "  cont {",
    "    <style>",
    "      @media (max-width: 700px) {",
    "        #app { color: red; }",
    "      }",
    "    </style>",
    "    <script>",
    "      const template = `literal { braces }`;",
    "    </script>",
    "    <main>Paranoid's Bible RUS</main>",
    "  }",
    "  components = theme {bottom-right}",
    "}"
  ].join("\n");
  const ast = parseZtmf(source);
  assert.match(ast.body.html, /@media/);
  assert.match(ast.body.html, /#app/);
  assert.ok(ast.body.html.includes("literal { braces }"));
  assert.ok(ast.body.html.includes("Paranoid's Bible RUS"));
  assert.deepEqual(ast.body.components.map((item) => item.name), ["theme"]);
});

test("parser requires exact ZTMF doctype and rejects old or unknown versions", () => {
  assert.throws(() => parseZtmf("molt 0.1\nbody { cont { <p>x</p> } }"), /Expected "<"/);
  assert.throws(() => parseZtmf("<!DOCTYPE ztmf 2.0>\nbody { cont { <p>x</p> } }"), /Unsupported ZTMF source version/);
  assert.throws(() => parseZtmf("<!DOCTYPE ZTMF 1.0>\nbody { cont { <p>x</p> } }"), /Expected keyword "ztmf"/);
});

test("static build creates a browser-ready output tree and copies local resources", async () => {
  const temp = await mkdtemp(path.join(os.tmpdir(), "lumo-molt-build-"));
  const outDir = path.join(temp, "public");
  try {
    const result = await buildProject({ entry: new URL(examplePath).pathname, outDir });
    assert.equal(result.manifest.format, "ztmf/1.0");
    const html = await readFile(path.join(outDir, "index.html"), "utf8");
    const manifest = JSON.parse(await readFile(path.join(outDir, "_lumo", "manifest.json"), "utf8"));
    const actions = await readFile(path.join(outDir, "_lumo", "actions.mjs"), "utf8");
    const runtime = await readFile(path.join(outDir, "_lumo", "runtime.js"), "utf8");
    assert.match(html, /\.\/_lumo\/runtime\.js/);
    assert.match(html, /data-molt-manifest="\.\/_lumo\/manifest\.json"/);
    assert.ok(!html.includes('src="/_lumo/'));
    assert.ok(manifest.styles.length === 1);
    assert.ok(manifest.componentModules.Badge);
    assert.match(manifest.componentModules.Badge, /^\.\/components\//);
    assert.match(actions, /export function increment/);
    assert.match(runtime, /createStore/);
    assert.match(runtime, /createTaskRuntime/);
    assert.deepEqual(Object.keys(manifest.backgroundModules).sort(), ["blob", "cnprtcl", "cubic"]);
    for (const name of ["blob", "cnprtcl", "cubic"]) {
      const background = await readFile(path.join(outDir, "_lumo", "backgrounds", name + ".js"), "utf8");
      assert.match(background, /export default Object\\.freeze/);
      assert.doesNotMatch(background, /window\\.LumoBackgrounds/);
      assert.match(background, /prefers-reduced-motion/);
      assert.match(background, /visibilitychange/);
    }
    assert.match(await readFile(path.join(outDir, "_lumo", "tasks.js"), "utf8"), /createTaskRuntime/);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});

test("resource resolution rejects paths outside the project root", async () => {
  const temp = await mkdtemp(path.join(os.tmpdir(), "lumo-molt-path-"));
  const project = path.join(temp, "project");
  await mkdir(project);
  await writeFile(path.join(temp, "secret.css"), "body { color: red }");
  const entry = path.join(project, "site.ztmf");
  await writeFile(entry, [
    "<!DOCTYPE ztmf 1.0>",
    "meta {",
    '  title = "Path test"',
    '  style = "../secret.css"',
    "}",
    "body { cont { <main>test</main> } }"
  ].join("\n"));
  try {
    await assert.rejects(() => buildProject({ entry, outDir: path.join(temp, "dist") }), /escapes the project root/);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});

test("task runtime supports direct calls, concurrency policies and cooperative cancellation", async () => {
  const actionModule = {
    inspect(value) { return value * 2; },
    async runner(iterations, task) {
      for (let index = 0; index < iterations; index++) await task.sleep(1);
      return iterations;
    },
    async blocked(task) {
      await task.sleep({ value: 1, unit: "h" });
    },
    async ignoring() {
      await new Promise((resolve) => setTimeout(resolve, 5));
      return "finished after stop request";
    }
  };
  const runtime = createTaskRuntime(actionModule, ["runner", "blocked", "ignoring"], ["inspect"]);

  assert.equal(runtime.invoke("inspect", 4), 8);
  const first = runtime.startTask("runner", [2], { policy: "singleton" });
  const same = runtime.startTask("runner", [2], { policy: "singleton" });
  assert.equal(first, same);
  assert.equal(runtime.activeTasks.length, 1);
  assert.equal(runtime.activeTasks[0].status, "running");
  assert.equal(await first.promise, 2);
  assert.equal(first.status, "completed");
  assert.equal(runtime.activeTasks.length, 0);

  const paused = runtime.startTask("runner", [1]);
  assert.equal(paused.pause(), true);
  await Promise.resolve();
  assert.equal(paused.status, "paused");
  assert.equal(runtime.activeTasks[0].status, "paused");
  assert.equal(paused.resume(), true);
  await paused.promise;
  assert.equal(runtime.activeTasks.length, 0);

  const external = new AbortController();
  const cancelled = runtime.startTask("blocked", [], { signal: external.signal });
  await new Promise((resolve) => setTimeout(resolve, 0));
  cancelled.pause();
  external.abort(new Error("external cancellation"));
  await assert.rejects(cancelled.promise, /external cancellation/);
  assert.equal(cancelled.status, "cancelled");

  const ignoring = runtime.startTask("ignoring");
  await Promise.resolve();
  assert.equal(ignoring.stop("stop request"), true);
  await assert.rejects(ignoring.promise, /stop request/);
  assert.equal(ignoring.status, "cancelled");

  let slept = false;
  runtime.configureScheduler({ sleep: async () => { slept = true; } });
  const custom = runtime.startTask("runner", [1]);
  await custom.promise;
  assert.equal(slept, true);

  runtime.destroy();
  assert.throws(() => runtime.startTask("runner"), /destroyed/);
});

test("global store commits validated patches atomically", () => {
  const store = createStore({ count: 0 }, {
    increment(state) { return { count: state.count + 1 }; },
    invalid() { return { unexpected: true }; },
    asynchronous() { return Promise.resolve({ count: 99 }); }
  });
  store.dispatch("increment");
  assert.equal(store.getSnapshot().count, 1);
  assert.ok(Object.isFrozen(store.getSnapshot()));
  assert.throws(() => store.dispatch("invalid"), /undeclared state key/);
  assert.throws(() => store.dispatch("asynchronous"), /synchronous/);
  assert.equal(store.getSnapshot().count, 1);
});

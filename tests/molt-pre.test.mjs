import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { parseMolt } from "../src/language/parser.mjs";
import { compileSource, buildProject } from "../src/compiler/index.mjs";
import { createStore } from "../src/runtime/browser.js";

const examplePath = new URL("../examples/molt-pre/site.ztmf", import.meta.url);
const exampleSource = await readFile(examplePath, "utf8");

test("MOLT pre parses the language header and MOLT declarations", () => {
  const ast = parseMolt(exampleSource);
  assert.equal(ast.version, "0.1");
  assert.equal(ast.meta.title, "MOLT pre 0.1 — Lumo");
  assert.deepEqual(ast.state.count.value, { type: "Literal", value: 0 });
  assert.equal(ast.functions[0].name, "increment");
  assert.equal(ast.tasks[0].name, "heartbeat");
  assert.equal(ast.structs[0].name, "Point");
  assert.equal(ast.enums[0].name, "Theme");
});

test("existing ZTMF component declaration shape remains available inside MOLT body", () => {
  const ast = parseMolt(exampleSource);
  assert.equal(ast.body.components.length, 4);
  assert.deepEqual(ast.body.components.map((item) => item.name), ["bg", "theme", "back", "Badge"]);
  assert.match(ast.body.html, /data-molt-action="increment"/);
  assert.match(ast.body.html, /data-molt-component="Badge"/);
  assert.doesNotMatch(ast.body.html, /components\s*=/);
});

test("compiler emits action modules, serializable state and static HTML", () => {
  const result = compileSource(exampleSource);
  assert.equal(result.manifest.format, "molt-pre/0.1");
  assert.equal(result.manifest.state.count, 0);
  assert.match(result.actions, /export function increment\(state, payload\)/);
  assert.match(result.actions, /export async function heartbeat\(pin\)/);
  assert.match(result.actions, /__moltUnit\(500, "ms"\)/);
  assert.match(result.html, /<title>MOLT pre 0\.1/);
  assert.match(result.html, /data-molt-root/);
  assert.match(result.html, /data-molt-state="count"/);
});

test("body content is a raw HTML boundary and may contain CSS, selectors and template strings", () => {
  const source = [
    "molt 0.1",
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
    "    <main>hello</main>",
    "  }",
    "  components = theme {bottom-right}",
    "}"
  ].join("\n");
  const ast = parseMolt(source);
  assert.match(ast.body.html, /@media/);
  assert.match(ast.body.html, /#app/);
  assert.ok(ast.body.html.includes("literal { braces }"));
  assert.deepEqual(ast.body.components.map((item) => item.name), ["theme"]);
});

test("parser rejects unknown format versions and old unversioned syntax", () => {
  assert.throws(() => parseMolt("molt 3.0\nbody { cont { <p>x</p> } }"), /Unsupported MOLT pre version/);
  assert.throws(() => parseMolt("<!DOCTYPE ZTMF><meta></meta><body></body>"), /Expected keyword "molt"/);
});

test("static build creates a browser-ready output tree and copies local resources", async () => {
  const temp = await mkdtemp(path.join(os.tmpdir(), "lumo-molt-build-"));
  const outDir = path.join(temp, "public");
  try {
    const result = await buildProject({ entry: new URL(examplePath).pathname, outDir });
    assert.equal(result.manifest.format, "molt-pre/0.1");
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
    "molt 0.1",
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

import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL("../" + path, import.meta.url), "utf8");
const exists = async (path) => {
  try {
    await access(new URL("../" + path, import.meta.url));
    return true;
  } catch {
    return false;
  }
};

test("package metadata declares the approved license and a private executable package", async () => {
  const pkg = JSON.parse(await read("package.json"));
  assert.equal(pkg.name, "lumo-framework");
  assert.equal(pkg.license, "Apache-2.0");
  assert.equal(pkg.type, "module");
  assert.equal(pkg.private, true);
  assert.equal(pkg.bin.lumo, "src/cli.mjs");
  assert.equal(pkg.scripts["molt:check"], "node src/cli.mjs check examples/molt-pre/site.ztmf");
  assert.match(await read("package-lock.json"), /"license": "Apache-2.0"/);
});

test("MOLT pre 0.1 specification describes MOLT declarations and ZTMF components", async () => {
  const spec = await read("docs/spec/molt-pre-ztmf-v0.1.md");
  assert.match(spec, /molt 0\\.1/);
  assert.match(spec, /pre-form of the user's MOLT programming language/);
  assert.match(spec, /components = name/);
  assert.match(spec, /cont/);
  assert.match(spec, /not the complete or canonical MOLT language specification/);
});

test("new CLI, compiler and browser runtime are real source modules", async () => {
  for (const path of [
    "src/language/lexer.mjs",
    "src/language/parser.mjs",
    "src/language/codegen.mjs",
    "src/compiler/index.mjs",
    "src/cli.mjs",
    "src/runtime/browser.js"
  ]) {
    assert.equal(await exists(path), true, path);
  }
  assert.match(await read("src/compiler/index.mjs"), /export async function buildProject/);
  assert.match(await read("src/runtime/browser.js"), /export function createStore/);
  assert.match(await read("src/runtime/browser.js"), /data-molt-action/);
});

test("historical prototype remains isolated from the new runtime", async () => {
  const archive = await read("legacy/prototype/README.md");
  assert.match(archive, /historical inspection only/);
  assert.match(archive, /MUST NOT be imported/);
  for (const path of ["lumo.js", "lumo-bg.js", "lumo-theme.js"]) {
    assert.equal(await exists(path), false, path);
  }
});

test("MOLT pre example is complete", async () => {
  for (const path of [
    "examples/molt-pre/site.ztmf",
    "examples/molt-pre/styles.css",
    "examples/molt-pre/components/badge.js",
    "tests/molt-pre.test.mjs"
  ]) assert.equal(await exists(path), true, path);
});

test("Apache license text is present", async () => {
  const license = await read("LICENSE");
  assert.match(license, /Apache License/);
  assert.match(license, /Version 2\\.0, January 2004/);
  assert.match(license, /Grant of Patent License/);
  assert.match(license, /END OF TERMS AND CONDITIONS/);
});

import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const exists = async (path) => {
  try {
    await access(new URL(`../${path}`, import.meta.url));
    return true;
  } catch {
    return false;
  }
};

test("package metadata declares Apache-2.0 while remaining unpublished", async () => {
  const pkg = JSON.parse(await read("package.json"));
  assert.equal(pkg.name, "lumo-framework");
  assert.equal(pkg.license, "Apache-2.0");
  assert.equal(pkg.type, "module");
  assert.equal(pkg.private, true);
  assert.equal(pkg.engines.node, ">=22");
  assert.equal(typeof pkg.scripts.check, "string");
  assert.match(await read("package-lock.json"), /"license": "Apache-2.0"/);
});

test("ZTMF v1 has an explicit versioned root grammar and rejects legacy syntax", async () => {
  const spec = await read("docs/spec/ztmf-language-v1.md");
  assert.match(spec, /exact signature `ztmf 1`/);
  assert.match(spec, /SiteDocument/);
  assert.match(spec, /ExpressionNode/);
  assert.match(spec, /There is no adapter, fallback parser or implicit conversion/);
  assert.match(spec, /Raw HTML, `script` nodes/);
  assert.match(spec, /on\\.click\\.prevent/);
  assert.match(spec, /named single-segment parameters/);
});

test("compiler spec defines separate frontends and one normalized IR", async () => {
  const spec = await read("docs/spec/compiler-pipeline.md");
  assert.match(spec, /ZTMF v1 lexer, parser and semantic validator/);
  assert.match(spec, /Markdown parser/);
  assert.match(spec, /HTML5-compatible parser/);
  assert.match(spec, /normalized IR/);
  assert.match(spec, /same compiler core/);
  assert.match(spec, /previous successful output intact/);
});

test("browser runtime contract specifies state, events, routing and recovery", async () => {
  const spec = await read("docs/spec/browser-runtime-v1.md");
  assert.match(spec, /one application-wide reactive store/);
  assert.match(spec, /synchronous, deterministic and side-effect-free/);
  assert.match(spec, /Navigation transaction/);
  assert.match(spec, /history\.pushState/);
  assert.match(spec, /No `eval`, `Function`/);
});

test("declarative and JavaScript components share one versioned lifecycle", async () => {
  const spec = await read("docs/spec/component-contract-v1.md");
  assert.match(spec, /lumo\.component\/1/);
  assert.match(spec, /one contract/);
  assert.match(spec, /create\(context\)/);
  assert.match(spec, /AbortSignal/);
  assert.match(spec, /single root/);
  assert.match(spec, /reverse registration order/);
});

test("minimal examples cover site, page, declarative component and JavaScript modules", async () => {
  const files = [
    "examples/minimal-site/site.ztmf",
    "examples/minimal-site/pages/home.ztmf",
    "examples/minimal-site/components/counter.ztmf",
    "examples/minimal-site/actions.js",
    "examples/minimal-site/components/status-badge.js"
  ];
  for (const path of files) assert.equal(await exists(path), true, path);
});

test("historical prototype is isolated from the new runtime", async () => {
  const archive = await read("legacy/prototype/README.md");
  assert.match(archive, /historical inspection only/);
  assert.match(archive, /MUST NOT be imported/);
  assert.equal(await exists("lumo.js"), false);
  assert.equal(await exists("lumo-bg.js"), false);
  assert.equal(await exists("lumo-theme.js"), false);
  assert.equal(await exists("tests/legacy-contract.test.mjs"), true);
});

test("Apache license text is present", async () => {
  const license = await read("LICENSE");
  assert.match(license, /Apache License/);
  assert.match(license, /Version 2\.0, January 2004/);
  assert.match(license, /Grant of Patent License/);
  assert.match(license, /END OF TERMS AND CONDITIONS/);
});

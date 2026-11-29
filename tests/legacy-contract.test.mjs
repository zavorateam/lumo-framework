import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("bootstrap package remains private while the public API is being redesigned", async () => {
  const pkg = JSON.parse(await read("package.json"));

  assert.equal(pkg.name, "lumo-framework");
  assert.equal(pkg.private, true);
  assert.equal(pkg.license, "UNLICENSED");
  assert.equal(pkg.engines.node, ">=22");
  assert.equal(typeof pkg.scripts.check, "string");
});

test("legacy browser entrypoint retains the observed public API", async () => {
  const source = await read("lumo.js");

  assert.match(source, /window\.Lumo\s*=\s*\{/);
  assert.match(source, /load:\s*loadZtmf/);
  assert.match(source, /destroyBackgrounds:\s*destroyAllBackgroundInstances/);
  assert.match(source, /status\s*[,}]/);
});

test("legacy page lifecycle event remains observable", async () => {
  const source = await read("lumo.js");

  assert.match(source, /new CustomEvent\(['"]lumo:contentRendered['"]/);
  assert.match(source, /pageName:\s*meta\.title\s*\|\|\s*url/);
});

test("legacy main and blocky parsers are both still present", async () => {
  const source = await read("lumo.js");

  assert.match(source, /function processBody\(/);
  assert.match(source, /function parseBlocky\(/);
  assert.match(source, /parseBlocky\(bodyRaw\)/);
});

test("legacy background plugins keep their registration names", async () => {
  const expected = [
    ["bg/blob.js", "blob"],
    ["bg/cnprtcl.js", "cnprtcl"],
    ["bg/cubic.js", "cubic"]
  ];

  for (const [file, name] of expected) {
    const source = await read(file);
    assert.ok(
      source.includes(`window.LumoBackgrounds['${name}']`) ||
      source.includes(`window.LumoBackgrounds["${name}"]`),
      `${file} must register the legacy ${name} background`
    );
  }
});

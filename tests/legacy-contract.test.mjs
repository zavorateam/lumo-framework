import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const exists = async (path) => {
  try {
    await access(new URL(`../${path}`, import.meta.url));
    return true;
  } catch {
    return false;
  }
};

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("legacy prototype source exists only in the historical archive", async () => {
  const archived = [
    "legacy/prototype/lumo.js",
    "legacy/prototype/lumo-bg.js",
    "legacy/prototype/lumo-theme.js",
    "legacy/prototype/bg/blob.js",
    "legacy/prototype/bg/cnprtcl.js",
    "legacy/prototype/bg/cubic.js"
  ];
  const formerEntrypoints = [
    "lumo.js",
    "lumo-bg.js",
    "lumo-theme.js",
    "bg/blob.js",
    "bg/cnprtcl.js",
    "bg/cubic.js"
  ];

  for (const path of archived) assert.equal(await exists(path), true, path);
  for (const path of formerEntrypoints) assert.equal(await exists(path), false, path);
});

test("syntax checks never promote the historical prototype into the new runtime", async () => {
  const checker = await read("scripts/check-syntax.mjs");
  const readme = await read("README.md");
  assert.match(checker, /legacy\/prototype/);
  assert.match(readme, /not part of the new runtime/);
  assert.match(readme, /does not provide a legacy parser or syntax adapter/);
});

import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { buildSiteProject, parseSiteManifest } from "../src/compiler/site.mjs";

const page = (title, text) => [
  "<!DOCTYPE ztmf 1.0>",
  "meta {",
  '  title = "' + title + '"',
  '  lang = "en"',
  "}",
  "body {",
  "  cont {",
  "    <main><h1>" + text + "</h1></main>",
  "  }",
  "}"
].join("\\n");

test("site manifest parses canonical routes and navigation", () => {
  const site = parseSiteManifest([
    "<!DOCTYPE ztmf-site 1.0>",
    "site {",
    "  meta {",
    '    title = "Site"',
    '    lang = "en"',
    "  }",
    "  routes {",
    '    route "/" from "./pages/home.ztmf"',
    '    route "/about" from "./pages/about.ztmf"',
    "  }",
    "  navigation {",
    '    item "Home" to "/"',
    '    item "About" to "/about/"',
    "  }",
    "}"
  ].join("\\n"));
  assert.equal(site.format, "ztmf-site/1.0");
  assert.deepEqual(site.routes.map((route) => route.path), ["/", "/about/"]);
  assert.deepEqual(site.navigation.map((item) => item.path), ["/", "/about/"]);
});

test("site manifest rejects duplicate routes and unsafe source paths", () => {
  const prefix = "<!DOCTYPE ztmf-site 1.0>\\nsite {\\n routes {\\n";
  assert.throws(() => parseSiteManifest(prefix +
    ' route "/" from "./pages/a.ztmf"\\n route "/" from "./pages/b.ztmf"\\n }\\n}'), /Duplicate route/);
  assert.throws(() => parseSiteManifest(prefix +
    ' route "/x/" from "../outside.ztmf"\\n }\\n}'), /relative .ztmf/);
  assert.throws(() => parseSiteManifest(prefix +
    ' route "/../x/" from "./pages/a.ztmf"\\n }\\n}'), /traversal/);
});

test("site build emits independent static route directories and navigation", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "lumo-site-test-"));
  const out = path.join(root, "dist");
  await mkdir(path.join(root, "pages"));
  await writeFile(path.join(root, "pages", "home.ztmf"), page("Home", "Home route"));
  await writeFile(path.join(root, "pages", "about.ztmf"), page("About", "About route"));
  await writeFile(path.join(root, "site.ztmf"), [
    "<!DOCTYPE ztmf-site 1.0>",
    "site {",
    "  routes {",
    '    route "/" from "./pages/home.ztmf"',
    '    route "/about/" from "./pages/about.ztmf"',
    "  }",
    "  navigation {",
    '    item "Home" to "/"',
    '    item "About" to "/about/"',
    "  }",
    "}"
  ].join("\\n"));
  try {
    const result = await buildSiteProject({ entry: path.join(root, "site.ztmf"), outDir: out });
    assert.equal(result.site.routes.length, 2);
    const home = await readFile(path.join(out, "index.html"), "utf8");
    const about = await readFile(path.join(out, "about", "index.html"), "utf8");
    const manifest = JSON.parse(await readFile(path.join(out, "_lumo", "site-manifest.json"), "utf8"));
    assert.match(home, /Home route/);
    assert.match(about, /About route/);
    assert.match(home, /href="\\/about\\/"/);
    assert.match(about, /aria-current="page"/);
    assert.equal(manifest.routes.length, 2);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

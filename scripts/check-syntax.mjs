import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

const sourceFiles = [
  "src/language/lexer.mjs",
  "src/language/ast.mjs",
  "src/language/parser.mjs",
  "src/language/codegen.mjs",
  "src/compiler/index.mjs",
  "src/runtime/browser.js",
  "src/runtime/tasks.js",
  "src/cli.mjs",
  "legacy/prototype/lumo.js",
  "legacy/prototype/lumo-bg.js",
  "legacy/prototype/lumo-theme.js",
  "legacy/prototype/bg/blob.js",
  "legacy/prototype/bg/cnprtcl.js",
  "legacy/prototype/bg/cubic.js",
  "examples/molt-pre/components/badge.js",
  "examples/apps/timeline-editor/components/timeline-editor.js",
  "examples/apps/timeline/components/timeline-app.js",
  "examples/apps/kaleidoskopus/components/kaleidoskopus.js"
];

let failed = false;

for (const file of sourceFiles) {
  if (!existsSync(file)) {
    console.error("[syntax] missing expected source file: " + file);
    failed = true;
    continue;
  }

  const result = spawnSync(process.execPath, ["--check", file], {
    encoding: "utf8",
    maxBuffer: 1024 * 1024
  });

  if (result.error || result.status !== 0) {
    failed = true;
    console.error("[syntax] FAILED: " + file);
    if (result.error) console.error(result.error.message);
    if (result.stdout) process.stderr.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    continue;
  }

  console.log("[syntax] OK: " + file);
}

if (failed) process.exitCode = 1;

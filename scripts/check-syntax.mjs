import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

const sourceFiles = [
  "legacy/prototype/lumo.js",
  "legacy/prototype/lumo-bg.js",
  "legacy/prototype/lumo-theme.js",
  "legacy/prototype/bg/blob.js",
  "legacy/prototype/bg/cnprtcl.js",
  "legacy/prototype/bg/cubic.js"
];

let failed = false;

for (const file of sourceFiles) {
  if (!existsSync(file)) {
    console.error(`[legacy syntax] missing archived source file: ${file}`);
    failed = true;
    continue;
  }

  const result = spawnSync(process.execPath, ["--check", file], {
    encoding: "utf8",
    maxBuffer: 1024 * 1024
  });

  if (result.error || result.status !== 0) {
    failed = true;
    console.error(`[legacy syntax] FAILED: ${file}`);
    if (result.error) console.error(result.error.message);
    if (result.stdout) process.stderr.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    continue;
  }

  console.log(`[legacy syntax] OK: ${file}`);
}

if (failed) process.exitCode = 1;

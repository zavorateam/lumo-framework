import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

const sourceFiles = [
  "lumo.js",
  "lumo-bg.js",
  "lumo-theme.js",
  "bg/blob.js",
  "bg/cnprtcl.js",
  "bg/cubic.js"
];

let failed = false;

for (const file of sourceFiles) {
  if (!existsSync(file)) {
    console.error(`[syntax] missing expected source file: ${file}`);
    failed = true;
    continue;
  }

  const result = spawnSync(process.execPath, ["--check", file], {
    encoding: "utf8",
    maxBuffer: 1024 * 1024
  });

  if (result.error || result.status !== 0) {
    failed = true;
    console.error(`[syntax] FAILED: ${file}`);
    if (result.error) console.error(result.error.message);
    if (result.stdout) process.stderr.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    continue;
  }

  console.log(`[syntax] OK: ${file}`);
}

if (failed) process.exitCode = 1;

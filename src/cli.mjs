#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { buildProject, compileSource } from "./compiler/index.mjs";
import { buildSiteProject, parseSiteManifest } from "./compiler/site.mjs";

function usage() {
  process.stdout.write(
    "Lumo ZTMF 1.0 — MOLT source\n\n" +
    "Usage:\n" +
    "  lumo check <file.ztmf>\n" +
    "  lumo build <file.ztmf> [--out <directory>]\n" +
    "  lumo site check <site.ztmf>\n" +
    "  lumo site build <site.ztmf> [--out <directory>]\n\n" +
    "Commands:\n" +
    "  check   Parse and validate a ZTMF 1.0 page source\n" +
    "  build   Generate a static single-page browser output\n" +
    "  site    Validate or build a multi-route static site\n"
  );
}

function parseArgs(args) {
  const positional = [];
  let outDir = "dist";
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--out") {
      if (!args[i + 1]) throw new Error("--out requires a directory");
      outDir = args[++i];
    } else positional.push(args[i]);
  }
  return { positional, outDir };
}

async function main() {
  const [command, ...args] = process.argv.slice(2);
  if (!command || command === "help" || command === "--help" || command === "-h") {
    usage();
    return;
  }
  if (command === "site") {
    const [siteCommand, ...siteArgs] = args;
    const parsedSite = parseArgs(siteArgs);
    const siteEntry = parsedSite.positional[0];
    if (!siteEntry) throw new Error("Missing site manifest .ztmf file");
    if (siteCommand === "check") {
      const site = parseSiteManifest(await readFile(path.resolve(siteEntry), "utf8"));
      process.stdout.write("OK: " + path.resolve(siteEntry) +
        "\nFormat: " + site.format +
        "\nRoutes: " + site.routes.length +
        "\nNavigation items: " + site.navigation.length + "\n");
      return;
    }
    if (siteCommand === "build") {
      const result = await buildSiteProject({ entry: siteEntry, outDir: parsedSite.outDir });
      process.stdout.write("Built multi-route static site\\n");
      process.stdout.write("Entry: " + result.entry + "\n");
      process.stdout.write("Output: " + result.outDir + "\n");
      process.stdout.write("Routes: " + result.site.routes.map((route) => route.path).join(", ") + "\n");
      return;
    }
    throw new Error("Unknown site command: " + siteCommand);
  }

  const parsed = parseArgs(args);
  const entry = parsed.positional[0];
  if (!entry) throw new Error("Missing .ztmf source file");

  if (command === "check") {
    const source = await readFile(path.resolve(entry), "utf8");
    const result = compileSource(source);
    process.stdout.write(
      "OK: " + path.resolve(entry) +
      "\nFormat: " + result.ast.format + " " + result.ast.version +
      "\nState keys: " + Object.keys(result.manifest.state).join(", ") +
      "\nFunctions: " + result.ast.functions.length +
      "\nTasks: " + result.ast.tasks.length +
      "\nComponents: " + result.ast.body.components.map((x) => x.name).join(", ") +
      "\n"
    );
    return;
  }

  if (command === "build") {
    const result = await buildProject({ entry, outDir: parsed.outDir });
    process.stdout.write("Built static browser site\n");
    process.stdout.write("Entry: " + result.entry + "\n");
    process.stdout.write("Output: " + result.outDir + "\n");
    process.stdout.write("Format: " + result.manifest.format + "\n");
    process.stdout.write("Files: index.html, " + result.files.slice(1).join(", ") + "\n");
    return;
  }

  throw new Error("Unknown command: " + command);
}

main().catch((error) => {
  process.stderr.write("lumo: " + (error?.message || String(error)) + "\n");
  process.exitCode = 1;
});

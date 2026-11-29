import { createHash } from "node:crypto";
import { copyFile, mkdir, mkdtemp, readFile, realpath, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseZtmf } from "../language/parser.mjs";
import { emitFunctions, emitInitialState } from "../language/codegen.mjs";

const RUNTIME_SOURCE = fileURLToPath(new URL("../runtime/browser.js", import.meta.url));
const TASK_RUNTIME_SOURCE = fileURLToPath(new URL("../runtime/tasks.js", import.meta.url));

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function safeJson(value) {
  return JSON.stringify(value)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026")
    .replaceAll("\u2028", "\\u2028")
    .replaceAll("\u2029", "\\u2029");
}

function hash(value) {
  return createHash("sha256").update(value).digest("hex").slice(0, 12);
}

function safeAssetName(filePath, content) {
  const base = path.basename(filePath);
  const ext = path.extname(base);
  const stem = path.basename(base, ext).replace(/[^A-Za-z0-9._-]/g, "-") || "asset";
  return stem + "-" + hash(content) + ext;
}

function isInside(root, target) {
  const relative = path.relative(root, target);
  return relative !== "" && !relative.startsWith(".." + path.sep) && relative !== ".." && !path.isAbsolute(relative);
}

async function resolveLocalFile(projectRoot, sourceDir, relativePath) {
  if (typeof relativePath !== "string" || !relativePath.trim()) throw new Error("Empty local asset path");
  if (relativePath.includes("\0") || relativePath.includes("\\") ||
      path.isAbsolute(relativePath) || /^[A-Za-z][A-Za-z0-9+.-]*:/i.test(relativePath) ||
      relativePath.startsWith("//")) {
    throw new Error("Only project-relative local resource paths are accepted in ZTMF 1.0: " + relativePath);
  }
  const candidate = path.resolve(sourceDir, relativePath);
  const realRoot = await realpath(projectRoot);
  const realTarget = await realpath(candidate);
  if (!isInside(realRoot, realTarget)) throw new Error("Resource path escapes the project root: " + relativePath);
  const info = await stat(realTarget);
  if (!info.isFile()) throw new Error("Resource is not a file: " + relativePath);
  return realTarget;
}

function renderDocument(ast, manifest) {
  const title = ast.meta.title || "Lumo";
  const lang = ast.meta.lang || ast.meta.language || "en";
  const description = ast.meta.description
    ? '<meta name="description" content="' + escapeHtml(ast.meta.description) + '">'
    : "";
  const icon = manifest.icon
    ? '<link rel="icon" href="' + escapeHtml(manifest.icon) + '">'
    : "";
  const styles = (manifest.styles || []).map((href) =>
    '<link rel="stylesheet" href="' + escapeHtml(href) + '">'
  ).join("\n");
  const content = ast.body.html || "";
  return [
    "<!doctype html>",
    '<html lang="' + escapeHtml(lang) + '">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="generator" content="Lumo ZTMF 1.0">',
    description,
    "<title>" + escapeHtml(title) + "</title>",
    icon,
    styles,
    "</head>",
    "<body>",
    '<div data-molt-root data-molt-manifest="./_lumo/manifest.json">',
    content,
    "</div>",
    '<script type="module" src="./_lumo/runtime.js"></script>',
    "</body>",
    "</html>",
    ""
  ].filter((line) => line !== "").join("\n");
}

export function compileSource(source, options = {}) {
  const ast = parseZtmf(source);
  const state = emitInitialState(ast);
  const actions = emitFunctions(ast);
  const manifest = {
    format: "ztmf/1.0",
    compilerVersion: "0.1.0-pre",
    meta: ast.meta,
    state,
    functions: ast.functions.map((fn) => fn.name),
    tasks: ast.tasks.map((task) => task.name),
    actions: "./actions.mjs",
    components: ast.body.components.map((component) => ({
      name: component.name,
      propsSource: component.propsSource
    })),
    componentModules: {},
    backgroundModules: {},
    styles: [],
    icon: null
  };
  return {
    ast,
    manifest,
    actions,
    html: renderDocument(ast, manifest)
  };
}

export function validateStylesheet(css, sourcePath = "<stylesheet>") {
  if (typeof css !== "string") throw new TypeError("Stylesheet contents must be text");
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const decoded = withoutComments
    .replace(/\\([0-9a-f]{1,6})\s?/gi, (_, value) => String.fromCodePoint(parseInt(value, 16)))
    .replace(/\\(.)/g, "$1");
  if (/@import\b/i.test(decoded) || /\burl\s*\(/i.test(decoded) ||
      /\bexpression\s*\(/i.test(decoded) || /\bbehavior\s*:/i.test(decoded) ||
      /-moz-binding\s*:/i.test(decoded)) {
    throw new Error("External or indirect CSS resources are not supported; remove @import, url(), expression(), behavior and -moz-binding from " + sourcePath);
  }
  return true;
}

async function copyResource(projectRoot, sourceDir, sourcePath, outputRoot, outputName) {
  const input = await resolveLocalFile(projectRoot, sourceDir, sourcePath);
  const destination = path.join(outputRoot, outputName);
  await mkdir(path.dirname(destination), { recursive: true });
  await copyFile(input, destination);
  return "./" + outputName.split(path.sep).join("/");
}

async function buildIntoStage(ast, projectRoot, sourceDir, stage, compileResult) {
  const manifest = compileResult.manifest;
  const assets = [];
  if (typeof ast.meta.style === "string") {
    for (const raw of ast.meta.style.split(",").map((s) => s.trim()).filter(Boolean)) {
      const file = await resolveLocalFile(projectRoot, sourceDir, raw);
      const content = await readFile(file, "utf8");
      validateStylesheet(content, raw);
      const name = "assets/" + safeAssetName(file, content);
      const href = await copyResource(projectRoot, sourceDir, raw, stage, name);
      assets.push(href);
    }
  }
  manifest.styles = assets;
  if (typeof ast.meta.icon === "string" && ast.meta.icon.trim()) {
    const file = await resolveLocalFile(projectRoot, sourceDir, ast.meta.icon);
    const content = await readFile(file);
    manifest.icon = await copyResource(projectRoot, sourceDir, ast.meta.icon, stage, "assets/" + safeAssetName(file, content));
  }

  for (const imported of ast.imports) {
    if (imported.kind !== "component" || !imported.from) continue;
    if (path.extname(imported.from).toLowerCase() !== ".js" && path.extname(imported.from).toLowerCase() !== ".mjs") {
      throw new Error("ZTMF 1.0 JavaScript components must use .js or .mjs modules: " + imported.from);
    }
    const file = await resolveLocalFile(projectRoot, sourceDir, imported.from);
    const content = await readFile(file);
    const name = "components/" + imported.name + "-" + hash(content) + path.extname(file);
    await copyResource(projectRoot, sourceDir, imported.from, stage, "_lumo/" + name);
    manifest.componentModules[imported.name] = "./" + name;
  }

  const backgroundNames = ["blob", "cubic", "cnprtcl"];
  manifest.backgroundModules = {};
  for (const name of backgroundNames) {
    const source = path.join(path.dirname(RUNTIME_SOURCE), "backgrounds", name + ".js");
    const destination = path.join(stage, "_lumo", "backgrounds", name + ".js");
    await mkdir(path.dirname(destination), { recursive: true });
    await copyFile(source, destination);
    manifest.backgroundModules[name] = "./backgrounds/" + name + ".js";
  }

  await mkdir(path.join(stage, "_lumo"), { recursive: true });
  await writeFile(path.join(stage, "_lumo", "actions.mjs"), compileResult.actions, "utf8");
  await writeFile(path.join(stage, "_lumo", "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
  await copyFile(RUNTIME_SOURCE, path.join(stage, "_lumo", "runtime.js"));
  await copyFile(TASK_RUNTIME_SOURCE, path.join(stage, "_lumo", "tasks.js"));
  await writeFile(path.join(stage, "index.html"), renderDocument(ast, manifest), "utf8");
  return manifest;
}

export async function buildProject(options = {}) {
  const entry = path.resolve(options.entry || "site.ztmf");
  const outDir = path.resolve(options.outDir || "dist");
  const sourceDir = path.dirname(entry);
  const projectRoot = path.resolve(options.projectRoot || sourceDir);
  const source = await readFile(entry, "utf8");
  const compiled = compileSource(source);
  const parent = path.dirname(outDir);
  await mkdir(parent, { recursive: true });
  const stage = await mkdtemp(path.join(parent, ".lumo-stage-"));
  const backup = outDir + ".previous-" + process.pid;
  let movedOld = false;

  try {
    await buildIntoStage(compiled.ast, projectRoot, sourceDir, stage, compiled);
    await rm(backup, { recursive: true, force: true });
    try {
      await rename(outDir, backup);
      movedOld = true;
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    await rename(stage, outDir);
    if (movedOld) await rm(backup, { recursive: true, force: true });
    return {
      entry,
      outDir,
      manifest: compiled.manifest,
      files: ["index.html", "_lumo/manifest.json", "_lumo/actions.mjs", "_lumo/runtime.js", "_lumo/tasks.js", "_lumo/backgrounds/blob.js", "_lumo/backgrounds/cubic.js", "_lumo/backgrounds/cnprtcl.js"]
    };
  } catch (error) {
    if (movedOld) {
      try { await rename(backup, outDir); } catch { /* preserve original build if recovery also fails */ }
    }
    throw error;
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

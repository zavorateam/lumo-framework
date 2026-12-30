import { cp, mkdir, mkdtemp, readFile, realpath, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { buildProject } from "./index.mjs";

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function findBlock(source, name, required = true) {
  const pattern = new RegExp("(^|\\n)\\s*" + name + "\\s*\\{", "m");
  const match = pattern.exec(source);
  if (!match) {
    if (required) throw new Error("Missing site block: " + name);
    return { body: "", source };
  }
  const start = match.index + match[0].length;
  let depth = 1;
  let quote = null;
  let escaped = false;
  for (let i = start; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (escaped) { escaped = false; continue; }
      if (ch === "\\") { escaped = true; continue; }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) {
        return {
          body: source.slice(start, i),
          source: source.slice(0, match.index) + source.slice(i + 1)
        };
      }
    }
  }
  throw new Error("Unclosed site block: " + name);
}

function decodeString(value, context) {
  try {
    return JSON.parse('"' + value + '"');
  } catch {
    throw new Error("Invalid quoted string in " + context);
  }
}

function parseKeyValues(source, allowedKeys, context) {
  const result = Object.create(null);
  for (const rawLine of source.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const match = /^([A-Za-z][A-Za-z0-9_-]*)\s*=\s*"((?:\\.|[^"\\])*)"$/.exec(line);
    if (!match) throw new Error("Invalid declaration in " + context + ": " + line);
    const [, key, encoded] = match;
    if (!allowedKeys.includes(key)) throw new Error("Unsupported " + context + " key: " + key);
    if (Object.hasOwn(result, key)) throw new Error("Duplicate " + context + " key: " + key);
    result[key] = decodeString(encoded, context);
  }
  return result;
}

function normalizeRoute(input) {
  if (typeof input !== "string" || !input.startsWith("/") || input.includes("\\") ||
      input.includes("?") || input.includes("#") || input.includes("//")) {
    throw new Error("Invalid absolute route path: " + input);
  }
  let decoded;
  try {
    decoded = decodeURIComponent(input);
  } catch {
    throw new Error("Invalid percent-encoding in route: " + input);
  }
  const segments = decoded.split("/").filter(Boolean);
  if (segments.some((segment) => segment === "." || segment === ".." || segment.includes("\\"))) {
    throw new Error("Route path traversal is forbidden: " + input);
  }
  if (segments.some((segment) => /[\u0000-\u001f\u007f]/.test(segment))) {
    throw new Error("Control characters are forbidden in route paths");
  }
  return segments.length ? "/" + segments.join("/") + "/" : "/";
}

export function parseSiteManifest(source) {
  const header = "<!DOCTYPE ztmf-site 1.0>";
  if (typeof source !== "string" || !source.trimStart().startsWith(header)) {
    throw new Error('Expected exact site declaration "<!DOCTYPE ztmf-site 1.0>"');
  }
  const rest = source.trimStart().slice(header.length).trim();
  const siteMatch = /^site\s*\{/.exec(rest);
  if (!siteMatch) throw new Error("Expected site { ... } block");

  const siteOpen = siteMatch[0].length;
  let depth = 1;
  let quote = null;
  let escaped = false;
  let close = -1;
  for (let i = siteOpen; i < rest.length; i++) {
    const ch = rest[i];
    if (quote) {
      if (escaped) { escaped = false; continue; }
      if (ch === "\\") { escaped = true; continue; }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0) {
      close = i;
      break;
    }
  }
  if (close < 0 || rest.slice(close + 1).trim()) {
    throw new Error("Malformed or trailing site manifest content");
  }

  let inner = rest.slice(siteOpen, close);
  const meta = findBlock(inner, "meta", false);
  inner = meta.source;
  const routesBlock = findBlock(inner, "routes", true);
  inner = routesBlock.source;
  const navigationBlock = findBlock(inner, "navigation", false);
  inner = navigationBlock.source;
  if (inner.trim()) throw new Error("Unsupported content in site block");

  const metadata = parseKeyValues(meta.body, ["title", "lang", "base"], "site meta");
  const normalizedMeta = {
    title: metadata.title || "Lumo site",
    lang: metadata.lang || "en",
    base: metadata.base || "/"
  };
  if (normalizedMeta.base !== "/") {
    throw new Error('Only root deployment base "/" is currently supported');
  }
  if (!/^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/.test(normalizedMeta.lang)) {
    throw new Error("Invalid site language tag: " + normalizedMeta.lang);
  }

  const routes = [];
  const seenRoutes = new Set();
  for (const rawLine of routesBlock.body.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const match = /^route\s+"((?:\\.|[^"\\])*)"\s+from\s+"((?:\\.|[^"\\])*)"$/.exec(line);
    if (!match) throw new Error("Invalid route declaration: " + line);
    const route = normalizeRoute(decodeString(match[1], "route"));
    const file = decodeString(match[2], "route source");
    if (!file || path.isAbsolute(file) || /^[A-Za-z]:/.test(file) ||
        file.includes("\\") || file.split("/").includes("..") || !file.endsWith(".ztmf") ||
        /^(?:https?:|javascript:|data:|blob:)/i.test(file)) {
      throw new Error("Route source must be a relative .ztmf file: " + file);
    }
    if (seenRoutes.has(route)) throw new Error("Duplicate route: " + route);
    seenRoutes.add(route);
    routes.push({ path: route, file });
  }
  if (!routes.length) throw new Error("A site must declare at least one route");

  const navigation = [];
  const seenNavigation = new Set();
  for (const rawLine of navigationBlock.body.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const match = /^item\s+"((?:\\.|[^"\\])*)"\s+to\s+"((?:\\.|[^"\\])*)"$/.exec(line);
    if (!match) throw new Error("Invalid navigation declaration: " + line);
    const label = decodeString(match[1], "navigation label");
    const route = normalizeRoute(decodeString(match[2], "navigation route"));
    if (!label.trim()) throw new Error("Navigation label must not be empty");
    if (!seenRoutes.has(route)) throw new Error("Navigation points to an undeclared route: " + route);
    if (seenNavigation.has(route)) throw new Error("Duplicate navigation target: " + route);
    seenNavigation.add(route);
    navigation.push({ label, path: route });
  }

  return Object.freeze({
    format: "ztmf-site/1.0",
    meta: Object.freeze(normalizedMeta),
    routes: Object.freeze(routes.map((item) => Object.freeze(item))),
    navigation: Object.freeze(navigation.map((item) => Object.freeze(item)))
  });
}

function routeOutputPath(routePath) {
  const segments = routePath.split("/").filter(Boolean);
  return segments.length ? path.join(...segments, "index.html") : "index.html";
}

function isInside(root, target) {
  const relative = path.relative(root, target);
  return relative !== "" && relative !== ".." &&
    !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative);
}

async function resolveRouteSource(projectRoot, relativePath) {
  const candidate = path.resolve(projectRoot, relativePath);
  const [root, target] = await Promise.all([realpath(projectRoot), realpath(candidate)]);
  if (!isInside(root, target)) {
    throw new Error("Route source escapes project root: " + relativePath);
  }
  const info = await stat(target);
  if (!info.isFile()) throw new Error("Route source is not a file: " + relativePath);
  return target;
}

function navigationHtml(site, activeRoute) {
  if (!site.navigation.length) return "";
  const items = site.navigation.map((item) => {
    const current = item.path === activeRoute ? ' aria-current="page"' : "";
    return '<a href="' + escapeHtml(item.path) + '"' + current + ">" +
      escapeHtml(item.label) + "</a>";
  }).join("");
  return '<nav class="lumo-site-navigation" aria-label="Primary navigation">' +
    items + "</nav>" +
    "<style>.lumo-site-navigation{display:flex;flex-wrap:wrap;gap:.75rem;padding:1rem;position:relative;z-index:20}" +
    ".lumo-site-navigation a{color:inherit;text-decoration:none;padding:.35rem .65rem;border-radius:.5rem}" +
    ".lumo-site-navigation a[aria-current=page]{font-weight:700;text-decoration:underline}</style>";
}

async function injectNavigation(directory, site, route) {
  const target = path.join(directory, "index.html");
  const html = await readFile(target, "utf8");
  const nav = navigationHtml(site, route);
  if (nav && !html.includes('class="lumo-site-navigation"')) {
    if (!html.includes("<body>")) {
      throw new Error("Generated page has no body element for navigation");
    }
    await writeFile(target, html.replace("<body>", "<body>\n" + nav), "utf8");
  }
}

export async function buildSiteProject(options = {}) {
  const entry = path.resolve(options.entry || "site.ztmf");
  const outDir = path.resolve(options.outDir || "dist");
  const source = await readFile(entry, "utf8");
  const site = parseSiteManifest(source);
  const projectRoot = path.resolve(options.projectRoot || path.dirname(entry));
  const parent = path.dirname(outDir);
  await mkdir(parent, { recursive: true });
  const stage = await mkdtemp(path.join(parent, ".lumo-site-stage-"));
  const backup = outDir + ".previous-" + process.pid;
  let movedOld = false;

  try {
    for (const route of site.routes) {
      const sourceFile = await resolveRouteSource(projectRoot, route.file);
      const routeTemp = await mkdtemp(path.join(parent, ".lumo-site-route-"));
      const targetSegments = route.path.split("/").filter(Boolean);
      const routeDir = path.join(stage, ...targetSegments);
      try {
        await buildProject({ entry: sourceFile, outDir: routeTemp, projectRoot });
        await mkdir(routeDir, { recursive: true });
        await cp(routeTemp, routeDir, { recursive: true, force: true });
        await injectNavigation(routeDir, site, route.path);
      } finally {
        await rm(routeTemp, { recursive: true, force: true });
      }
    }

    const siteRecord = {
      format: site.format,
      meta: site.meta,
      routes: site.routes.map((route) => ({
        path: route.path,
        file: routeOutputPath(route.path)
      })),
      navigation: site.navigation
    };
    const siteManifestDir = path.join(stage, "_lumo");
    await mkdir(siteManifestDir, { recursive: true });
    await writeFile(
      path.join(siteManifestDir, "site-manifest.json"),
      JSON.stringify(siteRecord, null, 2) + "\n",
      "utf8"
    );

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
      site,
      files: site.routes.map((route) => routeOutputPath(route.path)).concat("_lumo/site-manifest.json")
    };
  } catch (error) {
    if (movedOld) {
      try { await rename(backup, outDir); } catch { /* preserve old output if recovery fails */ }
    }
    throw error;
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

const COMPONENT_API_VERSION = 1;

function clone(value) {
  return structuredClone(value);
}

function deepFreeze(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  for (const child of Object.values(value)) deepFreeze(child);
  return Object.freeze(value);
}

function emitDiagnostic(code, message, detail = {}) {
  document.dispatchEvent(new CustomEvent("molt:diagnostic", {
    detail: { code, message, ...detail }
  }));
}

function isPlainObject(value) {
  if (!value || typeof value !== "object") return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function safeValue(value, depth = 0) {
  if (depth > 32) throw new TypeError("State patch is too deeply nested");
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (Array.isArray(value)) return value.map((item) => safeValue(item, depth + 1));
  if (isPlainObject(value)) {
    const out = Object.create(null);
    for (const [key, item] of Object.entries(value)) {
      if (["__proto__", "prototype", "constructor"].includes(key)) {
        throw new TypeError("Forbidden state key: " + key);
      }
      out[key] = safeValue(item, depth + 1);
    }
    return out;
  }
  throw new TypeError("Only JSON-compatible state values are supported");
}

function parseProps(source) {
  const props = Object.create(null);
  if (!source) return props;
  const pairs = source.split(",");
  for (const pair of pairs) {
    const index = pair.indexOf(":");
    if (index < 1) continue;
    const key = pair.slice(0, index).trim();
    let value = pair.slice(index + 1).trim();
    if (!key || ["__proto__", "prototype", "constructor"].includes(key)) continue;
    if ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    } else if (value === "true" || value === "false") {
      value = value === "true";
    } else if (value === "null") {
      value = null;
    } else if (/^-?\d+(?:\.\d+)?$/.test(value)) {
      value = Number(value);
    }
    props[key] = value;
  }
  return props;
}

export function createStore(initialState, actions = {}) {
  const allowedKeys = new Set(Object.keys(initialState));
  let state = deepFreeze(safeValue(initialState));
  let version = 0;
  const listeners = new Set();

  const getSnapshot = () => state;
  const subscribe = (listener) => {
    if (typeof listener !== "function") throw new TypeError("Subscriber must be a function");
    listeners.add(listener);
    listener(state, version);
    let active = true;
    return () => {
      if (!active) return;
      active = false;
      listeners.delete(listener);
    };
  };

  const dispatch = (name, payload = null) => {
    const reducer = actions[name];
    if (typeof reducer !== "function") throw new Error("Unknown MOLT action: " + name);
    const snapshot = state;
    const safePayload = safeValue(payload);
    const patch = reducer(snapshot, safePayload, { version });
    if (patch && typeof patch.then === "function") {
      throw new TypeError("MOLT action reducers must be synchronous");
    }
    if (patch === null || patch === undefined) return version;
    if (!isPlainObject(patch)) throw new TypeError("MOLT action must return a plain object patch");
    const next = Object.create(null);
    for (const [key, value] of Object.entries(snapshot)) next[key] = value;
    for (const [key, value] of Object.entries(patch)) {
      if (!allowedKeys.has(key)) throw new TypeError("Action attempted to add undeclared state key: " + key);
      next[key] = safeValue(value);
    }
    state = deepFreeze(next);
    version++;
    for (const listener of [...listeners]) {
      try { listener(state, version); }
      catch (error) { emitDiagnostic("MOLT_SUBSCRIBER", error.message); }
    }
    return version;
  };

  return Object.freeze({ getSnapshot, subscribe, dispatch });
}

function resolvePath(root, path) {
  const parts = path.split(".");
  let value = root;
  for (const part of parts) {
    if (!part || ["__proto__", "prototype", "constructor"].includes(part)) return undefined;
    value = value?.[part];
  }
  return value;
}

function normalizeBaseUrl(path) {
  const url = new URL(path || "/", location.href);
  if (url.origin !== location.origin) throw new TypeError("MOLT navigation is same-origin only");
  return url;
}

export async function start(options = {}) {
  const root = options.root || document.querySelector("[data-molt-root]");
  if (!(root instanceof Element)) throw new TypeError("MOLT application root was not found");

  const manifestUrl = normalizeBaseUrl(options.manifestUrl || root.dataset.moltManifest || "/_lumo/manifest.json");
  const response = await fetch(manifestUrl, { credentials: "same-origin", cache: "no-cache" });
  if (!response.ok) throw new Error("Unable to load MOLT manifest: " + response.status);
  const manifest = await response.json();
  if (manifest.format !== "molt-pre/0.1") throw new Error("Unsupported MOLT manifest format");

  const actionsUrl = new URL(manifest.actions, manifestUrl);
  if (actionsUrl.origin !== location.origin) throw new Error("MOLT actions must be same-origin");
  const actionModule = await import(actionsUrl.href);
  const store = createStore(manifest.state || {}, actionModule);
  const abort = new AbortController();
  const componentInstances = [];
  let destroyed = false;

  const renderBindings = (snapshot) => {
    for (const element of root.querySelectorAll("[data-molt-state]")) {
      const value = resolvePath(snapshot, element.getAttribute("data-molt-state"));
      if (value !== undefined) element.textContent = value === null ? "" : String(value);
    }
  };
  const unsubscribe = store.subscribe(renderBindings);

  const handleAction = (event) => {
    const element = event.target instanceof Element
      ? event.target.closest("[data-molt-action]")
      : null;
    if (!element || !root.contains(element)) return;
    if (event.type !== (element.dataset.moltEvent || "click")) return;
    const action = element.dataset.moltAction;
    let payload = null;
    if (element.dataset.moltPayload) {
      try { payload = JSON.parse(element.dataset.moltPayload); }
      catch (error) {
        emitDiagnostic("MOLT_ACTION_PAYLOAD", "Invalid JSON action payload", { error: error.message });
        return;
      }
    }
    try {
      store.dispatch(action, payload);
      element.dispatchEvent(new CustomEvent("molt:action", { bubbles: true, detail: { action } }));
    } catch (error) {
      emitDiagnostic("MOLT_ACTION", error.message, { action });
    }
  };
  root.addEventListener("click", handleAction, { signal: abort.signal });
  root.addEventListener("change", handleAction, { signal: abort.signal });
  root.addEventListener("submit", (event) => {
    const target = event.target;
    if (target instanceof Element && target.matches("[data-molt-action][data-molt-event='submit']")) {
      event.preventDefault();
      handleAction(event);
    }
  }, { signal: abort.signal });

  const contextFor = (props, controller, instance) => ({
    props: deepFreeze(safeValue(props)),
    store: Object.freeze({ getSnapshot: store.getSnapshot, subscribe: store.subscribe }),
    dispatch: store.dispatch,
    signal: controller.signal,
    emit(name, detail) {
      if (!/^[A-Za-z][A-Za-z0-9:_-]*$/.test(name)) throw new TypeError("Invalid component event name");
      instance.root.dispatchEvent(new CustomEvent("molt:" + name, { bubbles: true, detail: safeValue(detail) }));
    },
    onCleanup(callback) {
      if (typeof callback !== "function") throw new TypeError("Cleanup must be a function");
      instance.cleanups.push(callback);
    },
    slots: Object.freeze({
      default: Object.freeze({
        mount(target) {
          if (!(target instanceof Element) || !(target === instance.root || instance.root.contains(target))) {
            throw new TypeError("Slot target must belong to the component root");
          }
        }
      })
    })
  });

  async function mountComponents() {
    for (const definition of manifest.components || []) {
      if (definition.name === "bg") {
        const node = document.createElement("div");
        node.dataset.moltBuiltin = "bg";
        node.setAttribute("aria-hidden", "true");
        node.style.cssText = "position:fixed;inset:0;z-index:-1;pointer-events:none;";
        const props = parseProps(definition.propsSource);
        if (typeof props.color === "string") node.style.background = props.color;
        if (typeof props.background === "string") node.style.background = props.background;
        document.body.prepend(node);
        componentInstances.push({ root: node, destroy: () => node.remove(), cleanups: [] });
        continue;
      }

      if (definition.name === "theme") {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "molt-theme-toggle";
        button.textContent = "Theme";
        button.setAttribute("aria-label", "Toggle colour theme");
        const initialTheme = document.documentElement.dataset.theme || "light";
        document.documentElement.dataset.theme = initialTheme;
        const toggle = () => {
          document.documentElement.dataset.theme =
            document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        };
        button.addEventListener("click", toggle, { signal: abort.signal });
        document.body.append(button);
        componentInstances.push({ root: button, destroy: () => button.remove(), cleanups: [] });
        continue;
      }

      if (definition.name === "back") {
        const button = document.createElement("button");
        const parts = (definition.propsSource || "").split(",").map((part) => part.trim());
        const rawTarget = parts.at(-1) || "/";
        const target = rawTarget.replace(/^["']|["']$/g, "");
        const position = parts[0] || "bottom-left";
        button.type = "button";
        button.className = "molt-back-button";
        button.textContent = "Back";
        button.style.position = "fixed";
        button.style.zIndex = "10";
        if (position.includes("top")) button.style.top = "1rem";
        else button.style.bottom = "1rem";
        if (position.includes("right")) button.style.right = "1rem";
        else button.style.left = "1rem";
        button.addEventListener("click", () => {
          if (history.length > 1) history.back();
          else location.assign(target);
        }, { signal: abort.signal });
        document.body.append(button);
        componentInstances.push({ root: button, destroy: () => button.remove(), cleanups: [] });
        continue;
      }

      const moduleUrl = manifest.componentModules?.[definition.name];
      if (!moduleUrl) {
        emitDiagnostic("MOLT_COMPONENT_MISSING", "Component is not imported: " + definition.name);
        continue;
      }
      try {
        const module = await import(new URL(moduleUrl, manifestUrl).href);
        const descriptor = module.default;
        if (!descriptor || descriptor.apiVersion !== COMPONENT_API_VERSION || typeof descriptor.create !== "function") {
          throw new TypeError("Component descriptor must implement lumo.component/1");
        }
        const controller = new AbortController();
        const holder = { root: null, cleanups: [], destroy: null };
        const props = parseProps(definition.propsSource);
        const context = contextFor(props, controller, holder);
        const instance = descriptor.create(context);
        if (!instance || !(instance.root instanceof Element)) throw new TypeError("Component must return an Element root");
        holder.root = instance.root;
        holder.destroy = instance.destroy;
        const mountPoint = [...root.querySelectorAll("[data-molt-component]")].find(
          (element) => element.getAttribute("data-molt-component") === definition.name
        );
        if (mountPoint) mountPoint.append(instance.root);
        else document.body.append(instance.root);
        try {
          if (typeof instance.connected === "function") instance.connected();
        } catch (error) {
          controller.abort();
          instance.root.remove();
          throw error;
        }
        holder.destroy = async () => {
          if (controller.signal.aborted) return;
          controller.abort();
          try { if (typeof instance.destroy === "function") instance.destroy(); }
          catch (error) { emitDiagnostic("MOLT_COMPONENT_DESTROY", error.message); }
          for (const cleanup of holder.cleanups.reverse()) {
            try { cleanup(); } catch (error) { emitDiagnostic("MOLT_COMPONENT_CLEANUP", error.message); }
          }
          instance.root.remove();
        };
        componentInstances.push(holder);
      } catch (error) {
        emitDiagnostic("MOLT_COMPONENT", error.message, { component: definition.name });
      }
    }
  }

  await mountComponents();
  document.dispatchEvent(new CustomEvent("molt:ready", { detail: { version: manifest.compilerVersion } }));

  const app = Object.freeze({
    getSnapshot: store.getSnapshot,
    subscribe: store.subscribe,
    dispatch: store.dispatch,
    async destroy() {
      if (destroyed) return;
      destroyed = true;
      abort.abort();
      unsubscribe();
      for (const instance of componentInstances.reverse()) {
        try { await instance.destroy?.(); } catch (error) { emitDiagnostic("MOLT_DESTROY", error.message); }
      }
    }
  });
  return app;
}

if (typeof document !== "undefined") {
  const boot = () => start().catch((error) => emitDiagnostic("MOLT_BOOT", error.message));
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
}

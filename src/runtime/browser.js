import { createTaskRuntime } from "./tasks.js";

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

function componentValue(value, depth = 0) {
  if (depth > 32) throw new TypeError("Component props are too deeply nested");
  if (value === null || typeof value === "string" || typeof value === "boolean" || typeof value === "function") return value;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (Array.isArray(value)) return value.map((item) => componentValue(item, depth + 1));
  if (isPlainObject(value)) {
    const out = Object.create(null);
    for (const [key, item] of Object.entries(value)) {
      if (["__proto__", "prototype", "constructor"].includes(key)) throw new TypeError("Forbidden component prop: " + key);
      out[key] = componentValue(item, depth + 1);
    }
    return out;
  }
  throw new TypeError("Component props must be primitives, functions, arrays or plain objects");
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

export function createStore(initialState, actions = {}, options = {}) {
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
    const context = typeof options.getContext === "function" ? options.getContext(version) : { version };
    const patch = reducer(snapshot, safePayload, { version, ...context });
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
  if (manifest.format !== "ztmf/1.0") throw new Error("Unsupported ZTMF manifest format");

  const actionsUrl = new URL(manifest.actions, manifestUrl);
  if (actionsUrl.origin !== location.origin) throw new Error("MOLT actions must be same-origin");
  const actionModule = await import(actionsUrl.href);
  const taskRuntime = createTaskRuntime(
    actionModule,
    manifest.tasks || [],
    manifest.functions || [],
    options.tasks || {}
  );
  const runtimeApi = Object.freeze({
    invoke: taskRuntime.invoke,
    startTask: taskRuntime.startTask,
    runTask: taskRuntime.runTask,
    stopTask: taskRuntime.stopTask,
    stopAll: taskRuntime.stopAll,
    configureScheduler: taskRuntime.configureScheduler,
    get activeTasks() { return taskRuntime.activeTasks; },
    scheduler: taskRuntime.scheduler
  });
  const reducers = Object.fromEntries((manifest.functions || []).map((name) => [name, actionModule[name]]));
  const store = createStore(manifest.state || {}, reducers, {
    getContext: (version) => ({ runtime: runtimeApi, version })
  });
  const abort = new AbortController();
  const componentInstances = [];
  let destroyed = false;

  const renderBindings = (snapshot) => {
    for (const element of root.querySelectorAll("[data-molt-state]")) {
      const value = resolvePath(snapshot, element.getAttribute("data-molt-state"));
      if (value !== undefined) element.textContent = value === null ? "" : String(value);
    }
  };
  let componentsReady = false;
  const unsubscribe = store.subscribe((snapshot) => {
    renderBindings(snapshot);
    if (componentsReady) updateMountedComponents(snapshot);
  });

  const resolveComponentProps = (name, snapshot) => {
    const all = typeof actionModule.__moltResolveComponentProps === "function"
      ? actionModule.__moltResolveComponentProps(snapshot, { runtime: runtimeApi })
      : {};
    return componentValue(all?.[name] || {});
  };

  function updateMountedComponents(snapshot) {
    for (const instance of componentInstances) {
      try {
        instance.updateProps?.(resolveComponentProps(instance.name, snapshot), snapshot);
      } catch (error) {
        emitDiagnostic("MOLT_COMPONENT_UPDATE", error.message, { component: instance.name });
      }
    }
  }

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

  const contextFor = (initialProps, controller, instance) => {
    let currentProps = deepFreeze(componentValue(initialProps));
    const context = {
      get props() { return currentProps; },
      get state() { return store.getSnapshot(); },
      store: Object.freeze({ getSnapshot: store.getSnapshot, subscribe: store.subscribe }),
      dispatch: store.dispatch,
      runtime: runtimeApi,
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
    };
    return {
      context,
      setProps(nextProps) { currentProps = deepFreeze(componentValue(nextProps)); }
    };
  };
  async function mountComponents() {
    for (const definition of manifest.components || []) {
      if (definition.name === "bg") {
        const props = resolveComponentProps(definition.name, store.getSnapshot());
        const effect = typeof props.effect === "string" ? props.effect : null;
        const node = document.createElement(effect ? "canvas" : "div");
        node.dataset.moltBuiltin = "bg";
        node.setAttribute("aria-hidden", "true");
        node.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;";
        const apply = (nextProps) => {
          node.style.background = typeof nextProps.color === "string" ? nextProps.color :
            typeof nextProps.background === "string" ? nextProps.background : "";
        };
        apply(props);
        document.body.prepend(node);

        if (effect) {
          const modulePath = manifest.backgroundModules?.[effect];
          if (!modulePath || !/^[a-z][a-z0-9_-]*$/.test(effect)) {
            node.remove();
            emitDiagnostic("MOLT_BACKGROUND_MISSING", "Background effect is not packaged: " + effect);
            continue;
          }
          try {
            const moduleUrl = new URL(modulePath, manifestUrl);
            if (moduleUrl.origin !== location.origin) {
              throw new TypeError("Background modules must be same-origin");
            }
            await import(moduleUrl.href);
            const Background = window.LumoBackgrounds?.[effect];
            if (typeof Background !== "function") {
              throw new TypeError("Packaged background did not register: " + effect);
            }
            const instance = new Background(node, props.options || {});
            componentInstances.push({
              name: definition.name,
              root: node,
              updateProps: apply,
              destroy: async () => {
                await instance.destroy?.();
                node.remove();
              },
              cleanups: []
            });
          } catch (error) {
            node.remove();
            emitDiagnostic("MOLT_BACKGROUND_LOAD", error.message, { effect });
          }
        } else {
          componentInstances.push({
            name: definition.name,
            root: node,
            updateProps: apply,
            destroy: () => node.remove(),
            cleanups: []
          });
        }
        continue;
      }

      if (definition.name === "theme") {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "molt-theme-toggle";
        button.textContent = "Theme";
        button.setAttribute("aria-label", "Toggle colour theme");
        const applyPosition = (props) => {
          const position = typeof props.position === "string" ? props.position : "bottom-right";
          button.style.position = "fixed";
          button.style.top = position.includes("top") ? "1rem" : "auto";
          button.style.bottom = position.includes("top") ? "auto" : "1rem";
          button.style.right = position.includes("right") ? "1rem" : "auto";
          button.style.left = position.includes("right") ? "auto" : "1rem";
        };
        applyPosition(resolveComponentProps(definition.name, store.getSnapshot()));
        const applyTheme = (requestedTheme) => {
          const theme = requestedTheme === "dark" ? "dark" : "light";
          document.documentElement.dataset.theme = theme;
          document.documentElement.classList.toggle("lumo-dark", theme === "dark");
          document.documentElement.classList.toggle("dark-mode", theme === "dark");
          if (document.body) {
            document.body.dataset.theme = theme;
            document.body.classList.toggle("dark-mode", theme === "dark");
          }
        };
        const initialTheme = document.documentElement.dataset.theme || "light";
        applyTheme(initialTheme);
        const toggle = () => {
          applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
        };
        button.addEventListener("click", toggle, { signal: abort.signal });
        document.body.append(button);
        componentInstances.push({ name: definition.name, root: button, updateProps: applyPosition, destroy: () => button.remove(), cleanups: [] });
        continue;
      }

      if (definition.name === "back") {
        const button = document.createElement("button");
        let target = "/";
        const applyBackProps = (props) => {
          target = typeof props.target === "string" ? props.target : "/";
          const position = typeof props.position === "string" ? props.position : "bottom-left";
          button.style.position = "fixed";
          button.style.top = position.includes("top") ? "1rem" : "auto";
          button.style.bottom = position.includes("top") ? "auto" : "1rem";
          button.style.right = position.includes("right") ? "1rem" : "auto";
          button.style.left = position.includes("right") ? "auto" : "1rem";
        };
        button.type = "button";
        button.className = "molt-back-button";
        button.textContent = "Back";
        button.style.position = "fixed";
        button.style.zIndex = "10";
        applyBackProps(resolveComponentProps(definition.name, store.getSnapshot()));
        button.addEventListener("click", () => {
          let resolvedTarget;
          try { resolvedTarget = normalizeBaseUrl(target); }
          catch (error) { emitDiagnostic("MOLT_NAVIGATION", error.message, { target }); return; }
          if (history.length > 1) history.back();
          else location.assign(resolvedTarget.href);
        }, { signal: abort.signal });
        document.body.append(button);
        componentInstances.push({ name: definition.name, root: button, updateProps: applyBackProps, destroy: () => button.remove(), cleanups: [] });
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
        const holder = { name: definition.name, root: null, cleanups: [], destroy: null };
        const initialProps = resolveComponentProps(definition.name, store.getSnapshot());
        const contextual = contextFor(initialProps, controller, holder);
        const context = contextual.context;
        const instance = descriptor.create(context);
        holder.updateProps = (nextProps) => {
          contextual.setProps(nextProps);
          if (typeof instance.update === "function") instance.update(context.props, context);
        };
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
  componentsReady = true;
  updateMountedComponents(store.getSnapshot());

  const app = Object.freeze({
    getSnapshot: store.getSnapshot,
    subscribe: store.subscribe,
    dispatch: store.dispatch,
    runtime: runtimeApi,
    async destroy() {
      if (destroyed) return;
      destroyed = true;
      abort.abort();
      taskRuntime.destroy();
      unsubscribe();
      for (const instance of componentInstances.reverse()) {
        try { await instance.destroy?.(); } catch (error) { emitDiagnostic("MOLT_DESTROY", error.message); }
      }
    }
  });
  document.dispatchEvent(new CustomEvent("molt:ready", {
    detail: { version: manifest.compilerVersion, app, runtime: runtimeApi }
  }));
  return app;
}

if (typeof document !== "undefined") {
  const boot = () => start().catch((error) => emitDiagnostic("MOLT_BOOT", error.message));
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
}

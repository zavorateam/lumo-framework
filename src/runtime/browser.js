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

export function resolveManifestAsset(reference, manifestUrl, expectedOrigin, allowedPrefix) {
  if (typeof reference !== "string" || typeof allowedPrefix !== "string" ||
      !(allowedPrefix.endsWith("/") ? reference.startsWith(allowedPrefix) : reference === allowedPrefix) || reference.includes("\\") ||
      /[\u0000-\u001f\u007f]/.test(reference)) {
    throw new TypeError("Manifest resource does not match its allowed relative path");
  }
  const segments = reference.slice(2).split("/");
  for (const segment of segments) {
    let decoded;
    try { decoded = decodeURIComponent(segment); }
    catch { throw new TypeError("Manifest resource has invalid percent encoding"); }
    if (!decoded || decoded === "." || decoded === ".." ||
        decoded.includes("/") || decoded.includes("\\") ||
        /[\u0000-\u001f\u007f]/.test(decoded)) {
      throw new TypeError("Manifest resource contains an invalid path segment");
    }
  }
  const manifestBase = new URL("./", manifestUrl);
  const resolved = new URL(reference, manifestUrl);
  if (resolved.origin !== expectedOrigin || resolved.protocol !== manifestBase.protocol ||
      !resolved.pathname.startsWith(manifestBase.pathname) || resolved.search || resolved.hash) {
    throw new TypeError("Manifest resource escapes the same-origin build directory");
  }
  return resolved;
}

const COMPONENT_PROP_TYPES = new Set(["string", "number", "boolean", "object", "array", "null"]);
const VOID_HTML_ELEMENTS = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input", "link",
  "meta", "param", "source", "track", "wbr"
]);

function matchesComponentType(value, type) {
  if (type === "null") return value === null;
  if (type === "string") return typeof value === "string";
  if (type === "number") return typeof value === "number" && Number.isFinite(value);
  if (type === "boolean") return typeof value === "boolean";
  if (type === "array") return Array.isArray(value);
  if (type === "object") return isPlainObject(value);
  return false;
}

function validateComponentDescriptor(descriptor) {
  if (!isPlainObject(descriptor) || descriptor.apiVersion !== COMPONENT_API_VERSION ||
      typeof descriptor.create !== "function") {
    throw new TypeError("Component descriptor must implement lumo.component/1");
  }
  if (typeof descriptor.root !== "string" || !/^[a-z][a-z0-9-]*$/.test(descriptor.root) ||
      VOID_HTML_ELEMENTS.has(descriptor.root)) {
    throw new TypeError("Component descriptor must declare one permitted HTML root");
  }
  if (!isPlainObject(descriptor.props)) throw new TypeError("Component descriptor must declare a props schema");
  if (descriptor.events !== undefined && !isPlainObject(descriptor.events)) {
    throw new TypeError("Component events must be a plain object");
  }
  for (const [name, schema] of Object.entries(descriptor.props)) {
    if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(name) || !isPlainObject(schema) ||
        !COMPONENT_PROP_TYPES.has(schema.type)) {
      throw new TypeError("Invalid component prop schema: " + name);
    }
    if (schema.required !== undefined && typeof schema.required !== "boolean") {
      throw new TypeError("Invalid required flag for component prop: " + name);
    }
    if (Object.hasOwn(schema, "default")) {
      if (schema.required === true || !matchesComponentType(schema.default, schema.type)) {
        throw new TypeError("Invalid default for component prop: " + name);
      }
      safeValue(schema.default);
    }
  }
  for (const [name, type] of Object.entries(descriptor.events || {})) {
    if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(name) || !COMPONENT_PROP_TYPES.has(type)) {
      throw new TypeError("Invalid component event schema: " + name);
    }
  }
  return descriptor;
}

function validateComponentProps(value, schema) {
  if (!isPlainObject(value)) throw new TypeError("Component props must be a plain object");
  const result = Object.create(null);
  for (const key of Object.keys(value)) {
    if (!Object.hasOwn(schema, key)) throw new TypeError("Unknown component prop: " + key);
  }
  for (const [name, spec] of Object.entries(schema)) {
    if (Object.hasOwn(value, name)) {
      if (!matchesComponentType(value[name], spec.type)) {
        throw new TypeError("Invalid value for component prop: " + name);
      }
      result[name] = safeValue(value[name]);
    } else if (Object.hasOwn(spec, "default")) {
      result[name] = safeValue(spec.default);
    } else if (spec.required) {
      throw new TypeError("Missing required component prop: " + name);
    }
  }
  return deepFreeze(result);
}

async function destroyComponentRecord(record) {
  if (record.destroyed) return;
  record.destroyed = true;
  record.controller?.abort();
  try {
    if (typeof record.instance?.destroy === "function") await record.instance.destroy();
  } catch (error) {
    emitDiagnostic("MOLT_COMPONENT_DESTROY", error.message, { component: record.name });
  }
  for (const cleanup of [...(record.cleanups || [])].reverse()) {
    try { await cleanup(); }
    catch (error) { emitDiagnostic("MOLT_COMPONENT_CLEANUP", error.message, { component: record.name }); }
  }
  record.cleanups = [];
  record.root?.remove();
}

export async function start(options = {}) {
  const root = options.root || document.querySelector("[data-molt-root]");
  if (!(root instanceof Element)) throw new TypeError("MOLT application root was not found");

  const manifestUrl = normalizeBaseUrl(options.manifestUrl || root.dataset.moltManifest || "/_lumo/manifest.json");
  const response = await fetch(manifestUrl, { credentials: "same-origin", cache: "no-cache" });
  if (!response.ok) throw new Error("Unable to load MOLT manifest: " + response.status);
  const manifest = await response.json();
  if (manifest.format !== "ztmf/1.0") throw new Error("Unsupported ZTMF manifest format");

  const actionsUrl = resolveManifestAsset(manifest.actions, manifestUrl, location.origin, "./actions.mjs");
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
    for (const instance of [...componentInstances]) {
      if (instance.destroyed) continue;
      try {
        instance.updateProps?.(resolveComponentProps(instance.name, snapshot), snapshot);
      } catch (error) {
        emitDiagnostic("MOLT_COMPONENT_UPDATE", error.message, { component: instance.name });
        void destroyComponentRecord(instance);
        const placeholder = document.createElement("span");
        placeholder.className = "lumo-component-error";
        placeholder.setAttribute("role", "alert");
        placeholder.textContent = "Component unavailable";
        (instance.mountPoint || document.body).append(placeholder);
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

  const contextFor = (initialProps, controller, instance, descriptor) => {
    let currentProps = validateComponentProps(initialProps, descriptor.props);
    let slotMounted = false;
    const context = {
      get props() { return currentProps; },
      get state() { return store.getSnapshot(); },
      store: Object.freeze({ getSnapshot: store.getSnapshot, subscribe: store.subscribe }),
      dispatch: store.dispatch,
      runtime: runtimeApi,
      signal: controller.signal,
      emit(name, detail) {
        const type = descriptor.events?.[name];
        if (!type) throw new TypeError("Undeclared component event: " + name);
        const safeDetail = safeValue(detail);
        if (!matchesComponentType(safeDetail, type)) {
          throw new TypeError("Invalid payload for component event: " + name);
        }
        instance.root.dispatchEvent(new CustomEvent("molt:" + name, { bubbles: true, detail: safeDetail }));
      },
      onCleanup(callback) {
        if (instance.destroyed) throw new Error("Cannot register cleanup after component destruction");
        if (typeof callback !== "function") throw new TypeError("Cleanup must be a function");
        instance.cleanups.push(callback);
      },
      slots: Object.freeze({
        default: Object.freeze({
          mount(target) {
            if (slotMounted) throw new TypeError("Default slot may only be mounted once");
            if (!(target instanceof Element) || !(target === instance.root || instance.root?.contains(target))) {
              throw new TypeError("Slot target must belong to the component root");
            }
            slotMounted = true;
          }
        })
      })
    };
    return {
      context,
      setProps(nextProps) {
        const previousProps = currentProps;
        currentProps = validateComponentProps(nextProps, descriptor.props);
        return previousProps;
      }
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

        if (!effect) {
          componentInstances.push({
            name: definition.name, root: node, updateProps: apply,
            destroy: () => node.remove(), cleanups: []
          });
          continue;
        }

        const allowed = new Set(["blob", "cubic", "cnprtcl"]);
        const modulePath = manifest.backgroundModules?.[effect];
        if (!allowed.has(effect) || !modulePath) {
          node.remove();
          emitDiagnostic("MOLT_BACKGROUND_MISSING", "Background effect is not packaged: " + effect);
          continue;
        }

        const controller = new AbortController();
        const holder = {
          name: definition.name, root: node, controller, cleanups: [],
          destroyed: false, instance: null, destroy: null, updateProps: null
        };
        try {
          const moduleUrl = resolveManifestAsset(modulePath, manifestUrl, location.origin, "./backgrounds/");
          const module = await import(moduleUrl.href);
          const descriptor = module.default;
          if (!descriptor || descriptor.apiVersion !== 1 || typeof descriptor.create !== "function") {
            throw new TypeError("Background module must export a versioned descriptor");
          }
          const instance = descriptor.create({
            root: node, props: deepFreeze(componentValue(props)), signal: controller.signal
          });
          if (!instance || typeof instance.then === "function" ||
              instance.root !== node || typeof instance.destroy !== "function") {
            throw new TypeError("Background create() must synchronously return its owned canvas and destroy()");
          }
          holder.instance = instance;
          let previousProps = deepFreeze(componentValue(props));
          holder.updateProps = (nextProps) => {
            apply(nextProps);
            if (typeof instance.update === "function") {
              const next = deepFreeze(componentValue(nextProps));
              const result = instance.update({ props: next, previousProps }, {
                root: node, signal: controller.signal
              });
              if (result && typeof result.then === "function") {
                throw new TypeError("Background update() must be synchronous");
              }
              previousProps = next;
            }
          };
          holder.destroy = () => destroyComponentRecord(holder);
          componentInstances.push(holder);
        } catch (error) {
          await destroyComponentRecord(holder);
          emitDiagnostic("MOLT_BACKGROUND_LOAD", error.message, { effect });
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

      const modulePath = manifest.componentModules?.[definition.name];
      if (!modulePath) {
        emitDiagnostic("MOLT_COMPONENT_MISSING", "Component is not imported: " + definition.name);
        continue;
      }
      const mountPoint = [...root.querySelectorAll("[data-molt-component]")].find(
        (element) => element.getAttribute("data-molt-component") === definition.name
      );
      const controller = new AbortController();
      const holder = {
        name: definition.name, root: null, mountPoint: mountPoint || null,
        cleanups: [], controller, instance: null, destroyed: false,
        destroy: null, updateProps: null
      };
      try {
        const moduleUrl = resolveManifestAsset(modulePath, manifestUrl, location.origin, "./components/");
        const module = await import(moduleUrl.href);
        const descriptor = validateComponentDescriptor(module.default);
        const initialProps = resolveComponentProps(definition.name, store.getSnapshot());
        const contextual = contextFor(initialProps, controller, holder, descriptor);
        const instance = descriptor.create(contextual.context);
        if (!instance || typeof instance.then === "function") {
          throw new TypeError("Component create() must synchronously return an instance");
        }
        holder.instance = instance;
        if (!(instance.root instanceof Element) || instance.root.localName !== descriptor.root ||
            instance.root.parentNode !== null || typeof instance.destroy !== "function") {
          throw new TypeError("Component must return one detached root element and destroy()");
        }
        holder.root = instance.root;
        holder.updateProps = (nextProps) => {
          const previousProps = contextual.setProps(nextProps);
          if (typeof instance.update === "function") {
            const result = instance.update({
              props: contextual.context.props, previousProps
            }, contextual.context);
            if (result && typeof result.then === "function") {
              throw new TypeError("Component update() must be synchronous");
            }
          }
        };
        (mountPoint || document.body).append(instance.root);
        if (typeof instance.connected === "function") {
          const connected = instance.connected();
          if (connected && typeof connected.then === "function") {
            throw new TypeError("Component connected() must be synchronous");
          }
        }
        holder.destroy = () => destroyComponentRecord(holder);
        componentInstances.push(holder);
      } catch (error) {
        await destroyComponentRecord(holder);
        const placeholder = document.createElement("span");
        placeholder.className = "lumo-component-error";
        placeholder.setAttribute("role", "alert");
        placeholder.textContent = "Component unavailable";
        (mountPoint || document.body).append(placeholder);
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

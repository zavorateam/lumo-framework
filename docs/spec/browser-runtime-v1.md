# Browser Runtime v1 — Draft Specification

- **Status:** Draft for owner review; not implemented
- **Runtime format:** ES modules
- **Target:** static-first browser applications, enhanced by client-side navigation and components

This specification defines the browser-side execution contract that consumes the compiler's static output and normalized manifest. It does not claim that the runtime exists yet.

## 1. Runtime goals and boundaries

The runtime is responsible for:

- bootstrapping one Lumo application instance on a declared root element;
- hydrating the static initial route and attaching declarative bindings;
- maintaining one application-wide reactive store;
- dispatching validated synchronous actions;
- mounting, updating and destroying declarative and JavaScript components through one contract;
- resolving routes and coordinating same-origin SPA navigation;
- recovering from failed navigation and component failures without silently corrupting the current view.

The runtime MUST NOT:

- parse source ZTMF, Markdown or authored HTML at runtime;
- compile application source in the browser;
- evaluate strings as JavaScript;
- create a required application backend or telemetry connection;
- fetch arbitrary remote route documents or component modules;
- expose a mutable global store or a legacy `window.Lumo` singleton.

Compilation and development share a compiler core. The browser runtime only consumes versioned build artifacts.

## 2. Module entrypoint and application handle

The public browser API is an ES module entrypoint. A first-party application may start it explicitly:

```js
import { start } from "lumo-framework/browser";

const app = await start({
  root: document.querySelector("[data-lumo-root]"),
  manifestUrl: "/_lumo/site-manifest.json"
});

// Programmatic navigation:
await app.navigate("/guide");

// Teardown when the host application is removed:
await app.destroy();
```

The build may emit a small module bootstrap that calls the same `start()` function. It MUST NOT expose a mutable `window.Lumo` global.

### 2.1 `start(options)`

`start` returns a Promise resolving to an application handle:

| Member | Contract |
|---|---|
| `navigate(path, options?)` | Navigate to a declared local route; rejects with a typed navigation error if it cannot complete. |
| `getSnapshot()` | Return the current deeply immutable global-state snapshot. |
| `subscribe(listener)` | Subscribe to committed global-state changes; return an idempotent unsubscribe function. |
| `dispatch(actionName, payload?)` | Run one declared synchronous action and return the committed state version. |
| `destroy()` | Abort active work, unmount the route tree, remove listeners and release runtime-owned resources. Idempotent. |

The runtime validates `root`, manifest version, route table, action exports and component registrations before activating the application. Only one Lumo application instance may own a given root element. Different root elements may host independent application instances and independent stores.

The package-level export paths and exact TypeScript declarations are finalized with the Stage 5 tooling implementation. This document fixes the intended semantic contract, not the package layout.

## 3. Static-first startup and hydration

The production compiler emits usable HTML for every declared route. The initial route is visible and semantically meaningful before JavaScript executes. Runtime startup enhances that existing markup rather than replacing it with an empty client-rendered shell.

The build emits a versioned manifest containing:

- compiler, ZTMF and runtime format versions;
- canonical base path and route records;
- the initial state object;
- action module references;
- declarative and JavaScript component module references;
- static asset and route-fragment locations;
- integrity metadata for generated artifacts where supported by the build.

All module and manifest URLs are resolved from the configured application base. Runtime module loading is restricted to the compiler-produced manifest and the application's same-origin build output. Remote module URLs are rejected in v1.

The compiler-generated HTML and manifest are data artifacts. Their JSON serialization MUST escape characters that could terminate the containing data element if an inline JSON carrier is used. A separate JSON manifest is preferred; runtime startup MUST validate its schema and version before using it.

Hydration attaches bindings and component lifecycles to compiler-marked nodes. It MUST preserve the initial DOM and form values unless the compiler's binding metadata explicitly requires an initial state projection. A hydration mismatch is a visible diagnostic and must not trigger an unrestricted HTML rewrite.

## 4. Application-wide state

### 4.1 Ownership and lifetime

- The `site.state` section is the only initial state declaration.
- One application instance owns exactly one reactive store.
- All routes and components read from that same store.
- SPA navigation does not recreate or reset the store.
- A full document reload starts from the compiled initial state.
- Persistent storage is not implicit. LocalStorage, IndexedDB, cookies and remote synchronization are outside the v1 default contract.

State values are limited to JSON-compatible null, boolean, finite number, string, array and plain object values. DOM nodes, functions, symbols, BigInt, cyclic references, class instances, accessors and prototype-bearing objects are rejected.

### 4.2 Snapshots and subscriptions

`getSnapshot()` returns a deeply immutable snapshot. The runtime never exposes the mutable internal state object. Component subscriptions receive the committed snapshot and a monotonically increasing state version.

A subscription is notified immediately once with the current snapshot, then after each successful commit. Commit notifications are delivered in subscription-registration order. A subscriber exception is isolated and reported; it does not roll back an already committed state change or prevent other subscribers from being notified.

Unsubscribe functions are idempotent. Component-scoped subscriptions are automatically released when the owning component is destroyed.

### 4.3 Action modules

A `module` imported by the site manifest may export named action reducers. An action reducer is synchronous, deterministic and side-effect-free:

```js
export function increment({ state, payload }) {
  return {
    count: state.count + 1
  };
}
```

The runtime invokes the exported function with a deeply immutable state snapshot and a normalized, JSON-compatible event payload. It MUST NOT pass a native DOM Event, DOM node, mutable store reference or browser-global object.

The reducer returns either `null` (no state change) or a plain object patch. A patch:

- may update only top-level keys already declared in the initial state;
- replaces each supplied top-level value in full; nested objects are not implicitly deep-merged;
- must contain only valid JSON-compatible values;
- may not contain `__proto__`, `prototype` or `constructor` keys;
- is validated completely before any state is committed.

A valid patch is applied atomically and increments the state version once. A reducer that throws, returns a Promise or returns an invalid patch causes a typed action error and no state change. The runtime MUST NOT automatically replay an action. Reducers are required by contract to be bounded and non-blocking; synchronous JavaScript cannot be safely preempted by the runtime. Action duration is measured by tests and diagnostics, not by an unsafe attempt to interrupt the function.

Actions are transition functions, not effect handlers. Asynchronous work such as network access belongs in a component or an explicitly imported application controller. After the work completes, it may call the application's declared dispatch API with a serializable result payload. The component's AbortSignal must be used to cancel work when that component is destroyed.

Imported JavaScript modules are trusted application code and execute with ordinary browser privileges. The component/action contract is not a JavaScript sandbox.

## 5. Event delivery

ZTMF event attributes resolve only to declared action exports or declared component event handlers. Inline JavaScript, string handlers and dynamic source evaluation are forbidden.

Native DOM events are normalized into a stable JSON-compatible payload. The payload may contain event type, control value, checked state, keyboard key/code and modifier-key booleans as relevant to the event. It MUST NOT contain the native event, target element, currentTarget, window, document or arbitrary DOM references.

V1 event modifiers are:

| Modifier | Behavior |
|---|---|
| `.prevent` | Call `preventDefault()` before invoking the handler. Invalid for non-cancelable events. |
| `.stop` | Stop propagation before invoking the handler. |
| `.once` | Remove the handler after its first invocation. |
| `.self` | Invoke only when the event target is the element carrying the handler. |

Modifiers are written as suffixes, for example `on.submit.prevent: actions.submit`. Duplicate or unsupported modifiers are compile-time errors. `.prevent` and `.stop` apply only to native DOM events. `.once` may also apply to declared component events.

The event dispatcher catches synchronous reducer errors and reports them through the application diagnostics channel. It does not silently swallow them.

## 6. Routing

### 6.1 Route model

Routes are declared in the site manifest and compiled into a deterministic route table. V1 supports:

- static segments, for example `/guide`;
- named single-segment parameters, for example `/users/:userId`;
- the root route `/`.

Wildcards, optional segments, regular-expression routes and runtime route registration are not part of v1. Parameter names are unique within a route and cannot be named `__proto__`, `prototype` or `constructor`. A static segment takes precedence over a parameter segment at the same position; route patterns that remain ambiguous after this rule are rejected at build time.

The router exposes read-only route data to expressions:

- `route.path`: canonical path without query or fragment;
- `route.params`: plain object of decoded path parameters;
- `route.query`: plain object of query keys to string or string-array values;
- `route.hash`: fragment without the leading `#`.

Query and fragment values do not participate in route matching.

### 6.2 Link interception

The runtime intercepts only a normal, unmodified primary-button activation of an anchor that:

- resolves to the same origin and configured base path;
- targets a declared Lumo route;
- has no `download` attribute;
- has no non-`_self` target;
- is not modified by Ctrl, Meta, Shift or Alt.

External links, downloads, new-window links, mail and telephone links, modified clicks and non-primary-button activations retain native browser behavior. Same-page fragment links remain native so browser focus and fragment behavior are preserved.

### 6.3 Navigation transaction

A navigation is an atomic transaction:

1. Canonicalize the requested URL and resolve it against the route manifest.
2. Abort any superseded in-flight navigation request.
3. Fetch only the generated same-origin route artifact referenced by the manifest.
4. Validate its route identity, format version and required assets.
5. Prepare the next view and its component instances without destroying the current view.
6. If preparation succeeds, commit the DOM transition, route state and History API update.
7. Destroy the previous route's component tree in reverse mount order.
8. Apply the route's scroll/focus policy and emit the navigation-complete event.

If any step before commit fails, the current view and application state remain intact. The URL is not advanced to the failed destination. A typed error is reported. The user may retry or use native full-document navigation as a recovery path.

A newer navigation aborts stale fetches and preparation work through AbortController. Aborted navigation is not reported as an application failure. For a failed `popstate` transition, the browser URL has already changed; the runtime falls back to a full-document reload of that URL so the static host can serve the generated route document.

### 6.4 History and reload

- User-initiated SPA navigation uses `history.pushState()`.
- Explicit replace navigation uses `history.replaceState()`.
- Back/forward navigation is handled through `popstate`.
- A full reload of a declared route serves the statically generated page for that route.
- The router never relies on a query-string filename convention or direct fetching of source `.ztmf` files. Route declarations use a leading slash, no trailing slash except for `/`, static path segments and named single-segment parameters. Incoming trailing slashes are normalized to the canonical no-trailing-slash form; query and fragment are preserved separately. Encoded slash/backslash, invalid percent-encoding and dot segments are rejected.

The build/deployment configuration must provide a static-host fallback only where the host requires it. This is a deployment concern, not a mandatory application backend.

## 7. Lifecycle and teardown

The runtime owns one component tree for the active route. Before a route transition is committed, the next tree is prepared. After commit, the previous tree is destroyed in reverse mount order.

Destroying an application or route:

1. aborts component and navigation AbortSignals;
2. removes runtime-installed event handlers;
3. calls each component's `destroy()` hook;
4. runs registered cleanup callbacks in reverse registration order;
5. removes runtime-owned DOM and releases subscriptions.

Cleanup is idempotent. A cleanup exception is reported and does not prevent remaining cleanup callbacks from running. The runtime MUST NOT remove DOM nodes or listeners that it does not own.

## 8. Error and recovery model

Errors have stable codes, severity, source/route context and a safe message. Development mode may show source locations and a diagnostic overlay. Production mode MUST NOT expose stack traces, environment variables, secrets or absolute filesystem paths to end users.

- Invalid manifest or version: application startup fails before attaching runtime listeners.
- Hydration mismatch: retain static content and report a hydration diagnostic.
- Action failure: no state commit occurs.
- Component failure: quarantine the failed component, clean its resources and render an accessible error placeholder; siblings continue when safe.
- Navigation failure: retain the previous route and state.
- Application destruction: complete all possible cleanup even when one cleanup callback fails.

A runtime failure must never be reported as a successful route change or state commit.

## 9. Security and platform constraints

- No `eval`, `Function`, string-to-code compilation or runtime source parser.
- No implicit remote scripts, stylesheets, component modules or route documents.
- Same-origin policy applies to the manifest and generated route artifacts.
- `javascript:` URLs and unknown schemes are rejected at the compiler boundary.
- The runtime uses DOM APIs and text nodes; it must not insert untrusted content through `innerHTML`.
- Imported JavaScript is trusted project code, not sandboxed code.
- The runtime must support a restrictive Content Security Policy without requiring `unsafe-eval`.
- No browser support matrix is asserted by this draft. Stage 6 will select and test the matrix before release.

## 10. Verification required before implementation is accepted

The runtime implementation must include deterministic tests for:

- startup validation and hydration preservation;
- global state immutability, action validation and commit atomicity;
- event payload normalization and modifier semantics;
- route canonicalization, parameter resolution and ambiguity rejection;
- navigation cancellation, failed-navigation rollback and history behavior;
- component lifecycle order and reverse cleanup;
- component/action errors and recovery;
- same-origin and path-boundary restrictions;
- multiple independent application roots;
- browser integration for reload, keyboard, touch, focus and accessibility.

This document is a draft contract. None of these behaviors should be described as implemented until code and tests demonstrate them.

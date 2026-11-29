# ZTMF 1.0 — MOLT-based source format

- Status: implementation draft; executable parser/compiler/runtime preview exists
- Source extension: .ztmf
- Source declaration: <!DOCTYPE ztmf 1.0>
- Programming layer: preliminary MOLT subset
- Web/component layer: existing ZTMF content and component syntax
- Compiler version: 0.1.0-pre

A .ztmf file is a web-oriented pre-form of the owner's MOLT programming language combined with the existing ZTMF authoring layer. ZTMF 1.0 identifies the source-file contract; it does not claim that the preliminary parser implements all of MOLT. The canonical MOLT specification and semantics remain authoritative.

## 1. Complete source example

~~~molt
<!DOCTYPE ztmf 1.0>

use component bg, theme, back
use component Badge from "./components/badge.js"

meta {
  title = "ZTMF 1.0 — MOLT"
  lang = "en"
  style = "./styles.css"
}

let count: u32 = 0

fn increment(state: State, payload: any) -> Patch {
  return { count: state.count + 1 }
}

task heartbeat(pin: Pin) {
  loop {
    pin.toggle()
    await task.sleep(500.ms)
    await task.yield()
  }
}

struct Point {
  x: f32,
  y: f32
}

enum Theme {
  light,
  dark
}

body {
  cont {
    <main>
      <output data-molt-state="count">0</output>
      <button data-molt-action="increment">+</button>
      <div data-molt-component="Badge"></div>
    </main>
  }

  components = bg {color: "var(--page-bg)"},
               theme {position: "bottom-right"},
               back {position: "bottom-left", target: "/"},
               Badge {label: "Counter", value: state.count}
}
~~~

## 2. Source structure

The first non-whitespace declaration is exactly:

~~~ztmf
<!DOCTYPE ztmf 1.0>
~~~

The declaration is case-sensitive and versioned. The parser rejects the earlier "molt 0.1" header, unknown ZTMF versions and the previous unversioned meta/body source wrapper.

The supported top-level declarations, in any order before the required body, are:

| Declaration | Purpose |
|---|---|
| use | Import a component module or name a built-in component |
| meta | Page metadata and local resource references |
| let | Initial application-wide state |
| fn | Synchronous function/action |
| task | Asynchronous task function |
| struct | Named record shape |
| enum | Named set of variants |
| body | HTML content and ZTMF component declarations |

Exactly one body block is required. Duplicate state names and duplicate metadata keys are errors.

## 3. MOLT programming layer

### 3.1 State

Global state uses typed let declarations:

~~~molt
let count: u32 = 0
let title: string = "Counter"
let enabled: bool = true
let settings: Settings = { compact: false }
~~~

Initial state must be a literal tree made from null, booleans, finite numbers, strings, arrays, objects and unit values. State initializers cannot call functions or reference another state variable in the current subset.

The declared type is retained in the AST, but static type checking is not implemented. The browser store validates JSON-compatible runtime state and only permits actions to patch keys declared by the initial state.

### 3.2 Functions and direct runtime calls

Function declarations use fn, typed parameters and an optional result type:

~~~molt
fn increment(state: State, payload: any, context: RuntimeContext) -> Patch {
  context.runtime.startTask("heartbeat", [payload.pin], { policy: "replace" })
  return { count: state.count + 1 }
}
~~~

Functions are emitted as named ES module exports in _lumo/actions.mjs. A function used as a UI action receives the immutable application-state snapshot as its first argument, a JSON-compatible payload as its second argument and a context object as its third argument. The context includes the application runtime.

The application runtime exposes:
- invoke(name, ...args) for a direct call to a declared fn;
- startTask(name, args, options) and runTask(name, args, options) for task execution;
- stopTask(id) and stopAll() for task cancellation;
- activeTasks for a read-only snapshot of active task metadata;
- configureScheduler({ yield, sleep }) for changing the scheduler used by future task runs.

The runtime is also available to imported JavaScript components through context.runtime. The molt:ready event exposes the app and runtime in event.detail.

A function used as a UI action must be synchronous and return either null or a plain object patch. The runtime validates the entire patch before committing it. A patch can replace only top-level state keys declared by let; nested values are replaced as a whole. A direct runtime invocation is not a state action unless it is explicitly dispatched.

### 3.3 Tasks and cooperative coroutines

Task declarations are emitted as async named exports. Each task receives an implicit final context exposed in the task body as task:

~~~molt
task heartbeat(pin: Pin) {
  loop {
    pin.toggle()
    await task.sleep(500.ms)
    await task.yield()
  }
}
~~~

The context provides:
- task.signal: AbortSignal for cooperative cancellation;
- task.checkpoint(): wait for resume and check cancellation;
- task.yield(): perform a scheduler yield and check cancellation;
- task.sleep(duration): sleep through the active scheduler and check cancellation;
- task.runtime: the application runtime for direct function/task calls.

Tasks do not auto-start. Invoke them explicitly through app.runtime.startTask, app.runtime.runTask, context.runtime or task.runtime.

Task concurrency policies:
- parallel: start another independent run; default;
- replace: request cancellation of existing runs with the same task name, then start a new one;
- singleton: return an existing active run instead of starting another;
- drop: return no handle while a run with that name is active.

A handle exposes id, name, signal, promise, status, stop(), pause() and resume(). The scheduler is cooperative, not preemptive. Pause/resume takes effect at task.checkpoint(), task.yield() and task.sleep() boundaries. Stop is observed when the task uses these methods or explicitly checks task.signal; an unrelated JavaScript promise cannot be forcibly interrupted.

The default scheduler uses the browser event loop and timers. An alternate scheduler can be supplied per task or configured through the runtime. Scheduler functions receive the task's AbortSignal. A custom scheduler remains responsible for honoring cancellation.

Supported time units are ns, us, ms, s, min and h. delay(duration) remains available for an ordinary timer promise; task.sleep(duration) is the managed, cancellation-aware form.

### 3.4 Structs and enums

Struct declarations retain named fields and types in the AST. The current JavaScript backend emits a frozen object whose named fields are initialized to null.

Enum declarations retain named variants. The current backend emits a frozen object mapping each variant to its string name. Payload-carrying variants are parsed but do not yet have runtime constructors.

These are preliminary lowering rules, not a finished MOLT type system.

### 3.5 Expressions and statements

Implemented expression forms:
- string, number, boolean, null and unit literals;
- identifiers and static member access;
- arrays and object literals;
- function calls;
- unary !, + and -;
- arithmetic, comparison, equality and boolean binary operators;
- assignment and compound assignment;
- ternary conditional expressions;
- match expressions with literal, named-variant and wildcard patterns.

Implemented statements:
- local let;
- return;
- expression statement;
- if / else;
- while;
- loop;
- await;
- break and continue.

Unsupported MOLT features are hard parse errors rather than silently ignored text. Generics, traits, pattern destructuring, ownership/borrowing, arbitrary module linking and complete static type checking are not implemented by this parser.

## 4. Imports

Built-in components can be named without a source path:

~~~molt
use component bg, theme, back
~~~

A JavaScript component is imported with an explicit project-relative module path:

~~~molt
use component Badge from "./components/badge.js"
~~~

The imported module must export a default component descriptor implementing apiVersion: 1 and create(context). The compiler copies the module into the output tree and records it in the runtime manifest. JavaScript component modules are trusted project code and are not sandboxed.

Module imports other than component modules are parsed as declarations but are not yet linked or bundled by the current compiler.

## 5. ZTMF component layer

The existing ZTMF component declaration shape is preserved:

~~~molt
components = bg {color: "var(--page-bg)"},
             theme {position: "bottom-right"},
             back {position: "bottom-left", target: "/"},
             Badge {label: "Counter", value: state.count}
~~~

Each entry retains the name followed by a props block. Existing positional shorthand is normalized for built-ins (theme {bottom-right} and back {bottom-left, "/"}). Named properties accept the implemented MOLT expression subset.

Property expressions are compiled into _lumo/actions.mjs and evaluated against the current immutable state snapshot. They are re-evaluated after a state commit. Component properties can therefore depend on application state without embedding a separate template DSL.

JavaScript component instances may return an optional synchronous update({ props, previousProps }, context) method. The runtime validates props against the descriptor schema before calling it when resolved props change after a state commit. context.props and context.state are live getters. Components may instead subscribe directly through context.store.subscribe(...). Automatic recreation for components without update handling is not implemented yet.

Built-in component behavior:
- bg: adds a fixed background layer and accepts color or background;
- theme: adds a light/dark theme toggle and accepts position;
- back: adds a back button and accepts position and target.

## 6. Content layer

The content body uses cont to hold ordinary authored HTML:

~~~molt
body {
  cont {
    <main>
      <h1>Hello</h1>
    </main>
  }
}
~~~

The compiler preserves the content of cont as authored HTML. This is a trusted-source boundary: only project-owned source files should be compiled. Raw HTML is not sanitized and must not be populated with untrusted remote data.

Recognized runtime attributes:
- data-molt-state="path": render a state value as textContent;
- data-molt-action="function": dispatch the named synchronous action;
- data-molt-event="change|submit|click": choose the DOM event; default is click;
- data-molt-payload="{...}": optional JSON payload passed to the action;
- data-molt-component="Name": component mount point for an imported JavaScript component.

Dynamic state values are written through textContent. The runtime does not compile source strings or use eval/Function.

## 7. Metadata and assets

The meta block supports:
- title: document title;
- lang: document language;
- description: description meta tag;
- style: comma-separated local CSS file paths;
- icon: local favicon path.

Asset paths are resolved relative to the source file. Unknown URL schemes, absolute paths, backslashes, symlinks and path traversal that escape the project root are rejected. CSS @import, url(), expression(), behavior and -moz-binding are also rejected until dependency-aware asset copying is implemented. This is intentionally restrictive: local CSS cannot yet reference fonts, images or imported stylesheets.

## 8. Build output

Commands:

~~~sh
npx lumo check examples/molt-pre/site.ztmf
npx lumo build examples/molt-pre/site.ztmf --out dist
~~~

The page compiler builds one static page; a separate ztmf-site/1.0 manifest produces multiple independent static route directories and ordinary navigation links. Each page build emits:
- index.html;
- _lumo/manifest.json;
- _lumo/actions.mjs;
- _lumo/runtime.js;
- _lumo/tasks.js;
- copied local CSS, favicon and imported component modules;
- first-party ESM background descriptors for blob, cubic and cnprtcl.

The browser runtime hydrates global state bindings, delegates action events, manages cooperative tasks and mounts components. No server, SSR engine or telemetry endpoint is required.

## 9. Multi-route site manifests

See [site-manifest-v1.md](./site-manifest-v1.md). A site manifest uses the separate
`<!DOCTYPE ztmf-site 1.0>` declaration, while each route remains a complete page-level
`<!DOCTYPE ztmf 1.0>` source. Use `lumo site check` and `lumo site build` for site manifests.
The current implementation generates independent static route directories and ordinary
navigation links; it does not claim SPA route replacement or cross-route state persistence.

## 10. Current implementation boundary

Implemented in this branch:
- exact ZTMF 1.0 source header and preliminary MOLT declaration subset;
- tokenizer, parser and AST for the implemented expression/statement subset;
- JavaScript generation for functions, tasks and component-prop expressions;
- static one-page compiler and CLI;
- local asset copying and project-root containment checks;
- browser store, declarative state/action bindings and built-in/JavaScript component mounting;
- task runtime with direct calls, scheduler configuration and cooperative lifecycle controls;
- re-evaluation of component property expressions after state commits.

Not yet implemented:
- canonical MOLT grammar and type-system conformance;
- multi-route site manifest, navigation and SPA route replacement;
- Markdown and standalone HTML frontends;
- declarative ZTMF component-file frontend;
- Dev Server, HMR, source maps and incremental compilation;
- complete component slots, robust hydration reconciliation and error boundaries;
- Tailwind v4 visual integration, browser automation, accessibility and cross-browser QA;
- compiled browser release asset, npm publication and release verification.

This is an executable preview, not a stable language release or a complete production framework. Future changes that break the agreed ZTMF source/component surface require a versioned design decision.

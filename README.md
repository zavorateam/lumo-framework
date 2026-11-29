# Lumo Framework

Lumo is a browser-first framework and static-site compiler. Source files use the .ztmf extension.

> Current state: ZTMF 1.0 preview with a preliminary MOLT programming subset. The branch contains an executable parser, JavaScript code generator, static one-page compiler, CLI and browser runtime. It is not a canonical MOLT implementation or a stable production release.

## Source format

Every source file begins with the exact declaration:

~~~ztmf
<!DOCTYPE ztmf 1.0>
~~~

The source combines a preliminary MOLT programming layer with the existing ZTMF authoring layer: body { cont { ... } components = ... }. This is not a separate template language and does not provide a legacy parser or syntax adapter.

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

The currently implemented MOLT subset parses let, fn, task, struct, enum, match, if, while, loop, await, typed parameters, expressions and numeric unit literals such as 500.ms. It is only an initial executable subset; the canonical MOLT grammar and semantics remain authoritative and still need to be reconciled with this implementation.

The ZTMF component list deliberately retains components = name { ... }, ... . The content area retains cont { ... } for authored HTML.

## Quick start

Requirements: Node.js 22 or newer.

~~~sh
npm ci
npm run check
npm run ztmf:check
npm run ztmf:build
npm run site:check
npm run site:build
~~~

Or use the CLI directly:

~~~sh
node src/cli.mjs check examples/molt-pre/site.ztmf
node src/cli.mjs build examples/molt-pre/site.ztmf --out dist
~~~

The build creates a static browser site in dist/:
- index.html
- _lumo/manifest.json
- _lumo/actions.mjs
- _lumo/runtime.js
- _lumo/tasks.js
- copied CSS, favicon and imported JavaScript components

Open the output through a static HTTP server. The compiler does not need an application backend.

## Runtime model

The browser runtime provides one application-wide state store, immutable snapshots, synchronous action reducers, atomically validated patches, DOM state bindings and delegated action events. An action function used as a UI action receives (state, payload, context); context.runtime exposes the app runtime.

After initialization, the molt:ready event exposes { app, runtime } in event.detail. The returned app object also has app.runtime. This API allows ordinary JavaScript calls without a component framework:

~~~js
app.runtime.invoke("someFunction", argument);
const handle = app.runtime.startTask("heartbeat", [pin], { policy: "replace" });
handle.pause();
handle.resume();
handle.stop();
await handle.promise;
~~~

Task functions are ordinary asynchronous functions. Lumo supplies an implicit final task context, exposed inside the function as task, with signal, checkpoint(), yield() and sleep(duration). Tasks start only when explicitly invoked. The default execution model is cooperative: pause, stop and scheduling checkpoints take effect when a task reaches the supplied context methods or otherwise observes its signal.

Concurrency policies are parallel, replace, singleton and drop. A scheduler can be supplied when starting a task or changed through app.runtime.configureScheduler({ yield, sleep }). The scheduler contract is cooperative; it does not preempt arbitrary JavaScript or interrupt an unrelated promise that ignores its signal.

Component property blocks accept the implemented MOLT expression subset. Expressions are evaluated against the current state snapshot and refreshed after state commits. JavaScript component instances may implement update(props, context) to reconcile new props. context.props and context.state are live getters, and components can also subscribe to the application store.

The built-in component names are bg, theme and back. JavaScript components use a versioned descriptor and explicit lifecycle cleanup.

Dynamic state values in authored HTML are inserted with textContent. Imported JavaScript component modules and HTML inside cont are trusted project code and are not sandboxed or sanitized.

## Current implementation limits

- A page source produces one static page; a separate ztmf-site/1.0 manifest emits independent static route directories with ordinary links. SPA route replacement and cross-route state persistence are not implemented.
- The parser supports a preliminary MOLT subset, not the complete canonical MOLT language.
- Type annotations are parsed but not statically checked.
- struct and enum lowering remains preliminary.
- Component props use the currently implemented expression subset; arbitrary language features not implemented by the parser are not accepted.
- The task runtime is cooperative, not preemptive.
- General module imports other than JavaScript component modules are not linked.
- No Dev Server, HMR, Markdown frontend, standalone HTML frontend or incremental compilation yet.
- No browser automation, accessibility audit, Tailwind visual suite or cross-browser release suite yet.

The canonical MOLT specification must be reconciled with the implemented subset before declaring language compatibility or stable syntax.

## Distribution

1. GitHub Releases and a compiled browser build are the primary channels.
2. npm is also intended.

The project is licensed under Apache-2.0. The package remains private while the compiler/runtime API is being completed. No release, npm publication, production deployment or downstream website migration is performed automatically by a successful CI run.

## Repository scope

The historical prototype is preserved under legacy/prototype/ only for inspection. It is not part of the new runtime and is not imported by it.

The downstream repository zavorateam/zavorateam.github.io remains read-only until Lumo is implemented and explicitly accepted for migration.

## Engineering governance

See AGENTS.md, the implementation plan, the Design Canon compliance map and the release gate.

## License

Apache License, Version 2.0.
